'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
function minimapBody(){
 const rules=JSON.parse(read('rules.json'));
 const start=rules.findIndex(r=>r[0]==='game.js'&&r[2].includes('LeafMinimap.render('));
 assert.ok(start>=0);
 let script=rules[start][2];
 for(const [file,match,to] of rules.slice(start+1))if(file==='game.js'&&script.includes(match))script=script.replace(match,to);
 return script;
}
function fixture(){
 const s={chapter:2,ended:false,books:Array.from({length:6},(_,c)=>({step:c<2?6:c===2?4:0,boss:c<2?1:0,clues:[],response:0,patrols:true}))};
 const p={map:0,job:'fighter',secondJob:'monk',level:44,x:0,y:574,dir:1,story:{journal:{finale:s}}};
 const MAPS=[{storyId:'homeTest',name:'흙꽃 수련원',journey:{i:0,key:'openhand'},localLinks:[],platforms:[]}];
 const ids={homeTest:0},here=()=>MAPS[p.map],calls=[];
 let frame;
 const env={p,MAPS,GROUND:574,Windhaven:{data:{springs:{}}},mobs:[],WORLD:2220,platforms:[],
  Story:{ids,here:()=>true,localPortals:()=>here().localLinks,marker:()=>null,minimapCollectibles:()=>[]},
  StoryActors:{minimapEntries:()=>[]},StoryPrologue:{doorX:()=>0},LeafRoads:{miniMarkers:()=>[{kind:'test'}]},
  $:()=>null,previousMapIndex:()=>undefined,nextMapIndex:()=>undefined,kingFight:false,KING_LOBBY:-1,
  druidGardenRank:()=>0,LeafMinimap:{render:data=>{frame=data}}};
 env.window=env;
 const c=vm.createContext(env);
 for(const file of ['events/last-leaf','gear/expedition-shop','events/passage-story','events/passage',
  'events/afterword','events/return-road','events/field-letters','events/finale']){
  vm.runInContext(read('dist/'+file+'.js'),c,{filename:file+'.js'});
 }
 vm.runInContext(minimapBody(),c);
 c.LeafFinale.install(MAPS,ids);
 function show(id){
  if(id!=null)p.map=ids[id];
  c.WORLD=here().width||2220;c.platforms=here().platforms;
  c.drawLocalMap();
  return frame;
 }
 const markers=id=>Array.from(show(id).roadMarkers);
 return {c,s,p,a:s.books[2],markers,show,here,calls};
}
test('All 30 regular maps resolve both real gates including the two manual returns',()=>{
 const {s,markers,show,c}=fixture();
 const before=JSON.stringify(s);
 for(let n=0;n<6;n++)for(let i=0;i<=4;i++){
  const frame=show('finale_'+n+'_'+i),m=frame.map;
  const gates=Array.from(frame.roadMarkers).filter(pin=>pin.kind==='portal');
  assert.equal(frame.portals.length,0,'generic and live destinations must not be merged');
  assert.deepEqual(gates.map(v=>v.x).sort((a,b)=>a-b),[150,m.width-150]);
  for(const link of m.localLinks){
   const pin=gates.find(v=>v.x===link.x);
   assert.equal(pin.name,c.MAPS[c.Story.ids[link.to]].name);
   assert.equal(pin.bossGate,i===3&&link.dir===1);
  }
 }
 assert.equal(markers('finale_0_0').find(m=>m.x===150).name,'흙꽃 수련원');
 assert.equal(markers('finale_5_4').find(m=>m.x===1560).name,c.LastLeaf.rows[5].places[0]);
 assert.equal(JSON.stringify(s),before);
});
test('The first field points at the cooperation room while its receipt is active, then at the actual second field',()=>{
 const {c,a,markers,here}=fixture();
 a.step=2;a.passage=c.LeafPassage.fresh();
 const right=()=>markers('finale_2_1').find(m=>m.x===here().width-150);
 for(const status of ['new','open']){
  a.passage.status=status;
  assert.equal(right().name,c.MAPS[c.Story.ids.passage_2].name);
 }
 a.passage.status='skip';assert.equal(right().name,'구름 계단');
 delete a.passage;assert.equal(right().name,'구름 계단');
});
test('Theo request in chapter 3 · accept, restore, investigate, report, finish',()=>{
 const {p,c,s,a,markers,here}=fixture();
 const town=()=>markers('finale_2_0'),field=()=>markers('finale_2_2').filter(v=>v.kind==='quest');
 const theo=()=>town().find(v=>v.x===850);
 assert.deepEqual(town().filter(v=>v.kind.includes('pc')).map(v=>v.x),[400,650,850,1530]);
 assert.equal(theo().kind,'questNpc');assert.match(theo().name,/테오.*일반 의뢰/);
 a.seals=[];assert.equal(theo().kind,'npc');
 assert.equal(field().length,3);
 const expected=here().platforms.slice(0,3).map(b=>[b.x+b.w/2,b.y]);
 assert.deepEqual(field().map(v=>[v.x,v.y]),Array.from(expected,r=>Array.from(r)));
 a.seals.push(1);
 const saved=JSON.parse(JSON.stringify(a));s.books[2]=saved;
 assert.deepEqual(field().map(v=>v.name),['바퀴의 흔적','바퀴의 흔적']);
 saved.desks=c.LeafFieldLetters.fresh();
 assert.equal(field()[0].name,c.LeafFieldLetters.rows[2].action);
 saved.seals.push(0,2);assert.equal(field().length,0);
 assert.match(theo().name,/테오.*보고/);
 saved.posted=true;assert.equal(theo().kind,'npc');assert.equal(field().length,0);
 saved.step=5;assert.match(town().find(v=>v.x===650).name,/렌.*보고/);
 saved.step=6;assert.equal(town().find(v=>v.x===650).kind,'npc');
 saved.step=2;saved.clues=[1];assert.deepEqual(field().map(v=>v.x),[740,2430]);
 const pins=JSON.stringify(town());
 for(const x of [150,400,650,850,1040,1340,1530,2070]){
  p.x=x;assert.equal(JSON.stringify(town()),pins);
 }
});
test('Letter, memory road, active escort and post-boss return use their own stable coordinates',()=>{
 const {p,c,a,s,markers,here,calls}=fixture();
 c.LeafEscort={marker:map=>{calls.push(map);return {x:703,y:462,label:'동행인'}}};
 const field=()=>markers('finale_2_3').filter(v=>v.kind==='quest');
 const first=field();assert.ok(first.some(m=>m.x===here().width-280&&m.name.includes('전갈')));
 assert.ok(first.some(m=>m.x===703&&m.y===462&&m.name==='동행인'));
 p.x=703;assert.deepEqual(field(),first);assert.ok(calls.every(m=>m===here()));
 const town=()=>markers('finale_1_0').filter(v=>v.kind==='quest');
 a.openedRoad=true;const visit=town();
 assert.match(visit.find(v=>v.x===1340).name,/기억의 길.*되도는 산길/);
 assert.ok(visit.some(v=>v.x===c.LeafReturnRoad.info().x));
 a.afterword={choice:0,step:3};assert.deepEqual(town().map(m=>m.x),[1340]);
 c.LeafEscort.marker=()=>undefined;assert.equal(field().length,0);
 a.step=5;a.boss=1;
 assert.ok(markers('finale_2_4').some(m=>m.x===760&&m.name.includes('바람잠 고개')));
 c.mobs.push({alive:true});assert.ok(!markers().some(m=>m.x===760));
 s.chapter=0;assert.ok(!markers('finale_0_0').some(m=>m.x===1340));
});
test('Other roads and special rooms keep the original routes without borrowing main-road pins',()=>{
 const {c,markers,show}=fixture();
 c.LeafEscort={marker:()=>{throw Error('special room called escort')}};
 for(const flag of ['twins','grove','passage']){
  const id='fixture_'+flag;
  c.Story.ids[id]=c.MAPS.push({storyId:id,finale:{chapter:2,stage:3,[flag]:true},localLinks:[],platforms:[]})-1;
  assert.equal(markers(id)[0].kind,'test');
 }
 assert.equal(markers('homeTest')[0].kind,'test');
 const room=show('passage_2');
 assert.equal(room.roadMarkers[0].kind,'test');assert.equal(room.portals.length,2);
});
test('Minimap hover targets keep their label and pixel position when the player walks through',()=>{
 const {p,a,show}=fixture();
 a.seals=[0,1,2];
 const frame=show('finale_2_0'),events={},noop=()=>{};
 const g=new Proxy({createLinearGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
 const tip={style:{},setAttribute:noop,offsetWidth:100,offsetHeight:20};
 const canvas={clientWidth:280,clientHeight:76,style:{},getContext:()=>g,
  getBoundingClientRect:()=>({left:0,top:0,width:280,height:76}),
  addEventListener:(k,v)=>{events[k]=v}};
 const d={performance:{now:()=>0},matchMedia:()=>({matches:true}),innerWidth:1280,innerHeight:720,
  document:{body:{appendChild:noop},createElement:k=>k==='canvas'?{getContext:()=>g}:tip}};
 d.window=d;vm.runInContext(read('dist/maps/minimap.js'),vm.createContext(d));
 const map=d.LeafMinimap,pos=map.projection(frame,280,76);
 for(const [x,raise,name] of [[150,7,'봉인 인쇄소'],[650,5,'마부 렌'],[850,5,'테오 · 보고'],[1340,7,'기억의 길'],[2070,7,'낡은 초소']]){
  p.x=0;map.render({...frame,canvas});
  events.pointermove({clientX:pos.x(x),clientY:pos.base-raise,pointerType:'mouse'});
  assert.ok(!tip.hidden&&tip.textContent.includes(name),x+' '+tip.textContent);
  p.x=x;map.render({...show(),canvas});
  assert.ok(!tip.hidden&&tip.textContent.includes(name));
 }
});
