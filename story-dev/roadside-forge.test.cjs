'use strict';
// Run from story-dev with node --test roadside-forge.test.cjs
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
function sample(){
 const ids={},maps=['barleyFields','boriyeoul','ashgate','ag_road','ag_wall','ag_lock','ag_under','ag_span','ag_keep'].map((storyId,i)=>{
  ids[storyId]=i;
  return {storyId,npcs:[],width:2000,leafField:{},localLinks:[{to:'boriyeoul'}],
   ...([1,2].includes(i)?{spring:{}}:{}),...(i>=2?{journey:{key:'ashgate',job:'warrior',i:i-2}}:{})};
 });
 const words=[],drawn=[],calls=[];
 const c={MAPS:maps,started:true,activeCharacterSlot:1,menuOpen:false,GROUND:574,cam:1250,W:960,
  p:{map:1,x:1715,y:574,level:18,job:'warrior',hp:99,story:{journal:{harvest:{i:7}}},gear:{}},
  Image:class{constructor(){this.naturalWidth=768}},performance:{now:()=>4000},
  ctx:{save(){},restore(){},translate(){},scale(){},drawImage(...a){drawn.push(a)},measureText(){return {width:130}},
   beginPath(){},roundRect(){},fill(){},fillText(word){words.push(word)}},
  Story:{ids,stages:[],paused:false,control:()=> 'Z',shopAt:()=>null,npcName(g,s){words.push(s)}},
  StoryEvents:{active:()=>false},StoryField:{monsterId:()=>null},StoryLedger:{session:a=>({gear:a.gear})},
  LeafFirstJob:{eligible:()=>true,advanced:()=>true},LeafOptions:{session:()=>({})},LeafForge:{session:()=>({})},
  TerrainTraversal:{install(m,o){m.traversal=o}},Windhaven:{springImage:()=>({})},
  LeafHarvest:{unlocked:()=>true,festival:()=>false},LeafJobChapters:{eligible:key=>key!=='ashgate'},
  LeafGateCast:{image:id=>id},LeafHarvestCombat:{spec:new Proxy({},{get:()=>({name:'적',level:19,index:0})})}};
 c.window=c;vm.createContext(c);
 const load=(file,transform=s=>s)=>vm.runInContext(transform(fs.readFileSync(path.join(__dirname,'dist',file+'.js'),'utf8')),c);
 // Expose only the private seams needed by this VM. No edits to the client.
 load('maps/roads30',s=>s.replace('function sign(){','window.testSign=smithSign;window.testIds=ids;function sign(){'));
 load('maps/harvest');c.LeafHarvestMaps.install(maps,ids);
 load('gear/world-data',s=>s.replace('function inhabitants(i,events){','window.testInfo=inhabitants;function inhabitants(i,events){'));
 load('gear/first-workshop');load('events/consumables');
 const {visit}=c.LeafFirstWorkshop;
 c.LeafFirstWorkshop={open:x=>{calls.push(x);return !!visit(x)}};
 return {c,words,drawn,calls,visit,roads:c.LeafRoads,harvest:c.LeafHarvestMaps,p:c.p,maps};
}
test('보리여울 · 대장장이의 실제 위치, 지도, 조작키, 보급품과 세션 유효성',()=>{
 const {c,words,drawn,calls,visit,roads,harvest,p,maps}=sample();
 const counter=maps[1].harvest.forge;
 assert.equal(counter.x,1715);assert.equal(counter.y,574);
 assert(maps[1].npcs.includes(counter));
 assert(maps[1].harvest.links.every(d=>Math.abs(d.x-counter.x)>180));
 assert(Math.abs(maps[1].spring.x-counter.x)>190);
 assert(c.testInfo(1,new Set()).npcs.includes(counter.npcName));
 assert(roads.miniMarkers().some(n=>n.x===counter.x&&n.name===counter.npcName));
 assert(maps[1].leafField.images().includes(roads.smithImage()));
 roads.sign();assert(words.some(s=>s.includes('Z')&&s.includes('장비 강화')));
 assert(drawn.some(a=>a[0]===roads.smithImage()&&a[5]===counter.x-48));
 assert(roads.atSmith()&&harvest.talkForge());assert.equal(calls[0],1715);
 assert.equal(c.LeafConsumables.snapshot().shop,'road');
 assert.equal(visit(330),null);const live=visit(1715);assert(live?.current());
 c.Story.paused=true;assert(!harvest.talkForge());assert(live.current());
 c.Story.paused=false;c.activeCharacterSlot++;assert(!live.current());
 p.map=3;assert(!roads.atSmith());assert(!harvest.talkForge());
});
test('보리여울 · 카일·촌장·보물·묘비·광부와 대화 및 수확제 보호',()=>{
 const {c,words,calls,harvest,p,roads}=sample();
 for(const i of [0,1,2,7,8,10,11,22,23]){
  p.story.journal.harvest.i=i;
  for(const x of [225,1180,1300,1330,1470,1590,1840,1870,2180,2490,2870]){
   p.x=x;assert(!harvest.talkForge());
  }
  p.x=1690;assert.equal(harvest.atForge(),![0,1,7].includes(i));
  p.x=1715;assert(harvest.atForge());
  p.x=1740;assert.equal(harvest.atForge(),i===10);
 }
 p.x=1715;p.y=245;assert(!harvest.talkForge());p.y=574;
 c.StoryEvents.active=()=>true;roads.sign();assert(!words.length&&!harvest.talkForge());
 c.StoryEvents.active=()=>false;c.LeafHarvest.festival=()=>true;roads.sign();assert(!words.length&&!harvest.talkForge());
 c.LeafHarvest.festival=()=>false;
 c.menuOpen=true;assert(!harvest.talkForge());c.menuOpen=false;
 p.hp=0;assert(!harvest.talkForge());p.hp=1;p.job='mage';assert(!harvest.talkForge());
 assert.equal(calls.length,0);
});
test('잿빛 관문 · 월드맵과 필드가 동일한 대장장이를 한 번만 표시',()=>{
 const {c,words,roads,p,maps,visit}=sample();p.map=2;p.x=330;p.level=21;c.cam=0;
 c.testIds.set('ashgate',2);
 assert.equal(c.testInfo(2,new Set()).npcs.filter(n=>n.includes('대장장이')).length,1);
 assert(!c.testInfo(3,new Set()).npcs.some(n=>n.includes('대장장이')));
 assert(maps[2].leafField.images().includes(roads.smithImage()));
 c.testSign(c.ctx,maps[2],0,true);
 assert(words.some(s=>s.includes('Z')&&s.includes('장비 강화')));
 assert(roads.atSmith()&&visit(330)?.current());
 p.x=413;assert(!roads.atSmith());assert.equal(visit(330),null);
});
test('후속 세 직업 마을 · 대화 범위와 표시, 광장과 사냥터 예외',()=>{
 const {c,words,roads,p,maps,visit}=sample();c.cam=0;
 for(const [job,key] of [['mage','wordfall'],['archer','reedveil'],['fighter','tidebreak'],['warrior','dawnwall']]){
  const town={storyId:key,journey:{i:0,job,key}};p.job=job;p.map=maps.push(town)-1;c.testIds.set(key,p.map);
  for(const x of [247,248,330,412,413]){
   p.x=x;words.length=0;c.testSign(c.ctx,town,0,true);
   const active=Math.abs(x-330)<=82;
   assert.equal(words.some(s=>s.includes('장비 강화')),active);
   assert.equal(roads.atSmith(),active);assert.equal(!!visit(330),active);
  }
  p.x=330;town.cityDistrict='square';words.length=0;c.testSign(c.ctx,town,0,true);
  assert(!words.length&&!roads.atSmith());delete town.cityDistrict;
  town.journey.i=1;assert(!roads.atSmith());assert.equal(visit(330),null);
 }
});
