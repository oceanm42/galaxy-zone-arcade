GZ.Draw.sprite=function(ctx,m,x,y,scale,t){
  const frame=!GZ.data.reduce && Math.floor(t*3)%2;
  const rows=m.art.match(/../g);
  x=Math.round(x)-4*scale;y=Math.round(y)-4*scale;
  for(let r=0;r<8;r++){
    const bits=parseInt(rows[r],16);
    ctx.fillStyle=r===1?'#fffce2':r>5?'#ff9966':m.accent;
    for(let c=0;c<8;c++)if(bits&(128>>c))
      ctx.fillRect(x+c*scale,y+(r+(frame&&r>5&&c%2?1:0))*scale,scale,scale);
  }
};
// Rain on the front window. Buildings, bridge, lamps and pedestrians use a 480px grid.
GZ.street=function(canvas){
  const c=canvas.getContext('2d');
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(Math.floor(x),Math.floor(y),w,h)}
  return function(t){
    if(GZ.data.reduce)t=0;
    const sky=c.createLinearGradient(0,0,0,116);
    ['#110f32','#512e72','#e66a7b','#352355'].forEach((v,i)=>sky.addColorStop(i/3,v));
    box(0,0,480,120,sky);
    for(let i=0;i<34;i++){
      let x=i*15,h=12+i*37%46;
      box(x,90-h,14,h,'#201839');
      for(let j=0;j<h-6;j+=6)for(let k=2;k<13;k+=4)
        if((j+k*i)%7<3)box(x+k,93-h+j,2,3,i%3?'#bf6979':'#f9b06e');
    }
    for(let x of [48,416]){
      box(x,24,3,65,'#100e25');box(x+10,24,3,65,'#100e25');
      for(let j=0;j<4;j++)box(x,26+j*12,11,2,'#100e25');
      for(let i=-65;i<65;i++)box(x+6+i,24+Math.sqrt(Math.abs(i))*5,1,2,'#181529');
    }
    box(0,68,480,4,'#120f24');box(0,89,480,31,'#151328');
    for(let i=0;i<250;i++)box((i*47)%480,91+i*13%28,1+i%10,1,['#44315a','#241937','#8b4668'][i%3]);
    for(let i=0;i<9;i++){
      let x=(i*71+t*(i%2?6:-5)+4800)%480;
      box(x,76,5,5,'#100c21');box(x-1,81,7,9,'#100c21');
      box(x-6,75,17,2,'#100c21');box(x-3,73,11,3,'#100c21');
      box(x,90,2,4,'#100c21');box(x+4,90,2,4,'#100c21');
    }
    for(let i=0;i<240;i++){
      let y=(i*59+t*77)%120;
      box((i*113-y*.3+480)%480,y,1,3,'#dfceff40');
    }
  };
};

// Scenic layers stay below the playfield, clear of collision markers.
GZ.Draw.scenery=function(ctx,m,t,level){
  if(GZ.data.reduce)t=0;
  const n=m.number;
  function rect(x,y,w,h,color){
    ctx.fillStyle=color;
    ctx.fillRect(Math.round(x),Math.round(y),w,h);
  }
  rect(0,0,800,600,'#080819');
  const glow=ctx.createLinearGradient(0,0,0,600);
  glow.addColorStop(0,m.accent+'09');glow.addColorStop(.6,'#24134355');glow.addColorStop(1,m.accent+'19');
  rect(0,0,800,600,glow);
  if([2,3,6,10,12,14,16].includes(n)){
    for(let i=0;i<70;i++){
      const d=i%3+1;
      rect((i*173+800-(t*d*4)%800)%800,(i*i*13+n*37)%600,d,d,'#dcecff35');
    }
    const x=120+(n*89+level*61)%560,y=88+(n*67+level*37)%285;
    for(let i=-16;i<=16;i++){
      const w=Math.floor(Math.sqrt(256-i*i))*5;
      rect(x-w,y+i*5,w*2,5,i%6===0?'#ac81dc18':m.accent+'0c');
    }
    for(let i=-20;i<=20;i++)rect(x+i*6,y-i*2,9,4,m.accent+'13');
  }
  if([1,4,8,10,13,15].includes(n)){
    for(let i=0;i<32;i++){
      const x=i*25,h=32+((i*57+n*19)%112);
      rect(x,600-h,23,h,'#0c0c21');
      for(let j=8;j<h-4;j+=13)if((j+i)%3)rect(x+5,600-h+j,10,5,m.accent+'22');
    }
  }
  if([7,8,9].includes(n)){
    for(let i=0;i<=800;i+=40)rect(i,0,1,600,m.accent+'0b');
    for(let i=0;i<600;i+=40)rect(0,i,800,1,m.accent+'0b');
  }
  if([1,4,13].includes(n)){
    for(let i=0;i<2;i++){
      const x=i?735:65;
      rect(x-2,0,4,74,'#443352');
      rect(x-32,72,64,65,'#241537');
      rect(x-29,75,58,59,'#0f1028');
      GZ.Draw.sprite(ctx,m,x,103,5,t);
    }
  }
};
