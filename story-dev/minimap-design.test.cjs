'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=p=>fs.readFileSync(__dirname+'/'+p,'utf8');
function setup(interactive=false){
 let layers=0,depth=0,draws=0;
 const ops=[];
 const context=()=>new Proxy({},{
  get(o,k){
   if(k==='save')return()=>depth++;
   if(k==='restore')return()=>{assert.ok(depth>0);depth--};
   if(k==='createLinearGradient')return()=>({addColorStop(){}});
   return (...args)=>{for(const v of args)if(typeof v==='number')assert.ok(Number.isFinite(v),k);if(k==='drawImage'){draws++;if(args[0].width===28&&args.length===5)ops.push([k,...args.slice(1)])}if(k==='arc'||k==='ellipse')ops.push([k,...args])};
  },
  set(o,k,v){o[k]=v;return true}
 });
 const makeCanvas=()=>({clientWidth:280,clientHeight:80,getContext:()=>context()});
 const listeners={},tips=[];
 const c={performance,innerWidth:800,innerHeight:600,document:{createElement(tag){if(tag==='div')return {style:{},setAttribute(){},offsetWidth:100,offsetHeight:25};layers++;return makeCanvas()},...(interactive?{body:{appendChild(el){tips.push(el)}}}:{})},window:null};
 const canvas=makeCanvas();
 if(interactive)Object.assign(canvas,{style:{},addEventListener(type,fn){assert.equal(listeners[type],undefined);listeners[type]=fn},getBoundingClientRect(){return {left:100,top:50,right:660,bottom:210,width:560,height:160}}});
 c.window=c;vm.runInNewContext(read('dist/maps/minimap.js'),c);
 return {api:c.LeafMinimap,canvas,listeners,tips,ops,get layers(){return layers},get depth(){return depth},get draws(){return draws}};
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
 const d={canvas:s.canvas,map,world:3075,ground,platforms:[],mobs:[{alive:true,x:900,y:574},{alive:false,x:1000,y:574},{alive:true,roadBoss:true,x:1400,y:574}],player:{x:1682,y:574,dir:1},npcs:[1682,320,2573],questNpcX:1682,portals:[650,1870,2925,650],roadMarkers:[{x:650,y:574,kind:'portal'}],collectibles:[[2700,574]]};
 assert.equal(s.api.landmarks(map).length,5);
 s.api.render(d);assert.equal(s.layers,3);assert.equal(s.depth,0);assert.equal(s.ops.filter(x=>x[0]==='drawImage').length,3);
 const old=s.ops.length;d.player.x=2800;d.player.dir=-1;d.mobs[0].x=2000;s.api.render(d);
 assert.equal(s.layers,3);assert.equal(s.depth,0);assert.ok(s.ops.length>old);
 d.map={storyId:'forest',traversal:{climbs:[{x:400,top:220,bottom:574,type:'ladder'}],movers:[{y:300,toY:-200}]}};
 d.platforms=[{x:300,y:300,w:500},{x:500,y:400,w:150,movingTerrain:true}];
 s.canvas.clientHeight=30;s.api.render(d);assert.equal(s.layers,4);assert.equal(s.depth,0);
 d.platforms[1].y=250;s.api.render(d);assert.equal(s.layers,4);
});
test('new module and CSS are registered once, and actual patch passes every data source',()=>{
 const rules=JSON.parse(read('rules.json'));
 const last=rules.filter(r=>r[0]==='game.js'&&r[2].includes('LeafMinimap.render'));
 assert.equal(last.length,1);
 for(const text of ['Story.localPortals()','StoryActors.minimapEntries','LeafRoads.miniMarkers','plants:','Story.minimapCollectibles()','SkyTrial.hallStones','platforms,mobs,player:p'])assert.ok(last[0][2].includes(text),text);
 assert.equal(rules.filter(r=>r[2].includes('src="maps/minimap.js"')).length,1);
 assert.equal(rules.filter(r=>r[2].includes('href="maps/minimap.css"')).length,1);
});

test('named portal and stacked NPC use actual drawing coordinates, scaled pointer, and clear on exit or map change',()=>{
 const s=setup(true),map={storyId:'village'};
 const d={canvas:s.canvas,map,world:1000,ground,platforms:[],mobs:[],player:{x:500,y:ground,dir:1},npcs:[{x:500,name:'미아'},{x:510,name:'던컨'}],portals:[{x:100,name:'작은 언덕'},{x:900,name:'별꽃이 피는 숲'}]};
 s.api.render(d);
 const pr=s.api.projection(d,280,80);
 const hover=(x,y)=>s.listeners.pointermove({clientX:100+2*x,clientY:50+2*y,pointerType:'mouse'});
 hover(pr.x(100),65);assert.equal(s.tips[0].textContent,'작은 언덕');assert.equal(s.tips[0].hidden,false);
 hover(pr.x(500),65);assert.equal(s.tips[0].textContent,'미아');
 hover(pr.x(510),55);assert.equal(s.tips[0].textContent,'던컨');
 hover(pr.x(900),65);assert.equal(s.tips[0].textContent,'별꽃이 피는 숲');
 d.portals[1].name='불타는 햇살잎 마을';s.api.render(d);assert.equal(s.tips[0].textContent,'불타는 햇살잎 마을');
 s.listeners.pointerleave();assert.equal(s.tips[0].hidden,true);
 hover(pr.x(100),65);d.map={storyId:'hill'};s.api.render(d);assert.equal(s.tips[0].hidden,true);
 hover(140,15);assert.equal(s.tips[0].hidden,true);
});
test('actor labels are collected offscreen and reset with every frame and map',()=>{
 const c={p:{map:1},cam:0,W:100,window:null};c.window=c;
 const a=vm.runInNewContext(read('dist/events/actors.js')+';StoryActors',c);
 a.beginFrame();a.sprite('미아',900,1);a.markNpc(300,'던컨');
 assert.deepEqual(JSON.parse(JSON.stringify(a.minimapEntries(350,'레온'))),[{x:900,name:'미아'},{x:300,name:'던컨'},{x:350,name:'레온'}]);
 c.p.map=2;assert.equal(a.minimapEntries().length,0);a.beginFrame();assert.equal(a.minimapEntries().length,0);
});
test('actual wrapper resolves map labels from live local, chapter and legacy destinations',()=>{
 const r=JSON.parse(read('rules.json')).find(r=>r[2].includes('LeafMinimap.render'));
 let result;
 const c={p:{map:0},MAPS:[{storyId:'village'}, {name:'작은 언덕'}, {name:'별꽃 숲'}, {name:'농장'}],Story:{here:()=>true,localPortals:()=>[{x:90,to:'hill'},{x:400,to:'flowers'}],ids:{hill:1,flowers:2},marker:()=>null,minimapCollectibles:()=>[]},previousMapIndex:()=>undefined,nextMapIndex:()=>undefined,kingFight:false,KING_LOBBY:20,StoryActors:{minimapEntries:()=>[]},LeafMinimap:{render:d=>result=d},$:()=>({}),WORLD:1000,GROUND:574,platforms:[],mobs:[],druidGardenRank:()=>0};
 const draw=vm.runInNewContext(r[2]+';drawLocalMap',c);draw();
 assert.deepEqual(JSON.parse(JSON.stringify(result.portals)),[{x:90,name:'작은 언덕'},{x:400,name:'별꽃 숲'}]);
 c.LeafFinale={travelMarker:()=>({x:700,name:'물안개 종나루'})};
 draw();assert.deepEqual(JSON.parse(JSON.stringify(result.portals)),[{x:90,name:'작은 언덕'},{x:400,name:'별꽃 숲'},{x:700,name:'물안개 종나루'}]);
 delete c.LeafFinale;
 c.Story.localPortals=()=>[];c.LeafChapter={travel:()=>true,open:()=>true};c.Windhaven={linksFrom:()=>[{x:800,to:'farm'}],indexOf:()=>3};
 draw();assert.deepEqual(JSON.parse(JSON.stringify(result.portals)),[{x:800,name:'농장'}]);
 c.Story.here=()=>false;c.MAPS[0].leonX=350;c.previousMapIndex=()=>1;c.nextMapIndex=()=>2;c.StoryPrologue={doorX:()=>850};
 draw();assert.deepEqual(JSON.parse(JSON.stringify(result.portals)),[{x:90,name:'작은 언덕'},{x:850,name:'별꽃 숲'}]);
});
test('walking, jumping and turning over a portal or NPC leaves icons and mouse targets fixed',()=>{
 for(const height of [80,30]){
  const s=setup(true),player={x:0,y:ground,dir:1};
  s.canvas.clientHeight=height;
  const d={canvas:s.canvas,map:{storyId:'ashgate'},world:2000,ground,platforms:[],mobs:[],player,
   npcs:[{x:500,name:'에다'}],portals:[{x:1000,name:'옛 권양소'}],
   roadMarkers:[{kind:'questNpc',x:510,y:ground,name:'린'},{kind:'portal',x:1500,y:ground,name:'문지기의 심장',bossGate:true}]};
  const pins=()=>{
   s.ops.length=0;s.api.render(d);
   return s.ops.filter(o=>o[0]==='drawImage'||o[0]==='arc'&&o[3]===4.1*(height<48?.78:1));
  };
  const fixed=pins();assert.equal(fixed.length,4);
  for(const [i,label] of ['옛 권양소','문지기의 심장','에다','린'].entries()){
   const [,x,y,w]=fixed[i],r=i<2?w/2:0;
   s.listeners.pointermove({clientX:100+2*(x+r),clientY:50+160*(y+r)/height,pointerType:'mouse'});
   for(const pos of [500,510,1000,1500,2000,1000,500,0]){
    player.dir=pos<player.x?-1:1;player.x=pos;
    for(player.y of [ground,ground-120]){
     assert.deepEqual(pins(),fixed);
     assert.equal(s.tips[0].hidden,false);assert.equal(s.tips[0].textContent,label);
    }
   }
  }
 }
});
