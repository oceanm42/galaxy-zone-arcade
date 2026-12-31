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
  if(!src.endsWith('/main.js') && !src.endsWith('/arcade-switcher.js'))script.runInContext(env);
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
for(let i=0;i<3;i++){
  const solution=env.panel(i);
  assert(env.power(solution,i+3).win);
  const scrambled=solution.map((b,k)=>k%3===2?b:env.rotate(b));
  assert(!env.power(scrambled,i+3).win);
  for(let j=0;j<solution.length;j++){
    for(let k=0;k<4&&scrambled[j]!==solution[j];k++)scrambled[j]=env.rotate(scrambled[j]);
  }
  assert(env.power(scrambled,i+3).win);
}
for(const mode of ['after','classic']){
  const g=GZ.session(catalog[4],mode,input,false,()=>{});
  g.reset();frame=1;
  const s=g.state;
  for(const bay of s.bays){
    while(bay.hasCroc)g.step();
    Object.assign(s.player,{hopping:true,toRow:0,toCol:bay.col,hopT:1});
    g.step();
  }
  assert.equal(g.level,2);
}
console.log('Boards and crossing checks passed');
const play=i=>{
  frame=1;
  const g=GZ.session(catalog[i],'after',input,false,()=>{});
  g.reset();return g;
};
const maze=play(0);
assert.equal(maze.state.gates.length,6);
const gates=()=>maze.state.gates.map(({r,c})=>maze.state.grid[r][c]).join('');
maze.step();const first=gates();maze.time=4;maze.step();
assert.notEqual(first,gates());
const mothership=play(1);
for(let i=1;i<=6;i++){
  mothership.state.playerBullet={x:400,y:60,vy:-500};
  mothership.step();assert.equal(mothership.count,i);
}
const salvage=play(2);
salvage.state.cores=[{x:400,y:300}];salvage.step();assert.equal(salvage.count,1);
const fleet=play(5);
fleet.state.playerShots=[{x:400,y:48}];fleet.step();assert.equal(fleet.count,1);
const bugs=play(8);
bugs.state.bullet={x:400,y:116};bugs.step();assert.equal(bugs.count,1);
const rescue=play(13), ship=rescue.state.ship;
rescue.state.humanoids[0].x=ship.x;
ship.y=590;rescue.step();assert(ship.carrying);
ship.y=60;rescue.step();assert.equal(rescue.count,1);
console.log('Gate, boss hit, salvage and evacuation checks passed');
const before=GZ.data.stamps.length;
const ghost=GZ.session(catalog[1],'after',input,true,()=>assert.fail('demo earned stamp'));
ghost.reset();ghost.progress(6);ghost.gameOver();
assert.equal(GZ.data.stamps.length,before);
const noStorage={document:{querySelector:()=>({})},matchMedia:env.matchMedia,GZ_MANIFEST:catalog,
  localStorage:{getItem(){throw Error('blocked')},setItem(){throw Error('quota')}}};
noStorage.window=noStorage;
vm.runInNewContext(fs.readFileSync('engine/gz-scores.js','utf8'),noStorage);
noStorage.GZ.data.stamps.push(catalog[0].slug);noStorage.GZ.save();
assert.equal(noStorage.GZ.data.stamps.length,1);
assert.deepEqual(Object.keys(storage),['gza.v3']);
for(const m of catalog){
  const code=fs.readFileSync('games/'+m.slug+'/game.js','utf8');
  assert(!/document\.|window\.|localStorage|AudioContext|addEventListener|requestAnimationFrame|setTimeout|setInterval|console\./.test(code));
  assert.match(m.art,/^[0-9a-f]{16}$/);
}
console.log('Isolation, unavailable storage and cabinet contract checks passed');
