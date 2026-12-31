'use strict';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const main=$('main'), p=GZ.data, catalog=GZ_MANIFEST;
let scene, timer, lifetime, lastCabinet='', previous={}, lastTime=0;
function on(target,event,fn){target.addEventListener(event,fn,{signal:lifetime.signal})}
function toast(text){
  $('#toast').textContent=text;clearTimeout(timer);
  timer=setTimeout(()=>$('#toast').textContent='',3400);
}
function title(m){return m.isNew&&!p.revealed?'Special delivery':m.title}
function musicLabel(){
  const b=$('#musicToggle');
  if(!b)return;
  const ready=GZ.Music.unlocked;
  b.dataset.start=String(!ready&&!p.musicMuted);
  b.textContent=p.musicMuted?'♪ Off':ready?'♪ On':'♪ Play';
  b.setAttribute('aria-label',p.musicMuted?'Enable music':ready?'Mute music':'Play music');
  b.title=b.getAttribute('aria-label');
}
function route(){
  lifetime?.abort();GZ.Audio.clear();lifetime=new AbortController();
  GZ.Input._reset();GZ.FX.reset();GZ.bank=0;
  let hash=location.hash.slice(1);
  const m=catalog.find(x=>x.slug===hash);
  if(m?.isNew&&!p.revealed)hash='delivery';
  document.body.className=[p.reduce?'still':'',p.palette&&p.stamps.length>=4?'alt':'',p.stamps.length>=12?'late':''].join(' ');
  main.classList.remove('expanded');main.style.removeProperty('--ink');
  main.innerHTML='';window.scrollTo(0,0);
  if(m&&(!m.isNew||p.revealed)){
    lastCabinet=m.slug;GZ.bank=m.number;scene=cabinet(m);
  }else if(hash==='bench'&&p.stamps.length>=8)scene=breaker();
  else scene=floor(hash);
  if($('#musicToggle')){
    musicLabel();
    $('#musicToggle').onclick=e=>{
      if(e.currentTarget.dataset.start!=='true')p.musicMuted=!p.musicMuted;
      if($('#musicMuted'))$('#musicMuted').checked=p.musicMuted;
      GZ.save();GZ.Music.mix();musicLabel();e.target.blur();
    };
  }
  if(GZ.Audio.rain)GZ.Audio.rain.gain.value=p.muted||scene.game?0:p.rain*.12;
}
function button(key){
  if(scene.key?.(key))return;
  if(key==='back'){location.hash='';return}
  if(key==='a'){(document.activeElement===document.body?$('.machine')||$('article button'):document.activeElement)?.click();return}
  const list=all('a,button,summary,input,select').filter(e=>e.getClientRects().length&&!e.disabled);
  const active=document.activeElement;
  const i=list.indexOf(active);
  if(!list.length)return;
  if((i===-1||active===document.body)&&$('.machine')){$('.machine').focus();return}
  const step=['left','up'].includes(key)?-1:1;
  let next=list[(i+step+list.length)%list.length];
  if(active.matches('.machine')&&['up','down'].includes(key)){
    const cols=getComputedStyle($('.floor')).gridTemplateColumns.split(' ').length;
    next=all('.machine')[all('.machine').indexOf(active)+cols*step]||next;
  }
  next.focus();
}
function pad(){
  const controller=Array.from(navigator.getGamepads?.()||[]).find(x=>x?.mapping==='standard');
  if(!controller){if(Object.keys(previous).length)scene.pause?.();previous={};return}
  const held=i=>controller.buttons[i]?.pressed, [x,y]=controller.axes,d=p.dead;
  const now={left:held(14)||x<-d,right:held(15)||x>d,up:held(12)||y<-d,down:held(13)||y>d,
    a:held(0),b:held(1),start:held(9),back:held(8)};
  for(const [k,v] of Object.entries(now)){
    if(v===previous[k])continue;
    if(v)button(k);
    else if(scene.game)GZ.Input._virtualRelease(k);
  }
  previous=now;
}
function frame(ms){
  const dt=Math.min(.1,(ms-lastTime)/1000);lastTime=ms;
  pad();scene.tick?.(dt,ms/1000);requestAnimationFrame(frame);
}
GZ.Audio.init();
function ambient(e){
  GZ.Audio.unlock();
  if(!scene.game)GZ.Audio.ambient();
  if(e.target!==$('#musicToggle'))musicLabel();
}
addEventListener('pointerdown',ambient);addEventListener('keydown',ambient);
addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
  if(e.code==='Escape'){e.preventDefault();button('back');return}
  if(e.target.matches?.('input,select'))return;
  if(!scene.game&&e.key.startsWith('Arrow')){e.preventDefault();button(e.key.slice(5).toLowerCase())}
  if(!scene.game&&['Space','Enter'].includes(e.code)&&scene.key&&!e.target.matches?.('a,#again,#hold')){e.preventDefault();button('a')}
  if(e.code==='KeyM'){toast(GZ.Audio.toggleMuted()?'Sound off':'Sound on');if($('#muted'))$('#muted').checked=p.muted;if(scene.game&&GZ.Audio.rain)GZ.Audio.rain.gain.value=0}
});
addEventListener('click',e=>{if(e.isTrusted)GZ.Audio.unlock();if(e.target.closest('button,a,summary'))GZ.Audio.play('click')});
addEventListener('hashchange',route);
for(const event of ['blur','gamepaddisconnected','pagehide'])addEventListener(event,()=>scene.pause?.());
document.addEventListener('visibilitychange',()=>{GZ.Music.mix();if(document.hidden)scene.pause?.()});
route();requestAnimationFrame(frame);
