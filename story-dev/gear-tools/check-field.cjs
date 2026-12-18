// Compare every field frame against the artist's unbundled wardrobe renderer.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto'),vm=require('node:vm');
const {Image,Path2D,createCanvas}=require('@napi-rs/canvas');
const dist=path.join(__dirname,'../dist'),studio=path.join(__dirname,'../../prototypes/starter-wardrobe');
const digest=c=>createHash('sha256').update(c.getContext('2d').getImageData(0,0,c.width,c.height).data).digest('hex');
const urls=new Set(),packs=new Set();
function context(base){
 const w=vm.createContext({Path2D,atob,requestIdleCallback:setImmediate,
  Image:class extends Image{
   set src(src){super.src=Buffer.isBuffer(src)?src:fs.readFileSync(path.resolve(base,src))}
  },
  URL:{createObjectURL:data=>{urls.add(data);return data},revokeObjectURL:key=>assert.ok(urls.delete(key))},
  document:{createElement:()=>createCanvas(1,1)},
  async fetch(file){
   assert.ok(!packs.has(file),file);packs.add(file);
   const data=fs.readFileSync(path.join(dist,file));
   return {ok:true,blob:async()=>({size:data.length,slice:(a,b)=>data.subarray(a,b)})};
  }
 });
 w.window=w;
 return [w,file=>vm.runInContext(fs.readFileSync(path.join(base,file),'utf8'),w,{filename:file})];
}
async function verify(){
 const [field,load]=context(dist);
 load('gear/hat-fit.js');load('gear/prologue-data.js');load('gear/field-kit.js');
 const [src,run]=context(studio);
 src.LeafEquipment=require(path.join(studio,'equipment.js'));
 run(path.relative(studio,path.join(dist,'gear/hat-fit.js')));run('poses.js');run('gear.js');
 const gear=src.LeafGear;
 await gear.ready();
 for(const sex of ['male','female']){
  // Unlike the standalone wardrobe, the field has an empty hand without a weapon.
  const singles=[1,129,16385].flatMap(tier=>Array.from({length:7},(_,i)=>tier<<i));
  const masks=[0,127,16383,127|(85<<7),127*16385,127|(34<<7)|(73<<14),...singles];
  const expected=new Map();
  for(const m of gear.motions){
   await gear.prepare(sex,m.id);
   for(let k=0;k<m.n;k++)for(const mask of masks)
    expected.set([mask,m.id,k].join('/'),[m[sex],digest(gear.sprite(sex,m.id,k,mask,{weaponVisible:!!(mask&1)}))]);
  }
  // Each individual piece must actually affect at least one frame per hero.
  const frames=gear.motions.flatMap(m=>Array.from({length:m.n},(_,k)=>m.id+'/'+k));
  assert.equal(frames.length,42);
  for(const mask of singles){
   assert.ok(frames.some(frame=>expected.get(mask+'/'+frame)[1]!==expected.get('0/'+frame)[1]),
    sex+' invisible piece '+mask);
  }
  // Re-bake bare after the last outfit and check for stale pixels.
  for(const mask of [...masks,0]){
   const pending=new Set(frames);
   packs.clear();
   await field.LeafFieldKit.bake(sex,mask,(id,k,height,image,x,y)=>{
    const key=[mask,id,k].join('/');
    assert.deepEqual([x,y],[280,472]);
    assert.deepEqual([height,digest(image)],expected.get(key),sex+'/'+key);
    assert.ok(pending.delete(id+'/'+k),'duplicate frame '+sex+'/'+key);
   },new AbortController().signal);
   assert.equal(pending.size,0,'missing frame '+sex+'/'+mask+' '+[...pending].join(', '));
   assert.equal(urls.size,0);assert.equal(packs.size,3);
   for(const name of packs)assert.ok(name.startsWith('gear/'+sex+'-'));
  }
  console.log(sex,'42 frames × '+masks.length+' outfits matched fitted pixels, anchor and height, including a final unequip');
 }
 packs.clear();
 const stop=new AbortController();
 await assert.rejects(field.LeafFieldKit.bake('female',127,()=>stop.abort(),stop.signal),{name:'AbortError'});
 assert.equal(urls.size,0);
 console.log('Cancelled loading released all object URLs.');
}
verify().catch(e=>{console.error(e);process.exitCode=1});
