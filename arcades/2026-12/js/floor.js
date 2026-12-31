'use strict';
function demo(m,mode,canvas){
  const ctx=canvas.getContext('2d'),k=canvas.width/800;
  ctx.scale(k,k);
  let n=0;
  const dir=()=>['left','up','right','down'][Math.floor(n/54)%4];
  const input={isDown:a=>a==='a'||a===dir(),pressed:a=>n%18===1&&(a===dir()||a==='a'),
    get pointer(){return {x:400+230*Math.sin(n/60),y:200,pressed:n%44===1}}};
  const sim=GZ.session(m,mode,input,true);
  sim.reset();
  return (steps)=>{
    for(let i=0;i<steps;i++){
      if(sim.phase==='gameover'||n>780){sim.reset();n=0}
      n++;sim.step();
    }
    sim.paint(ctx);
  };
}
function floor(hash){
  GZ.Music.cue('floor');
  const count=p.stamps.length, revealed=m=>!m.isNew||p.revealed;
  main.innerHTML=`
    <nav><a href="../../index.html">← All locations</a><b>GZ / 04 &nbsp; PORTLAND, OR</b>
      <a href="#card">★ ${count}/16</a><button id="musicToggle"></button><a href="#settings">Settings</a></nav>
    <header><canvas width="480" height="120"></canvas><div><small>SAL’S GALAXY ZONE &nbsp; ★ &nbsp; DEC 2026</small>
    <h1>AFTER HOURS</h1><small>16 MACHINES &nbsp; • &nbsp; FREE PLAY</small></div></header>
    <section class="links"><a href="#floor">Arcade floor</a><a href="#directory">Directory</a><a href="#card">Punch card</a><a href="#wall">Score wall</a><a href="#story">Sal’s story</a>
    <a href="#bench">Repair bench ${count>=8?'⚡':''}</a></section>
    <article></article><footer>SE FOSTER RD &nbsp; / &nbsp; EST. 1978 &nbsp; / &nbsp; ASTRA 6.3</footer>`;
  const active=document.querySelector('.links a[href="#'+(['directory','card','wall','story','bench'].includes(hash)?hash:'floor')+'"]');
  if(active)active.setAttribute('aria-current','page');
  const article=$('article'),street=GZ.street($('header canvas'));
  let demos=[],elapsed=0,index=0;
  const row=m=>`<a class="row" href="#${revealed(m)?m.slug:'delivery'}"><b>${p.stamps.includes(m.slug)?'★':'·'} ${title(m)}</b><span>${!revealed(m)?'Open the parcel':hash==='wall'?
     (p.scores[m.slug+'-classic']||0)+' / '+(p.scores[m.slug+'-after']||0)+' • '+['Ed','Lou','June'][m.number%3]+' bets you can beat '+m.number*250:
     hash==='card'?m.goal:m.blurb}</span></a>`;
  if(['directory','card','wall'].includes(hash)){
    article.innerHTML='<h2>'+({directory:'Quick play',card:(count===16?'Golden ':'')+'Punch card • '+count+'/16',wall:'Best scores • Classic / After Hours'})[hash]+'</h2>'+
      (hash==='card'?`<p>Earn one stamp per machine in After Hours. Your card travels with you on this device.</p>
        <div class="rewards">${['1 • Welcome','4 • Sunset paint','8 • Midnight access','12 • Night owl','16 • Golden card'].map((v,i)=>`<b class="${count>=[1,4,8,12,16][i]?'lit':''}">${v}</b>`).join('')}</div>
        <p>${count?'“First one’s the hardest. Keep that card dry.” — Sal':'Pick any machine to begin.'} ${p.endings.includes('gold')?'🪙 Golden quarter':p.endings.includes('lit')?'⚡ Lights on':''}</p>
        <p>Service notes ${p.notes.length}/16 • Machines tried ${Object.keys(p.plays).length}/16</p>`:'')+catalog.map(row).join('');
  }else if(hash==='settings')settings(article);
  else if(hash==='delivery'){
    article.innerHTML='<div class="crate">FRAGILE<br>↑ &nbsp; ↑<br>FOR SAL</div><button id="open">Cut the twine</button>';
    $('#open').focus();$('#open').onclick=()=>{
      p.revealed=true;GZ.save();GZ.Audio.play('warp');$('.crate').classList.add('open');
      $('#open').disabled=true;const id=setTimeout(()=>location.hash=catalog[15].slug,p.reduce?0:850);
      lifetime.signal.onabort=()=>clearTimeout(id);
    };
  }else if(hash==='bench'){
    article.innerHTML='<h2>Sal’s repair bench</h2><p>Gone for coffee. The spare fuse is under the register. Come back with eight stamps. — Sal</p><a href="#card">Check my card →</a>';
  }else if(hash==='story'){
    article.innerHTML=`<h2>Sal’s ledger</h2><p>In 1978 I signed a lease on Foster Road and bought a broom. By 1982 we were three deep around the machines. The broom had its work cut out for it.</p>
    <p>When I closed in 1995 I put the whole lot in storage. My 73rd birthday came around in 2025 and I figured I’d try talking a computer into putting them back together. Fifteen came on the first afternoon.</p>
    <p>March 2026 brought a second shop. July brought the remodel, a crew of robots and one peculiar delivery. By September folks were standing out in the wet. At 74 I signed another lease. Same street. Still got the broom.</p>
    <h2>December • How I did it</h2><p>Astra 6.3 and I set up the old boards on one side of the bench and the new ones on the other. Same clock, sixty ticks per second. I made the little screens run the games themselves. Otherwise Ed would have noticed.</p>
    <p>I kept two score books. You try telling a kid with a plain paddle that the fellow with a laser beat his record fair and square.</p>
    <details><summary>Three things under the counter</summary>
    <p>A strip of register tape with “15” in blue pencil. A brass key with a number 2 stamped in it. A little curl of packing straw from a rainy Tuesday. Funny what you keep.</p></details>
    <p>Read the service slip on each cabinet to collect my notes. If the lights go out, check the bench.</p>`;
  }else{
    article.innerHTML=`<div class="floor">${catalog.map(m=>`<a class="machine" style="--ink:${m.accent}" href="#${revealed(m)?m.slug:'delivery'}">
      <strong>${title(m)}</strong>
      <div class="screen">${revealed(m)?'<canvas width="240" height="180"></canvas>':'<div class="parcel">? ? ?</div>'}</div>
      <div class="deck"><i></i> ● ●</div><div class="skirt"><canvas width="48" height="48"></canvas>
      <span>${p.stamps.includes(m.slug)?'★ STAMPED':'PLAY ▸'}</span><em>25¢</em></div></a>`).join('')}</div>`;
    all('.machine').forEach((a,i)=>{
      const m=catalog[i];if(!revealed(m))return;
      const draw=demo(m,'after',a.querySelector('.screen canvas'));draw(1);
      GZ.Draw.sprite(a.querySelector('.skirt canvas').getContext('2d'),m,24,22,4,0);
      demos.push({a,draw});
    });
    const last=all('.machine').find(a=>a.hash==='#'+lastCabinet);
    if(last)last.focus();
  }
  if(hash==='card'){
    const scores=Object.values(p.scores);
    const trophies=[
      ['First quarter',Object.keys(p.plays).length>0],
      ['Full house',Object.keys(p.plays).length===16],
      ['Five figures',scores.some(v=>v>=10000)],
      ['Both shifts',catalog.some(m=>p.scores[m.slug+'-classic']&&p.scores[m.slug+'-after'])],
      ['Apprentice',p.notes.length===16],
      ['Local legend',catalog.every(m=>Math.max(p.scores[m.slug+'-after']||0,p.scores[m.slug+'-classic']||0)>m.number*250)]
    ];
    article.insertAdjacentHTML('afterbegin','<h2>Trophy case</h2><div class="rewards">'+
      trophies.map(([t,won])=>'<b class="'+(won?'lit':'')+'">'+(won?'★ ':'☆ ')+t+'</b>').join('')+'</div>');
    if(p.notes.length){
      const journal=document.createElement('details');
      journal.innerHTML='<summary>Collected service slips</summary>'+catalog.filter(m=>p.notes.includes(m.slug)&&revealed(m)).map(m=>'<p><b>'+title(m)+'</b> • '+m.note+'</p>').join('');
      article.append(journal);
    }
  }
  street(0);
  return {tick(dt,t){
    if(p.reduce||document.hidden)return;
    elapsed+=dt;if(elapsed<.05)return;elapsed=0;street(t);
    for(let j=0;j<3&&demos.length;j++){
      const {a,draw}=demos[index++%demos.length],r=a.getBoundingClientRect();
      if(r.top<innerHeight&&r.bottom>0)draw(12);
    }
  }};
}
function settings(el){
  el.innerHTML='<h2>Operator settings</h2>'+
    Object.entries({volume:'Effects',music:'Music volume',musicMuted:'Mute music',rain:'Rain',dead:'Stick dead zone',muted:'Mute all',crt:'CRT glass',reduce:'Reduce motion',flash:'Reduce flashes',palette:'Sunset paint • 4 stamps'}).map(([k,label])=>
    `<label>${label}<input id="${k}" ${typeof p[k]==='boolean'?'type="checkbox" '+(p[k]?'checked':''):'type="range" min="0" max="'+(k==='dead'?.85:1)+'" step=".05" value="'+p[k]+'"'} ${k==='palette'&&p.stamps.length<4?'disabled':''}></label>`).join('')+
    '<p>Arrow keys always work. Choose additional letter keys below. Reload to apply.</p>'+
    ['up','left','down','right','a','b'].map((a,i)=>`<label>${a.toUpperCase()}<select data-action="${a}">${[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].filter(c=>!'MPR'.includes(c)).map(c=>`<option ${(p.keys[a]||'Key'+'WASDZX'[i])==='Key'+c?'selected':''}>${c}</option>`).join('')}</select></label>`).join('')+
    '<button id="apply">Apply keys & reload</button><p><button id="export">Export card</button> <label>Import card<input type="file" id="import" accept=".json"></label></p>';
  all('input:not([type=file])').forEach(e=>e.oninput=()=>{
    if(e.id==='muted')GZ.Audio.toggleMuted();
    else p[e.id]=e.type==='checkbox'?e.checked:+e.value;
    GZ.Audio.mix();GZ.save();musicLabel();
    if(['reduce','palette'].includes(e.id))route();
  });
  $('#apply').onclick=()=>{
    const keys=Object.fromEntries(all('select').map(s=>[s.dataset.action,'Key'+s.value]));
    if(new Set(Object.values(keys)).size!==6)return toast('Use six different keys');
    p.keys=keys;GZ.save();location.reload();
  };
  $('#export').onclick=()=>{
    const link=document.createElement('a');link.download='galaxy-card.json';
    link.href=URL.createObjectURL(new Blob([JSON.stringify(p)],{type:'application/json'}));
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),2000);
  };
  $('#import').onchange=async e=>{
    try{
      const save=GZ.validate(JSON.parse(await e.target.files[0].text()));
      if(confirm('Replace your local punch card, settings and scores?')){
        for(const k of Object.keys(p))p[k]=save[k];
        if(GZ.Audio.muted!==p.muted)GZ.Audio.toggleMuted();
        GZ.save();route();toast('Card loaded. Reload for new key bindings.');
      }
    }catch{toast('Could not read this card. Your data is unchanged.')}
  };
}
