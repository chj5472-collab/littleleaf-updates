'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('./dist/gear/weapon-wear.js'),catalog=require('./dist/gear/weapon-catalog.js');
test('every set/kit is validated, only measured weapon pixels receive texture',()=>{
 for(const item of catalog.list()){
  const W=18,H=12,mask=new Uint8Array(W*H),bytes=new Uint8ClampedArray(W*H*4);
  const types=[0,1,2,3,4,5,6,7,8,9,10,11,12,13];
  for(let i=0;i<mask.length;i++){mask[i]=types[i%types.length];bytes.set([180,158,142,i%5===0?0:255],i*4)}
  const previous=bytes.slice(),cell={l:0,t:0,W,H,mask,span:W,rig:{guard:[2,3],bladeRad:.2,bladeLength:W,focus:[5,4],offhand:{center:[8,8]}}};
  assert.ok(A.paint(bytes,cell,item,item.job,item.kit)>0);
  let n=0;for(let i=0;i<mask.length;i++){
   const p=i*4,changed=bytes[p]!==previous[p]||bytes[p+1]!==previous[p+1]||bytes[p+2]!==previous[p+2];
   assert.equal(bytes[p+3],previous[p+3]);if(changed){assert.ok(A.isWeapon(item.job,mask[i]));assert.ok(previous[p+3]);n++}
  }
  assert.ok(n);const snapshot=bytes.slice();assert.equal(A.paint(bytes,cell,item,'unknown',item.kit),0);assert.deepEqual(bytes,snapshot);
  assert.equal(A.paint(bytes,cell,item,item.job,'unarmed'),0);
 }
});
test('trial checks job, kit, actor, slot, sex, advancement and never saves',()=>{
 for(const item of catalog.list()){
  const actor={equipment:{weapon:item.kit},coins:9,gear:{inventory:[]}};
  const baseline=JSON.stringify(actor);
  let context={actor,job:item.job,kit:item.kit,slot:0,sex:'male',secondJob:false};
  const state=A.trial(()=>context);
  assert.equal(state.show(item.id),true);assert.equal(state.current(),item);
  assert.equal(state.show('bad'),false);assert.equal(state.current(),item);
  for(const patch of [{slot:1},{actor:{}},{sex:'female'},{kit:'unarmed'},{job:'bad'},{secondJob:true}]){
   const original=context;context={...context,...patch};assert.equal(state.current(),null);assert.equal(state.show(item.id),A.valid(item,context.job,context.kit)&&!context.secondJob);
   state.show(null);context=original;assert.equal(state.show(item.id),true);
  }
  assert.equal(state.show(null),true);assert.equal(state.current(),null);assert.equal(JSON.stringify(actor),baseline);
 }
});
test('field and F8 registration include one read-only appearance layer per native renderer',()=>{
 const read=n=>fs.readFileSync(path.join(__dirname,'dist/gear',n),'utf8');
 const rules=fs.readFileSync(path.join(__dirname,'rules.json'),'utf8');
 for(const f of ['weapon-catalog.js','weapon-wear.js','weapon-field.js'])assert.ok(rules.includes('gear/'+f));
 for(const f of ['warrior-field.js','archer-field.js','fighter-field.js']){assert.ok(read(f).includes('LeafWeaponArt.render'));assert.ok(read(f).includes('LeafWeaponWear?.current'))}
 assert.ok(read('job-field.js').includes('LeafWeaponWear?.hands'));
 assert.ok(read('job-viewer.js').includes('weaponArt.render'));assert.ok(read('job-viewer.js').includes('weaponArt.handAtlas'));
 assert.ok(read('weapons.html').includes('LeafWeaponWear?.show'));
});
test('all 26 weapons have stable +1/+2/+3 colors without moving any mask or affecting body pixels',()=>{
 for(const item of catalog.list()){
  const colors=new Set(),cell={W:2,H:1,l:0,t:0,mask:[6,2],rig:{},span:2};
  for(let n=0;n<=3;n++){
   const ink=A.enhanced(item,n);
   assert.equal(A.enhanced(item,n),ink);
   const bytes=new Uint8ClampedArray([125,115,92,191,11,22,33,255]);
   assert.equal(A.paint(bytes,cell,ink,item.job,item.kit),1);
   assert.deepEqual([...bytes.slice(3)],[191,11,22,33,255]);
   colors.add(bytes.slice(0,3).join());
  }
  assert.equal(colors.size,4);
  for(let n=4;n<=10;n++)assert.equal(A.enhanced(item,n),A.enhanced(item,3));
  assert.equal(A.enhanced(item,11),item);
 }
});
test('development motion index keeps paired anchors and all source frames within sheet bounds',()=>{
 const context={window:{}};
 require('node:vm').runInNewContext(fs.readFileSync(path.join(__dirname,'dist/gear/job-sheets.js'),'utf8'),context);
 const {sheets}=context.window.LeafJobSheets,L=require('./dist/gear/job-layers.js');
 for(const s of sheets){
  assert.ok(sheets.some(t=>t.sex!==s.sex&&s.job===t.job&&s.kit===t.kit&&s.move===t.move&&s.count===t.count));
  if(s.move==='hands')continue;
  for(let i=0;i<s.count;i++){
   const f=L.frame(s,i);
   assert.ok(f.sx>=0&&f.sy>=0&&f.sx+f.w<=s.width&&f.sy+f.h<=s.height,s.path);
   assert.ok(f.root[0]>=0&&f.root[0]<=f.w&&f.root[1]>=0&&f.root[1]<=f.h);
  }
 }
});
