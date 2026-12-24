'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {dimensions}=require('./check-map.cjs');
function boot(){
 let window={},files=[],calls=[];
 class Image{set src(p){files.push(p);[this.naturalWidth,this.naturalHeight]=dimensions(path.join(__dirname,'dist',p))}}
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/maps/kyle-act.js'),'utf8'),{Image,window});
 const g={save(){},restore(){},translate(){},scale(dir){assert([-1,1].includes(dir))},fillRect(){},drawImage(img,x,y,w,h,dx,dy,dw,dh){
   assert(x>=0&&y>=0&&x+w<=img.naturalWidth&&y+h<=img.naturalHeight);
   assert(dx<0&&dy<0&&dw===160&&dh>=144);
   calls.push([x,y,w,h]);
 }};
 return {a:window.LeafKyleAct,g,calls,files};
}
test('Kyle • nine clips, mirrored, no preload, original rescue pair only on demand',()=>{
 const {a,g,files}=boot();assert.equal(files.length,0);assert.equal(Object.keys(a.clips).length,9);
 assert.equal(a.draw(g,0,0,'other',0),false);
 for(const [name,[duration]] of Object.entries(a.clips)){
  for(const dir of [1,-1])for(let t=0;t<duration+800;t+=16)
   assert(a.draw(g,640,574,name,t,dir));
 }
 assert.deepEqual(files,['assets/story/kyle-act/kyle.webp','assets/story/remorse/Kyle-Theo.webp']);
 assert.equal(a.pose('assist',1599).n,31);
 assert.equal(a.pose('sackWalk',1000,0).n,a.pose('sackWalk',2000,96).n);
 assert.equal(a.pose('run',0,166).n,a.pose('run',0,0).n);
});
test('Kyle • scene adapters match the existing story cue endpoints',()=>{
 const {a,g,calls}=boot();
 for(const [index,state,n] of [[0,{sack:1,walk:true},2],[0,{sack:1},1],[0,{sack:0},11],[1,{},12],[7,{spar:1},47],[20,{lift:1},31]]){
  assert(a.scene(g,1380,574,index,state,50,1));
  assert.deepEqual(calls.pop().slice(0,2),[n%8*160,Math.floor(n/8)*160]);
 }
 assert(!a.scene(g,100,574,10,{},1,1));
 assert.deepEqual([0,280,535,880].map(t=>a.pose('brace',t).beam),[93,109,124,126]);
});
