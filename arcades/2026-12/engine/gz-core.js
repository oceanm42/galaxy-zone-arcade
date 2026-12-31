(function(){
  'use strict';
  const games = new Map();
  GZ.boot = config=>games.set(config.slug,config);
  GZ.games=games;
  const silent=new Proxy({}, {get:()=>()=>{}});
  // The same simulation drives the cabinet attract screen and paid-in runs.
  GZ.session=function(m,mode,input,preview,notify){
    const game=games.get(m.slug), key=m.slug+'-'+mode, p=GZ.data;
    const g={
      width:800,height:600,state:{},input,draw:GZ.Draw,
      sprite(ctx,x,y,scale){GZ.Draw.sprite(ctx,m,x,y,scale,g.time)},
      get mode(){return mode},get night(){return mode==='after'},
      audio:preview?silent:GZ.Audio,fx:preview?silent:GZ.FX,
      get high(){return p.scores[key]||0},
      addScore(n){g.score+=n},
      setLives(n){g.lives=n},
      setLevel(n){
        g.level=n;
        if(m.levelGoal)g.progress(n-1);
      },
      progress(n){
        if(!g.night||g.phase!=='playing')return;
        g.count=Math.max(g.count,Math.min(n,m.target));
        if(!preview&&g.count>=m.target&&!p.stamps.includes(m.slug)){
          p.stamps.push(m.slug);
          GZ.save();
          g.audio.play('stamp');
          notify(p.stamps.length);
        }
      },
      gameOver(){
        if(g.phase!=='playing')return;
        g.phase='gameover';
        if(preview)return;
        if(g.score>g.high){
          p.scores[key]=g.score;GZ.save();g.audio.play('highscore');
        }else g.audio.play('gameover');
      },
      reset(){
        Object.assign(g,{state:{},score:0,lives:0,level:1,time:0,count:0,phase:'playing'});
        g.fx.reset();
        game.init(g);
        if(!preview){
          p.plays[m.slug]=(p.plays[m.slug]||0)+1;
          GZ.save();g.audio.play('coin');
        }
      },
      step(){
        if(g.phase!=='playing')return;
        game.update(g,1/60);
        g.fx.update(1/60);g.time+=1/60;
      },
      paint(ctx){
        ctx.save();
        ctx.clearRect(0,0,800,600);
        GZ.Draw.scenery(ctx,m,g.time,g.level);
        if(!preview){
          const offset=g.fx.getShakeOffset();ctx.translate(offset.x,offset.y);
        }
        game.render(g,ctx);
        g.fx.render(ctx);
        ctx.restore();
      }
    };
    return g;
  };
})();
