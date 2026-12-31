'use strict';
function setFirstJob(id){
 p.job=id;
 if(p.story&&firstCareers.has(id))(p.story.journal??={}).firstSkillVersion=2;
 p.jobSkills=Object.fromEntries(JOBS[id].skills.map(id=>[id,0]));
 p.equipment=id==='fighter'?{weapon:'handWrap',armor:true}:{weapon:null,armor:false};
 p.secondJob=null;
}
function advanceJob(id){if(!started||p.level<10||p.job||!JOBS[id]||menuOpen!=='mentor'||selectedJob!==id||nearbyMentor()!==id)return false;setFirstJob(id);p.hp=maxHP();p.mp=maxMP();jobCooldowns={};jobEvents=[];jobFX=[];guardTime=0;selectedJob=null;skillTab='job';closeMenu();advancementStarted=performance.now();prepareChangedPlayerArt();save();refreshMenus();hud();msg(JOBS[id].name+' 전직 완료 · 직업 SP +3 · 인벤토리에 장비 지급');return true;}
function learnJobSkill(id){const def=JOB_SKILLS[id];if(!started||!p.job||!jobSkillIds().includes(id)||!def||def.questOnly||p.level<qiRequiredLevel(id,(p.jobSkills[id]||0)+1)||(!def.freeSP&&(advancementSkills().includes(id)?advancementPoints():jobPoints())<1)||p.jobSkills[id]>=def.max)return false;const oldHP=maxHP(),oldMP=maxMP();p.jobSkills[id]=(p.jobSkills[id]||0)+1;if(p.jobSkills[id]===1)learnedQuickSkill(id);p.hp=Math.min(maxHP(),p.hp+maxHP()-oldHP);p.mp=Math.min(maxMP(),p.mp+maxMP()-oldMP);save();refreshMenus();window.LeafWindows?.refresh?.();hud();return true;}
function useJobSlot(index){const id=activeJobSkills()[index];if(id)castJobSkill(id);else if(!p.job)msg('Lv.10부터 파란 포탈 너머의 교관에게 전직할 수 있어요.');}
function drawShadeFrame(view,frame,x,y,size){
 const image=portraitLayer(view,'shadow-archer');
 if(image.naturalWidth)ctx.drawImage(image,frame*256,0,256,256,x-size/2,y-size/2,size,size);
}
function shadeTargets(origin,excluded){
 return mobs.filter(m=>m.alive&&m!==excluded&&Math.hypot(m.x-origin.x,m.y-origin.y)<=650)
  .sort((a,b)=>Math.hypot(a.x-origin.x,a.y-origin.y)-Math.hypot(b.x-origin.x,b.y-origin.y));
}
function splitShadowArrow(r,source){
 const targets=shadeTargets(source,source);
 if(!targets.length)return;
 const y=source.y-monsterHitHeight(source)/2;
 fx('shadeSplit',source.x,y,r.dir,.16);
 const rank=r.enchantRank||p.jobSkills?.shadowEnchant||1;
 for(const bend of (shadowSplitCount(rank)===2?[-1,1]:[-1])){
  const target=targets[bend===1&&targets.length>1?1:0];
  addPlayerProjectile({fieldOrigin:true,kind:'shadeSeeker',x:source.x,y,vx:r.dir*300,vy:bend*340,
   dir:r.dir,source,target,bend,age:0,life:2,startLife:2,amount:r.amount*shadowPercent('shadowEnchant',rank)/100,trail:[]});
 }
}
// The two turns take 0.96 seconds, following a short takeoff.
function volleyTurns(elapsed){
 return Math.max(0,Math.min(2,(elapsed-.12)/.48));
}
function advanceSpiralVolley(a){
 const arrowsPerTurn=20;
 const due=Math.floor(volleyTurns(a.elapsed)*arrowsPerTurn+1e-8);
 while(a.shots<due){
  const index=a.shots++,angle=(index+1)*2*Math.PI/arrowsPerTurn;
  const vx=a.dir*Math.cos(angle),vy=Math.sin(angle);
  const origin={x:p.x+a.dir*25*Math.cos(angle),y:p.y-51+25*vy};
  const targets=shadeTargets(origin,null);
  addPlayerProjectile({...origin,fieldOrigin:true,kind:'spinArrow',shadowArrow:true,
   vx:vx*740,vy:vy*740,dir:a.dir,age:0,life:2,trail:[],target:targets[index%Math.max(1,targets.length)],
   enchanted:shadowEnchantTime>0,enchantRank:p.jobSkills?.shadowEnchant||1,amount:a.amount});
  if(index%3===0)leafSound.play('bowRelease');
 }
}
const huntShotTimes=[.23,.49,.77,1.08,1.40],huntSnap=2.01,huntReach=480;
function huntTargets(origin){
 return mobs.filter(m=>m.alive&&Math.hypot(m.x-origin.x,m.y-origin.y)<=750)
  .sort((a,b)=>Number(!!b.king)-Number(!!a.king)||b.hp-a.hp||Math.abs(a.x-origin.x)-Math.abs(b.x-origin.x));
}
function moveHunter(a,x,y){
 fx('huntVanish',p.x,p.y,a.dir,.20);
 p.x=Math.max(35,Math.min(WORLD-35,x));p.y=Math.min(GROUND,y);p.vy=0;
 fx('huntAppear',p.x,p.y,a.dir,.22);
}
function hitHuntLine(a,line,power){
 for(const m of mobs){
  if(m.alive&&(!a.boss||m===a.boss)&&segmentCrossesMonster(m,line.x,line.y,line.tx,line.ty,8,8))
   damageMob(m,'piercing',line.dir,power,0,false);
 }
}
function prepareHuntShot(a,i){
 const available=huntTargets(a.origin);
 const m=a.boss?(a.boss.alive?a.boss:null):available.find(m=>!a.marked.has(m))||available[0];
 if(!m)return null;
 const ty=m.y-monsterHitHeight(m)*.52;
 const side=i%2?-a.facing:a.facing;
 moveHunter(a,m.x-side*[115,175,125,215,80][i],ty+[110,64,-95,64,140][i]);
 a.dir=p.dir=Math.sign(m.x-p.x)||side;
 return m;
}
function advanceHunt(a){
 while(a.shots<huntShotTimes.length){
  const i=a.shots,at=huntShotTimes[i],windup=i>=3?.12:0;
  if(a.elapsed<at-windup)break;
  if(a.prepared!==i){a.pending=prepareHuntShot(a,i);a.prepared=i;}
  if(a.elapsed<at)break;
  a.shots++;
  const m=a.pending?.alive?a.pending:(a.boss?null:huntTargets(a.origin)[0]);
  if(!m)continue;
  const x=p.x+20*a.dir,y=p.y-63,tx=m.x,ty=m.y-monsterHitHeight(m)*.52;
  const angle=Math.atan2(ty-y,tx-x),line={x,y,tx,ty,dir:a.dir,at,angle,target:m,offsetY:ty-m.y};
  a.lines.push(line);a.marked.add(m);hitHuntLine(a,line,a.power*shadowPercent('moonHunt',a.rank)/100);leafSound.play('bowRelease');
 }
 if(a.elapsed>=1.51){
  if(a.floor==null){
   a.fromY=p.y;
   a.floor=platforms.reduce((y,b)=>p.x>=b.x&&p.x<=b.x+b.w&&b.y>=p.y-1?Math.min(y,b.y):y,GROUND);
  }
  p.y=a.fromY+(a.floor-a.fromY)*Math.min(1,(a.elapsed-1.51)/.22);
 }
 for(const l of a.lines){
  if(!a.snapped&&l.target.alive){l.tx=l.target.x;l.ty=l.target.y+l.offsetY;}
 }
 if(!a.snapped&&a.elapsed>=huntSnap){
  a.snapped=true;
  for(const l of a.lines){
   const tx=l.tx+Math.cos(l.angle)*huntReach,ty=l.ty+Math.sin(l.angle)*huntReach;
   for(const m of mobs){
    if(m.alive&&segmentCrossesMonster(m,l.tx,l.ty,tx,ty,9,9))
     damageMob(m,'piercing',Math.sign(tx-l.tx)||l.dir,a.power*shadowPercent('huntFinish',a.rank)/100,0,false);
   }
  }
  leafSound.play('bowRelease');leafSound.play('pierceHit');
 }
}
function drawHuntLines(a){
 const wire=portraitLayer('hunt-wire','shadow-archer'),arrow=portraitLayer('hunt-lodged','shadow-archer');
 const burst=portraitLayer('hunt-burst','shadow-archer');
 for(const l of a.lines){
  const age=a.elapsed-l.at,after=a.elapsed-huntSnap;
  ctx.save();ctx.translate(l.tx,l.ty);ctx.rotate(l.angle);
  if(after<0){
   if(age<.10&&wire.naturalWidth){
    const len=Math.hypot(l.tx-l.x,l.ty-l.y);
    ctx.drawImage(wire,256,0,256,64,-len,-8,len,16);
   }
   if(arrow.naturalWidth)ctx.drawImage(arrow,-34,-5,36,10);
  }else if(burst.naturalWidth){
   const frame=Math.min(7,3+Math.floor(after/.055));
   ctx.globalAlpha*=Math.max(0,1-after/.32);
   ctx.drawImage(burst,frame*256,0,256,64,0,-16,huntReach,32);
  }
  ctx.restore();
 }
}
const flockArrowFlight=.22, flockDive=.24, flockEscape=.48;
function releaseCrowMarker(dir,rank=p.jobSkills?.crowStrike||1){
 const sx=p.x+dir*24,sy=p.y-59;
 const rayX=y=>Math.max(6,Math.min(WORLD-6,sx+dir*(y-sy)*1.15));
 const y=GROUND;
 const x=rayX(y),birds=[];
 for(let i=0;i<200;i++){
  const start=(i+Math.random()*.65)/40;
  const height=y+160+Math.random()*120;
  birds.push({start,variant:i%5,x:Math.max(6,Math.min(WORLD-6,x+(Math.random()-.5)*186)),
   approach:height*(.65+Math.random()*.25),height,size:40+Math.random()*17});
 }
 addPlayerProjectile({kind:'crowFlock',fieldOrigin:true,x,y,sx,sy,dir,birds,age:0,nextTick:1,victims:new Set(),
  amount:basicPower()*shadowPercent('crowStrike',rank)/100,life:flockArrowFlight+5+flockDive+flockEscape});
 leafSound.play('bowRelease');
}
function advanceCrowFlock(r,dt){
 const old=r.age-flockArrowFlight;
 r.age+=dt;r.life-=dt;
 const t=r.age-flockArrowFlight;
 if(old<0&&t>=0)leafSound.play('arrowImpact');
 for(let i=0;i<r.birds.length;i++){
  const b=r.birds[i],age=t-b.start;
  if(old<b.start&&age>=0){
   if(i%38===0)leafSound.play('crowCall');
   if(i%10===0)leafSound.play('crowWings');
  }
  if(age>=flockDive&&old<b.start+flockDive){
   if(i%8===0)leafSound.play('crowStrike');
  }
 }
 while(r.nextTick*.20<=t&&r.nextTick<=25){
  const end=r.nextTick++*.20,begin=end-.20;
  const paths=r.birds.filter(b=>b.start<=end&&b.start+flockDive>=begin);
  const candidates=mobs.filter(m=>m.alive).sort((a,b)=>Math.abs(a.x-r.x)-Math.abs(b.x-r.x));
  for(const m of candidates){
   if(!r.victims.has(m)&&r.victims.size>=10)continue;
   const crossed=paths.some(b=>{
    const u=Math.max(0,(begin-b.start)/flockDive),v=Math.min(1,(end-b.start)/flockDive);
    const pad=b.size*.5+9;
    return segmentCrossesMonster(m,b.x-r.dir*b.approach*(1-u),r.y-10-b.height*(1-u),
     b.x-r.dir*b.approach*(1-v),r.y-10-b.height*(1-v),pad,pad);
   });
   if(crossed){r.victims.add(m);damageMob(m,'piercing',r.dir,r.amount,0,false);}
  }
 }
}
function drawCrowSprite(name,frame,x,y,dir,size,alpha,marker){
 const image=portraitLayer(name,'shadow-archer');
 if(!image.naturalWidth)return;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);ctx.globalAlpha*=alpha;
 ctx.drawImage(image,128*frame,0,128,128,marker?-size:-size/2,marker?-size:-size/2,size,size);
 ctx.restore();
}
function drawCrowFlock(r){
 const flight=Math.min(1,r.age/flockArrowFlight),t=r.age-flockArrowFlight;
 const markerFrame=flight<1?Math.floor(flight*3):Math.min(7,4+Math.floor(Math.max(0,t)*12)%4);
 drawCrowSprite('flock-marker',markerFrame,r.sx+(r.x-r.sx)*flight,r.sy+(r.y-r.sy)*flight,r.dir,57,Math.min(1,r.life*4),true);
 for(const b of r.birds){
  const age=t-b.start;
  if(age<0||age>=flockDive+flockEscape)continue;
  const diving=age<flockDive,u=diving?age/flockDive:(age-flockDive)/flockEscape;
  const dx=diving?-b.approach*(1-u):b.approach*.78*u;
  const dy=diving?-b.height*(1-u):-b.height*.85*u*u;
  const frame=diving?Math.min(4,Math.floor(u*5)):5+Math.min(2,Math.floor(u*3));
  drawCrowSprite('dive-crow-'+b.variant,frame,b.x+r.dir*dx,r.y-10+dy,r.dir,b.size,diving?1:Math.min(1,(1-u)*3),false);
 }
}
const greatArrowLength=424;
function releaseGreatArrow(dir,rank=p.jobSkills?.abyssPiercer||1){
 const x=p.x+dir*30;
 addPlayerProjectile({kind:'greatArrow',fieldOrigin:true,origin:p.x,x,y:p.y-59,dir,
  vx:dir*3300,life:.32,hits:new Set(),amount:basicPower()*shadowPercent('abyssPiercer',rank)/100});
 leafSound.play('bowRelease');
}
function advanceGreatArrow(r,dt){
 const first=r.startLife===r.life;
 // Test the space between the archer and bow only on release. Preserve the drawn tip and flight distance.
 const from=first?r.origin:r.x, travel=Math.min(dt,r.life)*Math.abs(r.vx);
 r.x+=r.dir*(travel+(first?greatArrowLength:0));r.life-=dt;
 const targets=mobs.filter(m=>m.alive&&!r.hits.has(m)&&(m.x-r.origin)*r.dir>=0&&
  segmentCrossesMonster(m,from,r.y,r.x,r.y,0,32,32)).sort((a,b)=>(a.x-b.x)*r.dir);
 for(const m of targets){
  if(r.hits.size>=8)break;
  r.hits.add(m);fx('greatImpact',m.x,r.y,r.dir,.25);
  damageMob(m,'piercing',r.dir,r.amount);
 }
}
function drawGreatArrow(r){
 const image=portraitLayer('great-arrow','shadow-archer');
 if(!image.naturalWidth)return;
 const frame=Math.min(7,Math.floor((r.startLife-r.life)*8/r.startLife));
 ctx.save();ctx.translate(r.x,r.y);ctx.scale(r.dir,1);
 ctx.drawImage(image,frame*448,0,448,160,-greatArrowLength,-76,greatArrowLength,152);ctx.restore();
}
function advanceShadeSeeker(r,dt){
 r.life-=dt;r.age+=dt;
 if(!r.target?.alive)r.target=shadeTargets(r,r.source)[0];
 if(r.life<=0)return;
 const primary=r.kind==='spinArrow';
 if(primary&&(r.age<.075||!r.target)){
  r.x+=r.vx*dt;r.y+=r.vy*dt;return;
 }
 if(!r.target){r.life=0;return;}
 const m=r.target,dx=m.x-r.x,dy=m.y-monsterHitHeight(m)/2-r.y;
 const distance=Math.hypot(dx,dy),step=790*dt;
 if(distance<=Math.max(10,step)){
  if(primary&&r.enchanted)splitShadowArrow(r,m);
  damageMob(m,'arrow',Math.sign(dx)||r.dir,r.amount);
  if(!primary||r.enchanted)markDarkTarget(m,r.dir);
  fx('shadowArrowImpact',m.x,m.y-monsterHitHeight(m)/2,r.dir,.18);
  r.life=0;return;
 }
 const angle=Math.atan2(dy,dx)+(r.bend||0)*.85*Math.max(0,1-r.age/.22);
 r.vx=790*Math.cos(angle);r.vy=790*Math.sin(angle);r.x+=r.vx*dt;r.y+=r.vy*dt;
}
function markDarkTarget(m,dir){
 const rank=p.jobSkills?.blackShade;
 if(!rank||!isShadowArcher()||!m.alive)return;
 m.darkMarks=(m.darkMarks||0)+1;
 if(m.darkMarks<5)return;
 m.darkMarks=0;
 jobFX.push({kind:'blackShade',target:m,dir:m.facing||dir,gender:custom.gender==='female'?'female':'male',
  amount:basicPower()*shadowPercent('blackShade',rank)/100,life:.45,max:.45,struck:false});
}
function advanceApparition(f,dt){
 if(f.struck||f.life-dt>f.max*.40)return;
 f.struck=true;
 if(!f.target.alive)return;
 damageMob(f.target,'blackShade',f.dir,f.amount,0,false,22);leafSound.play('dualContact');
}
function offerSoul(mob){
 const rank=soulRank();
 if(!rank||Math.random()>=darkSkillPercent('soulHarvest',rank)/100)return;
 soulDrops.push({x:mob.x,y:mob.y-30,age:0});
 leafSound.play('soulDrop');
}
function updateSouls(dt){
 roarBuffTime=Math.max(0,roarBuffTime-dt);
 if(!isDarkKnight()){roarBuffTime=0;soulTimers.length=0;soulDrops.length=0;return;}
 soulTimers=soulTimers.map(t=>t-dt).filter(t=>t>0);
 soulDrops=soulDrops.filter(s=>{
  s.age+=dt;
  if(s.age<1)return true;
  const blend=Math.min(1,dt/Math.max(dt,1.34-s.age));
  s.x+=(p.x-s.x)*blend;s.y+=(p.y-45-s.y)*blend;
  if(s.age<1.34&&Math.hypot(p.x-s.x,p.y-45-s.y)>4)return true;
  if(soulTimers.length===20)soulTimers.shift();
  soulTimers.push(30);
  const oldHP=p.hp;
  p.hp=Math.min(maxHP(),p.hp+maxHP()*.03);
  if(p.hp>oldHP){
   floats.push({x:p.x,y:p.y-90,t:1,txt:'+'+Math.round(p.hp-oldHP)+' HP',color:'#8df5a6'});
   save();
  }
  leafSound.play('soulAbsorb');return false;
 });
}
function empowerWithSouls(a){
 if(a.kind==='deathRoar'||!isDarkKnight()||!darkKnightSkills.includes(a.kind)||JOB_SKILLS[a.kind]?.type!=='active'||soulTimers.length<5)return;
 a.soulPower=basicPower()*1.5;
 soulTimers.splice(0,5);
 floats.push({x:p.x,y:p.y-108,t:1,txt:'영혼 강화',color:'#ddabff'});
}
function castJobSkill(id){const def=JOB_SKILLS[id],rank=p.jobSkills?.[id];
 if(isPaladin()&&arch.remaining>0&&id!=='archangel')return false;
 if(id==='holyRevelation'&&started&&!menuOpen&&rank&&isPaladin()&&p.hp>0&&revelationRecall())return true;
 if(id==='siegeMode'&&started&&!menuOpen&&(action?.kind===id||action?.resumeSiege)){action=null;msg('시즈모드 해제');return true;}
 if(id==='shadowLegion'&&started&&!menuOpen&&rank&&isShadowArcher()&&p.hp>0){
  const legion=projectiles.find(r=>r.kind===id&&r.phase==='hunt');
  if(legion){finishLegion(legion);return true;}
 }
 if(id==='archangel'&&started&&!menuOpen&&isPaladin()&&p.hp>0&&arch.remaining>0){finishArchangel();return true;}
 if(id==='moonGlaive'&&started&&!menuOpen&&rank&&p.hp>0&&isBladeDancer()&&recallGlaive())return true;
 if(id==='royalTitan'&&started&&!menuOpen&&rank&&p.hp>0&&isMechanic()&&finishTitan())return true;
 if(started&&!menuOpen&&rank&&isYokai()&&p.hp>0){
  if(id==='samgwi'&&samgwiCast&&samgwiCast.t>=4.79&&samgwiCast.burst==null){finishSamgwi();return true;}
  if(dismissYokai(id))return true;
  if(def?.upkeep&&p.mp<def.upkeep){msg('마나가 부족합니다.');return false;}
 }
 if(id==='scholarFairy'&&started&&!menuOpen&&isScholar()&&fairy){dismissScholarFairy();return true;}
 if(id==='redline'&&started&&!menuOpen&&action?.kind===id&&action.firedAt==null){
  releaseRedline(action);return true;
 }
 const follow=id==='groundUpper'&&action?.kind==='ironGrab'&&action.self;
 if(follow&&action.phase==='pull'&&started&&!menuOpen&&rank&&!jobCooldowns[id]&&p.mp>=def.mp){
  action.upperBuffered=true;return true;
 }
 const canChain=follow&&action.phase==='retract'&&grabFollowTarget?.alive;
 if(id==='ironGrab'&&started&&!menuOpen&&isBreaker()&&action?.kind===id&&action.phase==='launch'&&action.elapsed>=grabWindup){
  action.selfRequested=true;return true;
 }
 if(id==='cardOrbit'&&started&&!menuOpen&&rank&&isWildcard()&&equippedWeapon()){
  const deck=projectiles.find(r=>r.kind==='orbitDeck'&&r.life>0);
  if(deck){
   if(!fireOrbitCards(deck,true))return false;
   if(!action||action.kind==='cardOrbit')action={kind:id,dir:p.dir,elapsed:0,duration:.20,hit:true,command:true};
   return true;
  }
 }
 if(id==='energyPalm'&&started&&!menuOpen&&rank&&isQiMaster()&&energyPalmTime>0&&equippedWeapon()){
  if(action&&!['basic','energyPalm'].includes(action.kind))return false;
  gainInnerQi();energyPalmTime=0;
  action={kind:'energyStream',dir:p.dir,elapsed:0,duration:3,hit:true,pulses:0};
  leafSound.play('qiHeavyRelease');return true;
 }
 if(started&&!menuOpen&&id==='qiVortex'&&rank&&isQiMaster()){
  const orb=projectiles.find(r=>r.kind===id&&!r.pulling&&r.life>0);
  if(orb){gainInnerQi();startVortexPull(orb);return true;}
 }
 if(!started||menuOpen||(action&&!canChain&&!((id==='fiveVolley'||id==='lockOn'||id==='fragmentBloom'||id==='chargeShot'||id==='skyBomb'||id==='siegeMarch')&&action.kind==='siegeMode'))||cool>0||!p.job||!jobSkillIds().includes(id)||!def||def.type!=='active')return false;if(!rank){msg(def.questOnly?def.name+'은 퀘스트로 습득할 수 있어요.':'스킬창에서 '+def.name+'를 배워 주세요.');return false;}
 if(!equippedWeapon()){msg('전직 스킬을 사용하려면 무기를 장착해 주세요.');return false;}
 if(id==='frostNova'&&iceShield){breakIceShield();jobCooldowns[id]=def.cd;return true;}if(jobCooldowns[id]>0)return false;if(p.mp<def.mp){msg('MP 부족');return false;}
 if(id==='holyRevelation'){
  if(!isPaladin()||p.hp<=0||holyState.revelation)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;beginRevelation();save();return true;
 }
 if(id==='ragnarok'){
  if(!isMechanic()||p.vy!==0||p.hp<=0||p.equipment.weapon!=='crossbow')return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action=startRagnarok();
  playUltimateCutin(action,'assets/mechanic/'+(custom.gender==='female'?'female':'male')+'-ragnarok.mp4');
  return true;
 }
 if(id==='royalTitan'){
  if(!isMechanic()||titan||p.equipment.weapon!=='crossbow'||p.vy!==0)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:.55,hit:true};
  summonTitan();return true;
 }
 if(id==='airship'){
  if(!isMechanic()||airship||p.equipment.weapon!=='crossbow'||p.vy!==0)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:.55,hit:true};
  summonAirship();return true;
 }
 if(id==='steamWalker'){
  if(!isMechanic()||steamWalker||p.equipment.weapon!=='crossbow'||p.vy!==0)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:.5,hit:true};
  summonSteamWalker(p.dir);return true;
 }
 if(id==='clockNest'){
  if(!isMechanic()||p.equipment.weapon!=='crossbow'||p.vy!==0)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:1,hit:true};
  startClockNest(p.dir);leafSound.play('wrenchTurn');return true;
 }
 if(id==='laserArm'){
  if(!isMechanic()||p.equipment.weapon!=='crossbow'||p.vy!==0)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:.6,impactAt:.4,hit:false,rank};
  return true;
 }
 if(id==='siegeMarch'){
  if(p.vy!==0||p.hp<=0||p.equipment.weapon!=='longbow')return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:4.1,hit:true,cutin:true,wait:0,
   originX:p.x,originY:p.y,power:basicPower()*siegeMarchPercent/100*(action?.kind==='siegeMode'?1.5:1),
   targets:new Set(),resumeSiege:action?.kind==='siegeMode'?action:null};
  playUltimateCutin(action,'assets/heavy-archer/'+(custom.gender==='female'?'female':'male')+'-march.mp4');
  return true;
 }
 if(id==='skyBomb'){
  if(p.vy!==0||p.hp<=0)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,source:scholarInput,elapsed:0,duration:Infinity,hit:true,
   rank,targetX:skyAimX(p.x+p.dir*W*.42,p.dir),resumeSiege:action?.kind==='siegeMode'?action:null};
  leafSound.play('pierceDraw');
  if(scholarInput==null)releaseSkyBomb(action);
  return true;
 }
 if(id==='chargeShot'){
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,source:scholarInput,dir:p.dir,elapsed:0,startedAt:performance.now(),duration:Infinity,hit:true,rank,resumeSiege:action?.kind==='siegeMode'?action:null};
  leafSound.play('pierceDraw');
  if(scholarInput==null)releaseChargeShot(action);
  return true;
 }
 if(id==='fragmentBloom'){
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:.76,impactAt:.48,hit:false,rank,resumeSiege:action?.kind==='siegeMode'?action:null};
  leafSound.play('pierceDraw');return true;
 }
 if(id==='lockOn'){
  const targets=mobs.filter(m=>m.alive&&m.x>=cam&&m.x<=cam+W&&m.y>=0&&m.y-monsterHitHeight(m)<=H)
   .sort((a,b)=>Math.hypot(a.x-p.x,a.y-p.y)-Math.hypot(b.x-p.x,b.y-p.y)).slice(0,5);
  if(!targets.length){msg('조준할 적이 없어요.');return false;}
  const dir=Math.sign(targets[0].x-p.x)||p.dir;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir,targets,elapsed:0,duration:1.24,impactAt:1,hit:false,rank,resumeSiege:action?.kind==='siegeMode'?action:null};
  leafSound.play('pierceDraw');return true;
 }
 if(id==='fiveVolley'){
  if(!isHeavyArcher())return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:.65,impactAt:.40,hit:false,rank,resumeSiege:action?.kind==='siegeMode'?action:null};
  leafSound.play('pierceDraw');return true;
 }
 if(id==='siegeMode'){
  if(!isHeavyArcher()||p.equipment.weapon!=='longbow'||p.vy!==0||p.hp<=0)return false;
  action={kind:id,dir:p.dir,elapsed:0,duration:1.72,impactAt:1.5,hit:false,waiting:true};
  return true;
 }
 if(id==='shadowLegion'){
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:.12,hit:true,cutin:true,wait:0};
  playUltimateCutin(action,'assets/shadow-legion/'+(custom.gender==='female'?'female':'male')+'.mp4');
  save();return true;
 }
 if(id==='moonHunt'){
  if(kingFight?.sticky)return false;
  const first=huntTargets(p)[0];
  if(!first){msg('주변에 사냥할 적이 없습니다.');return false;}
  p.mp-=def.mp;jobCooldowns[id]=def.cd;shadowPad=null;shadowStepReady=false;
  action={kind:id,elapsed:0,duration:2.35,hit:true,origin:{x:p.x,y:p.y},facing:p.dir,dir:p.dir,
   shots:0,marked:new Set(),lines:[],boss:first.king?first:null,power:basicPower(),rank};
  leafSound.play('soulAbsorb');save();return true;
 }
 if(id==='crowStrike'){
  if(kingFight?.sticky)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;shadowPad=null;shadowStepReady=false;p.vy=-700;
  action={kind:id,elapsed:0,duration:.90,impactAt:.42,dir:p.dir,hit:false,rank};
  leafSound.play('jump');save();return true;
 }
 if(id==='abyssPiercer'){
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,elapsed:0,duration:.8,impactAt:.6,dir:p.dir,hit:false,rank};
  leafSound.play('soulAbsorb');save();return true;
 }
 if(id==='spiralVolley'){
  if(kingFight?.sticky)return false;
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  shadowPad=null;shadowStepReady=false;p.vy=-945;
  action={kind:id,elapsed:0,duration:1.14,dir:p.dir,hit:true,shots:0,amount:basicPower()*shadowPercent('spiralVolley',rank)/100};
  leafSound.play('jump');save();return true;
 }
 if(id==='shadowEnchant'){
  p.mp-=def.mp;jobCooldowns[id]=def.cd;shadowEnchantTime=shadowEnchantSeconds(rank);
  action={kind:id,dir:p.dir,elapsed:0,duration:.36,hit:true};
  leafSound.play('soulAbsorb');save();return true;
 }
 if(id==='archangel'){
  p.mp-=def.mp;jobCooldowns[id]=def.cd;
  action={kind:id,dir:p.dir,elapsed:0,duration:.8,hit:true,cutin:true,wait:0};
  playUltimateCutin(action,'assets/paladin/'+(custom.gender==='female'?'female':'male')+'-archangel.mp4');
  leafSound.play('archCall');save();return true;
 }
 if(id==='nightParade')return startNightParade();
 if(id==='samgwi')return startSamgwi();
 if(id==='inkScroll')return castInkScroll();
 if(id==='crowSummon')return castCrow();
 if(id==='goblinSummon')return castGoblin();
 if(id==='kamaitachi')return castKamaitachi();
 if(foxSkills.includes(id))return castFoxCommand(id);
 if(scholarSkills.includes(id))return startScholarSkill(id);
 if(id==='impactLoad')return armIronRounds();
 if(id==='druidWorldTree'&&(!isDruid()||!druidLinkGround()||worldTree)){msg('세계수는 지면에서 한 그루만 소환할 수 있어요.');return false;}
 if((['druidThorn','druidRafflesia','druidRain','druidSun'].includes(id))&&!druidLinkGround()){msg('발을 지면에 딛고 사용할 수 있어요.');return false;}
 if(id==='druidLinkBeam'&&!canStartDruidLinkSkill()){msg('발을 지면에 딛고 사용할 수 있어요.');return false;}
 if(id==='qiDragon'&&(!isQiMaster()||p.hp<=0||kingFight?.sticky||p.vy!==0||!(Math.abs(p.y-GROUND)<1||platforms.some(b=>Math.abs(p.y-b.y)<1&&p.x>b.x-12&&p.x<b.x+b.w+12)))){msg('지면에서 사용할 수 있어요.');return false;}
 if(id==='qiWave'&&(p.vy!==0||(p.y<GROUND&&!platforms.some(b=>Math.abs(p.y-b.y)<.01&&p.x>b.x-12&&p.x<b.x+b.w+12))))return false;
 if(id==='cardSnap'&&!mobs.some(m=>m.alive&&m.cardStacks>0)){msg('카드가 박힌 몬스터가 없어요.');return false;}
 const barrageTarget=id==='cardBarrage'?selectCardBarrageTarget():null;
 if(id==='cardBarrage'&&!barrageTarget){msg('52연사 범위 안에 적이 없어요.');return false;}
 const handTarget=id==='deadHand'?selectDeadHandTarget():null;
 if(id==='deadHand'&&!handTarget){msg('카드가 박힌 몬스터가 없어요.');return false;}
 const rainTarget=id==='waterRain'?rainPrimary():null;
 if(id==='waterRain'&&(!rainTarget||kingFight?.sticky)){msg(kingFight?.sticky?'점액에 붙잡혀 이동할 수 없어요.':'주변에 대상이 없어요.');return false;}
 if((id==='zeroImpact'||id==='twinImpact'||id==='abyssJudgment'||id==='hundredFlash')&&(kingFight?.sticky||p.vy!==0)){msg('발을 지면에 딛고 사용할 수 있어요.');return false;}
 const stepRoute=id==='bladeStep'?bladeStepTargets(rank):null;
 if(stepRoute&&(kingFight?.sticky||!stepRoute.length)){msg(kingFight?.sticky?'점액에 붙잡혀 이동할 수 없어요.':'주변에 스쳐 갈 적이 없어요.');return false;}
 const upperTarget=id==='groundUpper'?chooseUpperTarget():null;
 if(id==='groundUpper'&&(!upperTarget||kingFight?.sticky)){msg(upperTarget?'점액에 붙잡혀 있어요.':'전방에 돌진할 대상이 없어요.');return false;}
 const bladeTargets=id==='shadowBlade'?mobs.filter(m=>m.alive&&Math.hypot((m.x-p.x)/420,(m.y-p.y)/170)<=1):null;
 if(bladeTargets&&(p.vy!==0||!bladeTargets.length)){msg(p.vy!==0?'지면에서 사용할 수 있어요.':'주변에 대상이 없어요.');return false;}
 const burstTarget=id==='elementBurst'?selectElementBurstTargets():null;
 if(burstTarget&&!burstTarget.length){msg('전방에 원소 상태가 걸린 적이 없어요.');return false;}
 const lightningTargets=id==='lightningJudgment'?selectLightningTargets():null;
 if(lightningTargets&&!lightningTargets.length){msg('화면 안에 낙뢰를 내릴 적이 없어요.');return false;}
 if(id==='zeroImpact'||id==='earthBarrage'||id==='elementalVortex'||id==='waterWhirlpool'||id==='waterBasin'||id==='hinokamiEnbu'){
  const grounded=Math.abs(p.vy)<=.01&&(Math.abs(p.y-GROUND)<.01||platforms.some(b=>Math.abs(p.y-b.y)<.01&&p.x>b.x-12&&p.x<b.x+b.w+12));
  if(!grounded||((id==='elementalVortex'||id==='waterBasin'||id==='hinokamiEnbu')&&kingFight?.sticky)){msg('발을 지면에 딛고 사용할 수 있어요.');return false;}
 }
 const graspTargets=id==='abyssGrasp'?selectGraspTargets():null;
 if(graspTargets&&!graspTargets.length){msg('전방에 끌어올 적이 없어요.');return false;}
 if(id==='homingMissile'&&!mobs.some(m=>m.alive)){msg('미사일이 조준할 적이 없어요.');return false;}
 if(id==='holyShield'&&kingFight?.sticky)return false;
 if(id==='spiralDash'&&spiralCharges()<=0){msg('스파이럴 대쉬 충전 중');return false;}
 const fluxFirst=id==='waterFlux'?fluxTarget():null;
 if(id==='waterFlux'&&(!fluxFirst||kingFight?.sticky)){msg(fluxFirst?'점액에 붙잡혀 도약할 수 없어요.':'도약할 대상이 없어요.');return false;}
 refreshRan();gainSlayerPride();gainBladeRhythm();buildPistonStack();gainInnerQi();
 p.mp-=def.mp;jobCooldowns[id]=def.cd;action={kind:id,dir:p.dir,elapsed:0,duration:id==='megaSlash'?.78:id==='waterWheel'?.58:id==='meteor'?.65:.42,hit:false,impactAt:id==='megaSlash'?.5:id==='doubleAttack'?.075:.12};empowerWithSouls(action);if(isPaladin())beginHolyCast(action);if(id==='piercingShot'&&p.equipment.weapon==='shortbow'){
  action.duration=.88;prepareShortbowMotion(action);leafSound.play('pierceDraw');
 }
 if(id==='druidRafflesia'){startRafflesia(action,rank);return true;}
 if(id==='druidRain'){jobCooldowns[id]=def.cd-rank;startGrowthRain(action);return true;}
 if(id==='druidSun'){startSunflower(action,rank);return true;}
 if(id==='druidWorldTree'){return startWorldTree(action);}
 if(id==='druidThorn'){startThorn(action,rank);return true;}
 if(id==='druidLinkBeam'){startDruidLinkSkill(action);return true;}
 if(elementalCasts.includes(id)){startElementSkill(action,id==='lightningJudgment'?lightningTargets:burstTarget);return true;}
 if(id==='abyssJudgment'){
  const power=action.soulPower??basicPower();
  Object.assign(action,{duration:3,hit:true,cutin:true,wait:0,originX:p.x,originY:p.y,
   slashDamage:power*4.6,slamDamage:power*13.1});
  playUltimateCutin(action,'assets/dark-knight/'+(custom.gender==='female'?'female':'male')+'-judgment.mp4');
  return true;
 }
 if(id==='spectralCavalry'){action.duration=.66;action.impactAt=.28;return true;}
 if(id==='deathRoar'){
  const targets=mobs.filter(m=>m.alive).map(m=>({m,distance:Math.hypot(m.x-p.x,m.y-p.y)}))
   .filter(v=>v.distance<=roarRadius).sort((a,b)=>a.distance-b.distance).slice(0,6).map(v=>v.m);
  Object.assign(action,{duration:1.12,elapsed:roarOnset,hit:true,originX:p.x,originY:p.y,
   targets,roarHits:0,amount:basicPower()*darkSkillPercent('deathRoar',rank)/100});
  leafSound.play('deathRoar');advanceRoar(action);
  soulTimers=Array(20).fill(30);roarBuffTime=10;
  floats.push({x:p.x,y:p.y-108,t:1,txt:'공격력 증가 · 영혼 20',color:'#85dfff'});
  return true;
 }
 if(id==='shadowBlade'){
  Object.assign(action,{hit:true,duration:1.12,victims:bladeTargets.map(m=>({m,x:m.x,y:m.y})),amount:(action.soulPower??basicPower())*darkSkillPercent('shadowBlade',rank)/100});
  return true;
 }
 if(id==='abyssGrasp'){
  startGrasp(action,graspTargets,rank);
  return true;
 }
 if(id==='crossfire'){
  action.duration=1.08;action.impactAt=.90;
  return true;
 }
 if(id==='groundUpper'){action.hit=true;action.rank=rank;startGroundUpper(action,upperTarget);return true;}
 if(breakerSkills.includes(id)){startBreakerSkill(action,rank);return true;}
 if(id==='qiVortex'){
  action.duration=.84;action.impactAt=.36;
  leafSound.play('vortexCharge');
 }
 if(id==='cardOrbit'){
  action.duration=.42;action.hit=true;leafSound.play('cardOrbitDeal');
  projectiles.push({kind:'orbitDeck',life:1,age:0,timer:0,slots:Array.from({length:10},(_,i)=>i),amount:basicPower()*wildPercent('cardOrbit',rank)/100});
 }
 if(id==='deadHand'){
  Object.assign(action,{target:handTarget,targetX:handTarget.x,targetY:handTarget.y,
   dir:Math.sign(handTarget.x-p.x)||p.dir,duration:2.2,impactAt:1.75});
  p.dir=action.dir;
 }
 if(id==='cardCyclone'){action.duration=.56;action.impactAt=.28;}
 if(id==='cardSpin'){action.duration=.64;action.hit=true;}
 if(id==='cardSnap'){action.duration=.64;action.impactAt=.32;}
 if(id==='cardBarrage')beginCardBarrage(action,barrageTarget,rank);
 if(id==='qiDragon'){startAzureDragon(action,rank);save();return true;}
 if(id==='spiritBomb')beginSpiritBomb(action);
 if(id==='energyPalm'){action.duration=.48;action.impactAt=.22;}
 if(id==='qiVolley'){
  Object.assign(action,{duration:.82,impactAt:.52});
 }
 if(id==='qiWave'){
  action.duration=.60;
  action.impactAt=action.duration*7/12;
 }
 if(p.job==='water')waterComboStep=-1;
 if(id==='hinokamiEnbu'){startEnbu(action);return true;}
 if(id==='waterFlux'){startWaterFlux(action,fluxFirst);return true;}
 if(id==='waterBasin'){beginWaterBasin(action);leafSound.play('basinVoice');return true;}
 if(id==='waterSeventh'){
  Object.assign(action,{duration:1.5,hit:true,shots:0,amount:basicPower()*waterPercent(id,rank,50,100)/100});
  leafSound.play('seventhVoice');
  leafSound.play('surfaceSplash');return true;
 }
 if(id==='waterWhirlpool'){
  Object.assign(action,{duration:1.2,hit:true,amount:basicPower()*waterPercent(id,rank,150,350)/100,contacts:new Map()});
  leafSound.play('whirlpoolVoice');
  leafSound.play('wheelSplash');
  return true;
 }
 if(id==='waterRain')beginWaterRain(action,rainTarget,rank);
 if(id==='waterTide'){action.duration=.9;action.impactAt=.56;leafSound.play('tideVoice');}
 if(id==='waterDance')beginWaterDance(action);
 if(id==='waterWheel'){
  action.hit=true; // Each of the three contacts is resolved by the wheel animation.
  action.impactAt=action.duration*wheelHitFrames[0]/12;
  action.wheelDamage=basicPower()*wheelHitMultiplier(rank);
  leafSound.play('wheelVoice');leafSound.play('wheelSplash');
 }
 if(id==='waterSurface'){action.duration=.64;action.impactAt=action.duration*11/16;leafSound.play('surfaceVoice');}
 if(id==='frostNova'&&p.equipment.weapon==='orb')action.impactAt=action.duration*4/6;
 if(id==='frostNova'&&p.equipment.weapon==='distanceStaff')action.impactAt=action.duration/2;
 if(id==='meteor'&&p.equipment.weapon==='distanceStaff')action.impactAt=action.duration*.45;
 if(id==='meteor'&&p.equipment.weapon==='orb')action.impactAt=action.duration*5/6;
 if(id==='meteor'&&['spellbook','broom'].includes(p.equipment.weapon))action.impactAt=action.duration*4/5;
 if(id==='meteor')leafSound.play('meteorCast');
 if((id==='magicBolt'||id==='fireball')&&(hasBasicBolt(p.equipment.weapon)||p.equipment.weapon==='broom'))action.impactAt=action.duration*(p.equipment.weapon==='orb'?4/6:.5);
 if(id==='piercingShot'&&['longbow','crossbow'].includes(p.equipment.weapon)){
  if(p.equipment.weapon==='crossbow')action.crossbow=true;
  else action.longbow=true;
  action.duration=.88;
  action.impactAt=action.duration*(action.crossbow?3/6:5/8);
  leafSound.play('goldPierceCharge');
 }
 if(id==='arrowRain'){
  action.crossbow=p.equipment.weapon==='crossbow';
  action.longbow=p.equipment.weapon==='longbow';
  action.impactAt=rainReleases[0];
 }
 if(id==='keenEye'&&['shortbow','longbow','crossbow'].includes(p.equipment.weapon)){
  action.duration=.8;
  if(p.equipment.weapon==='shortbow')prepareShortbowMotion(action);
  else{
   if(p.equipment.weapon==='crossbow')action.crossbow=true;
   else action.longbow=true;
   action.impactAt=action.duration/2;
  }
  fx('sharpEyes',p.x,p.y,p.dir,action.duration);
 }
 if(id==='twinShot'&&p.equipment.weapon==='crossbow'){
  action.crossbow=true;
  action.duration=.45;
  action.impactAt=action.duration*2/6;
 }
 if(id==='twinShot'&&p.equipment.weapon==='longbow'){
  action.longbow=true;
  action.duration=.30;
  action.impactAt=action.duration/2*longbowMotion.basic.contact/8;
 }
 if(id==='twinShot'&&p.equipment.weapon==='shortbow'){
  action.shortbow=true;action.duration=.30;action.impactAt=action.duration/2*shortbowMotions.basic.frames[shortbowMotions.basic.impactFrame];
 }
 if(id==='doubleAttack'&&p.equipment?.weapon==='greatsword'){
 if(typeof Image!=='undefined')portraitLayer('double-impact','warrior');
 action.greatswordDouble=true;action.duration=.64;action.impactAt=greatswordDoubleFrames[4];
 }
 if(id==='doubleAttack'&&p.equipment?.weapon==='swordShield'){
  action.shieldDouble=true;
  action.duration=.45;
  action.impactAt=shieldDoubleFrames[2];
  if(typeof Image!=='undefined'){
   portraitLayer('shield-double-fx','warrior');
   portraitLayer((custom.gender==='female'?'female':'male')+'-swordShield-double','warrior');
  }
 }
 if(id==='doubleAttack'&&p.equipment?.weapon==='dualBlades'){
  action.dualDouble=true;
  action.duration=.45;
  action.impactAt=dualDoubleFrames[3];
  if(typeof Image!=='undefined'){
   portraitLayer('dual-double-fx','warrior');
   portraitLayer((custom.gender==='female'?'female':'male')+'-dualBlades-double','warrior');
  }
 }
 if(id==='megaSlash'&&p.equipment?.weapon==='dualBlades'){
  action.dualMega=true;
  action.duration=.64;
  action.impactAt=dualMegaFrames[4];
  if(typeof Image!=='undefined'){
   portraitLayer('dual-mega-x','warrior');
   portraitLayer((custom.gender==='female'?'female':'male')+'-dualBlades-mega','warrior');
  }
 }
 if(id==='megaSlash'&&p.equipment?.weapon==='swordShield'){
  action.shieldMega=true;
  action.duration=.77;
  action.impactAt=shieldMegaFrames[4];
  if(typeof Image!=='undefined'){
   portraitLayer('shield-mega-charge','warrior');
   portraitLayer('shield-mega-thrust','warrior');
   portraitLayer((custom.gender==='female'?'female':'male')+'-swordShield-mega','warrior');
  }
 }
 if(id==='megaSlash'&&p.equipment?.weapon==='greatsword'){
  if(typeof Image!=="undefined"){
   portraitLayer("mega-charge-v2","warrior");
   portraitLayer("mega-ground-v3","warrior");
  }
  action.greatswordMega=true;action.duration=.92;action.impactAt=megaSlashFrames[6];
 }
 if(id==='ironGuard'){
  action.duration=ironGuardOrbitAt;
  action.impactAt=ironGuardFrames[4];
  if(typeof Image!=='undefined'){
   portraitLayer('iron-guard-pulse','warrior');
   portraitLayer('iron-guard-orbit','warrior');
   const weapon=p.equipment?.weapon;
   if(weapon==='greatsword'||weapon==='dualBlades'||weapon==='swordShield'){
    const gender=custom.gender==='female'?'female':'male';
    portraitLayer(gender+'-'+weapon+'-ironGuard','warrior');
   }
  }
 }
 if(id==='bladeRing'){Object.assign(action,{duration:5,hit:true,ticks:0,power:basicPower()*bladePercent('bladeRing',rank)/100});leafSound.play('twinMoonWind');}
 if(id==='hundredFlash'){startHundred(action,rank);return true;}
 if(id==='moonGlaive'){startGlaive(action,rank);return true;}
 if(id==='bladeStep')startBladeStep(action,stepRoute,rank);
 if(id==='spiralDash')startSpiral(action,rank);
 if(id==='bladeFlurry'){
  action.duration=1;
  action.hit=true;
  action.power=basicPower()*bladePercent('bladeFlurry',rank)/100;
 }
 if(id==='earthQuake'){
  action.spinWeapon=p.equipment.weapon;
  action.duration=twinMoonDuration;
  action.impactAt=twinMoonFrames[7];
 }
 const timing=FIGHTER_TIMINGS[id];if(timing){Object.assign(action,timing);if(timing.motion)prepareFighterMotion(action);cool=timing.duration;}else cool=id==='qiWave'?0:.44;save();return true;}
function addPlayerProjectile(shot){
 if(isHeavyArcher()&&(shot.kind==='arrow'||shot.kind==='piercing')){
  if(p.jobSkills?.siegeMode)shot.pierce=Infinity;
  const siegeMultiplier=action?.kind==='siegeMode'||action?.resumeSiege?1.5:1;
  shot.amount*=siegeMultiplier;
  if(shot.lockBossAmount!=null)shot.lockBossAmount*=siegeMultiplier;
  if(bombReady&&p.jobSkills?.bombArrow){
   bombReady=false;bombChargeTime=0;
   shot.bombPower=basicPower()*heavyPercent('bombArrow')/100*siegeMultiplier;
  }
  shot.exitScreen=true;
  if(!shot.rainColumn&&!shot.lockRay)shot.forwardOrigin??=p.x;
 }
 const arc=shot.fighterThrow||shot.noviceThrow||shot.longbowThrow?44:0;
 shot.startLife=shot.life;
 shot.artOffsetX=shot.fieldOrigin?0:(shot.x-p.x)*(fieldArtScale.player-1);
 shot.artOffsetY=shot.fieldOrigin?0:(shot.y-arc-p.y)*(fieldArtScale.player-1);
 projectiles.push(shot);
}
function shoot(kind,dir,amount,extra={}){addPlayerProjectile({x:p.x+dir*40,y:p.y-34,vx:dir*(kind==='fireball'?500:760),life:1.2,dir,trail:[],kind,amount,hits:new Set(),pierce:1,...extra});}
function areaHit(kind,x,y,radius,amount,dir,stun=0,forward=false,onHit=null){for(const m of mobs)if(m.alive&&Math.abs(m.x-x)<=radius&&Math.abs(m.y-y)<120&&(!forward||(m.x-x)*dir>-24)){damageMob(m,kind,dir,amount,stun,!onHit);if(onHit)onHit(m);}}
function fx(kind,x,y,dir=1,life=.45,gold=false,blue=false,purple=false){
 if(['doubleShotRelease','pierceRelease','targetRainRelease'].includes(kind)){
  x=p.x+(x-p.x)*fieldArtScale.player;
  y=p.y+(y-p.y)*fieldArtScale.player;
 }
 jobFX.push({kind,x,y,dir,life,max:life,gold,blue,purple});}
function hitTwinMoon(a,finishing){
 const dir=a.dir;
 const rank=firstPower('earthQuake'),amount=basicPower()*(2+.5*rank);
 if(a.spinWeapon)leafSound.play(finishing?'twinMoonFinishWind':'twinMoonWind');
 else leafSound.play(finishing?'heavySlash':'greatswordSwing');
 for(const m of mobs){
  const dx=Math.abs(m.x-p.x),dy=m.y-p.y;
  const reach=a.spinWeapon?twinMoonReach:null;
  if(!m.alive||dx>(reach?.side??135)||dy<-(reach?.up??80)||dy>(reach?.down??80))continue;
  const away=Math.sign(m.x-p.x)||dir;
  damageMob(m,'earthQuake',away,amount,finishing?1+rank*.25:.45);
  if(!finishing&&m.alive)m.knock=0;
 }
}
const crossfireStartOffset=20;
const crossfireHitScale=1.5;
const crossfireVisualScale=2.25;
function applyJobSkill(a){const id=a.kind,r=firstPower(id),power=a.soulPower??basicPower(),dir=a.dir,x=p.x,y=p.y;
 if(elementalCasts.includes(id)){releaseElementSkill(a,r);return;}
 if(id==='spectralCavalry'){
  leafSound.play('cavalryPortal');
  for(let i=0;i<3;i++){
   const delay=i*.32;
   jobFX.push({kind:id,x:x-dir*150,y,dir,age:-delay,life:cavalryEnd+delay,
    max:cavalryEnd+delay,amount:power*darkSkillPercent('spectralCavalry',r)/100,struck:new Set()});
  }
  return;
 }
 if(id==='crossfire'){
  jobFX.push({kind:id,empowered:!!a.soulPower,x:x+dir*crossfireStartOffset,y:y-65,dir,life:.85,max:.85,targets:new Set(),amount:power*darkSkillPercent('crossfire',r)/100});
  leafSound.play('crossfireRelease');
  return;
 }
 if(id==='deadHand'){
  const m=a.target;
  if(!m?.alive||!mobs.includes(m)||!m.cardStacks)return;
  const spent=m.cardStacks;
  m.cardStacks=0;
  damageMob(m,id,dir,power*spent*wildPercent(id,r)/100,0,false);
  leafSound.play('cardBurst');
  if(m.alive)addWildStacks(m,12,false);
  return;
 }
 if(id==='cardCyclone'){
  projectiles.push({kind:id,x:Math.max(35,Math.min(WORLD-35,x+dir*166)),y,
   handX:x+dir*34,handY:y-62,dir,age:0,pulses:0,life:1,
   firstStep:Math.max(0,a.elapsed-a.impactAt),amount:power*wildPercent('cardCyclone',r)/100});
  leafSound.play('cardCycloneThrow');return;
 }
 if(id==='qiVortex'){
  const hand=vortexHand(a.dir);
  addPlayerProjectile({...hand,kind:id,fieldOrigin:true,dir:a.dir,life:vortexLife,pulling:false,hitCount:0,amount:power*qiPercent('qiVortex',r)/100});
  leafSound.play('vortexRelease');return;
 }
 if(id==='energyPalm'){energyPalmTime=JOB_SKILLS.energyPalm.duration;nextBeamForm=0;leafSound.play('energyPalmAwaken');return;}
 if(id==='cardSnap'){
  leafSound.play('cardSnap');
  let detonated=false;
  const returns=[];
  for(const m of mobs){
   if(!m.alive||!m.cardStacks)continue;
   detonated=true;
   const stacks=m.cardStacks;
   m.cardStacks=0;
   const transfer=Math.floor(stacks/2);
   if(transfer&&p.jobSkills.hiddenHand)returns.push({source:m,count:transfer});
   fx('cardTear',m.x,m.y-monsterHitHeight(m)*.54,1,.34);
   damageMob(m,id,Math.sign(m.x-p.x)||dir,power*wildPercent(id,r)/100*stacks,0,false);
  }
  for(const {source,count} of returns)releaseHiddenHand(source,count);
  if(detonated)leafSound.play('cardBurst');
  return;
 }
 if(id==='qiVolley')return releaseQiBurst(a,power*qiPercent('qiVolley',r)/100);
 if(id==='qiWave')return launchQiWave(a,power*qiPercent('qiWave',r)/100);
 if(id==='thunderStomp')return LeafStomp.release(a,power);
 if(Object.hasOwn(FIGHTER_TIMINGS,id))return applyFighterSkill(a,r,power);
 if(id.startsWith('water'))return applyWaterSkill(id,r,power,dir);
 switch(id){
 case 'doubleAttack':{
  const amount=power*(.7+.14*r);
  if(a.shieldDouble){
   shieldDoubleHit(x,y,dir,amount,false);
   jobEvents.push({kind:'shieldSecondSlash',delay:shieldDoubleFrames[5]-a.elapsed,dir,amount});
   break;
  }
  if(a.dualDouble){
   dualDoubleHit(x,y,dir,amount,false);
   jobEvents.push({kind:'dualSecondThrust',delay:dualDoubleFrames[5]-a.elapsed,dir,amount});
   break;
  }
  if(a.greatswordDouble)greatswordDoubleHit(x,y,dir,amount,false);
  else{areaHit(id,x,y,145,amount,dir,0,true);leafSound.play('swing1');fx('slash',x,y-54,dir,.22);}
  jobEvents.push({kind:'secondSlash',delay:a.greatswordDouble?greatswordDoubleFrames[5]-a.elapsed:.12,greatswordDouble:a.greatswordDouble,x,y,dir,amount});
  break;
 }
 case 'megaSlash':
  if(a.shieldMega){
   leafSound.play('shieldMegaThrust');
   let connected=false;
   areaHit(id,x,y,250,power*(2+.4*r),dir,0,true,()=>{connected=true;});
   if(connected)leafSound.play('shieldMegaHit');
   fx('shieldMegaThrust',x+dir*43,y-58,dir,.22);
   break;
  }
  areaHit(id,x,y,250,power*(2+.4*r),dir,0,true);if(a.dualMega){
  leafSound.play('dualMegaSlash');
  fx('dualMegaX',x+dir*76,y-72,dir,.23);
 }else if(a.greatswordMega){
  const reach=custom.gender==='female'?103:125;
  leafSound.play('megaGround');
  fx('megaGround',x+dir*reach,y,dir,.32);
 }else{leafSound.play('heavySlash');fx('megaSlash',x,y-54,dir,.48);fx('groundRupture',x,y-5,dir,.56);}break;
 case 'ironGuard':guardTime=4+r;break;
 case 'earthQuake':
  hitTwinMoon(a,false);
  break;
 case 'keenEye':sharpEyesTime=8+r;if(!a.shortbow&&!a.longbow&&!a.crossbow)fx('sharpEyes',x,y,dir,.68);leafSound.play('sharpEyes');break;
 case 'twinShot':{
  const amount=power*(.65+.12*r),gold=!!a.longbow;
  if(a.crossbow)launchCrossbowDouble(dir,amount,1);
  else launchArcherArrow(dir,amount,true,gold?p.y-80:undefined,gold);
  jobEvents.push({kind:a.crossbow?'secondCrossbowBolt':'secondArrow',delay:Math.max(0,.15-Math.max(0,(a.elapsed??0)-(a.impactAt??.12))),dir,amount,gold});
  break;
 }
 case 'piercingShot':{
  const muzzleX=x+dir*40,muzzleY=y-(a.longbow?67:a.shortbow?51:34);
  leafSound.play('heavyArrow');
  const shot={x:muzzleX,y:muzzleY,pierce:3,gold:!!a.longbow};
  if(a.crossbow){
   const female=custom.gender==='female';
   const unit=124*fieldArtScale.player/crossbowHeights.piercingShot[female?0:1];
   Object.assign(shot,{bluePierce:true,fieldOrigin:true,forwardOrigin:x,
    x:x+dir*(female?129:124)*unit,y:y-(female?183:187)*unit});
  }
  shoot('piercing',dir,power*(1.3+.3*r),shot);
  if(!a.longbow&&!a.crossbow)fx('pierceRelease',muzzleX,muzzleY,dir,.18);
  break;
 }
 case 'windStep':
  leafSound.play('jump');
  if(p.vy===0){
   fx('backstepDust',x,y,dir,.32);
   p.vy=-210;
  }
  immune=Math.max(immune,.4+.15*r);
  break;
 case 'arrowRain':castArrowRain(r,power,dir,a.longbow,a.crossbow);break;
 case 'magicBolt':launchMagicBolt(dir,power*(1.35+.25*r));break;
 case 'fireball':launchMageShot('fireball',dir,power*(1.5+.3*r));break;
 case 'frostNova':summonIceShield(r);break;
 case 'meteor':{leafSound.play('meteorFall');const target=Math.max(40,Math.min(WORLD-40,x+dir*200));const floor=meteorLandingY(target,y);fx('meteor',target,floor,dir,.5);jobEvents.push({kind:'meteorHit',delay:.5,x:target,y:floor,dir,amount:power*(3+.6*r)});break;}
 }
}
function moveBackstep(action,previousElapsed){
 const travelTime=.26;
 const progress=t=>Math.max(0,Math.min(1,(t-action.impactAt)/travelTime));
 const distance=150+25*firstPower('windStep');
 p.x=Math.max(35,Math.min(WORLD-35,p.x-action.dir*distance*(progress(action.elapsed)-progress(previousElapsed))));
}
const graspWindup=.48,graspTick=.3,graspPull=.7,graspTicks=Math.floor(graspPull/graspTick);
function selectGraspTargets(){
 return mobs.filter(m=>m.alive&&(m.x-p.x)*p.dir>=0&&(m.x-p.x)*p.dir<=520&&Math.abs(m.y-p.y)<=145)
  .sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x)).slice(0,5);
}
function startGrasp(a,targets,rank){
 a.hit=true;a.duration=graspWindup+graspPull+.20;a.ticks=0;
 a.victims=targets.map(m=>({m,x:m.x,y:m.y}));
 const far=targets[targets.length-1];
 a.fromX=far.x;a.fromY=far.base??far.y;
 a.toX=Math.max(40,Math.min(WORLD-40,p.x+a.dir*58));
 a.toY=Math.min(GROUND,...platforms.filter(b=>a.toX>=b.x&&a.toX<=b.x+b.w&&b.y>=p.y-2).map(b=>b.y));
 a.amount=(a.soulPower??basicPower())*darkSkillPercent('abyssGrasp',rank)/100;
 leafSound.play('graspRise');
}
function graspFrame(t){
 return t<.10?0:t<.22?1:t<.34?2:t<graspWindup?3:graspProgress(t)<.25?4:graspProgress(t)<.6?5:graspProgress(t)<1?6:7;
}
function graspProgress(t){return Math.max(0,Math.min(1,(t-graspWindup)/graspPull));}
function graspHolds(m){return action?.kind==='abyssGrasp'&&action.elapsed>=graspWindup&&!grabAnchor(m)&&action.victims.some(v=>v.m===m);}
function advanceGrasp(a,previous){
 if(a.elapsed<graspWindup)return;
 if(previous<graspWindup){
  for(const v of a.victims){v.x=v.m.x;v.y=v.m.y;}
  leafSound.play('graspClench');
 }
 if(previous<graspWindup+graspPull&&a.elapsed>=graspWindup+graspPull)leafSound.play('graspFinish');
 const progress=graspProgress(a.elapsed);
 for(const {m,x,y} of a.victims)if(m.alive&&!grabAnchor(m)){
  m.x=x+(a.toX-x)*progress;m.y=y+(a.toY-y)*progress;m.knock=0;
  if(progress===1){m.x=a.toX;m.y=a.toY;m.home=a.toX;m.base=a.toY;m.stun=Math.max(m.stun||0,.3);}
 }
 while(a.ticks<graspTicks&&a.elapsed+1e-9>=graspWindup+(a.ticks+1)*graspTick){
  a.ticks++;leafSound.play('graspDrag');
  for(const {m} of a.victims)if(m.alive){damageMob(m,'abyssGrasp',a.dir,a.amount,.30,false);m.knock=0;}
 }
}
function advanceShadowBlade(a,previous){
 if(previous<.42&&a.elapsed>=.42)leafSound.play('shadowPlant');
 if(previous<.58){
  for(const v of a.victims)if(v.m.alive){v.x=v.m.x;v.y=v.m.y;}
  if(a.elapsed>=.58){
   leafSound.play('shadowErupt');
   for(const {m} of a.victims)if(m.alive)damageMob(m,'shadowBlade',Math.sign(m.x-p.x)||a.dir,a.amount,.2,false);
  }
 }
}
function drawShadowBlades(a){
 if(a.elapsed<.42)return;
 const image=portraitLayer(a.soulPower?'soul-shadow-blades':'shadow-blades','dark-knight');
 if(!image.naturalWidth)return;
 const frame=Math.min(7,Math.floor((a.elapsed-.42)/.08));
 for(const {x,y} of a.victims)ctx.drawImage(image,224*frame,0,224,224,x-90,y-164,180,180);
}
function drawGrasp(a){
 const image=portraitLayer(a.soulPower?'soul-grasp-wave':'grasp-wave','dark-knight');
 if(!image.naturalWidth)return;
 const t=graspProgress(a.elapsed),x=a.fromX+(a.toX-a.fromX)*t,y=a.fromY+(a.toY-a.fromY)*t;
 const scale=124*fieldArtScale.player*1.5/224;
 ctx.save();ctx.translate(x,y);ctx.scale(a.dir*scale,scale);
 ctx.drawImage(image,graspFrame(a.elapsed)*320,0,320,240,-160,-232,320,240);ctx.restore();
}
const judgmentBeats=[
 {time:.9,sound:'judgmentSweep',art:'sweep',frames:12,x:-53,y:-360,w:810,h:570,fade:.36,reach:415,above:195},
 {time:1.5,sound:'judgmentReturn',art:'reverse',frames:12,x:-48,y:-320,w:790,h:445,fade:.36,reach:415,above:265},
 {time:2.3,sound:'judgmentFracture',art:'slam',frames:24,x:-16,y:-370,w:695,h:413,fade:.70,reach:455,above:200,slam:true}
];
// Union of the visible frames sampled in the same coordinate space used for drawing.
const judgmentImpactMasks=[
 '000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000001fe000000000000003f00000000780001ff0000000fe7c3fffe0000003fff3ffffc0000003fffffffc00000007fffffff800000007fffffe00000000001000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
 '0000000000000000000000000000000000000000000000000000000000000000000000000000000000000f9f8000000000001ffee0000000001ffffff30000000007fffffe00000000003fffe0000000000003fff00000000000007fffc000000000001fffe0000000000007fff8000000000001ffff0000000000007fff8000000000003fffc000000000001fffe000000000000fffe000000000000ffff800000000000ffff800000000001fffd000000000001fffc00000000000ffffc00000000003fffc00000000001ffff000000000000ffc00000000000000000000000000000000000000000000000000000000000000000000000000000000000000',
 '000000001c000000000000007c00000000000063fa030000000000f7fb07800000000cfffa07800000001cfffe1f000000003effff7f800000001fffffffb00000018fffffffa6000013ffffffffe70000ffffffffffcf8001fffffffffe9fe003ffffffffffffe00fffffffffffffe003ffffffffffffb81fffffffffffff701ffffffffffffff01ffffffffffffff83ffffffffffffffe7ffffffffffffff87ffffffffffffffc3ffffffffffffffe7ffffffffffffffe7ffffffffffffffe7ffffffffffffffe7ffffffffffffffe1ffffffffffffff83ffffffffffffffc7ffffffe3ffffffe0038f7c80c7e180000000000000000000000000000000000'
];
function overlapsJudgmentImpact(beat,index,left,right,top,bottom){
 const x0=Math.max(0,Math.floor((left-beat.x)*64/beat.w));
 const x1=Math.min(63,Math.floor((right-beat.x)*64/beat.w));
 const y0=Math.max(0,Math.floor((top-beat.y)*32/beat.h));
 const y1=Math.min(31,Math.floor((bottom-beat.y)*32/beat.h));
 const mask=judgmentImpactMasks[index];
 for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
  const nibble=parseInt(mask[y*16+(x>>2)],16);
  if(nibble&(8>>(x%4)))return true;
 }
 return false;
}
function advanceJudgment(a,previous){
 if(a.cutin)return;
 if(previous===0)leafSound.play('judgmentPortal');
 for(const [index,beat] of judgmentBeats.entries()){
  if(previous>=beat.time||a.elapsed<beat.time)continue;
  leafSound.play(beat.sound);
  const targets=mobs.filter(m=>{
   if(!m.alive)return false;
   const height=monsterHitHeight(m),half=monsterHitHalfWidth(m,height);
   const along=(m.x-a.originX)*a.dir,bottom=m.y-a.originY,top=bottom-height;
   const bladeHit=along+half>=0&&along-half<=beat.reach&&bottom>=-beat.above&&top<=38;
   return bladeHit||overlapsJudgmentImpact(beat,index,along-half,along+half,top,bottom);
  }).sort((l,r)=>Math.abs(l.x-a.originX)-Math.abs(r.x-a.originX));
  for(const m of targets.slice(0,10)){
   damageMob(m,a.kind,a.dir,beat.slam?a.slamDamage:a.slashDamage,beat.slam?.38:.16,false);
  }
 }
}
// Twelve row-major cells per texture keep both dimensions below 4096 pixels.
function drawJudgmentFrame(art,frame,x,y,w,h){
 const image=portraitLayer('judgment2-'+art+'-'+Math.floor(frame/12),'dark-knight');
 if(!image.naturalWidth)return;
 const cell=frame%12;
 ctx.drawImage(image,(cell%4)*800,Math.floor(cell/4)*800,800,800,x,y,w,h);
}
function drawJudgment(a){
 if(a.cutin)return;
 const t=a.elapsed;
 const progress=(start,end)=>Math.max(0,Math.min(1,(t-start)/(end-start)));
 const lunge=22*progress(.83,.9)+32*progress(1.42,1.5)+16*progress(2.22,2.3);
 ctx.save();ctx.translate(a.originX,a.originY);ctx.scale(a.dir,1);
 ctx.save();ctx.globalAlpha*=progress(0,.22)*(1-progress(2.79,3));
 drawJudgmentFrame('knight',Math.min(47,Math.floor(t*16)),-104+lunge,-392,420,420);
 ctx.restore();
 for(const beat of judgmentBeats){
  const age=t-beat.time;
  if(age<0||age>=beat.fade)continue;
  const frame=Math.min(beat.frames-1,Math.floor(age/beat.fade*beat.frames));
  drawJudgmentFrame(beat.art,frame,beat.x,beat.y,beat.w,beat.h);
 }
 ctx.restore();
}
const cavalryEntry=.48,cavalryFade=1.7,cavalryEnd=2.18;
function cavalryTravel(age){return Math.max(0,age-cavalryEntry)*590;}
function advanceCavalry(f,dt){
 const previous=f.age;
 f.age+=dt;
 if(f.age<cavalryEntry)return;
 if(previous<cavalryFade){
  const start=cavalryTravel(previous),end=cavalryTravel(Math.min(f.age,cavalryFade));
  for(const m of mobs){
   const distance=(m.x-f.x)*f.dir;
   if(!m.alive||f.struck.has(m)||distance<start-40||distance>end+85||m.y<f.y-180||m.y>f.y+106)continue;
   f.struck.add(m);damageMob(m,f.kind,f.dir,f.amount,.16,false);
  }
  const beat=t=>Math.floor((t-cavalryEntry)/.39);
  if(beat(Math.min(f.age,cavalryFade))>beat(previous))leafSound.play('cavalryHooves');
  if(f.age>=cavalryFade)leafSound.play('cavalrySmoke');
 }
}
function drawCavalry(f){
 if(f.age<0)return;
 const age=f.age;
 const frame=age<cavalryEntry?Math.min(7,Math.floor(age/.06)):
  age<cavalryFade?8+Math.floor((age-cavalryEntry)/.065)%8:
  16+Math.min(7,Math.floor((age-cavalryFade)/.06));
 const image=portraitLayer('cavalry-'+Math.floor(frame/8),'dark-knight');
 if(!image.naturalWidth)return;
 // A fully visible rider spans about 168 source pixels from hoof to helm.
 const scale=2.5*124*fieldArtScale.player/168;
 ctx.save();ctx.translate(f.x+f.dir*cavalryTravel(age),f.y);ctx.scale(f.dir*scale,scale);
 ctx.drawImage(image,frame%4*320,Math.floor(frame%8/4)*288,320,288,-160,-253,320,288);ctx.restore();
}
function advanceCrossfire(wave,dt){
 const previous=wave.x;
 wave.x+=wave.dir*680*Math.min(dt,wave.life);
 for(const mob of mobs){
  if(!mob.alive||wave.targets.has(mob)||Math.abs(mob.y-45-wave.y)>80*crossfireHitScale)continue;
  const along=(mob.x-previous)*wave.dir;
  if(along<0||along>Math.abs(wave.x-previous)+178*crossfireHitScale)continue;
  wave.targets.add(mob);
  damageMob(mob,'crossfire',wave.dir,wave.amount);
 }
}
function tickBombArrow(dt){
 const rank=isHeavyArcher()?p.jobSkills?.bombArrow:0;
 if(!rank){bombReady=false;bombChargeTime=0;return;}
 if(bombReady)return;
 bombChargeTime+=dt;
 if(bombChargeTime+1e-8>=heavyBombSeconds(rank)){bombReady=true;leafSound.play('bombCharge');}
}
function updateJobCombat(dt){
 if(p.prideRemaining>0){
  p.prideRemaining=Math.max(0,p.prideRemaining-dt);
  if(!p.prideRemaining)p.prideStacks=0;
 }
 if(p.ranRemaining>0){p.ranRemaining=Math.max(0,p.ranRemaining-dt);if(!p.ranRemaining)p.ranStride=null;}tickBombArrow(dt);shadowEnchantTime=Math.max(0,shadowEnchantTime-dt);tickBladeDancer(dt);tickSeasonCrown(dt);tickElementalStatuses(dt);updateSouls(dt);energyPalmTime=Math.max(0,energyPalmTime-dt);updateIceShield(dt);updateMeteorFires(dt);for(const id in jobCooldowns)jobCooldowns[id]=Math.max(0,jobCooldowns[id]-dt);guardTime=Math.max(0,guardTime-dt);sharpEyesTime=Math.max(0,sharpEyesTime-dt);jobFX.forEach(f=>{if(f.kind==='thunderStomp')LeafStomp.advance(f,dt);if(f.kind==='blackShade')advanceApparition(f,dt);if(f.elementFx)advanceElementFx(f,dt);if(f.kind==='spectralCavalry')advanceCavalry(f,dt);if(f.kind==='crossfire')advanceCrossfire(f,dt);if(f.kind==='waterSeventh')advanceSeventhBolt(f,dt);if(f.kind==='waterTide')advanceTsunami(f,dt);f.life-=dt;});jobFX=jobFX.filter(f=>f.life>0);const due=[];jobEvents.forEach(e=>{e.delay-=dt;if(e.delay<=0)due.push(e);});jobEvents=jobEvents.filter(e=>e.delay>0);for(const e of due){if(e.kind==='breakerPulse')applyBreakerPulse(e,e.index);if(e.kind==='redlineRubbleSound')leafSound.play('redlineRubble');
 if(e.kind==='ironRound')detonateIronRound(e);if(e.kind==='shieldSecondSlash')shieldDoubleHit(p.x,p.y,e.dir,e.amount,true);if(e.kind==='dualSecondThrust')dualDoubleHit(p.x,p.y,e.dir,e.amount,true);if(e.kind==='fighterHit')resolveFighterHit(e);if(e.kind==='waterHit')resolveWaterHit(e);if(e.kind==='secondSlash'&&e.greatswordDouble)greatswordDoubleHit(e.x,e.y,e.dir,e.amount,true);else if(e.kind==='secondSlash'){areaHit('doubleAttack',e.x,e.y,145,e.amount,e.dir,0,true);leafSound.play('swing2');fx('returnSlash',e.x,e.y-48,e.dir,.22);}if(e.kind==='secondCrossbowBolt')launchCrossbowDouble(e.dir,e.amount,2);if(e.kind==='secondArrow')launchArcherArrow(e.dir,e.amount,true,e.gold?p.y-80:undefined,e.gold);if(e.kind==='heavyRainArrow'){
 const x=e.target.x,y=e.target.y-242;
 shoot('arrow',e.dir,e.amount,{x,y,vx:0,vy:715,rainColumn:true,heavyArt:'arrow',fieldOrigin:true,gold:e.gold});
}if(e.kind==='targetRainHit')resolveTargetRain(e);if(e.kind==='meteorHit')landMeteor(e);}}
function incomingDamage(raw){if(action?.kind==='waterFlux')return 0;const damage=Math.max(1,Math.round((raw-defense())*(guardTime>0?1-firstPower('ironGuard')*.12:1)));if(isPaladin()&&holyState.barrier>0){const absorbed=Math.min(damage,holyState.barrier);holyState.barrier-=absorbed;return damage-absorbed;}if(!druidDewRank()||typeof dewBarrier==='undefined')return damage;const absorbed=Math.min(damage,dewBarrier);dewBarrier-=absorbed;return damage-absorbed;}
function redlineSheet(page){
 return portraitLayer(page?'redline-wave-'+page:'redline-wave','projectiles');
}
function redlinePlacement(f){
 const cameraX=Math.floor(cam/2)*2;
 const origin=Math.max(cameraX+12,Math.min(cameraX+W-12,f.x));
 const available=f.dir>0?cameraX+W-origin:origin-cameraX;
 const scale=Math.min(f.width*3/1140,available/1204,(H-f.y-2)/192,(f.y-2)/245);
 return {origin,scale};
}
function drawRedlineWave(f,t){
 const frame=Math.max(0,Math.min(47,Math.floor(t*48)));
 const image=redlineSheet(Math.floor(frame/6));
 if(!image?.naturalWidth)return;
 const w=image.naturalWidth/3,h=image.naturalHeight/2,index=frame%6;
 const {origin,scale}=redlinePlacement(f);
 if(scale<=0)return;
 ctx.save();ctx.translate(origin,f.y);ctx.scale(f.dir*scale,scale);
 ctx.drawImage(image,index%3*w,Math.floor(index/3)*h,w,h,-44,-273,w,h);
 ctx.restore();
}
function twinImpactSheet(kind,page){
 return portraitLayer('twin-'+kind+'-hd-'+page,'projectiles');
}
function drawTwinImpactEffect(f,t){
 const eruption=f.kind==='twinEruption';
 const frames=eruption?60:16;
 const frame=Math.max(0,Math.min(frames-1,Math.floor(t*frames)));
 const page=eruption?Math.floor(frame/6):f.index;
 const image=twinImpactSheet(eruption?'eruption':'punch',page);
 if(!image?.naturalWidth)return;
 const cols=eruption?3:4,rows=eruption?2:4;
 const w=image.naturalWidth/cols,h=image.naturalHeight/rows;
 const cell=eruption?frame%6:frame,sx=cell%cols*w,sy=Math.floor(cell/cols)*h;
 const left=Math.floor(cam/2)*2+8,right=left+W-16;
 const x=Math.max(left+1,Math.min(right-1,f.x));
 const anchorY=eruption?470:h/2;
 const scale=Math.min(eruption?1:f.width/360,(f.y-6)/anchorY,(H-f.y-6)/(h-anchorY));
 if(scale<=0)return;
 ctx.save();ctx.translate(x,f.y);ctx.scale(f.dir,1);
 const forward=f.dir>0?right-x:x-left,back=right-left-forward;
 // Keep the epicentre on the impact and fit each wing into its own side of the view.
 const anchorX=eruption?w/2:36;
 const rearWidth=Math.min(back,anchorX*scale),frontWidth=Math.min(forward,(w-anchorX)*scale);
 ctx.drawImage(image,sx,sy,anchorX,h,-rearWidth,-anchorY*scale,rearWidth,h*scale);
 ctx.drawImage(image,sx+anchorX,sy,w-anchorX,h,0,-anchorY*scale,frontWidth,h*scale);
 ctx.restore();
}
function drawCrossfire(frame,x,y,dir,empowered){
 const image=portraitLayer(empowered?'soul-crossfire':'crossfire-wave','dark-knight');
 if(!image.naturalWidth)return;
 ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
 ctx.scale(crossfireVisualScale,crossfireVisualScale);
 ctx.drawImage(image,frame%4*320,Math.floor(frame/4)*256,320,256,0,-80,200,160);
 ctx.restore();
}
const roarRadius=405,roarOnset=.56,roarInterval=.20;
function advanceRoar(a){
 while(a.roarHits<3&&a.elapsed+1e-9>=roarOnset+a.roarHits*roarInterval){
  a.roarHits++;
  for(const m of a.targets)if(m.alive)
   damageMob(m,a.kind,Math.sign(m.x-a.originX)||a.dir,a.amount,.25,false);
 }
}
function drawRoar(){
 const casting=action?.kind==='deathRoar';
 if(!casting&&(!isDarkKnight()||roarBuffTime<=0))return;
 const age=casting?Math.max(0,action.elapsed-roarOnset):0;
 // Four frames per impact, with the final frame held through recovery.
 const frame=casting?Math.min(11,Math.floor((age+.0000001)*4/roarInterval)):11;
 const sx=frame%4*400,sy=Math.floor(frame/4)*400;
 if(casting){
  const ring=portraitLayer('roar-range-12','dark-knight'),diameter=roarRadius*2*400/365;
  if(ring.naturalWidth)ctx.drawImage(ring,sx,sy,400,400,action.originX-diameter/2,action.originY-diameter/2,diameter,diameter);
 }
 const image=portraitLayer('roar-cast-12','dark-knight');
 if(!image.naturalWidth)return;
 const size=casting?290:88;
 ctx.save();ctx.translate(p.x,p.y);ctx.scale(casting?action.dir:p.dir,1);
 if(!casting)ctx.globalAlpha=Math.min(1,roarBuffTime)*(.48+.08*Math.sin(time*5));
 ctx.drawImage(image,sx,sy,400,400,-size/2,-size*.88,size,size);
 ctx.restore();
}
function drawDeadBoltBlast(x,y,dir,t){
 // Match the ignition at (69,538) and the pressure front at x=1006 to the damage segment.
 const w=breakerBlastReach*1.5*1024/937,h=breakerBlastHeight*1.7*1024/620;
 const left=x-dir*w*69/1024,top=y-h*538/1024,right=left+dir*w;
 if(Math.max(left,right)<cam||Math.min(left,right)>cam+W||top>H||top+h<0)return;
 const frame=Math.max(0,Math.min(23,Math.floor(t*24))),cell=frame%12;
 const art=portraitLayer('deadbolt-24-'+Math.floor(frame/12),'projectiles');
 if(!art?.naturalWidth)return;
 ctx.save();ctx.translate(left,top);ctx.scale(dir,1);
 ctx.drawImage(art,2+cell%3*612,2+Math.floor(cell/3)*484,608,480,0,0,w,h);
 ctx.restore();
}
function drawJobCombat(){
 if(action?.kind==='lockOn'&&!action.hit){
  ctx.save();ctx.strokeStyle='#ff3535';ctx.lineWidth=4;
  const radius=17+8*Math.max(0,1-action.elapsed*3);
  for(const mob of action.targets){
   if(!mob.alive)continue;
   const x=mob.x,y=mob.y-monsterHitHeight(mob)/2;
   ctx.beginPath();ctx.arc(x,y,radius,0,Math.PI*2);
   for(let i=0;i<4;i++){
    const dx=Math.cos(i*Math.PI/2),dy=Math.sin(i*Math.PI/2);
    ctx.moveTo(x+dx*(radius-4),y+dy*(radius-4));ctx.lineTo(x+dx*(radius+5),y+dy*(radius+5));
   }
   ctx.stroke();ctx.fillStyle='#ffcccc';ctx.fillRect(x-2,y-2,4,4);
  }
  ctx.restore();
 }
 drawElementalStatuses();
 if(elementalCasts.includes(action?.kind))drawElementCast(action);
 drawRoar();
 if(action?.kind==='moonHunt')drawHuntLines(action);
 if(action?.kind==='shadowBlade')drawShadowBlades(action);
 if(action?.kind==='abyssGrasp')drawGrasp(action);
 if(soulDrops.length){
  const art=portraitLayer('soul-motion','dark-knight');
  if(art.naturalWidth)for(const s of soulDrops){
   const frame=Math.floor(s.age*12)%8;
   const bob=s.age<1?-Math.sin(s.age*Math.PI)*12:0;
   ctx.drawImage(art,frame*48,0,48,48,s.x-20,s.y-20+bob,40,40);
  }
 }
 if(action?.kind==='crossfire'&&action.elapsed>=.18&&!action.hit){
  const frame=action.elapsed<.45?0:action.elapsed<.53?1:action.elapsed<.63?2:action.elapsed<.76?3:4;
  drawCrossfire(frame,p.x+action.dir*crossfireStartOffset,p.y-65,action.dir,!!action.soulPower);
 }
 if(action?.kind==='groundUpper'){
  const a=action,t=a.elapsed;
  if(t<a.entry)drawUpperSheet('ground-trail',Math.min(3,Math.floor(t/a.entry*4)),p.x,p.y,a.dir,120,85,.95);
  else if(t<a.finish)drawUpperSheet('ground-trail',8+Math.floor((t-a.entry)*18)%4,a.contactX,a.floor,a.dir,170,98,.86);
 }
 if(action?.kind==='ironGrab')drawIronGrab(action);
 if(action?.kind==='cardBarrage')drawCardBarrage(action);
 if(action?.kind==='deadHand')drawDeadHand(action);
 if(action?.kind==='energyStream'||(action?.beamForm!=null&&action.hit))drawEnergyBeam(action);
 if(action?.qiForm!=null&&action.beamForm==null&&!action.hit&&action.elapsed>=action.impactAt*.45){
  const point=qiPalmOrigin(action);
  const frame=action.elapsed<action.impactAt*.8?0:1;
  drawQiEffect(false,action.qiForm,frame,point.x-action.dir*(frame?12:18),point.y,action.dir,action.elapsed-action.impactAt);
 }
 if(!action?.hit&&(action?.kind==='fireball'||action?.kind==='magicBolt')){
  const point=boltCastOrigin(action.dir,p.equipment?.weapon==='orb'?orbCastFrame(action):Math.min(1,Math.floor(4*action.elapsed/action.duration)));
  const fire=action.kind==='fireball';
  drawMageSpellArt(fire?'fireball-portal':'magic-bolt-portal',action.elapsed<action.impactAt*.4?0:1,point.x,point.y,fire?43:44);
 }
 if(action?.kind==='meteor')drawPlayerArt(()=>drawMeteorSigil(action));
 if(action?.kind==='qiVortex'&&!action.hit){
  const hand=vortexHand(action.dir);
  drawVortex(Math.min(5,Math.floor(action.elapsed/.06)),hand.x,hand.y,action.dir,64);
 }
 for(const f of jobFX){const t=1-f.life/f.max,dir=f.dir,color=f.kind==='frost'?'#c0e4ec':'#f5d68e';
 if(f.kind==='huntAppear'||f.kind==='huntVanish'){
  drawShadeFrame('hunt-smoke',(f.kind==='huntAppear'?4:0)+Math.min(3,Math.floor(t*4)),f.x,f.y-60,120);continue;
 }
 if(f.kind==='greatImpact'){
  ctx.save();ctx.translate(f.x,f.y);ctx.scale(dir,1);
  drawShadeFrame('great-impact',Math.min(7,Math.floor(t*8)),27,0,128);ctx.restore();continue;
 }
 if(f.kind==='shadeSplit'){drawShadeFrame('split-flash',Math.min(2,Math.floor(t*3)),f.x,f.y,65);continue;}
 if(f.kind==='blackShade'){
  const frame=Math.min(4,Math.floor(t*5)),target=f.target;
  ctx.save();ctx.translate(target.x,target.y);ctx.scale(f.dir,1);
  drawShadeFrame(f.gender+'-apparition',frame,-31,-39,100);
  if(frame<3&&target.alive)drawShadeFrame('dark-marks',4,0,-monsterHitHeight(target)-19,30);
  ctx.restore();continue;
 }
 if(f.kind==='shadowArrowImpact'){drawShadowArrowFx('impact',Math.min(2,Math.floor(t*3)),f.x,f.y,0,100);continue;}
 if(f.elementFx){drawElementFx(f,t);continue;}
 if(f.kind==='crossfire'){drawCrossfire(f.empowered?5+Math.min(6,Math.floor(t*7)):5+Math.floor(t*12)%3,f.x,f.y,dir,f.empowered);continue;}
 if(f.kind==='spectralCavalry'||f.kind==='twinPunch'||f.kind==='twinEruption')continue;
 if(f.kind==='redlineWave'){
  drawRedlineWave(f,t);
  continue;
 }
 if(f.kind==='homingFlash'||f.kind==='homingBurst'){
  const flash=f.kind==='homingFlash';
  drawHomingFrame('burst',flash?1:Math.min(11,Math.floor(t*12)),f.x,f.y,flash?65:195,dir>0?0:Math.PI);
  continue;
 }
 if(f.kind==='missileLaunch'||f.kind==='missileImpact'){
  const blast=f.kind==='missileImpact',size=blast?150:54;
  drawMissilePart(blast?3:0,Math.floor(t*6),f.x,f.y,size,size,dir>0?0:Math.PI);continue;
 }
 if(f.kind==='upperEruption'){drawUpperEruption(f,t);continue;}
 if(f.kind==='upperContact'){
  drawUpperSheet('ground-trail',4+Math.min(3,Math.floor(t*4)),f.x,f.y+4,dir,150,108,.50);continue;
 }
 if(f.kind==='deadBoltBlast'){
  drawDeadBoltBlast(f.x,f.y,dir,t);continue;
 }
 if(f.kind==='breakerBlast'){
  const art=portraitLayer('breaker-blast','projectiles');
  if(art?.naturalWidth){
   const frame=Math.min(7,Math.floor(t*8));
   ctx.save();ctx.translate(f.x,f.y);ctx.scale(dir,1);
   ctx.drawImage(art,frame%2*320,Math.floor(frame/2)*160,320,160,0,-breakerBlastHeight/2,breakerBlastReach,breakerBlastHeight);
   ctx.restore();
  }
  continue;
 }
 if(f.kind==='cardSpinBurst'){drawCardSpinBurst(f);continue;}
 if(f.kind==='orbitImpact'){
  if(typeof Image!=='undefined'){
   const im=portraitLayer('orbit-impact','projectiles');
   if(im.naturalWidth){
    const w=im.naturalWidth/4,h=im.naturalHeight;
    ctx.drawImage(im,Math.min(3,Math.floor(t*4))*w,0,w,h,f.x-32,f.y-40,64,80);
   }
  }
  continue;
 }
 if(f.kind==='cardTear'){
  if(typeof Image!=='undefined'){
   const image=portraitLayer('card-tear','projectiles');
   if(image.naturalWidth){
    const frame=Math.min(7,3+Math.floor(t*5));
    ctx.drawImage(image,frame%4*448,Math.floor(frame/4)*448,448,448,f.x-62,f.y-62,124,124);
   }
  }
  continue;
 }
 if(f.kind==='dualThrustFX'||f.kind==='dualThrustContact'){drawDualDoubleFX(f,t);continue;}
 if(f.kind==='dualMegaX'){
  if(typeof Image==='undefined')continue;
  const image=portraitLayer('dual-mega-x','warrior');
  if(image.complete&&image.naturalWidth){
   const frame=t<.09?0:t<.53?1:t<.8?2:3;
   ctx.drawImage(image,frame%2*640,Math.floor(frame/2)*640,640,640,f.x-92,f.y-92,184,184);
  }
  continue;
 }
 if(f.kind==='shieldDoubleFirst'||f.kind==='shieldDoubleSecond'){drawShieldDoubleFX(f,t);continue;}
 if(f.kind==='shieldMegaThrust'){
  if(typeof Image==='undefined')continue;
  const art=portraitLayer('shield-mega-thrust','warrior');
  if(art.complete&&art.naturalWidth){
   const frame=t<.13?0:t<.49?1:t<.75?2:3;
   ctx.save();
   ctx.translate(f.x,f.y);
   ctx.scale(f.dir,1);
   ctx.drawImage(art,frame*512,0,512,512,-12,-106,242,212);
   ctx.restore();
  }
  continue;
 }
 if(f.kind==='megaGround'){
  if(typeof Image==='undefined')continue;
  const impact=portraitLayer('mega-ground-v3','warrior');
  if(impact.complete&&impact.naturalWidth){
   const width=impact.naturalWidth/4;
   ctx.drawImage(impact,Math.min(3,Math.floor(t*4))*width,0,width,impact.naturalHeight,f.x-176,f.y-455*352/640,352,352);
  }
  continue;
 }
 if(f.kind==='volleyRelease'||f.kind==='volleyHit'){qiHaloFX.flash(ctx,f.x,f.y,t,f.kind==='volleyRelease');continue;}
 if(f.kind==='qiWaveImpact'){drawQiWaveArt(true,t,f.x,f.y,f.dir);continue;}
 if(f.kind==='qiImpact'){drawQiEffect(true,f.form,Math.min(7,Math.floor(t*8)),f.x,f.y,dir,t);continue;}
 if(f.kind==='doubleHead'||f.kind==='doubleWaist'){drawDoubleImpact(f,t);continue;}
 if(f.kind==='thunderStomp'){LeafStomp.draw(ctx,f);continue;}
 if(f.kind.startsWith('fighter')){drawFighterEffect(f,t);continue;}
 if(f.kind==='fireballImpact'){drawMageSpellArt('fireball-impact',Math.min(3,Math.floor(t*4)),f.x,f.y,83);continue;}
 if(f.kind==='fireballRelease'){
  ctx.save();ctx.globalAlpha*=1-t;drawMageSpellArt('fireball-portal',1,f.x,f.y,43*(1-.25*t));ctx.restore();continue;
 }
 if(f.kind==='magicBoltRelease'){
  ctx.save();ctx.globalAlpha*=1-t;drawMageSpellArt('magic-bolt-portal',1,f.x,f.y,44*(1-.25*t));ctx.restore();continue;
 }
 if(f.kind==='magicBoltImpact'){drawMageSpellArt('magic-bolt-impact',Math.min(3,Math.floor(t*4)),f.x,f.y,62);continue;}
 if(f.kind==='staffBoltImpact'){drawStaffBoltFrame('impact',Math.min(3,Math.floor(t*4)),f.x,f.y,55,0,f.gold,f.blue,f.purple);continue;}
 if(f.kind==='iceShatter'){
  const frame=Math.min(4,Math.floor(t*5));
  drawMageSpellArt('ice-shield-burst',frame,f.x,f.y,(158+150*t*t)*fieldArtScale.player);continue;
 }
 if(f.kind==='walkerBurst'||f.kind==='airshipBlast'){
  const atlas=portraitLayer('walker-burst','mechanic');
  const frame=Math.min(8,Math.floor(t*9));
  if(atlas.naturalWidth){
   ctx.save();ctx.globalAlpha=Math.min(1,(1-t)*5);
   const size=f.kind==='airshipBlast'?150:266;
   ctx.drawImage(atlas,frame%3*600,Math.floor(frame/3)*600,600,600,f.x-size/2,f.y-size/2,size,size);
   ctx.restore();
  }
  continue;
 }
 if(f.kind==='bombBurst'||f.kind==='clockBirdBurst'){
  const size=f.kind==='clockBirdBurst'?52:248;
  const burst=portraitLayer('bomb-burst','heavy-archer');
  const frame=t<.13?0:t<.33?1:t<.70?2:3;
  if(burst.naturalWidth){ctx.save();ctx.globalAlpha=frame===3?Math.max(0,(1-t)/.30):1;ctx.drawImage(burst,256*frame,0,256,256,f.x-size/2,f.y-size/2,size,size);ctx.restore();}
  continue;
 }
 if(f.kind==='lockBeam'){
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.angle);ctx.globalAlpha=1-t;
  const length=Math.max(0,Math.hypot(f.arrow.x-f.x,f.arrow.y-f.y)-128);
  ctx.fillStyle='#ed6237';ctx.fillRect(0,-6,length,12);ctx.fillStyle='#ffb663';ctx.fillRect(0,-4,length,8);ctx.fillStyle='#fff5c4';ctx.fillRect(0,-2,length,4);
  ctx.restore();continue;
 }
 if(f.kind==='fiveFlash'){
  const image=portraitLayer('five-flash','heavy-archer');
  if(image.naturalWidth){ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);ctx.globalAlpha=1-t;ctx.drawImage(image,-12,-34,52+18*t,48);ctx.restore();}
  continue;
 }
 if(f.kind==='backstepDust'||f.kind.startsWith('pierce')||f.kind.startsWith('doubleShot')||f.kind==='sharpEyes'||f.kind.startsWith('targetRain')){drawArcherEffect(f,t);continue;}
 if(f.kind==='fluxWave'){drawFluxWave(f);continue;}
 if(f.kind==='ranFinish'){
  const img=portraitLayer('ran-finisher','water');
  if(img.naturalWidth&&f.x>=cam-120&&f.x<=cam+W+120){
   const w=135*(.34+.86*(1-(1-t)**3)),h=w*img.naturalHeight/img.naturalWidth;
   ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);ctx.rotate((t-.3)*.18);
   ctx.globalAlpha*=Math.min(1,(1-t)*2.4);ctx.drawImage(img,-w/2,-h/2,w,h);ctx.restore();
  }
  continue;
 }
 if(f.kind==='ranStep'){
  if(!ranActive())continue;
  if(f.x<cam-24||f.x>cam+W+24)continue;
  const art=portraitLayer('ran-step','water'),frame=Math.min(11,Math.floor(t*12));
  if(art.naturalWidth){ctx.save();ctx.translate(f.x,f.y);ctx.scale(f.dir,1);ctx.globalAlpha*=.96;
   ctx.drawImage(art,frame%4*80,Math.floor(frame/4)*36,80,36,-19,-14,38,17);ctx.restore();}
  continue;
 }
 if(f.kind==='waterSeventh'){drawSeventhBolt(f);continue;}
 if(f.kind.startsWith('water')){drawWaterEffect(f,t);continue;}
 if(['slash','returnSlash','megaSlash','groundRupture'].includes(f.kind))drawWarriorFX(f,t);
 else if(f.kind==='rain'){for(let i=0;i<9;i++){const x=f.x-150+i*35,y=f.y-260+((t*360+i*32)%240);block(ctx,x,y,4,36,color);block(ctx,x-4,y+28,12,6,'#d2e8ba');}}
 else if(f.kind==='meteor')drawFallingMeteor(f,t);
 else {const radius=f.kind==='frost'?40+t*200:40+t*230;for(let i=0;i<16;i++){const a=i*Math.PI/8;block(ctx,f.x+Math.cos(a)*radius,f.y+Math.sin(a)*(radius*.4),8,12,color);}}}
 if(guardTime>0)drawPlayerArt(()=>drawIronGuard(action));
 if(iceShield)drawPlayerArt(drawIceShield);
}

function changeEquipment(slot,id){
 if(!started||window.leafLoading||!['character','inventory'].includes(menuOpen)||!p.job)return false;
 if(slot==='weapon'&&id!==null&&!Object.hasOwn(currentWeapons(),id))return false;
 if(slot==='armor'&&(typeof id!=='boolean'||(id&&!currentArmor())))return false;
 if(slot!=='weapon'&&slot!=='armor')return false;
 p.equipment[slot]=id;
 p.mp=Math.min(p.mp,maxMP());
 save();refreshMenus();hud();return true;
}


function launchMagicBolt(dir,amount){
 const range=WORLD/2;
 const verticalRange=H/2;
 const distance=m=>Math.hypot(m.x-p.x,m.y-p.y);
 const target=mobs.filter(m=>m.alive&&(m.x-p.x)*dir>0&&Math.abs(m.y-p.y)<=verticalRange&&distance(m)<=range)
  .sort((a,b)=>distance(a)-distance(b))[0];
 const origin=boltCastOrigin(dir);
 const shot={...origin,fieldOrigin:true,forwardOrigin:p.x};
 if(target)Object.assign(shot,{target,life:2.5,remaining:range+40});
 leafSound.play('magicBoltRelease');
 fx('magicBoltRelease',origin.x,origin.y,dir,.15);
 shoot('lightning',dir,amount,shot);
}

function updateMagicBolt(bolt,dt){
 const target=bolt.target;
 if(!target.alive){bolt.life=0;return;}
 const forwardGap=(target.x-bolt.x)*bolt.dir;
 if((target.x-bolt.forwardOrigin)*bolt.dir<=0||forwardGap < -22){
  bolt.target=null;
  bolt.life=Math.min(bolt.life,bolt.remaining/Math.abs(bolt.vx));
  return;
 }
 const dx=bolt.dir*Math.max(0,forwardGap),dy=target.y-30-bolt.y;
 const distance=Math.hypot(dx,dy);
 const step=Math.min(1050*dt,bolt.remaining);
 if(distance<=step+12){
  fx('magicBoltImpact',target.x,target.y-30,bolt.dir,.24);
  damageMob(target,'lightning',Math.sign(dx)||bolt.dir,bolt.amount);
  bolt.life=0;
  return;
 }
 bolt.x+=dx/distance*step;
 bolt.y+=dy/distance*step;
 bolt.remaining-=step;
 if(bolt.remaining<=0)bolt.life=0;
}

