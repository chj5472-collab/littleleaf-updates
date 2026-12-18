'use strict';
// Combat time only. The encounter lives on the spawned monster, never on a save.
const StoryCrystal=(()=>{
 const radius=84,half=26;
 function tick(m,dt){
  if(!m.alive)return false;
  const a=m.crystal??={phase:'rest',left:1.4,wave:false};
  if(a.phase==='rest'){
   a.left-=dt;
   if(a.left<=0&&m.stun<=0){
    a.phase='warn';a.duration=a.wave ? .95 : 1.15;a.left=a.duration;
    a.x=a.wave?m.x:p.x;a.r=0;a.hit=false;
   }
   return false;
  }
  if(a.phase==='warn'){
   a.left-=dt;
   if(a.left>0)return false;
   a.phase='strike';a.left=a.wave?Math.max(WORLD-a.x,a.x)/580+.1:.32;
   leafSound.play(a.wave?'worldTreeRootSlam':'adventurerRockHit');
  }
  const previous=a.r;
  if(a.wave)a.r+=580*dt;
  a.left-=dt;
  const d=Math.abs(p.x-a.x),height=GROUND-p.y;
  const inside=a.wave?height<=42&&d>=previous-half&&d<=a.r+half:d<=radius&&height<=112;
  const hit=inside&&!a.hit&&immune<=0&&!Story.god;
  if(hit)a.hit=true;
  if(a.left<=0){
   a.phase='rest';a.wave=!a.wave;a.left=m.hp<=m.maxHP/2?1.1:1.7;
  }
  return hit;
 }
 function shard(x,h,w){
  const y=GROUND;
  ctx.beginPath();ctx.moveTo(x-w,y);ctx.lineTo(x-w,y-h*.68);
  ctx.lineTo(x,y-h);ctx.lineTo(x+w,y-h*.72);ctx.lineTo(x+w,y);
  ctx.closePath();ctx.fillStyle='#713dd7';ctx.fill();
  ctx.strokeStyle='#291544';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();ctx.moveTo(x,y-h);ctx.lineTo(x+w,y-h*.72);ctx.lineTo(x,y-3);
  ctx.fillStyle='#d8adff';ctx.fill();
  ctx.fillStyle='#fff0ff';ctx.fillRect(x-2,y-h+3,4,h*.26);
 }
 // Save only the fall position. The camera and particles restart on a fresh load.
 let reveal=null;
 function aftermath(){
  if(!started||window.leafLoading)return;
  const state=p.story;
  if(reveal||!Number.isFinite(state?.crystalX)||state.id!=='boss'||state.status!=='active'||state.count!==1||
    Story.paused||menuOpen||action||p.vy||p.y!==GROUND||!Story.match())return;
  const x=Math.max(40,Math.min(WORLD-40,state.crystalX));
  const scene=reveal={state,x,map:p.map,u:0};
  const steps=[
   {type:'face',dir:x>=p.x?1:-1},
   {type:'focus',x,y:GROUND-84,zoom:1.38,ms:480},
   {type:'actor',ms:1550,update(u){
    if(scene.u<.21&&u>=.21)leafSound.play('adventurerRockHit');
    scene.u=u;
   }},
   {type:'say',who:'player',line:'…수정이 깨진 자리에 잎이 한 장 남았어.'},
   {type:'focus',x:p.x,y:GROUND-80,zoom:1,ms:520}
  ];
  StoryEvents.play(steps).then(result=>{
   if(reveal!==scene)return;
   reveal=null;
   if(p.story!==state||p.map!==scene.map||!['skip','complete'].includes(result))return;
   delete state.crystalX;save();hud();
   if(Story.match()&&state.status==='active')Story.converse();
  });
 }
 function drawReveal(){
  if(!reveal||reveal.state!==p.story||reveal.map!==p.map)return;
  const {x,u}=reveal,t=Math.max(0,(u-.21)/.79);
  ctx.save();
  if(!t){
   ctx.translate(Math.round(2*Math.sin(u*160)),0);
   shard(x-17,31,12);shard(x+14,42,15);shard(x,66,15);
  }else{
   ctx.translate(x,GROUND-35);
   for(let i=0;i<20;i++){
    const vx=(i%2?1:-1)*(34+i*9),vy=86+(i*61)%240;
    const y=385*t*t-vy*t;
    if(y>35)continue;
    ctx.save();ctx.translate(vx*t,y);ctx.rotate(i+t*8);
    ctx.globalAlpha=1-t;ctx.fillStyle=i%2?'#b581ff':'#f7deff';
    ctx.fillRect(-3,-6,6,12);ctx.restore();
   }
   ctx.translate(14*Math.sin(Math.PI*t),-64*Math.sin(Math.PI*t)-112*t);
   const glow=ctx.createRadialGradient(0,0,1,0,0,68);
   glow.addColorStop(0,'#fae2ff');glow.addColorStop(1,'#b871ff00');
   ctx.fillStyle=glow;ctx.fillRect(-68,-68,136,136);
   ctx.rotate(-.45+Math.sin(t*7)*.48);
   ctx.fillStyle='#20132e';ctx.strokeStyle='#dbb6ff';ctx.lineWidth=2;
   ctx.beginPath();ctx.moveTo(-20,10);ctx.quadraticCurveTo(-18,-15,20,-15);
   ctx.lineTo(12,-6);ctx.lineTo(24,-7);ctx.quadraticCurveTo(12,15,-20,10);
   ctx.fill();ctx.stroke();ctx.beginPath();ctx.moveTo(-27,15);ctx.lineTo(10,-4);ctx.stroke();
  }
  ctx.restore();
 }
 function draw(){
  drawReveal();
  for(const m of mobs){
   if(!m.storyBoss||!m.alive)continue;
   const a=m.crystal;
   if(!a||a.phase==='rest')continue;
   ctx.save();
   const x=Math.round(a.x),y=GROUND;
   if(a.phase==='warn'){
    const t=1-a.left/a.duration,w=a.wave?45:radius;
    ctx.fillStyle='#301434ac';ctx.fillRect(x-w,y-10,2*w,14);
    ctx.fillStyle=a.wave?'#6ef1ff':'#ff667c';
    ctx.fillRect(x-w,y-7,2*w,5);
    if(a.wave){
     for(const sign of [-1,1])for(let i=0;i<3;i++){
      const u=x+sign*(24+i*18+Math.floor(t*18));
      for(let j=-4;j<=4;j++)ctx.fillRect(u-sign*Math.abs(j)*2,y-24+j*2,5,3);
     }
    }else{
     ctx.globalAlpha=.18+.17*t;ctx.fillRect(x-w,y-112,2*w,112);ctx.globalAlpha=1;
     for(const edge of [x-w,x+w-3])ctx.fillRect(edge,y-112,3,112);
    }
    const label=a.wave?'충격파  ·  '+(keyName(bindings.jump)||'↑')+' 점프':'수정 가시  ·  붉은 영역 피하기';
    const cx=Math.max(cam+128,Math.min(cam+W-128,x));
    const top=Story.crystalWarningTop?.(cx,y-192)??y-192;
    ctx.fillStyle='#201732ee';ctx.fillRect(cx-116,top,232,36);
    ctx.fillStyle=a.wave?'#71edff':'#ff8091';ctx.fillRect(cx-116,top+33,232*t,3);
    text(ctx,label,cx,top+23,16,'#fff8e5');
   }else if(a.wave){
    for(const sign of [-1,1]){
     const u=Math.round(x+sign*a.r);
     ctx.fillStyle='#1c284c';ctx.fillRect(u-half,y-6,2*half,8);
     for(let i=-1;i<=1;i++){
      const v=u+16*i,h=42-Math.abs(i)*12;
      ctx.fillStyle='#3981cf';ctx.fillRect(v-7,y-h,14,h);
      ctx.fillStyle='#96faff';ctx.fillRect(v-7,y-h,14,6);
      ctx.fillStyle='white';ctx.fillRect(v-3,y-h+2,6,3);
     }
    }
   }else{
    for(let i=-3;i<=3;i++)shard(x+24*i,112-13*Math.abs(i),12);
   }
   ctx.restore();
  }
 }
 return {tick,draw,aftermath};
})();
