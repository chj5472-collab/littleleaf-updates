'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f));
function scene(reduced=false){
 const urls=[],calls=[],tones=[],glow={addColorStop(){}};
 const g=new Proxy({drawImage(...a){calls.push(a)},createRadialGradient(){return glow}},
  {get:(o,k)=>o[k]??(()=>{})});
 const m={storyBoss:true,monsterId:'corrupted_crystal_slime',x:725,y:574,hp:396,maxHP:396,
  facing:1,hurt:0,stun:0,alive:true,seed:0};
 const w=vm.createContext({mobs:[m],GROUND:574,WORLD:2000,cam:0,W:1280,ctx:g,Story:{god:false},
  immune:0,p:{x:272,y:574},WindForest:{makeAmbience:()=>()=>{}},leafSound:{play(){}},
  matchMedia:()=>({matches:reduced}),Image:class{set src(url){this.url=url;urls.push(url);this.naturalWidth=576}}});
 for(const file of ['maps/crystal-heart','events/crystal'])vm.runInContext(read('dist/'+file+'.js').toString(),w);
 const [a,event]=vm.runInContext('[CrystalHeart,StoryCrystal]',w);
 function effects(t){return a.effects(g,w.mobs,574,0,1280,t)}
 function sound(){a.sound({currentTime:0},{},true,k=>tones.push(k))}
 return {w,g,a,m,event,effects,sound,urls,tones,calls};
}
test('cave atlas loads once and the ordinary F8 slime stays on its default renderer',()=>{
 const {g,a,m,urls,calls}=scene();
 assert.equal(urls.length,0);assert.equal(a.images(),a.images());
 assert.deepEqual(urls,['boss','spells'].map(id=>'assets/story/crystal-heart/'+id+'.webp'));
 assert.equal(a.slime(g,{...m,storyBoss:false,monsterId:'crystal_slime'},1,0,1280),false);
 assert.equal(a.slime(g,m,1,850,1150),true);assert.equal(calls.length,0);
 assert(a.slime(g,m,1,0,1280));
 const [body]=calls.filter(c=>c[0]===a.images()[0]);
 assert.deepEqual(body.slice(3),[144,144,-72,-128,144,144]);
});
test('all poses, tell intervals and impact regions follow the encounter without changing its clock',()=>{
 const {w,g,a,m,event,effects,tones,sound,calls}=scene(),frames=new Set();
 const [boss,fx]=a.images();
 function collect(){
  for(const [image,x,y] of calls)if(image===boss)frames.add(y/144*4+x/144);
  calls.length=0;
 }
 let red=0,waves=0;
 for(let i=0;i<540;i++){
  const t=i/60;event.tick(m,1/60);
  const snapshot=JSON.stringify(m);
  sound();sound();a.slime(g,m,t,0,1280);collect();
  const override=effects(t);
  assert.equal(snapshot,JSON.stringify(m));
  assert.equal(override,m.crystal.phase==='strike');
  const rects=calls.filter(c=>c[0]===fx&&c[2]<288);
  if(override&&m.crystal.wave){
   if(m.crystal.r<500)assert.equal(rects.length,2);
   for(const r of rects)assert.deepEqual(r.slice(-4),[-26,-42,52,42]);
   waves++;
  }else if(override){
   assert.deepEqual(rects.map(r=>r.slice(-2)),[[66,82],[66,82],[92,112]]);red++;
  }
  collect();
 }
 assert(red&&waves);assert.deepEqual(tones,[74,68,62,69,76,81]);
 m.crystal=null;
 for(const walking of [true,false]){
  m.walking=walking;
  for(let j=0;j<180;j++){a.slime(g,m,j/60,0,1280);collect()}
 }
 for(const hurt of [.32,.23,.15,.07]){a.slime(g,{...m,hurt},0,0,1280);collect()}
 m.alive=false;w.mobs=[];a.burst(m,10,1.1);
 for(const dt of [.01,.12,.25,.36]){assert(effects(10+dt));collect()}
 assert.deepEqual([...frames].sort((x,y)=>x-y),Array.from({length:32},(_,i)=>i));
 assert.equal(effects(10.48),false); // The director takes over the crystal and leaf.
 a.burst(m,11,1.1);a.enter();assert.equal(effects(11.1),false);
});
test('reduced motion preserves attack size and omits the particle trail',()=>{
 const {a,m,effects,calls}=scene(true);
 a.images();m.crystal={phase:'strike',wave:true,x:780,r:100};
 assert(effects(1));assert.equal(calls.length,2);
 for(const call of calls)assert.deepEqual(call.slice(-2),[52,42]);
});
test('the dev patch connects the cave before registration and carries complete image and audio streams',()=>{
 const rules=require('./rules.json');
 let page=read('../overlay/dist/index.html').toString();
 for(const [file,from,to] of rules)if(file==='index.html')page=page.replace(from,()=>to);
 const ref='maps/crystal-heart.js';
 assert.equal(page.split(ref).length,2);
 assert(page.indexOf('maps/wind-forest.js')<page.indexOf(ref)&&page.indexOf(ref)<page.indexOf('maps/highlands.js'));
 for(const [key,h] of [['boss',1152],['spells',432]]){
  const b=read('dist/assets/story/crystal-heart/'+key+'.webp'),v=b.readUInt32LE(21);
  assert.equal(b.toString('ascii',12,16),'VP8L');
  assert.deepEqual([(v&16383)+1,(v>>>14&16383)+1],[576,h]);
 }
 for(const [key,d] of [['music/pulse-below',60],['story/crystal-heart/echoes',18]]){
  const b=read('dist/assets/'+key+'.ogg'),last=b.lastIndexOf('OggS');
  assert(b[last+5]&4);assert.equal(b.readBigUInt64LE(last+6),BigInt(32000*d));
 }
});
