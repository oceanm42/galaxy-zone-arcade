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
        scene.pause();check($('#overlay').textContent.includes('PAUSED'),'pause');
        $('#pause').click();scene.tick(.1,2);
        $('#retry').click();scene.tick(.1,3);
        check(p.modes[m.slug]===mode,'mode');
      }
    }
    for(const total of [8,16]){
      p.stamps=catalog.slice(0,total).map(m=>m.slug);
      visit('bench');button('a');
      for(let level=0;level<3;level++){
        const solved=panel(level);
        for(let i=0;i<solved.length;i++){
          if(!solved[i]||i%3===2)continue;
          const b=all('.board button')[i];
          for(let j=0;j<3&&b.isConnected;j++)b.click();
          if(!b.isConnected)break;
        }
      }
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
