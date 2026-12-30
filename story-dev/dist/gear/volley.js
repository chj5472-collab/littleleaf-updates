'use strict';
window.LeafVolley=(()=>{
 const chain='lightningChain',fan='fanShot',pct=r=>150+40*r;
 for(const [job,id,name,icon,description] of [
  ['mage',chain,'라이트닝 체인','chain','전방의 적을 감전시키고 주변으로 번개가 이어진다. 최대 6마리, 각 1회'],
  ['archer',fan,'부채살 사격','fan','화살 5발을 부채꼴로 쏘아 관통한다. 최대 5마리, 각 1회']
 ]){
  if(!JOBS[job].skills.includes(id))JOBS[job].skills.push(id);
  JOB_SKILLS[id]={name,icon:'story/'+icon,min:22,max:5,mp:18,cd:5,type:'active',
   desc:r=>description+' · 공격력 '+pct(r)+'%'};
 }
 const slopes=[0,-.28,.28,-.56,.56],travel=.58,reach=680,interval=.085;
 let live=null;
 function pose(a){
  if(a.kind===chain)return {...a,kind:'magicBolt'};
  if(a.kind!==fan)return a;
  const weapon=p.equipment?.weapon;
  return {...a,kind:'piercingShot',fanCharge:true,shortbow:weapon==='shortbow',longbow:weapon==='longbow',crossbow:weapon==='crossbow'};
 }
 function origin(a,casting=false){
  const w=p.equipment?.weapon;
  if(a.kind===chain){
   if(!casting)return boltCastOrigin(a.dir);
   return boltCastOrigin(a.dir,w==='orb'?orbCastFrame(a):Math.min(1,Math.floor(4*a.elapsed/a.duration)));
  }
  if(w==='crossbow'){
   const f=custom.gender==='female',unit=124*fieldArtScale.player/crossbowHeights.piercingShot[f?0:1];
   return {x:p.x+a.dir*(f?129:124)*unit,y:p.y-(f?183:187)*unit};
  }
  return {x:p.x+a.dir*40,y:p.y-(w==='longbow'?67:51)};
 }
 const valid=v=>v&&v===live&&v.owner===p&&v.map===p.map&&p.hp>0&&p.job===(v.mage?'mage':'archer');
 function strike(v,m,start,at,from){
  v.seen.add(m);
  v.contacts.push({from,at,start});
  if(v.seen.size===1)leafSound.play(v.mage?'lightningShock':'arrowImpact');
  damageMob(m,v.id,v.dir,v.amount,0,false);
  if(v.mage&&m.alive&&typeof applyElementalStatus==='function')applyElementalStatus(m,'volt');
  if(v.bombPower&&valid(v))burstHeavyBomb(v,m);
 }
 function jump(v){
  while(!v.stop&&v.seen.size<6&&v.age+1e-7>=v.seen.size*interval){
   const first=!v.seen.size,ref=first?v.body:v.last;
   let best=null,at,dist=first?620:285;
   for(const m of mobs){
    if(!m.alive||v.seen.has(m)||m.dust||first&&(m.x-v.body.x)*v.dir<0)continue;
    const y=m.y-monsterHitHeight(m)*.5;
    const d=Math.hypot(m.x-ref.x,y-ref.y);
    if(d>dist)continue;
    best=m;at={x:m.x,y};dist=d;
   }
   if(!best){
    if(first)v.miss={x:v.x+v.dir*155,y:v.y-9};
    v.stop=true;break;
   }
   const from=v.last;v.last=at;
   strike(v,best,v.seen.size*interval,at,from);
   if(!valid(v))return;
  }
 }
 function fly(v,old){
  if(v.seen.size===5||old>=travel)return;
  const a=old*reach/travel,b=Math.min(reach,v.age*reach/travel);
  const hits=[];
  for(const m of mobs){
   if(!m.alive||m.dust||v.seen.has(m)||(m.x-v.body.x)*v.dir<0)continue;
   const h=monsterHitHeight(m),w=monsterHitHalfWidth(m,h),dx=(m.x-v.x)*v.dir;
   if(dx-w-8>b||dx+w+8<(old?a:-Math.abs(v.x-v.body.x)))continue;
   for(const slope of slopes){
    // Sweep the tip between frames, including the short shaft at the bow.
    const x0=old?v.x+v.dir*a:v.body.x,y0=v.y+slope*a;
    if(!segmentCrossesMonster(m,x0,y0,v.x+v.dir*b,v.y+slope*b,8,9))continue;
    const d=Math.max(a,Math.min(b,dx));
    hits.push({m,dist:dx-w,at:{x:v.x+d*v.dir,y:v.y+d*slope}});break;
   }
  }
  hits.sort((a,b)=>a.dist-b.dist);
  for(const hit of hits){
   if(!hit.m.alive)continue;
   strike(v,hit.m,v.age,hit.at);
   if(!valid(v)||v.seen.size===5)break;
  }
 }
 function tick(dt){
  const v=live;
  if(!valid(v)){live=null;return}
  const old=v.age;v.age+=dt;
  if(v.mage)jump(v);else fly(v,old);
  if(live===v&&v.age>=(v.mage?.84:.96))live=null;
 }
 function step(a){
  if(a.firedVolley)return;
  const mage=a.kind===chain,w=p.equipment?.weapon;
  a.hit=true;
  if(!a.volleyReady){
   a.volleyReady=true;
   a.duration=mage?.48:w==='shortbow'?.48:.58;
   a.impactAt=a.duration*(mage?(w==='orb'?4/6:.5):w==='shortbow'?.78:w==='longbow'?5/8:.5);
   leafSound.play(mage?'staffBoltCharge':'pierceDraw');
  }
  if(a.elapsed+1e-7<a.impactAt)return;
  a.firedVolley=true;
  if(p.hp<=0||p.level<22||!p.jobSkills[a.kind]||!w||p.job!==(mage?'mage':'archer'))return;
  const start=origin(a);
  live={...start,owner:p,map:p.map,id:a.kind,mage,dir:a.dir,age:0,seen:new Set(),contacts:[],
   amount:(a.soulPower??basicPower())*pct((window.firstPower?.(a.kind)??p.jobSkills[a.kind]))/100,last:start,body:{x:p.x,y:p.y-52}};
  // The five arrows share a single charge. Match a normal arrow on a miss.
  if(!mage&&p.secondJob==='heavyArcher'&&p.jobSkills.bombArrow&&bombReady){
   bombReady=false;bombChargeTime=0;
   live.bombPower=basicPower()*heavyPercent('bombArrow')/100;
  }
  leafSound.play(mage?'magicBoltRelease':'heavyArrow');
  tick(Math.max(0,a.elapsed-a.impactAt));
 }
 function draw(g){
  const art=window.LeafVolleyArt,v=live;
  const charging=action&&!action.firedVolley&&action.volleyReady;
  if(!art||!charging&&!valid(v))return;
  const visible=(x,r)=>typeof cam!=='number'||typeof W!=='number'||(x+r>=cam&&x-r<=cam+W);
  g.save();
  try{
   g.imageSmoothingEnabled=false;
   if(charging&&(action.kind===chain||p.secondJob==='heavyArcher')){
    const q=origin(action,true);
    art.charge(g,q.x,q.y,action.elapsed/action.impactAt,action.kind===chain,3);
   }
   if(!valid(v))return;
   if(v.miss&&v.age<.17)art.arc(g,v.x,v.y,v.miss.x,v.miss.y,v.age/.17,11);
   if(!v.mage&&v.age<travel){
    const t=v.age/travel,d=reach*t,x=v.x+v.dir*d;
    if(visible(x,128))for(let i=0;i<5;i++)art.arrow(g,x,v.y+slopes[i]*d,Math.atan2(slopes[i],v.dir),t,i);
   }
   for(let i=0;i<v.contacts.length;i++){
    const {at,from,start}=v.contacts[i],age=v.age-start;
    if(age<0||age>=.32)continue;
    if(from&&age<.26&&visible((at.x+from.x)/2,Math.abs(at.x-from.x)/2+80))art.arc(g,from.x,from.y,at.x,at.y,age/.26,12+i);
    if(visible(at.x,90))art.impact(g,at.x,at.y,age/.32,v.mage,i+1);
   }
  }finally{g.restore()}
 }
 // Reuse each bow frame's actual hand anchor. Ordinary Piercing Shot
 // continues to draw its native charge on every class.
 function bowCharge(original){
  return function(g,a,unit,color,x,y){
   if(!a?.fanCharge)return original.apply(this,arguments);
   const art=window.LeafVolleyArt;
   if(art&&a.impactAt>0)art.charge(g,x*unit,y*unit,a.elapsed/a.impactAt,false,3);
  };
 }
 return Object.freeze({pose,step,tick,draw,bowCharge,reset(){live=null}});
})();
