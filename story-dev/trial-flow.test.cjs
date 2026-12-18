'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const root=process.env.LEAF_TEST_DIST||path.join(__dirname,'../overlay/dist');
const base=f=>fs.readFileSync(path.join(root,f),'utf8');
if(!process.env.LEAF_TEST_DIST&&!fs.existsSync(path.join(root,'jobs.js'))){
 require('node:test').skip('Set LEAF_TEST_DIST to run the first-job integration tests',()=>{});
 return;
}
const jobs=base('jobs.js'),game=base('game.js'),ui=base('ui.js');
const setup=`
const $=id=>document.getElementById(id),JOB_GATE=101,PORTAL_X=430,GROUND=574,keys=new Set();
let p={level:8,x:411,y:574,coins:50,story:{id:'try',status:'ready'},gear:{version:1,inventory:[]}},
 activeCharacterSlot=2,mobs=[],platforms=[],projectiles=[],floats=[],action=null,cam=0,
 cool=0,skillCool=0,rockCool=0,jumpCool=0,jumpFX=0,immune=0,attack=0,diagonalJumpDirection=0,
 fighterHighJump=false,started=true,menuOpen=null,advancementStarted=null,
 speechIndex=0,conversation=['last'],saves=0,completed=0;
var maxHP=()=>150,maxMP=()=>100;const bindings={skills:'KeyK',left:'ArrowLeft',right:'ArrowRight'},keyName=code=>code?.replace('Key','');
const Story={ids:{ridge:102},paused:false,match:()=>true,finished:()=>p.story.id==='gate'&&p.story.status==='done',
 accept(){p.story.status='active'},complete(){completed++;p.story.status='done'}};
const ROUTES={warrior:1,mage:2,archer:3,fighter:4},MAPS=[];
for(const [job,i] of Object.entries(ROUTES))MAPS[i]={room:true,job};
MAPS[JOB_GATE]={pathHall:true};MAPS[102]={leonX:350};
const SkyTrial={hallStones:[290,580,870,1160]},fighterImage=()=>{};
function consult(id){selectedJob=id;menuOpen='mentor';p={level:10,map:ROUTES[id],x:MENTORS[id].x,story:{id:'gate',status:'done'}}}
function loadMap(i){p.map=i}
function closeMenu(){menuOpen=null}
function openMenu(type){menuOpen=type}
function save(){if(activeCharacterSlot!=null)saves++}
const spawn=x=>({x}),cameraForPlayer=()=>0,jobSkillIcon=()=>'data:,';
const hud=()=>{},refreshMenus=hud,prepareChangedPlayerArt=hud,msg=hud,jump=hud,hit=hud,casts=[],castJobSkill=id=>casts.push(id),clearHeldInputs=()=>keys.clear();
`;
const vm=require('node:vm'),test=require('node:test');
function fixture(){
 const listeners={},nodes=new Map();
 let focus;
 class Element {
  children=[]; dataset={}; classList={add(){},remove(){},toggle(){}};
  setAttribute(){} focus(){focus=this}
  append(...els){this.children.push(...els)}
  replaceChildren(...els){this.children=els}
  showModal(){this.open=true} close(){this.open=false}
  set innerHTML(value){this.children=Array.from(value.matchAll(/<button/g),()=>new Element())}
  querySelector(k){return this[k]??=new Element()}
 }
 const document={body:new Element(),createElement:()=>new Element(),querySelector:()=>new Element(),
  getElementById(id){if(!nodes.has(id))nodes.set(id,new Element());return nodes.get(id)}};
 const ctx=vm.createContext({document,structuredClone,performance,addEventListener(k,f){listeners[k]=f}});
 ctx.window=ctx;
 const run=code=>vm.runInContext(code,ctx);
 let patched=game;
 for(const [file,from,to] of require('./rules.json'))if(file==='game.js')patched=patched.replace(from,()=>to);
 run(patched.match(/function enterJobRoute\(job\)\{[^]*?\n\}/)[0]);
 const confirm=ui.match(/\$\('confirmJob'\)\.onclick=.*?;};/)[0];
 for(const content of [base('jobs-data.js'),read('dist/gear/model.js'),read('dist/gear/ledger.js'),setup,
  jobs.slice(0,jobs.indexOf('function useJobSlot')),game.match(/function nearbyMentor\(\)\{[^]*?\n\}/)[0],
  confirm,read('dist/events/trial.js')])run(content);
 for(const name of ['talk','renderQuestBoard','fieldQuestReady','claimFieldQuest','beginFieldQuest','keyboardControl','controlOnKey','changeEquipment']){
  const src=name==='changeEquipment'?jobs:patched;
  const start=src.indexOf('function '+name+'(');assert(start>=0);
  run(src.slice(start,src.indexOf('\n}',start)+2));
 }
 const sheet=document.body.children[1];
 function key(code,repeat=false){
  let blocked=false;
  listeners.keydown({type:'keydown',code,repeat,stopImmediatePropagation(){},preventDefault(){blocked=true}});
  if(!blocked&&code==='Enter'&&sheet.open)focus.onclick();
 }
 function ask(id){run('consult("'+id+'")');document.getElementById('confirmJob').onclick();assert.ok(sheet.open)}
 return {run,key,ask,sheet,buttons:()=>sheet.children.at(-1).children};
}
test('Trial records hits across switches and reset, restores the original hero, and completes once',()=>{
 const {run,key,sheet}=fixture(),snapshot=run('JSON.stringify(p)');
 run('StoryTrial.open()');
 for(const [i,id] of ['warrior','mage','archer','fighter'].entries()){
  key('Digit'+(i+1));assert.equal(run('p.job'),id);assert.equal(run('activeCharacterSlot'),null);
  run('StoryTrial.contact();StoryTrial.frame()');
 }
 key('KeyR');key('Enter');key('Enter',true);
 assert.equal(run('Story.paused'),true);
 const cards=sheet.children.find(x=>x.className==='lp-grid').children;
 assert.equal(cards.length,4);
 for(const card of cards)assert.match(card.children.at(-1).textContent,/1회/);
 key('Digit2');assert.equal(run('p.job'),'mage');key('Enter');key('Escape');
 assert.equal(run('Story.paused'),false);key('Escape');
 assert.equal(run('JSON.stringify(p)'),snapshot);assert.equal(run('completed'),0);
 run('StoryTrial.open()');key('Enter');key('Enter');key('Enter');
 assert.equal(run('completed'),1);assert.equal(run('activeCharacterSlot'),2);
});
test('Mentor supports cancellation and returning to Leon, and rejects slot changes',()=>{
 const {run,key,ask,buttons}=fixture();
 ask('mage');key('Enter',true);key('Enter');assert.equal(run('!!p.job'),false);
 ask('mage');key('Escape');assert.equal(run('menuOpen'),'mentor');
 ask('mage');buttons()[1].onclick();assert.equal(run('p.map'),102);
 ask('fighter');run('activeCharacterSlot=3');buttons()[2].onclick();
 assert.equal(run('!!p.job'),false);assert.equal(run('saves'),0);
});
test('Each first job requires explicit confirmation and saves once',()=>{
 const {run,ask,buttons}=fixture();
 for(const id of ['warrior','mage','archer','fighter']){
  ask(id);const before=run('saves'),confirm=buttons()[2];
  confirm.onclick();confirm.onclick();
  assert.equal(run('p.job'),id);assert.equal(run('saves'),before+1);assert.equal(run('menuOpen'),null);
 }
});
test('Statues select the correct skill pair and restore the hero without issuing quest credit',()=>{
 const {run,key}=fixture();
 run("p.level=10;p.story={id:'gate',status:'done'};p.map=JOB_GATE;p.x=725;StoryTrial.interact()");
 assert(!run('StoryTrial.active()'));
 for(const [i,id] of ['warrior','mage','archer','fighter'].entries()){
  run('p.x=SkyTrial.hallStones['+i+']');
  const before=run('JSON.stringify(p)');
  run('StoryTrial.interact()');
  assert.equal(run('p.job'),id);assert.equal(run('activeCharacterSlot'),null);
  assert(run('JOBS[p.job].skills.filter((_,n)=>n===0||n===2).every(k=>p.jobSkills[k]===1)'));
  key('KeyA');key('KeyS');
  assert(run('casts.at(-2)===JOBS[p.job].skills[0]&&casts.at(-1)===JOBS[p.job].skills[2]'));
  if(i%2)key('Escape');else{key('Enter');key('Enter')}
  assert.equal(run('JSON.stringify(p)'),before);assert.equal(run('completed'),0);
  assert.equal(run('activeCharacterSlot'),2);
 }
});
test('Leon greets once, accepts a different choice each visit and never assigns a job',()=>{
 const {run,key,sheet,buttons}=fixture();
 run('p.level=10;p.map=102;p.x=220;MAPS[102].greet=true;StoryTrial.welcome()');
 assert(sheet.open);key('Escape');run('StoryTrial.welcome()');assert(!sheet.open);
 assert.equal(run('Story.paused'),false);
 for(const [i,id] of ['warrior','mage','archer','fighter'].entries()){
  run('p.map=102;StoryTrial.interact()');
  sheet.children.find(x=>x.className==='lp-grid').children[i].onclick();
  assert.equal(run('p.map'),run('ROUTES.'+id));assert(!run('p.job'));assert(!run('menuOpen'));
 }
 run('p.map=102;StoryTrial.interact()');buttons()[0].onclick();assert.equal(run('p.map'),101);
});
test('A returning adventurer cannot use a trial to overwrite their chosen job',()=>{
 const {run,sheet}=fixture();
 run("p.level=10;p.job='mage';p.map=JOB_GATE;p.x=290;StoryTrial.interact()");
 assert(!run('StoryTrial.active()'));
 run('p.map=102;p.x=220;StoryTrial.interact()');
 const cards=sheet.children.find(x=>x.className==='lp-grid').children;
 assert.equal(cards.length,1);cards[0].onclick();
 assert.equal(run('p.map'),run('ROUTES.mage'));assert.equal(run('p.job'),'mage');
});
function fieldFixture(id){
 const f=fixture(),{run,ask,buttons}=f;
 run(`
 const ROUTE_FIELDS={warrior:[10],mage:[11],archer:[12],fighter:[13]},KING_LOBBY=500;
 const SKILLS={},isBreaker=()=>false,isWildcard=()=>false,isQiMaster=()=>false,isSafeMap=()=>!!MAPS[p.map].room,learnedQuickSkill=()=>{},gainXP=n=>p.xp+=n;
 let inventoryTab='기타';
 Object.assign(bindings,{inventory:'KeyI',skills:'KeyK',talk:'Space',dropThrough:'ArrowDown',job1:'KeyB'});
 for(const [job,[index]] of Object.entries(ROUTE_FIELDS))
  MAPS[index]={job,name:'수련장',scenery:{name:'훈련관'},goal:6,reward:220,mob:'표적'};
 `);
 ask(id);run('Object.assign(p,{mapKills:[],questAccepted:[],rewards:[],directKeys:true,potions:0,xp:0})');
 buttons()[2].onclick();
 f.board=()=>run("StoryTrial.firstBoard()&&$('questText').textContent");
 f.enter=()=>run('p.map=ROUTE_FIELDS[p.job][0];p.x=350');
 return f;
}
for(const id of ['warrior','mage','archer','fighter'])test(id+' first lesson follows manual equipment, SP, key, hunt and single claim',()=>{
 const {run,board,buttons,enter,key}=fieldFixture(id);
 const first=run('JOBS[p.job].skills[0]');
 if(id!=='fighter'){
  assert.match(board(),/인벤토리/);
  assert(run("menuOpen='inventory';changeEquipment('weapon',Object.keys(currentWeapons())[0])"));
  run('closeMenu()');
 }
 assert.match(board(),/1 SP 투자/);assert.equal(run('jobPoints()'),1);
 assert(run("menuOpen='skills';learnJobSkill('"+first+"')"));run('closeMenu()');
 assert.equal(run('jobPoints()'),0);assert.match(board(),/B · /);
 run('bindings.job1=null');assert.match(board(),/단축키 배치/);
 run("bindings.job1='KeyU'");assert.match(board(),/U · /);
 enter();assert.match(board(),/훈련관/);assert(run('StoryTrial.firstTalk()'));key('Escape');
 assert(!run('p.questAccepted[p.map]'));run('StoryTrial.firstTalk()');buttons().at(-1).onclick();
 assert(run('p.questAccepted[p.map]'));assert.match(board(),/6마리/);
 run('p.mapKills[p.map]=5;p=JSON.parse(JSON.stringify(p))');assert.match(board(),/6마리/);
 run('p.mapKills[p.map]++');assert.match(board(),/훈련관/);
 run('StoryTrial.firstTalk()');key('Escape');assert.equal(run('p.xp'),0);
 run('StoryTrial.firstTalk()');const claim=buttons().at(-1);claim.onclick();claim.onclick();
 assert.equal(run('p.xp'),220);assert.equal(run('p.potions'),5);
 assert(run('p.rewards[p.map]'));assert(!run('StoryTrial.firstTalk()||claimFieldQuest()||StoryTrial.firstBoard()'));
});
test('First lesson opens the correct tab, rejects stale slots and ignores later jobs',()=>{
 const {run,enter,buttons}=fieldFixture('mage');enter();
 run('StoryTrial.firstTalk()');buttons()[1].onclick();assert(run("menuOpen==='inventory'&&inventoryTab==='장비'"));
 run("changeEquipment('weapon','staff');closeMenu();StoryTrial.firstTalk()");buttons()[1].onclick();
 assert(run("menuOpen==='skills'&&skillTab==='job'"));run('closeMenu();StoryTrial.firstTalk();activeCharacterSlot++');
 buttons().at(-1).onclick();assert(!run('p.questAccepted[p.map]'));
 run("p.secondJob='druid'");assert(!run('StoryTrial.firstBoard()||StoryTrial.firstTalk()'));
});
test('Patched field dialogue and quest board use the normal interaction range and return to native dialogue after payment',()=>{
 const {run,enter,buttons,sheet}=fieldFixture('archer');enter();
 run(`const kingFight=null,nearRoadRecovery=()=>false,GIYU_TRAINING=600,KING_WELCOME=601,fieldNpcName=()=>'추적자';
 Story.here=()=>false;
 renderQuestBoard(MAPS[p.map]);p.x=501;talk()`);
 assert.equal(run("$('questTitle').textContent"),'고사리 사이로');assert(!sheet.open);
 run('p.x=350;talk()');assert(sheet.open);buttons().at(-1).onclick();
 run('p.mapKills[p.map]=6;talk()');assert(sheet.open);buttons().at(-1).onclick();
 run('talk()');assert.equal(run('menuOpen'),'villager');assert.equal(run('p.xp'),220);
});
test('chapter two at Bran waits for Leon, supports cancel and re-entry, then restores the original lesson',()=>{
 const {run,board,key,sheet}=fieldFixture('warrior');
 run(read('dist/events/job-chapters.js'));
 run(read('dist/events/stonewind.js'));
 run("const kingFight=false,nearRoadRecovery=()=>false,GIYU_TRAINING=999,KING_WELCOME=998;Story.control=()=> 'Space';Story.here=()=>false;p.story.chapter=1;p.story.history={};p.y=GROUND");
 assert(!run('LeafStonewind.current()'));
 run("p.story.history['windhaven:24']={xp:0};");
 assert.match(board(),/브란/);
 run('talk()');assert(sheet.open);key('Enter');key('Escape');
 assert(!sheet.open);assert(!run('p.story.stonewind'));
 run('talk();activeCharacterSlot++');key('Enter');assert(!sheet.open);assert(!run('p.story.stonewind'));
 run('activeCharacterSlot--;window.knocks=0;window.BranAudio={talk(){},strike(){window.knocks++}};talk()');
 key('Enter');key('Enter');assert.equal(run('window.knocks'),0);
 key('Enter');assert.equal(run('window.knocks'),1);
 for(let i=0;i<3;i++)key('Enter');
 assert.equal(run('window.knocks'),1);
 assert(!sheet.open);assert.equal(run('p.story.stonewind.index'),1);
 assert.match(board(),/인벤토리/);assert(!run('LeafStonewind.current()'));
 run('talk()');assert.equal(run('menuOpen'),'mentor');
});
test('Sera lets the mage correct an inference and releases the room to the original lesson',()=>{
 const {run,board,key,sheet,buttons}=fieldFixture('mage');
 for(const file of ['job-chapters','stonewind','stillwater'])run(read('dist/events/'+file+'.js'));
 run("const kingFight=false,nearRoadRecovery=()=>false,GIYU_TRAINING=999,KING_WELCOME=998;Story.control=()=> 'Space';Story.here=()=>false;p.story.chapter=1;p.story.history={'windhaven:24':{}};p.y=GROUND");
 assert.match(board(),/세라/);run('const pages=[],MentorRooms={lesson(s,i){pages.push(i)},setCandle(i){pages.push(i)}}');
 run('talk()');key('Enter');key('Enter');
 buttons()[2].onclick();assert(sheet.children.some(x=>x.textContent?.includes('심지')));
 assert(!run('p.story.stillwater'));key('Escape');assert.equal(run('pages.join()'),'0,1,2,2,-1');
 run('talk()');key('Enter');key('Enter');buttons()[4].onclick();
 assert(sheet.children.some(x=>x.textContent?.includes('뜨겁다고')));
 buttons()[3].onclick();key('Enter');key('Enter');key('Enter');
 assert(!sheet.open);assert.equal(run('p.story.stillwater.index'),1);
 assert(!run('p.story.stonewind'));assert.match(board(),/인벤토리/);
 run('talk()');assert.equal(run('menuOpen'),'mentor');
});
test('Rian orders tracks, corrects mistakes and hands off to the archer lesson without a second reward',()=>{
 const {run,board,key,sheet,buttons}=fieldFixture('archer');
 for(const file of ['job-chapters','stonewind','stillwater','pinewatch'])run(read('dist/events/'+file+'.js'));
 run("const kingFight=false,nearRoadRecovery=()=>false,GIYU_TRAINING=999,KING_WELCOME=998;Story.control=()=> 'Space';Story.here=()=>false;p.story.chapter=1;p.story.history={'windhaven:24':{}};p.y=GROUND");
 const choose=label=>buttons().find(b=>b.textContent===label).onclick();
 const start=()=>{run('talk()');key('Enter');key('Enter')};
 run('const marks=[],MentorRooms={setCandle(){},tracks(sheet,count){marks.push(count)}}');
 assert.match(board(),/리안/);start();choose('장화 자국');choose('토끼 발');
 assert(sheet.children.some(x=>x.textContent?.includes('발밑')));
 assert.equal(run('marks.slice(-2).join()'),'1,1');
 assert(!buttons().some(b=>b.textContent==='장화 자국'));
 key('Escape');assert.equal(run('marks.at(-1)'),0);assert(!run('p.story.pinewatch'));
 start();run('activeCharacterSlot++');choose('장화 자국');assert(!sheet.open);
 run('activeCharacterSlot--');start();
 for(const label of ['장화 자국','솔잎','토끼 발'])choose(label);
 assert.equal(run('marks.slice(-3).join()'),'1,2,3');
 key('Enter');key('Enter');key('Enter');
 assert(!sheet.open);assert.equal(run('p.story.pinewatch.index'),1);
 assert(!run('p.story.stonewind||p.story.stillwater'));assert.match(board(),/인벤토리/);
 assert.equal(run('StoryTrial.firstLesson("archer")[0]'),'고사리 사이로');
 run('talk()');assert.equal(run('menuOpen'),'mentor');
});
test('Dan accepts a repeated step, keeps correct steps after a mistake and resumes the fighter skill lesson',()=>{
 const {run,board,key,sheet,buttons}=fieldFixture('fighter');
 for(const file of ['job-chapters','stonewind','stillwater','pinewatch','emberstep'])run(read('dist/events/'+file+'.js'));
 run("const kingFight=false,nearRoadRecovery=()=>false,GIYU_TRAINING=999,KING_WELCOME=998;Story.control=()=> 'Space';Story.here=()=>false;p.story.chapter=1;p.story.history={'windhaven:24':{}};p.y=GROUND");
 const choose=label=>buttons().find(b=>b.textContent===label).onclick();
 const start=()=>{run('talk()');key('Enter');key('Enter')};
 assert.match(board(),/단의 손바닥/);start();choose('전진');choose('멈춤');
 assert(sheet.children.some(x=>x.textContent?.includes('거리')));
 assert(sheet.children.some(x=>x.children.some(y=>y.textContent?.includes('1 / 4'))));
 key('Escape');assert(!run('p.story.emberstep'));
 start();run('activeCharacterSlot++');choose('전진');assert(!sheet.open);
 run('activeCharacterSlot--');start();
 for(const label of ['전진','후퇴','전진','멈춤'])choose(label);
 key('Enter');key('Enter');key('Enter');
 assert(!sheet.open);assert.equal(run('p.story.emberstep.index'),1);
 assert(!run('p.story.stonewind||p.story.stillwater||p.story.pinewatch'));assert.match(board(),/1 SP 투자/);
 assert.equal(run('StoryTrial.firstLesson("fighter")[0]'),'발끝에서 시작하는 주먹');
 run('talk()');assert.equal(run('menuOpen'),'mentor');
});
test('Leon hands off only after Stonewind, cancels safely and returns to mentor travel',()=>{
 const {run,board,key,sheet,buttons}=fieldFixture('warrior');
 for(const file of ['job-chapters','stonewind','ashgate'])run(read('dist/events/'+file+'.js'));
 run(`Story.control=()=> 'Space';p.level=15;p.map=102;p.x=350;p.y=GROUND;
 p.story.chapter=1;p.story.history={'windhaven:24':{}};p.rewards[10]=true;
 p.story.stonewind={version:1,index:26,count:0,seen:[],items:{clasp:1},
 receipts:Object.fromEntries(LeafStonewind.plan().rows.map(q=>[q.id,q.reward]))};`);
 assert.match(board(),/고리/);
 run('StoryTrial.interact()');buttons().find(b=>b.textContent==='교관에게 이동').onclick();
 assert(sheet.children.some(x=>x.className==='lp-grid'));key('Escape');assert(!run('p.story.ashgate'));
 run('StoryTrial.interact()');key('Enter');key('Enter');buttons().at(-1).onclick();
 key('Escape');assert(!run('p.story.ashgate'));
 run('StoryTrial.interact()');key('Enter');key('Enter');buttons().at(-1).onclick();
 key('Enter');key('Enter');
 assert(!sheet.open);assert.equal(run('p.story.ashgate.decision'),'order');
 run('StoryTrial.interact()');assert(sheet.children.some(x=>x.className==='lp-grid'));
});

test('Leon hands off only after Stillwater, cancels safely and returns to mentor travel',()=>{
 const {run,board,key,sheet,buttons}=fieldFixture('mage');
 for(const file of ['job-chapters','stonewind','stillwater','ashgate','wordfall'])run(read('dist/events/'+file+'.js'));
 run(`Story.control=()=> 'Space';p.level=15;p.map=102;p.x=350;p.y=GROUND;
 p.story.chapter=1;p.story.history={'windhaven:24':{}};p.rewards[10]=true;
 p.story.stillwater={version:1,index:26,count:0,seen:[],items:{night_glass:1},
 receipts:Object.fromEntries(LeafStillwater.plan().rows.map(q=>[q.id,q.reward]))};`);
 assert.match(board(),/새벽/);assert(!run('LeafAshgate.current()'));
 run('StoryTrial.interact()');buttons().find(b=>b.textContent==='교관에게 이동').onclick();
 assert(sheet.children.some(x=>x.className==='lp-grid'));key('Escape');assert(!run('p.story.wordfall'));
 run('StoryTrial.interact()');key('Enter');key('Enter');buttons().at(-1).onclick();
 key('Escape');assert(!run('p.story.wordfall'));
 run('StoryTrial.interact()');key('Enter');key('Enter');buttons().at(-1).onclick();
 key('Enter');key('Enter');
 assert(!sheet.open);assert.equal(run('p.story.wordfall.decision'),'sound');
 run('StoryTrial.interact()');assert(sheet.children.some(x=>x.className==='lp-grid'));
});
// Exercise the real lookout dialogue UI without binding absent fields.
for(const [job,path,items] of [
 ['warrior',['stonewind','ashgate','frostkeep','dawnwall'],['clasp','north_writ','gate_key']],
 ['mage',['stillwater','wordfall','unbound','vowelspring'],['night_glass','void_type','first_breath']],
 ['archer',['pinewatch','reedveil','saltflight','nightpine'],['black_fletching','salt_ring','blind_chart']],
 ['fighter',['emberstep','tidebreak','cinderpit','openhand'],['clapper_piece','pair_mould','red_towel']]
])test(job+' II–IV · cancel, choose, resume travel, final report',()=>{
 const {run,key,sheet,buttons}=fieldFixture(job);
 for(const file of ['job-chapters','expeditions',...path])run(read('dist/events/'+file+'.js'));
 run(`Story.control=()=> 'Space';p.level=30;p.map=102;p.x=350;p.y=GROUND;
 p.story.chapter=1;p.story.history={'windhaven:24':{}};p.rewards[ROUTE_FIELDS[p.job][0]]=true;`);
 const api=name=>'Leaf'+name[0].toUpperCase()+name.slice(1);
 for(const [i,item] of items.entries()){
  const prior=path[i],next=path[i+1];
  run(`p.story.${prior}={version:1,index:26,count:0,seen:[],items:{${item}:1},
   receipts:Object.fromEntries(${api(prior)}.plan().rows.map(q=>[q.id,q.reward]))};`);
  const start=()=>{run('StoryTrial.interact()');key('Enter');key('Enter');buttons().at(-1).onclick()};
  start();key('Escape');assert(!run('p.story.'+next));
  start();key('Enter');key('Enter');assert(!sheet.open);
  assert.equal(run('p.story.'+next+'.decision'),run(api(next)+'.plan().rows[0].decision.options[1].id'));
  run('StoryTrial.interact()');assert(sheet.children.some(x=>x.className==='lp-grid'));key('Escape');
 }
 const end=path[3],a=api(end);
 run(`Object.assign(p.story.${end},{index:25,receipts:Object.fromEntries(${a}.plan().rows.slice(0,25).map(q=>[q.id,q.reward]))});
 const zones={};for(const storyId of Object.keys(${a}.plan().places).slice(1))zones[storyId]=MAPS.push({storyId})-1;
 ${a}.bind({index:id=>zones[id],near:()=>false});StoryTrial.interact()`);
 assert(sheet.open);for(let i=0;i<5;i++)key('Enter');
 assert(!sheet.open);assert(run(a+'.completed()'));
});
