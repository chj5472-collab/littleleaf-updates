'use strict';
const thornArt = {"textures":{"male-cast":{"src":"assets/druid/thorn/male-cast.webp","width":1536,"height":1024,"sha256":"710260d28d77a10a69b62321cead30fd9641b99fd19159eba48ff9fb6f075508","transparent":true,"ratio":0.5},"female-cast":{"src":"assets/druid/thorn/female-cast.webp","width":1536,"height":1024,"sha256":"3fdf4f128045d85b6ea1f4641ced90ab680889f3168e10d3be1789ae5983e4de","transparent":true,"ratio":0.5},"thorn-plant":{"src":"assets/druid/thorn/thorn-plant.webp","width":1024,"height":1536,"sha256":"c42243727edd3a41bf9c03a522e06049fbd35310afb0ccca188d5e86e1592686","transparent":true,"ratio":0.5},"thorn-effects":{"src":"assets/druid/thorn/thorn-effects.webp","width":1536,"height":1024,"sha256":"a3297d8681094ac4ff7ff0018a6885e08827b1c2523f278292d2f751c58e861d","transparent":true,"ratio":0.5}},"clips":{"maleCast":{"imageId":"male-cast","referenceHeight":400,"loop":false,"frames":[{"sourceRect":{"x":91,"y":32,"w":195,"h":422},"anchor":{"x":108.5,"y":413},"anchorKind":"feet","durationMs":120},{"sourceRect":{"x":433,"y":49,"w":253,"h":405},"anchor":{"x":136.5,"y":396},"anchorKind":"feet","durationMs":100},{"sourceRect":{"x":790,"y":71,"w":283,"h":383},"anchor":{"x":138.5,"y":374},"anchorKind":"feet","durationMs":140},{"sourceRect":{"x":1172,"y":96,"w":291,"h":358},"anchor":{"x":150.0,"y":349},"anchorKind":"feet","durationMs":140},{"sourceRect":{"x":49,"y":568,"w":288,"h":399},"anchor":{"x":134.5,"y":390},"anchorKind":"feet","durationMs":180},{"sourceRect":{"x":429,"y":555,"w":287,"h":412},"anchor":{"x":141.0,"y":403},"anchorKind":"feet","durationMs":180},{"sourceRect":{"x":823,"y":549,"w":244,"h":418},"anchor":{"x":131.0,"y":409},"anchorKind":"feet","durationMs":120},{"sourceRect":{"x":1224,"y":545,"w":193,"h":420},"anchor":{"x":107.0,"y":411},"anchorKind":"feet","durationMs":120}],"durationMs":1100},"femaleCast":{"imageId":"female-cast","referenceHeight":400,"loop":false,"frames":[{"sourceRect":{"x":70,"y":54,"w":235,"h":392},"anchor":{"x":148.5,"y":383},"anchorKind":"feet","durationMs":120},{"sourceRect":{"x":433,"y":76,"w":260,"h":369},"anchor":{"x":146.0,"y":361},"anchorKind":"feet","durationMs":100},{"sourceRect":{"x":798,"y":91,"w":282,"h":355},"anchor":{"x":143.5,"y":346},"anchorKind":"feet","durationMs":140},{"sourceRect":{"x":1167,"y":110,"w":309,"h":334},"anchor":{"x":173.0,"y":325},"anchorKind":"feet","durationMs":140},{"sourceRect":{"x":34,"y":599,"w":317,"h":359},"anchor":{"x":144.0,"y":351},"anchorKind":"feet","durationMs":180},{"sourceRect":{"x":423,"y":581,"w":313,"h":377},"anchor":{"x":146.5,"y":369},"anchorKind":"feet","durationMs":180},{"sourceRect":{"x":809,"y":577,"w":254,"h":381},"anchor":{"x":152.0,"y":372},"anchorKind":"feet","durationMs":120},{"sourceRect":{"x":1204,"y":566,"w":237,"h":392},"anchor":{"x":153.0,"y":383},"anchorKind":"feet","durationMs":120}],"durationMs":1100},"plantGrow":{"imageId":"thorn-plant","referenceHeight":180,"loop":false,"frames":[{"sourceRect":{"x":70,"y":160,"w":117,"h":75},"anchor":{"x":58,"y":66},"anchorKind":"root","durationMs":80},{"sourceRect":{"x":326,"y":154,"w":117,"h":81},"anchor":{"x":58,"y":72},"anchorKind":"root","durationMs":80},{"sourceRect":{"x":581,"y":137,"w":118,"h":98},"anchor":{"x":59,"y":89},"anchorKind":"root","durationMs":80},{"sourceRect":{"x":821,"y":92,"w":133,"h":143},"anchor":{"x":75,"y":134},"anchorKind":"root","durationMs":80},{"sourceRect":{"x":46,"y":335,"w":161,"h":156},"anchor":{"x":82,"y":147},"anchorKind":"root","durationMs":80},{"sourceRect":{"x":295,"y":318,"w":164,"h":173},"anchor":{"x":89,"y":164},"anchorKind":"root","durationMs":80},{"sourceRect":{"x":548,"y":319,"w":171,"h":172},"anchor":{"x":92,"y":163},"anchorKind":"root","durationMs":80,"muzzleAnchor":{"x":157.5,"y":27.5}},{"sourceRect":{"x":802,"y":319,"w":182,"h":172},"anchor":{"x":94,"y":163},"anchorKind":"root","durationMs":80,"muzzleAnchor":{"x":169.5,"y":40.5}}],"durationMs":640},"plantIdle":{"imageId":"thorn-plant","referenceHeight":180,"loop":true,"frames":[{"sourceRect":{"x":40,"y":576,"w":176,"h":171},"anchor":{"x":88,"y":162},"anchorKind":"root","durationMs":160,"muzzleAnchor":{"x":163.5,"y":40.5}},{"sourceRect":{"x":296,"y":568,"w":180,"h":179},"anchor":{"x":88,"y":170},"anchorKind":"root","durationMs":160,"muzzleAnchor":{"x":167.5,"y":35.0}},{"sourceRect":{"x":550,"y":560,"w":181,"h":187},"anchor":{"x":90,"y":178},"anchorKind":"root","durationMs":160,"muzzleAnchor":{"x":170.5,"y":31.5}},{"sourceRect":{"x":808,"y":576,"w":176,"h":171},"anchor":{"x":88,"y":162},"anchorKind":"root","durationMs":160,"muzzleAnchor":{"x":162.5,"y":41.0}}],"durationMs":640},"plantFire":{"imageId":"thorn-plant","referenceHeight":180,"loop":true,"frames":[{"sourceRect":{"x":40,"y":832,"w":176,"h":171},"anchor":{"x":88,"y":162},"anchorKind":"root","durationMs":70,"muzzleAnchor":{"x":162.5,"y":40.5}},{"sourceRect":{"x":292,"y":836,"w":174,"h":167},"anchor":{"x":92,"y":158},"anchorKind":"root","durationMs":70,"muzzleAnchor":{"x":163.5,"y":31.5}},{"sourceRect":{"x":541,"y":845,"w":182,"h":158},"anchor":{"x":99,"y":149},"anchorKind":"root","durationMs":70,"muzzleAnchor":{"x":170.5,"y":31.5}},{"sourceRect":{"x":793,"y":823,"w":207,"h":180},"anchor":{"x":103,"y":171},"anchorKind":"root","durationMs":70,"muzzleAnchor":{"x":194.5,"y":48.5}},{"sourceRect":{"x":34,"y":1079,"w":173,"h":180},"anchor":{"x":94,"y":171},"anchorKind":"root","durationMs":70,"muzzleAnchor":{"x":134.5,"y":33.5}},{"sourceRect":{"x":292,"y":1084,"w":170,"h":175},"anchor":{"x":92,"y":166},"anchorKind":"root","durationMs":70,"muzzleAnchor":{"x":125.5,"y":25.0}},{"sourceRect":{"x":554,"y":1086,"w":169,"h":173},"anchor":{"x":86,"y":164},"anchorKind":"root","durationMs":70,"muzzleAnchor":{"x":155.5,"y":36.5}},{"sourceRect":{"x":809,"y":1088,"w":175,"h":171},"anchor":{"x":87,"y":162},"anchorKind":"root","durationMs":70,"muzzleAnchor":{"x":161.5,"y":41.5}}],"durationMs":560,"launchFrame":3},"plantFade":{"imageId":"thorn-plant","referenceHeight":180,"loop":false,"frames":[{"sourceRect":{"x":40,"y":1361,"w":170,"h":154},"anchor":{"x":88,"y":145},"anchorKind":"root","durationMs":100},{"sourceRect":{"x":305,"y":1377,"w":168,"h":138},"anchor":{"x":79,"y":129},"anchorKind":"root","durationMs":100},{"sourceRect":{"x":574,"y":1370,"w":134,"h":145},"anchor":{"x":66,"y":136},"anchorKind":"root","durationMs":100},{"sourceRect":{"x":834,"y":1411,"w":116,"h":61},"anchor":{"x":62,"y":95},"anchorKind":"root","durationMs":100}],"durationMs":400},"thornFlight":{"imageId":"thorn-effects","referenceHeight":72,"loop":true,"frames":[{"sourceRect":{"x":59,"y":109,"w":255,"h":85},"anchor":{"x":246.5,"y":43.0},"anchorKind":"projectileTip","durationMs":70},{"sourceRect":{"x":418,"y":110,"w":280,"h":84},"anchor":{"x":271.5,"y":42.0},"anchorKind":"projectileTip","durationMs":70},{"sourceRect":{"x":785,"y":109,"w":297,"h":85},"anchor":{"x":288.5,"y":43.0},"anchorKind":"projectileTip","durationMs":70},{"sourceRect":{"x":1206,"y":110,"w":260,"h":84},"anchor":{"x":251.5,"y":42.0},"anchorKind":"projectileTip","durationMs":70}],"durationMs":280},"muzzle":{"imageId":"thorn-effects","referenceHeight":112,"loop":false,"frames":[{"sourceRect":{"x":131,"y":351,"w":100,"h":77},"anchor":{"x":59,"y":41},"anchorKind":"muzzle","durationMs":55},{"sourceRect":{"x":497,"y":330,"w":145,"h":113},"anchor":{"x":77,"y":62},"anchorKind":"muzzle","durationMs":55},{"sourceRect":{"x":866,"y":330,"w":189,"h":120},"anchor":{"x":92,"y":62},"anchorKind":"muzzle","durationMs":55},{"sourceRect":{"x":1270,"y":348,"w":148,"h":89},"anchor":{"x":72,"y":44},"anchorKind":"muzzle","durationMs":55}],"durationMs":220},"impact":{"imageId":"thorn-effects","referenceHeight":128,"loop":false,"frames":[{"sourceRect":{"x":141,"y":584,"w":95,"h":110},"anchor":{"x":49,"y":56},"anchorKind":"impactCenter","durationMs":55},{"sourceRect":{"x":493,"y":574,"w":152,"h":133},"anchor":{"x":81,"y":66},"anchorKind":"impactCenter","durationMs":55},{"sourceRect":{"x":868,"y":565,"w":187,"h":142},"anchor":{"x":90,"y":75},"anchorKind":"impactCenter","durationMs":55},{"sourceRect":{"x":1263,"y":583,"w":153,"h":110},"anchor":{"x":79,"y":57},"anchorKind":"impactCenter","durationMs":55}],"durationMs":220},"summon":{"imageId":"thorn-effects","referenceHeight":128,"loop":false,"frames":[{"sourceRect":{"x":105,"y":859,"w":182,"h":94},"anchor":{"x":91,"y":86},"anchorKind":"ground","durationMs":90},{"sourceRect":{"x":465,"y":833,"w":217,"h":124},"anchor":{"x":115,"y":112},"anchorKind":"ground","durationMs":90},{"sourceRect":{"x":845,"y":820,"w":230,"h":143},"anchor":{"x":119,"y":125},"anchorKind":"ground","durationMs":90},{"sourceRect":{"x":1237,"y":825,"w":209,"h":129},"anchor":{"x":111,"y":120},"anchorKind":"ground","durationMs":90}],"durationMs":360}}};
const thornPlants=[], thornShots=[], thornFx=[], thornImages=new Map();
let thornOwner, thornMap, thornSlot;
function clearThorns(){
 raffFlower=null;raffPoison.clear();
 thornPlants.length=thornShots.length=thornFx.length=0;
 thornOwner=p; thornMap=p.map; thornSlot=activeCharacterSlot;
}
function thornContext(){
 if(thornOwner!==p||thornMap!==p.map||thornSlot!==activeCharacterSlot) clearThorns();
}
function startThorn(cast,rank){
 thornContext();
 const point=druidLinkPlacement(cast.dir,{verticalRange:240});
 if(thornPlants.length>=3)leaveDew(thornPlants.shift());
 thornPlants.push({...point,dir:cast.dir,age:0,nextBurst:2,remaining:0,nextShot:0,power:druidSummonPower()*druidPercent('druidThorn',rank)/100,lastShot:-10});
 Object.assign(cast,{duration:thornArt.clips.maleCast.frames.reduce((n,f)=>n+f.durationMs,0)/1000,hit:true});
 thornFx.push({...point,clip:'summon',age:0,height:100});
 leafSound.play('gardenSow');
}
function thornFrame(name,age){
 const clip=thornArt.clips[name],duration=clip.frames.reduce((n,f)=>n+f.durationMs,0);
 let ms=clip.loop?age*1000%duration:age*1000;
 for(const frame of clip.frames){ms-=frame.durationMs;if(ms<0)return frame;}
 return clip.frames[clip.frames.length-1];
}
function paintThorn(g,name,age,x,y,height,dir=1,angle=0){
 const clip=thornArt.clips[name],tex=thornArt.textures[clip.imageId];
 if(!thornImages.has(tex.src)){const im=new Image();im.src=tex.src;thornImages.set(tex.src,im);}
 const im=thornImages.get(tex.src);if(!im.complete||!im.naturalWidth)return;
 const f=thornFrame(name,age),r=f.sourceRect,k=height/clip.referenceHeight,z=tex.ratio;
 g.save();if(growthRain>0&&name.startsWith("plant")){g.shadowColor="#bbff80";g.shadowBlur=4;}g.translate(x,y);g.rotate(angle);g.scale(dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(im,r.x*z,r.y*z,r.w*z,r.h*z,-f.anchor.x*k,-f.anchor.y*k,r.w*k,r.h*k);g.restore();
}
function drawThornCast(g,x,y,scale,pose){
 paintThorn(g,custom.gender==='female'?'femaleCast':'maleCast',pose.elapsed,x,y,124*scale/.85,pose.dir);return true;
}
function validThornTarget(s){return druidLinkLiving(s.target)&&druidLinkMonsterLife(s.target)===s.life;}
function advanceThorns(dt){
 for(const plant of thornPlants){
  plant.age+=dt;plant.nextBurst-=dt*(1/rainFactor()-1);
  if(plant.age>=20-1e-8)continue;
  if(plant.age>=plant.nextBurst-1e-8){
   plant.nextBurst+=2;
   let closest=720;plant.target=null;
   for(const enemy of mobs){
    if(!druidLinkLiving(enemy))continue;
    const point=druidLinkTargetPoint(enemy),distance=Math.hypot(point.x-plant.x,point.y-(plant.y-65));
    if(distance<=closest){plant.target=enemy;closest=distance;}
   }
   if(plant.target){plant.life=druidLinkMonsterLife(plant.target);plant.remaining=3;plant.nextShot=plant.age;}
  }
  if(plant.remaining && plant.age>=plant.nextShot-1e-8){
   if(!validThornTarget(plant)){plant.remaining=0;continue;}
   plant.remaining--;plant.nextShot+=.12;plant.lastShot=plant.age;
   plant.dir=plant.target.x<plant.x?-1:1;
   const frame=thornArt.clips.plantFire.frames[3],anchor=frame.muzzleAnchor||frame.anchor,k=110/thornArt.clips.plantFire.referenceHeight;
   const x=plant.x+plant.dir*(anchor.x-frame.anchor.x)*k,y=plant.y+(anchor.y-frame.anchor.y)*k;
   thornShots.push({x,y,target:plant.target,life:plant.life,power:plant.power,angle:0,age:0,dir:plant.dir});
   thornFx.push({x,y,dir:plant.dir,clip:'muzzle',height:34,age:0});leafSound.play('gardenShot');
  }
 }
 for(let i=thornPlants.length-1;i>=0;i--)if(thornPlants[i].age>=20-1e-8)leaveDew(thornPlants.splice(i,1)[0]);
 for(let i=thornShots.length-1;i>=0;i--){
  const shot=thornShots[i];shot.age+=dt;
  if(!validThornTarget(shot)||shot.age>2){thornShots.splice(i,1);continue;}
  const point=druidLinkTargetPoint(shot.target),dx=point.x-shot.x,dy=point.y-shot.y;
  shot.angle=Math.atan2(dy,dx);
  if(Math.hypot(dx,dy)<=900*dt){
   damageMob(shot.target,'druidThorn',shot.dir,shot.power,0,false);
   thornFx.push({...point,clip:'impact',height:48,age:0});thornShots.splice(i,1);
  }else{shot.x+=Math.cos(shot.angle)*900*dt;shot.y+=Math.sin(shot.angle)*900*dt;}
 }
 for(let i=thornFx.length-1;i>=0;i--){const fx=thornFx[i];fx.age+=dt;if(fx.age>.4)thornFx.splice(i,1);}
}
function updateThorn(dt){
 thornContext();
 if(!started||!isDruid()||(!p.jobSkills?.druidThorn&&!p.jobSkills?.druidRafflesia)||p.hp<=0){clearThorns();return;}
 if(menuOpen||window.leafLoading||action?.cutin||!Number.isFinite(dt))return;
 for(let left=Math.min(dt,60);left>1e-8;left-=.025){const step=Math.min(left,.025);advanceThorns(step);advanceRafflesia(step);}
}
function drawThorn(){
 thornContext();drawRafflesia();
 for(const plant of thornPlants){
  const since=plant.age-plant.lastShot;
  const [clip,age]=plant.age<.8?['plantGrow',plant.age]:plant.age>=19.6?['plantFade',plant.age-19.6]:since<.5?['plantFire',since+.15]:['plantIdle',plant.age];
  paintThorn(ctx,clip,age,plant.x,plant.y,110,plant.dir);
 }
 for(const shot of thornShots)paintThorn(ctx,'thornFlight',shot.age,shot.x,shot.y,18,1,shot.angle);
 for(const fx of thornFx)paintThorn(ctx,fx.clip,fx.age,fx.x,fx.y,fx.height,fx.dir);
}

let raffFlower=null;
const raffPoison=new Map();
function startRafflesia(cast,rank){
 thornContext();
 const point=druidLinkPlacement(cast.dir,{verticalRange:200});
 if(raffFlower)leaveDew(raffFlower);
 raffFlower={...point,age:0,next:1.5,power:druidSummonPower()*druidPercent('druidRafflesia',rank)/100};
 Object.assign(cast,{duration:1.1,hit:true});
 leafSound.play('gardenSow');
}
function advanceRafflesia(dt){
 // Resolve an existing tick before a spray landing at the same instant.
 for(const [enemy,status] of raffPoison){
  if(!druidLinkLiving(enemy)||status.life!==druidLinkMonsterLife(enemy)){raffPoison.delete(enemy);continue;}
  status.left-=dt;status.tick-=dt;
  if(status.tick<=1e-8){
   damageMob(enemy,'rafflesiaPoison',status.dir,status.power*status.stacks*.2,0,false);
   status.tick+=.5;
  }
  if(status.left<=1e-8||!druidLinkLiving(enemy))raffPoison.delete(enemy);
 }
 const flower=raffFlower;if(!flower)return;
 flower.age+=dt;flower.next-=dt*(1/rainFactor()-1);
 if(flower.age>=flower.next-1e-8){
  flower.next+=1.5;leafSound.play('gardenShot');
  for(const enemy of mobs){
   if(!druidLinkLiving(enemy))continue;
   const point=druidLinkTargetPoint(enemy);
   if(Math.hypot(point.x-flower.x,point.y-flower.y+40)>215)continue;
   const dir=point.x<flower.x?-1:1;
   damageMob(enemy,'druidRafflesia',dir,flower.power,0,false);
   if(!druidLinkLiving(enemy))continue;
   const life=druidLinkMonsterLife(enemy),old=raffPoison.get(enemy);
   const status=old?.life===life?old:{life,stacks:0,tick:.5};
   Object.assign(status,{left:10,dir,power:flower.power,stacks:Math.min(5,status.stacks+1)});
   raffPoison.set(enemy,status);
  }
 }
 if(flower.age>=15-1e-8){leaveDew(flower);raffFlower=null;}
}
function drawRafflesia(){
 const f=raffFlower;
 if(f){
  const src='assets/druid/rafflesia.webp';
  if(!thornImages.has(src)){const im=new Image();im.src=src;thornImages.set(src,im);}
  const im=thornImages.get(src),phase=f.age%1.5;
  const frame=f.age<.2?0:f.age<.45?1:phase>1.35?4:phase>1.2?3:f.age>=1.5&&phase<.18?5:f.age>=1.5&&phase<.43?6:2;
  if(im.complete&&im.naturalWidth){ctx.save();if(growthRain>0){ctx.shadowColor="#bbff80";ctx.shadowBlur=4;}ctx.drawImage(im,frame%4*160,Math.floor(frame/4)*160,160,160,f.x-73,f.y-137,146,146);ctx.restore();}
  if(f.age>=1.5&&phase<.55){
   const t=phase/.55;ctx.save();ctx.globalAlpha=.75*(1-t);
   for(let i=0;i<48;i++){
    const a=i*2.39996,r=215*t*(.65+.35*(i%7)/6);
    ctx.fillStyle=i%4?'#c1de47':'#9666a5';
    ctx.fillRect(f.x+Math.cos(a)*r,f.y-40+Math.sin(a)*r,3+i%5,3+i%5);
   }
   ctx.restore();
  }
 }
 for(const [enemy,s] of raffPoison){
  const at=druidLinkTargetPoint(enemy);ctx.save();ctx.font='bold 14px sans-serif';ctx.textAlign='center';
  ctx.fillStyle='#301536';ctx.fillText('독 ×'+s.stacks,at.x+1,enemy.y-monsterHitHeight(enemy)-7);
  ctx.fillStyle='#c1ed64';ctx.fillText('독 ×'+s.stacks,at.x,enemy.y-monsterHitHeight(enemy)-8);ctx.restore();
 }
}
