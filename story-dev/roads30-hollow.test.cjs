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
 vm.runInContext('HighlandRoutes.widenLegacy(MAPS,3500);Story.register(MAPS);Story.installPaths(MAPS);LeafRoads.install();Object.assign(window,{story:Story,data:WindhavenData,camera:StoryCamera,atlas:LeafAtlasData})',c);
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
 assert.equal(maps.filter(m=>m.journey?.secret||m.journey?.hollow).length,0);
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
test('all 16 removed side areas restore to a valid town without losing normal progress',()=>{
 const c=world(),{p,MAPS,LeafRoads:f}=c;
 const towns=MAPS.filter(m=>m.journey?.i===0);
 assert.equal(towns.length,16);
 for(const town of towns){
  const {key,job}=town.journey,id=key+'_hollow';
  assert(!MAPS.some(m=>m.storyId===id));
  c.ROUTE_FIELDS[job]=[42];
  Object.assign(p,{map:MAPS.length+1,job,level:30,coins:123,rewards:{42:true},story:{
   chapter:1,status:'done',history:{'windhaven:24':true},place:id,[key]:{index:1,count:3},
   roadRespawns:{[id]:5000,boss:6000},monsterBook:{entries:{[key+'/'+id+'_rare']:{kills:1},normal:{kills:4}}},
   gathering:{cooldowns:{[id+':g0']:1234,other:5678}}
  }});
  f.restore();f.restore();
  assert.equal(MAPS[p.map],town);assert.equal(p.story.place,town.storyId);
  assert.equal(p.coins,123);assert.equal(p.story[key].count,3);
  assert.deepEqual(p.story.roadRespawns,{boss:6000});
  assert.deepEqual(p.story.monsterBook.entries,{normal:{kills:4}});
  assert.deepEqual(p.story.gathering.cooldowns,{other:5678});
 }
});
test('64 ordinary fields still allow round trips and exactly one payout per kill',()=>{
 const c=world(),{p,MAPS,LeafRoads:f}=c;
 let coins=0,xp=0,fields=0;
 c.story.scatter=(m,d)=>{coins+=d.coins};
 c.gainXP=n=>{assert(n>0);xp+=n};
 for(const [home,town] of MAPS.entries()){
  if(town.journey?.i!==0)continue;
  const {job,key}=town.journey;
  c.ROUTE_FIELDS[job]=[42];
  Object.assign(p,{job,level:30,rewards:{42:true},story:{chapter:1,history:{'windhaven:24':true},[key]:{index:1,count:0}}});
  c.loadMap(home);
  const doors=f.gates().filter(d=>MAPS[d.to].journey?.hunt);
  assert.equal(doors.length,4);
  for(const d of doors){
   p.x=d.x;assert(f.portal());assert.equal(p.map,d.to);
   for(let n=0;n<10;n++)f.tick(.15);
   const m=c.mobs[0];assert(m?.alive);m.alive=false;
   const before=xp,previous=coins;f.killed(m);f.killed(m);
   fields++;assert.equal(coins-previous,[3,4,5,6][town.journey.part]);assert.equal(xp,before+m.xp);
   assert.equal(p.story[key].count,0);
   p.x=126;assert(f.portal());assert.equal(p.map,home);
  }
 }
 assert.equal(fields,64);
});
test('shifted map numbers use the saved region and keep player position',()=>{
 const c=world(),{p,MAPS,LeafRoads:f}=c;
 const id='caldeonCity',i=MAPS.push({storyId:id})-1;
 c.story.ids[id]=i;
 Object.assign(p,{map:i+16,job:'warrior',x:4100,story:{place:id,chapter:1}});
 f.restore();assert.equal(p.map,i);assert.equal(p.x,4100);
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
