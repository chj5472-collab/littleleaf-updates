'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(__dirname+'/'+p,'utf8');
function setup(){
 let layers=0,depth=0,draws=0;
 const ops=[];
 const context=()=>new Proxy({},{
  get(o,k){
   if(k==='save')return()=>depth++;
   if(k==='restore')return()=>{assert.ok(depth>0);depth--};
   if(k==='createLinearGradient')return()=>({addColorStop(){}});
   return (...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v),k);if(k==='drawImage')draws++;if(k==='arc'||k==='ellipse')ops.push([k,...args])};
  },
  set(o,k,v){o[k]=v;return true}
 });
 const makeCanvas=()=>({clientWidth:280,clientHeight:80,getContext:()=>context()});
 const c={document:{createElement(){layers++;return makeCanvas()}},window:null};
 c.window=c;vm.runInNewContext(read('dist/maps/minimap.js'),c);
 return {api:c.LeafMinimap,canvas:makeCanvas(),ops,get layers(){return layers},get depth(){return depth},get draws(){return draws}};
}
const ground=574;
test('axes preserve actual positions and platform levels on horizontal and tall maps',()=>{
 const {api}=setup();
 for(const world of [1280,3075,5400,6000]){
  const d={map:{},world,ground,platforms:[{x:10,y:300,w:50},{x:500,y:-1146,w:200}]};
  const xy=api.projection(d,280,80);
  assert.equal(xy.x(0),12);assert.equal(xy.x(world),268);
  assert.equal(xy.x(world/2),140);assert.equal(xy.y(ground),70);
  assert.ok(xy.y(-1146)<xy.y(300));
  assert.ok(xy.y(-99999)>=0);
 }
});
test('live player, alive monster, NPC, boss, three unique portals and cached terrain draw safely',()=>{
 const s=setup(),map={storyId:'village',spring:{x:2331},width:3075};
 const d={canvas:s.canvas,map,world:3075,ground,platforms:[],mobs:[{alive:true,x:900,y:574},{alive:false,x:1000,y:574},{alive:true,roadBoss:true,x:1400,y:574}],player:{x:1682,y:574,dir:1},npcs:[1682,320,2573],questNpcX:1682,portals:[650,2035,2925,650],roadMarkers:[{x:650,y:574,kind:'portal'}],collectibles:[[2700,574]]};
 assert.equal(s.api.landmarks(map).length,5);
 s.api.render(d);assert.equal(s.layers,1);assert.equal(s.depth,0);assert.equal(s.ops.filter(x=>x[0]==='ellipse').length,3);
 const old=s.ops.length;d.player.x=2800;d.player.dir=-1;d.mobs[0].x=2000;s.api.render(d);
 assert.equal(s.layers,1);assert.equal(s.depth,0);assert.ok(s.ops.length>old);
 d.map={storyId:'forest',traversal:{climbs:[{x:400,top:220,bottom:574,type:'ladder'}],movers:[{y:300,toY:-200}]}};
 d.platforms=[{x:300,y:300,w:500},{x:500,y:400,w:150,movingTerrain:true}];
 s.canvas.clientHeight=30;s.api.render(d);assert.equal(s.layers,2);assert.equal(s.depth,0);
 d.platforms[1].y=250;s.api.render(d);assert.equal(s.layers,2);
});
test('new module and CSS are registered once, and actual patch passes every data source',()=>{
 const rules=JSON.parse(read('rules.json'));
 const last=rules.filter(r=>r[0]==='game.js'&&r[2].includes('LeafMinimap.render'));
 assert.equal(last.length,1);
 for(const text of ['Story.localPortals()','StoryActors.minimapPoints','LeafRoads.miniMarkers','plants:','Story.minimapCollectibles()','SkyTrial.hallStones','platforms,mobs,player:p'])assert.ok(last[0][2].includes(text),text);
 assert.equal(rules.filter(r=>r[2].includes('src="maps/minimap.js"')).length,1);
 assert.equal(rules.filter(r=>r[2].includes('href="maps/minimap.css"')).length,1);
});
