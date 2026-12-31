'use strict';
// Exercise the registered fields and game camera with simulated HUD rectangles.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const src=read('dist/gear/hud-overlap.js'),game=read('../overlay/dist/game.js');
test('the development overlay loads both HUD assets once after story and gear UI without changing input',()=>{
 let html=read('../overlay/dist/index.html');
 for(const [target,a,b] of require('./rules.json'))if(target==='index.html'){
  assert.equal(html.split(a).length,2);html=html.replace(a,()=>b);
 }
 for(const ext of ['css','js'])assert.equal(html.split('gear/hud-overlap.'+ext).length,2);
 assert(html.indexOf('gear/hud-overlap.js')>html.indexOf('gear/live.js'));
 for(const id of ['questPanel','quickRack','extraQuickbar','quickStack','world'])assert(html.includes('id="'+id+'"'));
 const css=read('dist/gear/hud-overlap.css');
 assert.match(css,/opacity:1!important/);
 assert.doesNotMatch(css,/pointer-events|display:|visibility:|#quickStack|#leaf-hunt-log/);
 assert.doesNotMatch(src,/preventDefault|stopPropagation|requestAnimationFrame/);
});
function scene(slots=false){
 let time=0,reads=0,resize;
 const board={left:960,top:45,width:300,height:340},world={left:0,top:0,width:1280,height:720};
 function node(r){
  return {addEventListener(){},getBoundingClientRect(){reads++;return {...r,right:r.left+r.width,bottom:r.top+r.height}},
   setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]}};
 }
 const nodes={questPanel:node(board),world:node(world),quickRack:node({})};
 if(slots){
  nodes.quickRack=node({left:736,top:503,width:528,height:179});
  nodes.quickStack={contains:r=>r===nodes.quickRack};
 }
 nodes.quickRack['data-leaf-overlap']='player';
 const c={W:1280,H:720,menuOpen:false,performance:{now:()=>time},addEventListener(){},
  ResizeObserver:class{constructor(cb){resize=cb}observe(){}},
  document:{getElementById:k=>nodes[k],querySelectorAll:()=>[nodes.quickRack]}};
 c.window=c;vm.runInNewContext(src,c);
 return {nodes,c,board,world,resize,reads:()=>reads,tick:(x,y,dt=16)=>{
  time+=dt;c.LeafQuestOverlap(x,y,.85);if(!slots)assert(!nodes.quickRack['data-leaf-overlap']);
  return nodes.questPanel['data-leaf-overlap']==='player';
 }};
}
test('tracker fades for head and side overlaps only and restores with a small exit margin',()=>{
 const {tick,reads}=scene();
 assert(!tick(640,360));assert(!tick(1080,574));assert(tick(1080,485));
 assert(tick(917,380));assert(!tick(900,380));assert.equal(reads(),2);
 assert.match(read('dist/gear/hud-overlap.css'),/#questPanel\[data-leaf-overlap="player"\]\{opacity:\.15!important/);
});
test('scaled and letterboxed views, collapsed tracker, hide and reopen, menus',()=>{
 const {world,board,nodes,c,resize,tick}=scene();
 Object.assign(world,{left:10,top:40,width:800,height:360});
 Object.assign(board,{left:570,top:60,width:150,height:170});
 assert(tick(1010,390));assert(!tick(870,390));
 board.height=20;resize();assert(!tick(1010,390));assert(tick(1010,120));
 nodes.questPanel.hidden=true;assert(!tick(1010,120));nodes.questPanel.hidden=false;
 assert(tick(1010,120));c.menuOpen='quest';assert(!tick(1010,120));c.menuOpen=false;
 Object.assign(world,{width:640,height:500});resize();assert(!tick(1160,120));
 board.top=150;assert(tick(1160,120,251));
});
test('patched renderer uses exactly the translation applied to the field',()=>{
 let body=game;
 for(const [target,a,b] of require('./rules.json'))if(target==='game.js'){
  assert.equal(body.split(a).length,2,a.slice(0,90));body=body.replace(a,()=>b);
 }
 new vm.Script(body);
 const hook=body.match(/const questViewX=[^;]+;[^;]+;\s*ctx.save\(\);ctx.translate\([^;]+;/)[0];
 const {c,nodes}=scene();
 Object.assign(c,{p:{x:3210,y:-140},fieldArtScale:{player:.85},action:null,StoryCamera:{left:()=>2110,lift:()=>480},
  spiritCameraShift:()=>10,elementalVortexCameraShift:()=>0,upperCameraShift:()=>0,
  ctx:{save(){},translate(x,y){assert.equal(x,-2110);assert.equal(y,490)}}});
 vm.runInNewContext(hook,c);assert.equal(nodes.questPanel['data-leaf-overlap'],'player');
});

test('combat slots fade independently of the quest tracker and restore immediately on menu or reparenting',()=>{
 const {nodes,c,tick,reads}=scene(true),rack=nodes.quickRack;
 const dim=()=>rack['data-leaf-overlap']==='player';
 assert(!tick(590,574));assert(!dim());assert(!tick(1130,574));assert(dim());
 assert(!tick(689,574));assert(dim());assert(!tick(670,574));assert(!dim());
 assert.equal(reads(),3);
 nodes.questPanel.hidden=true;tick(800,574);assert(dim());
 tick(800,485);assert(!dim());tick(810,574);assert(dim());
 c.menuOpen='skills';tick(810,574);assert(!dim());
 c.menuOpen=false;nodes.quickStack.contains=()=>false;tick(810,574);assert(!dim());
 nodes.quickStack.contains=()=>true;tick(810,574);assert(dim());
 for(const kind of ['settings','skills','inventory','character']){
  c.LeafWindows={has:k=>k===kind};tick(810,574);assert(!dim());
  c.LeafWindows=null;tick(810,574);assert(dim());
 }
 c.leafLoading=true;tick(810,574);assert(!dim());
 const css=read('dist/gear/hud-overlap.css');
 assert.match(css,/#quickRack\[data-leaf-overlap="player"\]\{opacity:\.15!important/);
 assert.doesNotMatch(css,/#quickRack\[data-leaf-overlap\]:hover/);
 assert.match(css,/#quickRack\[data-leaf-overlap\]\[data-rack-hover\]:hover\{opacity:1!important/);
 assert.match(css,/#quickRack\[data-leaf-overlap\]:active,\s*#game #quickRack\[data-leaf-overlap\]:has\(:focus-visible\)\{opacity:1!important/);
 assert(!src.includes('localStorage')&&!src.includes('prefs'));
 // Only the tracker height and street mask edge are needed here. Keep
 // direct writes to slot opacity, scale, layout and key bindings forbidden.
 assert.deepEqual(src.match(/\b\w+\.style\.[^;]+/g),[
  "hud.style.setProperty('--jr-room',room)",
  "hud.style.removeProperty('--jr-room')",
  "node.style.setProperty('--leaf-street-edge',value)",
  "node.style.removeProperty('--leaf-street-edge')"
 ]);
 assert.doesNotMatch(src,/\b(?:rack|stack)\.style\b/);
});
