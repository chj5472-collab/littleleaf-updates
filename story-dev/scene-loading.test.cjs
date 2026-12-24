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
