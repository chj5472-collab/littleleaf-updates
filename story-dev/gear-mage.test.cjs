'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path'),{gunzipSync}=require('node:zlib');
const L=require('./dist/gear/job-layers.js'),P=require('./dist/gear/mage.js');
const W=require('./dist/gear/warrior.js'),guides=require('../art-source/story/gear/mage/guides.json');
const read=name=>fs.readFileSync(path.join(__dirname,'dist/gear',name));
const bytes=key=>gunzipSync(read('mage/'+key+'.bin'));
const sheets=vm.runInNewContext(read('job-sheets.js').toString()+';window.LeafJobSheets.sheets',{window:{}}).filter(s=>s.job==='mage');

test('100 source hashes and 404 frames retain both foot anchors and separate hands from casting targets',()=>{
 assert.equal(sheets.length,100);
 assert.equal(Object.keys(guides).length,sheets.length);
 let frames=0,pixels=0,visible=0;
 for(const sex of ['male','female'])for(const [kit,count] of Object.entries({
  staff:37,distanceStaff:46,orb:50,spellbook:43,unarmed:26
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
    assert(counts.every((v,i)=>i===6||i===10||v>0));
    const [object,hands]=g.frames[k].split('/');
    assert.equal(hands.length===4,rig.farHandHidden);
    assert.equal(rig.wrists.length,hands.length/4);
    assert.equal(!!counts[6],object!=='-');assert.equal(rig.weaponVisible,!!counts[6]);
    if(rig.weaponVisible){
     const [l,t,r,b]=rig.bounds,[x,y]=rig.focus;
     assert(x>=l&&x<=r&&y>=t&&y<=b);visible++;
     if(kit==='orb')assert.notDeepEqual(rig.gripZone,rig.focus);
    }else{
     assert.equal(rig.focus,null);assert.equal(rig.bounds,null);
    }
    for(const pt of [rig.brow,rig.cape,rig.elbow,rig.hip,rig.shoulder,rig.gripZone,rig.freeHandZone,
     rig.shirtCenter,rig.pantsCenter,...rig.knees,...rig.bootTops,...rig.wrists,rig.focus,rig.guard].filter(Boolean))
     assert(pt[0]>=0&&pt[1]>=0&&pt[0]<f.w&&pt[1]<f.h,s.path+' '+k);
    for(const dir of [-1,1])assert.deepEqual(L.world(f,rig.root,105,170,.43,dir),[105,170]);
    pixels+=counts.reduce((a,b)=>a+b,0);frames++;subtotal++;
   }
  }
  assert.equal(subtotal,count);
 }
 assert.deepEqual({frames,pixels,visible},{frames:404,pixels:13852215,visible:344});
});
test('unarmed packs cannot be mistaken for the other job even when the kit key matches',()=>{
 const b=bytes('male-unarmed');
 assert.throws(()=>W.unpack(b,'male-unarmed'));
 assert.throws(()=>P.unpack(b,'female-unarmed'));
 assert.throws(()=>P.unpack(b.subarray(0,-1),'male-unarmed'));
});
test('cloth affects only garment pixels and removing a weapon keeps the cape, hands and sparks',()=>{
 const n=P.names.length,cell={mask:Uint8Array.from(P.names.keys()),W:n,H:1,span:n};
 const src=Uint8ClampedArray.from(P.names.flatMap((_,i)=>[104,67,109,i===10?1:255])),before=src.slice();
 const out=P.paint(cell,src,'cloth'),bare=P.paint(cell,src,'hidden');
 for(let i=0;i<n;i++){
  const pixel=b=>b.slice(i*4,i*4+4);
  if([2,3,5,7].includes(i))assert.notDeepEqual(pixel(out),pixel(src));
  else assert.deepEqual(pixel(out),pixel(src));
  if(i!==6)assert.deepEqual(pixel(bare),pixel(src));
  assert.equal(out[i*4+3],src[i*4+3]);
 }
 assert.deepEqual(src,before);
});
test('all mage layers reach the shared compositor, including fingers and effect after the weapon',()=>{
 const n=P.names.length,src=Uint8ClampedArray.from(P.names.flatMap((_,i)=>[i+1,120,65,255]));
 const cell={l:0,t:0,W:n,H:1,mask:Uint8Array.from(P.names.keys()),counts:Array(n).fill(1)};
 const sheet={count:1,first:0,width:n,height:1,cols:1,rows:1,root:[0,0],ref:1,frames:[cell]};
 const ctx=vm.createContext({LeafJobLayers:L,document:{currentScript:{src:'https://localhost/gear/mage.js'},
  createElement(){return {getContext(){return this},drawImage(){},getImageData(){return {data:src}},
   putImageData(pixels){this.data=pixels.data}}}},ImageData:class {constructor(data){this.data=data}},URL});
 for(const file of ['job-parts.js','mage.js'])vm.runInContext(read(file).toString(),ctx);
 const layers=ctx.LeafMageParts.split({},sheet,0),out=new Uint8ClampedArray(src.length),order=[];
 const canvas={save(){},restore(){},translate(){},scale(){},drawImage(layer){
  for(let i=0;i<src.length;i++)out[i]+=layer.data[i];
  order.push(P.names[Math.floor(layer.data.findIndex((v,i)=>i%4===3&&v)/4)]);
 }};
 assert.equal(L.draw(canvas,{sheet,k:0,x:0,y:0,unit:1,layers}),true);
 assert.deepEqual(out,src);
 assert(order.indexOf('weapon')<order.indexOf('fingers'));assert.equal(order.at(-1),'effect');
});
test('only first-job mage sprites request packs and late work cannot change a different kit or job',async()=>{
 const actor={job:'mage',equipment:{weapon:null,armor:false},gear:{claimed:{}},coins:184};
 const requests=[],img={complete:true,naturalWidth:200,naturalHeight:200};
 const ctx=vm.createContext({p:actor,custom:{gender:'female'},portraitLayer:()=>img,AbortController,
  window:{LeafMageParts:{load:(sex,kit,signal)=>new Promise(resolve=>requests.push({sex,kit,signal,resolve}))}},
  setTimeout,document:{createElement(){assert.fail('unexpected drawing')}}});
 vm.runInContext(read('warrior-field.js').toString(),ctx);
 const draw=(id,folder='mage')=>assert.equal(ctx.portraitLayer(id,folder),img);
 for(const id of ['meteor-effects','orb-bolt-flight','female-orb-side','male-unequipped-side'])draw(id);
 draw('female-unequipped-side','other');assert.equal(requests.length,0);
 draw('female-unequipped-side');assert.equal(requests[0].kit,'unarmed');
 actor.equipment.weapon='orb';draw('female-orb-forwardCast');
 assert(requests[0].signal.aborted);assert.equal(requests[1].kit,'orb');
 actor.secondJob='yokai';draw('female-orb-side');
 assert(requests[1].signal.aborted);assert.equal(requests.length,2);
 const before=JSON.stringify(actor);
 for(const r of requests)r.resolve(new Map());
 await new Promise(resolve=>setImmediate(resolve));assert.equal(JSON.stringify(actor),before);
});
test('both profiles load in order in the field and F8 without a duplicate hook',()=>{
 const field=require('./rules.json').find(r=>r[0]==='index.html'&&r[2].includes('gear/job-field.js'))[2];
 const viewer=read('jobs.html').toString();
 for(const source of [field,viewer]){
  let cursor=-1;
  for(const file of ['job-layers.js','job-parts.js','warrior.js','mage.js']){
   assert.equal(source.split('/'+file+'"').length+source.split('"'+file+'"').length,3);
   assert(source.indexOf(file)>cursor);cursor=source.indexOf(file);
  }
 }
 assert(field.indexOf('gear/warrior-field.js')>field.indexOf('gear/mage.js'));
 assert(!viewer.includes('warrior-field.js'));
});
