'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function apply(file){
 let text=read('../overlay/dist/'+file);
 for(const [key,a,b] of require('./rules.json'))if(file===key){
  assert.equal(text.split(a).length,2,a.slice(0,44));text=text.replace(a,()=>b);
 }
 return text;
}
function scene(storage=new Map()){
 let writes=0;
 const g=vm.createContext({activeCharacterSlot:0,characterCreated:true,started:true,ElinaHome:{},GROUND:574,
  MAPS:[],mobs:[],JOB_GATE:5,secondJobTestVisit:null,StoryTrial:{active:()=>!!g.trial},p:{level:5,skills:{rock:1}},
  localStorage:{getItem:k=>storage.get(k),setItem(k,v){writes++;storage.set(k,v)},removeItem:k=>storage.delete(k)}});
 g.window=g;
 for(const file of ['dist/maps/story-field.js','dist/maps/elina-yard.js','story.js','dist/gear/world-data.js'])
  vm.runInContext(read(file),g);
 const [s,data]=vm.runInContext('[Story,LeafAtlasData]',g);
 s.register(g.MAPS);
 // Load actual route metadata, including the post-crystal fields and re-used cave slot.
 const links=[];
 g.Windhaven={data:{springs:{},links},linksFrom:from=>links.filter(v=>v.from===from)};
 g.WindForest={};g.TerrainTraversal={install(){}};
 s.ids.windhaven=g.MAPS.push({storyId:'windhaven',name:'바람결 마을',width:1500,min:5})-1;
 vm.runInContext(read('dist/maps/ascent.js')+'\nAscentFields.install(MAPS,Story.ids)',g);
 function enter(id,event){
  g.p.map=s.ids[id];g.p.story={id:event,status:'active',count:0,history:g.p.story?.history||{}};
  return data.visit();
 }
 const all=()=>JSON.parse(JSON.stringify(data.pages())).flatMap(a=>a.nodes);
 return {g,s,data,enter,all,ids:()=>all().map(n=>n.id),writes:()=>writes};
}

test('auto-update loads atlas and field appearance once, resets only the created or deleted slot',()=>{
 const html=apply('index.html'),title=apply('title-screen.js');
 for(const name of ['gear/world-map.css','gear/world-data.js','gear/world-map.js']){
  assert.equal(html.split(name).length,2);
  assert(html.indexOf(name)>html.indexOf('gear/combat-hud.js')&&html.indexOf(name)<html.indexOf('lab.js'));
 }
 assert(html.indexOf('gear/world-data.js')<html.indexOf('gear/world-map.js'));
 assert.match(title,/LeafAtlas\?\.reset\(newSlot\)/);assert.match(title,/LeafAtlas\?\.reset\(deletionIndex\)/);
 assert.doesNotMatch(read('dist/gear/world-map.js')+read('dist/gear/world-data.js'),/\b(?:loadMap|save|gainXP|summon|requestAnimationFrame)\(/);
});
test('a new character reveals only the yard. Meeting Leon, leveling and getting a destination cannot reveal other pins or paths',()=>{
 const {g,s,data,enter,all,ids,writes}=scene();
 enter('homeYard','dream');assert.deepEqual(ids(),['homeYard']);
 enter('home','dream');enter('village','meal');enter('wind','rage');
 assert.equal(all().find(r=>r.current).npcs.length,0);
 enter('wind','rescue');g.p.level=10;
 assert.deepEqual(all().find(r=>r.current).npcs,['레온']);
 enter('wind','stat');assert.equal(s.destination(),undefined);
 assert.deepEqual(ids(),['homeYard','home','village','wind']);
 assert(!JSON.stringify(data.pages()).includes('레온의 수련장'));
 for(const [a,b] of data.pages()[0].road)assert(ids().includes(a)&&ids().includes(b));
 enter('training','stat');assert(!ids().includes('training'));
 enter('windhaven','stat');assert(ids().includes('windhaven'));
 const before=JSON.stringify(g.p),count=writes();
 for(let i=0;i<500;i++)data.visit();
 assert.equal(count,writes());assert.equal(JSON.stringify(g.p),before);
});
test('the house is a short side trip off the yard, not a stop on the village road',()=>{
 const {enter,data,ids}=scene();
 const roads=()=>data.pages()[0].road.map(pair=>pair.join('/')).sort().join(',');
 enter('homeYard','dream');
 assert.deepEqual(ids(),['homeYard']);assert.equal(roads(),'');
 enter('home','dream');
 assert.equal(roads(),'homeYard/home');
 const home=data.pages()[0].nodes.find(n=>n.current);
 assert.equal(home.name,'엘리나의 집');assert.equal(home.indoor,true);
 assert.deepEqual([...home.npcs],['엘리나']);
 enter('village','meal');
 assert.equal(roads(),'homeYard/home,homeYard/village');
 const {nodes}=data.pages()[0],yard=nodes.find(n=>n.place==='homeYard'),village=nodes.find(n=>n.current);
 assert.equal(village.place,'village');assert.equal(yard.y,village.y);
 assert(home.y<yard.y&&Math.hypot(home.x-yard.x,home.y-yard.y)<(village.x-yard.x)*.6);
 assert.equal(nodes.filter(n=>n.indoor).length,1);
 enter('ruins','ash');assert.equal(roads(),'homeYard/home,homeYard/village');
 const skipped=scene();skipped.enter('homeYard','dream');skipped.enter('village','meal');
 assert.deepEqual(skipped.ids(),['homeYard','village']);
 assert.equal(skipped.data.pages()[0].road[0].join('/'),'homeYard/village');
});
test('reload, independent slots, deletion, prior quest grants, town changes and skipped areas',()=>{
 const storage=new Map(),a=scene(storage);
 a.enter('farm','grass');a.enter('hill','stone');a.enter('village','heal');
 const b=scene(storage);b.enter('wind','patrol');assert.deepEqual(b.ids(),['village','farm','hill','wind']);
 b.g.activeCharacterSlot=1;b.enter('home','dream');assert.deepEqual(b.ids(),['home']);
 b.g.activeCharacterSlot=0;b.enter('fire','farewell');
 assert(!b.ids().includes('village'));assert(!b.ids().includes('ruins'));
 b.enter('ruins','ash');b.enter('wind','rescue');assert(!b.ids().includes('fire'));
 assert(b.ids().includes('ruins'));assert(!b.ids().includes('training'));
 b.data.reset(0);b.enter('homeYard','dream');assert.deepEqual(b.ids(),['homeYard']);
 b.g.activeCharacterSlot=1;b.enter('village','meal');assert.deepEqual(b.ids(),['home','village']);
 const old=scene();old.g.p.story={history:{meal:{},stone:{},patrol:{}}};old.enter('training','stat');
 assert.deepEqual(old.ids(),['village','hill','wind']);
});
test('only real species and known NPCs appear. Active monster levels override field defaults, debug spawns never do',()=>{
 const {g,enter,all}=scene(),here=()=>all().find(n=>n.current);
 enter('village','meal');assert.equal(here().monster,'');assert.deepEqual(here().npcs,['엘리나']);
 enter('flowers','flower');assert.deepEqual(here().npcs,['엘리나']);
 enter('flowers','alarm');assert.deepEqual(here().npcs,['엘리나','로빈']);
 enter('farm','grass');assert.equal(here().monster,'풀방울');assert.equal(here().level,1);
 enter('wind','patrol');assert.equal(here().level,5);
 enter('mushroom','hunt');assert.equal(here().monster,'버섯방울');assert.equal(here().level,5);
 enter('mushroom','watch');assert.equal(here().level,5);
 g.mobs=[{storyMob:true,level:99,alive:true,source:'debug'},{storyMob:true,level:7,alive:true,source:'revisit'}];
 assert.equal(here().level,7);g.mobs=[];
 enter('crystal','test');assert.equal(here().monster,'수정방울');assert.equal(here().level,6);
 enter('cave','boss');assert.equal(here().monster,'잠식된 이끼거북');assert.equal(here().level,10);
});
test('trial hero, draft slots and blocked storage are safe. Known legacy fields get their own region',()=>{
 const {g,enter,data,ids,all}=scene();
 g.localStorage={getItem(){throw Error()},setItem(){throw Error()},removeItem(){throw Error()}};
 enter('farm','farm');g.trial=true;enter('trial','try');g.trial=false;
 g.characterCreated=false;enter('mushroom','hunt');g.characterCreated=true;enter('wind','patrol');
 assert.deepEqual(ids(),['farm','wind']);
 Object.assign(g,{KING_COURT:400,KING_LOBBY:401,KING_WELCOME:402,GIYU_TRAINING:403,JOBS:{fighter:{name:'격투가'}}});
 g.p.map=g.MAPS.push({name:'돌마당 수련터',min:10,job:'fighter',scenery:{name:'권법 교관 마루'},mob:'돌주먹 오소리'})-1;
 g.p.job='fighter';g.p.level=17;
 const current=all().find(n=>n.current);assert.deepEqual(current.npcs,['권법 교관 마루']);assert.equal(current.level,17);
 assert.equal(data.pages().length,2);data.reset(0);
});
test('all story map states have distinct slots, a single current marker and valid backdrops',()=>{
 const {s,g,enter,data}=scene();
 for(const id of Object.keys(s.ids)){
  enter(id,s.stages.find(q=>q.place===id)?.id||'dream');
  const pages=data.pages();
  assert.equal(pages.length,1);const {nodes,road}=pages[0];
  if(id==='training'){assert.ok(!nodes.some(n=>n.current||n.id==='training'));continue}
  assert.equal(nodes.filter(n=>n.current).length,1,id);
  assert.equal(new Set(nodes.map(n=>n.place)).size,nodes.length);
  for(const n of nodes){
   assert(n.name&&n.x>30&&n.x<770&&n.y>35&&n.y<425);
   if(n.art)assert(fs.existsSync(path.join(__dirname,'dist/assets/story/'+n.art+'.webp')),n.art);
   if(n.monster)assert(n.level>0);
  }
  assert.equal(nodes.find(n=>n.current).name,g.MAPS[g.p.map].name);
  for(const k of road.flat())assert(nodes.some(n=>n.place===k));
 }
 const page=data.pages()[0];
 assert.equal(page.nodes.length,17);
 assert(page.nodes.some(n=>n.place==='homeYard')&&page.nodes.some(n=>n.place==='cave'));
 assert(!page.road.some(([a,b])=>a==='crystal'&&b==='cave'));
 const chain=['crystal','mistVale','camp','mapleDusk','whisperWood','darkSanctum','cave'];
 chain.slice(1).forEach((target,i)=>assert(page.road.some(([a,b])=>a===chain[i]&&b===target)));
});

test('six expedition regions track thirty distinct sites, adjacent roads, NPCs, levels, and per-slot discovery',()=>{
 const storage=new Map();
 function atlas(){
  const a=scene(storage);
  for(const file of ['last-leaf','finale'])vm.runInContext(read('dist/events/'+file+'.js'),a.g);
  a.g.LeafFinale.install(a.g.MAPS,a.s.ids);
  Object.assign(a.g.p,{job:'warrior',secondJob:'darkKnight',level:60});
  return a;
 }
 const {g,s,enter,data,ids,all}=atlas();
 enter('finale_0_0','pilgrimage');
 enter('finale_0_2','pilgrimage');
 assert.equal(data.pages()[0].road.length,0);
 assert(!ids().includes('finale_0_1'));
 for(let c=0;c<6;c++)for(let stage=0;stage<5;stage++){
  const id='finale_'+c+'_'+stage;
  enter(id,'pilgrimage');
  const live=all().filter(n=>n.current),map=g.MAPS[s.ids[id]];
  assert.equal(live.length,1);assert.equal(live[0].id,id);
  assert.equal(live[0].name,map.name);assert.equal(live[0].level,30+c*5+[0,0,2,3,5][stage]);
  assert.equal(live[0].monster,stage?map.mob:'');
  assert.deepEqual(live[0].npcs,Array.from(map.npcs,n=>n.npcName));
  assert(live[0].x>30&&live[0].x<770&&live[0].y>35&&live[0].y<425);
 }
 const pages=data.pages();
 assert.equal(pages.length,6);assert.equal(new Set(ids()).size,30);
 for(const [c,page] of pages.entries()){
  assert.equal(page.title,g.LastLeaf.rows[c].places[0]);
  assert.equal(page.nodes.length,5);assert.equal(page.road.length,4);
  if(c===5){
   assert.equal(page.shortcut.from,'finale_5_4');
   assert.equal(page.shortcut.to,'finale_5_0');
   assert.equal(page.shortcut.both,false);
  }else assert(!page.shortcut);
  for(const node of page.nodes){
   const links=g.MAPS[s.ids[node.id]].localLinks;
   for(const link of links)if(!page.nodes.some(n=>n.id===link.to))
    assert(node.exits.includes(g.MAPS[s.ids[link.to]].name));
  }
  assert.equal(new Set(page.nodes.map(n=>n.x)).size,5);
  page.road.forEach(([a,b],i)=>{
   assert.equal(a,'finale_'+c+'_'+i);assert.equal(b,'finale_'+c+'_'+(i+1));
   assert(g.MAPS[s.ids[a]].localLinks.some(d=>d.to===b));
   assert(g.MAPS[s.ids[b]].localLinks.some(d=>d.to===a));
  });
 }
 const reload=atlas();reload.enter('finale_2_0','pilgrimage');
 assert.deepEqual(reload.ids(),ids());
 reload.g.activeCharacterSlot=1;reload.enter('finale_0_0','pilgrimage');
 assert.deepEqual(reload.ids(),['finale_0_0']);
});

for(const job of ['mage','archer','fighter','warrior'])test(job+' atlas follows open field portals, boss exit and earned rematch',()=>{
 const c=require('./second-sim.cjs').world(job);
 Object.assign(c,{characterCreated:true,secondJobTestVisit:false,StoryTrial:{active:()=>false}});
 Object.assign(c.Story,{stages:[],current:()=>null});
 c.p.job=job;
 const progress=c.p.story.journal.pilgrimage={};
 const atlas=vm.runInContext(read('dist/gear/world-data.js')+';LeafAtlasData',c);
 const enter=m=>{c.p.map=c.MAPS.indexOf(m);atlas.visit()};
 const start=c.MAPS[c.p.map];
 start.name=job==='warrior'?'기사단 훈련소':'선착장';
 enter(start);
 for(const key of c.LeafJobChapters.paths[job]){
  const api=c.LeafJobChapters.active(),rows=api.plan().rows;
  assert.equal(api.key,key);
  const group=c.MAPS.filter(m=>m.journey?.key===key),town=group[0],boss=group.find(m=>m.journey.i===6);
  const ids=group.map(m=>m.storyId);
  const page=()=>atlas.pages().find(v=>v.nodes.some(n=>n.id===key));
  function compare(both){
   const chart=page(),connections=[],live=[];
   for(const [from,to] of chart.road)connections.push(from+'>'+to,to+'>'+from);
   for(const [from,to] of chart.road){
    const a=chart.nodes.find(n=>n.id===from),b=chart.nodes.find(n=>n.id===to);
    if(!b.journey.district)assert(a.x>b.x,key+' follows left-facing gates');
    else if(!a.journey.district)assert(b.y>a.y,key+' city exits use a separate row');
    else assert(a.y===b.y&&b.x>a.x,key+' market connects eastward to the hall');
   }
   const ret=chart.shortcut;assert.equal(ret.arc,true);
   assert.equal(ret.from,boss.storyId);assert.equal(ret.to,key);assert.equal(ret.both,both);
   connections.push(ret.from+'>'+ret.to);
   if(ret.both)connections.push(ret.to+'>'+ret.from);
   for(const m of group){
    c.p.map=c.MAPS.indexOf(m);
    for(const gate of c.LeafRoads.gates()){
     const dest=c.MAPS[gate.to].storyId;
     if(ids.includes(dest))live.push(m.storyId+'>'+dest);
    }
   }
   assert.deepEqual(connections.sort(),live.sort(),key);
  }
  enter(town);
  if(key===c.LeafJobChapters.paths[job][0]){
   const origin=atlas.pages().flatMap(p=>p.nodes).find(n=>n.id===start.storyId);
   assert(origin.exitIds.includes(town.storyId));
   assert(page().nodes.find(n=>n.id===town.storyId).exitIds.includes(start.storyId));
  }
  enter(group[2]);
  assert.equal(page().road.length,0,'Never bridge an undiscovered stop');
  assert(!page().shortcut);
  for(const m of group)enter(m);
  c.p.level=rows[0].level+4;
  compare(false);
  progress[key]={step:rows.length,count:0,seen:[]};
  c.p.level--;compare(false);
  c.p.level++;compare(true);
 }
});

test('harvest boundary links use real visits and connect the two separate atlas pages',()=>{
 const c=require('./harvest-maps.test.cjs').setup();
 const visit=id=>{c.go(id);c.atlas.visit()};
 const entry=id=>c.atlas.pages().flatMap(page=>page.nodes).find(n=>n.id===id);
 visit('boriyeoul');visit('sparrowField');
 assert(!entry('boriyeoul').exitIds);assert(!entry('sparrowField').exitIds);
 assert(!entry('barleyWaves'));
 visit('barleyWaves');
 const town=entry('boriyeoul'),field=entry('barleyWaves');
 assert.deepEqual(Array.from(town.exitIds),['barleyWaves']);
 assert.deepEqual(Array.from(field.exitIds),['boriyeoul']);
 assert.equal(field.exits[0],town.name);assert.equal(town.exits[0],field.name);
 assert(field.x>entry('sparrowField').x);
 const district=c.atlas.warriorView(c.atlas.pages().find(page=>page.warrior),'barley');
 assert.equal(district.nodes.find(n=>n.id==='boriyeoul').exitIds[0],'barleyWaves');
 assert.equal(c.atlas.visit().maps.size,3);
});
