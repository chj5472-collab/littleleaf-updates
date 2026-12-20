'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function setup(){
 const noop=()=>{},p={story:{id:'flower',status:'active',count:0,history:{}},vy:0};
 const c={MAPS:[],p,GROUND:574,W:1280,ElinaYard:{scene:['homeYard','yard',0,2172]},ElinaHome:{},StoryField:{shopFor:noop},started:true,menuOpen:false,StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false},StoryTrial:{active:()=>false},hud:noop,save:noop,msg:noop,performance,Image:class{},cameraForPlayer:()=>0,cam:0,loadMap:i=>p.map=i};
 c.window=c;vm.createContext(c);
 for(const path of ['dist/maps/highland-routes','dist/maps/starflower-grove','dist/maps/highlands','story'])vm.runInContext(fs.readFileSync(__dirname+'/'+path+'.js','utf8'),c,{filename:path});
 const s=vm.runInContext('Story',c);s.register(c.MAPS);p.map=s.ids.flowers;
 return {s,p,map:c.MAPS[p.map]};
}
test('compact grove supports all flowers with ordinary jumps',()=>{
 const {map,s}=setup(),b=map.platforms;
 assert.deepEqual([map.width,map.height,map.cameraTop,b.length],[2250,1080,-360,18]);
 assert.equal(s.flowerPath.length,5);
 for(const [x,y] of s.flowerPath)assert.ok(y===574||b.some(a=>a.y===y&&a.x<x&&x<a.x+a.w));
 for(const a of b)assert.ok(a.x>=0&&a.x+a.w<=map.width&&a.y>map.cameraTop+200);
 for(const fps of [30,60,120]){
  const reached=new Set([{x:0,w:map.width,y:574}]);
  for(const a of reached)for(const dest of b){
   if(reached.has(dest)||dest.y>=a.y)continue;
   const dir=dest.x+dest.w/2>a.x+a.w/2?1:-1;
   const start=Math.min(a.x+a.w-20,Math.max(a.x+20,dest.x+dest.w/2-dir*155));
   let y=a.y,v=-650,x=start;
   for(let i=0;i<fps;i++){
    const old=y;v+=1550/fps;y+=v/fps;x+=dir*260/fps;
    const hit=b.find(t=>x>t.x-12&&x<t.x+t.w+12&&old<=t.y&&y>=t.y&&v>=0);
    if(hit){reached.add(hit);break}
   }
  }
  assert.equal(reached.size,b.length+1,'all ledges at '+fps);
 }
});
test('pickup order survives reload, weaving and return portal stay accessible',()=>{
 const {s,p}=setup();
 for(const i of [1,0,2,3,4]){
  [p.x,p.y]=s.flowerPath[i];s.talk();p.story=JSON.parse(JSON.stringify(p.story));
  assert.equal(s.minimapCollectibles().length,5-p.story.count);
 }
 assert.equal(p.story.count,5);assert.equal(s.marker(),1000);
 p.x=150;p.y=574;s.useLocalPortal();assert.equal(p.map,s.ids.village);
 p.x=2035;s.useLocalPortal();assert.equal(p.map,s.ids.flowers);assert.equal(p.x,220);
 p.story.id='farewell';p.x=150;s.useLocalPortal();assert.equal(p.map,s.ids.fire);
});
