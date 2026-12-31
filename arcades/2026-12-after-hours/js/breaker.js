'use strict';
// N E S W bit masks. Each diagram starts at the west feed and exits east.
const diagrams=[
  [3,[0,1,4,7,8]],
  [4,[0,4,8,9,5,6,10,14,15]],
  [5,[0,1,6,5,10,15,16,17,12,7,8,13,14,19,24]]
];
function rotate(bits){return ((bits<<1)&15)|(bits>>3)}
function panel(level){
  const [n,path]=diagrams[level];
  const cells=Array(n*n).fill(0);
  path.forEach((i,k)=>{
    const mask=d=>({[-n]:1,1:2,[n]:4,'-1':8})[d];
    cells[i]=(k?mask(path[k-1]-i):8)|(k===path.length-1?2:mask(path[k+1]-i));
  });
  return cells;
}
function power(cells,n){
  let i=0,entry=8;
  const live=new Set();
  while(i>=0&&i<cells.length&&!live.has(i)){
    if(!cells[i])return {live,overload:true};
    if(!(cells[i]&entry))break;
    live.add(i);
    const exit=cells[i]^entry;
    if(i===cells.length-1&&exit===2)return {live,win:true};
    if((exit===2&&i%n===n-1)||(exit===8&&i%n===0))break;
    i+=({1:-n,2:1,4:n,8:-1})[exit];
    entry=rotate(rotate(exit));
  }
  return {live};
}
function breaker(){
  GZ.Music.cue('finale-1');
  let level=0,phase='intro',time=0,cells=[],n,selected,overload=false;
  main.innerHTML='<nav><a href="#floor">← Floor</a><b>12:00 AM</b></nav><article class="breaker"></article>';
  const el=$('article');
  function lights(gold){
    const room=document.createElement('div');
    room.className='room'+(gold?' golden':'');
    room.setAttribute('aria-label','All sixteen cabinets light up');
    for(const m of catalog){
      const lamp=document.createElement('i');
      lamp.style.setProperty('--color',m.accent);
      lamp.style.animationDelay=(m.number*.09)+'s';
      room.append(lamp);
    }
    el.prepend(room);
  }
  function message(copy,call,action){
    el.innerHTML=copy+'<button>'+call+'</button>';
    $('article button').onclick=action;
  }
  el.classList.add('blackout');
  GZ.Audio.play('warp');
  message('<h2>The Last Breaker</h2><p>“Well, that’s new.” Sal clicks on a flashlight.</p><p>Connect the left feed at the top to the right outlet at the bottom. Rotate the wires by tapping or using arrows and Space. Red fuses cost three seconds on contact. Restore all three banks.</p>','Switch on',begin);
  function begin(){
    GZ.Music.cue('finale-'+(level+1));
    el.classList.remove('blackout');
    phase='live';time=55+level*15;overload=false;
    n=diagrams[level][0];selected=0;
    cells=panel(level).map((b,i)=>i%3===2?b:rotate(b));
    el.innerHTML=`<h2>Bank ${level+1}/3 • <span></span></h2><div class="board" style="--n:${n}"></div>
      <button id="hold">Pause</button> <button id="again">Retry bank</button>`;
    cells.forEach((b,i)=>{
      const tile=document.createElement('button');
      tile.disabled=!b;tile.onclick=()=>{selected=i;turn()};
      $('.board').append(tile);
    });
    $('#hold').onclick=toggle;$('#again').onclick=begin;paint();
  }
  function paint(){
    const flow=power(cells,n);
    if(flow.overload&&!overload){time-=3;GZ.Audio.play('hit');toast('Overload • −3 seconds')}
    overload=!!flow.overload;
    all('.board button').forEach((b,i)=>{
      b.textContent=phase==='paused'?'·':({0:'×',3:'└',5:'│',6:'┌',9:'┘',10:'─',12:'┐'})[cells[i]];
      b.className=(selected===i?'cursor ':'')+(flow.live.has(i)?'live':'');
      b.setAttribute('aria-label','Tile '+(i+1)+' '+b.textContent);
    });
    $('#hold').textContent=phase==='paused'?'Resume':'Pause';
    $('h2 span').textContent=Math.ceil(time)+'s';
    if(flow.win){
      GZ.Audio.play('levelup');level++;
      if(level<3){begin();return}
      const gold=p.stamps.length===16, ending=gold?'gold':'lit';
      if(!p.endings.includes(ending))p.endings.push(ending);
      GZ.save();phase='end';GZ.Music.cue('victory');
      message(`<div class="bulbs">${'✦ '.repeat(16)}</div><h2>${gold?'The golden quarter':'Lights on'}</h2>
        <p>${gold?'Every marquee lights up, right down to the old sign from 1978. Sal presses a golden quarter into your palm. “I saved the first one I earned. Been waiting for somebody who knew all sixteen like I do.”':'One by one, the cabinets hum back to life. “I owe you a game,” says Sal. “Bring me a full card next time.”'}</p>`,
        'Back to the floor',()=>location.hash='floor');
      lights(gold);
    }
  }
  function turn(){
    if(phase!=='live'||!cells[selected])return;
    cells[selected]=rotate(cells[selected]);GZ.Audio.play('move');paint();
  }
  function pause(){
    if(phase==='live'){phase='paused';GZ.Music.pause();paint()}
  }
  function toggle(){
    if(phase==='paused'){phase='live';GZ.Music.cue('finale-'+(level+1));paint()}else pause();
  }
  on(window,'keydown',e=>{if(e.code==='KeyP')toggle()});
  return {pause,key(k){
    if(k==='back')return false;
    if(['intro','end','lost'].includes(phase)){
      if(k==='a'||k==='start')$('article button').click();
    }else if(k==='start'||k==='b'||phase==='paused'&&k==='a')toggle();
    else if(k==='a')turn();
    else if(phase==='live'&&['left','right','up','down'].includes(k)){
      selected=(selected+({left:-1,right:1,up:-n,down:n})[k]+cells.length)%cells.length;paint();
    }
    return true;
  },tick(dt){
    if(phase!=='live')return;
    time-=dt;
    $('h2 span').textContent=Math.max(0,Math.ceil(time))+'s';
    if(time<=0){phase='lost';GZ.Music.cue(null);message('<h2>Breaker tripped</h2><p>Your earlier repairs are safe.</p>','Retry bank',begin)}
  }};
}
