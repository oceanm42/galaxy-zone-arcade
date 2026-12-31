// Run with Node 22+ and Chrome. Use an isolated browser profile for game saves.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { setTimeout: sleep } = require('node:timers/promises');

const root = path.resolve(__dirname, '../arcades');
const games = new Map();
for (const id of fs.readdirSync(root)) {
  const dir = path.join(root, id, 'games');
  if (!fs.existsSync(dir)) continue;
  for (const slug of fs.readdirSync(dir)) {
    if (!fs.existsSync(path.join(dir, slug, 'game.js'))) continue;
    const page = path.join(dir, slug, 'index.html');
    const url = fs.existsSync(page) ? pathToFileURL(page).href :
      pathToFileURL(path.join(root, id, 'index.html')).href + '#' + slug;
    if (!games.has(slug)) games.set(slug, []);
    games.get(slug).push(url);
  }
}

async function check(profile) {
  const portFile = path.join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
  const tabs = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(resolve => ws.onopen = resolve);
  let id = 0;
  const pending = new Map();
  ws.onmessage = event => {
    const msg = JSON.parse(event.data);
    if (pending.has(msg.id)) {
      pending.get(msg.id)(msg.result);
      pending.delete(msg.id);
    }
  };
  function send(method, params = {}) {
    return new Promise(resolve => {
      pending.set(++id, resolve);
      ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true });
    if (exceptionDetails) throw Error(result.description);
    return result.value;
  }
  async function visit(url) {
    await send('Page.navigate', { url });
    await loaded(url);
  }
  async function loaded(url) {
    for (let i = 0; i < 100; i++) {
      await sleep(25);
      if (await evaluate(`location.href === ${JSON.stringify(url)} && document.readyState !== 'loading'`)) return;
    }
    throw Error('Loading timed out ' + url);
  }
  await send('Page.enable');
  await send('Network.enable');
  await send('Network.setBlockedURLs', { urls: ['https://*'] });
  await send('Page.addScriptToEvaluateOnNewDocument', { source: `
    if (location.pathname.endsWith('after-hours/index.html')) {
      document.addEventListener('DOMContentLoaded', () => { p.revealed = true; route(); });
    }` });
  let count = 0;
  for (const urls of games.values()) {
    for (const url of urls) {
      await visit(url);
      const links = await evaluate(`Array.from(document.querySelectorAll('#arcade-versions a'), a => a.href)`);
      assert.deepEqual(links.sort(), urls.filter(u => u !== url).sort(), url);
      assert.equal(await evaluate("document.querySelectorAll('#arcade-versions [aria-current]').length"),
        urls.length > 1 ? 1 : 0, url);
      count++;
    }
  }
  console.log(count, 'cabinet routes passed');
  const pac = games.get('pac-chase');
  for (const [width,height] of [[1280,850],[390,844],[844,390]]) {
    await send('Emulation.setDeviceMetricsOverride', { width,height,deviceScaleFactor:1,mobile:width<1000 });
    for (const url of pac) {
      await visit(url);
      await evaluate("document.querySelector('.arcade-switch button').focus()");
      const key = key => send('Input.dispatchKeyEvent', { type:'keyDown', key, code:key });
      await key('ArrowDown');
      const fits = await evaluate(`(() => {
        const panel = document.querySelector('#arcade-versions');
        const box = panel.getBoundingClientRect();
        const button = document.querySelector('.arcade-switch button').getBoundingClientRect();
        return panel.matches(':popover-open') && panel.contains(document.activeElement)
          && box.left >= 0 && box.right <= innerWidth && box.bottom <= innerHeight
          && button.left >= 0 && button.right <= innerWidth && button.width > 0;
      })()`);
      assert.ok(fits, width + ' ' + url);
      await key('Escape');
      assert.ok(await evaluate("!document.querySelector(':popover-open') && document.activeElement.matches('.arcade-switch button') && location.href === " + JSON.stringify(url)));
    }
  }
  console.log('Desktop, portrait and landscape keyboard checks passed');
  await send('Emulation.setDeviceMetricsOverride', { width:390,height:844,deviceScaleFactor:1,mobile:true });
  await send('Emulation.setTouchEmulationEnabled', {enabled:true});
  async function tap(selector) {
    const point = selector ? await evaluate(`(() => {
      const box = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
      return {x:box.left + box.width/2,y:box.top + box.height/2};
    })()`) : {x:380,y:790};
    await send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[point]});
    await send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
    await sleep(75);
  }
  await visit(pac[0]);
  await evaluate("localStorage.setItem('pac-chase-high-score', '54321')");
  for (const url of [...pac.slice(1), ...pac.slice(0,-1).reverse()]) {
    await tap('.arcade-switch button');
    assert.ok(await evaluate("document.querySelector('#arcade-versions:popover-open p')?.textContent.includes('end your current run')"));
    await tap(null);
    assert.ok(await evaluate("!document.querySelector(':popover-open')"));
    await tap('.arcade-switch button');
    await tap('#arcade-versions a[href="' + url + '"]');
    await loaded(url);
  }
  assert.equal(await evaluate("localStorage.getItem('pac-chase-high-score')"), '54321');
  console.log('Touch navigation, outside dismissal and saved score passed');
  ws.close();
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gz-switch-'));
const chrome = spawn(process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new','--mute-audio','--remote-debugging-port=0','--user-data-dir='+profile,'--no-first-run','about:blank'],
  {stdio:'ignore'});
check(profile).catch(error => { console.error(error); process.exitCode = 1; }).finally(() => {
  chrome.once('exit', () => fs.rmSync(profile, {recursive:true, force:true, maxRetries:3}));
  chrome.kill();
});
