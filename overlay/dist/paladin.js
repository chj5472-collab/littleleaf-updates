'use strict';
const holyState={barrier:0,ticks:0,clock:0,serial:0,casts:new Map(),bursts:[]};
function resetHoly(){
 Object.assign(holyState,{barrier:0,ticks:0,clock:0,serial:0});
 holyState.casts.clear();holyState.bursts.length=0;
}
function beginHolyCast(a){
 holyState.casts.set(a.kind,++holyState.serial);
 if(a.kind!=='holySword'&&a.kind!=='holyShield')return;
 Object.assign(a,{hit:true,duration:a.kind==='holySword'?.84:.72,power:basicPower(),ticks:0,struck:new Set()});
 leafSound.play('dewHeal');
}
function holyBurst(m,type){
 holyState.bursts.push({x:m.x,y:m.y-monsterHitHeight(m)*.55,type,age:0});
}
function markHolyTarget(m,kind,dir){
 const cast=holyState.casts.get(kind),rank=holyRank();
 if(!rank||!cast||m.holyMark===cast)return;
 const marked=!!m.holyMark;
 m.holyMark=cast;
 if(marked){
  holyBurst(m,'shard');
  damageMob(m,'holyShardBurst',dir,basicPower()*(.4+.12*rank),0,false,24);
  leafSound.play('dualContact');
 }
}
function advanceHoly(a,previous){
 const scale=fieldArtScale.player;
 if(a.kind==='holySword'){
  const cues=[.39,.49,.59];
  while(a.ticks<3&&a.elapsed>=cues[a.ticks]){
   if(!a.ticks){
    leafSound.play('greatswordSwing');
    for(const m of mobs)if(m.alive&&segmentCrossesMonster(m,p.x,p.y-90*scale,p.x+a.dir*223*scale,p.y-90*scale,0,93*scale))a.struck.add(m);
   }
   for(const m of a.struck)if(m.alive){
    holyBurst(m,'hit'+a.ticks);
    damageMob(m,a.kind,a.dir,a.power,0,true,a.ticks*9);
    m.knock=0;
   }
   a.ticks++;
  }
  return;
 }
 const travel=t=>Math.min(.30,Math.max(0,t-.25));
 const distance=880*(travel(a.elapsed)-travel(previous));
 if(distance>0){
  const x=p.x;
  if(previous<=.25)leafSound.play('swordShieldSwing');
  p.x=Math.max(35,Math.min(WORLD-35,p.x+a.dir*distance));
  for(const m of mobs)if(m.alive&&!a.struck.has(m)&&segmentCrossesMonster(m,x,p.y-58*scale,p.x+a.dir*65*scale,p.y-58*scale,12,65*scale)){
   a.struck.add(m);damageMob(m,a.kind,a.dir,a.power*2,.18,true);
  }
 }
 if(previous<.55&&a.elapsed>=.55){holyState.ticks=10;holyState.clock=0;}
}
function tickHoly(dt){
 for(const burst of holyState.bursts)burst.age+=dt;
 holyState.bursts=holyState.bursts.filter(b=>b.age<.3);
 if(!holyState.ticks)return;
 holyState.clock+=dt;
 while(holyState.ticks&&holyState.clock+1e-8>=1){
  holyState.clock-=1;holyState.ticks--;
  const max=maxHP(),pulse=max*.05,heal=Math.min(pulse,Math.max(0,max-p.hp));
  p.hp=Math.min(max,p.hp+heal);holyState.barrier+=pulse-heal;
  leafSound.play(pulse>heal?'dewBarrier':'dewHeal');
 }
}
function holyTile(g,name,column,row,x,y,w,h,dir=1){
 const sheet=portraitLayer(name,'paladin');
 if(!sheet?.naturalWidth)return;
 g.save();g.translate(x,y);g.scale(dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(sheet,column*192,row*192,192,192,-w/2,-h/2,w,h);g.restore();
}
function drawHolyPose(g,x,y,scale,a){
 const image=paladinImage(a.kind);
 if(!image?.naturalWidth)return false;
 const frame=Math.min(7,Math.floor(8*a.elapsed/a.duration)),unit=124*scale/(.85*137);
 g.save();g.translate(x,y);g.scale(a.dir*unit,unit);
 g.drawImage(image,(frame%4)*320,(frame>>2)*320,320,320,-160,-300,320,320);g.restore();
 if(a.kind==='holySword'&&frame>=4&&frame<=6)
  holyTile(g,'sword-fx',frame-2,1,x+a.dir*124*scale,y-113*scale,260*scale,260*scale,a.dir);
 if(a.kind==='holyShield'&&frame>=3&&frame<=6)
  holyTile(g,'holy-fx',Math.min(3,frame-3),0,x+a.dir*82*scale,y-78*scale,192*scale,192*scale,a.dir);
 return true;
}
function drawHolyWorld(g){
 const s=fieldArtScale.player,phase=Math.floor(time*4)%4;
 if(holyState.ticks)holyTile(g,'holy-fx',phase,1,p.x+p.dir*22*s,p.y-61*s,82*s,82*s,p.dir);
 if(holyState.barrier>0)holyTile(g,'holy-fx',3,2,p.x,p.y-63*s,174*s,188*s);
 for(const m of mobs)if(m.alive&&m.holyMark)holyTile(g,'holy-fx',phase%2,3,m.x,m.y-monsterHitHeight(m)-34,80,80);
 for(const b of holyState.bursts){
  g.save();g.globalAlpha*=Math.min(1,(.3-b.age)*12);
  if(b.type==='shard')holyTile(g,'holy-fx',b.age<.07?2:3,3,b.x,b.y,150,150);
  else {const n=Number(b.type.slice(-1));holyTile(g,'sword-fx',n*2+1,2,b.x,b.y,56+n*22,56+n*22);}
  g.restore();
 }
}
