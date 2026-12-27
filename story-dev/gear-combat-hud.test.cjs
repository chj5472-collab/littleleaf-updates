'use strict';
// Run the native HUD tail, quick-slot rendering and tutorial navigation with a small DOM.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const ui=read('../overlay/dist/ui.js'),skin=read('dist/gear/combat-hud.js');
function patched(file){
 let body=read('../overlay/dist/'+file);
 for(const [name,from,to] of require('./rules.json'))if(name===file){
  assert.equal(body.split(from).length,2,from.slice(0,60));body=body.replace(from,()=>to);
 }
 return body;
}
const game=patched('game.js');
function slice(s,a,b){
 const i=s.indexOf(a),j=s.indexOf(b,i+1);
 assert(i>=0&&j>i,a);return s.slice(i,j);
}
function scene(){
 let writes=0;
 function element(tag){
  const classes=new Set();
  return {tag,style:{setProperty(k,v){this[k]=v}},children:[],isConnected:true,hidden:false,title:'',
   set textContent(v){this.content=v==null?'':String(v)},get textContent(){return this.content??''},
   classList:{contains:k=>classes.has(k),toggle(k,v){if(v)classes.add(k);else classes.delete(k)}},
   dataset:new Proxy({},{set(o,k,v){if(k.startsWith('lc'))writes++;o[k]=v;return true}}),
   getContext(){return {clearRect(){}}},setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},
   before(){},add(n){this.children.push(n)},append(...nodes){this.children.push(...nodes)},replaceChildren(){this.children=[]},
   querySelector(sel){return this.parts?.[sel]||this.children.find(n=>'.'+n.className===sel)},
   set innerHTML(html){
    assert.match(html,/slot-state/);
    this.parts={'kbd':element('kbd'),'img':element('img'),'.slot-state':element('span'),'.slot-rank':element('span')};
    this.parts.img.hidden=true;
   },
   cloneNode(){return button()}
  };
 }
 function button(){
  const b=element('div');b.innerHTML='slot-state';return b;
 }
 const ids={},$=id=>ids[id]??=element('div'),panel=element('section'),root=element('html');
 root.classList.toggle('leaf-parchment',true);
 const fixed=['basic','skill','rock','highJump','potion','talk'].map((id,i)=>{
  const b=ids[id]=button();b.parts.img.hidden=false;b.parts.img.src=id+'.webp';
  b.parts.kbd.dataset.bind=['basic','punch','rock','highJump','potion','talk'][i];return b;
 });
 $('quickStack').contains=n=>n===$('quickRack');
 $('quickRack').querySelectorAll=sel=>{assert.equal(sel,'.quickbar .slot');return fixed};
 const painted=[],wide={matches:true};
 const c=vm.createContext({$,Option:class{constructor(text,value){Object.assign(this,{text,value})}},document:{documentElement:root,createElement:element,querySelector:sel=>sel==='#game .status.panel'?panel:null,
   querySelectorAll:sel=>sel==='[data-bind]'?fixed.map(b=>b.parts.kbd):[]},
  matchMedia:()=>wide,started:true,activeCharacterSlot:0,custom:{gender:'male',name:'새잎'},
  p:{level:8,hp:100,mp:50,xp:65,directKeys:true,skills:{},jobSkills:{},potions:2},
  characterLevelCap:()=>60,xpToNextLevel:()=>100,currentJobName:()=>c.p.job||'모험가',
  maxHP:()=>100,maxMP:()=>50,isPaladin:()=>c.p.job==='paladin',holyState:{barrier:0},
  map:{name:'숲',range:'8'},renderQuestBoard(){},drawCharacterFront(){painted.push([c.p,c.custom.gender])},characterFrontImages:()=>[],
  quickConfig:{displayRows:1},bindings:{},keyboardRows:[],firstRowActions:['basic','punch','rock','highJump','potion','talk'],
  SKILLS:{rock:{mp:15},punch:{mp:20},highJump:{mp:0}},jobCooldowns:{},skillCool:0,jumpCool:0,rockCool:0,
  updateJobSlots(){},jobPoints:()=>0,skillPoints:()=>0,advancementPoints:()=>0,
  activeJobSkills:()=>Object.keys(c.JOB_SKILLS),jobSkillIcon:id=>id+'.webp',
  JOB_SKILLS:{spiralDash:{name:'스파이럴 대쉬'},holyRevelation:{name:'성검의 계시'},
   cardOrbit:{name:'오빗'},royalTitan:{name:'타이탄'}},
  projectiles:[],spiralCharges:()=>2,isMechanic:()=>true,titanCanFinish:()=>!!c.ready
 });
 c.window=c;
 const run=code=>vm.runInContext(code,c);
 run(slice(ui,'const ACTION_NAMES=','const SLOT_IDS=')+ui.match(/const SLOT_IDS=.+/)[0]+'\n'+
  slice(game,'function keyName','function enableDirectKeys')+
  slice(ui,'function canEquipQuick','const keyboardRows')+
  slice(ui,'function updateQuickbar()','for(const [id,def] of Object.entries(SKILLS))')+
  slice(ui,'const quickButtons=[]',"\n$('quickbarRows').value")+
  slice(read('dist/events/lessons.js'),'(()=>{',' function button(label,run)')+'})();');
 run('function refresh(){'+slice(game,'const capped=p.level>=characterLevelCap();','\nfunction update(dt)'));
 run(skin);
 const buttons=run('quickButtons');
 const slot=code=>buttons.find(b=>b.dataset.code===code);
 const state=code=>slot(code).dataset.lcState;
 return {c,$,panel,painted,fixed,root,wide,buttons,slot,state,run,writes:()=>writes};
}
test('development runtime loads the skin once, after skill and overlap scripts, with no input or frame loop',()=>{
 const html=patched('index.html'),css=read('dist/gear/combat-hud.css');
 for(const ext of ['js','css'])assert.equal(html.split('gear/combat-hud.'+ext).length,2);
 assert(html.indexOf('gear/combat-hud.js')>html.indexOf('gear/hud-overlap.js'));
 assert.match(html,/class="status panel"/);
 assert.match(css,/leaf-parchment/);assert.match(css,/data-lc-health/);
 assert.doesNotMatch(css,/#leaf-hunt-log|#questPanel|data-leaf-overlap|animation:|@keyframes/);
 assert.doesNotMatch(skin,/requestAnimationFrame|preventDefault|localStorage|getBoundingClientRect|setInterval|save\(/);
});
test('health alert, MP, level cap and shields reuse the exact game outputs and write no player data',()=>{
 const {c,$,panel}=scene();c.p.job='paladin';c.p.hp=24.5;c.p.mp=0;c.holyState.barrier=61;c.dewBarrier=9;
 const before=JSON.stringify(c.p);c.refresh();
 assert.equal(panel.dataset.lcHealth,'low');assert.equal(panel.dataset.lcMana,'empty');
 assert.equal($('hpText').textContent,'25 / 100 (+보호막 61) (+보호막 9)');
 assert.equal($('hpBar').style.width,'24.5%');assert.equal($('mpText').textContent,'0 / 50');
 assert.equal($('xpLabel').textContent,'EXP 65 / 100 · 65.0%');assert.equal(JSON.stringify(c.p),before);
 c.p.hp=25;c.refresh();assert.equal(panel.dataset.lcHealth,'low');
 c.p.level=60;c.p.hp=26;c.p.mp=11;c.refresh();
 assert.equal(panel.dataset.lcHealth,'normal');assert.equal(panel.dataset.lcMana,'normal');
 assert.equal($('xpLabel').textContent,'EXP · MAX');assert.equal($('xpFill').style.width,'100%');
});
test('starting empty, learning, remapping, one to four rows, navigation and zero potions keep their real keys',()=>{
 const {c,buttons,state,slot,fixed}=scene();
 c.bindings.rock='KeyZ';c.refresh();assert(buttons.every(b=>b.dataset.lcState==='empty'));
 c.p.skills.rock=1;c.rockCool=1.15;c.refresh();assert.equal(state('KeyZ'),'cooldown');
 assert.equal(slot('KeyZ').parts['.slot-state'].textContent,c.rockCool.toFixed(1));
 assert.equal(fixed[2].dataset.lcState,'cooldown');assert.equal(fixed[1].dataset.lcState,'locked');
 c.bindings.rock='PageDown';c.bindings.potion='KeyH';c.p.potions=0;c.rockCool=0;
 for(const count of [1,4,3,2,1]){
  c.quickConfig.displayRows=count;c.renderExtraSlots();c.refresh();
  assert.equal(buttons.length,6*count+6+6+10);assert.equal(state('KeyZ'),'empty');
  assert.equal(state('PageDown'),'normal');assert.equal(slot('PageDown').parts.kbd.textContent,'PgDn');
  if(count>1)assert.equal(state('KeyH'),'depleted');
  assert.equal(fixed[4].dataset.lcState,'depleted');
 }
 c.bindings.inventory='Home';c.refresh();assert.equal(slot('Home').dataset.lcCommand,'가방');
 c.bindings.inventory=null;c.refresh();assert.equal(slot('Home').dataset.lcCommand,'');
});
test('skills retain charge counts, numerical cooldowns, locks and special follow-up commands',()=>{
 const {c,slot,state}=scene();
 Object.assign(c.bindings,{job1:'KeyX',job2:'KeyC',job3:'KeyV',job4:'KeyB'});
 c.refresh();assert.equal(state('KeyB'),'locked');
 for(const id of Object.keys(c.JOB_SKILLS)){c.p.jobSkills[id]=1;c.jobCooldowns[id]=12.5}
 c.ready=true;c.holyState.revelation={phase:'hunt'};c.projectiles=[{kind:'orbitDeck',life:1,slots:[1,2,3]}];
 c.refresh();assert.equal(state('KeyX'),'cooldown');assert.equal(slot('KeyX').parts['.slot-rank'].textContent,'2/3');
 assert.equal(slot('KeyX').dataset.lcTally,'yes');
 for(const [key,label] of [['KeyC','회수'],['KeyV','일제 3'],['KeyB','총공격']]){
  assert.equal(state(key),'follow');assert.equal(slot(key).parts['.slot-state'].textContent,label);
 }
 c.ready=false;c.refresh();assert.equal(state('KeyB'),'cooldown');
});
test('repeated frames reuse the portrait and slot annotations, including after theme and screen changes',()=>{
 const {c,panel,wide,root,writes,painted,run}=scene();run(skin);
 wide.matches=false;c.refresh();assert.equal(painted.length,0);
 wide.matches=true;c.refresh();const count=writes();
 for(let i=0;i<120;i++)c.refresh();
 assert.equal(writes(),count);assert.equal(painted.length,1);assert.equal(panel.children.length,1);
 c.custom.gender='female';c.refresh();assert.equal(painted.at(-1)[1],'female');
 c.p.equipment={weapon:'swordShield'};c.refresh();assert.equal(painted.length,3);
 root.classList.toggle('leaf-parchment',false);c.p.hp=1;c.refresh();assert.equal(panel.dataset.lcHealth,'normal');
 root.classList.toggle('leaf-parchment',true);c.refresh();assert.equal(panel.dataset.lcHealth,'low');
});
test('a late portrait decode cannot overwrite a new character or leak into the next slot',async()=>{
 const {c,painted}=scene();let finish;
 c.characterFrontImages=()=>[{complete:false,naturalWidth:5,decode:()=>new Promise(resolve=>{finish=resolve})}];
 c.refresh();c.refresh();assert.equal(painted.length,0);
 c.activeCharacterSlot=1;c.p={...c.p};c.custom.gender='female';c.characterFrontImages=()=>[];
 c.refresh();finish();await new Promise(resolve=>setImmediate(resolve));
 assert.equal(painted.length,1);assert.equal(painted[0][0],c.p);assert.equal(painted[0][1],'female');
});

test('field rack and its wrappers allow scenery through without fading key labels or icons',()=>{
 const css=read('dist/gear/combat-hud.css').split('/* The rack floats')[1];
 assert.doesNotMatch(css,/var\(--ll-timber\)|\bopacity\s*:/);
 assert.match(css,/#quickRack\s*\{[^}]*background:transparent/);
 assert.match(css,/\.leaf-navigation\)\s*\{[^}]*background:transparent/);
 assert.match(css,/data-lc-state="empty"\]\{\s*background:linear-gradient\(rgba\(32,22,15,var\(--ll-bg-117,0\.4588\)\),rgba\(50,33,22,var\(--ll-bg-133,0\.5216\)\)\)/);
 assert.match(read('dist/events/story.css'),/#leaf-guide\{[^}]*left:50%;top:20%/);
});
