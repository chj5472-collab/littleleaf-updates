'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),z=require('node:zlib');
const base=__dirname+'/dist/gear/';
function boot(stage,sex){
 const noop=()=>{},marks=[];
 const art={},body={naturalWidth:sex==='male'?377:514,naturalHeight:sex==='male'?966:944};
 const gear={hat:{starter:true,stage}};
 function context(){
  const stack=[];let m=[1,0,0,1,0,0],path='';
  const mul=(a,b,c,d,x,y)=>{
   const [A,B,C,D,X,Y]=m;
   m=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*x+C*y+X,B*x+D*y+Y];
  };
  return new Proxy({
   save(){stack.push([m,path])},restore(){[m,path]=stack.pop()},
   translate(x,y){mul(1,0,0,1,x,y)},scale(x,y){mul(x,0,0,y,0,0)},
   rotate(t){mul(Math.cos(t),Math.sin(t),-Math.sin(t),Math.cos(t),0,0)},
   getImageData(){return {data:[]}},clip(p){path=p.d},
   drawImage(img,...args){
    if(img!==art)return;
    const [a,b,c,d,x,y]=m;
    const point=(u,v)=>[a*u+c*v+x,b*u+d*v+y];
    marks.push({path,point,args});
   }
  },{get:(o,k)=>k in o?o[k]:noop});
 }
 const c=vm.createContext({Image:class{async decode(){}},Path2D:class{constructor(d){this.d=d}},
  addEventListener:noop,document:{addEventListener:noop,createElement(){const g=context();return {getContext:()=>g}}},
  portraitLayer:()=>body,LeafFirstJob:{eligible:()=>true,load:()=>({items:gear}),starterReady:()=>({hatArt:art}),basicIcons:noop},
  LeafSharedArmor:{render(img,s,k,look){assert.ok(!look.hat);return {image:{}}}},
  LeafHatFit:require(base+'hat-fit.js'),LeafJobLayers:require(base+'job-layers.js')});
 c.window=c;vm.runInContext(fs.readFileSync(base+'../slot-floor.js','utf8'),c);
 return {c,marks};
}
function check(frame,mark,stage){
 const {point,path,args}=mark;
 const [w,h]=args.slice(-2);
 const {x,y,height,surface}=frame;
 const layouts=[[130,224,Math.min(183/height,221/y,258/surface.width),260],[180,340,124*1.8/.85/height,360]];
 const bounds=stage===1?[[5,106],[43,78],[88,33],[159,16],[188,36],[185,80],[113,122],[48,140]]:[[0,0],[w,0],[0,h],[w,h]];
 for(const [u,v] of bounds){
  const [l,t]=point(u,v);
  assert.ok(l>=0&&l<surface.width&&t>=0&&t<surface.height,JSON.stringify({l,t,w:surface.width,h:surface.height,stage}));
  for(const [cx,cy,s,width] of layouts){
   assert.ok(cx+(l-x)*s>0&&cx+(l-x)*s<width&&cy+(t-y)*s>0,'uncropped in equipment and selection');
  }
 }
 if(stage===0){
  assert.deepEqual(args.slice(0,4),[254,775,188,125]);
  // Center of the original bottom edge is row 120, below both sides, not cut at row 75.
  assert.match(path,/95 120/);
  assert.ok(point(95,120)[1]>Math.max(point(1,76)[1],point(187,76)[1]));
 }
}
test('both warrior portraits preserve the complete inherited brim and padded crown',async()=>{
 for(const sex of ['female','male'])for(let stage=0;stage<3;stage++){
  const {c,marks}=boot(stage,sex);
  const frame=await c.LeafJobFront({job:'warrior',gear:{version:1}},sex,{});
  assert.equal(marks.length,1);check(frame,marks[0],stage);
 }
});
test('front hats fit the viewport across the other three jobs and all weapon sheets',async()=>{
 for(const job of ['mage','fighter','archer']){
  const api=require(base+job+'.js');
  let count=0;
  for(const file of fs.readdirSync(base+job).filter(n=>n.endsWith('.bin'))){
   const pack=api.unpack(z.gunzipSync(fs.readFileSync(base+job+'/'+file)),file.slice(0,-4));
   for(const s of pack.values())if(s.move==='front'){
    for(let stage=0;stage<3;stage++){
     const {c,marks}=boot(stage,s.sex);
     c['Leaf'+job[0].toUpperCase()+job.slice(1)+'Parts']={load:async()=>pack};
     const frame=await c.LeafJobFront({job,gear:{version:1},equipment:{weapon:s.kit}},s.sex,{});
     assert.equal(marks.length,1);check(frame,marks[0],stage);
    }
    count++;
   }
  }
  assert.ok(count>=6);
 }
});
