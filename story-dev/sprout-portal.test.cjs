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
  SproutPortal:{height:168,draw:(g,...args)=>events.push(args)},Story:{npcName:(g,name,x,y)=>events.push([name,x,y])}};
 vm.runInNewContext(part(game,'function drawTravelPortal(','const tau='),c);
 c.drawTravelPortal(650,'작은 언덕','이동',140);c.drawTravelPortal(1870,'별꽃이 피는 숲');
 assert.deepEqual(events,[[650,574,168,undefined,false],['작은 언덕',650,388]]);
 c.p.x=511;c.drawTravelPortal(650,'작은 언덕');assert.deepEqual(events.at(-1),['S · 이동',650,366]);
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
  village:[[650,'작은 언덕'],[1870,'별꽃이 피는 숲'],[2925,'베론의 농장']],
  farm:[[150,'햇살잎 마을'],[1660,'작은 언덕']],
  hill:[[150,'베론의 농장'],[1610,'햇살잎 마을']],
  flowers:[[150,'햇살잎 마을']]
 };
 for(const [from,x,to,other,arrival,back] of [
  ['village',650,'hill',1610,1540,720],['village',1870,'flowers',150,220,1940],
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
test('open Windhaven and job travel gates share the sprout, while locked and crimson gates stay separate',()=>{
 const calls=[],c={SproutPortal:{height:168,clock:()=>3,draw:(g,...args)=>calls.push(args)}};
 const art=vm.runInNewContext(file('dist/maps/windhaven-art.js')+';WindhavenArt',c);
 const g=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(obj,key)=>obj[key]||(()=>{})});
 const edge={x:785,y:574,kind:'forest'};
 art.FieldDetails.portal(g,edge,3,true);assert.equal(calls.length,0);
 art.FieldDetails.portal(g,edge,3,false);assert.deepEqual(calls,[[785,574]]);
 const src=file('dist/maps/roads30.js');
 const lit=[];
 Object.assign(c,{g,p:{x:189},GROUND:574,W:1280,cam:0,MAPS:[{name:'마을'},{name:'관문',journey:{i:6}}],t:5,rematchX:1600,
  gates:()=>[{x:126,to:0},{x:230,to:1},{x:1800,to:0}],close:()=>true,objective(){},tag(g,x,y,text,color){if(color==='#ffe498')lit.push(x)},Story:{control(){}}});
 vm.runInNewContext(part(src,' function nearestGate(doors){',' function gateCue(d){'),c);
 vm.runInNewContext(part(src.slice(src.indexOf(' function sign(){')),'  const doors=gates();','  if(j){'),c);
 assert.deepEqual(lit,[230]);
 assert.deepEqual(calls.slice(1),[[126,574,undefined,undefined,false],[230,574,undefined,undefined,true]]);
});
test('72 cells loop every 4.8 seconds on one atlas, remain foot-locked, and respect reduced motion',()=>{
 let ms=0;const prefs={matches:false},images=[],calls=[];
 class Image{constructor(){images.push(this)}}
 const api=vm.runInNewContext(file('dist/maps/sprout-portal.js')+';SproutPortal',{matchMedia:()=>prefs,Image,performance:{now:()=>ms}});
 assert.equal(api.height,168);assert.equal(images.length,1);
 const img=images[0],path=__dirname+'/dist/'+img.src;
 assert.equal(img.src,'assets/story/portal-flow72.webp');
 const data=fs.readFileSync(path);
 assert.equal(data.toString('ascii',8,12),'WEBP');
 assert.equal(data.toString('ascii',12,16),'VP8X');
 assert.equal(data[20]&0x12,0x10,'transparent sheet, not an animated WebP');
 Object.assign(img,{complete:true,naturalWidth:data.readUIntLE(24,3)+1,naturalHeight:data.readUIntLE(27,3)+1});
 assert.equal(img.naturalWidth,816);assert.equal(img.naturalHeight,2160);
 let depth=0;
 const g={save(){depth++},restore(){depth--},drawImage(image,...args){assert.equal(image,img);calls.push(args)}};
 function frame(i,x=650){
  ms=(i+.1)*1000/15;api.draw(g,x,574,168,0);
  assert.equal(depth,0);return calls.at(-1);
 }
 for(let i=0;i<72;i++){
  assert.deepEqual(frame(i),[(i%6)*136,Math.floor(i/6)*180,136,180,582,404,136,180]);
 }
 assert.deepEqual(frame(72),calls[0]);assert.deepEqual(frame(143),calls[71]);
 assert.deepEqual(frame(9,1870).slice(4),[1802,404,136,180]);
 prefs.matches=true;assert.deepEqual(frame(13),calls[5]);assert.equal(images.length,1);
 prefs.matches=false;assert.deepEqual(frame(55),calls[55]);
});
test('a missing or incomplete sheet still renders a gate at the ground anchor',()=>{
 const api=vm.runInNewContext(file('dist/maps/sprout-portal.js')+';SproutPortal',{Image:class{}});
 const positions=[];let fills=0;
 const g=new Proxy({translate(...a){positions.push(a)},fill(){fills++},drawImage(){assert.fail('invalid texture')}},
  {get:(obj,k)=>obj[k]??(()=>{})});
 api.draw(g,650,574,168,.2);
 assert.deepEqual(positions,[[650,574]]);assert.ok(fills>0);
});
