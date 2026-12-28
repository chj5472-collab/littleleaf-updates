'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=id=>fs.readFileSync(__dirname+'/dist/events/'+id+'.js','utf8');
const {setup}=require('./harvest-maps.test.cjs');
function village(){
 const c=setup(),p=c.p;
 c.go('boriyeoul');p.x=2416;p.level=19;
 p.story.journal.harvest={i:10,accepted:false,paid:[],items:0,kills:0,sites:[]};
 vm.runInContext(read('feast'),c);
 return c
}
test('five acts run on the actual sequence clock with the existing step cap and dialogue lock',async()=>{
 const c=village(),noop=()=>{},node=()=>({querySelector:node,append:noop,classList:{add:noop,remove:noop},
  close:noop,focus:noop,setAttribute:noop,showModal:noop,style:{}});
 let now=0,frame,reply,count=0;
 Object.assign(c,{action:null,H:720,clearHeldInputs:noop,document:{body:node(),createElement:node,getElementById:node,addEventListener:noop},
  performance:{now:()=>now},requestAnimationFrame(fn){frame=fn;return 1},cancelAnimationFrame:noop,addEventListener:noop});
 c.Story.here=()=>true;c.p.vy=0;
 c.StoryDialogue.scene=(lines,next)=>{
  reply=next;
  for(const line of lines){
   assert(line.speaker&&line.line&&line.npcId);
   assert(['neutral','happy','angry','serious'].includes(line.expression));
   count++
  }
  return true
 };
 c.StoryEvents=vm.runInContext(read('sequence')+';StoryEvents',c);
 const seen=new Set(),captions=[];
 const steps=c.LeafFeast.steps({frame(id,t,sub){seen.add(id);if(t===1&&sub)captions.push(sub)}});
 const done=c.StoryEvents.play(steps);
 for(let i=0;i<4000&&c.StoryEvents.active();i++){
  if(reply){let fn=reply;reply=null;fn(true)}
  else frame(now+=70)
 }
 assert(!c.StoryEvents.active());assert.equal(await done,'complete');
 assert(count>=120);assert.equal(seen.size,c.LeafFeast.cuts.length);
 assert.equal(captions.at(-1),'아주 오랜만에, 내일이 기다려졌다.');
 assert(!JSON.stringify(steps).includes('검은 잎'));assert(!c.Story.paused)
});
for(const mode of ['complete','skip','cancel','slot','map'])test('feast settlement / '+mode,async()=>{
 const c=village(),j=c.p.story.journal,s=j.harvest,h=c.LeafHarvest,paid=[];
 let closed=0;
 c.gainXP=x=>paid.push(x);c.xpToNextLevel=()=>1730;
 c.LeafFeastStage={open:()=>({frame(){},close(){closed++}})};
 c.StoryEvents.play=steps=>{
  assert(steps.length>70);if(mode==='slot')c.activeCharacterSlot++;
  if(mode==='map')c.p.map=0;
  return mode==='cancel'||mode==='skip'?mode:'complete'
 };
 assert(h.talk());assert(!h.talk());await Promise.resolve();
 assert.equal(closed,1);
 if(mode==='complete'||mode==='skip'){
  assert.equal(s.i,11);assert.deepEqual(paid,[346]);assert.equal(s.paid[10],346);
  j.harvest=JSON.parse(JSON.stringify(s));
  assert.equal(h.log().find(i=>i.id==='harvest:11').reward.items[0],'보리 기사단의 훈장');
  assert.match(h.instruction(),/20레벨/);
  c.p.level=20;assert.doesNotMatch(h.instruction(),/20레벨/);
  j.harvest.i=10;assert(h.talk());await Promise.resolve();assert.deepEqual(paid,[346])
 }else{assert.equal(s.i,10);assert.equal(paid.length,0);assert.equal(s.paid[10],undefined)}
});
