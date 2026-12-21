'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const source=readFileSync(__dirname+'/dist/maps/windhaven-art.js','utf8');
const {LifeSpringArt,WindhavenField}=vm.runInNewContext(source+'\nWindhavenArt');
const point={id:'spring_test',x:530,y:574,baseY:552,art:'roots',soundRangeX:740};
const clips={activate:'activate',heal:'heal',return:'return',revive:'revive',near:'near',idle:'idle',dry:'dry'};
function fakeAudio(){
 const started=[],stopped=[];
 const ac={createBufferSource(){return {connect(){},disconnect(){},start(){started.push(this.buffer)},stop(){stopped.push(this.buffer)}}}};
 return {started,stopped,mixer:LifeSpringArt.sound(ac,{},clips)};
}
test('passing a wet or dry spring never starts a sound; explicit events once each',()=>{
 const {started,stopped,mixer}=fakeAudio();
 for(let n=0;n<100;n++)for(const s of ['idle','near','dry'])mixer.update(point,n,s,n);
 assert.deepEqual(started,[]);
 for(const [n,s] of ['activate','heal','return','revive'].entries()){
  for(let i=0;i<10;i++)mixer.update(point,0,s,n);
  mixer.update(point,0,'near',n);
  mixer.update(point,600,'idle',n);
  mixer.update(point,0,s,n);
 }
 assert.deepEqual(started,['activate','heal','return','revive']);
 mixer.dispose();mixer.update(point,0,'heal',5);
 assert.equal(stopped.length,4);
 assert.equal(started.length,4);
});
function canvas(){
 let depth=0,count=0;
 const c=new Proxy({},{
  get(obj,key){
   if(key==='depth')return depth;
   if(key==='count')return count;
   if(key==='save')return ()=>depth++;
   if(key==='restore')return ()=>{assert.ok(depth>0);depth--};
   if(key==='createRadialGradient'||key==='createLinearGradient')return (...args)=>{assert.ok(args.every(Number.isFinite));return {addColorStop(){}}};
   return (...args)=>{count++;for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),String(key))};
  },
  set(obj,key,val){if(typeof val==='number')assert.ok(Number.isFinite(val));if(key==='globalAlpha')assert.ok(val>=0&&val<=1);return true}
 });
 return c;
}
test('all registration frames draw safely for both spring styles; offscreen remains culled',()=>{
 for(const art of ['roots','sprout']){
  const p={...point,art},c=canvas();
  for(let i=0;i<=Math.ceil(LifeSpringArt.registrationSeconds*30);i++){
   assert.equal(LifeSpringArt.paint(c,p,'activate',i/30,i/30,{wet:{}}),true);
   assert.equal(c.depth,0);
  }
  assert.equal(LifeSpringArt.paint(c,p,'idle',3.13,0,{wet:{}}),true);
  const count=c.count;
  assert.equal(LifeSpringArt.paint(c,p,'activate',1,1,{wet:{}},2000),false);
  assert.equal(c.count,count);
 }
});
test('registration tail survives movement and ends without retriggering sound',()=>{
 let now=0,q={id:point.id,mapId:'a',state:'near'};
 const host={LeafSprings:{snapshot:()=>q},addEventListener(){},removeEventListener(){}};
 const {mixer,started}=fakeAudio();
 const f=WindhavenField.create({layout:{springs:{[point.id]:point}},art:{spring:{wet:{}}},host,audio:mixer,clock:()=>now});
 f.update(point.x);
 q={...q,state:'activate'};f.update(point.x);
 assert.equal(f.canPrompt(false),false);
 now=1.3;q={...q,state:'idle'};f.update(point.x+300);
 now=2.8;const c=canvas();f.spring(c,0);
 assert.equal(f.canPrompt(false),false);
 const tailCount=c.count;
 now=3.13;const idle=canvas();f.spring(idle,0);
 assert.equal(f.canPrompt(false),true);
 assert.ok(tailCount>idle.count);
 q={...q,state:'near'};f.update(point.x);
 assert.deepEqual(started,['activate']);
 f.dispose();
});
test('first use saves and heals per village; walking never registers, repeat heal is not registration',()=>{
 let now=0,saves=0,events=[];
 const p={map:0,x:0,y:574,hp:10,mp:2,story:{id:'gate',status:'active'}};
 const maps=['a','b'].map(id=>({storyId:id,spring:{...point,id:'spring_'+id,rangeX:100,rangeY:20}}));
 const ctx={p,MAPS:maps,window:{dispatchEvent:e=>events.push(e.detail.state)},CustomEvent:class{constructor(t,o){this.detail=o.detail}},performance:{now:()=>now},maxHP:()=>100,maxMP:()=>50,Story:{paused:false},menuOpen:false,save:()=>saves++,hud(){},msg(){}};
 vm.runInNewContext(readFileSync(__dirname+'/dist/events/springs.js','utf8'),ctx);
 const s=ctx.window.LeafSprings;s.arrive();
 for(let n=0;n<5;n++){p.x=530;s.tick();p.x=0;s.tick()}
 assert.equal(saves,0);
 p.x=530;s.tick();assert.equal(s.interact(),true);
 assert.equal(p.hp,100);assert.equal(p.mp,50);assert.equal(saves,1);
 assert.equal(s.snapshot().state,'activate');
 now=1201;s.tick();s.interact();assert.equal(saves,1);
 p.hp=25;s.interact();assert.equal(s.snapshot().state,'heal');assert.equal(saves,2);
 p.map=1;s.arrive();s.interact();assert.equal(s.snapshot().state,'activate');assert.equal(saves,3);
 assert.equal(p.story.springs.active.spring_a,true);assert.equal(p.story.springs.active.spring_b,true);
 assert.equal(events.filter(x=>x==='activate').length,2);
});

test('Sunleaf leaves open in both motion settings and finish after the controller returns to near',()=>{
 for(const still of [false,true]){
  let now=0,q={id:'spring_sunleaf',mapId:'village',state:'activate'};
  const host={LeafSprings:{snapshot:()=>q},addEventListener(){},removeEventListener(){}};
  const spring={...point,id:q.id,art:'sprout',baseY:538};
  const field=WindhavenField.create({layout:{springs:{[q.id]:spring}},art:{},host,clock:()=>now});
  const frame=t=>{
   now=t;if(now>=1.2)q.state='near';
   const sizes=[],c=new Proxy(canvas(),{get:(obj,k)=>k==='scale'?(w,h)=>sizes.push(w):obj[k]});
   assert(field.spring(c,0,1280,still));assert.equal(c.depth,0);
   return sizes.filter(x=>x>2).length;
  };
  assert.equal(frame(0),0);assert.equal(frame(.72),0);
  assert(frame(1.86)>0);assert(frame(2.61)>0);
  assert(!field.canPrompt(still));
  assert.equal(frame(3.14),0);assert(field.canPrompt(still));
  field.dispose();
 }
});
