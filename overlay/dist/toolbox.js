// The toolbox follows a short history of the player's motion, including platform jumps.
let toolbox=null;
function updateToolbox(dt){
 if(!isMechanic()){toolbox=null;return;}
 const behind=(distance,dir,x)=>Math.max(20,Math.min(WORLD-20,x-dir*distance));
 if(!toolbox||toolbox.map!==p.map){
  toolbox={map:p.map,x:behind(65,p.dir,p.x),y:p.y,dir:p.dir,trail:[],clock:0,stride:0,row:0,frame:0};
 }
 const pet=toolbox;
 pet.clock+=dt;
 pet.trail.push({t:pet.clock,x:p.x,y:p.y,vy:p.vy,dir:p.dir});
 while(pet.trail.length>1&&pet.trail[1].t<=pet.clock-.18)pet.trail.shift();
 const lead=pet.trail[0];
 const idle=weaponIdleTime-idleStillDuration;
 const catching=idleWeapon==='crossbow'&&idle>=1.36&&idle<2.42&&!action&&!p.vx&&!p.vy;
 const actor=catching?p:lead;
 let goal=behind(catching?48:65,actor.dir,actor.x);
 const ledge=platforms.find(b=>Math.abs(actor.y-b.y)<1&&actor.x>=b.x-12&&actor.x<=b.x+b.w+12);
 if(ledge)goal=Math.max(ledge.x+4,Math.min(ledge.x+ledge.w-4,goal));
 const dx=goal-pet.x;
 const step=dx*(1-Math.exp(-(catching?16:10)*dt));
 pet.x+=step;pet.y=actor.y;
 pet.dir=catching?actor.dir:Math.abs(dx)>4?Math.sign(dx):actor.dir;
 pet.stride+=Math.abs(step);
 pet.row=0;pet.frame=Math.abs(step)>.015?Math.floor(pet.stride/6)%6:0;
 if(catching){
  pet.row=2;pet.frame=[1.36,1.44,1.54,1.68,1.82,2.01].filter(t=>idle>=t).length-1;
 }else if(lead.vy!==0){
  pet.row=1;pet.frame=lead.vy<-480?2:lead.vy<-100?2:lead.vy<130?3:4;
  pet.landing=.09;
 }else if(pet.landing>0){
  pet.row=1;pet.frame=5;pet.landing-=dt;
 }else if(p.vy<0&&lead.vy===0){
  pet.row=1;pet.frame=1;
 }
}
function drawToolbox(){
 if(titan){drawTitan(titan);return;}
 if(!toolbox||!isMechanic())return;
 const pet=toolbox,image=portraitLayer('toolbox','mechanic');
 if(!image.naturalWidth)return;
 ctx.save();ctx.translate(pet.x,pet.y);ctx.scale(pet.dir,1);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,pet.frame*128,pet.row*128,128,128,-26,-118*52/128,52,52);
 ctx.restore();
 const phase=(weaponIdleTime-idleStillDuration-1.48)/.34;
 if(pet.row!==2||phase<0||phase>=1)return;
 const wrench=portraitLayer('toolbox-wrench','mechanic');
 if(!wrench.naturalWidth)return;
 const x0=p.x-p.dir*33,y0=p.y-76;
 ctx.save();ctx.translate(x0+(pet.x-x0)*phase,y0+(pet.y-24-y0)*phase-19*Math.sin(Math.PI*phase));
 ctx.rotate(p.dir*phase*4);ctx.drawImage(wrench,-7,-10,14,20);ctx.restore();
}

// The combat clock starts once the toolbox finishes unfolding.
let titan=null;
let titanHomingImage;
function titanImages(){
 if(!titanHomingImage){
  titanHomingImage=new Image();
  titanHomingImage.src='assets/mechanic/titan-homing.png';
 }
 return ['change','walk','jump','shock','gun','laser','missile','burst0','burst3','impact0','impact1','impact2','impact3'].map(id=>portraitLayer('titan-'+id,'mechanic')).concat(titanHomingImage);
}
// The firing loop uses poses 6–9; frames 36–47 resume on the last sheet.
const titanFinalSheets=['burst0','impact0','impact1','impact2','impact3','burst3'];
function summonTitan(){
 titanImages();
 titan={age:-.84,map:p.map,x:toolbox?.x??p.x,y:toolbox?.y??p.y,dir:p.dir,
  warmIndex:0,power:basicPower(),rank:p.jobSkills?.royalTitan||1,duration:mechanicInstallSeconds('royalTitan'),burstHits:0,nextVolley:0,nextHit:0,missiles:[],pose:'change',frame:0};
 leafSound.play('titanBuild');
}
function titanFloor(x,y){
 return platforms.reduce((floor,b)=>x>=b.x&&x<=b.x+b.w&&b.y>=y-2?Math.min(b.y,floor):floor,GROUND);
}
function titanClamp(x){return Math.max(12,Math.min(WORLD-12,x));}
function titanLock(s){
 const boss=mobs.find(m=>m.alive&&(m.king||m.boss||m.isBoss));
 s.dir=p.dir;
 if(boss){
  s.dir=boss.x>=p.x?1:-1;
  if(boss.x-s.dir*245<20||boss.x-s.dir*245>WORLD-20)s.dir*=-1;
  s.x=titanClamp(boss.x-s.dir*245);
  s.tx=boss.x;s.ty=titanFloor(boss.x,boss.y);
  s.y=titanFloor(s.x,s.ty);
 }else{
  s.x=titanClamp(p.x+s.dir*92);s.y=titanFloor(s.x,p.y);
  s.tx=titanClamp(s.x+s.dir*315);s.ty=titanFloor(s.tx,p.y);
 }
 s.nextHit=s.duration+.6;leafSound.play('titanWarp');
}
// Recasting commands the existing Titan to begin its normal final-attack sequence.
function titanCanFinish(){
 return Boolean(titan&&titan.map===p.map&&titan.age<titan.duration);
}
function finishTitan(){
 if(!titanCanFinish())return false;
 const s=titan;
 s.age=s.duration;
 titanLock(s);
 s.pose='burst';s.frame=0;
 return true;
}
function titanArea(s,x,y,r,h,power){
 for(const m of mobs)if(m.alive&&Math.abs(m.x-x)<=r+monsterHitHalfWidth(m,monsterHitHeight(m))&&m.y>=y-h&&m.y-monsterHitHeight(m)<=y+15)
  damageMob(m,'royalTitan',s.dir,s.power*power,0,false);
}
function updateTitan(dt){
 const s=titan;if(!s)return;
 if(!isMechanic()||p.hp<=0||p.map!==s.map){leafSound.stopBarrage();titan=null;return;}
 s.age+=dt;
 const t=s.age+1e-8;
 // Stagger decoding before the final attack instead of waiting for first draw.
 if(s.warmIndex<titanFinalSheets.length&&t>=6+s.warmIndex*.45){
  const image=portraitLayer('titan-'+titanFinalSheets[s.warmIndex++],'mechanic');
  image.decode?.().catch(()=>{});
 }
 if(t<0){s.frame=Math.max(0,Math.floor((t+.84)/.07));return;}
 const targets=mobs.filter(m=>m.alive&&Math.abs(m.x-s.x)<W*.85).sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x));
 for(const q of s.missiles){
  q.age+=dt;
  if(!q.target?.alive)q.target=targets[0];
  const u=Math.min(1,q.age/.46),m=q.target;
  q.x=q.ox+((m?.x??q.end)-q.ox)*u;
  q.y=q.oy+((m?m.y-monsterHitHeight(m)*.5:q.oy)-q.oy)*u-q.rise*4*u*(1-u);
  if(u>=1&&m?.alive)damageMob(m,'royalTitan',Math.sign(q.x-q.ox)||s.dir,s.power*mechanicPercent('titanMissile',s.rank)/100,0,false);
 }
 s.missiles=s.missiles.filter(q=>q.age<.46);
 if(t>=s.duration){
  if(s.tx==null)titanLock(s);
  const finish=t-s.duration;
  s.pose='burst';s.frame=Math.min(47,Math.floor(finish*10));
  if(finish>=.6&&!s.firing){s.firing=true;leafSound.play('titanBarrage');}
  // Twenty equal hits over the three-second firing phase; the listed percentage is the TOTAL.
  while(s.burstHits<20&&finish+1e-8>=.6+s.burstHits*.15){
   s.burstHits++;
   titanArea(s,s.tx,s.ty,209,375,mechanicPercent('titanFinish',s.rank)/100/20);
  }
  if(finish>=3.6&&!s.broken){s.broken=true;leafSound.play('titanBreak');}
  if(finish>=4.8){
   if(toolbox){toolbox.x=s.x;toolbox.y=s.y;toolbox.dir=s.dir;}
   titan=null;
  }
  return;
 }
 const phase=t%5,enemy=targets[0];
 const pose=phase<1.65?'gun':phase<2.4?'jump':phase<3?'shock':phase<3.9?'laser':'gun';
 if(s.mode!==pose){
  s.mode=pose;s.since=t;s.nextHit=t;
  if(pose==='jump'){
   s.from=s.x;s.base=s.y;s.land=titanClamp(enemy?.x??p.x+p.dir*110);
   s.floor=titanFloor(s.land,enemy?.y??p.y);leafSound.play('titanVolley');
  }
  if(pose==='shock'){s.x=s.land;s.y=s.floor;s.nextHit=t+.13;}
  if(pose==='laser'){s.nextHit=t+.3;leafSound.play('airshipSweep');}
 }
 const u=t-s.since;
 s.pose=pose;
 if(pose==='jump'){
  const f=Math.min(1,u/.72);
  s.x=s.from+(s.land-s.from)*f;s.y=s.base+(s.floor-s.base)*f-205*4*f*(1-f);
  s.frame=Math.min(11,Math.floor(f*12));
 }else if(pose==='shock'){
  s.frame=Math.min(11,Math.floor(u*20));
  if(t>=s.nextHit){s.nextHit=Infinity;titanArea(s,s.x,s.y,178,112,mechanicPercent('titanShock',s.rank)/100);leafSound.play('titanLand');}
 }else{
  if(enemy)s.dir=Math.sign(enemy.x-s.x)||s.dir;
  const goal=enemy?enemy.x-s.dir*160:p.x-p.dir*72;
  const dx=goal-s.x;
  if(pose==='gun'&&Math.abs(dx)>8){
   s.x=titanClamp(s.x+Math.sign(dx)*Math.min(Math.abs(dx),dt*130));s.y=titanFloor(s.x,s.y);
  }
  s.frame=pose==='laser'?Math.min(11,Math.floor(u/.075)):Math.floor(u*15)%12;
  if(!enemy&&pose==='gun'){s.pose=Math.abs(dx)>8?'walk':'missile';s.frame=Math.floor(t*12)%12;}
  if(enemy&&t>=s.nextHit){
   s.nextHit=t+.135;
   s.aim={x:enemy.x,y:enemy.y-monsterHitHeight(enemy)*.5};
   if(pose==='gun'){
    damageMob(enemy,'royalTitan',s.dir,s.power*.39,0,false);leafSound.play('titanGuns');
   }else{
    for(const m of targets)if(segmentCrossesMonster(m,s.x,s.y-80,s.aim.x,s.aim.y,12,15))
     damageMob(m,'royalTitan',s.dir,s.power*mechanicPercent('titanLaser',s.rank)/100,0,false);
   }
  }
 }
 if(t>=s.nextVolley){
  s.nextVolley+=.5;leafSound.play('titanVolley');
  for(let i=0;i<3;i++)s.missiles.push({age:0,ox:s.x-36*s.dir,oy:s.y-126,x:s.x-36*s.dir,y:s.y-126,
   end:s.x+s.dir*(270+50*i),rise:70+i*47,target:targets[i%Math.max(1,targets.length)]});
 }
}
function drawTitan(s){
 const t=s.age,burst=s.pose==='burst',f=s.frame;
 function sheet(name,index,x,y,w,h,anchorX,anchorY,dir){
  const im=portraitLayer('titan-'+name,'mechanic');if(!im.naturalWidth)return;
  const sw=im.naturalWidth/4,sh=im.naturalHeight/3;
  ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
  ctx.drawImage(im,index%4*sw,Math.floor(index%12/4)*sh,sw,sh,-w*anchorX,-h*anchorY,w,h);ctx.restore();
 }
 function ray(x,y,X,Y,laser){
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);
  ctx.strokeStyle=laser?'#16eafa':'#ff9320';ctx.lineWidth=laser?14:4;ctx.stroke();
  ctx.strokeStyle=laser?'#efffff':'#fff9ae';ctx.lineWidth=laser?6:1.5;ctx.stroke();
 }
 function rocket(x,y,angle,bomb){
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  if(!bomb&&titanHomingImage?.naturalWidth){
   ctx.imageSmoothingEnabled=true;
   ctx.drawImage(titanHomingImage,-33,-12,48,24);
   ctx.restore();return;
  }
  ctx.fillStyle='#ff8720';ctx.fillRect(-25,-2,18,4);ctx.fillStyle='#fff294';ctx.fillRect(-18,-1,13,2);
  ctx.fillStyle='#ffbf45';ctx.beginPath();ctx.ellipse(0,0,10,bomb?9:5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#252042';ctx.fillRect(-6,-4,8,8);ctx.fillStyle='#fb4434';ctx.fillRect(4,-3,6,6);ctx.restore();
 }
 ctx.save();ctx.imageSmoothingEnabled=false;
 if(burst){
  const u=s.age+1e-8-s.duration-.6;
  // Frames 6..35 contain the repeating four-pose firing cycle.
  const firing=u>=0&&u<3;
  const pose=firing?6+Math.floor(Math.max(0,u)*24)%4:f;
  const kick=firing?1.8*Math.sin(u*2*Math.PI*12):0;
  sheet('burst'+Math.floor(pose/12),pose,s.x-s.dir*kick,s.y,320,244,560/1440,978/1100,s.dir);
  if(firing){
   const x=s.x+s.dir*22,y=s.y-78;
   ray(x,y,s.tx,s.ty,true);
   for(let i=0;i<2;i++)ray(x+s.dir*(i?48:-17),y+(i? -17:18),s.tx,s.ty-6+9*Math.sin(t*56+i),false);
   for(let i=0;i<15;i++){
    const v=(Math.max(0,u)*(1.66+i*.013)+i/15)%1,ox=s.x-s.dir*(22+i%5*11),oy=s.y-103-i%4*12;
    const h=95+19*(i%7),dx=s.tx-ox,dy=s.ty-oy;
    rocket(ox+dx*v,oy+dy*v-4*h*v*(1-v),Math.atan2(dy+4*h*(2*v-1),dx),i%4===0);
   }
   // Blend the impact layers at render cadence without moving the terrain anchor.
   const frame=Math.min(47,Math.max(0,u*16)),k=Math.floor(frame);
   sheet('impact'+Math.floor(k/12),k,s.tx,s.ty,440,440,.5,.88,1);
   if(frame>k){
    ctx.save();ctx.globalAlpha*=frame-k;
    sheet('impact'+Math.floor((k+1)/12),k+1,s.tx,s.ty,440,440,.5,.88,1);
    ctx.restore();
   }
  }
 }else{
  const size=202;
  sheet(s.pose,f,s.x,s.y,size,size,.5,s.pose==='change'?.973:.92,s.dir);
  if(s.pose==='shock'&&f>=3&&f<10){ctx.beginPath();ctx.ellipse(s.x,s.y-4,Math.min(178,(f-2)*39),12,0,0,Math.PI*2);ctx.strokeStyle='#7cffff';ctx.lineWidth=10-f;ctx.stroke();}
  if(s.aim&&s.nextHit-t>.055&&(s.pose==='gun'||s.pose==='laser')){
   const laser=s.pose==='laser';
   if(!laser||f>=4){
    ray(s.x+s.dir*(laser?25:40),s.y-78,s.aim.x,s.aim.y,laser);
    if(!laser)ray(s.x+s.dir*10,s.y-72,s.aim.x,s.aim.y+5,false);
   }
  }
 }
 for(const q of s.missiles)rocket(q.x,q.y,Math.atan2((q.age/.46-.5)*q.rise*8,(q.target?.x??q.end)-q.ox),false);
 ctx.restore();
}
