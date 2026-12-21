'use strict';
// Keep the existing StoryCrystal entry points and the achievement/save key.
const StoryCrystal=(()=>{
 const specs={
  slam:{name:'앞발 내려찍기',warn:1.2,width:270,height:78,active:.22,rest:1.7},
  vine:{name:'가시덩굴',warn:1.5,width:150,height:164,active:.35,rest:1.8},
  burst:{name:'암흑잎 폭쇄',warn:2.4,width:490,height:310,active:.32,rest:2.6}
 };
 function warn(m,a,kind){
  const spec=specs[kind],dir=p.x<m.x?-1:1;
  const x=kind==='slam'?m.x+dir*spec.width/2:p.x;
  Object.assign(a,{phase:'warn',kind,dir,x,origin:m.x,hit:false,duration:spec.warn,left:spec.warn,
    lo:Math.max(0,x-spec.width/2),hi:Math.min(WORLD,x+spec.width/2)});
 }
 function tick(m,dt){
  if(!m.alive||m.hp<=0)return false;
  const a=m.crystal??={phase:'rest',left:1.4,next:'slam',used:false};
  if(!a.used&&m.hp<=m.maxHP*.25){
   a.used=true;warn(m,a,'burst');return false;
  }
  if(a.phase==='rest'){
   if((a.left-=dt)<=0){
    const kind=a.next==='slam'&&Math.abs(p.x-m.x)<=270?'slam':'vine';
    a.next=kind==='vine'?'slam':'vine';warn(m,a,kind);
   }
   return false;
  }
  // No patrol or knockback drift between showing the zone and resolving it.
  m.x=a.origin;m.knock=0;m.facing=a.dir;
  const s=specs[a.kind];
  a.left-=dt;
  if(a.phase==='warn'){
   if(a.left>0)return false;
   a.phase='strike';a.left=s.active;
   if(m.mossback&&window.AscentSound)window.AscentSound.play(m,a.kind==='burst'?4:a.kind==='vine'?3:0);
   else leafSound.play(a.kind==='vine'?'adventurerRockHit':'worldTreeRootSlam');
  }
  const inside=p.x>=a.lo&&p.x<=a.hi&&p.y>=GROUND-s.height&&p.y<=GROUND+12;
  const hit=inside&&!a.hit&&immune<=0&&!Story.god;
  if(hit)a.hit=true;
  if(a.left<=0){a.phase='rest';a.recovery=s.rest;a.left=s.rest}
  return hit;
 }
 function damage(m){return m.touch*(m.crystal?.kind==='burst'?3:1)}
 function draw(){
  for(const m of mobs)if(m.alive&&m.storyBoss&&m.crystal)
   CrystalHeart.zone(ctx,m.crystal,specs[m.crystal.kind],GROUND,cam,W);
 }
 // Boss drops are credited through the same Z pickup queue as other story fields.
 function finish(m){
  if(!m.storyBoss||m.alive||m.paid||!mobs.includes(m)||m.source!=='story'||!p.story||p.job)return;
  m.paid=true;window.LeafPerfect?.finish(m);
  const first=!p.story.mossbackCleared||!p.gear?.collection?.includes(window.LeafEquipment.huntIds[0]);
  p.story.mossbackCleared=true;
  const item=first?StoryLedger.groundGear(p,activeCharacterSlot,window.LeafEquipment.huntIds[0]):null;
  Story.scatter(m,{coins:15+Math.floor(Math.random()*11),item,extra:StoryLedger.fieldGear(p,activeCharacterSlot,'darkSanctum')});
  // Validate encounter membership before removing the defeated guardian.
  window.LeafChapter?.record('kill',m.monsterId,{mob:m});
  mobs=mobs.filter(v=>v!==m);
  save();hud();
 }
 return Object.freeze({tick,damage,draw,finish});
})();
