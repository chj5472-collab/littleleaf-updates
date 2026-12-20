'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function setup(volume=.42){
 let now=0,frame,visibility,key,enters=0;
 const node=()=>({style:{},focus(){},querySelector:()=>node()});
 const leaf={hidden:true,ended:false,currentTime:0,plays:0,pauses:0,
  play(){this.plays++;return Promise.resolve()},pause(){this.pauses++},
  removeAttribute(k){delete this[k]},load(){this.currentTime=0;this.ended=false}};
 const screen={setAttribute(){},showModal(){},close(){},querySelector:k=>k==='.ls-leaf'?leaf:node()};
 const gain=value=>({value,cancelAndHoldAtTime(){},linearRampToValueAtTime(n){this.value=n}});
 const bus={music:{gain:gain(1)},fx:{gain:gain(.8)},ac:{currentTime:12}};
 const document={hidden:false,body:{append(){},classList:{add(){},remove(){}}},
  createElement:()=>screen,getElementById:()=>node(),addEventListener(k,fn){if(k==='visibilitychange')visibility=fn}};
 const c={p:{map:0,x:1756,y:574,vx:0,vy:0,dir:1,story:{id:'dream',status:'ready',prologue:'walk'}},
  MAPS:[{storyId:'homeYard',width:2172},{storyId:'home',width:1280}],StoryField:{monsters:{}},
  activeCharacterSlot:0,W:1280,H:720,WORLD:2172,GROUND:574,cam:892,menuOpen:false,action:null,
  document,clearHeldInputs(){},started:true,hud(){},save(){},cameraForPlayer:()=>892,keyName:k=>k,bindings:{talk:'Space'},
  loadMap(i){c.p.map=i;enters++},leafSound:{storyBus:()=>bus,sceneVolume:()=>volume},
  StoryDialogue:{open(){c.spoke=true},active:()=>!!c.spoke},performance:{now:()=>now},
  addEventListener(k,fn){if(k==='keydown')key=fn},requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame(){frame=null}};
 c.window=c;
 const [story,pro,events]=vm.runInNewContext(['story.js','dist/maps/elina-yard.js','dist/events/sequence.js'].map(read).join('\n')+
  '\nObject.assign(Story.ids,{homeYard:0,home:1});StoryPrologue.connect(ElinaYard.site);[Story,StoryPrologue,StoryEvents]',c);
 const step=ms=>{for(let n=0;n<ms&&frame;n+=50){now+=50;frame(now)}};
 const hide=v=>{document.hidden=v;visibility()};
 const esc=()=>key({code:'Escape',preventDefault(){},stopImmediatePropagation(){}});
 return {c,story,pro,events,step,hide,leaf,esc,bus,enters:()=>enters};
}
test('door pans to the bough, score follows the video, then Elina speaks once inside',async()=>{
 const {c,story,pro,events,step,leaf,bus,hide,enters}=setup(.21);
 assert(pro.enter());assert(events.active());step(950);assert.equal(leaf.plays,0);
 step(50);assert.equal(leaf.volume,.21);assert.equal(leaf.hidden,false);assert.equal(leaf.plays,1);
 assert(fs.existsSync(__dirname+'/dist/'+leaf.src));
 assert.equal(bus.music.gain.value,0);assert.equal(bus.fx.gain.value,0);
 pro.enter();assert.equal(leaf.plays,1);
 hide(true);step(12000);assert.equal(leaf.pauses,1);assert(events.active());
 hide(false);assert.equal(leaf.plays,2);
 for(let i=1;i<=43;i++){leaf.currentTime=i*.25;step(250)}
 assert.equal(enters(),0);leaf.ended=true;step(50);await Promise.resolve();
 assert.equal(enters(),1);assert.equal(c.p.story.prologue,'inside');assert(!story.paused);
 assert.equal(leaf.src,undefined);assert.equal(bus.music.gain.value,1);assert.equal(bus.fx.gain.value,.8);
 pro.tick();assert(c.spoke);assert.equal(c.p.story.prologue,'entered');
});
test('skips during pan or film, muted music, errors and a stalled decoder cannot block entry',async()=>{
 for(const mode of ['pan','skip','error','stall','reject']){
  const {pro,step,leaf,esc,bus,enters}=setup(0);
  if(mode==='reject')leaf.play=()=>Promise.reject(new Error('decode'));
  pro.enter();
  if(mode==='pan')esc();
  else{
   step(1050);assert(leaf.muted);await Promise.resolve();
   if(mode==='skip')esc();
   if(mode==='error')leaf.error={code:3};
   step(3000);
  }
  await Promise.resolve();assert.equal(enters(),1,mode);
  assert.equal(bus.music.gain.value,1);assert.equal(bus.fx.gain.value,.8);assert(!leaf.src);
 }
});
test('cancel, map changes and a preview restore the mix without advancing the prologue',async()=>{
 for(const mode of ['cancel','map','preview']){
  const {c,events,pro,step,leaf,bus,enters}=setup();
  if(mode==='preview')events.play([{type:'leaf',ms:10750,x:330}],{preview:true});
  else pro.enter();
  step(1100);assert.equal(bus.music.gain.value,0);
  if(mode==='map')c.p.map=1;
  else if(mode==='cancel')events.cancel();
  else leaf.ended=true;
  step(100);await Promise.resolve();assert(!events.active());
  assert.equal(enters(),0);assert.equal(c.p.story.prologue,'walk');assert.equal(bus.music.gain.value,1);
  assert(!leaf.src);
 }
});
test('a browser blocking audible playback falls back to picture only and clears on skip',async()=>{
 const {pro,step,leaf,esc,bus,enters}=setup();
 leaf.play=()=>{leaf.plays++;return leaf.muted?Promise.resolve():Promise.reject({name:'NotAllowedError'})};
 pro.enter();step(1000);await Promise.resolve();assert.equal(leaf.plays,2);assert(leaf.muted);
 esc();await Promise.resolve();assert.equal(enters(),1);assert.equal(bus.music.gain.value,1);
});
test('the video gain follows both the saved master and music levels',()=>{
 let src=read('../overlay/dist/audio.js');
 for(const [file,from,to] of require('./rules.json'))if(file==='audio.js'){
  assert.equal(src.split(from).length,2);src=src.replace(from,()=>to);
 }
 for(const [master,music] of [[10,10],[10,0],[0,10],[5,7]]){
  const volume=vm.runInNewContext(src+';leafSound.sceneVolume()',{
   document:{addEventListener(){}},window:{addEventListener(){}},
   localStorage:{getItem:()=>JSON.stringify({master,music})}
  });
  assert.equal(volume,.42*master*music/100);
 }
});
