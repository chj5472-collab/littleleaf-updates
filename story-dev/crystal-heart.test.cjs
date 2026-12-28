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
  immune:0,p:{x:583,y:574},WindForest:{makeAmbience:()=>()=>{}},leafSound:{play(){}},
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
 assert.deepEqual(urls,['mossback','seal'].map(id=>'assets/story/crystal-heart/'+id+'.webp'));
 assert.equal(a.slime(g,{...m,storyBoss:false,monsterId:'crystal_slime'},1,0,1280),false);
 assert.equal(a.slime(g,m,1,970,1150),true);assert.equal(calls.length,0);
 assert(a.slime(g,m,1,827,1150)); // A wide pose can still enter at this edge.
 const [body]=calls.filter(c=>c[0]===a.images()[0]);
 assert.deepEqual(body.slice(3),[320,320,-128,-252.8,256,256]);
});
test('anchor the boss around its foot and keep the same field scale during the break',()=>{
 const {g,a,m,w,effects}=scene(),[boss]=a.images();
 const stack=[],feet=[];
 let sx=1,sy=1,x=0,y=0;
 g.save=()=>stack.push([sx,sy,x,y]);
 g.restore=()=>{[sx,sy,x,y]=stack.pop()};
 g.translate=(dx,dy)=>{x+=sx*dx;y+=sy*dy};
 g.scale=(dx,dy)=>{sx*=dx;sy*=dy};
 g.drawImage=(image,ix,iy,iw,ih,dx,dy,dw,dh)=>{
  if(image===boss)feet.push([Math.round(x+sx*(dx+dw/2)),Math.round(y+sy*(dy+dh*316/320)),Math.abs(sx),sy]);
 };
 for(const facing of [1,-1]){
  g.save();g.translate(m.x,m.y);g.scale(1.1,1.1);g.translate(-m.x,-m.y);
  a.slime(g,{...m,facing},0,0,1280);g.restore();
 }
 m.alive=false;w.mobs=[];a.burst(m,1,1.1);effects(1.01);
 assert.deepEqual(feet,Array(3).fill([725,574,1.1,1.1]));
 assert.equal(stack.length,0);assert.equal(a.bodyScale,2.32);
});
test('danger strip matches each attack and warnings stay on-screen at map edges',()=>{
 const {a,g,labels,rects}=scene(),anchors=[];
 g.translate=(...v)=>anchors.push(v);
 for(const [lo,hi,x] of [[0,150,112],[490,980,735],[1170,1440,1168]]){
  a.zone(g,{phase:'warn',lo,hi},{height:78},574,0,1280);
  assert(rects.some(r=>r.join() === [lo,564,hi-lo,13].join()));
  assert.deepEqual(anchors.at(-1),[x,488]);
 }
 assert.deepEqual(labels,[]);
});
test('all mossback poses, cues and impact regions follow the encounter without changing its clock',()=>{
 const {w,g,a,m,event,effects,tones,sound,calls}=scene(),frames=new Set();
 const [boss]=a.images(),strikes=new Set();
 w.document={createElement:()=>({getContext:()=>g})};
 for(let i=0;i<730;i++){
  if(i===480)m.hp=90;
  const t=i/60;event.tick(m,1/60);
  const snapshot=JSON.stringify(m);
  sound();sound();a.slime(g,m,t,0,1280);event.draw();
  assert.equal(snapshot,JSON.stringify(m));assert.equal(effects(t),false);
  for(const [image,x,y] of calls)if(image===boss)frames.add(y/320*3+x/320);
  const attack=m.crystal;
  if(attack.phase==='strike'){
   const height={slam:78,vine:164,burst:310}[attack.kind];
   const effect=calls.find(c=>c[0]!==boss);
   assert.deepEqual(effect.slice(-4),[attack.lo,574-height,attack.hi-attack.lo,height+16]);
   strikes.add(attack.kind);
  }
  calls.length=0;
 }
 assert.deepEqual([...strikes],['slam','vine','burst']);
 assert.deepEqual(tones,[62,55,48,69,76,81,45,49,52,57,61,64]);
 assert.deepEqual([...frames].sort(),[0,1,2,3,4,5]);
 m.alive=false;w.mobs=[];a.burst(m,13,1.1);
 for(const dt of [.01,.2,.45]){effects(13+dt);assert(calls.length);calls.length=0}
 effects(15.59);assert.equal(calls.length,0);
 a.burst(m,16,1.1);a.enter();effects(16.1);assert.equal(calls.length,0);
});
test('reduced motion preserves attack size and omits the particle trail',()=>{
 const {a,w,g,calls}=scene(true);
 w.document={createElement:()=>({getContext:()=>g})};
 const zone=phase=>a.zone(g,{phase,kind:'vine',lo:705,hi:855,left:.2},{height:164,active:.35,rest:.3},574,0,1280);
 zone('strike');zone('rest');assert.equal(calls.length,1);
 assert.deepEqual(calls[0].slice(-4),[705,410,150,180]);
});
test('the dev patch connects the cave before registration and carries complete image and audio streams',()=>{
 const rules=require('./rules.json');
 let page=read('../overlay/dist/index.html').toString();
 for(const [file,from,to] of rules)if(file==='index.html')page=page.replace(from,()=>to);
 const ref='maps/crystal-heart.js';
 assert.equal(page.split(ref).length,2);
 assert(page.indexOf('maps/wind-forest.js')<page.indexOf(ref)&&page.indexOf(ref)<page.indexOf('maps/highlands.js'));
 for(const [key,w,h] of [['mossback',960,640],['seal',1774,887],['boss',896,1792],['spells',576,432]]){
  const b=read('dist/assets/story/crystal-heart/'+key+'.webp'),v=b.readUInt32LE(21);
  assert.deepEqual(require('./field-fixtures.cjs').webp(b),[w,h,Number(key!=='seal')]);
 }
 for(const [key,d] of [['music/pulse-below',60],['story/crystal-heart/echoes',18]]){
  const b=read('dist/assets/'+key+'.ogg'),last=b.lastIndexOf('OggS');
  assert(b[last+5]&4);assert.equal(b.readBigUInt64LE(last+6),BigInt(32000*d));
 }
});
