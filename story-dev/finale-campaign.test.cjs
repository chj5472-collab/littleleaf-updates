'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(job='warrior'){
 const c={mobs:[],MAPS:[],GROUND:574,Story:{ids:{},scatter(){},useLocalPortal(){return false}},Windhaven:{data:{springs:{}}},
  StoryEvents:{active:()=>false,play:async list=>{for(const step of list)if(step.lines)for(const l of step.lines)assert(l.speaker&&l.line);return 'complete'}},
  started:true,activeCharacterSlot:0,menuOpen:false,p:{level:30,coins:0,xp:0,hp:350,job,secondJob:'chosen',story:{journal:{}}},save(){},hud(){},msg(){},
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
test('free travel and a new expedition use the same mobs, with old contracts protected',async()=>{
 const g=setup('archer'),s=g.p.story.journal.finale;
 assert.equal(g.MAPS[g.Story.ids.finale_0_0].name,'물안개 종나루');
 for(let c=0;c<6;c++){
  s.chapter=c;g.p.level=30+5*c;
  const stats=()=>[1,2,3].map(i=>{
   g.loadMap(g.Story.ids['finale_'+c+'_'+i]);
   return g.mobs.map(m=>[m.maxHP,m.xp,m.touch]);
  });
  const preview=stats(),book=s.books[c];
  assert.equal(book.step,0);
  g.loadMap(g.Story.ids['finale_'+c+'_0']);
  Object.assign(g.p,{x:650,y:574});assert(g.LeafFinale.talk());await settle();
  assert(book.patrols);assert.deepEqual(stats(),preview);
  delete book.patrols;book.step=1;book.first=16;
  const old=stats()[0][0];assert.ok(old[0]<preview[0][0][0]&&old[1]>preview[0][0][1]);
  assert.equal(g.LeafFinale.goal(c,1),42+4*c);assert.equal(book.first,16);
  book.step=6;assert.deepEqual(stats(),preview);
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
  assert.match(v.quests[0].survey,/생태 조사 0\/20마리/);
  const js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
  const render=vm.runInContext('(()=>{const hud={},summary={},ico=()=>"",symbol=()=>"",escape=String,number=String;'+
    js.slice(js.indexOf(' function splitHud('),js.indexOf(' function renderHud('))+
    'return v=>{splitHud(v.tracked.map(k=>v.quests.find(q=>q.id===k)));return hud.innerHTML}})()',c);
  assert.equal(render(v).split('생태 조사').length,2);
  c.loadMap(c.Story.ids.finale_0_2);
  const a=s.books[0];Object.assign(a,{step:2,trail:[0,95,20,0]});
  assert.match(c.LeafFinale.log()[0].survey,/20\/40마리 · \+745 EXP/);
  a.trail[2]=40;assert.equal(c.LeafFinale.log()[0].survey,'');
  a.step=4;a.trail=[0,95,12,115];c.loadMap(c.Story.ids.finale_0_3);
  assert.match(c.LeafFinale.log()[0].survey,/세 갈래 둑 생태 조사 12\/20/);
  c.p.level=35;assert.equal(c.LeafFinale.log()[0].survey,'');
  c.p.secondJob=null;c.LeafJobChapters.active=()=>({});
  assert(c.LeafQuestLog.splitTracking());
  c.p.job=null;assert(!c.LeafQuestLog.splitTracking());
 }
});

test('postgame travel labels step out of the epilogue, returning after skip or completion',async()=>{
 const c=setup(),s=c.p.story.journal.finale,seen=[];
 const noop=()=>{};
 Object.assign(c,{ctx:new Proxy({}, {get:()=>noop}),time:1,W:1280,StoryCamera:{left:()=>0},drawTravelPortal:noop,
  LeafSprings:{draw:noop},StoryActors:{sprite:noop},LeafGateCast:{draw:noop}});
 c.Story.npcName=(g,text)=>seen.push(text);c.Windhaven.fieldSpring=noop;
 s.chapter=5;s.ended=true;c.loadMap(c.Story.ids.finale_5_0);
 s.books[5]={step:6,posted:true};Object.assign(c.p,{x:265,y:574});
 const marks=()=>{seen.length=0;c.LeafFinale.draw();return seen.filter(t=>/거점·심층 안내|에필로그 다시 보기|기억의 길/.test(t))};
 for(const result of ['complete','skip']){
  let finish;c.StoryEvents.play=()=>new Promise(resolve=>finish=resolve);
  assert.equal(marks().length,3);
  assert(c.LeafFinale.talk());assert.deepEqual(marks(),[]);
  finish(result);await settle();assert.equal(marks().length,3);
 }
});

test('each later expedition remembers the previous choice without requiring it on migrated saves',async()=>{
 for(let i=1;i<=5;i++){
  const openers=new Set();
  for(const response of [0,1,undefined]){
   const g=setup('mage'),s=g.p.story.journal.finale;
   s.chapter=i;s.books[i-1]={step:6,response,boss:1};
   Object.assign(g.p,{level:30+5*i,x:650,y:574});
   g.loadMap(g.Story.ids['finale_'+i+'_0']);
   let said;
   g.StoryEvents.play=async steps=>{
    assert.equal(steps[0].type,'walk');assert.equal(steps[0].x,744);
    assert.equal(steps[1].type,'face');assert.equal(steps[1].dir,-1);
    said=steps.flatMap(row=>row.lines||[]);return 'complete';
   };
   assert(g.LeafFinale.talk());await settle();
   assert(said.every(l=>l.npcId&&l.line&&!l.line.includes('undefined')));
   if(i!==5)assert(said.some(l=>l.line===g.LastLeaf.lines(g.LastLeaf.rows[i].clue)[0].line));
   assert.equal(s.books[i].step,1);openers.add(said[0].line);
  }
  assert.equal(openers.size,3);
 }
});
test('episodes • exit and reload leave the clue pending, skips do not consume the decision or pay twice',async()=>{
 for(let i=0;i<6;i++){
  const c=setup(),s=c.p.story.journal.finale;
  c.immune=0;let plays=0,entered=0,choiceCount=0;
  c.LeafEpisodes={
   begin:n=>({version:1}),spec:(n,a)=>a.episode?.version===1?{intro:['intro'],outro:['outro']}:null,
   dialogue:(n,lines)=>({type:'dialogue',lines}),
   open:async(n,a,valid)=>{
    assert(valid());assert.equal(n,i);assert(a.episode.discovered);
    if(!entered++){a.episode.state={step:1};return false}
    assert.equal(a.episode.state.step,1);a.episode.won=true;return true;
   },
   title:()=>''
  };
  c.StoryEvents.play=async steps=>{
   plays++;
   const choice=steps.find(s=>s.type==='choice');
   if(!choice)return 'skip';
   assert.equal(steps.length,1);choiceCount++;choice.select(1);return 'complete';
  };
  s.chapter=i;c.p.level=30+i*5;
  s.books[i]={step:0,first:0,last:0,clues:[],boss:0};
  c.loadMap(c.Story.ids['finale_'+i+'_0']);Object.assign(c.p,{x:650,y:574});
  assert(c.LeafFinale.talk());await settle();
  let a=s.books[i];assert.equal(a.episode.version,1);
  a.step=2;a.clues=[2,0];c.loadMap(c.Story.ids['finale_'+i+'_2']);c.p.x=1590;
  const xp=c.p.xp;
  assert(c.LeafFinale.talk());await settle();
  assert.equal(c.p.xp,xp);assert.equal(a.step,2);assert.equal(entered,1);assert.equal(choiceCount,0);
  c.p=JSON.parse(JSON.stringify(c.p));c.LeafFinale.restore();c.p.x=1590;
  a=c.p.story.journal.finale.books[i];
  assert(c.LeafFinale.talk());await settle();
  assert.equal(entered,2);assert.equal(choiceCount,1);assert.equal(a.response,1);assert.equal(a.step,3);
  assert.equal(c.p.xp-xp,Math.round(.12*c.xpToNextLevel(32+i*5)));assert(c.immune>=1.2);
  assert(!c.LeafFinale.talk());assert.equal(plays,4);
 }
});
test('episodes • changing character, death or a map change cannot submit the pending choice',async()=>{
 for(const interrupt of [g=>g.activeCharacterSlot++,g=>g.p.hp=0,g=>g.p.map++]) {
  const c=setup(),s=c.p.story.journal.finale,a=s.books[0];
  Object.assign(a,{step:2,clues:[0,1],episode:{version:1,discovered:true}});
  c.LeafEpisodes={spec:()=>({}),open:async()=>{a.episode.won=true;interrupt(c);return true},title:()=>''};
  c.loadMap(c.Story.ids.finale_0_2);Object.assign(c.p,{x:2430,y:574});
  assert(c.LeafFinale.talk());await settle();
  assert.equal(c.p.xp,0);assert.equal(a.step,2);assert.equal(a.clues.length,2);assert.equal(a.response,undefined);
 }
});

for(const job of ['warrior','mage','archer','fighter']){
 test(job+' • six personal memories play at report, preserving choices, payment and ending',async()=>{
  const g=setup(job),s=g.p.story.journal.finale;
  g.p.level=60;
  for(let c=0;c<6;c++){
   assert.equal(s.chapter,c);
   const b=s.books[c];
   Object.assign(b,{step:5,boss:1,response:c%2});
   g.loadMap(g.Story.ids['finale_'+c+'_0']);Object.assign(g.p,{x:650,y:574});
   const coins=g.p.coins;
   let list,scene;g.StoryEvents.play=async steps=>{scene=steps;list=steps.filter(step=>step.type==="dialogue");return 'complete'};
   assert(g.LeafFinale.talk());await settle();
   const {lines,homecoming,choices,rows}=g.LastLeaf;
   const expected=lines(rows[c].report),offset=c===4?2:1;
   if(c===4){
    // Garam's introduction precedes Leon's walk. The greeting, memory
    // and prior decision must remain in order before he walks out.
    const i=scene.indexOf(list[0]);
    assert.deepEqual(list[0].lines,expected.slice(0,1));
    assert.equal(scene[i+1].type,'actor');
    assert.equal(scene[i+2],list[1]);
    assert.deepEqual(list[1].lines,expected.slice(1));
    assert(list[1].lines.some(l=>l.npcId==='leon'));
    assert.equal(scene[i+3],list[2]);assert.equal(scene[i+4],list[3]);
    assert.equal(scene[i+5].type,'actor');
   }else assert.deepEqual(list[0].lines,expected);
   const memory=list[offset].lines;
   assert.deepEqual(memory,lines(homecoming[job][c]));
   assert.deepEqual(list[offset+1].lines,lines(choices[c].replies[c%2]));
   assert(memory.length>=4&&memory.some(l=>l.npcId==='player'));
   for(const l of memory)assert(l.speaker&&l.line&&l.npcId);
   assert.equal(new Set(Object.values(homecoming).map(v=>v[c])).size,4);
   assert.equal(g.p.coins,coins+600+200*c);assert.equal(b.step,6);
   assert.equal(Boolean(s.ended),c===5);
  }
  assert.equal(g.p.coins,6600);
 });
}

test('마지막 전갈을 마친 선택만 엘리나와의 첫 만남과 재감상에 남고 보상은 한 번이다',async()=>{
 for(const [choice,steps,match] of [[0,3,'실내화'],[1,3,'문 너머'],[0,2,null],[null,3,null]]){
  const c=setup('fighter'),s=c.p.story.journal.finale;
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/afterword.js','utf8'),c);
  c.p.level=60;s.chapter=5;
  s.books[4]={step:6,response:choice};s.books[5]={step:5,boss:1,response:0,afterword:{choice,step:steps}};
  c.loadMap(c.Story.ids.finale_5_0);
  let seen;
  c.StoryEvents.play=async list=>{seen=list.flatMap(v=>v.lines||[]).filter(v=>v.npcId==='elina').map(v=>v.line).join(' ');return 'complete'};
  for(const x of [650,265]){
   Object.assign(c.p,{x,y:574});seen='';
   assert(c.LeafFinale.talk());await settle();assert(s.ended);
   assert(seen.includes('식겠다'));
   if(match)assert(seen.includes(match));else assert.doesNotMatch(seen,/실내화|문 너머/);
   assert.equal(c.p.coins,1600);
  }
 }
});

test('한 층을 동시에 비워도 첫 재등장에 대장 한 마리만 나와요',()=>{
 const g=setup(),a=g.p.story.journal.finale.books[0],api=g.LeafFinale;
 Object.assign(a,{step:1,patrols:true,trail:[0,24,0,0]});
 g.loadMap(g.Story.ids.finale_0_1);
 const n=g.mobs.length,ground=g.mobs.filter(m=>m.base===g.GROUND);
 assert(ground.length>1);
 for(const m of ground){m.alive=false;m.t=8}
 api.killed(ground[0]);assert.equal(a.first,1);
 assert(!g.mobs.some(m=>m.echo));
 api.tick(.1);assert(!g.mobs.some(m=>m.echo));
 for(const m of ground)m.t=0;
 api.tick(.1);assert.equal(g.mobs.length,n);
 const leaders=g.mobs.filter(m=>m.echo);
 assert.equal(leaders.length,1);assert.equal(leaders[0].base,g.GROUND);
 leaders[0].alive=false;api.killed(leaders[0]);api.killed(leaders[0]);assert.equal(a.first,4);
 a.trail[1]=49;
 for(const m of g.mobs){m.alive=false;m.t=8}
 const last=g.mobs.find(m=>!m.paid);api.killed(last);
 g.loadMap(g.Story.ids.finale_0_2);
 g.mobs[0].alive=false;g.mobs[0].t=0;api.tick(.1);
 assert(!g.mobs.some(m=>m.echo));
});
test('이미 보고한 18곳은 빠진 관찰만 보충하고 전리품이나 처치 기록을 미리 주지 않아요',()=>{
 const g=setup(),arc=g.p.story.journal.finale,names=new Set(),notes=new Set();
 const entries={};g.p.story.monsterBook={version:1,entries};
 for(let chapter=0;chapter<6;chapter++){
  arc.chapter=chapter;arc.books[chapter]={step:6,boss:1,clues:[0,1,2]};
  for(let stage=1;stage<=3;stage++){
   const id='finale_'+chapter+'_'+stage,monsterId=id+'_mob';
   const row={id:'finale/'+monsterId,key:'finale',kind:'field',chapter,stage,monsterId};
   entries[row.id]={seen:true,kills:134};
   g.loadMap(g.Story.ids[id]);
   const lead=g.mobs.filter(m=>m.echo);
   assert.equal(lead.length,1);assert.equal(lead[0].base,g.GROUND);
   const first=g.LeafFinale.leaderNote(g.p,row);
   assert.equal(first.name,lead[0].name);assert.equal(first.note,'');assert.equal(first.count,0);
   assert.deepEqual(entries[row.id],{seen:true,kills:134});
   entries[row.id].leaders=1;g.loadMap(g.Story.ids[id]);assert(!g.mobs.some(m=>m.echo));
   const result=g.LeafFinale.leaderNote(g.p,row);names.add(result.name);notes.add(result.note);
  }
 }
 assert.equal(names.size,18);assert.equal(notes.size,18);assert(!notes.has(''));
 assert.equal(g.p.xp,0);assert.equal(g.p.coins,0);
});

test('원정 조사 표식 옆 이름과 체력만 올리고 카메라·전투 기준점·다음 프레임은 유지한다',()=>{
 const c=setup(),p=c.p,api=c.LeafFinale;
 const s=p.story.journal.finale;
 s.chapter=5;const a=s.books[5]={step:2,boss:0,patrols:true,clues:[],first:145,last:0,posted:true};
 const noop=()=>{},heights=[],crowns=[];
 Object.assign(c,{ctx:new Proxy({measureText:()=>({width:120}),fillRect:(_x,y,w)=>{if(w===2)crowns.push(y)}},{get:(o,k)=>o[k]??noop}),
  StoryCamera:{left:()=>460},W:1280,time:0,cam:460,drawTravelPortal:noop,drawFireballBurn:noop,drawMobHealth:(m,h)=>heights.push(h)});
 c.Story.npcName=noop;c.loadMap(c.Story.ids.finale_5_2);
 const foe=c.mobs.find(m=>m.base===c.GROUND);Object.assign(foe,{x:740,y:c.GROUND,hp:1});
 const check=()=>{api.drawEnemy(foe);return heights.pop()};
 const h=api.enemyBarHeight(foe);assert.equal(check(),h);
 api.draw();const high=check();assert(high>h);assert(foe.y-high+8<foe.y-90-12);
 foe.x+=135;assert.equal(check(),h);foe.x-=135;assert.equal(check(),high);
 c.cam=900;api.draw();assert.equal(check(),high);
 assert.equal(api.enemyBarHeight(foe),h);assert.equal(foe.y,c.GROUND);
 foe.echo=true;foe.darkMarks=1;check();assert(Math.max(...crowns)+2<foe.y-high-37-16);
 a.clues=[0];api.draw();assert.equal(check(),h);
});

test('빈 발판으로 끌린 25번째 적도 원래 발판에 대장을 한 번만 남긴다',()=>{
 const g=setup(),a=g.p.story.journal.finale.books[0],api=g.LeafFinale;
 Object.assign(a,{step:1,patrols:true,trail:[0,24,0,0]});
 g.loadMap(g.Story.ids.finale_0_1);
 const target=g.mobs.find(m=>m.base!==574),floor=target.base;
 Object.assign(target,{home:501,base:123,y:123,alive:false});
 api.killed(target);target.t=0;api.tick(.1);
 const leaders=g.mobs.filter(m=>m.echo);
 assert.equal(leaders.length,1);assert.equal(leaders[0].base,floor);
});
