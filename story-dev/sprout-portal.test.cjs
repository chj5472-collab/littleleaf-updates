'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const file=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function apply(name){
 let s=file('../overlay/dist/'+name);
 for(const [f,x,y] of JSON.parse(file('rules.json')))if(f===name){
  assert.equal(s.split(x).length,2,x.slice(0,55));s=s.replace(x,()=>y);
 }
 return s;
}
const game=apply('game.js');
function part(src,start,end){
 const i=src.indexOf(start),j=src.indexOf(end,i);
 assert(i>=0&&j>i,start);return src.slice(i,j);
}
test('one portal renderer loads before the maps, without the old image or square particles',()=>{
 const html=apply('index.html'),path='maps/sprout-portal.js';
 assert.equal(html.split(path).length,2);
 for(const src of ['maps/windhaven-art.js','maps/roads30.js','game.js?'])assert(html.indexOf(src)>html.indexOf(path));
 assert.doesNotMatch(game,/travelPortalArt|travel-portal\.webp/);
 const events=[],c={cam:0,W:1280,GROUND:574,ctx:{},time:2,p:{x:510},keyName:k=>k,bindings:{dropThrough:'S'},
  SproutPortal:{draw:(g,...args)=>events.push(args)},Story:{npcName:(g,name)=>events.push(name)}};
 vm.runInNewContext(part(game,'function drawTravelPortal(','const tau='),c);
 c.drawTravelPortal(650,'작은 언덕','이동',140);c.drawTravelPortal(2035,'별꽃이 피는 숲');
 assert.deepEqual(events,[[650,574,140,2],'작은 언덕']);
 c.p.x=511;c.drawTravelPortal(650,'작은 언덕');assert.equal(events.at(-1),'S · 이동');
});
test('the minimap and Down input agree on both ends of all four Sunleaf paths',()=>{
 const c={p:{story:{id:'fruit',status:'ready'},y:574},GROUND:574,MAPS:[],ElinaHome:{},ElinaYard:{scene:['homeYard','yard',0,2172],id:'homeYard'},
  StoryField:{shopFor(){}},started:true,menuOpen:false,StoryEvents:{active:()=>false},StoryTrial:{active:()=>false},StoryDialogue:{active:()=>false},
  KING_LOBBY:80,kingFight:false,cam:0,cameraForPlayer:()=>0,save(){},hud(){},loadMap(i){c.p.map=i;c.WORLD=c.MAPS[i].width},
  $(){},platforms:[],mobs:[],StoryActors:{minimapEntries:()=>[]},druidGardenRank:()=>0,
  LeafMinimap:{render(d){c.pins=Array.from(d.portals,e=>[e.x,e.name])}}};
 c.window=c;
 const story=vm.runInNewContext(file('story.js')+';Story',c);
 story.register(c.MAPS);
 for(const name of ['previousMapIndex','nextMapIndex','travelPortal','drawLocalMap'])
  vm.runInNewContext(part(game,'function '+name+'(','\n}')+'\n}',c);
 const pins={
  village:[[650,'작은 언덕'],[2035,'별꽃이 피는 숲'],[2925,'베론의 농장']],
  farm:[[150,'햇살잎 마을'],[1660,'작은 언덕']],
  hill:[[150,'베론의 농장'],[1610,'햇살잎 마을']],
  flowers:[[150,'햇살잎 마을']]
 };
 for(const [from,x,to,other,arrival,back] of [
  ['village',650,'hill',1610,1540,720],['village',2035,'flowers',150,220,2105],
  ['village',2925,'farm',150,220,2855],['farm',1660,'hill',150,220,1590]
 ]){
  c.loadMap(story.ids[from]);c.drawLocalMap();assert.deepEqual(c.pins,pins[from]);
  c.p.x=x-140;assert.equal(c.travelPortal(),false);
  c.p.x=x;c.p.y=457;assert.equal(c.travelPortal(),false);
  c.p.y=574;assert(c.travelPortal());assert.equal(c.p.map,story.ids[to]);assert.equal(c.p.x,arrival);
  c.drawLocalMap();assert.deepEqual(c.pins,pins[to]);
  c.p.x=other;assert(c.travelPortal());assert.equal(c.p.map,story.ids[from]);assert.equal(c.p.x,back);
 }
});
test('open Windhaven and job travel gates share the sprout, while locked and secret gates stay separate',()=>{
 const calls=[],c={SproutPortal:{draw:(g,...args)=>calls.push(args)}};
 const art=vm.runInNewContext(file('dist/maps/windhaven-art.js')+';WindhavenArt',c);
 const g=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})});
 const edge={x:785,y:574,kind:'forest'};
 art.FieldDetails.portal(g,edge,3,true);assert.equal(calls.length,0);
 art.FieldDetails.portal(g,edge,3,false);assert.deepEqual(calls,[[785,574,110,3]]);
 const src=file('dist/maps/roads30.js');
 Object.assign(c,{g,GROUND:574,W:1280,cam:0,MAPS:[{name:'마을'}],t:5,rematchX:1600,
  gates:()=>[{x:126,to:0},{x:230,to:0,hidden:true},{x:1800,to:0}],close:()=>true,objective(){},tag(){},Story:{control(){}}});
 vm.runInNewContext(part(src.slice(src.indexOf(' function sign(){')),'  const doors=gates();','  if(j){'),c);
 assert.deepEqual(calls[1],[126,574,128,5]);assert.equal(calls.length,2);
});
test('animation is continuous across the loop, reuses its plates and respects reduced motion',()=>{
 let plates=0,depth=0,trace=[],idle;
 const prefs={matches:false},g=new Proxy({globalAlpha:1,save(){depth++},restore(){depth--},
  createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}})},
  {get:(o,k)=>o[k]??((...args)=>{for(const n of args)if(typeof n==='number'){assert(Number.isFinite(n));trace.push(n)}})});
 const api=vm.runInNewContext(file('dist/maps/sprout-portal.js')+';SproutPortal',{
  requestIdleCallback:fn=>{idle=fn},matchMedia:()=>prefs,document:{createElement(){plates++;return {getContext:()=>g}}}});
 const sample=(t,x=650)=>{trace=[];api.draw(g,x,574,140,t);assert.equal(depth,0);return trace};
 assert.equal(plates,0);idle();const warm=plates;assert.equal(warm,4);
 const a=sample(0);assert.deepEqual(sample(12),a);assert.notDeepEqual(sample(1),a);
 assert.notDeepEqual(sample(0,2035).slice(4),a.slice(4));
 prefs.matches=true;assert.deepEqual(sample(7),a);assert.equal(plates,warm);
});
