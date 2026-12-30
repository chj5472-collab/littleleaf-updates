'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {world,flush}=require('./second-sim.cjs');
function setup(job,prior){
 const c=world(job),{p,LeafJobChapters:j}=c;
 const journal=p.story.journal,keys=j.paths[job],key=keys.at(-1);
 journal.pilgrimage=Object.fromEntries(keys.map(k=>[k,{step:13,count:0,seen:[]}]));
 if(prior!=null){
  if(job==='warrior')journal.ashgateSignals={[prior?'ag_wall':'ag_lock']:{paid:1}};
  else journal.firstTrails={[key]:{pick:prior}};
 }
 p.job=job;p.level=30;p.map=c.Story.ids[key];p.x=c.MAPS[p.map].width/2;p.story.place=key;
 assert(j.promotionReady());
 return {c,j,journal};
}
for(const job of ['warrior','mage','archer','fighter'])test(job+' · both replies, both histories and an old slot without a decision',async()=>{
 const questions=new Set(),replies=new Set(),arrival=new Set(),home=new Set();
 for(const n of [0,1,null]){
  const {c,j,journal}=setup(job,n);
  let panel;
  c.StoryEvents.play=async steps=>{
   panel=steps.find(s=>s.type==='choice');
   questions.add(steps.find(s=>s.type==='dialogue').lines.at(-1).line);
   if(n===null)return 'skip';
   panel.select(n);
   replies.add(steps.filter(s=>s.type==='dialogue').at(-1).lines[0].line);
   return 'complete';
  };
  assert(j.conclude());await flush();
  assert.equal(panel.options.length,2);assert.equal(c.menuOpen,'secondJob');
  assert.equal(c.xp,0);
  assert.equal(journal.secondOath?.[job],n??undefined);
  c.p.story=JSON.parse(JSON.stringify(c.p.story));c.p.secondJob='chosen';
  if(n===null){
   assert.equal(j.pledgeEcho('arrival'),undefined);assert.equal(j.pledgeEcho('home'),undefined);
  }else{
   arrival.add(j.pledgeEcho('arrival'));home.add(j.pledgeEcho('home'));
   assert(j.pledgeEcho('arrival')&&j.pledgeEcho('home'));
  }
 }
 assert.deepEqual([questions.size,replies.size,arrival.size,home.size],[3,2,2,2]);
});
for(const change of ['slot','journal','cancel','hp','room','failed-save'])test('second oath · no stale reply on '+change,async()=>{
 const {c,j,journal}=setup('fighter');
 c.StoryEvents.play=async steps=>{
  steps.find(s=>s.type==='choice').select(1);
  if(change==='slot')c.activeCharacterSlot++;
  if(change==='journal')c.p.story.journal=structuredClone(journal);
  if(change==='room')c.p.map=0;
  if(change==='hp')c.p.hp=0;
  return change==='cancel'?'cancel':'complete';
 };
 c.save=()=>false;
 assert(j.conclude());await flush();
 assert.equal(journal.secondOath,undefined);
 assert.equal(c.menuOpen,change==='failed-save'?'secondJob':null);
});
