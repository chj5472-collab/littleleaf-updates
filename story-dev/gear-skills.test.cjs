'use strict';
// Exercise the shipped card and keyboard functions, the lesson wrapper, and the development overlay.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const base=file=>read('../overlay/dist/'+file);
function patched(file){
 let body=base(file);
 for(const [name,from,to] of require('./rules.json'))if(name===file){
  assert.equal(body.split(from).length,2,from.slice(0,60));body=body.replace(from,()=>to);
 }
 return body;
}
function slice(s,a,b){
 const start=s.indexOf(a),end=s.indexOf(b,start+1);
 assert(start>=0&&end>start,a);return s.slice(start,end);
}
const game=patched('game.js'),ui=base('ui.js'),skills=read('dist/gear/skills.js');
class N {
 constructor(tag,cls=''){
  this.tag=tag;this.className=cls;this.children=[];this.dataset={};this.events={};this.style={setProperty(k,v){this[k]=v}};
  this.classList={remove:(...names)=>names.forEach(n=>this.classList.toggle(n,false)),contains:s=>this.className.split(' ').includes(s),add:s=>this.className+=' '+s,
   toggle:(s,v)=>{this.className=this.className.split(' ').filter(c=>c!==s).join(' ');if(v)this.classList.add(s)}};
 }
 get firstChild(){return this.children[0]}
 get lastChild(){return this.children.at(-1)}
 getBoundingClientRect(){return {left:300,width:44,height:44,top:this.tag==='button'?380:150,bottom:this.tag==='button'?424:194}}
 querySelectorAll(sel){return [...(this.classList.contains(sel.slice(1))?[this]:[]),...this.children.flatMap(n=>n.querySelectorAll(sel))]}
 get isConnected(){return this.tag==='body'||!!this.parentNode?.isConnected}
 set textContent(v){this.replaceChildren();this.text=String(v)}
 get textContent(){return (this.text||'')+this.children.map(x=>x.textContent).join('')}
 set innerHTML(html){
  if(html.includes('<kbd>')){this.append(...['span','kbd','strong','b'].map(tag=>new N(tag)));return}
  if(html.includes('<svg')){this.append(new N('span'),new N('svg'));return}
  const image=new N('img'),wrap=new N('div'),name=new N('h3');
  image.src=html.match(/src="([^"]+)"/)[1];name.textContent=html.match(/<h3>([^<]+)/)[1];
  name.append(new N('span','rank-label'));wrap.append(name,new N('div','skill-meta'));
  this.append(image,wrap,new N('button','invest-button'));
 }
 setAttribute(k,v){this[k]=v}
 getAttribute(k){return this[k]}
 append(...nodes){for(const n of nodes){n.remove();n.parentNode=this;this.children.push(n)}}
 replaceChildren(...nodes){this.text='';for(const n of this.children)n.parentNode=null;this.children=[];this.append(...nodes)}
 before(n){this.insert(n,0)}
 after(n){this.insert(n,1)}
 insert(n,offset){n.parentNode=this.parentNode;const a=this.parentNode.children;a.splice(a.indexOf(this)+offset,0,n)}
 remove(){if(this.parentNode){const a=this.parentNode.children;a.splice(a.indexOf(this),1);this.parentNode=null}}
 contains(n){return n===this||this.children.some(x=>x.contains(n))}
 find(fn){if(fn(this))return this;for(const n of this.children){const f=n.find(fn);if(f)return f}}
 querySelector(sel){return this.find(n=>sel[0]==='.'?n.classList.contains(sel.slice(1)):n.tag===sel)}
 addEventListener(k,fn){(this.events[k]??=[]).push(fn)}
 scrollIntoView(){this.scrolled=true}
 click(detail=0){
  if(this.disabled)return;
  const e={target:this,detail,preventDefault(){},stopImmediatePropagation(){this.stop=true}};
  for(let n=this;n&&!e.stop;n=n.parentNode){
   for(const fn of n.events.click||[])fn(e);
   if(!e.stop)n.onclick?.(e);
  }
 }
}
function setup(){
 const body=new N('body'),add=(id,parent=body)=>{const n=new N('div');n.id=id;parent.append(n);return n};
 const $=id=>body.find(n=>n.id===id),panel=add('skillsPanel'),dock=add('skillQuickDock',panel);
 add('bindingRows',dock);add('skillCards',add('adventurerPane',panel));add('jobCards',add('jobLearned',add('jobPane',panel)));
 for(const id of ['tabAdventurer','tabJob','tabQigong','jobSpLabel','jobSpNote','jobChoice','jobLevelLabel',
   'jobSpCount','equipmentInfo','skillCharacterLevel','spCount'])add(id);
 for(const id of ['rock','skill','highJump'])add(id).append(new N('img'));
 const p={level:2,skills:{punch:0,rock:0,highJump:0},job:null,jobSkills:{},equipment:{},story:{},directKeys:true,hp:100,mp:50};
 const c=vm.createContext({$,p,document:{createElement:t=>new N(t),createTextNode:text=>{const n=new N('#');n.textContent=text;return n}},
  started:true,menuOpen:null,activeCharacterSlot:0,addEventListener:(k,fn)=>body.addEventListener(k,fn),matchMedia:()=>({matches:c.small}),power:20,
  openMenu(type){c.menuOpen=type;c.refreshMenus()},save(){c.writes++},writes:0,learnedQuickSkill:id=>c.learned=id,
  hud(){},clearHeldInputs(){},quickButtons:[],quickConfig:{slots:[]},renderExtraSlots(){},updateExtraSlots(){},bindings:{rock:'KeyR'},DEFAULT_BINDINGS:{rock:'KeyR',punch:null},validKey:()=>true,
  ACTION_NAMES:{rock:'돌 던지기'},SLOT_IDS:{rock:'rock',punch:'skill',highJump:'highJump'}});
 c.window=c;const run=s=>vm.runInContext(s,c);
 run(base('jobs-data.js'));
 for(const name of ['isQiMaster','isWildcard','isBreaker'])run(base('fighter.js').split('\n').find(l=>l.startsWith('function '+name+'(')));
 run(slice(base('water.js'),'const WATER_SCALING=','function updateWaterWheel'));
 run('basicPower=()=>power;maxHP=()=>100;function maxMP(){return 50}');
 run(slice(game,'const SKILLS=','const MENU_ACTIONS='));
 run(slice(game,'const needsRock=','let bindings='));
 run(slice(game,'const skillPoints=','const keys=new Set()'));
 run(base('jobs.js').split('\n').find(l=>l.startsWith('function learnJobSkill(')));
 run(slice(ui,'let selectedQuickSkill=null','function resetQuickbarView()'));
 run(slice(ui,'function refreshMenus()','function updateQuickbar()'));
 run(slice(ui,'function jobSkillIcon(','function updateJobSlots('));
 run(slice(ui,"for(const [id,def] of Object.entries(SKILLS)){const card=","$('openSkills').onclick"));
 const lessons=read('dist/events/lessons.js');run('(()=>{'+lessons.slice(lessons.indexOf('const open=openMenu;')));
 run(skills);c.openMenu('skills');
 const get=cls=>panel.querySelector('.ls-'+cls),tab=name=>c.showSkillTab(name);
 return {p,c,$,run,get,tab,panel,body};
}
test('the development rules load the skill book once after the installed UI and story lesson',()=>{
 const html=patched('index.html');
 for(const file of ['gear/skills.css','gear/skills.js'])assert.equal(html.split(file).length,2);
 assert(html.indexOf('ui.js?')<html.indexOf('events/lessons.js'));
 assert(html.indexOf('events/lessons.js')<html.indexOf('gear/skills.js'));
 for(const id of ['skillCards','jobCards','skillQuickDock','skillsPanel'])assert(html.includes('id="'+id+'"'));
 assert(!/localStorage|\.save\(|learn(Job)?Skill\(/.test(skills));
});
test('stone lesson selects the original rock card, enforces reserved SP and spends through the native button',()=>{
 const {p,c,$,get,tab}=setup();
 p.story={id:'stone',status:'active'};tab('job');c.openMenu('skills');
 assert($('card-rock').scrolled);assert.equal($('card-rock').dataset.chosen,'true');
 assert.equal(get('filter').disabled,true);assert($('card-punch').querySelector('button').disabled);
 $('card-punch').querySelector('h3').click();assert(get('learn').disabled);assert.match(get('hint').textContent,/돌 던지기/);
 $('card-rock').querySelector('h3').click();assert.match(get('next').textContent,/피해 20.0/);
 const old=get('learn');old.click();old.click();
 assert.equal(c.writes,1);assert.equal(p.skills.rock,1);assert.equal(c.learned,'rock');
 assert.equal($('spCount').textContent,'0');assert(get('learn').disabled);
 assert.match(get('now').textContent,/공격력 100%/);assert.match(get('next').textContent,/공격력 120%/);
 assert.equal(get('next').querySelector('mark').textContent,'120');
});
test('the combat multiplier, equipment changes, high jump and mobile keyboard all use native state',()=>{
 const {c,p,$,get,run}=setup();p.level=9;c.small=true;
 run(game.split('\n').find(l=>l.startsWith('function damage(')));
 for(const id of ['rock','punch'])for(let rank=1;rank<=4;rank++){
  p.skills[id]=rank;c.power=22+rank;c.refreshMenus();$('card-'+id).querySelector('h3').click();
  assert(get('now').textContent.endsWith(run('damage("'+id+'")').toFixed(1)));
  assert.equal(!!get('next'),rank<4);
 }
 assert(get('detail').scrolled);
 $('card-highJump').querySelector('h3').click();assert.match(get('next').textContent,/높이/);
 assert.match(get('chips').textContent,/재사용 2초/);
 $('card-rock').querySelector('h3').click();assert.match(get('chips').textContent,/단축키 R/);
 const icon=$('card-rock').querySelector('img');assert.equal(typeof icon.onpointerdown,'function');
 get('bind').click();assert.equal(run('selectedQuickSkill'),'rock');assert($('skillQuickDock').scrolled);
 $('bindingRows').find(n=>n.dataset.code==='KeyT').click();assert.equal(c.bindings.rock,'KeyT');
 assert.equal(run('selectedQuickSkill'),null);assert.match(get('chips').textContent,/단축키 T/);assert.equal(c.writes,1);
});
test('each of the five jobs and fourteen advancements uses its existing icon, description and next rank',()=>{
 const {p,c,$,get,tab,run}=setup(),jobs=run('JOBS'),defs=run('JOB_SKILLS'),seen=new Set();
 p.level=60;let branches=0;
 for(const [job,data] of Object.entries(jobs)){
  p.job=job;
  for(const second of [null,...Object.keys(data.advancements)]){
   p.secondJob=second;p.jobSkills={};
   if(second)branches++;
   const ids=second?run('advancementSkills()'):data.skills;
   for(const id of ids)p.jobSkills[id]=1;
   const before=JSON.stringify(p);tab(second?'advancement':'job');
   assert.equal($('jobCards').children.length,ids.length);
   for(const id of ids){
    seen.add(id);const card=$('jobcard-'+id),def=defs[id];
    card.querySelector('h3').click();
    assert.equal(get('portrait').querySelector('img').src,'assets/'+(def.icon||id)+'.webp',id);
    const description=n=>def.desc(n)+(id==='druidRain'?' · 재사용 '+(18-n)+'초':'');
    assert.equal(get('now').querySelector('p').textContent,description(1),id);
    if(def.max>1)assert.equal(get('next').querySelector('p').textContent,description(2),id);
    else assert(!get('next'),id);
    if(def.max>2){
     const cap=get('cap');assert(!get('final'));cap.open=true;cap.ontoggle();cap.ontoggle();
     assert.equal(cap.children.length,2);assert.equal(get('final').querySelector('p').textContent,description(def.max),id);
    }else assert(!get('cap'));
    if(id==='spiralDash')assert.match(get('chips').textContent,/충전 5초/);
    assert.doesNotMatch(get('detail').textContent,/undefined|NaN|Infinity/);
    assert.equal(!!get('bind'),def.type==='active',id);
   }
   assert.equal(JSON.stringify(p),before);
  }
 }
 assert.equal(seen.size,133);assert.equal(branches,14);assert.equal(c.writes,0);
});
test('filtering, passive skills, free ranks and quest-only skills preserve the correct SP pool',()=>{
 const {p,c,$,get,run,tab}=setup();p.level=10;p.job='warrior';tab('job');
 get('filter').click();assert($('jobcard-vitality').hidden);assert(!$('jobcard-doubleAttack').hidden);
 $('jobcard-doubleAttack').querySelector('button').click(1);
 assert.equal(p.jobSkills.doubleAttack,1);assert.equal(run('jobPoints()'),0);assert(!$('jobcard-vitality').hidden);
 p.level=12;c.refreshMenus();$('jobcard-vitality').querySelector('h3').click();
 get('learn').click(2);assert.equal(c.writes,1);get('learn').click();
 assert.equal(run('jobPoints()'),1);assert.equal(get('bind'),undefined);
 p.level=50;p.secondJob='darkKnight';tab('advancement');$('jobcard-abyssJudgment').querySelector('h3').click();
 assert.match(get('hint').textContent,/퀘스트/);assert(get('learn').disabled);
 p.secondJob='paladin';tab('advancement');$('jobcard-archangel').querySelector('h3').click();
 assert.match(get('learn').textContent,/무료/);const balance=run('advancementPoints()');
 get('learn').click();assert.equal(run('advancementPoints()'),balance);
 assert.equal(p.jobSkills.archangel,1);assert.equal(get('next'),undefined);assert.equal(c.writes,3);
});
test('old controls cannot spend across a tab, slot, close or character switch and a missing icon keeps its label',()=>{
 const {p,c,$,get,tab}=setup();p.level=10;
 const first=get('learn');tab('job');first.click();assert(!get('detail'));
 tab('adventurer');const second=get('learn');c.activeCharacterSlot=1;second.click();
 c.refreshMenus();const third=get('learn');c.menuOpen=null;third.click();
 c.menuOpen='skills';c.p={...p,skills:{...p.skills}};third.click();c.refreshMenus();
 const card=$('card-rock'),icon=card.querySelector('img');
 icon.complete=true;icon.naturalWidth=0;icon.events.error[0]();assert(card.classList.contains('ls-missing'));
 assert.equal(card.dataset.initial,'돌');icon.naturalWidth=64;icon.events.load[0]();
 assert(!card.classList.contains('ls-missing'));assert.equal(c.writes,0);
 assert.equal(card.events.click.length,1);assert.equal(card.querySelector('button').events.click.length,1);
});
test('learning rock leaves the hotbar empty until manual placement, preserving later ranks',()=>{
 const {c,p,$,get,run}=setup();
 c.quickButtons=[{dataset:{code:'KeyZ'}},{dataset:{code:'KeyF'}}];
 c.LeafHotbar.begin();p.story.id='stone';p.story.status='active';
 c.bindings.basic='KeyZ';c.refreshMenus();get('learn').click();
 assert.equal(c.bindings.basic,'KeyZ');assert.equal(c.bindings.rock,null);
 assert.match(get('chips').textContent,/미지정/);assert.equal(c.LeafHotbar.needsSlot('rock'),true);
 get('bind').click();$('bindingRows').find(n=>n.dataset.code==='KeyF').click();
 assert.equal(c.bindings.rock,'KeyF');assert.equal(c.LeafHotbar.needsSlot('rock'),false);
 c.bindings.rock='KeyU';p.level=3;c.refreshMenus();
 $('card-rock').querySelector('button').click(1);assert.equal(c.bindings.rock,'KeyU');
 assert.equal(p.skills.rock,2);assert.equal(run('skillPoints()'),0);assert.equal(c.writes,3);
});
test('higher ranks show the correct level gates, resource upkeep and active versus passive states',()=>{
 const {c,p,$,get,tab}=setup();p.level=49;p.job='mage';p.secondJob='yokai';
 p.jobSkills.foxSummon=1;tab('advancement');
 $('jobcard-foxSummon').querySelector('h3').click();assert.match(get('chips').textContent,/초당 MP 10/);
 p.secondJob='druid';p.jobSkills={druidSun:1};tab('advancement');
 $('jobcard-druidSun').querySelector('h3').click();
 const gate=c.qiRequiredLevel('druidSun',2);
 p.level=gate-1;c.refreshMenus();assert(get('learn').disabled);
 assert(get('hint').textContent.includes('Lv.'+gate));p.level=gate;c.refreshMenus();
 assert(!get('learn').disabled);
 $('jobcard-druidBond').querySelector('h3').click();
 assert.doesNotMatch(get('chips').textContent,/재사용|MP|단축키/);
 assert(!get('bind'));assert.equal(c.writes,0);
});

test('desktop and mobile default to Z pickup and never auto-place punch or rock',()=>{
 for(const mobile of [false,true]){
  const {p,c,run,get}=setup();
  c.characterCreated=false;c.navigator={maxTouchPoints:mobile?1:0};
  run(slice(game,'const firstRowActions=','const jobSkillSets=')+
      'const jobControls=[];'+slice(game,'const DEFAULT_BINDINGS=','const needsRock='));
  const reset=()=>run('bindings={...DEFAULT_BINDINGS}');
  reset();run('restoreCharacterQuickbar()');
  c.LeafHotbar.begin();c.characterCreated=true;
  assert.equal(run('quickConfig.slots.length'),0);
  p.desktopQuickbar={slots:['rock','punch','highJump']};
  p.mobileQuickbar={slots:['rock','punch','highJump']};
  Object.assign(c.bindings,{rock:'KeyZ',punch:'KeyC',highJump:'KeyV'});
  p.story.hotbar.rock=true;
  run('restoreCharacterQuickbar()');
  for(const bar of [p.desktopQuickbar,p.mobileQuickbar])assert(!bar.slots.some(Boolean));
  for(const id of ['rock','punch','highJump'])assert.equal(c.bindings[id],null);
  reset();
  for(const code of ['KeyX','KeyH','KeyC','KeyV'])assert.equal(c.controlOnKey(code),null);
  p.story.id='stone';p.story.status='active';c.refreshMenus();get('learn').click();
  assert.equal(c.controlOnKey('KeyZ'),'pickup');assert.equal(c.bindings.rock,null);
  c.bindings.rock='KeyU';run('restoreCharacterQuickbar()');
  assert.equal(c.controlOnKey('KeyU'),'rock');
  reset();assert.equal(c.controlOnKey('KeyZ'),'pickup');assert.equal(c.bindings.rock,null);
  for(const code of ['KeyC','KeyV'])assert.equal(c.controlOnKey(code),null);
 }
});
test('settings home has no test button and retains normal navigation',()=>{
 const home=slice(patched('index.html'),'<nav id="settingsHome"','</nav>');
 assert.doesNotMatch(home,/<button[^>]*settingsTab-test|테스트/);
 for(const id of ['settingsTab-options','returnToSlots','settingsClose'])assert(home.includes('id="'+id+'"'));
});

test('unassigned job placeholders show as empty keys, real job icons still bind',()=>{
 const {p,c,run,$}=setup();
 c.bindings={job1:'KeyA',job5:'KeyG',job6:'KeyR',job8:'KeyT'};
 c.refreshMenus();
 for(const code of Object.values(c.bindings)){
  assert.equal(c.controlOnKey(code),null);
  assert.match($('bindingRows').find(n=>n.dataset.code===code).title,/빈 키/);
 }
 p.job='warrior';p.level=15;p.jobSkills[run('activeJobSkills()[0]')]=1;
 assert.equal(c.controlOnKey('KeyA'),'job1');
 assert(run("controlArt('job1').icon"));
});
test('high jump uses level 5 in the requirement, the card and the actual SP handler',()=>{
 const {p,c,$,get}=setup();c.LeafHotbar.begin();
 p.level=4;c.refreshMenus();const card=$('card-highJump');card.querySelector('h3').click();
 assert.match(card.querySelector('.skill-meta').textContent,/Lv\.5/);
 assert.match(get('hint').textContent,/Lv\.5/);assert(!c.learnSkill('highJump'));
 assert.equal(p.skills.highJump,0);assert.equal(c.bindings.highJump,null);
 p.level=5;c.refreshMenus();get('learn').click();
 assert.equal(p.skills.highJump,1);assert.equal(c.bindings.highJump,'KeyV');
 assert.equal(c.learnSkill('highJump'),false);
});
test('potion unlock, reset and one-time H migration respect assigned keys',()=>{
 const {c,p,run}=setup();
 c.characterCreated=true;c.navigator={maxTouchPoints:0};
 run(slice(game,'const firstRowActions=','const jobSkillSets=')+
      'const jobControls=[];'+slice(game,'const DEFAULT_BINDINGS=','const needsRock='));
 p.quickbarVersion=1;
 c.LeafHotbar.begin();assert.equal(c.bindings.potion,null);
 c.LeafHotbar.learn('potion');assert.equal(c.controlOnKey('Digit1'),'potion');
 run('bindings={...DEFAULT_BINDINGS}');assert.equal(c.controlOnKey('Digit1'),'potion');
 c.bindings={potion:'KeyH',quick7:'Digit1'};run('restoreCharacterQuickbar()');
 assert.equal(c.bindings.potion,'Digit1');
 run("swapBinding('potion','KeyH');restoreCharacterQuickbar()");assert.equal(c.bindings.potion,'KeyH');
 delete p.potionKeyVersion;c.bindings={potion:'KeyH',basic:'Digit1'};run('restoreCharacterQuickbar()');
 assert.equal(c.bindings.basic,'Digit1');assert.equal(c.bindings.potion,'KeyH');
 delete p.potionKeyVersion;c.bindings={potion:'KeyB'};run('restoreCharacterQuickbar()');
 assert.equal(c.bindings.potion,'KeyB');
});
test('punch stays unassigned and gives placement guidance after learning',()=>{
 const {c,p,$,get}=setup();
 c.LeafHotbar.begin();p.level=3;c.refreshMenus();
 $('card-punch').querySelector('h3').click();get('learn').click();
 assert.equal(p.skills.punch,1);assert.equal(c.bindings.punch,null);
 assert.match(get('place-tip').textContent,/퀵슬롯 배치/);
 get('bind').click();$('bindingRows').find(n=>n.dataset.code==='KeyC').click();
 assert.equal(c.bindings.punch,'KeyC');assert.equal(c.bindings.pickup,'KeyZ');
});

test('stone guide follows the training button, resumes on reopen and ends after a native drag',()=>{
 const {c,p,$,body,panel}=setup(),guide=c.LeafRockGuide;
 panel.getBoundingClientRect=()=>({top:60,bottom:680});
 const nav=new N('button');nav.id='openSkills';body.append(nav);
 let opened=false;
 Object.assign(c,{innerHeight:720,innerWidth:1280,Story:{paused:false},LeafWindows:{has:()=>opened},
  AbortController,addEventListener:(k,fn)=>{(events[k]??=[]).push(fn)},setTimeout:()=>{}});
 const events={};
 Object.assign(c.document,{body,querySelector:()=>null});
 c.bindings.rock=null;c.bindings.basic='KeyX';c.bindings.potion='Digit1';
 c.quickButtons=['Digit1','Digit3','KeyX','KeyC'].map(code=>({dataset:{code}}));
 c.menuOpen=null;guide.tick();assert(!$('rock-guide'));
 p.story={id:'stone',status:'active'};guide.tick();
 const overlay=$('rock-guide');
 assert(nav.classList.contains('rg-point'));assert.equal(overlay.dataset.step,'open');
 opened=true;c.openMenu('skills');guide.tick();
 const card=$('card-rock'),button=card.querySelector('button'),icon=card.querySelector('img');
 assert(button.classList.contains('rg-point'));assert(!nav.classList.contains('rg-point'));
 button.click();guide.tick();
 assert.equal(p.skills.rock,1);assert.equal(c.bindings.rock,null);
 assert.equal(overlay.firstChild.textContent,'퀵슬롯 배치를 눌러 주세요');
 const bind=panel.querySelector('.ls-bind');
 bind.getBoundingClientRect=()=>({left:910,width:180,height:40,top:622,bottom:662});
 guide.tick();
 assert.equal(overlay.lastChild.style.left,'984px');assert.equal(overlay.lastChild.style.top,'575px');
 assert(bind.classList.contains('rg-point'));assert(!panel.classList.contains('rg-drag'));assert(overlay.lastChild.classList.contains('rg-up'));
 opened=false;c.menuOpen=null;guide.tick();assert.equal(overlay.dataset.step,'open');
 opened=true;c.openMenu('skills');guide.tick();
 const goal=$('bindingRows').find(n=>n.dataset.code==='Digit3');
 assert.equal(goal.dataset.code,'Digit3');assert.equal(overlay.dataset.step,'bind');assert(panel.querySelector('.ls-bind').classList.contains('rg-point'));
 icon.closest=()=>panel;goal.closest=()=>goal;c.document.elementFromPoint=()=>goal;
 const pointer={isPrimary:true,button:0,pointerId:1,clientX:320,clientY:172};
 icon.onpointerdown({...pointer});c.menuOpen=null;
 pointer.clientY=400;
 for(const type of ['pointermove','pointerup'])for(const fn of events[type])fn(pointer);
 assert(guide.tick());assert(overlay.hidden);assert(!panel.classList.contains('rg-drag'));
 assert.equal(c.bindings.rock,'Digit3');assert.equal(c.bindings.basic,'KeyX');
 assert.equal(c.bindings.potion,'Digit1');assert.equal(c.writes,2);
 guide.tick();assert(overlay.hidden);
});

test('rock placement points at a free key, accepts physical A once and ignores occupied keys and other windows',()=>{
 const {c,p,$,run,body,get}=setup();
 $('skillsPanel').getBoundingClientRect=()=>({top:60,bottom:680});
 Object.assign(c,{Story:{paused:false},capturing:null,innerHeight:720,innerWidth:1280,
  LeafWindows:{has:id=>id==='skills'},quickButtons:['KeyA','KeyX'].map(code=>({dataset:{code}}))});
 Object.assign(c.document,{body,querySelector:()=>null});
 c.bindings.rock=null;c.bindings.basic='KeyX';p.story={id:'stone',status:'active'};
 run(read('dist/events/quest-key.js'));
 c.openMenu('skills');$('card-rock').querySelector('button').click();get('bind').click();
 const goal=$('bindingRows').find(n=>n.dataset.code==='KeyA');
 goal.getBoundingClientRect=()=>({left:500,width:44,height:44,top:330,bottom:374});
 c.menuOpen=null;c.LeafRockGuide.tick();
 assert(goal.classList.contains('ll-free-key'));assert(goal.classList.contains('rg-point'));
 assert.equal($('rock-guide').lastChild.style.left,'506px');
 const key=(code,extra={})=>{
  let prevented=false,stopped=false;
  for(const fn of body.events.keydown)fn({code,...extra,preventDefault(){prevented=true},stopImmediatePropagation(){stopped=true}});
  assert.equal(prevented,stopped);return prevented;
 };
 assert(!key('KeyX'));assert(!key('KeyA',{repeat:true}));assert(!key('KeyA',{isComposing:true}));
 assert(!key('KeyA',{ctrlKey:true}));assert(!key('KeyA',{target:{closest:()=>true}}));
 c.menuOpen='settings';assert(!key('KeyA'));c.menuOpen=null;
 assert.equal(c.writes,1);assert.equal(c.bindings.rock,null);
 assert(key('KeyA'));assert(!key('KeyA'));assert.equal(c.bindings.rock,'KeyA');
 assert.equal(c.bindings.basic,'KeyX');assert.equal(c.writes,2);assert(c.LeafRockGuide.tick());assert($('rock-guide').hidden);
});

test('Veron pickup uses the shared hand over the first drop until a manual pickup succeeds',()=>{
 const {p,c,$,run,body}=setup();
 Object.assign(c,{menuOpen:null,StoryField:{},LeafEquipment:{allIds:['sprout_slime_cap']},MAPS:[{storyId:'farm'}],cam:0,W:1280,H:720,GROUND:574,innerWidth:1280,
  keyName:code=>code?.replace('Key','')||'',controlOnKey:code=>code===c.bindings.pickup?'pickup':null});
 Object.assign(p,{map:0,x:100,y:574,coins:0,story:{id:'grass',place:'farm',status:'active',count:1}});
 const world=new N('canvas');world.id='world';body.append(world);
 world.getBoundingClientRect=()=>({left:10,top:20,width:640,height:360});
 Object.assign(c.document,{body,getElementById:$});
 c.bindings.pickup='KeyZ';
 const story=run(read('story.js')+'\nStory');
 const tutorial=run(read('dist/events/tutorial.js').split('const StoryRewards=')[0]+'\nStoryTutorial');
 story.scatter({x:500,y:574},{coins:2});
 story.collectField(.5);tutorial.frame();
 const pointer=$('pickup-guide');
 assert(pointer.lastChild.classList.contains('rg-up'));
 assert.equal(pointer.firstChild.textContent,'가까이 가서 Z키로 주워 보세요');
 assert.equal(pointer.style.left,'239px');assert($('leaf-guide').hidden);
 story.pickup();story.collectField(.3);assert(!p.story.pickupTaught);
 c.cam=100;p.x=460;tutorial.frame();
 assert.equal(pointer.style.left,'189px');assert.equal(pointer.firstChild.textContent,'Z키로 주워 보세요');
 c.bindings.pickup='KeyG';tutorial.frame();assert.equal(pointer.firstChild.textContent,'G키로 주워 보세요');
 c.menuOpen='inventory';tutorial.frame();assert(pointer.hidden);
 c.menuOpen=null;tutorial.frame();assert(!pointer.hidden);
 story.pickup();story.collectField(.3);
 assert.equal(p.coins,2);assert(p.story.pickupTaught);
 story.scatter({x:500,y:574},{coins:1});assert(!story.pickupGuide());
 tutorial.direct(()=>({key:'talk',text:'다음'}));tutorial.frame();assert(pointer.hidden);
 p.story={id:'grass',place:'farm',status:'active',count:1};
 c.activeCharacterSlot=1;tutorial.hide();
 story.scatter({x:600,y:574},{coins:1,item:{itemId:'sprout_slime_cap'}});
 story.collectField(.5);tutorial.frame();
 assert.equal(pointer.style.left,'260px');assert(!pointer.hidden);
 tutorial.toggle();assert(pointer.hidden);
});

test('trade hand follows moving windows, yields to confirmations and stops after equipping',()=>{
 const {c,p,$,body}=setup();
 p.story={id:'veronTrade',status:'active',count:0};
 const pants=new N('button'),drop=new N('section'),sell=new N('button','lm-checkout');
 body.append(pants,drop,sell);
 let modal=false,step={node:pants,label:'바지를 끌어다 놓으세요',destination:drop};
 Object.assign(c,{Story:{paused:false,codexLesson:()=>false},innerWidth:1280,innerHeight:720,LeafGearUI:{tradeGuide:()=>step}});
 Object.assign(c.document,{body,querySelector:()=>modal?{}:null});
 const tick=c.LeafTradeGuide.tick;
 drop.getBoundingClientRect=()=>({left:20,top:120,width:200,height:400});
 tick();
 const overlay=$('trade-guide'),hand=overlay.lastChild;
 assert(hand.classList.contains('lt-drag'));assert.equal(hand.style['--to-x'],'-202px');
 assert.equal(overlay.firstChild.textContent,step.label);
 pants.getBoundingClientRect=()=>({left:500,top:180,bottom:224,width:44,height:44});
 tick();assert.equal(hand.style.left,'506px');
 step={node:sell,label:'판매'};tick();
 assert(!hand.classList.contains('lt-drag'));assert(hand.classList.contains('rg-up'));
 assert(!pants.classList.contains('lt-point'));assert(sell.classList.contains('lt-point'));
 modal=true;tick();assert(overlay.hidden);
 modal=false;tick();assert(!overlay.hidden);
 p.story.count=3;tick();assert(overlay.hidden);assert(!sell.classList.contains('lt-point'));
});

test("Duncan's hand moves from inventory to the knife and disappears on equip",()=>{
 const {c,p,$,body}=setup();
 const button=new N('button'),knife=new N('button');
 body.append(button,knife);
 p.story={id:'knife',status:'active',count:0,knifeUid:'gift'};
 let step={node:button,label:'인벤토리를 열어 보세요'};
 Object.assign(c,{Story:{paused:false,codexLesson:()=>false},innerWidth:1280,innerHeight:720,LeafGearUI:{tradeGuide:()=>step}});
 Object.assign(c.document,{body,querySelector:()=>null});
 const tick=c.LeafTradeGuide.tick;
 tick();const pointer=$('trade-guide');
 assert(button.classList.contains('lt-point'));assert(!pointer.hidden);
 step={node:knife,label:'무쇠단검을 더블 클릭해 장착하세요',scroll:knife};tick();
 assert(!button.classList.contains('lt-point'));assert(knife.classList.contains('lt-point'));
 assert(knife.scrolled);assert.equal(pointer.firstChild.textContent,step.label);
 p.story.count=1;tick();assert(pointer.hidden);assert(!knife.classList.contains('lt-point'));
});

test('warrior cards show Crescent between Guard and Twin Moon without reassigning skill slots',()=>{
 const {p,c,$,tab,run}=setup();
 run(read('dist/gear/crescent.js'));
 p.job='warrior';p.level=11;
 const slots=Array.from(run('activeJobSkills()'));
 assert.deepEqual(slots.slice(-2),['earthQuake','crescentSlash']);
 const expected=['doubleAttack','vitality','megaSlash','ironGuard','crescentSlash','earthQuake'];
 for(const level of [11,22,25]){
  p.level=level;tab('job');c.refreshMenus();
  assert.deepEqual(Array.from($('jobCards').children,n=>n.id),expected.map(id=>'jobcard-'+id));
  assert.deepEqual(Array.from(run('activeJobSkills()')),slots);
  tab('adventurer');
 }
});

test('floating skill book keeps native delayed mastery comparisons while rejecting stale owners',()=>{
 const {p,c,$,get,tab}=setup();
 p.level=60;p.job='mage';p.secondJob='druid';p.jobSkills={druidRain:1};
 tab('advancement');$('jobcard-druidRain').querySelector('h3').click();
 const cap=get('cap');cap.open=true;
 c.menuOpen=null;c.LeafWindows={has:id=>id==='skills'};
 c.activeCharacterSlot=1;cap.ontoggle();assert(!get('final'));
 c.activeCharacterSlot=0;c.menuOpen='settings';cap.ontoggle();assert(!get('final'));
 c.menuOpen=null;cap.ontoggle();cap.ontoggle();
 assert.match(get('final').textContent,/재사용 8초/);assert.equal(cap.children.length,2);
 assert.equal(cap.scrolled,true);assert.equal(c.writes,0);
});
test('druid rain reflects its rank and gear cooldown without changing key bindings',()=>{
 const {p,c,$,get,tab}=setup();
 p.level=60;p.job='mage';p.secondJob='druid';
 for(const [rank,reduction,expected] of [[0,0,17],[1,0,17],[4,5,13.3],[10,0,8],[10,5,7.6]]){
  c.LeafFirstJob={stat:(_,name)=>name==='cooldown'?reduction:0};
  p.jobSkills={druidRain:rank};
  const original=JSON.stringify(c.bindings);
  tab('advancement');$('jobcard-druidRain').querySelector('h3').click();
  assert.ok(get('chips').textContent.includes('재사용 '+expected+'초'),get('chips').textContent);
  const cost=n=>'재사용 '+(Math.round((18-n)*(100-reduction))/100)+'초';
  if(rank)assert.ok(get('now').textContent.includes(cost(rank)));
  if(rank<10){
   assert.ok(get('next').textContent.includes(cost(rank+1)));
   const cap=get('cap');cap.open=true;cap.ontoggle();
   assert.ok(get('final').textContent.includes(cost(10)));
  }
  if(rank)assert.match(get('place-tip').textContent,/퀵슬롯 배치/);
  assert.equal(JSON.stringify(c.bindings),original);
 }
});

for(const [job,id,existing] of [['warrior','crescentSlash','doubleAttack'],['mage','lightningChain','magicBolt'],['archer','fanShot','twinShot']]){
 test(job+' · recover a rank from a full first-job save and learn the new Lv.22 skill without deleting any old skill',()=>{
  const {p,c,$,tab,run,get}=setup();
  run(read(job==='warrior'?'dist/gear/crescent.js':'dist/gear/volley.js'));
  p.job=job;p.level=30;
  for(const k of run('JOBS[p.job].skills'))p.jobSkills[k]=k===id?0:run('JOB_SKILLS.'+k+'.max');
  tab('job');c.refreshMenus();
  assert.deepEqual(Array.from($('jobCards').children,n=>run('JOB_SKILLS.'+n.id.slice(8)+'.min')),[10,12,16,20,22,25]);
  assert.equal(run('jobPoints()'),0);
  $('jobcard-'+existing).querySelector('h3').click();
  const stale=get('refund');stale.click();stale.click();
  assert.equal(run('jobPoints()'),1);assert.equal(p.jobSkills[existing],4);
  $('jobcard-'+id).querySelector('h3').click();get('learn').click();
  assert.equal(p.jobSkills[id],1);assert.equal(run('jobPoints()'),0);
  assert.ok(!get('refund'));
 });
}

test('promotion keys only fill a learned, unused control on the original promotion screen',()=>{
 const {p,c,run}=setup();
 p.job='mage';p.secondJob='elementalMaster';p.level=30;p.jobSkills={elementBurst:1,emberBloom:1};
 const control=run("keyboardControl('emberBloom')"),old=run("keyboardControl('elementBurst')");
 c.DEFAULT_BINDINGS[control]=null;c.DEFAULT_BINDINGS[old]='KeyR';
 Object.assign(c.bindings,{[control]:null,[old]:null,job1:'KeyE',job2:'KeyW'});
 c.LeafStarterKeys();assert.equal(c.bindings[control],null);
 c.menuOpen='secondJob';p.directKeys=false;c.LeafStarterKeys();assert.equal(c.bindings[control],null);
 p.directKeys=true;c.LeafStarterKeys();assert(c.bindings[control]);
 assert.equal(c.bindings.job1,'KeyE');assert.equal(c.bindings.job2,'KeyW');assert.equal(c.bindings[old],null);
 assert.equal(new Set(Object.values(c.bindings).filter(Boolean)).size,4);
 c.bindings[control]='KeyL';c.LeafStarterKeys();assert.equal(c.bindings[control],'KeyL');
 p.jobSkills.emberBloom=0;c.bindings[control]=null;c.LeafStarterKeys();assert.equal(c.bindings[control],null);
});
test('failed first-job refund restores the rank and MP',()=>{
 const {p,c,$,run,get,tab}=setup();
 run(read('dist/gear/volley.js'));p.job='mage';p.level=30;p.mp=65;
 for(const id of run('JOBS.mage.skills'))p.jobSkills[id]=id==='lightningChain'?0:run('JOB_SKILLS.'+id+'.max');
 tab('job');c.refreshMenus();$('jobcard-magicBolt').querySelector('h3').click();
 const rank=p.jobSkills.magicBolt;c.save=()=>false;get('refund').click();
 assert.equal(p.jobSkills.magicBolt,rank);assert.equal(p.mp,65);assert.equal(run('jobPoints()'),0);
});

test('warrior · recovering vitality clamps HP and rolls back the rank and HP together if saving fails',()=>{
 const {p,c,$,tab,run,get}=setup();
 run(read('dist/gear/crescent.js'));
 p.job='warrior';p.level=30;p.jobSkills.vitality=4;
 run('maxHP=()=>100+p.jobSkills.vitality*30');p.hp=220;
 tab('job');c.refreshMenus();$('jobcard-vitality').querySelector('h3').click();
 const write=c.save;c.save=()=>false;get('refund').click();
 assert.equal(p.jobSkills.vitality,4);assert.equal(p.hp,220);
 c.save=write;get('refund').click();
 assert.equal(p.jobSkills.vitality,3);assert.equal(p.hp,190);
 p.hp=7;get('refund').click();assert.equal(p.hp,7);
});
