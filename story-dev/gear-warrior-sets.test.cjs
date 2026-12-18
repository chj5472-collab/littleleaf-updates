'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),z=require('node:zlib');
const assert=require('node:assert/strict'),test=require('node:test');
const read=p=>fs.readFileSync(path.join(__dirname,'dist/gear',p));
const L=require('./dist/gear/job-layers.js'),P=require('./dist/gear/warrior.js');
const F=require('./dist/gear/hat-fit.js');
function context(canvas){
 const env={window:{LeafJobLayers:L,LeafHatFit:F},Image:canvas?.Image||class{decode(){return Promise.resolve()}},
  p:{job:'warrior',equipment:{weapon:'swordShield',armor:true}},activeCharacterSlot:1,
  custom:{gender:'male'},AbortController,portraitLayer:()=>null,setTimeout,
  document:{createElement:()=>canvas.createCanvas(1,1)}};
 vm.createContext(env);
 vm.runInContext(read('warrior-sets.js').toString(),env);
 vm.runInContext(read('warrior-field.js').toString(),env);
 return env;
}
test('warrior trials are slot-bound, transient, validated and independent of the ledger',async()=>{
 const c=context(),wear=c.window.LeafWarriorWear,api=c.window.LeafWarriorSets;
 const before=JSON.stringify(c.p);
 assert.equal(api.sets.length,5);
 for(const [id] of api.sets){
  assert.ok(await wear.show(id));
  assert.equal(Object.keys(wear.current()).length,7);
  assert.equal(wear.current().hat,id);
 }
 assert.ok(await wear.show({hat:'wolf',cape:'star'}));
 assert.equal(await wear.show({hat:'no'}),false);
 assert.equal(await wear.show({hair:'wolf'}),false);
 assert.equal(wear.current().cape,'star');
 assert.equal(JSON.stringify(c.p),before);
 c.activeCharacterSlot++;assert.equal(wear.current(),null);
 const delayed=wear.show('guard');await wear.show(null);
 assert.equal(await delayed,false);assert.equal(wear.current(),null);
 c.p.secondJob='darkKnight';assert.equal(await wear.show('guard'),false);
});
let canvas;
try{canvas=require('@napi-rs/canvas')}catch{}
const root=process.env.LEAF_TEST_DIST;
test('field cache composes both sword and shield idle sheets, resets and bypasses other actors',
 {skip:!canvas||!root},async()=>{
 for(const sex of ['female','male']){
  const c=context(canvas),wear=c.window.LeafWarriorWear;
  const key=sex+'-swordShield',file=key+'-idle';
  const img=await canvas.loadImage(path.join(root,'assets/warrior',file+'.webp'));
  const queue=[];
  c.custom.gender=sex;c.window.requestIdleCallback=fn=>queue.push(fn);
  c.window.LeafWarriorParts={load:async()=>P.unpack(z.gunzipSync(read('warrior/'+key+'.bin')),key)};
  c.portraitLayer=()=>img;
  vm.runInContext(read('warrior-field.js').toString(),c);
  const live=c.window.LeafWarriorWear;
  const draw=()=>c.portraitLayer(file,'warrior');
  const hashes=new Set();
  for(const [id] of c.window.LeafWarriorSets.sets){
   assert.ok(await live.show(id));draw();await new Promise(r=>setImmediate(r));
   draw();while(queue.length)queue.shift()();
   const result=draw();assert.notEqual(result,img);
   assert.equal(result.width,img.width);
   hashes.add(require('node:crypto').createHash('sha256').update(result.toBuffer('image/png')).digest('hex'));
  }
  assert.equal(hashes.size,5);
  await live.show(null);assert.equal(draw(),img);
  await live.show('star');c.p={...c.p};assert.equal(draw(),img);assert.equal(live.current(),null);
 }
});
