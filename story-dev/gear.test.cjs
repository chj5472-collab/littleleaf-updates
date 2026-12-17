'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.resolve(__dirname,file));
const text=file=>read(file).toString('utf8');
const build=file=>'dist/gear/'+file;

test('the two gear patches apply exactly once after all current rules on the signed baseline',()=>{
 const hashes=require('./base.json'), rules=require('./rules.json');
 for(const file of ['index.html','game.js','title-screen.js','audio.js']){
  const src=read('../overlay/dist/'+file);
  assert.equal(require('node:crypto').createHash('sha256').update(src).digest('hex'),hashes[file]);
  let body=src.toString('utf8');
  for(const [key,find,value] of rules)if(key===file){
   assert.equal(body.split(find).length,2,file+' '+find);
   body=body.replace(find,()=>value);
  }
  if(file==='index.html'){
   assert.equal(body.split('gear/entry.js').length,2);
   assert.ok(body.indexOf('gear/entry.js')<body.indexOf('src="lab.js"'));
   assert.ok(!body.includes('gear/model.js'));
   assert.ok(body.includes('gear/theme.css'));
  }else{
   new vm.Script(body);
   if(file==='game.js'){
    assert.equal(body.split('LeafFieldPreview?.draw').length,2);
    assert.ok(!body.includes('LeafEquipment.create('));
   }
  }
 }
});

test('wardrobe bundles preserve original sheets, both sets and all 84 shoulder positions',()=>{
 const starter=text(build('starter.html')),sets=text(build('sets.html'));
 const files=JSON.parse(starter.split(' table=')[1].split(';')[0]);
 assert.equal(Object.keys(files).length,90);
 assert.deepEqual(files,JSON.parse(sets.split(' table=')[1].split(';')[0]));
 const packs=new Map();
 for(const [name,[pack,start,size]] of Object.entries(files)){
  if(!packs.has(pack))packs.set(pack,read(build(pack)));
  const src=name.includes('/')||name.endsWith('.png')?'wardrobe/kit/':'starter-wardrobe/';
  assert.ok(packs.get(pack).subarray(start,start+size).equals(read('../prototypes/'+src+name)),name);
 }
 const shoulders=html=>JSON.parse(html.split('const shoulders=')[1].split(', data=')[0]);
 assert.deepEqual(shoulders(sets),shoulders(text('../prototypes/wardrobe/index.html')));
 for(const file of ['starter','sets','ui','catalog']){
  const body=text(build(file+'.html'));
  assert.doesNotMatch(body,/localStorage|sessionStorage|indexedDB|https?:\/\/(?!www\.w3\.org)/);
  for(const [,code] of body.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(code);
 }
 assert.ok(read(build('ui.html')).equals(read('../prototypes/LittleLeaf-UI.html')));
 assert.ok(read(build('camp.png')).equals(read('../prototypes/starter-wardrobe/camp.png')));
 assert.ok(read(build('village.webp')).equals(read('../prototypes/starter-wardrobe/shop.webp')));
});

test('unregistered model only exposes e144e21, no automatic player writes',()=>{
 const w=vm.createContext({p:{coins:300,equipment:{weapon:'bow'}}});
 w.window=w;
 vm.runInContext(text(build('model.js')),w);
 assert.equal(w.LeafEquipment.agreement,undefined);
 const model=w.LeafEquipment.create({trial:true,capacity:1,random:()=>0});
 const link=w.createStoryEquipmentLink(model);
 assert.equal(model.p.gear.inventory.length,0);
 const {lesson}=link.startKnife({quest:'knife',slot:0},model.p);
 assert.equal(model.p.gear.inventory[0].itemId,'iron_dagger');
 assert.ok(model.p.gear.claimed['story.knife']);
 assert.equal(link.bonus(0,null).attackFlat,0);
 assert.ok(model.equip(lesson.uid));
 assert.equal(link.bonus(0,null).attackFlat,4);
 assert.equal(link.bonus(0,'archer').attackFlat,0);
 assert.equal(model.getWeaponAtk,undefined);
 assert.deepEqual(w.p,{coins:300,equipment:{weapon:'bow'}});
});

function host(){
 const buttons={},controls={};
 const node=()=>({
   dataset:{},children:[],open:false,addEventListener(){},focus(){},showModal(){this.open=true},close(){this.open=false},
   append(x){this.children.push(x)},replaceChildren(){this.children=[]},after(){},insertBefore(b){controls.shortcut=b},
   setAttribute(k,v){this[k]=v},querySelector(selector){
     if(selector==='iframe:not([hidden])')return this.children.find(x=>!x.hidden);
     if(selector.startsWith('[data-page='))return this.children.find(x=>selector.includes(x.dataset.page));
     return buttons[selector]??=node();
   },querySelectorAll(){return ['starter','prologue','sets','catalog','ui'].map(page=>{
     const b=node();b.dataset.page=page;buttons[page]=b;return b;
   })}
 });
 const document={body:node(),documentElement:{classList:{add(){},toggle(){}}},readyState:'complete',
   getElementById:id=>controls[id]??=node(),querySelector:()=>node(),createElement(tag){
    const element=node();
    if(tag==='dialog')controls.dialog=element;
    if(tag==='canvas')element.getContext=()=>({drawImage(){}});
    if(tag==='iframe')element.contentWindow={makeLeafOutfit:async(sex,copy)=>{
      for(const [move,count] of Object.entries({idle:6,walk:6,attack:7,punch:6,rock:6,jump:7,hit:4}))
       for(let k=0;k<count;k++)await copy(move,k,330,{width:560,height:520},280,472);
      return true;
    }};
    return element;
   }};
 const native=text('../overlay/dist/adventurer.js');
 const extract=(a,b)=>native.slice(native.indexOf('function '+a+'('),native.indexOf('function '+b+'('));
 const ctx={save(){},restore(){},translate(){},scale(){},drawImage(){this.drew=true}};
 const w=vm.createContext({document,ctx,window:{addEventListener(){}},MutationObserver:class{observe(){}},
  started:true,p:{x:410,y:574,dir:1,vy:0,coins:33,job:null,story:{count:0}},custom:{gender:'male',style:0},
  activeCharacterSlot:1,menuOpen:null,GROUND:574,platforms:[],adventurerHitTime:0,adventurerLandingTime:0,time:0,
  clearHeldInputs(){},Story:{paused:true},StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false},
  StoryTrial:{active:()=>false},setTimeout:fn=>fn(),save(){assert.fail('no save during appearance preview')}});
 vm.runInContext(extract('adventurerAppearance','drawLayeredAdventurer')+
  extract('adventurerMotionFrame','drawApprovedAdventurer')+text(build('entry.js')),w);
 return {controls,buttons,w,draw:(attack=null)=>w.window.LeafFieldPreview.draw(ctx,410,574,.85,0,attack)};
}
test('F8 and menu preview respect pause, character, skills, story events and reset',async()=>{
 const {controls,buttons,w,draw}=host(), original=JSON.stringify(w.p);
 const start=()=>{controls['lab-box'].showModal();buttons['[data-open]'].onclick()};
 assert.equal(draw(),false);
 start();assert.ok(controls.dialog.open);assert.ok(w.Story.paused);
 buttons.prologue.onclick();
 assert.equal(buttons['[data-field]'].hidden,true);
 assert.equal(controls.dialog.querySelector('section').children.at(-1).src,'gear/prologue.html');
 buttons.sets.onclick();await buttons['[data-field]'].onclick();
 assert.equal(controls.dialog.open,false);assert.equal(w.Story.paused,false);
 assert.equal(draw(),true);assert.ok(w.ctx.drew);
 const story=w.p.story;
 w.p.story={id:'dream',prologue:'wake'};assert.equal(draw(),false);
 w.p.story=story;assert.equal(draw(),true);
 for(const kind of ['basic','rock','punch'])assert.equal(draw({kind,elapsed:.1,duration:.36}),true);
 assert.equal(draw({kind:'other'}),false);
 w.StoryEvents.active=()=>true;assert.equal(draw(),false);w.StoryEvents.active=()=>false;
 w.StoryDialogue.active=()=>true;assert.equal(draw(),false);w.StoryDialogue.active=()=>false;
 w.p.job='warrior';assert.equal(draw(),false);w.p.job=null;
 w.menuOpen='inventory';controls.shortcut.onclick();assert.ok(w.Story.paused);
 buttons['[data-exit]'].onclick();assert.equal(w.menuOpen,'inventory');assert.equal(w.Story.paused,false);
 w.menuOpen=null;
 buttons['[data-reset]'].onclick();assert.equal(draw(),false);
 start();await buttons['[data-field]'].onclick();
 assert.equal(draw(),true);assert.equal(JSON.stringify(w.p),original);
 w.p={...w.p};assert.equal(draw(),false);
});
