'use strict';
function cabinet(m){
  let mode=p.modes[m.slug]||'after', run, attract, acc=0, elapsed=0;
  const game=GZ.games.get(m.slug), aim=m.touchLayout==='aim-tap';
  const layout=m.touchLayout;
  const keys=aim?[]:m.number===8?['up','down','a']:layout.startsWith('lr-a')?
    ['left','right','a']:['left','up','down','right'];
  if(!aim&&![1,5,12].includes(m.number)&&!keys.includes('a'))keys.push('a');
  if(layout.endsWith('ab'))keys.push('b');
  const symbol={left:'◀',up:'▲',down:'▼',right:'▶',a:'A',b:'B'};
  main.style.setProperty('--ink',m.accent);
  main.innerHTML=`<section class="cab">
    <nav><a href="#floor">← Floor</a><b>${m.title}</b><button id="musicToggle"></button><button id="fullscreen">Expand</button></nav>
    <div class="modes"><button id="after">After Hours</button><button id="classic">Classic</button>
    <button id="pause">Play</button><button id="retry">Retry</button></div>
    <div id="hud"></div>
    <div class="glass ${p.crt?'crt':''}"><canvas width="800" height="600"></canvas><strong id="overlay"></strong></div>
    <div class="touch">${keys.map(k=>`<button data-key="${k}" aria-label="${k}">${symbol[k]}</button>`).join('')}</div>
    <div id="task"></div><p id="tip"></p>
    <details><summary>Controls & service slip</summary><p>${game.controlsHelp.map(pair=>pair.join(' · ')).join('<br>')}</p>
    <p>A = Space / Z • B = Shift / X • P = pause • R = retry • M = mute • Esc = pause / leave. Controller D-pad or left stick, A/B, Start to pause, Back to leave.</p>
    <p>Bench test • ${m.tip}</p><p>“${m.note}” — Sal</p></details></section>`;
  window.ArcadeSwitcher?.mount($('.cab nav a'), '2026-12-after-hours', m.slug);
  const canvas=$('canvas'),ctx=canvas.getContext('2d'),input=GZ.Input;
  input.attach(canvas,lifetime.signal);
  $('details').ontoggle=e=>{
    if(e.target.open){pause();if(!p.notes.includes(m.slug)){p.notes.push(m.slug);GZ.save();toast('Service slip collected')}}
  };
  const theme='cabinet-'+m.number;
  function playTheme(){
    // Switch on the first hit, then return to the cabinet loop on defeat.
    const s=run.state;
    const boss=run.night && run.count>0 && (s.armor>0||s.commander>0||s.queen>0);
    const cue=run.phase==='gameover'?null:boss?'battle':theme;
    if(GZ.Music.selected!==cue)GZ.Music.cue(cue);
  }
  function select(next){
    GZ.Music.cue(theme);
    if(run)GZ.Audio.clear();
    mode=next;p.modes[m.slug]=mode;GZ.save();run=null;input._reset();GZ.FX.reset();
    for(const k of ['after','classic'])$('#'+k).setAttribute('aria-pressed',k===mode);
    $('#tip').textContent=mode==='after'?m.tip:m.blurb;
    attract=demo(m,mode,canvas);attract(1);display();
  }
  function display(){
    const phase=run?.phase||'ready';
    const label={ready:'SPACE / TAP TO START',playing:'',paused:'PAUSED • TAP TO RESUME',gameover:'GAME OVER • PLAY AGAIN'}[phase];
    const values={score:run?.score||0,lives:run?.lives||0,level:run?.level||1};
    const texts={'#overlay':label,'#pause':phase==='playing'?'Pause':'Play',
      '#hud':game.hud.map(k=>k.toUpperCase()+' '+values[k]).join('   ')+'   BEST '+(p.scores[m.slug+'-'+mode]||0),
      '#task':mode==='classic'?'CLASSIC • JULY RULES':(p.stamps.includes(m.slug)?'★ STAMPED':(run?.count||0)+' / '+m.target)+'  ·  '+m.goal};
    for(const [id,v] of Object.entries(texts)){const el=$(id);if(el.textContent!==v)el.textContent=v}
  }
  function start(){
    document.activeElement?.blur();input._reset();acc=0;
    if(run)GZ.Audio.clear();
    run=GZ.session(m,mode,input,false,n=>{
      const reward={1:'Welcome to the club!',4:'Sunset paint unlocked',8:'Midnight • Check the repair bench',12:'Night owl',16:'Golden card'};
      toast('★ Stamp '+n+' / 16'+(reward[n]?' • '+reward[n]:''));
      if((n===8||n===16)&&!$('.repair')){
        const link=document.createElement('a');
        link.href='#bench';link.className='repair';link.textContent='⚡ Visit the repair bench';
        $('#task').after(link);
      }
    });
    run.reset();GZ.Music.cue(theme);display();
  }
  function pause(){input._reset();if(run?.phase==='playing'){run.phase='paused';GZ.Music.pause();GZ.Audio.play('pause');display()}}
  function toggle(){
    document.activeElement?.blur();
    if(run?.phase==='playing')pause();
    else if(run?.phase==='paused'){input._reset();run.phase='playing';GZ.Music.cue(GZ.Music.selected);GZ.Audio.play('resume');display()}
    else start();
  }
  $('#fullscreen').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await main.requestFullscreen()}
    catch{main.classList.toggle('expanded')}
    document.activeElement?.blur();
  };
  $('#retry').onclick=start;$('#pause').onclick=toggle;
  for(const k of ['classic','after'])$('#'+k).onclick=e=>{select(k);e.target.blur()};
  for(const b of all('[data-key]')){
    b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);if(!run||run.phase!=='playing'){toggle();return}input._virtualPress(b.dataset.key)};
    b.onlostpointercapture=()=>input._virtualRelease(b.dataset.key);
  }
  if(m.touchLayout==='swipe'){
    let x,y;
    on(canvas,'pointerdown',e=>{x=e.clientX;y=e.clientY});
    on(canvas,'pointermove',e=>{
      if(!e.buttons)return;
      const dx=e.clientX-x,dy=e.clientY-y;
      if(Math.max(Math.abs(dx),Math.abs(dy))>15){
        input._pulse(Math.abs(dx)>Math.abs(dy)?dx>0?'right':'left':dy>0?'down':'up');
        x=e.clientX;y=e.clientY;
      }
    });
  }
  select(mode);
  return {game:true,pause,key(k){
    if(k==='back'){if(run?.phase==='playing')pause();else location.hash='floor'}
    else if(k==='start'||(k==='a'&&run?.phase!=='playing'))toggle();
    else if(['left','right'].includes(k)&&!run)select(k==='left'?'after':'classic');
    else input._virtualPress(k);
    return true;
  },tick(dt){
    if(input._takeRaw('KeyR'))start();
    if(input._takeRaw('KeyP'))toggle();
    if(run?.phase!=='playing'){
      if(input._takeRaw('Enter')||input._takeRaw('Space')||input._takeMetaPointerPress())toggle();
      else if(!run&&!p.reduce&&(elapsed+=dt)>.05){attract(3);elapsed=0}
      return;
    }
    acc+=dt;
    while(acc>=1/60&&run.phase==='playing'){
      input._beginStep(true);run.step();acc-=1/60;
    }
    playTheme();run.paint(ctx);display();
  }};
}
