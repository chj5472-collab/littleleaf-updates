'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const rules=JSON.parse(read('rules.json'));
let html=read('../overlay/dist/index.html');
for(const [key,from,to] of rules)if(key==='index.html')html=html.replace(from,()=>to);
const files=Array.from(html.matchAll(/src="(maps\/[-a-z]+\.js)"/g),x=>x[1]);
const expected={
 home:[1280,720],village:[3500,1080],farm:[3000,1440],hill:[3000,1440],
 flowers:[4500,2160],fire:[3500,1080],ruins:[3500,1080],wind:[4500,2160],
 training:[3000,1440],mushroom:[6000,2880],camp:[3500,1080],trial:[2000,1080],
 crystal:[4500,2160],cave:[2000,1080],homeYard:[3500,1080]
};
function setup(){
 const p={level:4,x:400,y:574,vy:0,skills:{rock:1},story:{id:'flower',place:'flowers',status:'ready',count:0,items:[]}};
 const urls=[],w=vm.createContext({p,MAPS:[],GROUND:574,W:1280,H:720,WORLD:4500,cam:0,
  activeCharacterSlot:0,started:true,menuOpen:false,mobs:[],bindings:{},keyName:k=>k,save(){},hud(){},msg(){},gainXP(){},
  maxHP:()=>120,maxMP:()=>70,xpToNextLevel:()=>200,matchMedia:()=>({matches:false}),
  spawn:(x,y=574)=>({x,home:x,y,base:y,alive:true,seed:0}),
  Image:class{set src(url){this.url=url;urls.push(url);this.naturalWidth=1774;this.naturalHeight=887}}
 });
 w.window=w;
 for(const file of ['gear/model.js','gear/ledger.js',...files])vm.runInContext(read('dist/'+file),w,{filename:file});
 vm.runInContext(read('story.js'),w);
 const s=vm.runInContext('Story',w);s.register(w.MAPS);
 function enter(id){
  const map=w.MAPS[p.map=s.ids[id]];w.WORLD=map.width;w.platforms=map.platforms;
  s.arrive();return map;
 }
 return {w,p,s,enter,urls};
}
test('development script order installs all fifteen map sizes, leaving the original shops and prologue intact',()=>{
 const {w,s,urls}=setup();
 assert.equal(urls.length,0);
 for(const [id,size] of Object.entries(expected)){
  const m=w.MAPS[s.ids[id]];
  assert.deepEqual([m.width,m.height],size,id);
  assert.equal(m.cameraTop,720-m.height);
  if(id==='home')continue;
  assert.equal(m.highlands.images(),m.highlands.images());
  for(const a of m.highlands.images())assert.ok(fs.existsSync(path.join(__dirname,'dist',a.url)),a.url);
 }
 for(const id of ['village','camp'])assert.equal(w.MAPS[s.ids[id]].shop.x,922);
 const yard=w.MAPS[s.ids.homeYard].yard;
 assert.deepEqual([yard.spawn.x,yard.spawn.y,yard.door.x],[456,574,1756]);
 assert.equal(w.MAPS[s.ids.fire].platforms.length,w.MAPS[s.ids.ruins].platforms.length);
 assert.deepEqual(w.MAPS[s.ids.fire].platforms,w.MAPS[s.ids.village].platforms);
});
// Simulate an ordinary running jump or dropping through an overlapping
// platform, including interception by a third ledge. No gear or job bonuses.
function reachable(map,hz){
 const ground={x:0,y:574,w:map.width},done=new Set([ground]);
 for(const a of done)for(const b of map.platforms){
  if(done.has(b)||Math.abs(a.y-b.y)>119)continue;
  const lo=Math.max(a.x,b.x),hi=Math.min(a.x+a.w,b.x+b.w);
  if(lo-hi>116)continue;
  const shared=hi-lo>52,right=b.x>a.x,drop=shared&&a.y<b.y;
  let x=shared?(lo+hi)/2:right?a.x+a.w-11:a.x+11,y=a.y+(drop?2:0),v=drop?110:-650;
  const dest=shared?x:right?b.x+36:b.x+b.w-36;
  for(let i=0;i<hz*1.25;i++){
   const before=y;v+=1550/hz;y+=v/hz;
   x+=Math.sign(dest-x)*Math.min(260/hz,Math.abs(dest-x));
   if(v<0)continue;
   let hit=ground;
   for(const f of map.platforms)if(x>f.x-12&&x<f.x+f.w+12&&before<=f.y+1&&y>=f.y&&f.y<hit.y)hit=f;
   if(y<hit.y)continue;
   if(hit===b&&x>=b.x+3&&x<=b.x+b.w-3)done.add(b);
   break;
  }
 }
 return done;
}
test('all platforms reachable with normal jumps, movement and drop-through at 30 and 60 Hz',()=>{
 const {w}=setup();
 for(const m of w.MAPS)for(const hz of [30,60]){
  const reached=reachable(m,hz);
  for(const b of m.platforms){
   const info=[m.name,hz,b.x,b.y].join(' ');
   assert.ok(b.x>=0&&b.x+b.w<=m.width&&b.y<574,info);
   assert.ok(reached.has(b),info);
   // Even a -1000 high jump needs a full body of space at the apex.
   assert.ok(b.y-m.cameraTop-1000**2/(2*1550)>120,info);
  }
 }
});
test('camera projects the hero, art and world targets once and resets after the summit',()=>{
 const {w,p,s}=setup(),c=s.camera;
 for(const m of w.MAPS){
  w.cam=m.width-1280;p.x=m.width-160;p.y=574;c.enter(m);c.tick(m,0);
  assert.equal(c.lift(),0);
  c.focus(m.cameraTop);c.tick(m,1);assert.equal(c.lift(),m.height-720);
  const screen=c.screen(p.x,m.cameraTop+200);
  assert.deepEqual([screen.x,screen.y],[1120,200]);
  const world=c.world(screen.x,screen.y);assert.deepEqual([world.x,world.y],[p.x,m.cameraTop+200]);
  c.focus(null);c.enter(m);assert.equal(c.lift(),0);
 }
 const patch=rules.map(a=>a[2]).filter(v=>v.includes('function drawStarterBackdrop(){')).at(-1);
 assert.ok(patch.indexOf('highlands.draw(')>0&&patch.indexOf('highlands.draw(')<patch.indexOf('field.draw('));
});
test('expanded flower sites accept an arbitrary order and survive reload, then return to the stream',()=>{
 const {w,p,s,enter}=setup(),m=enter('flowers');s.accept(true);
 for(const k of ['actorCue','actorPlace','actorPlayerX','actorFrom'])delete p.story[k];
 assert.ok(s.flowerPath.some(([x,y])=>x>1930&&y<-720));
 for(const index of [3,0,4,2,1]){
  [p.x,p.y]=s.flowerPath[index];
  assert.ok(p.y===574||m.platforms.some(b=>p.y===b.y&&b.x<=p.x&&b.x+b.w>=p.x));
  s.talk();p.story=JSON.parse(JSON.stringify(p.story));s.restore();s.arrive();
  assert.equal(p.story.flowers.at(-1),index);
 }
 assert.equal(s.marker(),1000);assert.equal(s.target(),null);
});
test('known hunting IDs have distinct grounded homes in both axes without changing wave sizes',()=>{
 for(const [id,q,n,species] of [['wind','patrol',8,'grass_slime'],['training','drill',9,'grass_slime'],
   ['mushroom','hunt',10,'mushroom_slime'],['crystal','test',12,'crystal_slime'],['cave','boss',1,'corrupted_crystal_slime']]){
  const {p,w,s,enter}=setup();
  p.story={id:q,place:id,status:'active',count:0,items:[]};
  const m=enter(id);assert.equal(w.mobs.length,n,id);
  assert.equal(new Set(w.mobs.map(m=>m.x+'/'+m.y)).size,n);
  for(const actor of w.mobs){
   assert.equal(actor.monsterId,species);
   assert.ok(actor.y===574||m.platforms.some(b=>actor.y===b.y&&actor.x>b.x&&actor.x<b.x+b.w));
  }
  if(id==='cave')continue;
  assert.ok(w.mobs.some(a=>a.x>m.width*.6)&&w.mobs.some(a=>a.y<0),id);
 }
});
test('last ledges render on the real camera plane, including maps that bind their original terrain early',()=>{
 const {p,s,w,enter}=setup();
 const ink={addColorStop(){}};
 let x=0,y=0,stack=[],draws=[];
 const g=new Proxy({
  save(){stack.push([x,y])},restore(){[x,y]=stack.pop()},
  translate(a,b){x+=a;y+=b},createRadialGradient:()=>ink,createLinearGradient:()=>ink,
  drawImage(img,...r){
   if(r.length===8&&/(boughs|equipment|quartz|caps|walkways)\.webp/.test(img.url))
    draws.push([x+r[4],y+r[5],r[6]]);
  }
 },{get:(o,k)=>o[k]??(()=>{})});
 for(const id of ['wind','training','flowers','mushroom','crystal','cave','trial']){
  const m=enter(id),b=m.platforms.reduce((a,c)=>a.y<c.y?a:c);
  p.x=b.x+100;p.y=b.y;w.cam=Math.floor(Math.min(m.width-1280,Math.max(0,p.x-512))/2)*2;
  s.camera.tick(m,1);draws=[];
  assert.equal(m.highlands.floor(p),p.y);
  assert.equal(m.highlands.draw(g,w.cam,1280,1,p.story,s.camera.lift()),true);
  const screen=s.camera.screen(b.x,b.y);
  assert.ok(draws.some(([u,v,width])=>Math.abs(u-screen.x)<=21&&Math.abs(v-screen.y)<=19&&width>=b.w),id);
  assert.deepEqual([x,y,stack.length],[0,0,0]);
 }
});
