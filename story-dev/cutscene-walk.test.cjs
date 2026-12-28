'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const noop=()=>{},node=()=>({querySelector:node,append:noop,classList:{add:noop,remove:noop},
  close:noop,focus:noop,setAttribute:noop,showModal:noop,style:{}});
 let now=0,frame;
 const p={map:0,x:962,y:574,vx:0,vy:0,dir:1};
 const record={clips:{},controller:new AbortController()};
 const c={p,started:true,time:5,action:null,menuOpen:null,cam:0,W:1280,H:720,WORLD:10800,GROUND:574,
  playerWalkSpeed:200,clearHeldInputs:noop,cameraForPlayer:()=>0,Story:{here:()=>true,paused:false},
  document:{body:node(),createElement:node,getElementById:node,addEventListener:noop},
  LeafFieldPreview:{sync(actual){assert.equal(actual,true);return record}},
  performance:{now:()=>now},requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame:noop,addEventListener:noop};
 c.window=c;
 const events=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/sequence.js','utf8')+';StoryEvents',c);
 return {p,record,c,events,tick:()=>frame(now+=40)};
}
test('equipped story walks use distance while field time is frozen, in both directions',async()=>{
 for(const [from,x,ms] of [[962,240,3280],[10520,10214,2650],[10214,10034,1660],[240,962,3280]]){
  const {p,record,c,events,tick}=setup();
  p.x=from;
  const done=events.play([{type:'walk',x,ms},{type:'wait',ms:750}]);
  tick();assert.equal(p.x,from);
  record.clips.walk=Array(6).fill({});
  const frames=new Set(),rest=new Set();
  for(let i=0;i<115&&events.active();i++){
   tick();const pose=events.heroMotion();if(!pose)break;
   if(pose.state==='walk'){
    frames.add(pose.index);assert.equal(p.dir,Math.sign(x-from));
    assert.equal(pose.index,Math.floor(Math.abs(p.x-from)/16)%6);
   }else{assert.equal(p.vx,0);rest.add(pose.index)}
   assert.equal(c.time,5);
  }
  assert.equal(frames.size,6);assert(rest.size>=2);assert.equal(p.x,x);
  assert.equal(await done,'complete');assert.equal(events.heroMotion(),null);
  assert.equal(events.walkClock(),60);
 }
});
test('cancel while the outfit is loading restores the original pose',async()=>{
 const {p,events,tick}=setup(),before={...p};
 const done=events.play([{type:'walk',x:240,ms:3280}]);
 tick();events.cancel();assert.equal(await done,'cancel');
 assert.deepEqual(p,before);assert.equal(events.heroMotion(),null);
});
test('separate canvases follow the same six poses and alternating foot contacts',()=>{
 const {events}=setup();
 for(const sign of [-1,1])for(let frame=0;frame<42;frame++){
  const pose=events.travelPose(sign*frame*16,true,0);
  assert.equal(pose.state,'walk');assert.equal(pose.index,frame%6);
  assert.equal(pose.foot,Math.floor(frame/3));
 }
 assert.equal(events.travelPose(900,false,500).foot,-1);
});
test('consecutive walk waypoints do not restart the lead foot',async()=>{
 const {events,record,tick}=setup();record.clips.walk=Array(6).fill({});
 const done=events.play([{type:'walk',x:914,ms:80},{type:'walk',x:866,ms:80}]);
 tick();tick();assert.equal(events.heroMotion().index,3);
 tick();tick();assert.equal(await done,'complete');
});
test('story decisions wait for input and cannot be confirmed twice or by the dialogue key release',async()=>{
 const {events,c,tick}=setup();c.bindings={talk:'Space'};
 const buttons=[];let removed=0,picked=[];
 c.document.createElement=tag=>{
  const n={setAttribute(){},append(){},focus(){n.onfocus?.()},remove(){removed++}};
  if(tag==='button')buttons.push(n);return n;
 };
 const choice={type:'choice',title:'기록',prompt:'두 길',image:'x',options:['첫째','둘째'],select:i=>picked.push(i)};
 const end=events.play([choice]);buttons[0].onclick();assert.deepEqual(picked,[]);
 for(let i=0;i<25;i++)tick();
 assert(events.active());buttons[1].onclick();buttons[0].onclick();assert.equal(await end,'complete');
 assert.deepEqual(picked,[1]);assert.equal(removed,1);
 const replay=events.play([choice]);events.cancel();assert.equal(await replay,'cancel');
 assert.deepEqual(picked,[1]);assert.equal(removed,2);assert(!c.Story.paused);
});
