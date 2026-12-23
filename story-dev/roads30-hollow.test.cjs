'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const rules=require('./rules.json'),tag=rules.find(r=>r[2].includes('events/job-chapters.js'))[2];
const events=Array.from(tag.slice(tag.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g),m=>m[0]);
const jobs=['warrior','mage','archer','fighter'];
function world(){
 const c={Date,xpToNextLevel:level=>{assert.equal(level,10);return 750},started:true,p:{map:0,x:288,y:574,hp:10},W:1280,GROUND:574,cam:0,JOB_GATE:0,
  MAPS:[{},...jobs.map(job=>({job,room:true,platforms:[]}))],mobs:[],Image:class{},performance,
  matchMedia:()=>({matches:false}),activeCharacterSlot:0,menuOpen:false,ROUTE_FIELDS:{},ROUTES:{},
  save(){},hud(){},msg(){},gainXP(){},spawn(x,y){return {x,y,home:x,base:y,alive:true,seed:0}},
  loadMap(i){c.p.map=i;c.mobs=[];c.p.x=288;c.LeafRoads.enter()}};
 c.window=c;vm.createContext(c);
 function run(path){vm.runInContext(fs.readFileSync(__dirname+'/'+path,'utf8'),c,{filename:path})}
 const maps='story-motion-art story-field elina-yard sunleaf burning-sunleaf ruined-sunleaf veron-farm little-hill highland-routes starflower-grove wind-forest leon-training sun-mushroom campfire sky-trial windhaven-data windhaven-art windhaven star-crystal crystal-heart highlands terrain-traversal elina-home';
 for(const f of maps.split(' '))run('dist/maps/'+f+'.js');
 run('story.js');
 for(const f of events)run('dist/'+f);
 run('dist/maps/roads30.js');run('dist/gear/world-data.js');
 vm.runInContext('HighlandRoutes.widenLegacy(MAPS,3500);Story.register(MAPS);Story.installPaths(MAPS);LeafRoads.install();LeafRoads.installSecrets();LeafRoads.installSecrets();Object.assign(window,{story:Story,data:WindhavenData,camera:StoryCamera,atlas:LeafAtlasData})',c);
 return c;
}
test('legacy links, NPCs, ledges and world camera across story maps',()=>{
 const c=world(),maps=c.MAPS;
 const lookup=id=>id==='hall'?maps[0]:maps.find(m=>m.storyId===id)||maps[c.story.ids[id]];
 for(const edge of c.data.links){
  assert(lookup(edge.from)?.width>=edge.x&&edge.x>=0,edge.from);
  assert(lookup(edge.to)?.width>=edge.arrival.x&&edge.arrival.x>=0,edge.to);
 }
 for(const n of [...c.data.leonPlaces,...c.data.windhaven.npcs])assert(n.x>=0&&n.x<=lookup(n.mapId||'windhaven').width,n.name);
 assert.equal(maps.filter(m=>m.journey?.secret).length,16);
 for(const m of maps){
  if(m.retiredFirstJob){assert(!m.room&&!m.storyId);continue;}
  assert(m.width>=1280,m.name);
  for(const b of m.platforms){
   assert(b.x>=0&&b.w>0&&b.x+b.w<=m.width&&b.y<=574,m.name+JSON.stringify(b));
  }
  c.camera.enter(m);
  for(const x of [0,m.width-1280]){
   c.cam=x;const point=c.camera.screen(x+140,574);
   const back=c.camera.world(point.x,point.y);assert.equal(back.x,x+140);assert.equal(back.y,574);
  }
  if(m.journey){
   const top=Math.min(574,...m.platforms.map(b=>b.y));
   c.p.y=top-323;c.camera.tick(m,1);assert(c.p.y+c.camera.lift()>90,m.name);
  }
 }
});
test('16 hidden routes, per-character discovery, rare drops, return portals and cache reuse',()=>{
 const c=world();c.Date={now:()=>100000};const {p,MAPS,LeafRoads:f}=c;
 Object.assign(c,{bindings:{},keyName:()=>'',characterCreated:true,StoryTrial:{active:()=>false},secondJobTestVisit:false,JOB_GATE:0});
 c.story.current=()=>null;
 let loot=0,ordinary=0,xp=0;
 c.gainXP=value=>{assert(value>0);xp+=value};
 c.story.scatter=(m,d)=>{if(m.rare){assert.equal(d.coins,5);loot++}else{assert.equal(d.coins,1);ordinary++}};
 const rares=new Set();
 for(const [i,m] of MAPS.entries()){
  const j=m.journey;if(!j?.secret)continue;
  const parent=MAPS.findIndex(a=>a.storyId===j.parent),src=MAPS[parent],entry=src.journey.hollow.x;
  Object.assign(p,{job:j.job,level:m.min,rewards:{42:true},story:{chapter:1,status:'done',history:{'windhaven:24':true},[j.key]:{index:1,count:0}}});
  c.ROUTE_FIELDS[p.job]=[42];c.loadMap(parent);
  assert(!f.gates().some(d=>d.hidden));
  p.x=entry;p.level--;assert(!f.portal());p.level++;
  assert(!c.atlas.pages().some(page=>page.nodes.some(n=>n.id===m.storyId)));
  const normal=src.leafField.images();
  assert(f.portal());assert.equal(p.map,i);
  const art=m.leafField.images();assert.equal(normal[0],art[0]);assert.equal(normal[1],art[1]);
  const page=c.atlas.pages().find(page=>page.nodes.some(n=>n.id===m.storyId));
  assert(page.road.some(([a,b])=>a===j.parent&&b===m.storyId));
  p.story.place=m.storyId;p.map=parent;f.restore();assert.equal(p.map,i);
  for(let k=0;k<10;k++)f.tick(.15);
  assert.equal(c.mobs.length,7);
  const rare=c.mobs.find(v=>v.rare);assert(rare&&rare.species>=0&&rare.species<6);
  rares.add(rare.monsterId);assert(f.info(m).monster.includes(rare.name));
  const kills=p.kills||0,before=xp,normalMob=c.mobs.find(v=>!v.rare);
  normalMob.alive=false;normalMob.death=0;rare.alive=false;rare.death=0;
  c.activeCharacterSlot=1;f.killed(rare);c.activeCharacterSlot=0;
  assert(!rare.paid);assert.equal(xp,before);
  for(const mob of [normalMob,rare]){f.killed(mob);f.killed(mob)}
  assert.equal(xp,before+normalMob.xp+rare.xp);
  assert.equal(p.kills,kills+2);assert.equal(p.story[j.key].count,0);
  p.x=126;assert(f.portal());assert.equal(p.map,parent);
  p.story=JSON.parse(JSON.stringify(p.story));
  p.x=entry;assert(f.portal());for(let k=0;k<10;k++)f.tick(.15);
  assert(!c.mobs.some(v=>v.rare));
  const deadline=p.story.roadRespawns[m.storyId];assert.equal(deadline,c.Date.now()+80000);
  c.Date={now:()=>deadline-1};f.tick(81);assert(!c.mobs.some(v=>v.rare));
  c.Date={now:()=>deadline+1};f.tick(41);assert(c.mobs.some(v=>v.rare));
  p.x=m.width-154;assert(f.portal());assert.equal(MAPS[p.map].storyId,j.key);
 }
 assert.equal(rares.size,16);assert.equal(loot,16);assert.equal(ordinary,16);
});
test('soundscape buffers are shared, old loops stop on transfer and mute',()=>{
 const c=world();let created=0,playing=0;
 const param={setTargetAtTime(){},setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}};
 const node=()=>({connect(){},frequency:param,Q:{},gain:param,start(){},stop(){}});
 const ac={currentTime:0,createBuffer(){created++;return {getChannelData:()=>new Float32Array(48000)}},
  createGain:node,createBiquadFilter:node,createOscillator:node,createBufferSource(){return {...node(),start(){playing++},stop(){playing--}}}};
 const bus={};
 for(const [i,m] of c.MAPS.entries())if(m.journey){
  c.p.map=i;
  for(let t=0;t<3;t++){ac.currentTime+=3;c.LeafRoads.ambience(ac,bus,m.music,true);assert.equal(playing,1)}
 }
 c.LeafRoads.ambience(ac,bus,'title',true);assert.equal(playing,0);
 c.LeafRoads.ambience(ac,bus,'road_test',true);c.LeafRoads.ambience(ac,bus,'road_test',false);assert.equal(playing,0);
 assert.equal(created,1);
});
test('impact clocks, repeated hits, skill stun preservation and offscreen culling',()=>{
 const c=world(),f=c.LeafRoads;
 let draws=0,saves=0;
 const g={save(){saves++},restore(){saves--},translate(){},scale(){},rotate(){},beginPath(){},arc(){},stroke(){},fillRect(){draws++}};
 for(let n=0;n<96;n++){
  const m={road:true,alive:true,hp:55,x:760,y:574,stun:.7,hurt:.32,knock:200};
  f.react(m,1,true,false);assert(m.knock>200);assert.equal(m.stun,.7);
  f.react(m,-1,false,true);assert(m.knock<0);assert.equal(m.hitColor,'#ffbe4a');
  const old=draws;f.impact(g,m);assert(draws>old);
  m.hurt=.1;const now=draws;f.impact(g,m);assert.equal(draws,now);
  m.alive=false;m.hurt=.32;m.death=.15;f.impact(g,m);assert.equal(draws,now);
  const after=draws;m.death=0;f.impact(g,m);m.death=.32;m.x=2500;f.impact(g,m);assert.equal(draws,after);
 }
 assert.equal(saves,0);
});
