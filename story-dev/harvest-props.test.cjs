'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {dimensions}=require('./check-map.cjs');
function boot(){
 const window={},files=[],calls=[];
 class Image{set src(p){files.push(p);[this.naturalWidth,this.naturalHeight]=dimensions(path.join(__dirname,'dist',p));this.complete=true}}
 vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/maps/harvest-props.js'),'utf8'),{Image,window});
 const g={save(){},restore(){},translate(){},scale(){},drawImage(img,x,y,w,h,dx,dy,dw,dh){
  assert(x>=0&&y>=0&&x+w<=img.naturalWidth&&y+h<=img.naturalHeight);
  calls.push([x,y,w,h,dy+dh]);
 }};
 return {g,a:window.LeafHarvestProps,files,calls};
}
test('one lazy atlas, 19 distinct entries, no clipping or baseline drift',()=>{
 const {g,a,files,calls}=boot();
 assert.equal(files.length,0);
 assert.equal(new Set(a.ids).size,19);
 for(const id of a.ids)for(let t=0;t<4;t+=.04){
  assert(a.draw(g,id,0,0,t,-1));
  assert.equal(calls.at(-1)[4],id==='blackLeaf'?0:8);
 }
 assert.deepEqual(calls.at(-1),[400,506,96,62,0]);
 assert.equal(files.length,1);
});
test('all nine objectives, no extras outside the festival viewport',()=>{
 const {g,a,calls}=boot();
 a.festival(g,574,0,0,1000);assert.equal(calls.length,0);
 a.festival(g,574,0,0,3152);assert(calls.length>=5);
 for(const map of ['ag_road','ag_under','boriyeoul']){
  for(let j=0;j<3;j++)assert(a.site(g,map,j,0,574,0)>0);
  assert.equal(a.site(g,map,3,0,574,0),0);
 }
 a.image().complete=false;
 assert.equal(a.site(g,'ag_under',1,0,574,1),0);
});
test('visual module precedes quest renderer',()=>{
 const r=fs.readFileSync(path.join(__dirname,'rules.json'),'utf8');
 assert(r.includes('maps/harvest-props.js')&&r.indexOf('maps/harvest-props.js')<r.indexOf('events/warrior-harvest.js'));
});
