'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const {dimensions}=require('./check-map.cjs');
function boot(){
 let reads=0;
 const c={window:{},Image:class{naturalWidth=1280;set src(s){reads++;assert.deepEqual(dimensions(path.join(__dirname,'dist',s)),[1280,800])}}};
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/maps/black-cloak.js'),'utf8'),c);
 const calls=[],stack=[],g={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()},
 scale(x,y){assert([1,-1].includes(x)&&y===1)},translate(){},rotate(){},
 drawImage(img,x,y,w,h,...rest){assert(x>=0&&x+w<=1280&&y>=0&&y+h<=800);assert(rest.every(Number.isFinite));calls.push([x,y])}};
 return {a:c.window.LeafBlackCloak,g,calls,reads:()=>reads};
}
test('both facings of all eight clips use the same on-demand sheet',()=>{
 const {a,g,reads}=boot();
 assert.equal(reads(),0);assert.equal(Object.keys(a.clips).length,8);
 for(const [name,[duration]] of Object.entries(a.clips))for(const dir of [-1,1]){
  for(let t=0;t<=duration+80;t+=16){
   assert(a.draw(g,300,574,name,t,dir));assert.equal(g.globalAlpha,1);
  }
 }
 assert.equal(reads(),1);
});
test('hand-off and release use the same leaf, vanish and escape finish cleanly',()=>{
 const {a,g,calls}=boot();
 assert.deepEqual(a.pose('raise',1200).leaf,a.pose('drop',0).leaf);
 let y=-100;
 for(let t=240;t<=1680;t+=20){
  const leaf=a.pose('drop',t).leaf;assert(leaf[1]>=y);y=leaf[1];
 }
 assert.equal(y,-2);
 a.draw(g,0,574,'raise',1100);
 assert.deepEqual(calls.pop(),[1120,640]);calls.length=0;
 a.draw(g,0,574,'vanish',960);a.escape(g,0,574,1);assert.equal(calls.length,0);
 assert.equal(a.pose('dodge',600).dx,124);
});
