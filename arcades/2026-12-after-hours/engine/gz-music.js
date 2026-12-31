// Load one local MP3 at a time. Classic script wrappers also work under file://,
// where browsers may deny fetch and cross-origin Web Audio media sources.
(function(){
  'use strict';
  const base = document.currentScript && new URL('../music/', document.currentScript.src);
  const buffers = new Map();
  let ctx, bus, desired, playing, pending, entered = false, paused = false;
  let offset = 0;

  async function load(name) {
    if (buffers.has(name)) return buffers.get(name);
    const script = document.createElement('script');
    script.src = new URL(name + '.js', base);
    const job = new Promise((resolve,reject)=>{
      script.onload = ()=>resolve(script.track);
      script.onerror = ()=>reject(Error('Missing music cue'));
      document.head.append(script);
    }).then(encoded=>{
      const bytes = Uint8Array.from(atob(encoded), char=>char.charCodeAt(0));
      return ctx.decodeAudioData(bytes.buffer);
    }).finally(()=>script.remove());
    buffers.set(name,job);
    try {
      const buffer = await job;
      // Keep at most three decoded tracks between scene changes.
      while(buffers.size>3)buffers.delete(buffers.keys().next().value);
      return buffer;
    } catch(error) {
      buffers.delete(name);
      throw error;
    }
  }

  function fadeOut(seconds) {
    if(!playing)return;
    const {gain,source}=playing, now=ctx.currentTime;
    const current=gain.gain.value;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(current,now);
    gain.gain.linearRampToValueAtTime(0,now+seconds);
    source.stop(now+seconds);
    playing=null;
  }

  function mix() {
    if(!bus)return;
    const data=GZ.data;
    const volume=GZ.Audio.muted||data.musicMuted||document.hidden?0:data.music;
    bus.gain.setTargetAtTime(volume,ctx.currentTime,.015);
  }

  async function sync() {
    if(!ctx||paused||!desired||desired===pending||playing?.name===desired)return;
    const name=desired;
    pending=name;
    try {
      const buffer=await load(name);
      if(desired!==name||paused||playing?.name===name)return;
      const source=ctx.createBufferSource(),gain=ctx.createGain(),now=ctx.currentTime;
      source.buffer=buffer;
      source.loop=name!=='victory';
      if(name==='floor'){
        source.loopStart=16;
        // The entrance fades up after 1.3s of preroll.
        if(!offset)offset=entered?16:1.2;
        entered=true;
      }
      source.connect(gain).connect(bus);
      fadeOut(.32);
      gain.gain.setValueAtTime(0,now);
      gain.gain.linearRampToValueAtTime(1,now+.25);
      source.start(now,offset);
      playing={source,gain,name,start:now-offset};
      offset=0;
    } catch {
      // A missing or undecodable music file must never interrupt play.
      if(desired===name)fadeOut(.15);
    } finally {
      if(pending===name)pending=null;
    }
  }

  GZ.Music={
    unlock(context){
      if(!context||ctx)return;
      ctx=context;
      bus=ctx.createGain();
      bus.gain.value=0;
      bus.connect(ctx.destination);
      mix();sync();
    },
    mix,
    cue(name){
      if(name!==desired)offset=0;
      desired=name;
      paused=false;
      if(!name)fadeOut(.25);
      else sync();
    },
    pause(){
      if(paused)return;
      paused=true;
      if(playing && playing.name===desired){
        const elapsed=ctx.currentTime-playing.start;
        const {duration}=playing.source.buffer;
        const from=playing.source.loopStart;
        offset=elapsed<duration?elapsed:from+(elapsed-from)%(duration-from);
      }
      fadeOut(.06);
    },
    get unlocked(){return !!ctx},
    get current(){return playing?.name},
    get selected(){return desired}
  };
})();
