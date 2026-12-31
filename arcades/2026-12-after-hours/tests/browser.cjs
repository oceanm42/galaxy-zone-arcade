// Run the production script order in an isolated Chrome profile without altering player data.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'gz-'));
const test=path.join(temp,'test.html');
function smoke(){
  const check=(v,msg)=>{if(!v)throw Error(msg)};
  function visit(id){
    history.replaceState(null,'','#'+id);route();scene.tick?.(.05,1);
    check(document.body.scrollWidth<=innerWidth,'overflow '+id);
  }
  try{
    check(all('.machine').length===16,'floor');
    for(const id of ['settings','story','directory','wall','card','bench','delivery'])visit(id);
    check(!$('.board'),'locked');
    $('#open').click();
    for(const m of catalog){
      visit(m.slug);
      for(const mode of ['classic','after']){
        $('#'+mode).click();
        button('a');scene.tick(.1,1);
        check(!$('#overlay').textContent,'start '+m.slug);
        check(GZ.Music.selected==='cabinet-'+m.number,'theme '+m.slug);
        scene.pause();check($('#overlay').textContent.includes('PAUSED'),'pause');
        $('#pause').click();scene.tick(.1,2);
        $('#retry').click();scene.tick(.1,3);
        check(p.modes[m.slug]===mode,'mode');
      }
    }
    const bossGame=GZ.games.get(catalog[1].slug);
    const originalUpdate=bossGame.update;
    visit(catalog[1].slug);$('#after').click();$('#pause').click();
    bossGame.update=g=>{g.state.armor--;g.progress(6-g.state.armor)};
    scene.tick(1/60,0);
    check(GZ.Music.selected==='battle','boss entrance');
    for(let i=0;i<5;i++)scene.tick(1/60,0);
    check(GZ.Music.selected==='cabinet-2','boss defeated');
    bossGame.update=originalUpdate;
    visit('floor');
    const controls=Array.from({length:16},()=>({pressed:false}));
    Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{mapping:'standard',buttons:controls,axes:[0,0]}]});
    visit(catalog[0].slug);
    controls[0].pressed=true;pad();scene.tick(1/60,1);
    check(!$('#overlay').textContent,'controller start');
    controls[0].pressed=false;controls[14].pressed=true;pad();
    check(GZ.Input.isDown('left'),'controller movement');
    dispatchEvent(new Event('gamepaddisconnected'));
    check($('#overlay').textContent.includes('PAUSED'),'disconnect');
    delete navigator.getGamepads;
    for(const hz of [30,60,120]){
      visit(catalog[4].slug);$('#after').click();$('#pause').click();
      let steps=0;
      const config=GZ.games.get(catalog[4].slug),update=config.update;
      config.update=(g,dt)=>{steps++;update(g,dt)};
      for(let f=0;f<hz;f++)scene.tick(1/hz,f/hz);
      config.update=update;
      check(steps===60,'fixed clock '+hz+' '+steps);
    }
    for(const total of [8,16]){
      p.stamps=catalog.slice(0,total).map(m=>m.slug);
      visit('bench');button('a');
      scene.pause();check($('#hold').textContent==='Resume','panel pause');
      $('#hold').click();scene.tick(60,60);button('a');
      check($('.board'),'retry panel');
      for(let level=0;level<3;level++){
        check(GZ.Music.selected==='finale-'+(level+1),'stage music');
        const solved=panel(level);
        for(let i=0;i<solved.length;i++){
          if(!solved[i]||i%3===2)continue;
          const b=all('.board button')[i];
          for(let j=0;j<3&&b.isConnected;j++)b.click();
          if(!b.isConnected)break;
        }
      }
      check(GZ.Music.selected==='victory','closing music');
      check(p.endings.includes(total===8?'lit':'gold'),'ending '+total);
    }
    visit('floor');document.title='PASS';
  }catch(e){document.title='FAIL '+e.stack;console.error(e)}
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8')
 .replaceAll('src="','src="'+pathToFileURL(root+'/')).replaceAll('href="','href="'+pathToFileURL(root+'/'))
 .replace('</body>','<script>('+smoke.toString()+')()</script></body>');
fs.writeFileSync(test,html);
for(const size of ['1250,950','390,840']){
  const result=spawnSync(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    ['--headless=new','--disable-gpu','--user-data-dir='+path.join(temp,size),'--enable-logging=stderr',
     '--window-size='+size,'--dump-dom','--virtual-time-budget=800',pathToFileURL(test).href],{encoding:'utf8'});
  console.log(size,result.stdout?.match(/<title>([^<]+)/)?.[1],result.stderr?.split('\n').filter(s=>s.includes('CONSOLE')).slice(0,4));
  if(!result.stdout?.includes('<title>PASS</title>'))process.exitCode=1;
}
fs.rmSync(temp,{recursive:true,force:true});
