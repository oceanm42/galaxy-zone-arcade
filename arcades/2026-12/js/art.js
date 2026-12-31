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
