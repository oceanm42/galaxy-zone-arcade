// Test actual file:// script loading, MP3 decoding and playback in real time.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url'),{spawn}=require('node:child_process');
const root=path.resolve(__dirname,'..'),temp=fs.mkdtempSync(path.join(os.tmpdir(),'gz-music-'));
const test=path.join(temp,'music.html');
async function verify(){
  function check(v,why){if(!v)throw Error(why)}
  const music=GZ.Music, delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function waitFor(name){
    for(let i=0;i<120&&music.current!==name;i++)await delay(20);
    check(music.current===name,'expected '+name+' got '+music.current);
  }
  try{
    const old={...p};delete old.music;delete old.musicMuted;
    check(GZ.validate(old).music===.35&&!old.musicMuted,'old save');
    check(!music.current,'no autoplay');
    const sources=[];
    const start=AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.buffer.duration>2)sources.push({node:this,offset:args[1]});
      return start.apply(this,args);
    };
    window.dispatchEvent(new Event('pointerdown'));
    await waitFor('floor');
    check(sources[0].node.loopStart===16,'intro');
    $('#musicToggle').click();
    check(JSON.parse(localStorage.getItem('gza.v3')).musicMuted&&!GZ.Audio.muted,'independent mute');
    $('#musicToggle').click();
    for(const m of catalog){
      const cue='cabinet-'+m.number;
      music.cue(cue);await waitFor(cue);
      const src=sources.at(-1).node;
      check(src.loop&&Math.abs(src.buffer.duration-24)<.1,'duration '+cue);
    }
    await delay(100);
    music.pause();check(!music.current,'pause');
    music.cue(music.selected);await waitFor('cabinet-16');
    check(sources.at(-1).offset>0,'resume');
    for(const cue of ['battle','finale-1','finale-2','finale-3','victory']){
      music.cue(cue);await waitFor(cue);
    }
    check(!sources.at(-1).node.loop,'victory must end');
    music.cue('cabinet-3');music.cue('floor');await waitFor('floor');await delay(100);
    check(sources.at(-1).offset===16&&music.current==='floor','last navigation wins');
    console.log('MUSIC_TEST_PASS');
  }catch(e){console.error('MUSIC_TEST_FAILED '+e.message)}
}
const html=fs.readFileSync(path.join(root,'index.html'),'utf8')
 .replace('<head>','<head><base href="'+pathToFileURL(root+'/')+'">')
 .replace('</body>','<script>('+verify.toString()+')()</script></body>');
fs.writeFileSync(test,html);
const chrome=spawn(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new','--disable-gpu','--mute-audio','--autoplay-policy=no-user-gesture-required',
   '--user-data-dir='+path.join(temp,'profile'),'--enable-logging=stderr',pathToFileURL(test).href]);
process.exitCode=1;
const timeout=setTimeout(()=>{console.error('Music test timed out');chrome.kill()},20000);
chrome.stderr.on('data',data=>{
  for(const line of String(data).split('\n')){
    if(line.includes('CONSOLE'))console.log(line);
    if(line.includes('MUSIC_TEST_')){
      process.exitCode=line.includes('MUSIC_TEST_PASS')?0:1;
      chrome.kill();
    }
  }
});
chrome.on('close',()=>{clearTimeout(timeout);fs.rmSync(temp,{recursive:true,force:true,maxRetries:3})});
