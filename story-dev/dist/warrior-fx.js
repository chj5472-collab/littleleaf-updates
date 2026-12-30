'use strict';

function shieldDoubleHit(x,y,dir,amount,second){
 leafSound.play(second?'shieldDoubleReturn':'shieldDoubleSwing');
 let connected=false;
 areaHit('doubleAttack',x,y,145,amount,dir,0,true,()=>{connected=true;});
 if(connected)leafSound.play('shieldDoubleHit');
 fx(second?'shieldDoubleSecond':'shieldDoubleFirst',x+dir*57,y-55,dir,.125);
}

function drawShieldDoubleFX(effect,progress){
 if(typeof Image==='undefined')return;
 const image=portraitLayer('shield-double-fx','warrior');
 if(!image.complete||!image.naturalWidth)return;
 const frame=progress<.12?0:progress<.49?1:progress<.78?2:3;
 const row=effect.kind==='shieldDoubleSecond'?1:0;
 ctx.save();
 ctx.translate(effect.x,effect.y);
 ctx.scale(effect.dir,1);
 ctx.globalAlpha*=Math.min(1,(1-progress)*3);
 ctx.drawImage(image,frame*512,row*512,512,512,-60,-63,120,120);
 ctx.restore();
}

function dualDoubleHit(x,y,dir,amount,second){
 leafSound.play(second?'dualDoubleLow':'dualDoubleHigh');
 const row=second?1:0;
 jobFX.push({kind:'dualThrustFX',x:x+dir*35,y:y-(second?61:73),dir,row,life:.10,max:.10});
 let connected=false;
 areaHit('doubleAttack',x,y,145,amount,dir,0,true,m=>{
  jobFX.push({kind:'dualThrustContact',target:m,dir,row,life:.115,max:.115});
  connected=true;
 });
 if(connected)leafSound.play('dualContact');
}

function drawDualDoubleFX(effect,progress){
 if(typeof Image==='undefined')return;
 const image=portraitLayer('dual-double-fx','warrior');
 if(!image.complete||!image.naturalWidth)return;
 const target=effect.target;
 const height=target?.king?kingSlimeDrawHeight(kingFight?.phase):64;
 const x=target?target.x-effect.dir*(target.king?60:10):effect.x;
 const y=target?target.y-height*(effect.row?.40:.72):effect.y;
 ctx.save();
 ctx.translate(x,y);ctx.scale(effect.dir,1);
 ctx.globalAlpha=Math.min(1,(1-progress)*3);
 if(target){
  const column=progress<.62?2:3;
  ctx.drawImage(image,column*512+305,effect.row*512+155,165,205,-20,-26,43,54);
 }else{
  const column=progress<.17?0:progress<.76?1:3;
  ctx.drawImage(image,column*512,effect.row*512,512,512,-13,-71,132,142);
 }
 ctx.restore();
}

function greatswordDoubleHit(x,y,dir,amount,second){
 let connected=false;
 areaHit('doubleAttack',x,y,145,amount,dir,0,true,m=>{
  const life=second?.24:.20;
  jobFX.push({kind:second?'doubleWaist':'doubleHead',target:m,dir,life,max:life});
  connected=true;
 });
 if(connected)leafSound.play(second?'doubleHitLow':'doubleHitHigh');
}

function drawDoubleImpact(f,t){
 if(typeof Image==='undefined')return;
 const image=portraitLayer('double-impact','warrior');
 if(!image.complete||!image.naturalWidth)return;
 const w=image.naturalWidth/4,h=image.naturalHeight/2,second=f.kind==='doubleWaist';
 const mob=f.target;
 const height=mob.king?kingSlimeDrawHeight(kingFight?.phase):64;
 const offsetX=(mob.king?66:13)*f.dir;
 const size=second?114:98;
 const column=t<.09?0:t<.55?1:t<.82?2:3;
 ctx.save();ctx.translate(mob.x-offsetX,mob.y-height*(second?.40:.76));ctx.scale(f.dir,1);
 ctx.drawImage(image,column*w,second?h:0,w,h,-size/2,-size/2,size,size);
 ctx.restore();
}

function drawWarriorFX(f,t){
 const b=(x,y,w,h,color)=>block(ctx,f.x+x,f.y+y,w,h,color);
 ctx.save();
 ctx.globalAlpha=Math.min(1,(1-t)*4);
 if(f.kind==='groundRupture'){
  for(let i=0;i<18;i++){
   const x=f.dir*(12+i*(8+14*t));
   b(x,-(i%4)*2,13,4,i%2?'#c18965':'#ffdc93');
   b(x,-(Math.sin(i*2)**2)*38*t,5+i%3,5,'#b98d70');
  }
 }else{
  const heavy=f.kind==='megaSlash', radius=heavy?123:73;
  const reverse=f.kind==='returnSlash'?-1:1;
  for(let i=0;i<34;i++){
   const u=i/33,a=-1.4+u*2.65+t*.55;
   const x=f.dir*Math.cos(a)*radius,y=reverse*Math.sin(a)*radius*.62;
   const width=4+Math.sin(u*Math.PI)*(heavy?16:9);
   b(x,y,width+5,width,'#794c48');
   b(x+2,y-2,width,width*.65,heavy?'#f4a45c':'#ebc58f');
   b(x+4,y-3,width*.72,3,'#fff2cc');
   if(i%5===0)b(x+t*22*f.dir,y-9-t*14,5,4,'#fff9e5');
  }
 }
 ctx.restore();
}

// The two brightest cells land on the same poses that deal damage.
const twinMoonGalePoses=[3,4,6,7,8,10,11,12,14,15,16,17];
const twinMoonGaleEnd=1.43;
function drawTwinMoonGale(pose,behind){
 if(typeof Image==='undefined'||pose.elapsed<twinMoonFrames[twinMoonGalePoses[0]]||pose.elapsed>=twinMoonGaleEnd)return;
 const sheet=portraitLayer({dualBlades:'twin-moon-gale-red',swordShield:'twin-moon-gale-blue'}[pose.spinWeapon]??'twin-moon-gale','warrior');
 if(!sheet.complete||!sheet.naturalWidth)return;
 const frame=twinMoonGalePoses.findLastIndex(i=>pose.elapsed>=twinMoonFrames[i]);
 const width=sheet.naturalWidth/4,height=sheet.naturalHeight/3;
 // Split at waist height so the back arcs pass behind the body and the near rim crosses in front.
 const top=behind?0:214,stripHeight=behind?214:height-top;
 ctx.save();
 ctx.translate(p.x,p.y);
 ctx.scale(pose.dir,1);
 ctx.globalAlpha*=Math.min(1,(twinMoonGaleEnd-pose.elapsed)/.12);
 // The peak artwork spans about 92% of the cell width and 78% of its height.
 const drawWidth=2*twinMoonReach.side/.92;
 const drawHeight=(twinMoonReach.up+twinMoonReach.down)/.78;
 const drawTop=-twinMoonReach.up-.09*drawHeight;
 ctx.drawImage(sheet,frame%4*width,Math.floor(frame/4)*height+top,width,stripHeight,
  -drawWidth/2,drawTop+top*drawHeight/height,drawWidth,stripHeight*drawHeight/height);
 ctx.restore();
}

const ironGuardFrames=[0,.075,.145,.215,.29,.45];
const ironGuardOrbitAt=.59;
const ironGuardPulseFrameTime=(ironGuardOrbitAt-ironGuardFrames[4])/6;
const ironGuardPeakAt=ironGuardFrames[4]+2*ironGuardPulseFrameTime;

function drawIronGuard(pose,behind=false){
 if(typeof Image==='undefined')return;
 if(pose?.kind==='ironGuard'&&pose.elapsed<ironGuardOrbitAt){
  if(behind)return;
  const pulseElapsed=pose.elapsed-ironGuardFrames[4];
  if(pulseElapsed<0)return;
  const pulse=portraitLayer('iron-guard-pulse','warrior');
  if(!pulse.complete||!pulse.naturalWidth)return;
  const frame=Math.min(5,Math.floor(pulseElapsed/ironGuardPulseFrameTime+1e-8));
  ctx.save();
  ctx.globalAlpha=frame===5?.5:1;
  ctx.drawImage(pulse,frame%3*512,Math.floor(frame/3)*512,512,512,p.x-36,p.y-204,72,72);
  ctx.restore();
  return;
 }
 const shield=portraitLayer('iron-guard-orbit','warrior');
 if(!shield.complete||!shield.naturalWidth)return;
 for(let i=0;i<4;i++){
  const angle=(time*3.8+i*Math.PI/2)%(Math.PI*2);
  const depth=Math.sin(angle);
  if((depth<0)!==behind)continue;
  const frame=Math.floor(angle*4/Math.PI);
  const size=48+depth*4;
  const x=p.x+Math.cos(angle)*49,y=p.y-61+depth*17;
  ctx.save();
  ctx.globalAlpha=.83+depth*.15;
  ctx.drawImage(shield,frame%4*512,Math.floor(frame/4)*512,512,512,x-size/2,y-size/2,size,size);
  ctx.restore();
 }
}

function buffClock(id){
 if(id==='frostNova')return iceShield?Math.min(1,iceShield.time/iceShield.duration):0;
 if(id==='keenEye')return Math.min(1,sharpEyesTime/(8+firstPower('keenEye')));
 if(id!=='ironGuard'||guardTime<=0)return 0;
 return Math.min(1,guardTime/(4+firstPower('ironGuard')));
}
