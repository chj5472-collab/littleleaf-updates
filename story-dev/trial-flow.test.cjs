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
const custom={gender:"male"},$=id=>document.getElementById(id),JOB_GATE=101,PORTAL_X=430,GROUND=574,keys=new Set();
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
 function ask(id){run('consult("'+id+'")');return document.getElementById('confirmJob')}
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
// The old mentor dialog has been replaced with Leon's ticket selection.
function tickets(){
 const f=fixture(),chapter=read('dist/events/chapter.js');
 f.run(`
  Object.assign(p,{hp:120,level:10,x:350});
  const reports=[],current=()=>({id:'hall',status:'ready'}),place=()=>'windhaven',marker=()=>350,
   StoryDialogue={open(q,mode,done){done()}},
   api={paths:Object.fromEntries(Object.keys(ROUTES).map(name=>[name,{name,town:name,style:name}])),
    report(...args){reports.push(args);return true}};
 `);
 f.run(chapter.slice(chapter.indexOf('function statueLines('),chapter.indexOf('function trainingLines(')));
 f.select=()=>{assert(f.run("statueTalk('leon')"));assert(f.sheet.open);return f.sheet.children.find(x=>x.className?.includes('lp-destinations')).children};
 return f;
}
test('Ticket selection supports cancellation and returning to Leon, and rejects slot changes',()=>{
 const {run,key,select,buttons}=tickets();
 select();key('Escape');assert(!run('Story.paused'));assert.equal(run('reports.length'),0);
 select();buttons()[0].onclick();assert(!run('Story.paused'));
 const choices=select();run('activeCharacterSlot=3');choices[3].onclick();
 assert.equal(run('reports.length'),0);assert.equal(run('!!p.job'),false);assert.equal(run('saves'),0);
});
test('Each first job requires explicit confirmation and saves once',()=>{
 const {run,ask,buttons}=fixture();
 for(const id of ['warrior','mage','archer','fighter']){
  const confirm=ask(id),before=run('saves');assert(!run('p.job'));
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
test('Leon issues exactly the selected ticket, once, without assigning a job',()=>{
 for(const [i,id] of ['warrior','mage','archer','fighter'].entries()){
  const {run,select}=tickets(),cards=select();
  assert.equal(cards.length,4);assert.equal(cards[i].children[0].src,'assets/job-cards/'+id+'-male.webp');
  cards[i].onclick();cards[i].onclick();
  assert.deepEqual(JSON.parse(run('JSON.stringify(reports)')),[[2,'hall','leon',id]]);
  assert(!run('p.job'));assert(!run('Story.paused'));
 }
});
test('A returning adventurer cannot use a trial to overwrite their chosen job',()=>{
 const {run,sheet}=fixture();
 run("p.level=10;p.job='mage';p.map=JOB_GATE;p.x=290;StoryTrial.interact()");
 assert(!run('StoryTrial.active()'));
 run('p.map=102;p.x=220;StoryTrial.interact()');
 run("StoryTrial.choosePath({},()=>{throw Error('cannot change class')})");
 assert(!sheet.open);assert.equal(run('p.map'),102);assert.equal(run('p.job'),'mage');
});
function fieldFixture(id){
 const f=fixture(),{run,ask,buttons}=f;
 run(`
 const ROUTE_FIELDS={warrior:[10],mage:[11],archer:[12],fighter:[13]},KING_LOBBY=500;
 const SKILLS={},isBreaker=()=>false,isWildcard=()=>false,isQiMaster=()=>false,isSafeMap=()=>!!MAPS[p.map].room,learnedQuickSkill=()=>{},gainXP=n=>p.xp+=n;
 let inventoryTab='기타';
 Object.assign(bindings,{inventory:'KeyI',skills:'KeyK',talk:'Space',dropThrough:'ArrowDown',job1:'KeyB'});
 for(const [job,[index]] of Object.entries(ROUTE_FIELDS))
  MAPS[index]={job,name:'수련장',scenery:{name:'훈련관'},goal:5,reward:370,mob:'표적'};
 `);
 const confirm=ask(id);run('Object.assign(p,{mapKills:[],questAccepted:[],rewards:[],directKeys:true,potions:0,xp:0})');
 confirm.onclick();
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
 assert(run('p.questAccepted[p.map]'));assert.match(board(),/5마리/);
 run('p.mapKills[p.map]=4;p=JSON.parse(JSON.stringify(p))');assert.match(board(),/5마리/);
 run('p.mapKills[p.map]++');assert.match(board(),/훈련관/);
 run('StoryTrial.firstTalk()');key('Escape');assert.equal(run('p.xp'),0);
 run('StoryTrial.firstTalk()');const claim=buttons().at(-1);claim.onclick();claim.onclick();
 assert.equal(run('p.xp'),370);assert.equal(run('p.potions'),5);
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
 run('talk()');assert.equal(run('menuOpen'),'villager');assert.equal(run('p.xp'),370);
});
for(const job of ['warrior','mage','archer','fighter'])test(job+' keeps field data without restarting removed chapters',()=>{
 const {run}=fieldFixture(job);
 const scripts=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2].split('events/job-chapters.js')[1];
 run(read('dist/events/job-chapters.js'));
 run("p.story.chapter=1;p.story.history={'windhaven:24':{xp:0}}");
 let fields=0;
 for(const [,name] of scripts.matchAll(/events\/(\w+)\.js/g)){
  run(read('dist/events/'+name+'.js'));
  if(name==='expeditions')continue;
  const api='Leaf'+name[0].toUpperCase()+name.slice(1);
  assert.equal(run(api+'.current()'),undefined);
  assert.equal(run(api+'.plan().rows.length'),0);
  assert(run('Object.keys('+api+'.plan().enemies).length')>0);
  fields++;
 }
 assert.equal(fields,16);
 assert.equal(run('LeafJobChapters.active()'),null);
});
test('Hall hits commit to the restored slot and Leon allows cancelling the ticket choice',()=>{
 const {run,key,sheet}=fixture();
 run(`p.level=10;p.story={chapter:1};p.map=JOB_GATE;p.x=290;
 const hits=[],paths=Object.fromEntries(Object.keys(ROUTES).map(name=>[name,{name,town:name,style:name}]));
 window.LeafWindhaven={trialId:'hall'};
 window.LeafChapter={current:()=>({id:'hall',objectives:[{count:0},{count:0},{count:0},{count:0}]}),
  record:(type,key)=>hits.push([type,key,activeCharacterSlot])};
 let chosen='';StoryTrial.interact();StoryTrial.contact();StoryTrial.contact()`);
 key('Digit2');key('Digit3');run('StoryTrial.contact()');
 assert.equal(run('hits.length'),0);key('Escape');
 assert.equal(run('JSON.stringify(hits)'),JSON.stringify([['trial','warrior',2],['trial','archer',2]]));
 const select=()=>run('StoryTrial.choosePath(paths,k=>chosen=k)');
 select();assert(sheet.open);key('Escape');assert.equal(run('chosen'),'');assert(!run('Story.paused'));
 select();sheet.children.find(x=>x.className?.includes('lp-destinations')).children[3].onclick();
 assert.equal(run('chosen'),'fighter');assert(!run('Story.paused'));assert(!run('p.job'));
});
