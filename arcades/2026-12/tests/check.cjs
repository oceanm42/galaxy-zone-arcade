const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
process.chdir(__dirname+'/..');
let seed=17, storage={};
const math=Object.create(Math);
math.random=()=>((seed=seed*16807%2147483647)/2147483647);
const env={Math:math,matchMedia:()=>({matches:false}),document:{querySelector:()=>({})},
  localStorage:{getItem:k=>storage[k],setItem:(k,v)=>storage[k]=v}};
env.window=env;
vm.createContext(env);
for(const [,src] of fs.readFileSync('index.html','utf8').matchAll(/script src="([^"]+)"/g)){
  const code=fs.readFileSync(src,'utf8');
  const script=new vm.Script(code,{filename:src});
  if(!src.endsWith('/main.js'))script.runInContext(env);
}
const {GZ,GZ_MANIFEST:catalog}=env;
assert.equal(GZ.games.size,16);
const ctx=new Proxy({},{get:(o,k)=>o[k]||(()=>ctx)});
let frame=0;
const input={pressed:k=>frame%17===0&&input.isDown(k),isDown:k=>k==='a'||k===['left','down','right','up'][Math.floor(frame/45)%4],get pointer(){return{x:360,y:250,pressed:frame%25===0}}};
GZ.Audio.play=GZ.Audio.tone=()=>{};
for(const m of catalog){
  for(const mode of ['after','classic']){
    let awards=0;
    const g=GZ.session(m,mode,input,false,()=>awards++);
    g.reset();
    for(frame=0;frame<1800;frame++){
      if(g.phase==='gameover')g.reset();
      g.step();if(frame%30===0)g.paint(ctx);
      assert(Number.isFinite(g.score));
    }
    if(mode==='after'){GZ.data.stamps=GZ.data.stamps.filter(id=>id!==m.slug);awards=0}g.reset();g.progress(m.target-1);assert.equal(awards,0);
    g.progress(m.target);g.progress(m.target);assert.equal(awards,mode==='after'?1:0);
    g.addScore(123456);g.gameOver();assert(g.high>=123456);
    g.reset();assert.equal(g.count,0);assert.equal(g.time,0);
  }
}
assert.equal(GZ.data.stamps.length,16);
assert.equal(GZ.validate(JSON.parse(storage['gza.v3'])).stamps.length,16);
assert.throws(()=>GZ.validate({...GZ.data,stamps:['bad']}));
console.log('32 simulations, scoring, stamp and save checks passed');
