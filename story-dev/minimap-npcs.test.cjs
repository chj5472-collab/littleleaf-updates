'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
function scene(){
 const dots=[],noop=()=>{};
 const ctx=new Proxy({arc(x,y,r){if(r===2.4)dots.push([x,y])}},{get:(obj,k)=>obj[k]??noop});
 const c=vm.createContext({
  p:{skills:{},level:1,coins:0,x:448,y:574},activeCharacterSlot:0,
  MAPS:[],mobs:[],W:1280,H:720,GROUND:574,WORLD:2000,JOB_GATE:100,ElinaHome:{shadows:noop,door:noop},
  started:true,cam:0,menuOpen:false,cameraForPlayer:()=>0,bindings:{},keyName:k=>k,
  spawn:(x,y=574)=>({x,y,base:y,home:x,alive:true}),maxHP:()=>100,maxMP:()=>100,
  msg:noop,hud:noop,save:noop,xpToNextLevel:()=>101,gainXP:noop,
  initializeStats:noop,restoreCharacterQuickbar:noop,StoryRewards:{show:noop},
  performance,Image:class{},ctx,block:noop,ellipse:noop,round:noop,text:noop,drawTravelPortal:noop,
  StoryRaid:{house:noop,flames:noop},StoryMotionArt:{actor:()=>true,prepareActor:noop},StoryEvents:{active:()=>false},
  StoryDialogue:{active:()=>false},time:0,platforms:[],druidGardenRank:()=>0,
  previousMapIndex:noop,nextMapIndex:noop,KING_LOBBY:-1,kingFight:false,$:()=>({getContext:()=>ctx})
 });
 c.window=c;
 for(const file of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard','story','dist/events/actors'])
  vm.runInContext(read(file+'.js'),c,{filename:file+'.js'});
 const [s,a]=vm.runInContext('[Story,StoryActors]',c);
 s.register(c.MAPS);
 c.loadMap=i=>{c.p.map=i;c.WORLD=c.MAPS[i].width;s.arrive()};
 const px=x=>Math.round(5+x/c.WORLD*170);
 function frame(draw=()=>a.drawMinimap(ctx,px,()=>38,null)){
  dots.length=0;a.beginFrame();s.scenery();draw();return dots.slice();
 }
 return {s,a,c,frame,px};
}
test('heal guests, then both merchants, then Veron alone after the knife hand-in',()=>{
 const {s,c,frame,px}=scene();
 s.jump('heal');
 assert.deepEqual(frame(),[[px(585),21],[px(480),21]]);
 Object.assign(c.p.story,{status:'active',count:1});s.complete();
 assert.equal(s.current().id,'knife');
 assert.deepEqual(frame(),[[px(448),21],[px(692),21]]);
 Object.assign(c.p.story,{status:'active',count:1});s.complete();
 assert.equal(s.current().id,'flower');assert.equal(s.marker(),null);
 c.cam=1100;
 assert.deepEqual(frame(),[[px(448),21]]);
 c.loadMap(s.ids.flowers);assert.deepEqual(frame(),[[px(480),21]]);
 c.p.story.status='active';assert.deepEqual(frame(),[]);
 c.loadMap(s.ids.village);assert.deepEqual(frame(),[[px(448),21]]);
 s.jump('ash');assert.deepEqual(frame(),[]);
});
test('moving Robin follows the cue, including fade and off-camera travel',()=>{
 const {s,a,c,frame,px}=scene();
 s.jump('alarm');c.p.x=1000;c.action=null;c.p.story.actorCue='alarm';
 let move;
 c.StoryEvents.play=steps=>{move=steps.find(x=>x.type==='actor').update;return new Promise(()=>{})};
 a.tick();assert.deepEqual(frame(),[]);
 move(.5);assert.deepEqual(frame(),[[px(290+598*(1-.5**1.3)),21]]);
 move(1);assert.deepEqual(frame(),[[px(888),21]]);
});
test('installed local map shows the NPC above an overlapping player', {skip:!process.env.LEAF_TEST_DIST},()=>{
 let src=fs.readFileSync(process.env.LEAF_TEST_DIST+'/game.js','utf8');
 for(const [file,before,after] of JSON.parse(read('rules.json')))if(file==='game.js'){
  assert.equal(src.split(before).length,2);src=src.replace(before,()=>after);
 }
 assert.match(src,/StoryActors.beginFrame\(\); draw\(\)/);
 const {s,c,frame,px}=scene();
 s.jump('flower');c.p.story.history.heal={};c.loadMap(s.ids.village);
 const draw=vm.runInContext(src.slice(src.indexOf('function drawLocalMap()'),src.indexOf('let nextMapDraw'))+';drawLocalMap',c);
 assert.deepEqual(frame(draw),[[px(c.p.x),21]]);
});
test('camp merchant uses the traveller sprite, not the tent anchor',()=>{
 const {c,a,s,px}=scene();
 c.WindForest={makeAmbience(){}};
 c.Image=class{naturalWidth=1};
 c.ctx.createLinearGradient=c.ctx.createRadialGradient=()=>({addColorStop(){}});
 const camp=vm.runInContext(read('dist/maps/campfire.js')+';Campfire',c);
 s.jump('paths');
 const shop=c.MAPS[c.p.map].shop;
 const view=camp.forShop(shop,()=>c.p);
 a.beginFrame();assert.equal(view.draw(c.ctx,0,c.W,1),true);
 const xs=[];c.ctx.arc=x=>xs.push(x);
 a.drawMinimap(c.ctx,px,()=>38,null);
 assert.deepEqual(xs,[px(shop.x-66)]);
});
test('quest NPCs appear on arrival and disappear when hidden across story fields',()=>{
 const {s,frame,px}=scene();
 for(const id of ['farm','grass','fruit','stone','rescue','stat','hunt','paths','try','test','boss']){
  s.jump(id);
  assert.deepEqual(frame(),[[px(480),21]],id);
  s.toggle();assert.deepEqual(frame(),[],id);
 }
});
test('all story stages restore exactly their visible speakers, without leaking old pins or solo targets',()=>{
 const {s,c,frame,px}=scene();
 for(const q of s.stages){
  s.jump(q.id);c.p.story.history={};
  const xs=q.id==='heal'?[585,480]:q.npc==='모험가'?[]:[q.id==='knife'?692:q.id==='alarm'?1510:480];
  const expected=xs.map(x=>[px(x),21]);
  assert.deepEqual(frame(),expected,q.id);
  const saved=JSON.stringify(c.p);
  c.loadMap(s.ids.ruins);assert.deepEqual(frame(),[],q.id);
  c.p=JSON.parse(saved);s.restore();c.loadMap(c.p.map);
  assert.deepEqual(frame(),expected,q.id+' reload');
 }
});
test('village replay keeps old receipts but does not draw a shop over Mia or Elina',()=>{
 const {s,c,frame,px}=scene();
 c.p.story={history:{heal:true}};
 for(const id of ['meal','heal']){
  s.jump(id);
  assert.equal(s.shopAt(448,574),null);
  assert.deepEqual(frame(),(id==='heal'?[585,480]:[480]).map(x=>[px(x),21]));
 }
 s.jump('knife');assert.equal(s.shopAt(448,574).target,'veron');
 assert.deepEqual(frame(),[[px(448),21],[px(692),21]]);
});
test('patched hall, overlook and four mentor rooms use the correct NPC pins', {skip:!process.env.LEAF_TEST_DIST},()=>{
 let src=fs.readFileSync(process.env.LEAF_TEST_DIST+'/game.js','utf8');
 for(const [file,a,b] of JSON.parse(read('rules.json')))if(file==='game.js')src=src.replace(a,()=>b);
 const {s,c,a,px}=scene(),dots=[];
 c.ctx.arc=(x,y,r)=>{if(r===2.4)dots.push(x)};
 Object.assign(c,{SkyTrial:{hallStones:[144,373,918,1150]},MENTORS:{},isSafeMap:()=>true,inAdvancementRoom:()=>false});
 c.MAPS[c.JOB_GATE]={};s.installPaths(c.MAPS);
 const draw=vm.runInContext(src.slice(src.indexOf('function drawLocalMap()'),src.indexOf('let nextMapDraw'))+';drawLocalMap',c);
 function pins(i,actor){
  dots.length=0;c.p.map=i;c.WORLD=c.MAPS[i].width;a.beginFrame();
  if(actor)a.sprite('레온',actor,1);
  draw();return dots.slice();
 }
 assert.deepEqual(pins(c.JOB_GATE),[]);
 assert.deepEqual(pins(s.ids.homeYard),[]);
 assert.deepEqual(pins(s.ids.ridge,350),[px(350)]);
 for(const [i,job] of ['warrior','mage','archer','fighter'].entries()){
  const x=510+125*i;c.MENTORS[job]={x};
  const index=c.MAPS.push({room:true,job,width:1920})-1;
  assert.deepEqual(pins(index),[px(x)],job);
 }
 // Use the installed safety and instructor branches for post-advancement maps.
 Object.assign(c,{CAPITAL_GATE:201,KING_COURT:202,KING_LOBBY:203,KING_WELCOME:204,GIYU_TRAINING:205,WELCOME_MENTOR_X:690});
 vm.runInContext(src.match(/^function inAdvancementRoom.*$/m)[0]+'\n'+src.match(/^const isSafeMap=.*$/m)[0],c);
 for(const [i,x] of [[200,350],[201,null],[202,null],[203,350],[204,690],[205,690],[206,null]]){
  c.MAPS[i]={width:2000,capitalStage:i===206?1:null};
  assert.deepEqual(pins(i),x===null?[]:[px(x)],String(i));
 }
});
test('quest labels fit both camera edges without moving the speaker or the minimap pin',()=>{
 const {s,c,frame,px}=scene(),labels=[];
 c.round=(_,x,y,w)=>{if(y===412)labels.push([x,x+w])};
 s.jump('alarm');
 for(const [view,x] of [[0,64],[300,1576]]){
  c.cam=view;c.p.x=x;c.p.story.actorX=x;
  assert.deepEqual(frame(),[[px(x),21]]);
  const [l,r]=labels.pop();assert(l>=view&&r<=view+c.W);
  assert.equal(s.marker(),x);
 }
 c.cam=500;c.p.story.actorX=64;
 assert.deepEqual(frame(),[[px(64),21]]);assert.equal(labels.length,0);
});
