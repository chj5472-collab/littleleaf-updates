'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(job='warrior'){
 const c={mobs:[],MAPS:[],GROUND:574,Story:{ids:{},scatter(){},useLocalPortal(){return false}},Windhaven:{data:{springs:{}}},
  StoryEvents:{active:()=>false,play:async list=>{for(const step of list)if(step.lines)for(const l of step.lines)assert(l.speaker&&l.line);return 'complete'}},
  started:true,activeCharacterSlot:0,menuOpen:false,p:{level:30,coins:0,xp:0,job,secondJob:'chosen',story:{journal:{}}},save(){},hud(){},msg(){},
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),xpToNextLevel:l=>3200+175*(l-29),
  gainXP(n){const a=c.p;a.xp+=n;while(a.level<60&&a.xp>=c.xpToNextLevel(a.level))a.xp-=c.xpToNextLevel(a.level++);if(a.level===60)a.xp=0},
  loadMap(i){c.p.map=i;c.p.story.place=c.MAPS[i].storyId;c.LeafFinale.enter()}};
 c.window=c;vm.createContext(c);
 for(const file of ['last-leaf','finale'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c);
 c.LeafFinale.install(c.MAPS,c.Story.ids);assert(c.LeafFinale.begin());
 return c;
}
const settle=()=>new Promise(r=>setImmediate(r));
test('thirty unique maps, stable ids, reversible edges, no gated walking',()=>{
 const c=setup();c.LeafFinale.install(c.MAPS,c.Story.ids);assert.equal(c.MAPS.length,30);
 assert.equal(new Set(c.MAPS.map(m=>m.name)).size,30);
 for(const m of c.MAPS){
  for(const edge of m.localLinks){const b=c.MAPS[c.Story.ids[edge.to]];assert(b.localLinks.some(x=>x.to===m.storyId));assert(edge.arrival>=0&&edge.arrival<b.width)}
  if(!m.finale.stage)assert.equal(c.Windhaven.data.springs[m.spring.id],m.spring);
  c.loadMap(c.Story.ids[m.storyId]);if(m.finale.stage===4)assert.equal(c.mobs.length,0);
 }
});
test('changing slots during the acceptance scene never pays or advances another character',async()=>{
 const c=setup();Object.assign(c.p,{x:650,y:574});assert(c.LeafFinale.talk());c.activeCharacterSlot++;await settle();assert.equal(c.p.story.journal.finale.books[0].step,0)
});
for(const job of ['warrior','mage','archer','fighter'])test(job+' progress, reconnect, ending, one-time payment and replay',async()=>{
 const c=setup(job),api=c.LeafFinale,go=(i,k)=>c.loadMap(c.Story.ids['finale_'+i+'_'+k]),talk=async x=>{Object.assign(c.p,{x,y:574});assert(api.talk());await settle()};
 function kill(){
  const m=c.mobs.find(x=>x.alive);assert(m);m.alive=false;api.killed(m);const before=c.p.kills;api.killed(m);assert.equal(c.p.kills,before);m.t=0;api.tick(.02)
 }
 for(let i=0;i<6;i++){
  go(i,0);await talk(650);
  go(i,1);for(let n=0;n<api.goal(i,1);n++)kill();
  go(i,2);await talk(740);assert(!api.talk());await talk(2430);await talk(1590);
  c.p=JSON.parse(JSON.stringify(c.p));c.p.map=0;api.restore();assert.equal(c.MAPS[c.p.map].finale.stage,2);
  go(i,3);for(let n=0;n<api.goal(i,3);n++)kill();
  go(i,4);assert.equal(c.mobs.length,0);
  go(i,3);for(let n=0;n<500&&c.p.level<35+i*5;n++)kill();
  go(i,4);assert(c.mobs[0].finaleBoss);kill();await talk(760);
  await talk(650);const paid=c.p.coins;await talk(650);assert.equal(c.p.coins,paid);
  assert.equal(api.log().filter(q=>q.type==='main'&&q.claimed).length,i+1);
  go(i,4);await talk(1010);kill();assert.equal(c.p.coins,paid);assert.equal(c.p.story.journal.finale.books[i].boss,2)
 }
 assert.equal(c.p.level,60);assert(c.p.story.journal.finale.ended);assert.equal(c.p.coins,6600);
 go(5,4);await talk(1270);assert(c.mobs[0].deep);api.tick(15);kill();assert.equal(c.p.story.journal.finale.books[5].best,15);await talk(1270);api.tick(30);kill();assert.equal(c.p.story.journal.finale.books[5].best,15);
 go(5,0);await talk(265);assert.equal(c.p.coins,6600);assert(!api.begin());
});
test('each decision has two distinct journal outcomes, and cancelling preserves the last unclaimed clue',async()=>{
 const c=setup(),{p,LeafFinale:api}=c,s=p.story.journal.finale;
 for(let i=0;i<6;i++){
  const q=c.LastLeaf.choices[i];assert.equal(q.options.length,2);assert.notEqual(q.replies[0],q.replies[1]);
  assert(fs.statSync(__dirname+'/dist/'+q.image).size>10000);
  for(const reply of [0,1]){
   s.chapter=i;s.books[i]={step:2,clues:[0,1],first:60,last:0,boss:0};
   c.loadMap(c.Story.ids['finale_'+i+'_2']);Object.assign(p,{x:2430,y:574});
   c.StoryEvents.play=async steps=>{steps.at(-1).select(reply);return 'cancel'};
   assert(api.talk());await settle();assert.equal(s.books[i].step,2);assert.equal(s.books[i].response,undefined);
   c.StoryEvents.play=async steps=>{steps.at(-1).select(reply);return 'complete'};
   assert(api.talk());await settle();assert.equal(s.books[i].step,3);assert.equal(s.books[i].response,reply);
  }
 }
});
test('a distinct score for each outpost, travel area and ending, restoring music on replay or cancellation',async()=>{
 const c=setup(),api=c.LeafFinale,s=c.p.story.journal.finale,t=[];
 const settings=JSON.stringify(require('./rules.json'));
 const songs=new Set(['tomorrow']);
 for(const m of c.MAPS)if(m.finale.stage!==4||m.finale.chapter===5)songs.add(m.music);
 assert.equal(songs.size,14);
 for(const key of songs){
  const file=settings.split(key+":{file:'")[1]?.split("'")[0];assert(file,key);
  const src=fs.readFileSync(__dirname+'/dist/assets/music/'+file);
  assert.equal(src.subarray(0,4).toString(),'OggS');
 }
 c.leafSound={setTheme:(_,name)=>t.push(name)};
 c.loadMap(c.Story.ids.finale_5_0);s.chapter=5;s.ended=true;c.p.x=265;c.p.y=574;
 for(const reason of ['complete','skip','cancel']){
  c.StoryEvents.play=async()=>reason;
  assert(api.talk());await new Promise(r=>setImmediate(r));
  assert.deepEqual(t.splice(0),['tomorrow','rest5']);
 }
});

test('default expedition arrivals are clear of the return gate and town NPCs',()=>{
 const c=setup();
 for(let i=0;i<6;i++){
  c.p.x=220;c.loadMap(c.Story.ids['finale_'+i+'_0']);
  assert(c.p.x-150>140);
  assert(c.MAPS[c.p.map].npcs.every(n=>Math.abs(n.x-c.p.x)>98));
  c.p.x=1530;c.LeafFinale.enter();assert.equal(c.p.x,1530);
 }
});

test('new patrols introduce distinct echoes without increasing old contracts',async()=>{
 for(let c=0;c<6;c++){
  const g=setup(),s=g.p.story.journal.finale,api=g.LeafFinale;
  s.chapter=c;api.log();g.loadMap(g.Story.ids['finale_'+c+'_0']);const a=s.books[c];
  a.step=1;assert.equal(api.goal(c,1),42+4*c);
  a.step=0;Object.assign(g.p,{x:650,y:574,level:30+c*5});assert(api.talk());await settle();
  assert.equal(api.goal(c,1),95+10*c);
  g.loadMap(g.Story.ids['finale_'+c+'_1']);a.trail=[0,24,0,0];
  const m=g.mobs[0];m.alive=false;api.killed(m);
  const captain=g.mobs.find(t=>t.echo);assert.ok(captain&&captain.elite);assert.equal(captain.mode,c);
  captain.alive=false;api.killed(captain);api.killed(captain);
  assert.equal(a.first,4);
  assert.equal(g.p.kills,2);
 }
});

test('every field trace has its own scene and is paid only after the scene finishes in the same slot',async()=>{
 const seen=new Set();
 for(let i=0;i<6;i++){
  const c=setup(),s=c.p.story.journal.finale;
  s.chapter=i;const a=s.books[i]={step:2,clues:[],first:0,last:0,boss:0};
  c.loadMap(c.Story.ids['finale_'+i+'_2']);
  const order=i%2?[2,0,1]:[1,2,0];
  for(const k of order){
   Object.assign(c.p,{x:[740,1590,2430][k],y:574});
   const before=c.p.xp;
   c.StoryEvents.play=async()=> 'cancel';
   assert(c.LeafFinale.talk());await settle();assert(!a.clues.includes(k));assert.equal(c.p.xp,before);
   c.StoryEvents.play=async steps=>{
    const first=steps[0].lines;
    assert(first.length>=2&&first.every(l=>l.speaker&&l.line&&l.npcId));
    assert.equal(first[0].line,c.LastLeaf.traces[i][k].split('|')[0].slice(2));
    seen.add(first[0].line);if(a.clues.length===2)steps.at(-1).select(0);
    return 'complete';
   };
   assert(c.LeafFinale.talk());await settle();assert(a.clues.includes(k));assert(!c.LeafFinale.talk());
  }
  assert.equal(a.response,0);assert.equal(a.step,3);
 }
 assert.equal(seen.size,18);
});

test('split main and side tracking does not require warrior flags on other routes',()=>{
 for(const job of ['warrior','fighter','mage','archer']){
  const c=setup(job),s=c.p.story.journal.finale;
  Object.assign(c.Story,{stages:[],current:()=>null});
  Object.assign(c.p.story,{chapter:1,status:'done'});
  Object.assign(c.p.story.journal,{entries:{},pins:[],muted:[]});
  Object.assign(c,{LeafChapter:{log:()=>[]},LeafJobChapters:{log:()=>[]}});
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/quest-log.js','utf8'),c);
  c.LeafMilly={quest:()=>null};c.LeafErrands={quests:()=>[]};
  Object.assign(s.books[0],{step:1,first:32,patrols:true,seals:[]});
  c.loadMap(c.Story.ids.finale_0_1);
  const v=c.LeafQuestLog.snapshot();assert(v.split);
  assert.deepEqual(Array.from(v.tracked),['lastleaf:0','lastleaf:post:0']);
  assert(v.quests[0].objectives[0].eliteCredit);
  c.p.secondJob=null;c.LeafJobChapters.active=()=>({});
  assert(c.LeafQuestLog.splitTracking());
  c.p.job=null;assert(!c.LeafQuestLog.splitTracking());
 }
});
