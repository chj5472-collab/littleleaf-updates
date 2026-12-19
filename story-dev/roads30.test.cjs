'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const game=fs.existsSync(root+'/game.js')&&fs.readFileSync(root+'/game.js','utf8');
const xp=game&&vm.runInNewContext(game.match(/const jobLevelXp = (\[[^\]]+\])/)[1]);
const html=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
const files=Array.from(html.slice(html.indexOf('events/job-chapters.js')).matchAll(/events\/([\w-]+)\.js/g),m=>m[0]);
const scripts=files.concat('maps/roads30.js').map(name=>new vm.Script(fs.readFileSync(__dirname+'/dist/'+name,'utf8'),{filename:name}));
for(const job of ['warrior','mage','archer','fighter'])for(const branch of [0,1]){
 test('walking '+job+' Lv.10–30 · '+branch,{skip:!game},()=>{
 const p={job,level:10,xp:0,hp:500,map:0,x:350,y:574,coins:0,potions:0,story:{chapter:1,status:'done',history:{'windhaven:24':{}}},rewards:{}};
 const captions=[];
 const bar=new Proxy({fillText(label){captions.push(label)},fillRect(...args){assert(args.every(Number.isFinite))}},
  {get:(target,key)=>target[key]??(()=>{})});
 const visited=new Set(),ui={},ctx=new Proxy({measureText:()=>({width:50}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
 let reports=0,bosses=0,loot=0;
 const c={started:true,activeCharacterSlot:1,GROUND:574,ROUTES:{[job]:0},ROUTE_FIELDS:{[job]:[2]},performance,ctx,W:1280,cam:0,immune:0,
  xpToNextLevel:lv=>xp[lv-10],MAPS:[{room:true,job},{leonX:350},{goal:5,reward:370}],mobs:[],menuOpen:null,Story:{paused:false,ids:{ridge:1},control:id=>id,scatter(){loot++}},
  Windhaven:{data:{springs:{}},springImage(){},foreground(){}},LeafSprings:{interact(){return false},draw(){}},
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
 assert.equal(new Set(hunts.map(m=>m.journey.hunt.profile)).size,16);
 for(let offset=0;offset<112;offset+=7){
  const part=areas.slice(offset,offset+7),base=10+5*part[0].journey.part;
  const fields=part.filter(m=>m.journey.hunt);
  assert.equal(fields.length,4);
  assert.equal(part.filter(m=>m.journey.story).length,1);
  for(const [i,m] of fields.entries()){
   assert.equal(m.range,'Lv.'+(base+i)+'~'+(base+i+2));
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
 let fields=0,extra=0,extraXP=0;
 for(let step=0;step<104;step++){
  const api=c.LeafJobChapters.active(),q=api.current();assert(q,'missing '+step);
  if(step===1)assert.equal(p.map,f.firstTown());
  if(q.map!==map().storyId&&!(q.map==='ridge'&&p.map===1)&&!(q.map.startsWith('mentor_')&&p.map===0)){
   const door=f.gates().at(-1);assert(door,q.id);
   p.x=door.x;f.sign();assert(f.portal(),q.id);
  }
  if(map().journey){
   if(map().journey.story){assert.notEqual(q.kind,'kill');f.tick(.5);assert(!c.mobs.some(m=>m.alive))}
   if(q.kind==='kill'&&q.total>1){
    const h=map().journey.hunt;
    assert(h&&h.min<=q.level&&q.level<=h.max,q.id);
    assert(h.slots.some(s=>s.monsterId===q.target),q.id);
    for(let i=0;i<24;i++)f.tick(.2);
    const lanes=c.mobs.filter(m=>m.alive);
    assert.equal(lanes.length,8);
    for(const m of lanes)assert.equal(m.monsterId,h.slots[m.lane].monsterId);
    const other=lanes.find(m=>m.monsterId!==q.target);
    if(other&&branch){
     const before=p.story[api.key].count,old=loot;
     other.alive=false;other.death=0;f.killed(other);f.killed(other);
     assert.equal(p.story[api.key].count,before);
     assert.equal(loot,old+1);extra++;extraXP+=other.xp;
    }
   }
   assert.equal(map().storyId,q.map,q.id);visited.add(q.map);fields++;
   p.story.place=q.map;const saved=p.map;p.map=0;f.restore();assert.equal(p.map,saved,[q.id,p.level,c.MAPS[saved].min].join(' '));
   f.mini(ctx,x=>x,y=>y);
   f.board();f.sign();map().leafField.draw(ctx,0,1280,1);
   if(q.kind==='talk'){p.x=map().width/2;f.talk()}
   if(q.kind==='inspect'){
    for(let i=0;i<q.total;i++){
     const n=q.order?Number(q.order[i].split('_').pop()):i+1;
     p.x=520+(map().width-1040)*n/(q.total+1);f.talk();
     assert.equal(p.story[api.key].count,i+1,q.id);
    }
   }
   if(q.kind==='kill'){
    for(let i=0;i<q.total;i++){
     let m;
     for(let wait=0;wait<20&&!m;wait++){f.tick(.25);m=c.mobs.find(m=>m.alive&&m.monsterId===q.target)}
     assert(m,q.id);
     if(m.roadBoss){
      bosses++;captions.length=0;f.bossBar(bar);assert(captions.includes('100%'));assert(captions.includes('1단계'));
      assert(!f.strike(m,1.7));f.sign();p.y=440;
      if(branch)m.hp=m.maxHP/2;
      assert(!f.strike(m,1));p.y=574;f.tick(.016);
      if(branch){f.bossBar(bar);assert(captions.includes('50%'));assert(captions.includes('2단계'))}
     }
     if(!i)map().leafField.slime(ctx,m,1);
     m.alive=false;m.death=0;f.killed(m);const before=loot;f.killed(m);assert.equal(loot,before);
     assert.equal(p.story[api.key].count,i+1,q.id);
     if(i===0){
      p.story.place=map().storyId;
      const restored=JSON.parse(JSON.stringify(p));
      const prior=p.map;
      Object.assign(p,restored,{map:1});f.restore();
      assert.equal(p.map,prior);assert.equal(api.current().id,q.id);
      assert.equal(p.story[api.key].count,1);
     }
    }
    f.tick(.1);assert(!c.mobs.some(m=>m.alive));
    if(map().journey.i===6){
     captions.length=0;f.bossBar(bar);assert(captions.some(v=>v.includes('토벌 완료')));
     f.tick(2.1);captions.length=0;f.bossBar(bar);assert.equal(captions.length,0);
    }
    f.talk();
   }
   assert(sheet.open,q.id);
   if(step===1){
    sheet.children.at(-1).children[0].onclick();
    assert.equal(api.current().id,q.id);assert(!sheet.open);f.talk();
   }
   for(let i=0;i<q.lines.length&&sheet.open;i++){
    const seq=q.trail||q.drill;
    const click=label=>sheet.children.at(-1).children.find(b=>b.textContent===label).onclick();
    if(seq?.page===i)for(const n of seq.order)click(seq.labels[n]);
    else if(q.question?.page===i)click(q.question.options.find(o=>o[1]==='')[0]);
    else if(q.decision?.page===i)click(q.decision.options[branch].label);
    else sheet.children.at(-1).children.at(-1).onclick();
   }
   assert(!sheet.open,q.id);reports++;
   assert.equal(fields,reports,q.id);
  }else p.x=350;
  const choice=step?branch:({mage:1,archer:[1,2,0],fighter:[0,1,0,2]})[job];
  if(!map().journey)assert(api.finish(1,q.id,choice),q.id);
  assert(p.story[api.key].receipts[q.id],q.id);
  assert(!api.finish(1,q.id,choice),q.id);
  p.story=JSON.parse(JSON.stringify(p.story));
  if(!step){
   assert.equal(p.map,f.firstTown());assert(p.rewards[2]);
   assert.equal(p.level,11);assert.equal(p.xp,0);assert.equal(p.potions,5);
  }
 }
 assert.equal(p.level,30);assert.equal(p.xp,extraXP);assert.equal(p.map,f.resumeTown());assert.equal(map().journey.part,3);
 assert.equal(visited.size,28);assert.equal(bosses,4);assert.equal(loot,824+extra);
 assert.equal(c.LeafJobChapters.active().log().length,104);
 const questState=()=>JSON.stringify(p.story,(key,value)=>key==='monsterBook'?undefined:value);
 const journal=questState(),priorKills=Object.values(p.story.monsterBook.entries).reduce((n,r)=>n+r.kills,0);
 function use(d){assert(d);p.x=d.x;assert(f.portal());assert.equal(p.map,d.to)}
 for(let part=3;part>=0;part--){
  const hub=map();assert.equal(hub.journey.part,part);assert(hub.spring);
  const exits=f.gates().filter(d=>c.MAPS[d.to].journey?.hunt);
  assert.equal(exits.length,4);
  for(const d of exits){
   use(d);
   for(let i=0;i<9;i++)f.tick(.2);
   assert.equal(c.mobs.length,8);
   const m=c.mobs[0];m.alive=false;m.death=0;const old=loot;f.killed(m);f.killed(m);
   assert.equal(loot,old+1);
   for(let i=0;i<16;i++)f.tick(.2);
   assert.equal(c.mobs.length,8);
   use(f.gates()[0]);assert.equal(map(),hub);
  }
  if(part)use(f.gates().find(d=>c.MAPS[d.to]?.spring&&c.MAPS[d.to].journey.part===part-1));
 }
 assert.equal(questState(),journal);
 assert.equal(Object.values(p.story.monsterBook.entries).reduce((n,r)=>n+r.kills,0),priorKills+16);
 });
}

