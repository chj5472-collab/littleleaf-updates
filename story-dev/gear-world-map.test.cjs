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
 enter('wind','stat');assert.equal(s.destination(),s.ids.training);
 assert.deepEqual(ids(),['homeYard','home','village','wind']);
 assert(!JSON.stringify(data.pages()).includes('레온의 수련장'));
 for(const [a,b] of data.pages()[0].road)assert(ids().includes(a)&&ids().includes(b));
 enter('training','stat');assert(ids().includes('training'));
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
 assert.deepEqual(old.ids(),['village','hill','wind','training']);
});
test('only real species and known NPCs appear. Active monster levels override field defaults, debug spawns never do',()=>{
 const {g,enter,all}=scene(),here=()=>all().find(n=>n.current);
 enter('village','meal');assert.equal(here().monster,'');assert.deepEqual(here().npcs,['엘리나']);
 enter('flowers','flower');assert.deepEqual(here().npcs,['엘리나']);
 enter('flowers','alarm');assert.deepEqual(here().npcs,['엘리나','로빈']);
 enter('farm','grass');assert.equal(here().monster,'풀방울');assert.equal(here().level,1);
 enter('wind','patrol');assert.equal(here().level,5);
 enter('mushroom','hunt');assert.equal(here().monster,'버섯방울');assert.equal(here().level,7);
 enter('mushroom','watch');assert.equal(here().level,8);
 g.mobs=[{storyMob:true,level:99,alive:true,source:'debug'},{storyMob:true,level:7,alive:true,source:'revisit'}];
 assert.equal(here().level,7);g.mobs=[];
 enter('crystal','test');assert.equal(here().monster,'수정방울');assert.equal(here().level,9);
 enter('cave','boss');assert.equal(here().monster,'타락한 수정방울');assert.equal(here().level,9);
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
  assert.equal(nodes.filter(n=>n.current).length,1);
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
 assert.equal(page.nodes.length,13);
 assert(page.nodes.some(n=>n.place==='homeYard')&&page.nodes.some(n=>n.place==='cave'));
 assert(page.road.some(([a,b])=>a==='crystal'&&b==='cave'));
});
