'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const game=fs.existsSync(root+'/game.js')&&fs.readFileSync(root+'/game.js','utf8');
const xp=game&&vm.runInNewContext(game.match(/const jobLevelXp = (\[[^\]]+\])/)[1]);
const html=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
const files=Array.from(html.slice(html.indexOf('events/job-chapters.js')).matchAll(/events\/([\w-]+)\.js/g),m=>m[0]);
const scripts=files.concat('maps/roads30.js').map(name=>new vm.Script(fs.readFileSync(__dirname+'/dist/'+name,'utf8'),{filename:name}));
for(const job of ['warrior','mage','archer','fighter'])for(const branch of [0,1]){
 test('walking '+job+' Lv.10–30 · '+branch,{skip:!game},async()=>{
 const p={job,level:10,xp:0,hp:500,map:0,x:350,y:574,coins:0,potions:0,story:{chapter:1,status:'done',history:{'windhaven:24':{}}},rewards:{}};
 const captions=[];
 const bar=new Proxy({fillText(label){captions.push(label)},fillRect(...args){assert(args.every(Number.isFinite))}},
  {get:(target,key)=>target[key]??(()=>{})});
 const ui={},ctx=new Proxy({measureText:()=>({width:50}),createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
 let bosses=0,loot=0;
 const c={started:true,activeCharacterSlot:1,GROUND:574,ROUTES:{[job]:0},ROUTE_FIELDS:{[job]:[2]},performance,ctx,W:1280,cam:0,immune:0,
  xpToNextLevel:lv=>xp[lv-10],MAPS:[{room:true,job},{leonX:350},{goal:5,reward:370}],mobs:[],menuOpen:null,Story:{paused:false,ids:{ridge:1},control:id=>id,scatter(){loot++}},
  Windhaven:{canPrompt:()=>false,data:{springs:{}},springImage(){},foreground(){}},LeafSprings:{interact(){return false},draw(){}},
  $:id=>ui[id]??={dataset:{}},save(){},hud(){},msg(){},nearbyMentor:()=>job,p,leafSound:{play(){}},
  Image:class{naturalWidth=1448},spawn(x,y=574){return {x,y,alive:true,seed:1}},
  loadMap(i){c.mobs=[];p.map=i;p.x=220;c.LeafRoads.enter()},
  advanceJob(){},clearHeldInputs(){},addEventListener(){},JOBS:{warrior:{},mage:{},archer:{},fighter:{}},
  gainXP(x){p.xp+=x;while(p.xp>=xp[p.level-10])p.xp-=xp[p.level++-10]}
 };
 c.window=c;vm.createContext(c);for(const script of scripts)script.runInContext(c);
 class Node {
  children=[];setAttribute(){} focus(){} querySelector(){return new Node()}
  append(n){this.children.push(n)} replaceChildren(){this.children=[]}
  showModal(){this.open=true} close(){this.open=false}
 }
 const sheet=new Node();ui.world=new Node();
 c.document={body:new Node(),createElement:t=>t==='dialog'?sheet:new Node()};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/trial.js','utf8'),c);
 const f=c.LeafRoads;f.install();f.install();
 assert.equal(c.MAPS.length,115);assert.equal(Object.keys(c.Windhaven.data.springs).length,16);
 assert.equal(new Set(c.MAPS.slice(3).map(m=>m.storyId)).size,112);
 const dropSources=f.catalog();
 assert.equal(dropSources.length,80);
 assert.equal(dropSources.filter(row=>row.kind==='field').length,64);
 assert.equal(dropSources.filter(row=>row.kind==='boss').length,16);
 assert.ok(dropSources.every(row=>row.mapId&&row.mapName&&row.monsters.length&&row.monsters.every(m=>m.id&&m.name)));
 assert.equal(f.catalog(),dropSources);
 const areas=c.MAPS.slice(3),hunts=areas.filter(m=>m.journey.hunt);
 assert.equal(hunts.length,64);
 assert.equal(areas.filter(m=>m.journey.story).length,16);
 assert.equal(new Set(hunts.filter(m=>m.journey.key!=='ashgate').map(m=>m.journey.hunt.profile)).size,16);
 assert.deepEqual(hunts.filter(m=>m.journey.key==='ashgate').map(m=>m.journey.hunt.profile),
  ['11222211','12100121','00121100','00000000']);
 for(let offset=0;offset<112;offset+=7){
  const part=areas.slice(offset,offset+7),base=10+5*part[0].journey.part;
  const fields=part.filter(m=>m.journey.hunt);
  assert.equal(fields.length,4);
  assert.equal(part.filter(m=>m.journey.story).length,1);
  for(const [i,m] of fields.entries()){
   const hunt=m.journey.hunt;
   assert.equal(hunt.min,base+i);assert.equal(hunt.max,base+i+2);
   const levels=hunt.slots.map(s=>s.level).filter(Number.isFinite);
   const lo=levels.length?Math.min(...levels):hunt.min,hi=levels.length?Math.max(...levels):hunt.max;
   assert.equal(m.range,'Lv.'+lo+(lo===hi?'':'~'+hi));
   for(const slot of m.journey.hunt.slots)assert(slot.y===574||m.platforms.some(b=>b.y===slot.y&&b.x+52<=slot.x&&slot.x+52<=b.x+b.w));
  }
 }
 for(const hz of [30,60,120]){
  let y=574,vy=-650;
  while(vy<0){vy+=1550/hz;y+=vy/hz}
  const height=574-y;
  for(const map of areas){
   const reached=new Set();
   for(let pass=0;pass<=map.platforms.length;pass++)for(const b of map.platforms){
    if(574-b.y<height||[...reached].some(a=>{
     const gap=Math.max(0,b.x-a.x-a.w,a.x-b.x-b.w);
     let t=0,vy=-650,y=a.y;
     while(vy<0||y<b.y){vy+=1550/hz;y+=vy/hz;t+=1/hz}
     return a.y-b.y<height&&gap+20<260*t;
    }))reached.add(b);
   }
   assert.equal(reached.size,map.platforms.length,map.name);
   for(const b of map.platforms){
    assert(b.x>0&&b.x+b.w<map.width);
;
   }
  }
 }
 const map=()=>c.MAPS[p.map];
 const {journey,nativeXP}=require('./second-sim.cjs');
 const warrior=job==='warrior',start=warrior?'caldeonAcademy':'landing_'+job;
 Object.assign(c,{maxHP:()=>500,maxMP:()=>200,cameraForPlayer:()=>0,StoryEvents:{play:async()=>'complete'},SproutPortal:{height:120,draw(){}}});
 c.Story.here=()=>false;c.Story.npcName=()=>{};
 p.story.journal={windhaven:{arrivedJob:job},harvest:{i:warrior?22:0}};
 p.level=warrior?25:10;
 p.map=c.Story.ids[start]=c.MAPS.push({storyId:start,width:1700})-1;
 nativeXP(c);
 const {kills,walk}=await journey(c,branch,{train:true,survey:!!branch,
  start(q){
   p.story.place=q.map;const saved=p.map;p.map=0;f.restore();assert.equal(p.map,saved);
   f.mini(ctx,x=>x,y=>y);
   f.board();f.sign();map().leafField.draw(ctx,0,1280,1);
   if(map().journey.story){assert.equal(q.kind,'inspect');f.tick(.5);assert(!c.mobs.some(m=>m.alive))}
   const h=map().journey.hunt;
   if(h&&q.kind==='kill')assert(h.min<=q.level&&q.level<=h.max,q.id);
  },
  hit(m,n,q){
   if(m.roadBoss){
    bosses++;captions.length=0;f.bossBar(bar);assert(captions.includes('100%'));assert(captions.includes('1단계'));
    assert(!f.strike(m,1.7));f.sign();p.y=440;
    if(branch)m.hp=m.maxHP/2;
    assert(!f.strike(m,1));p.y=574;f.tick(.016);
    if(branch){f.bossBar(bar);assert(captions.includes('50%'));assert(captions.includes('2단계'))}
   }else assert.equal(m.monsterId,map().journey.hunt.slots[m.lane].monsterId);
   if(!n)map().leafField.slime(ctx,m,1);
   m.alive=false;m.death=0;f.killed(m);
  },
  victory(){
   if(map().journey.i===6){
    captions.length=0;f.bossBar(bar);assert(captions.some(v=>v.includes('토벌 완료')));
    f.tick(2.1);captions.length=0;f.bossBar(bar);assert.equal(captions.length,0);
   }
  }
 });
 assert.equal(p.level,30);assert.equal(p.map,f.resumeTown());assert.equal(map().journey.part,3);
 assert.equal(bosses,warrior?1:4);assert.equal(loot,kills);
 const prior=JSON.stringify(p.story.journal.pilgrimage);
 const records=()=>Object.values(p.story.monsterBook.entries).reduce((n,r)=>n+r.kills,0),count=records();
 for(const key of [...c.LeafJobChapters.paths[job]].reverse()){
  if(map().storyId!==key)walk(key);
  assert(map().spring);const locations=Object.keys(c['Leaf'+key[0].toUpperCase()+key.slice(1)].plan().places).slice(2);
  for(const to of locations){
   walk(to);if(!map().journey.hunt)continue;
   const capacity=map().journey.hunt.slots.length;
   assert(capacity>=16&&capacity<=25,to);
   for(let i=0;i<=capacity;i++)f.tick(.2);
   assert.equal(c.mobs.length,capacity,to);
   const m=c.mobs[0];m.alive=false;m.death=0;const old=loot;f.killed(m);f.killed(m);
   assert.equal(loot,old+1);
   for(let i=0;i<24;i++)f.tick(.25);
   assert.equal(c.mobs.length,capacity,to);
  }
  walk(key);
 }
 assert.equal(records(),count+4*bosses);
 assert.equal(JSON.stringify(p.story.journal.pilgrimage),prior);
 });
}
