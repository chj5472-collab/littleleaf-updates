'use strict';
// Exercise the registered fields and game camera with simulated HUD rectangles.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const src=read('dist/gear/hud-overlap.js'),game=read('../overlay/dist/game.js');
const rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
function scene(expanded=false){
 const events={},observed=new Set(),frames=[],changes=[];
 let reads=0,resized;
 const event=(name,fn)=>{events[name]=fn};
 function node(id,area=rect(0,0,0,0)){
  return {id,area,mode:null,addEventListener:event,
   getBoundingClientRect(){reads++;return this.area},
   setAttribute(k,v){assert.equal(k,'data-leaf-overlap');this.mode=v;changes.push([id,v])},
   removeAttribute(k){assert.equal(k,'data-leaf-overlap');this.mode=null;changes.push([id,null])}};
 }
 const world=node('world',rect(0,0,1280,720)),paper=node('paper');
 const quest=node('questPanel',rect(1000,66,265,138));
 quest.querySelector=sel=>sel==='.quest-paper'?paper:null;quest.open=true;
 const rack=node('quickRack'),stack=node('quickStack'),slots=[];
 for(let i=0;i<6;i++)slots.push(node('slot',rect(950+53*i,532,50,50)));
 // The navigation extension is absolutely positioned outside the main grid.
 const nav=node('navigation',rect(790,625,50,50));slots.push(nav);
 rack.querySelectorAll=s=>s==='.slot'?slots:[];
 stack.contains=n=>n===rack;
 const nodes={world,questPanel:quest,quickStack:stack,quickRack:rack,extraQuickbar:node('extraQuickbar'),game:node('game')};
 const p={x:1073,y:574,level:8,story:{id:'watch',status:'active',count:0,place:'mushroom',items:[]}};
 const w=vm.createContext({p,started:true,menuOpen:null,cam:0,mobs:[],time:0,MAPS:[],ElinaHome:{},
  FIELD:{},WORLD:2370,W:1280,H:720,GROUND:574,action:null,projectiles:[],jobFX:[],
  $:id=>nodes[id],document:{readyState:'loading',addEventListener:event},addEventListener:event,
  requestAnimationFrame:fn=>frames.push(fn),ResizeObserver:class{
   constructor(fn){resized=fn}observe(n){observed.add(n)}disconnect(){observed.clear()}
  },StoryTrial:{active:()=>!!w.trial},StoryEvents:{active:()=>!!w.event},StoryDialogue:{active:()=>!!w.dialogue},
  spawn:(x,y=574)=>({home:x,x,y,base:y,seed:0,alive:true})});
 w.window=w;
 let files=['dist/maps/story-field.js','dist/maps/elina-yard.js'];
 if(expanded){
  let html=read('../overlay/dist/index.html');
  for(const [target,a,b] of require('./rules.json'))if(target==='index.html')html=html.replace(a,()=>b);
  files=Array.from(html.matchAll(/src="(maps\/[-a-z]+\.js)"/g),m=>'dist/'+m[1]);
  w.Image=class{};w.matchMedia=()=>({matches:false});
 }
 for(const file of [...files,'story.js'])vm.runInContext(read(file),w);
 const story=vm.runInContext('Story',w);story.register(w.MAPS);p.map=story.ids.mushroom;
 vm.runInContext(game.match(/const fieldArtScale=\{[^}]+\};/)[0]+'\n'+game.match(/function cameraForPlayer\(\)\{[\s\S]*?\n\}/)[0],w);
 vm.runInContext(src,w);assert.equal(frames.length,0);events.DOMContentLoaded();
 function frame(ms=0,cam=w.cameraForPlayer()){
  assert.equal(frames.length,1);w.cam=cam;frames.shift()(ms);
 }
 const states=()=>[quest.mode,rack.mode];
 return {p,w,story,world,quest,paper,slots,rack,stack,nav,frame,events,resized,observed,states,changes,reads:()=>reads};
}
const cap=(x,y)=>({x,y,alive:true,monsterId:'mushroom_slime'});
test('the development overlay loads both HUD assets once after story and gear UI without changing input',()=>{
 let html=read('../overlay/dist/index.html');
 for(const [target,a,b] of require('./rules.json'))if(target==='index.html'){
  assert.equal(html.split(a).length,2);html=html.replace(a,()=>b);
 }
 for(const ext of ['css','js'])assert.equal(html.split('gear/hud-overlap.'+ext).length,2);
 assert(html.indexOf('gear/hud-overlap.js')>html.indexOf('gear/live.js'));
 for(const id of ['questPanel','quickRack','extraQuickbar','quickStack','world'])assert(html.includes('id="'+id+'"'));
 const css=read('dist/gear/hud-overlap.css');
 assert.match(css,/prefers-reduced-motion/);assert.match(css,/:hover/);assert.match(css,/:focus-visible/);
 assert.doesNotMatch(css,/pointer-events|display:|visibility:|#quickStack|#leaf-hunt-log/);
 assert.doesNotMatch(src,/preventDefault|stopPropagation|localStorage|save\(|\.getContext\(/);
});
test('a live redcap on the upper-right platform fades only the quest; death, camera and edge release work',()=>{
 const {p,w,frame,states}=scene();
 const ledge=w.MAPS[p.map].platforms.find(b=>b.y===165);
 const m=cap(ledge.x+ledge.w/2,ledge.y);w.mobs.push(m);
 const before=JSON.stringify({p,m});frame();assert.equal(w.cam,561);
 assert.deepEqual(states(),['monster',null]);assert.equal(JSON.stringify({p,m}),before);
 m.alive=false;frame(100);assert.equal(states()[0],'monster');
 frame(121);assert.deepEqual(states(),['',null]);
 m.alive=true;frame(130,0);assert.equal(states()[0],'');
 frame(145);assert.equal(states()[0],'monster');
 p.x=2220;frame(300);assert.equal(w.cam,1090);assert.deepEqual(states(),['','player']);
 p.x=1260;frame(430);assert.deepEqual(states(),['','']);
});
test('foot overlap at the exit and a cap under the quest are independent, with player priority',()=>{
 const {p,w,quest,frame,states,slots}=scene();
 const ledge=w.MAPS[p.map].platforms.find(b=>b.x===1980);
 p.x=2220;w.mobs.push(cap(ledge.x+ledge.w/2,ledge.y));frame();assert.deepEqual(states(),['monster','player']);
 p.y=ledge.y;frame(150);assert.deepEqual(states(),['player','']);
 p.y=457;frame(170);assert.deepEqual(states(),['monster','']);
 w.mobs.push(cap(2220,574));frame(180);assert.deepEqual(states(),['monster','monster']);
 quest.hidden=true;frame(200);assert.deepEqual(states(),['','monster']);
 for(const slot of slots)slot.hidden=true;
 frame(650);assert.deepEqual(states(),['','']);
});
test('collapsed quest, absolute navigation, empty gaps and a moved settings rack use only visible boxes',()=>{
 const {p,w,frame,quest,rack,stack,paper,states,events,resized}=scene();
 quest.area=rect(1000,8,260,28);paper.area=rect(1000,40,260,145);
 w.mobs.push(cap(1700,165));frame();assert.equal(states()[0],'monster');
 quest.open=false;events.toggle();frame(160);assert.equal(states()[0],'');
 p.x=1990;p.y=574;frame(200,1090);assert(!rack.mode);
 p.x=1900;p.y=643;frame(220,1090);assert.equal(rack.mode,'player');
 stack.contains=()=>false;resized();frame(230);assert(!rack.mode);
});
test('aspect fit centers letterboxing and ignores slots outside the actual world when the device rotates',()=>{
 const {p,w,world,quest,slots,frame,events,states}=scene();
 p.x=2220;world.area=rect(40,20,640,520);quest.area=rect(548,142,120,70);
 w.mobs=[cap(2160,165)];slots[0].area=rect(590,375,30,35);
 frame();assert.deepEqual(states(),['monster','player']);
 // After rotation the game is pillarboxed. A mobile key strip below the canvas must stay opaque.
 world.area=rect(10,4,800,360);quest.area=rect(620,40,105,70);events.resize();
 frame(150);assert.deepEqual(states(),['monster','']);
 quest.area=rect(10,4,60,360);slots[0].area=rect(630,260,40,40);
 events.scroll();frame(310);assert.deepEqual(states(),['','player']);
 world.area=rect(0,0,0,0);events.resize();frame(320);assert.deepEqual(states(),['','']);
});
test('crystal hunt keeps upper slimes and the cave entrance visible',()=>{
 const {w,p,story,frame,states}=scene();
 p.map=story.ids.crystal;w.WORLD=w.MAPS[p.map].width;
 Object.assign(p,{x:1800,y:574,level:9,story:{id:'test',status:'active',count:0,place:'crystal',items:[]}});
 const gem={x:1690,y:260,alive:true,walking:true,monsterId:'crystal_slime'};
 w.mobs=[gem];frame(0);assert.deepEqual(states(),['monster','player']);
 p.x=400;gem.x=1079;gem.y=164;frame(160);assert.deepEqual(states(),['monster','']);
 gem.alive=false;frame(300);assert.deepEqual(states(),['','']);
 p.map=story.ids.cave;frame(500);assert.deepEqual(states(),[null,null]);
});
test('no opacity changes outside live hunting fields, including pause, menu, dialogue, F8 and map handoff',()=>{
 const {w,p,story,states,frame,events,observed}=scene();
 p.x=2220;const map=p.map;
 for(const [target,key,v] of [[w,'menuOpen','skills'],[w,'started',false],[w,'leafLoading',true],[story,'paused',true],
   [w,'trial',true],[w,'dialogue',true],[w,'event',true],[p,'map',story.ids.training]]){
  frame(0);assert.equal(states()[1],'player');assert(observed.size);
  const old=target[key];target[key]=v;frame(1);assert.deepEqual(states(),[null,null],key);
  assert.equal(observed.size,0);target[key]=old;
 }
 assert.equal(p.map,map);frame(2);w.document.hidden=true;events.visibilitychange();assert.deepEqual(states(),[null,null]);
 w.document.hidden=false;events.visibilitychange();frame(3);assert.equal(states()[1],'player');
 events.pagehide();assert.equal(observed.size,0);assert.deepEqual(states(),[null,null]);
});
test('a collection revisit still uses the field while a redcap hops, takes damage or strikes',()=>{
 const {p,w,quest,frame,states}=scene();
 p.story.huntTrip='collection';p.x=2220;
 const mob=cap(2140,260);w.mobs.push(mob);
 quest.area=rect(1000,66,265,90);frame();assert.equal(states()[0],null);
 mob.walking=true;frame(20);assert.equal(states()[0],'monster');
 mob.hurt=.2;frame(160);assert.equal(states()[0],'');
 mob.hurt=0;mob.strikeEnd=.4;frame(300);assert.equal(states()[0],'');
 w.time=.5;frame(450);assert.deepEqual(states(),['monster','player']);
});
test('stationary actors do not cause per-frame DOM measurements, writes or offscreen false hits',()=>{
 const {p,w,frame,changes,reads,states,quest}=scene();
 p.x=2220;quest.area=rect(1000,20,320,160);
 w.mobs=Array.from({length:11},(_,i)=>cap(2440+i*12,165));
 w.mobs.push({...cap(2220,165),monsterId:'grass_slime'});
 frame();assert.deepEqual(states(),[null,'player']);const n=reads();
 for(let t=1;t<400;t++)frame(t);assert.equal(reads(),n);assert.equal(changes.length,1);
 frame(401);assert.equal(reads(),n*2);
 p.map=-1;frame(420);for(let t=421;t<900;t++)frame(t);
 assert.equal(reads(),n*2);assert.equal(changes.length,2);
});

test('the right exit fades only the rack on all 14 outdoor maps, then walking away restores it',()=>{
 const {w,p,story,frame,states}=scene(true);
 const expanded=w.MAPS.filter(map=>map.storyId&&map.storyId!=='home');
 assert.equal(expanded.length,14);
 let t=0;
 for(const map of expanded){
  p.map=story.ids[map.storyId];w.WORLD=map.width;
  p.y=w.GROUND;p.vy=0;story.camera.enter(map);
  // Use the normal right edge and camera follow, without forcing the viewport.
  p.x=story.portalX();story.camera.tick(map,0);
  frame(t+=200);
  const point=story.camera.screen(p.x,p.y);
  assert.deepEqual([point.x,point.y],[1130,574],map.storyId);
  assert.deepEqual(states(),[null,'player'],map.storyId);
  p.x=map.width/2;
  frame(t+=100);assert.equal(states()[1],'player',map.storyId);
  frame(t+=30);assert.deepEqual(states(),[null,''],map.storyId);
 }
});

test('vertical follow switches the overlapping panel and the interior clears an active fade',()=>{
 const {w,p,story,frame,states}=scene(true);
 let t=0,count=0;
 for(const map of w.MAPS){
  if(!map.highlands||map.height<=720)continue;
  count++;p.map=story.ids[map.storyId];w.WORLD=map.width;
  p.x=story.portalX();p.y=574;story.camera.enter(map);
  frame(t+=200);assert.equal(states()[1],'player',map.storyId);
  p.y=180;story.camera.focus(null);
  frame(t+=200);assert.deepEqual(states(),['player','']);
  story.camera.tick(map,0);frame(t+=200);
  assert.deepEqual(states(),['',''],map.storyId);
 }
 assert.equal(count,6); // FIELD-COMPACT keeps the other outdoor maps at 720px.
 p.y=w.GROUND;story.camera.enter(w.MAPS[p.map]);frame(t+=200);
 assert.equal(states()[1],'player');
 p.map=story.ids.home;frame(t+1,0);assert.deepEqual(states(),[null,null]);
});
