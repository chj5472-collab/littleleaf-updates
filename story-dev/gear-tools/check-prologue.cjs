'use strict';
// Optional offline pixels and reproducible build. Run with sharp and @napi-rs/canvas.
const {createCanvas,Image,Path2D,loadImage}=require('@napi-rs/canvas');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const dist=path.resolve(__dirname,'../dist'),read=name=>fs.readFileSync(path.join(dist,'gear',name));
const w=vm.createContext({Path2D,atob,document:{createElement:()=>createCanvas(1,1)},
 LeafPack:{'shop.webp':'village.webp'},Image:class extends Image{set src(name){super.src=read(name)}}});
w.window=w;
const pixels=c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
async function check(sex){
 const image=await loadImage(fs.readFileSync(path.join(dist,'assets/story/motions',sex+'.webp')));
 const render=w.PrologueInspector.renderer(image);
 const target=createCanvas(560,520),ref=createCanvas(560,520),g=ref.getContext('2d');
 const pairs=new Map();
 for(const [i,f] of w.PrologueFrames[sex].entries()){
  for(const dir of [1,-1]){
   const label=[sex,f.motionId,f.k,dir].join('/');
   const draw=(mask,inspect=false)=>{
    const plan=render(target,f,mask,dir,inspect);
    assert.equal(plan.weaponVisible,false);assert.equal(plan.mask,mask);
    return pixels(target);
   };
   g.clearRect(0,0,560,520);g.save();g.translate(280,472);g.scale(dir,1);
   g.drawImage(image,f.sx,f.sy,400,400,-200,-380,400,400);g.restore();
   const raw=pixels(ref),base=draw(0);
   assert.ok(base.equals(raw),label+' base has changed');
   assert.ok(draw(1).equals(raw),label+' sword-only');
   const full=draw(127),noBlade=draw(126);
   assert.ok(noBlade.equals(full),label+' weapon leaked');
   assert.ok(!base.equals(full),label+' no outfit');
   for(let a=3;a<full.length;a+=4)if(full[a]>30){
    const n=(a-3)/4;
    if(n%560===0||n%560===559||n<560||n>=473*560)assert.fail(label+' clipped or below ground');
   }
   if([0,12,35,36].includes(i)){
    const k=dir+'/'+(i<35?'sleep':'seated');
    if(pairs.has(k))assert.equal(hash(full),pairs.get(k),label+' seam');
    pairs.set(k,hash(full));
   }
   const mask=draw(127,true);
   let hand=0,far=0;
   w.PrologueInspector.runs(f,(tag,x,y,len)=>{
    if(tag!==16&&tag!==17)return;
    for(let j=0;j<len;j++){
     const a=4*((92+y)*560+(dir===1?80+x+j:479-x-j));
     assert.ok(raw[a+3]>=128,label+' hand off body');
     // The gold near hand and pink far hand must survive all foreground passes.
     assert.ok(mask[a]>235&&Math.abs(mask[a+1]-(tag===16?191:125))<14,label+' occluded glove');
     if(tag===16)hand++;else far++;
    }
   });
   assert.ok(hand>20&&Boolean(far)===!f.hidden,label+' glove visibility');
  }
 }
 console.log(sex,'48 frames × 2 directions, ground, empty hands, foreground gloves and both transitions passed');
}
(async()=>{
 const {script}=await require('./prologue.cjs').output();
 assert.equal(hash(script),hash(read('prologue-data.js')),'Rebuild prologue data after a source change');
 assert.doesNotMatch(script,/coverLegacyGrip|closeFist|function knife/);
 for(const name of ['model.js','prologue-data.js','prologue.js'])vm.runInContext(read(name).toString(),w);
 await w.PrologueParts.ready();
 for(const sex of ['male','female'])await check(sex);
})().catch(err=>{console.error(err);process.exitCode=1});
