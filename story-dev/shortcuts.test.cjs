'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
let game=read('../overlay/dist/game.js');
for(const [file,match,code] of JSON.parse(read('rules.json')))if(file==='game.js'){
 assert.equal(game.split(match).length,2,match.slice(0,80));game=game.replace(match,()=>code);
}
new vm.Script(game);
function part(src,a,b){
 const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i,a);return src.slice(i,j);
}
const ui=read('../overlay/dist/ui.js');
function setup(saved){
 const noop=()=>{},opened=[];
 const c=vm.createContext({p:{bindingVersion:4,bindings:saved,directKeys:true,story:{},skills:{rock:1},jobSkills:{}},
  jobControlCount:8,activeJobSkills:()=>[],Story:{pickup:noop},started:true,action:null,
  save(){c.saved=JSON.parse(JSON.stringify(c.bindings))},openCharacterTab:()=>opened.push('stats'),
  jump:noop,dropThrough:noop,hit:noop,punch:noop,throwRock:noop,highJump:noop,talk:noop,potion:noop,
  LeafGearUI:{openBook:()=>opened.push('codex')},LeafMedals:{toggle:()=>opened.push('medals')},
  LeafAtlas:{toggle:()=>opened.push('worldMap')},addEventListener:noop});
 c.window=c;
 vm.runInContext(part(game,'const SKILLS={','function defaultQuickbar()')+
  part(game,'const jobControls=','const needsRock=')+
  part(game,'let bindings={','const validKey=')+game.match(/const validKey=.*;/)[0]+
  '\nfunction restore(){'+part(game,' bindings={...DEFAULT_BINDINGS};\n if(p.bindings)','initializeCharacterState();')+
  'restore();\n'+part(game,'function keyName(code)','let platforms=')+
  part(game,'const ACTIONS={pickup:',"window.addEventListener('keydown'")+
  '\nObject.defineProperty(window,"bindings",{get:()=>bindings});',c);
 c.press=(code,extra={})=>c.handleKeyDown({code,preventDefault:noop,...extra});
 c.opened=opened;
 return c;
}
test('legacy P opens the codex; unbound stats and remapped menu keys survive reload',()=>{
 const c=setup({stats:'KeyP',inventory:'KeyI'});
 assert.equal(c.bindings.stats,null);
 for(const code of ['KeyP','KeyM','KeyY'])c.press(code);
 assert.deepEqual(c.opened,['codex','worldMap','medals']);
 assert(c.placeOnKeyboard('codex','KeyI'));
 assert.equal(c.controlOnKey('KeyP'),'inventory');
 assert(c.placeOnKeyboard('stats','KeyL'));
 assert(c.placeOnKeyboard('worldMap','Numpad0'));
 assert(c.clearKeyboardKey('KeyY'));assert(!c.placeOnKeyboard('medals','Escape'));
 const next=setup(c.saved);
 for(const code of ['KeyI','KeyL','Numpad0','KeyM','KeyY'])next.press(code);
 next.press('KeyI',{repeat:true});next.press('KeyI',{target:{closest:()=>true}});
 assert.deepEqual(next.opened,['codex','stats','worldMap']);assert.equal(next.bindings.medals,null);
});
test('old custom assignments keep P, M and Y, including a late-registered supply',()=>{
 const c=setup({inventory:'KeyP',stats:'KeyL',pickup:'KeyM',supply_mp_potion:'KeyY'});
 assert.equal(c.controlOnKey('KeyP'),'inventory');assert.equal(c.controlOnKey('KeyL'),'stats');
 assert.equal(c.controlOnKey('KeyM'),'pickup');
 for(const id of ['codex','worldMap','medals'])assert.equal(c.bindings[id],null);
});
test('palette covers bound actions exactly once, keeps pickup and codex adjacent and excludes Esc',()=>{
 const c=setup();
 const buttons=[];
 function element(){
  return {dataset:{},setAttribute(){},append(...nodes){for(const n of nodes)if(n.dataset?.control)buttons.push(n)},replaceChildren(){buttons.length=0}};
 }
 const palette=element(),board={querySelector:s=>s==='.key-palette'?palette:null,querySelectorAll:()=>[]};
 Object.assign(c,{document:{createElement:element},$:id=>id==='bindingRows'?board:{querySelector:()=>({getAttribute:()=>id})},
  quickButtons:[],JOB_SKILLS:{},dragControl(b,id){b.dragId=id},renderKeyboard(){},updateExtraSlots(){}});
 vm.runInContext(part(ui,'const ACTION_NAMES=','let previousFocus=')+part(ui,'const keyboardRows=','function placeKeyboardControl(')+
  "let selectedQuickSkill=null;menuOpen='settings';DEFAULT_BINDINGS.supply_test=null;bindings.supply_test='KeyL';ACTION_NAMES.supply_test='물약';"+
  read('dist/events/quest-key.js')+'\nrenderKeyboard();',c);
 const ids=buttons.map(b=>b.dataset.control);
 assert.equal(ids.length,new Set(ids).size);assert(!ids.includes('settings'));assert(!ids.includes('punch'));
 assert.equal(ids[ids.indexOf('pickup')+1],'codex');
 for(const id of ['basic','talk','potion','pickup','rock','questLog','inventory','equipment','stats','skills',
  'worldMap','medals','left','right','jump','dropThrough','supply_test'])assert(ids.includes(id),id);
 const codex=buttons.find(b=>b.dragId==='codex');codex.onclick();
 assert.equal(vm.runInContext('selectedQuickSkill',c),'codex');
});
