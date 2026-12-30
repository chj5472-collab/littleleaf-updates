'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.resolve(__dirname,file));
const text=file=>read(file).toString('utf8');
const build=file=>'dist/gear/'+file;

test('the gear patches apply exactly once after all current rules on the signed baseline',()=>{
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
   assert.equal(body.split('gear/model.js').length,2);
   assert.equal(body.split('gear/ledger.js').length,2);
   assert.ok(body.indexOf('gear/model.js')<body.indexOf('gear/ledger.js'));
   assert.ok(body.indexOf('gear/ledger.js')<body.indexOf('src="story.js"'));
   assert.equal(body.split('gear/host.js').length,2);
   const assets=['prologue-data','prologue','story-outfit','field-kit','job-layers','job-field','entry','host','forge','forge-art','forge-ui','options','options-ui','details','bag','swap','codex','live'].map(name=>'gear/'+name+'.js');
   for(const [i,name] of assets.entries()){
    assert.equal(body.split(name).length,2);
    if(i)assert.ok(body.indexOf(assets[i-1])<body.indexOf(name));
   }
   assert.ok(body.includes('gear/theme.css'));
   assert.equal(body.split('gear/forge.css').length,2);
   assert.equal(body.split('gear/details.css').length,2);
   assert.equal(body.split('gear/bag.css').length,2);
   assert.equal(body.split('gear/swap.css').length,2);
   assert.equal(body.split('gear/codex.css').length,2);
   assert.equal(body.split('gear/options.css').length,2);
  }else{
   new vm.Script(body);
   if(file==='game.js'){
    assert.equal(body.split('LeafFieldPreview?.draw').length,2);
    assert.equal(body.split('LeafFieldPreview?.prologue??StoryMotionArt').length,3);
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
 assert.ok(read(build('camp-atlas.webp')).equals(read('../prototypes/starter-wardrobe/camp-atlas.webp')));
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
   },querySelectorAll(){return ['starter','jobs','prologue','forge','options','sets','catalog','ui'].map(page=>{
     const b=node();b.dataset.page=page;buttons[page]=b;return b;
   })}
 });
 const document={body:node(),documentElement:{classList:{add(){},toggle(){}}},readyState:'complete',
   getElementById:id=>controls[id]??=node(),querySelector:()=>node(),createElement(tag){
    const element=node();
    if(tag==='dialog')controls.dialog=element;
    if(tag==='canvas')element.getContext=()=>({drawImage(){}});
    if(tag==='iframe'){
     element.contentDocument={getElementById:()=>({dataset:{gear:String(controls.look??83)}})};
     element.contentWindow={addEventListener(){},offerOutfit:(...args)=>{controls.snapshot=args},makeLeafOutfit:async(sex,copy)=>{
      for(const [move,count] of Object.entries({idle:6,walk:6,attack:7,punch:6,rock:6,jump:7,hit:4}))
       for(let k=0;k<count;k++)await copy(move,k,330,{width:560,height:520},280,472);
      return true;
    }};
    }
    return element;
   }};
 const native=text('../overlay/dist/adventurer.js');
 const extract=(a,b)=>native.slice(native.indexOf('function '+a+'('),native.indexOf('function '+b+'('));
 const ctx={save(){},restore(){},translate(){},scale(){},drawImage(){this.drew=true}};
 const w=vm.createContext({document,ctx,window:{addEventListener(){}},MutationObserver:class{observe(){}},
  started:true,p:{x:410,y:574,dir:1,vy:0,coins:33,job:null,story:{count:0}},custom:{gender:'male',style:0},
  MAPS:[{}],activeCharacterSlot:1,menuOpen:null,GROUND:574,platforms:[],adventurerHitTime:0,adventurerLandingTime:0,time:0,
  clearHeldInputs(){},Story:{paused:true},StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false},
  StoryTrial:{active:()=>false},setTimeout:fn=>fn(),save(){assert.fail('no save during appearance preview')}});
 w.atob=atob;w.Path2D=class{};
 vm.runInContext(text('dist/maps/story-motion-art.js'),w);
 for(const file of ['prologue-data.js','prologue.js','story-outfit.js'])vm.runInContext(text(build(file)),w);
 vm.runInContext(extract('adventurerAppearance','drawLayeredAdventurer')+
  extract('adventurerMotionFrame','drawApprovedAdventurer')+text(build('entry.js')),w);
 return {controls,buttons,w,draw:(attack=null)=>w.window.LeafFieldPreview.draw(ctx,410,574,.85,0,attack)};
}
test('F8 alone opens the studio and respects pause, character, skills, story events and reset',async()=>{
 const {controls,buttons,w,draw}=host(), original=JSON.stringify(w.p);
 const start=()=>{controls['lab-box'].showModal();buttons['[data-open]'].onclick()};
 assert.equal(draw(),false);
 start();assert.ok(controls.dialog.open);assert.ok(w.Story.paused);
 buttons.forge.onclick();
 assert.equal(buttons['[data-field]'].hidden,true);
 assert.equal(controls.dialog.querySelector('section').children.at(-1).src,'gear/forge.html');
 buttons.jobs.onclick();
 assert.equal(buttons['[data-field]'].hidden,true);
 assert.equal(controls.dialog.querySelector('section').children.at(-1).src,'gear/jobs.html');
 buttons.options.onclick();
 assert.equal(buttons['[data-field]'].hidden,true);
 assert.equal(controls.dialog.querySelector('section').children.at(-1).src,'gear/options.html');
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
 assert.equal(controls.shortcut,undefined);assert.equal(w.window.LeafFieldPreview.sets,undefined);
 buttons['[data-open]'].onclick();assert.equal(controls.dialog.open,false);
 start();assert.ok(w.Story.paused);
 buttons['[data-exit]'].onclick();assert.equal(controls.dialog.open,false);assert.equal(w.Story.paused,false);
 buttons['[data-reset]'].onclick();assert.equal(draw(),false);
 start();await buttons['[data-field]'].onclick();
 assert.equal(draw(),true);assert.equal(JSON.stringify(w.p),original);
 w.p={...w.p};assert.equal(draw(),false);
});

test('only the matching starter preview crosses to the prologue and an existing gear ledger wins',async()=>{
 const {controls,buttons,w}=host();
 const open=()=>{controls['lab-box'].showModal();buttons['[data-open]'].onclick()};
 const snapshot=()=>{
  open();buttons.prologue.onclick();
  controls.dialog.querySelector('section').children.at(-1).onload();
  buttons['[data-exit]'].onclick();
  return controls.snapshot;
 };
 assert.deepEqual(snapshot(),['male',0]);
 open();await buttons['[data-field]'].onclick();
 assert.deepEqual(snapshot(),['male',83]);
 controls.look=83|(65<<7);
 open();await buttons['[data-field]'].onclick();
 assert.deepEqual(snapshot(),['male',controls.look]);
 w.activeCharacterSlot=2;assert.deepEqual(snapshot(),['male',0]);
 w.activeCharacterSlot=1;w.custom.gender='female';assert.deepEqual(snapshot(),['female',0]);
 w.custom.gender='male';
 w.p.gear={version:1,equipped:{boots:'b'},inventory:[{uid:'b',itemId:'worn_leather_shoes'}]};
 assert.deepEqual(snapshot(),['male',32]);
 w.p.gear.inventory[0].pending=true;assert.deepEqual(snapshot(),['male',0]);
 delete w.p.gear;
 open();buttons.sets.onclick();await buttons['[data-field]'].onclick();
 assert.deepEqual(snapshot(),['male',0]);
 assert.equal(w.window.LeafEquipment,undefined);
});

test('the field follows the active ledger without a studio, and stale decodes cannot overwrite it',async()=>{
 const {w,draw}=host(),field=w.window.LeafFieldPreview;
 w.AbortController=AbortController;
 const pending=[];
 w.window.LeafFieldKit={bake(sex,mask,copy,signal){
  return new Promise(resolve=>pending.push({sex,mask,signal,finish(){
   for(const [id,count] of Object.entries({idle:6,walk:6,attack:7,punch:6,rock:6,jump:7,hit:4}))
    for(let i=0;i<count;i++)copy(id,i,330,{width:560,height:520},280,472);
   resolve();
  }}));
 }};
 const gear=w.p.gear={version:1,inventory:[{uid:'a',itemId:'iron_dagger'},{uid:'b',itemId:'steel_hunting_knife'}],
  equipped:{blade:'a'},claimed:{'story.knife':true},collection:['iron_dagger']};
 assert.equal(draw(),false);assert.equal(pending.length,1);
 const old=field.sync();assert.equal(pending.length,1);assert.equal(pending[0].mask,1);
 gear.equipped.blade='b';const current=field.sync();
 assert.equal(pending[0].signal.aborted,true);assert.equal(pending[1].mask,129);
 pending[1].finish();await current.ready;assert.equal(draw(),true);
 pending[0].finish();await old.ready;assert.equal(field.sync(),current);
 const before=JSON.stringify(w.p),cancel=new AbortController();
 const late=field.preview(127,cancel.signal);cancel.abort();pending[2].finish();assert.equal(await late,false);
 assert.equal(field.sync(),current);
 const preview=field.preview(16383,new AbortController().signal);
 pending[3].finish();assert.equal(await preview,true);assert.equal(field.snapshot().mask,16383);
 const real=field.sync(true);
 assert.equal(pending[4].mask,129);pending[4].finish();await real.ready;
 assert.equal(field.sync(true),real);assert.equal(real.clips.idle.length,6);
 assert.equal(field.sync().mask,16383);assert.equal(field.snapshot().preview,true);
 assert.equal(draw(),true);assert.equal(JSON.stringify(w.p),before);
 gear.inventory[1].pending=true;assert.equal(draw(),false);assert.equal(field.snapshot().preview,false);
 gear.inventory[1].pending=false;w.custom={gender:'female',style:2};
 assert.equal(draw(),false);assert.equal(pending[5].sex,'female');
 const female=field.sync();pending[5].finish();await female.ready;assert.equal(draw(),true);
 const stale=field.preview(127,new AbortController().signal);
 w.activeCharacterSlot++;pending[6].finish();assert.equal(await stale,false);
 delete w.p.gear;assert.equal(draw(),false);assert.equal(field.snapshot().mask,0);
 w.custom.hair='#e5be7b';assert.equal(field.eligible(),false);
});

test('story hands use the farm loan without changing the gear ledger or rebaking on return',async()=>{
 const {w,draw}=host(),field=w.window.LeafFieldPreview;
 const calls=[];w.AbortController=AbortController;
 w.window.LeafFieldKit={async bake(sex,mask,copy){
  calls.push(mask);
  for(const [id,count] of Object.entries({idle:6,walk:6,attack:7,punch:6,rock:6,jump:7,hit:4}))
   for(let k=0;k<count;k++)copy(id,k,330,{width:560,height:520},280,472,{x:-10,y:-100,angle:.5,length:64});
 }};
 w.p.story={id:'farm',status:'active',hoeIssued:true};
 const empty=field.sync();await empty.ready;
 assert.equal(empty.mask,0);assert.equal(field.hoe(),false);assert(draw());
 w.StoryDialogue.active=()=>true;assert(draw());w.StoryDialogue.active=()=>false;
 w.p.story.hoe=true;assert(field.hoe());assert.equal(field.sync(),empty);assert.equal(w.p.gear,undefined);
 w.p=JSON.parse(JSON.stringify(w.p));await field.sync().ready;assert(field.hoe());
 w.p.story={id:'grass',status:'ready'};assert(!field.hoe());assert(draw());
 w.p.gear={version:1,inventory:[{uid:'k',itemId:'iron_dagger'}],equipped:{}};
 assert.equal(field.sync().mask,0);
 w.p.gear.equipped.blade='k';await field.sync().ready;assert.equal(field.snapshot().mask,1);
 w.p.story={id:'farm',status:'active',hoe:true};await field.sync().ready;
 assert.equal(field.snapshot().mask,0);assert.equal(w.p.gear.equipped.blade,'k');
 w.p.story={id:'grass',status:'ready'};await field.sync().ready;
 assert.equal(field.snapshot().mask,1);
 delete w.p.gear.equipped.blade;await field.sync().ready;
 assert.deepEqual(calls,[0,0,1,0,1,0]);
});
test('returning the hoe never creates a blade before manually equipping a weapon',async()=>{
 const {w}=host(),field=w.window.LeafFieldPreview;
 w.p.story={id:'grass',status:'active'};assert(field.bareHands());
 for(const id of ['fruit','stone','heal','knife']){
  w.p.story={id,status:'ready',history:{grass:{coins:5}}};
  assert.equal(field.snapshot().mask,0);assert(field.bareHands());
 }
 w.p.story.status='active';assert(field.bareHands());
 assert.equal(w.p.gear,undefined);
});
test('the packaged hand and field loader match the build source',()=>{
 const source=text('gear-tools/field-loader.js').split('__FIELD_SOURCE__')[1];
 assert.ok(text(build('field-kit.js')).endsWith(source));
});

test('publish a full idle action early, reuse identical gear and ignore an old action after a swap',async()=>{
 const {w}=host(),field=w.window.LeafFieldPreview;
 w.AbortController=AbortController;
 const sessions=[];
 w.window.LeafFieldKit={bake(sex,mask,copy,signal){
  return new Promise(resolve=>sessions.push({resolve,signal,send(id,k){
   copy(id,k,330,{width:560,height:520},280,472);
  }}));
 }};
 const gear=w.p.gear={version:1,equipped:{blade:'a'},inventory:[
  {uid:'a',itemId:'iron_dagger'},{uid:'b',itemId:'iron_dagger'},{uid:'c',itemId:'steel_hunting_knife'}]};
 const first=field.sync(),old=sessions[0];
 old.send('idle',0);await first.first;
 assert(first.portrait);assert(!first.clips.idle);
 for(let k=1;k<6;k++)old.send('idle',k);
 assert.equal(first.clips.idle.length,6);assert(!first.clips.attack);
 gear.equipped.blade='b';assert.equal(field.reset(),first);assert.equal(sessions.length,1);
 gear.equipped.blade='c';const second=field.reset();assert(old.signal.aborted);
 for(let k=0;k<7;k++)old.send('attack',k);
 old.resolve();await first.ready;
 assert(!second.clips.idle&&!second.clips.attack);assert.equal(second.mask,129);
 field.discard();sessions[1].resolve();await second.ready;await second.first;
});

test('early field gestures animate the real actor and end on input, timeout or slot change',async()=>{
 const {w,draw}=host(),field=w.window.LeafFieldPreview;
 let clock=0;w.performance={now:()=>clock};w.AbortController=AbortController;
 w.Story.paused=false;w.p.hp=100;w.p.map=0;w.p.vx=0;
 w.window.LeafFieldKit={async bake(sex,mask,copy,signal,portrait,loan,select){
  for(const [id,count] of Object.entries({idle:6,walk:6,attack:7,punch:6,rock:6,jump:7,hit:4}))
   for(let k=0;k<count;k++)if(!select||select(id,k))copy(id,k,330,{width:560,height:520},280,472);
 }};
 const surfaces=new Set();w.ctx.drawImage=img=>surfaces.add(img);
 for(const id of ['fruit','flower','farm']){
  w.p.story={id,status:'active',hoe:id==='farm'};w.MAPS[0].storyId={farm:'farm',flower:'flowers',fruit:'hill'}[id];
  if(id==='flower')w.p.gear={version:1,equipped:{blade:'a'},inventory:[{uid:'a',itemId:'iron_dagger'}]};
  const before=JSON.stringify(w.p);
  const actor=field.sync();await actor.ready;draw();surfaces.clear();
  field.harvest(id,[365,574]);
  for(let k=0;k<8;k++){clock+=54;assert(draw())}
  assert(surfaces.size>=4,id+' distinct poses');clock+=100;surfaces.clear();assert(draw());
  assert.deepEqual([...surfaces],[actor.clips.idle[0].surface]);
  field.harvest(id,[455,574]);clock+=210;w.p.vx=10;assert(draw());w.p.vx=0;
  surfaces.clear();assert(draw());assert.deepEqual([...surfaces],[actor.clips.idle[0].surface]);
  assert.equal(JSON.stringify(w.p),before);
 }
 field.harvest('farm',[455,574]);clock+=220;w.activeCharacterSlot=2;
 const actor=field.sync();await actor.ready;surfaces.clear();assert(draw());
 assert.deepEqual([...surfaces],[actor.clips.idle[0].surface]);
});
