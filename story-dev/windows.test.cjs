'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
function fixture(){
 const listeners={},ids=new Map(),renders=[];
 class Element{
  constructor(tag='div'){
   this.tagName=tag.toUpperCase();this.classList=new Set();this.classList.contains=this.classList.has;
   this.classList.remove=this.classList.delete;this.classList.toggle=()=>{};
   this.style={};this.children=[];this.dataset={};this.isConnected=true;this.parts={};
  }
  append(...nodes){for(const n of nodes){n.parent=this;this.children.push(n)}}
  querySelector(s){return s==='dialog[open]'?null:this.parts[s]??=new Element()}
  querySelectorAll(){return []}
  setAttribute(){}
  closest(s){return s.includes('data-leaf')?this.parent:null}
  focus(){}
  show(){this.open=true}
  close(){this.open=false}
 }
 const $=id=>{if(!ids.has(id))ids.set(id,new Element());return ids.get(id)};
 const doc={createElement:tag=>new Element(tag),querySelector:()=>null,querySelectorAll:()=>[],
  addEventListener:(name,fn,capture)=>{listeners[name+!!capture]=fn}};
 const c=vm.createContext({$,document:doc,p:{hp:1},activeCharacterSlot:0,started:true,
  Story:{paused:false},capturing:null,menuOpen:null,inventoryTab:'장비',selectedQuickSkill:null,
  placeKeyboardControl(){},openMenu(type){c.menuOpen=type},closeMenu(){c.menuOpen=null},
  refreshMenus(){renders.push(c.menuOpen)},addEventListener:(name,fn)=>{listeners[name]=fn}});
 c.window=c;vm.runInContext(read('dist/gear/windows.js'),c);
 const escape=()=>listeners.keydown({code:'Escape',preventDefault(){},stopImmediatePropagation(){}});
 return {c,$,listeners,escape,renders};
}
test('I, O, K and shop share the field, original handlers see their own panel, Escape closes front to back',()=>{
 const {c,$,listeners,escape,renders}=fixture(),w=c.LeafWindows;
 for(const type of ['inventory','character','skills'])c.openMenu(type);
 assert.deepEqual(renders,['inventory','character','skills']);
 const d=c.document.createElement('dialog');d.id='shop';
 let near=true;w.show(d,()=>d.close(),()=>near);
 assert(d.open);assert(!c.Story.paused);assert.equal(c.menuOpen,null);
 const e={target:$('inventoryPanel')};
 listeners.pointerdowntrue(e);assert.equal(c.menuOpen,'inventory');
 assert(+$('inventoryPanel').parent.style.zIndex>+d.style.zIndex);
 listeners.pointerdownfalse();assert.equal(c.menuOpen,null);
 escape();assert(!w.has('inventory'));assert(w.has('character')&&w.has('skills')&&d.open);
 near=false;w.tick();assert(!d.open);assert(w.has('character'));
 escape();assert(!w.has('skills'));assert(w.has('character'));
 c.p={hp:1};w.tick();assert(!w.has('character'));assert($('menuBackdrop').hidden);
});
function dialogueFixture(){
 const code=read('dist/dialogue/dialogue.js');
 const open=code.slice(code.indexOf(' function open(q,mode,finish,guide){'),code.indexOf(' skip.onclick=cancelScene;'));
 const c={Story:{paused:false,brief(){}},started:true,p:{story:{}},job:null,story:{},reports:{},show(){},
  clearHeldInputs(){},box:{showModal(){}},document:{body:{classList:{add(){}}}}};
 vm.runInNewContext(open,c);
 return c;
}
test('only a completed NPC greeting bypasses later dialogue and still invokes the original action',()=>{
 const c=dialogueFixture();
 let n=0;const act=()=>c.open({npc:'루미',id:'windhaven-dialogue',onceGreeting:true,fieldLines:['반가워요']},'field',()=>n++);
 act();assert(c.job);c.job=null;c.Story.paused=false;
 act();assert(c.job);c.job.finish();c.job=null;c.Story.paused=false;
 c.p=JSON.parse(JSON.stringify(c.p));act();assert.equal(c.job,null);assert.equal(n,2);
 c.p={story:{}};act();assert(c.job);
});
test('meeting Veron for carrots cannot auto-accept or auto-complete the grass quest',()=>{
 const c=dialogueFixture(),q={id:'grass',npc:'베론',total:5};
 c.p.helpSeen={npcs:{베론:true}};
 const actions=[];
 for(const [mode,confirm] of [['offer',false],['offer',true],['report',true]]){
  c.open(q,mode,()=>actions.push(mode));
  assert.deepEqual(actions,mode==='offer'?[]:['offer']);
  assert.equal(c.job.choice,mode==='offer');
  if(confirm)c.job.finish();
  c.job=null;c.Story.paused=false;
 }
 assert.deepEqual(actions,['offer','report']);
 assert.equal(c.p.helpSeen.npcs.베론,true);
});
test('UI loads before lessons and live extensions, and save includes per-character records',()=>{
 function patch(file){
  let src=read('../overlay/dist/'+file);
  for(const [target,from,to] of require('./rules.json'))if(target===file){
   assert.equal(src.split(from).length,2,from.slice(0,60));src=src.replace(from,()=>to);
  }
  return src;
 }
 const html=patch('index.html'),game=patch('game.js');
 const order=['ui.js?v','gear/windows.js','events/lessons.js','gear/live.js','gear/display.js'].map(s=>html.indexOf(s));
 assert(order.every((n,i)=>n>=0&&(!i||n>order[i-1])));
 assert.match(game,/helpSeen:p.helpSeen,buyback:p.buyback/);
 assert.match(game,/window.LeafWindows\?\.tick\(\)/);
 new vm.Script(game);
});
test('closing the stat window on a migrated save keeps the earned stat and never reopens the old lesson',()=>{
 const {c,escape}=fixture();
 Object.assign(c,{GROUND:574,MAPS:[{storyId:'wind'}],Windhaven:{indexOf:()=>0},StoryField:{monsters:{}},save(){},hud(){}});
 c.p.map=0;
 const a=c.p.story={id:'stat',place:'wind',status:'active',count:0,chapter:1,trainingPoint:true};
 for(const file of ['story.js','dist/events/windhaven-quests.js','dist/events/chapter.js'])vm.runInContext(read(file),c);
 c.LeafChapter.restore();c.openMenu('character');escape();
 assert.equal(c.LeafChapter.current(),null);assert.equal(a.status,'done');assert.equal(a.trainingPoint,true);
});
