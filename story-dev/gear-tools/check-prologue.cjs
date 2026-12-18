'use strict';
// Optional offline pixels and reproducible build. Run with sharp and @napi-rs/canvas.
const {createCanvas,Image,Path2D}=require('@napi-rs/canvas');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const dist=path.resolve(__dirname,'../dist'),read=name=>fs.readFileSync(path.join(dist,'gear',name));
const w=vm.createContext({Path2D,atob,document:{createElement:()=>createCanvas(1,1)},
 Image:class extends Image{set src(name){super.src=fs.readFileSync(path.join(dist,name))}}});
w.window=w;
const pixels=c=>Buffer.from(c.getContext('2d').getImageData(0,0,c.width,c.height).data.buffer);
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
async function check(sex,tier){
 const high=tier!=='village',wild=tier==='hunt';
 const selected=wild?127*16385:high?16383:127;
 const p={x:135,y:151,dir:1,story:{id:'dream',prologue:'wake'},coins:54,equipment:{weapon:'keep'}};
 const E=require('../../prototypes/starter-wardrobe/equipment.js');
 const model=E.create({slot:0,player:p,trial:true,stats:{cotton_gloves:{attackPct:1},worn_leather_shoes:{walkPct:1}}});
 E.allIds.forEach(id=>model.receive(id));assert.equal(model.select(selected),127);
 assert.equal(w.LeafStoryOutfit.maskOf(p),selected);
 const before=JSON.stringify(p),stats=model.getBonuses(0),map={yard:true};
 const live=w.LeafStoryOutfit.connect(w.StoryMotionArt,()=>w.LeafStoryOutfit.maskOf(p));
 const images=live.images(map,sex,p.story);
 assert.equal(images.length,2);
 await Promise.all(images.map(img=>img.decode()));
 assert.ok(images[1].naturalWidth===(wild?512:high?1070:1536));
 // A single inspector-only swap to the other tier also needs the village hat.
 if(high)await w.PrologueParts.hatImage('gear/village.webp').decode();
 const image=images[0],unit=124*.85/(sex==='female'?334:338);
 const field=createCanvas(270,180),expected=createCanvas(270,180);
 const ctx=field.getContext('2d'),reference=expected.getContext('2d');
 const render=w.PrologueInspector.renderer(image);
 const target=createCanvas(560,520),ref=createCanvas(560,520),g=ref.getContext('2d');
 const pairs=new Map(),clock={sleep:0,wake:0,palm:0};
 for(const [i,f] of w.PrologueFrames[sex].entries()){
  const rising=f.motionId==='palm'&&f.k>=5;
  const cue={id:rising?'rise':f.motionId,ms:clock[f.motionId]-(rising?1100:0)};
  clock[f.motionId]+=f.ms;
  for(const dir of [1,-1]){
   const label=[sex,f.motionId,f.k,dir].join('/');
   const draw=(mask,inspect=false)=>{
    const plan=render(target,f,mask,dir,inspect);
    assert.equal(plan.weaponVisible,false);assert.equal(plan.mask,mask&127);
    return pixels(target);
   };
   g.clearRect(0,0,560,520);g.save();g.translate(280,472);g.scale(dir,1);
   g.drawImage(image,f.sx,f.sy,400,400,-200,-380,400,400);g.restore();
   const raw=pixels(ref),base=draw(0);
   assert.ok(base.equals(raw),label+' base has changed');
   assert.ok(draw(1).equals(raw),label+' sword-only');
   const full=draw(selected),noBlade=draw(selected&~16513);
   if(high&&dir===1){
    assert.ok(draw(129).equals(raw),label+' steel-only');
    assert.ok(draw(16385).equals(raw),label+' crystal-only');
    for(const bit of [2,4,8,16,32,64])
     assert.ok(!full.equals(draw(selected^(bit<<(wild?14:7)))),label+' no change for '+tier+' part '+bit);
   }
   assert.ok(noBlade.equals(full),label+' weapon leaked');
   // Exercise the field path with the actual pose clock, scale, direction and root.
   p.dir=dir;
   ctx.clearRect(0,0,270,180);reference.clearRect(0,0,270,180);
   assert.equal(live.player(ctx,p,sex,map,cue),true);
   reference.save();reference.translate(p.x,p.y);reference.scale(dir,1);
   reference.imageSmoothingEnabled=true;reference.imageSmoothingQuality='high';
   render(target,f,selected,1);
   reference.drawImage(target,-280*unit,-472*unit,560*unit,520*unit);
   reference.restore();
   assert.ok(pixels(field).equals(pixels(expected)),label+' field/inspector mismatch');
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
   const mask=draw(selected,true);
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
 p.dir=1;
 assert.equal(JSON.stringify(p),before);assert.deepEqual(model.getBonuses(0),stats);
 p.story.prologue='walk';assert.equal(live.player(ctx,p,sex,map,null),false);
 console.log(sex,tier,'48 frames × 2 directions, field/inspector, ground, gloves, transitions and unchanged gear passed');
}
(async()=>{
 const {script}=await require('./prologue.cjs').output();
 assert.equal(hash(script),hash(read('prologue-data.js')),'Rebuild prologue data after a source change');
 assert.doesNotMatch(script,/coverLegacyGrip|closeFist|function knife/);
 for(const name of ['../maps/story-motion-art.js','hat-fit.js','prologue-data.js','prologue.js','story-outfit.js'])vm.runInContext(read(name).toString(),w);
 assert.equal(w.LeafEquipment,undefined);
 w.StoryMotionArt=vm.runInContext('StoryMotionArt',w);
 for(const tier of ['hunt','camp','village'])for(const sex of ['male','female'])await check(sex,tier);
})().catch(err=>{console.error(err);process.exitCode=1});
