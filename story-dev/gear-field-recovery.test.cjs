'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),zlib=require('node:zlib');
const root=__dirname+'/dist/gear/';
const kits={warrior:'greatsword',archer:'shortbow',mage:'staff',fighter:'unarmed'};
function world(job,sex,fail){
 const kit=kits[job],images=[],warnings=[],rotations=[],draws=[];
 const profile=require(root+job+'.js'),key=sex+'-'+kit;
 const sheets=profile.unpack(zlib.gunzipSync(fs.readFileSync(root+job+'/'+key+'.bin')),key);
 const hero={job,equipment:{weapon:job==='fighter'?'handWrap':kit}};
 const items={cape:{job,stage:0,tier:0,slot:'cape',warriorBasic:job==='warrior',roadBasic:job!=='warrior'}};
 let loads=0,source,sheet,k;
 const context=new Proxy({rotate(t){rotations.push(t)},getImageData(){return {data:[]}}},{get:(o,k)=>o[k]??(()=>{})});
 const c={p:hero,custom:{gender:sex},AbortController,activeCharacterSlot:0,console:{warn(...a){warnings.push(a)}},
  document:{createElement:()=>({getContext:()=>context})},
  Image:class{async decode(){images.push(this.src);if(fail(images.length))throw Error('interrupted')}},
  LeafJobLayers:require(root+'job-layers.js'),
  LeafSharedWear:{preview:()=>false},LeafSharedArmor:{ready:Promise.resolve(),prepare(){},stamp(){}},
  LeafFirstJob:{load:()=>({visible:items}),basicIcons:()=>({})},
  hero(g){const f=c.LeafJobLayers.frame(sheet,k);g.drawImage(source,f.sx,f.sy,f.w,f.h,0,0,f.w,f.h)}};
 c['Leaf'+job[0].toUpperCase()+job.slice(1)+'Parts']={load:async()=>{loads++;return sheets}};
 c.window=c;vm.runInNewContext(fs.readFileSync(root+'warrior-field.js','utf8'),c);
 return {c,images,warnings,draws,rotations,loads:()=>loads,ready:()=>c.LeafFieldOutfit.prepare(hero,sex,items),
  motion(name){
   sheet=[...sheets.values()].find(s=>s.move===name||s.move==='field-'+name);
   source={src:sheet.path,naturalWidth:sheet.width,naturalHeight:sheet.height};
   const g={drawImage(im){draws.push(im)}};
   for(k=0;k<sheet.count;k++)c.hero(g,0,0,.85);
   return source;
  }};
}
for(const job of Object.keys(kits))for(const sex of ['male','female']){
 test(job+' '+sex+' recovers a lost outfit atlas without a weapon swap or second mask download',async()=>{
  const q=world(job,sex,n=>n===1);
  await q.ready();await q.ready();
  assert.equal(q.loads(),1);assert.equal(q.images.length,2);assert(!q.warnings.length);
  for(const m of ['walk','jump']){
   q.rotations.length=0;q.draws.length=0;
   const source=q.motion(m);
   assert(q.draws.length>=4);assert(!q.draws.includes(source),'native fallback instead of equipped pose');
   assert.equal(q.rotations.length,q.draws.length,'one rotation per cloak around its clasp');
   assert(new Set(q.rotations).size>1,'hem follows the pose');
   const old=q.draws.slice();q.motion(m);
   assert.deepEqual(q.draws.slice(old.length),old);assert.equal(q.rotations.length,old.length);
  }
 });
}
test('a permanently missing source stops after one retry with a playable native fallback',async()=>{
 const q=world('mage','male',()=>true);
 await q.ready();await q.ready();
 const source=q.motion('walk');assert(q.draws.every(s=>s===source));
 assert.equal(q.loads(),1);assert.equal(q.images.length,2);assert.equal(q.warnings.length,1);
});
test('changing kit during recovery cancels the obsolete request',async()=>{
 const q=world('warrior','male',n=>n===1),delays=[];
 q.c.setTimeout=fn=>delays.push(fn);
 const old=q.ready();await new Promise(r=>setImmediate(r));assert.equal(delays.length,1);
 q.c.p.equipment.weapon='dualBlades';
 await q.ready();delays[0]();await old;
 assert.equal(q.images.length,2);assert.equal(q.loads(),2);assert(!q.warnings.length);
});
