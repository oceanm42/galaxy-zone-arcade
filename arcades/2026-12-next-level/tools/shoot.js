#!/usr/bin/env node
/*
 * tools/shoot.js: photograph a game in headless Chrome while the autopilot plays.
 *
 *   node tools/shoot.js <slug> <outdir> [--mode remix] [--at 3,8,14] [--eval "G.setLevel(5)"]
 *                       [--play] [--phone] [--picture plain] [--size 900x760]
 *
 * --at     seconds to take pictures at (default 3,8)
 * --eval   runs once after start, with G = the game's g handle
 * --play   start a real run (nobody at the controls) instead of the demo
 * Prints every console message and exception, the frame rate, and the files.
 * The page's own storage is a throwaway profile. Needs Node 22+ and Chrome.
 */
'use strict';
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const args = process.argv.slice(2), slug = args[0], out = args[1];
const opt = (n, d) => { const i = args.indexOf('--' + n); return i < 0 ? d : args[i + 1]; }, has = (n) => args.includes('--' + n);
if (!slug || !out) { console.error('usage: shoot.js <slug> <outdir> [options]'); process.exit(2); }
const chrome = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gz-shoot-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const HOOK = `(()=>{let v;Object.defineProperty(window,'GZ',{configurable:true,get:()=>v,set:x=>{if(v===x)return;v=x;let b;Object.defineProperty(x,'boot',{get:()=>b,set:f=>{b=c=>{const u=c.update;c.update=(g,d)=>{window.G=g;u(g,d)};f(c)}}})}});
try{localStorage['gza.v4.settings']=JSON.stringify({muted:true,picture:'${opt('picture', 'crt')}'})}catch(e){}})()`;

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const proc = spawn(chrome, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile, '--no-first-run', '--hide-scrollbars', 'about:blank'], { stdio: 'ignore' });
  let fail = false;
  try {
    const portFile = path.join(profile, 'DevToolsActivePort');
    for (let i = 0; i < 100 && !fs.existsSync(portFile); i++) await sleep(100);
    await sleep(200);
    const port = fs.readFileSync(portFile, 'utf8').split('\n')[0];
    const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === 'page');
    const ws = new WebSocket(page.webSocketDebuggerUrl), wait = {};
    await new Promise((r) => { ws.onopen = r; });
    let id = 0;
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id) { wait[d.id](d); delete wait[d.id]; } else if (d.method === 'Runtime.exceptionThrown') { fail = true; const e = d.params.exceptionDetails; console.log('EXCEPTION', (e.exception && e.exception.description) || e.text); } else if (d.method === 'Log.entryAdded') console.log('LOG', d.params.entry.level, d.params.entry.text);
      else if (d.method === 'Runtime.consoleAPICalled') console.log('CONSOLE', d.params.args.map((a) => a.value || a.description).join(' '));
    };
    const send = (method, params) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params: params || {} })); });
    const ev = async (expression) => { const r = (await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result; if (r.exceptionDetails) { fail = true; return 'ERROR ' + r.exceptionDetails.exception.description; } return r.result.value; };
    const [w, h] = has('phone') ? [844, 390] : opt('size', '900x760').split('x').map(Number);
    await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: has('phone') });
    if (has('phone')) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Page.addScriptToEvaluateOnNewDocument', { source: HOOK });
    await send('Page.navigate', { url: 'file://' + path.join(__dirname, '..', 'games', slug, 'index.html') });
    await sleep(1000);
    const mode = opt('mode', 'classic');
    await ev(`[...document.querySelectorAll('.gz-tab')].find(b=>b.textContent==='${mode.toUpperCase()}').click()`);
    if (has('play')) await ev(`document.querySelector('.gz-go').click()`);
    else await ev(`document.querySelector('.gz-overlay').style.display='none';document.querySelector('.gz-attract').style.display='none'`);
    await sleep(150);
    if (opt('eval')) console.log('eval:', await ev(opt('eval')));
    const start = Date.now();
    for (const t of opt('at', '3,8').split(',').map(Number)) {
      await sleep(Math.max(0, t * 1000 - (Date.now() - start)));
      const file = path.join(out, `${slug}-${mode}-${t}s.png`);
      fs.writeFileSync(file, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).result.data, 'base64'));
      console.log(file, await ev(`'level '+G.level+' score '+G.score+' lives '+G.lives`));
    }
    console.log('fps', await ev(`new Promise(r=>{let n=0,t=performance.now();(function f(){n++;performance.now()-t<1000?requestAnimationFrame(f):r(n)})()})`));
  } catch (e) { fail = true; console.log('FAILED', e.stack); }
  proc.kill();
  await sleep(300);
  fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
  process.exit(fail ? 1 : 0);
})();
