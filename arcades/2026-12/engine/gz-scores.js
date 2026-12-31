(function () {
  'use strict';
  const key = 'gza.v3', defaults = {
    version:3, scores:{}, modes:{}, stamps:[], plays:{}, notes:[], endings:[],
    keys:{}, dead:.25, volume:.55, music:.35, musicMuted:false, rain:.25, muted:false, crt:false,
    reduce:matchMedia('(prefers-reduced-motion: reduce)').matches, flash:false,
    palette:false, revealed:false
  };
  const ids = GZ_MANIFEST.map(m=>m.slug);
  function validate(p) {
    if (!p || p.version!==3) throw Error('Unknown save');
    // Earlier December cards predate the soundtrack.
    if(!Object.hasOwn(p,'music'))p.music=.35;
    if(!Object.hasOwn(p,'musicMuted'))p.musicMuted=false;
    for(const k in defaults) if(typeof p[k]!==typeof defaults[k] || p[k]===null ||
      Array.isArray(p[k])!==Array.isArray(defaults[k])) throw Error(k);
    for(const k of ['volume','rain','dead','music']) if(!(p[k]>=0 && p[k]<=1)) throw Error(k);
    for(const k of ['stamps','notes','endings']) {
      const valid = k==='endings'?['lit','gold']:ids;
      if(p[k].some(id=>!valid.includes(id))) throw Error(k);
      p[k]=[...new Set(p[k])];
    }
    for(const k of ['scores','plays','modes']) for(const [id,v] of Object.entries(p[k])) {
      if(!ids.some(x=>k==='scores'?[x+'-classic',x+'-after'].includes(id):x===id)) throw Error(id);
      if(k==='modes'?!['after','classic'].includes(v):!Number.isSafeInteger(v)||v<0) throw Error(k);
    }
    for(const [a,v] of Object.entries(p.keys))
      if(!['up','down','left','right','a','b'].includes(a)||!/^Key[A-Z]$/.test(v)) throw Error(a);
    return p;
  }
  let data=defaults;
  function warning(){document.querySelector('#warning').hidden=false}
  try {const raw=localStorage.getItem(key); if(raw)data=validate(JSON.parse(raw))}
  catch {warning()}
  function save(){
    try {localStorage.setItem(key,JSON.stringify(data))}
    catch {warning()}
  }
  window.GZ={data,save,validate,Scores:{
    isMuted:()=>data.muted, setMuted:v=>{data.muted=v;save()}
  }};
})();
