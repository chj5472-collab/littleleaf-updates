'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const c={MAPS:[],W:1280,H:720,GROUND:574,cam:0,time:1,mobs:[],Story:{ids:{},control:k=>k,camera:{left:()=>0},useLocalPortal:()=>false},
  Windhaven:{data:{springs:{}}},started:true,activeCharacterSlot:0,menuOpen:false,StoryEvents:{active:()=>false},
  p:{level:60,hp:200,x:0,y:574,job:'warrior',secondJob:'darkKnight',coins:0,story:{journal:{}}},
  save(){c.last=JSON.stringify(c.p);return true},msg(t){c.text=t},hud(){},cameraForPlayer:()=>0,
  loadMap(i){c.p.map=i;c.p.story.place=c.MAPS[i].storyId;c.LeafFinale.enter()},
  xpToNextLevel:()=>3400,spawn:(x,y)=>({x,y,home:x,base:y,alive:true}),Image:class{naturalWidth=600;naturalHeight=450},
  fieldLedgePart:()=>'ledge0',trainingFieldImage:()=>null,SproutPortal:{draw(){}},drawTravelPortal(){},
  ctx:new Proxy({measureText:t=>({width:t.length*10}),createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})})};
 c.window=c;vm.createContext(c);
 for(const file of ['gear/materials','events/last-leaf','events/memory-groves','events/finale'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c,{filename:file});
 c.LeafFinale.install(c.MAPS,c.Story.ids);assert(c.LeafFinale.begin());
 return c;
}
const visit=(c,m)=>{c.loadMap(c.Story.ids[m.finale.host]);const gate=c.MAPS[c.p.map].finale.trail;
 Object.assign(c.p,{x:gate.x,y:gate.y});assert(c.LeafFinale.portal());assert.equal(c.MAPS[c.p.map],m);
};
const tap=(c,k)=>{const b=c.MAPS[c.p.map].platforms[k];
 Object.assign(c.p,b?{x:b.x+b.w/2,y:b.y}:{x:c.LeafGroves.treeX(c.MAPS[c.p.map].finale.chapter),y:574});assert(c.LeafFinale.talk());
};
test('six optional groves preserve the thirty-map route and have traversable steps, distinct clues and a reversible gate',()=>{
 const c=setup(),api=c.LeafFinale,rooms=c.MAPS.filter(m=>m.finale.grove);
 assert.equal(rooms.length,6);assert.equal(c.MAPS.length,36);assert.equal(new Set(rooms.map(m=>m.name)).size,6);
 for(const [i,m] of rooms.entries()){
  const host=c.MAPS[c.Story.ids[m.finale.host]],g=host.finale.trail;
  assert.equal(host.finale.chapter,i);assert([1,3].includes(host.finale.stage));assert.equal(host.localLinks.length,2);
  assert(host.platforms.some(b=>b.x<g.x&&b.x+b.w>g.x&&b.y===g.y));
  // A clue is shown for a chapter only after it is recorded.
  if(!c.p.story.journal.finale.books[i])c.p.story.journal.finale.books[i]={step:1};
  c.loadMap(c.Story.ids[m.finale.host]);Object.assign(c.p,{x:g.x,y:574});assert(!api.portal());
  c.p.y=g.y;api.draw();assert(api.portal());assert.equal(c.MAPS[c.p.map],m);api.draw();api.tick(10);
  assert.equal(c.mobs.length,0);assert.equal(api.nextStop(host),host.name);
  const imgs=m.leafField.images();assert(imgs.some(a=>a.src.endsWith('horizon-'+i+'.webp')));
  for(const a of imgs)assert(fs.existsSync(__dirname+'/dist/'+a.src));
  // Construct the reachability graph with the game's jump speed and gravity.
  // A player can leave an edge, steer or stop horizontally, and drop to the floor.
  assert.equal(new Set(rooms.map(q=>JSON.stringify(q.platforms))).size,6);
  assert(c.LeafGroves.guide(c.p,host).includes('꽃'));
  assert(c.LeafGroves.treeX(i)>Math.max(...m.platforms.map(b=>b.x+b.w))+110);
  for(const fps of [30,60,120]){
   const reached=new Set(),floor={x:0,w:m.width,y:574},queue=[floor];
   for(const src of queue){
    for(const b of m.platforms){
     if(reached.has(b)||b.y>src.y)continue;
     const dy=src.y-b.y,dist=Math.max(0,src.x-b.x-b.w,b.x-src.x-src.w)+42;
     let v=-650,y=0,min=0,steps=0;
     while(steps<fps){
      v+=1550/fps;y+=v/fps;min=Math.min(min,y);steps++;
      if(v>0&&y>=-dy)break;
     }
     if(-min>=dy&&steps*260/fps>=dist){reached.add(b);queue.push(b)}
    }
   }
   assert.equal(reached.size,m.platforms.length,m.name+' '+fps+'fps');
  }
  c.p.x=150;assert(api.portal());assert.equal(c.MAPS[c.p.map],host);assert.deepEqual([c.p.x,c.p.y],[g.x,g.y]);
 }
});
test('wrong order resets only this riddle, reconnect restores it, and the sixth page pays the bonus only once',()=>{
 const c=setup(),rooms=c.MAPS.filter(m=>m.finale.grove);
 for(const [i,order] of ['201','102','120','021','210','012'].entries()){
  const m=rooms[i];visit(c,m);
  const story=JSON.stringify(c.p.story.journal.finale.books);
  tap(c,'tree');assert(!c.p.story.journal.finale.groves?.[i]?.claimed);
  tap(c,order[0]);tap(c,order[2]);assert.equal(c.p.story.journal.finale.groves[i].step,0);
  tap(c,order[0]);c.p=JSON.parse(c.last);c.p.map=0;c.LeafFinale.restore();assert.equal(c.MAPS[c.p.map],m);
  tap(c,order[1]);tap(c,order[2]);assert.equal(c.p.story.journal.finale.groves[i].step,3);
  const save=c.save;c.save=()=>false;tap(c,'tree');assert(!c.p.story.journal.finale.groves[i].claimed);c.save=save;
  tap(c,'tree');assert(c.LeafGroves.talk());assert(c.p.story.journal.finale.groves[i].claimed);
  assert.equal(c.p.story.materials.gather_amber,i===5?8:i+1);assert.equal(c.p.story.life.xp,3*(i+1));
  assert.equal(c.p.story.materials[c.LeafMaterials.gatheredAt(4+i,i%3)],2);
  assert.equal(JSON.stringify(c.p.story.journal.finale.books),story);
  assert(c.LeafGroves.summary(c.p,m).includes((i+1)+' / 6'));
 }
});
test('Down on a raised flower is checked before the generic ground-only gate check',()=>{
 const c=setup(),m=c.MAPS.find(m=>m.finale.grove),host=c.Story.ids[m.finale.host];
 c.loadMap(host);const gate=c.MAPS[host].finale.trail;
 let game=fs.readFileSync(__dirname+'/../overlay/dist/game.js','utf8');
 for(const [file,from,to] of require('./rules.json'))if(file==='game.js')game=game.replace(from,()=>to);
 const start=game.indexOf('function travelPortal(');
 vm.runInContext(game.slice(start,game.indexOf('\n}',start)+2),c);
 Object.assign(c.p,{x:gate.x+130,y:gate.y});assert.equal(c.travelPortal(),false);
 c.p.x=gate.x;c.menuOpen=true;assert.equal(c.travelPortal(),false);c.menuOpen=false;
 assert(c.travelPortal());assert.equal(c.MAPS[c.p.map],m);assert.equal(m.localLinks[0].to,m.finale.host);
});
test('exploration atlas records each grove as a branch only after discovery, without overlapping a normal location',()=>{
 const c=setup();Object.assign(c,{characterCreated:true,StoryTrial:{active:()=>false},secondJobTestVisit:null});
 c.Story.stages=[];c.Story.current=()=>null;
 const atlas=vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/world-data.js','utf8')+';LeafAtlasData',c);
 for(const room of c.MAPS.filter(m=>m.finale.grove)){
  const f=room.finale;
  const current=()=>atlas.pages().find(page=>page.title===f.region);
  for(let stage=0;stage<5;stage++){c.loadMap(c.Story.ids['finale_'+f.chapter+'_'+stage]);atlas.visit()}
  assert.equal(current().nodes.length,5);assert.equal(current().road.length,4);
  visit(c,room);
  const {nodes,road}=current();
  assert.equal(nodes.length,6);assert.equal(new Set(nodes.map(n=>n.x+'-'+n.y)).size,6);
  const mark=nodes.find(n=>n.current);assert.equal(mark.id,room.storyId);assert.equal(mark.kind,'tree');
  assert.equal(road.length,5);assert(road.some(([a,b])=>a===f.host&&b===room.storyId));
 }
});

const turn=()=>new Promise(resolve=>setImmediate(resolve));
function notebook(c,i){
 const a=c.p.story.journal.finale;a.groves??={};
 a.groves[i]={step:3,claimed:true};
 c.loadMap(c.Story.ids['memory_grove_'+i]);
 Object.assign(c.p,{x:c.LeafGroves.treeX(i),y:574});
 return a.groves;
}
test('old pressed flowers accept each answer once, restore the notebook, and change both readings of the ending',async()=>{
 const endings=new Set(),all=new Set();
 for(const n of [0,1]){
  const c=setup(),api=c.LeafGroves;
  for(let i=0;i<6;i++){
   notebook(c,i);
   assert(!api.ending(c.p));assert(!api.pages(c.p,i));
   let scenes=0;
   c.StoryEvents.play=async steps=>{
    scenes++;
    const choice=steps.find(t=>t.type==='choice');
    if(scenes===1){assert.equal(choice.options.length,2);choice.select(n)}
    else assert(!choice);
    return 'complete';
   };
   tap(c,'tree');await turn();assert.equal(scenes,2);
   c.p=JSON.parse(c.last);
   const a=c.p.story.journal.finale.groves[i];assert.equal(a.reply,n);
   const page=api.pages(c.p,i)[0];assert.equal(page.lines.length,2);
   assert(page.lines.flat().every(r=>r.speaker&&r.line.trim()));
   all.add(JSON.stringify(page.lines[0]));
   tap(c,'tree');await turn();assert.equal(scenes,3);assert.equal(a.reply,n);
   assert(!c.p.story.materials?.gather_amber);
  }
  const end=api.ending(c.p);assert.equal(c.LastLeaf.lines(end).length,3);endings.add(end);
 }
 assert.equal(endings.size,2);assert.equal(all.size,12);
});
test('interruption, changing slots or maps, and failed saves do not invent an answer or take back the original reward',async()=>{
 for(const mode of ['skip','slot','map','quota','death','stale']){
  const c=setup(),old=notebook(c,1),a=c.p.story.journal.finale;
  c.StoryEvents.play=async steps=>{
   if(mode!=='skip')steps.find(t=>t.type==='choice').select(0);
   if(mode==='slot')c.activeCharacterSlot++;
   if(mode==='map')c.p.map=0;
   if(mode==='quota')c.save=()=>false;
   if(mode==='death')c.p.hp=0;
   if(mode==='stale')a.groves[1]={step:3,claimed:true};
   return mode==='skip'?'skip':'complete';
  };
  tap(c,'tree');await turn();
  assert.equal(a.groves,old);assert(old[1].claimed);assert.equal(old[1].reply,undefined);
 }
});
test('the last pressed leaf has a different note for all thirteen specializations',()=>{
 const c=setup(),api=c.LeafGroves,notes=new Set();
 notebook(c,5)[5].reply=1;
 for(const job of 'darkKnight bladeDancer paladin elementalMaster druid scholar yokai shadowArcher heavyArcher mechanic qigong wildcard breaker'.split(' ')){
  c.p.secondJob=job;notes.add(api.pages(c.p,5)[0].lines[1][0].line);
 }
 assert.equal(notes.size,13);
 for(let i=0;i<5;i++){
  notebook(c,i)[i].reply=0;
  const first=new Set();
  for(const job of ['warrior','mage','archer','fighter']){
   c.p.job=job;first.add(api.pages(c.p,i)[0].lines[1][0].line);
  }
  assert.equal(first.size,4);
 }
});
