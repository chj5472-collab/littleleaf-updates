'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f));
function scene(reduced=false){
 const urls=[],calls=[],tones=[],labels=[],rects=[],glow={addColorStop(){}};
 const g=new Proxy({drawImage(...a){calls.push(a)},fillRect(...a){rects.push(a)},createRadialGradient(){return glow}},
  {get:(o,k)=>o[k]??(()=>{})});
 const m={storyBoss:true,monsterId:'corrupted_crystal_slime',x:725,y:574,hp:396,maxHP:396,
  facing:1,hurt:0,stun:0,alive:true,seed:0};
 const w=vm.createContext({mobs:[m],GROUND:574,WORLD:2000,cam:0,W:1280,ctx:g,Story:{god:false},
  bindings:{jump:'KeyG'},keyName:code=>code.slice(3),text:(g,...args)=>labels.push(args),
  immune:0,p:{x:272,y:574},WindForest:{makeAmbience:()=>()=>{}},leafSound:{play(){}},
  matchMedia:()=>({matches:reduced}),Image:class{set src(url){this.url=url;urls.push(url);this.naturalWidth=576}}});
 for(const file of ['maps/crystal-heart','events/crystal'])vm.runInContext(read('dist/'+file+'.js').toString(),w);
 const [a,event]=vm.runInContext('[CrystalHeart,StoryCrystal]',w);
 function effects(t){return a.effects(g,w.mobs,574,0,1280,t)}
 function sound(){a.sound({currentTime:0},{},true,k=>tones.push(k))}
 return {w,g,a,m,event,effects,sound,urls,tones,calls,labels,rects};
}
test('cave atlas loads once and the ordinary F8 slime stays on its default renderer',()=>{
 const {g,a,m,urls,calls}=scene();
 assert.equal(urls.length,0);assert.equal(a.images(),a.images());
 assert.deepEqual(urls,['boss','spells'].map(id=>'assets/story/crystal-heart/'+id+'.webp'));
 assert.equal(a.slime(g,{...m,storyBoss:false,monsterId:'crystal_slime'},1,0,1280),false);
 assert.equal(a.slime(g,m,1,970,1150),true);assert.equal(calls.length,0);
 assert(a.slime(g,m,1,827,1150)); // A wide pose can still enter at this edge.
 const [body]=calls.filter(c=>c[0]===a.images()[0]);
 assert.deepEqual(body.slice(3),[224,224,-56,-104,112,112]);
});
test('double the boss around its foot and keep the same field scale during the break',()=>{
 const {g,a,m,w,effects}=scene(),[boss]=a.images();
 const stack=[],feet=[];
 let sx=1,sy=1,x=0,y=0;
 g.save=()=>stack.push([sx,sy,x,y]);
 g.restore=()=>{[sx,sy,x,y]=stack.pop()};
 g.translate=(dx,dy)=>{x+=sx*dx;y+=sy*dy};
 g.scale=(dx,dy)=>{sx*=dx;sy*=dy};
 g.drawImage=(image,ix,iy,iw,ih,dx,dy,dw,dh)=>{
  if(image===boss)feet.push([Math.round(x+sx*(dx+dw/2)),Math.round(y+sy*(dy+dh*208/224)),Math.abs(sx),sy]);
 };
 for(const facing of [1,-1]){
  g.save();g.translate(m.x,m.y);g.scale(1.1,1.1);g.translate(-m.x,-m.y);
  a.slime(g,{...m,facing},0,0,1280);g.restore();
 }
 m.alive=false;w.mobs=[];a.burst(m,1,1.1);effects(1.01);
 assert.deepEqual(feet,Array(3).fill([725,574,2.2,2.2]));
 assert.equal(stack.length,0);assert.equal(a.bodyScale,2);
});
test('warnings clear the HP bar and keep the real danger zone and jump key',()=>{
 const {a,m,effects,labels,rects}=scene();
 a.images();
 m.crystal={phase:'warn',wave:false,x:725,duration:1.15,left:.5};
 assert(effects(1));
 assert(rects.some(r=>r.join() === '641,462,168,112'));
 assert(rects.some(r=>r.join() === '609,274,232,36'));
 assert(274+36<574-112*1.1*a.bodyScale);
 Object.assign(m.crystal,{x:1260,wave:true});
 assert(effects(2));
 assert.deepEqual(labels.map(l=>l.slice(0,3)),[['수정 가시  ·  붉은 영역 피하기',725,297],['충격파  ·  G 점프',1152,297]]);
});
test('all poses, tell intervals and impact regions follow the encounter without changing its clock',()=>{
 const {w,g,a,m,event,effects,tones,sound,calls}=scene(),frames=new Set();
 const [boss,fx]=a.images();
 function collect(){
  for(const [image,x,y] of calls)if(image===boss)frames.add(y/224*4+x/224);
  calls.length=0;
 }
 let red=0,waves=0;
 for(let i=0;i<540;i++){
  const t=i/60;event.tick(m,1/60);
  const snapshot=JSON.stringify(m);
  sound();sound();a.slime(g,m,t,0,1280);collect();
  const override=effects(t);
  assert.equal(snapshot,JSON.stringify(m));
  assert.equal(override,m.crystal.phase!=='rest');
  if(m.crystal.phase==='warn'){collect();continue}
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
 for(const [key,w,h] of [['boss',896,1792],['spells',576,432]]){
  const b=read('dist/assets/story/crystal-heart/'+key+'.webp'),v=b.readUInt32LE(21);
  assert.equal(b.toString('ascii',12,16),'VP8L');
  assert.deepEqual([(v&16383)+1,(v>>>14&16383)+1],[w,h]);
 }
 for(const [key,d] of [['music/pulse-below',60],['story/crystal-heart/echoes',18]]){
  const b=read('dist/assets/'+key+'.ogg'),last=b.lastIndexOf('OggS');
  assert(b[last+5]&4);assert.equal(b.readBigUInt64LE(last+6),BigInt(32000*d));
 }
});
