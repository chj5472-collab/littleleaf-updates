// Rail coordinates follow the top surface. Car centres are spaced along the tangent.
const trainPassSeconds=2.65;
const trainDepartureInterval=0.5;
const trainFinishAt=4*trainDepartureInterval+trainPassSeconds;
let activeRailway=null;
function updateRailway(dt){
 if(action?.kind==='ragnarok'&&!action.cutin){
  activeRailway=action;
  action=null;
 }
 const sequence=activeRailway;
 if(!sequence)return;
 if(sequence.map!==p.map||p.hp<=0||!isMechanic()){activeRailway=null;return;}
 sequence.elapsed+=dt;
 advanceRagnarok(sequence);
 if(sequence.elapsed>=sequence.duration)activeRailway=null;
}
function trainImage(id){return portraitLayer('ragnarok-'+id,'mechanic');}
function startRagnarok(){
 for(const part of ['appear','vanish','finish'])for(let i=0;i<3;i++)trainImage(part+i);
 for(let i=0;i<5;i++)trainImage('car'+i);
 return {kind:'ragnarok',cutin:true,wait:0,elapsed:0,duration:trainFinishAt+2,hit:true,dir:p.dir,
  power:basicPower()*mechanicMobileMultiplier(),map:p.map,trains:[],shots:[],nextWheel:0};
}
function trainPass(a,index){
 const boss=mobs.find(m=>m.alive&&(m.king||m.boss||m.isBoss));
 a.cx=boss?.x??(cam+W/2);
 a.cy=boss?boss.y-monsterHitHeight(boss)*.42+45:[GROUND,GROUND-155,GROUND-140,GROUND-140,GROUND-228][index];
 const dir=(index%2?-1:1)*a.dir,slope=[0,0,.30,.30,0][index];
 a.dx=dir/Math.hypot(1,slope);a.dy=slope/Math.hypot(1,slope);
 a.struck.clear();a.nextShot=a.elapsed+.34;a.nextWheel=a.elapsed;a.pass=index;
 leafSound.play(index===0?'railHorn':'railWhistle');
}
function trainPosition(a,along,lift=0){return {x:a.cx+a.dx*along,y:a.cy+a.dy*along-lift};}
function trainLead(a){return -W*.61+(a.elapsed-a.pass*trainDepartureInterval-.19)*(W*1.22+5*180)/(trainPassSeconds-.48);}
function trainFire(a,car,from){
 const candidates=mobs.filter(m=>m.alive&&Math.hypot(m.x-from.x,m.y-from.y)<640)
 .sort((m,n)=>Number(!!(n.king||n.boss||n.isBoss))-Number(!!(m.king||m.boss||m.isBoss))||Math.abs(m.x-from.x)-Math.abs(n.x-from.x));
 const first=candidates[0];if(!first)return;
 const point=m=>({x:m.x,y:m.y-monsterHitHeight(m)*.5});
 const hit=(m,k)=>damageMob(m,'ragnarok',Math.sign(m.x-from.x)||a.dir,a.power*k,0,false);
 const trace=(start,end)=>a.shots.push({car,start,end,at:a.elapsed});
 let end=point(first);
 if(car===2){a.shots.push({car,start:from,end,at:a.elapsed,target:first});return;}
 if(car===3){
  let prev=from;
  for(const m of candidates.slice(0,4)){end=point(m);if(Math.hypot(end.x-prev.x,end.y-prev.y)> (prev===from?650:205))continue;trace(prev,end);hit(m,.8);prev=end;}
 }else if(car===4){
  const angle=Math.atan2(end.y-from.y,end.x-from.x);
  end={x:from.x+Math.cos(angle)*720,y:from.y+Math.sin(angle)*720};trace(from,end);
  for(const m of mobs)if(m.alive&&segmentCrossesMonster(m,from.x,from.y,end.x,end.y,10,10))hit(m,1.1);
 }else{trace(from,end);hit(first,.72);}
}
function advanceRagnarok(a){
 const t=a.elapsed;
 a.shots=a.shots.filter(q=>{
  const age=t-q.at;if(q.car!==2)return age<.17;
  if(q.target.alive){q.end.x=q.target.x;q.end.y=q.target.y-monsterHitHeight(q.target)*.5;}
  if(age<.29)return true;
  for(const m of mobs)if(m.alive&&Math.hypot(m.x-q.end.x,m.y-monsterHitHeight(m)*.5-q.end.y)<85)
   damageMob(m,'ragnarok',a.dir,a.power*1.15,0,false);
  q.car=5;q.at=t;return true;
 });
 while(a.trains.length<5&&a.trains.length*trainDepartureInterval<=t+1e-8){
  const index=a.trains.length;
  const train={dir:a.dir,power:a.power,elapsed:index*trainDepartureInterval,struck:new Set()};
  trainPass(train,index);
  a.trains.push(train);
 }
 if(t<trainFinishAt&&t>=a.nextWheel){
  leafSound.play('railClack');a.nextWheel+=.25;
 }
 for(const train of a.trains){
  train.elapsed=t;
  train.shots=a.shots;
  if(t<train.pass*trainDepartureInterval+trainPassSeconds)advanceTrain(train);
 }
 if(t>=trainFinishAt&&!a.finale){
  a.finale=true;leafSound.play('railHorn');
 }
 if(t>=trainFinishAt+12/18&&!a.exploded){
  a.exploded=true;leafSound.play('railCrash');
  for(const m of [...mobs])if(m.alive)damageMob(m,'ragnarok',a.dir,a.power*10,0,false);
 }
}
function advanceTrain(a){
  const t=a.elapsed;
  const lead=trainLead(a),tail=lead-5*180;
  const shoot=t>=a.nextShot;if(shoot)a.nextShot+=.32;
  for(let i=0;i<5;i++){
   const pos=trainPosition(a,lead-180*(i+.5),42);
   if(i&&shoot&&Math.abs(pos.x-cam-W/2)<W*.62)trainFire(a,i,pos);
  }
  for(const m of mobs)if(m.alive&&!a.struck.has(m)){
   const along=(m.x-a.cx)/a.dx,rail=a.cy+a.dy*along;
   if(along>=tail-20&&along<=lead+20&&m.y>=rail-84&&m.y-monsterHitHeight(m)<=rail+6){
    a.struck.add(m);damageMob(m,'ragnarok',Math.sign(a.dx),a.power*2,0,false);
   }
  }
}
function trainFrame(id,f,x,y,w,h){
 const im=trainImage(id+Math.floor(f/12));if(!im.naturalWidth)return;
 const sw=im.naturalWidth/4,sh=im.naturalHeight/3;
 ctx.drawImage(im,f%4*sw,Math.floor(f%12/4)*sh,sw,sh,x,y,w,h);
}
function drawRagnarok(a){
 if(a.cutin)return;
 ctx.save();ctx.imageSmoothingEnabled=true;
 for(const train of a.trains){
  if(train.elapsed>=train.pass*trainDepartureInterval+trainPassSeconds)continue;
  drawTrain(train);
 }
 if(a.elapsed>=trainFinishAt){

  const f=Math.min(35,Math.floor((a.elapsed-trainFinishAt)*18));
  trainFrame('finish',f,cam+W/2-370,GROUND-636,740,740);
 }
 for(const q of a.shots){
  const age=a.elapsed-q.at,ex=q.end.x,ey=q.end.y,sx=q.start.x,sy=q.start.y;
  if(q.car===2||q.car===5){
   const u=Math.min(1,age/.29),im=portraitLayer('titan-homing','mechanic');
   if(q.car===5){ctx.fillStyle='#ffd36c';ctx.beginPath();ctx.arc(ex,ey,8+age*155,0,Math.PI*2);ctx.strokeStyle='#ffb63f';ctx.stroke();}
   else if(im.naturalWidth){ctx.save();ctx.translate(sx+(ex-sx)*u,sy+(ey-sy)*u-120*u*(1-u));ctx.rotate(Math.atan2(ey-sy-120*(1-2*u),ex-sx));ctx.drawImage(im,-17,-9,34,17);ctx.restore();}
   continue;
  }
  ctx.beginPath();ctx.moveTo(sx,sy);
  if(q.car===3)for(let j=1;j<8;j++)ctx.lineTo(sx+(ex-sx)*j/8,sy+(ey-sy)*j/8+(j%2?9:-9));
  ctx.lineTo(ex,ey);ctx.strokeStyle=q.car===1?'#ffc361':'#40ddff';ctx.lineWidth=q.car===4?9:3;ctx.stroke();ctx.strokeStyle='white';ctx.lineWidth=q.car===4?3:1;ctx.stroke();
 }
 ctx.restore();
}

function drawTrain(a){
  const lead=trainLead(a);
  ctx.save();ctx.translate(a.cx,a.cy);ctx.scale(Math.sign(a.dx),1);ctx.rotate(Math.atan2(a.dy,Math.abs(a.dx)));
  for(let x=-960;x<960;x+=320){
   const build=(lead+430-x)/320,fade=(lead-900-x)/320;
   if(build<=0||fade>=1)continue;
   trainFrame(fade>0?'vanish':'appear',Math.min(35,Math.floor(36*(fade>0?fade:build))),x,-24,321,80);
  }
  for(let i=4;i>=0;i--){
   const im=trainImage('car'+i);if(im.naturalWidth)ctx.drawImage(im,lead-180*(i+1),-100,184,102);
  }
  ctx.restore();
}
