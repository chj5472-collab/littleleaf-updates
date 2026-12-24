'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const root=process.env.LEAF_TEST_DIST||path.join(__dirname,'../overlay/dist');
const tick=()=>new Promise(resolve=>setImmediate(resolve));
function loader(){
 let code=fs.readFileSync(path.join(root,'title-screen.js'),'utf8');
 for(const [file,a,b] of require('./rules.json'))if(file==='title-screen.js'){
  assert.equal(code.split(a).length,2,a);
  code=code.replace(a,()=>b);
 }
 new vm.Script(code);
 const nodes={},surface={inert:false};
 const ctx=vm.createContext({URL,console,AbortController,document:{
  getElementById:id=>nodes[id]??={focus(){}},
  createElement:()=>({getContext:()=>({drawImage(){}})})
 },window:{setTimeout:(fn,ms)=>ms===15000?setTimeout(fn,ms):queueMicrotask(fn),clearTimeout}});
 const end=code.indexOf(' const titleScreen =');
 assert.ok(end>0);
 vm.runInContext(code.slice(0,end)+'}',ctx);
 let calls=0;
 return {ctx,nodes,surface,async enter(images){
  ctx.window.startLeafLoading(surface,()=>calls++,images,0);
  await tick();
  return calls;
 }};
}
test('map changes accept cached warrior sprites before and after gear composition',async()=>{
 const {ctx,nodes,surface,enter}=loader();
 const id='female-greatsword-side',image={complete:true,naturalWidth:32,naturalHeight:32,async decode(){}};
 const sheet={width:32,height:32,count:1,frames:[{}]};
 Object.assign(ctx,{p:{job:'warrior',equipment:{weapon:'greatsword',armor:false}},custom:{gender:'female'},portraitLayer:()=>image});
 Object.assign(ctx.window,{requestIdleCallback:fn=>queueMicrotask(fn),LeafJobLayers:{frame:()=>({})},
  LeafWarriorParts:{load:async()=>new Map([['assets/warrior/'+id+'.webp',sheet]]),render:()=>null}});
 vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/gear/warrior-field.js'),'utf8'),ctx);
 const art=()=>ctx.portraitLayer(id,'warrior');
 assert.equal(await enter([art()]),1);
 art();await tick();
 const cached=art();
 assert.notEqual(cached,image);
 assert.equal(typeof cached.decode,'undefined');
 for(let i=0;i<20;i++){
  assert.equal(await enter([image,art()]),i+2);
  assert.equal(surface.inert,false);
  assert.equal(ctx.window.leafLoading,false);
  assert.equal(nodes.loadingScreen.hidden,true);
 }
});
test('a broken map image blocks entry and retry reloads only the image',async()=>{
 const {nodes,enter,surface}=loader();
 const sprite={complete:true,naturalWidth:12};
 const bg={src:'file:///game/map.webp',complete:true,naturalWidth:0,async decode(){
  if(!this.src.includes('retry='))throw Error('failed');
  this.naturalWidth=100;
 }};
 assert.equal(await enter([sprite,bg]),0);
 assert.equal(nodes.retryLoading.hidden,false);
 assert.equal(surface.inert,true);
 nodes.retryLoading.onclick();await tick();
 assert.equal(nodes.loadingScreen.hidden,true);
 assert.equal(surface.inert,false);
 assert.equal('src' in sprite,false);
 assert.equal(await enter([sprite,bg]),2);
});

// Exercise the game's entry list and actual wardrobe caches. Only image IO,
// painting and unrelated map scenery are simulated.
const read=file=>fs.readFileSync(path.join(root,file+'.js'),'utf8');
let game=read('game');
for(const [file,a,b] of require('./rules.json'))if(file==='game.js'){
 assert.equal(game.split(a).length,2,a);
 game=game.replace(a,()=>b);
}
const catalog=vm.runInNewContext(
 fs.readFileSync(path.join(__dirname,'dist/gear/job-sheets.js'),'utf8')+';window.LeafJobSheets.sheets',{window:{}});
function extract(file,...names){
 const src=read(file);
 return names.map(name=>{
  const start=src.indexOf('function '+name+'(');
  assert.ok(start>=0,name);
  return src.slice(start,src.indexOf('\n}',start)+2);
 }).join('\n');
}
const entry=game.slice(game.indexOf('function mapEntryImages('),game.indexOf('function prepareChangedPlayerArt('));
const sources=entry+extract('adventurer','equippedFrontImage','warriorImage','characterFrontImages')+
 extract('mage','mageAppearanceImage')+extract('fighter','fighterImage','fighterEquipmentArt');
for(const job of ['warrior','mage','archer','fighter'])for(const gender of ['male','female']){
 test(job+' '+gender+' equipped map entry across weapon kits',async()=>{
  const sheets=catalog.filter(s=>s.job===job&&s.sex===gender&&s.move==='front'&&s.kit!=='unarmed');
  assert.ok(sheets.length>=3);
  const items=Object.fromEntries(sheets.map(s=>[s.kit,true]));
  const index=new Map(sheets.map(s=>[s.path,{...s,frames:Array.from({length:s.count},()=>({l:0,t:0}))}])),images=new Map();
  class Image{
   complete=true;
   set src(value){
    this.url=value;
    const sheet=index.get(value.split('?')[0]);
    this.naturalWidth=sheet?.width||32;this.naturalHeight=sheet?.height||32;
   }
   get src(){return this.url}
   async decode(){}
  }
  function sprite(src){
   if(!images.has(src)){const i=new Image();i.src=src;images.set(src,i)}
   return images.get(src);
  }
  const {ctx,enter,nodes}=loader(),look={armor:'equipped'};
  const parts={load:async()=>index,loadPack:async()=>index};
  Object.assign(ctx,ctx.window,{Image,performance,requestIdleCallback:fn=>queueMicrotask(fn),
   p:{job,equipment:{armor:true}},custom:{gender},JOB_ITEMS:{[job]:items},currentWeapons:()=>items,
   MAPS:[{storyId:'a'},{storyId:'b'}],StoryField:{images:()=>[]},StoryMotionArt:{images:()=>[]},starterSceneImages:i=>[sprite('field'+i)],travelPortalArt:null,levelUpArt:null,
   JOB_GATE:-1,GIYU_TRAINING:-1,KING_WELCOME:-1,KING_LOBBY:-1,KING_COURT:-1,
   LeafWarriorParts:parts,LeafMageParts:parts,LeafArcherParts:parts,LeafFighterParts:parts,
   LeafFirstJob:{load:()=>({look})},LeafSharedWear:{current:()=>look},
   LeafSharedArmor:{render:()=>({image:{},rect:[0,0,1,1,0,0]})},LeafJobLayers:{frame:()=>({sx:0,sy:0})},
   fighterArt:new Map(),fighterArtVersions:{},drawFighterSprite(){},
   portraitLayer:(id,folder)=>sprite('assets/'+folder+'/'+id+'.webp'),
   hasStaffBolt:k=>['staff','distanceStaff','spellbook'].includes(k),hasBasicBolt:k=>!!k,
   staffBoltArt:id=>sprite(id)});
  ctx.window=ctx;
  ctx.setTimeout=(fn,ms)=>ms===5000?undefined:ms===15000?setTimeout(fn,ms):queueMicrotask(fn);
  ctx.document.createElement=()=>({getContext:()=>({drawImage(){},clearRect(){}})});
  for(const [name] of sources.matchAll(/\bis[A-Z]\w+(?=\()/g))ctx[name]=()=>false;
  vm.runInContext(sources,ctx);
  const file=['mage','warrior'].includes(job)?'warrior':job;
  vm.runInContext(fs.readFileSync(path.join(__dirname,'dist/gear/'+file+'-field.js'),'utf8'),ctx);
  let calls=0;
  for(const sheet of sheets){
   ctx.p.equipment.weapon=sheet.kit;
   assert.equal(await enter(ctx.mapEntryImages(0)),++calls);
   ctx.mapEntryImages(1);await tick();
   const face=ctx.equippedFrontImage();
   assert.equal(typeof face.decode,'undefined',sheet.path);
   assert.equal(face.naturalWidth,sheet.width);
   for(let n=0;n<20;n++){
    const list=ctx.mapEntryImages(n%2);
    assert.ok(list.includes(face));
    assert.equal(await enter(list),++calls);
    assert.equal(nodes.loadingScreen.hidden,true);
    assert.equal(ctx.leafLoading,false);
   }
  }
 });
}
