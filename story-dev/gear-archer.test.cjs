'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path'),{gunzipSync}=require('node:zlib');
const L=require('./dist/gear/job-layers.js'),P=require('./dist/gear/archer.js');
const W=require('./dist/gear/warrior.js'),guides=require('../art-source/story/gear/archer/guides.json');
const read=name=>fs.readFileSync(path.join(__dirname,'dist/gear',name));
const bytes=key=>gunzipSync(read('archer/'+key+'.bin'));
const sheets=vm.runInNewContext(read('job-sheets.js').toString()+';window.LeafJobSheets.sheets',{window:{}}).filter(s=>s.job==='archer');

test('74 archer sheets keep the original 450 cells, roots, hand and projectile anchors',()=>{
 assert.equal(sheets.length,74);
 assert.equal(Object.keys(guides).length,sheets.length);
 let frames=0,pixels=0,visible=0;
 for(const sex of ['male','female'])for(const [kit,count] of Object.entries({
  shortbow:64,longbow:76,crossbow:67,unarmed:18
 })){
  const key=sex+'-'+kit,m=P.unpack(bytes(key),key);
  const source=sheets.filter(s=>s.sex===sex&&s.kit===kit);
  assert.equal(m.size,source.length);
  let subtotal=0;
  for(const s of source){
   const sheet=m.get(s.path),g=guides[s.path];
   assert.equal(sheet.sha256,s.sha256);assert.equal(g.sha256,s.sha256);
   assert.equal(g.frames.length,s.count);assert.equal(sheet.frames.length,s.count);
   for(const [k,cell] of sheet.frames.entries()){
    const {rig,counts,mask,W,H}=cell,f=L.frame(s,k);
    assert.deepEqual(L.validate(s,k,rig),[]);
    assert.equal(mask.length,W*H);
    assert.equal(counts.length,P.names.length);
    assert(counts.every((v,i)=>i===6||i>=10||v>0));
    const [object,hands,q,arrow]=g.frames[k].split('/');
    assert.equal(kit==='unarmed'&&hands.length===4,rig.farHandHidden);
    assert.equal(rig.wrists.length,rig.farHandHidden?1:2);
    assert.equal(!!rig.quiver,q!=='-');assert.equal(!!counts[10],!!rig.quiver);
    assert.equal(!!rig.arrow,!!arrow);assert.equal(!!counts[12],!!rig.arrow);
    assert.equal(!!counts[6],object!=='-');assert.equal(rig.weaponVisible,!!counts[6]);
    assert.equal(!!counts[11],kit!=='unarmed');
    if(rig.weaponVisible){
     visible++;
     assert.equal(rig.bow.tips.length,2);
     assert.equal(rig.weaponVisible,kit!=='unarmed');
     assert.notDeepEqual(rig.guard,rig.focus);
    }else{
     assert.equal(rig.focus,null);assert.equal(rig.bow,null);assert.equal(counts[11],0);
    }
    for(const pt of [rig.brow,rig.cape,rig.elbow,rig.hip,rig.shoulder,rig.gripZone,rig.freeHandZone,
     rig.shirtCenter,rig.pantsCenter,...rig.knees,...rig.bootTops,...rig.wrists,rig.focus,rig.guard,...(rig.bow?.tips||[]),rig.bow?.nock,...(rig.arrow||[]),...(rig.quiver||[])].filter(Boolean))
     assert(pt[0]>=0&&pt[1]>=0&&pt[0]<f.w&&pt[1]<f.h,s.path+' '+k);
    for(const dir of [-1,1])assert.deepEqual(L.world(f,rig.root,105,170,.43,dir),[105,170]);
    pixels+=counts.reduce((a,b)=>a+b,0);frames++;subtotal++;
   }
  }
  assert.equal(subtotal,count);
 }
 assert.deepEqual({frames,pixels,visible},{frames:450,pixels:20858339,visible:414});
});
test('unarmed packs cannot be mistaken for the other job even when the kit key matches',()=>{
 const b=bytes('male-unarmed');
 assert.throws(()=>W.unpack(b,'male-unarmed'));
 assert.throws(()=>P.unpack(b,'female-unarmed'));
 assert.throws(()=>P.unpack(b.subarray(0,-1),'male-unarmed'));
});
test('cloth affects only garment pixels and removing a weapon keeps the cape, hands and sparks',()=>{
 const n=P.names.length,cell={mask:Uint8Array.from(P.names.keys()),W:n,H:1,span:n};
 const src=Uint8ClampedArray.from(P.names.flatMap((_,i)=>[104,67,39,i===10?1:255])),before=src.slice();
 const out=P.paint(cell,src,'cloth'),bare=P.paint(cell,src,'hidden');
 for(let i=0;i<n;i++){
  const pixel=b=>b.slice(i*4,i*4+4);
  if(i===2)assert.notDeepEqual(pixel(out),pixel(src));
  else assert.deepEqual(pixel(out),pixel(src));
  if(![6,11,12].includes(i))assert.deepEqual(pixel(bare),pixel(src));
  assert.equal(out[i*4+3],src[i*4+3]);
 }
 assert.deepEqual(src,before);
});
test('all archer layers reach the shared compositor, including fingers and effect after the weapon',()=>{
 const n=P.names.length,src=Uint8ClampedArray.from(P.names.flatMap((_,i)=>[i+1,120,65,255]));
 const cell={l:0,t:0,W:n,H:1,mask:Uint8Array.from(P.names.keys()),counts:Array(n).fill(1)};
 const sheet={count:1,first:0,width:n,height:1,cols:1,rows:1,root:[0,0],ref:1,frames:[cell]};
 const ctx=vm.createContext({LeafJobLayers:L,document:{currentScript:{src:'https://localhost/gear/archer.js'},
  createElement(){return {getContext(){return this},drawImage(){},getImageData(){return {data:src}},
   putImageData(pixels){this.data=pixels.data}}}},ImageData:class {constructor(data){this.data=data}},URL});
 for(const file of ['job-parts.js','archer.js'])vm.runInContext(read(file).toString(),ctx);
 const layers=ctx.LeafArcherParts.split({},sheet,0),out=new Uint8ClampedArray(src.length),order=[];
 const canvas={save(){},restore(){},translate(){},scale(){},drawImage(layer){
  for(let i=0;i<src.length;i++)out[i]+=layer.data[i];
  order.push(P.names[Math.floor(layer.data.findIndex((v,i)=>i%4===3&&v)/4)]);
 }};
 assert.equal(L.draw(canvas,{sheet,k:0,x:0,y:0,unit:1,layers}),true);
 assert.deepEqual(out,src);
 assert(order.indexOf('weapon')<order.indexOf('fingers'));assert.equal(order.at(-1),'effect');
 assert(order.indexOf('bowstring')<order.indexOf('weapon'));
 assert(order.indexOf('arrow')<order.indexOf('fingers'));
 assert(order.indexOf('quiver')<order.indexOf('shirt'));
 const rig={...L.template({...sheet,path:'test',sha256:'1'},0)};
 Object.assign(sheet,{path:'test',sha256:'1'});
 for(const key of Object.keys(rig))if(rig[key]===null)rig[key]=[0,0];
 Object.assign(rig,{hatRad:0,shoulderRad:0,bootTops:[[0,0],[0,0]],knees:[[0,0],[0,0]],
  weaponVisible:false,guard:null,bladeRad:null,bladeLength:null,farHandHidden:false});
 order.length=0;
 L.draw(canvas,{sheet,k:0,x:0,y:0,unit:1,layers,rig});
 for(const id of ['bowstring','weapon','arrow'])assert(!order.includes(id));
 for(const id of ['quiver','fingers','effect'])assert(order.includes(id));
});
test('field hook follows the installed cell, ignores effects and invalidates pending kits',async()=>{
 const p={job:'archer',equipment:{weapon:'shortbow',armor:false},gear:{claimed:{}},coins:5};
 const ctx=vm.createContext({p,custom:{gender:'female'},AbortController,setTimeout});
 const img={complete:true,naturalWidth:200,naturalHeight:100},fx={...img};
 const requests=[],calls=[],idle=[],piece={width:60,height:60};
 ctx.window=ctx;
 ctx.requestIdleCallback=fn=>idle.push(fn);
 ctx.portraitLayer=id=>id==='arrow'?fx:img;
 ctx.LeafArcherParts={load:(sex,kit,signal)=>new Promise(resolve=>requests.push({sex,kit,signal,resolve})),
  render(image,sheet,k,mode){assert.equal(mode,'cloth');calls.push(k);return {image:piece}}};
 ctx.drawArcherBackstep=function(g){
  const x=ctx.portraitLayer('female-backstep','archer');
  g.drawImage(x,100,0,100,100,-20,-40,50,50);
  g.drawImage(ctx.portraitLayer('arrow','archer'),0,0,100,100,-10,0,50,50);
  return true;
 };
 vm.runInContext(read('archer-field.js').toString(),ctx);
 const draw=()=>{
  const log=[];
  assert(ctx.drawArcherBackstep({drawImage(...args){log.push(args)}}));
  assert.equal(log[1][0],fx);
  return log[0];
 };
 const before=JSON.stringify(p);
 ctx.portraitLayer('arrow','archer');ctx.portraitLayer('male-backstep','archer');
 assert.equal(requests.length,0);
 assert.equal(draw()[0],img);
 const frames=[0,1].map(()=>({W:60,H:60,l:10,t:20}));
 requests[0].resolve(new Map([['assets/archer/female-backstep.webp',
  {width:200,height:100,cols:2,rows:1,count:2,first:0,frames}]]));
 await new Promise(r=>setImmediate(r));
 for(let n=0;n<5;n++)assert.deepEqual(draw(),[piece,0,0,60,60,-15,-30,30,30]);
 assert.deepEqual(calls,[1]);assert.equal(JSON.stringify(p),before);
 p.equipment.weapon='longbow';ctx.portraitLayer('female-longbow-arrow-rain','archer');
 assert.equal(requests[1].kit,'longbow');assert(requests[0].signal.aborted);
 p.secondJob='mechanic';assert.equal(draw()[0],img);
 assert(requests[1].signal.aborted);
 requests[1].resolve(new Map());idle.forEach(fn=>fn());
 p.secondJob=null;p.equipment.armor=true;assert.equal(draw()[0],img);
 assert.deepEqual(calls,[1]);assert.equal(requests.length,2);
});
test('the updater loads the field bridge once, and F8 offers archer parts independently',()=>{
 const html=read('jobs.html').toString();
 const field=require('./rules.json').find(r=>r[0]==='index.html'&&r[2].includes('gear/job-field.js'))[2];
 assert(field.indexOf('gear/archer.js')>field.indexOf('gear/job-parts.js'));
 assert(field.indexOf('gear/archer-field.js')>field.indexOf('gear/archer.js'));
 assert.equal(field.split('gear/archer-field.js').length,2);
 assert(!html.includes('archer-field.js'));
 for(const id of ['bowstring','arrow','quiver'])assert(html.includes('value="'+id+'"'));
});
