'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {world,journey,nativeXP}=require('./second-sim.cjs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const routeJobs=['warrior','mage','archer','fighter'];
// Current choices are timing, clue order and lane order. The warrior's first
// three volumes run in chapter + warrior-harvest, not the retired mine story.
for(const job of routeJobs)for(let branch=0;branch<8;branch++){
 test(job+' · '+(job==='warrior'?25:10)+' → 30 · '+branch,{skip:!fs.existsSync(root+'/game.js')},async()=>{
  const c=world(job),p=c.p,j=c.LeafJobChapters;
  nativeXP(c);let scenes=0;
  c.StoryEvents.play=async steps=>{
   assert.equal(steps.at(-1).type,'dialogue');
   for(const step of steps.slice(0,-1)){
    if(step.type==='walk'){
     assert(step.ms>0&&step.x>0&&step.x<c.MAPS[p.map].width);p.x=step.x;
    }else{
     assert.equal(step.type,'face');assert.equal(Math.abs(step.dir),1);p.dir=step.dir;
    }
   }
   for(const line of steps.at(-1).lines){
    assert(line.speaker&&line.line);assert(!/undefined|null/.test(line.line));
   }
   scenes++;return branch&4?'skip':'complete';
  };
  const {levels,kills,extra}=await journey(c,branch,{train:true,survey:!!(branch&2),reload(q){
   const prev=p.map,history=j.log().map(q=>q.id+' '+q.status).join();
   p.story.place=q.map;p.story=JSON.parse(JSON.stringify(p.story));p.map=0;
   c.LeafRoads.restore();assert.equal(p.map,prev);
   assert.equal(j.log().map(q=>q.id+' '+q.status).join(),history);
  }});
  const warrior=job==='warrior';
  assert.deepEqual(levels.map(row=>row[0]),warrior?[30]:[15,20,25,30]);
  assert.equal(kills-extra.reduce((a,b)=>a+b,0),warrior?361:1204);
  assert(extra.every(n=>n>=0&&n<(branch&2?260:550)));
  assert.equal(scenes,(warrior?13:53)+(branch&2?(warrior?2:8):0));assert.equal(p.coins||0,0);
  assert.deepEqual(Object.keys(p.story.journal.pilgrimage),Array.from(j.paths[job]));
  p.x=c.MAPS[p.map].width/2;assert(j.promotionReady());assert.equal(p.level,30);
  assert.equal(j.log().filter(q=>q.claimed&&q.type==="main").length,warrior?13:52);
  assert(p.xp>=0&&p.xp<c.xpToNextLevel(30)*.2);
 });
}
test('F8 route list uses four working departures and does not change the current slot',()=>{
 const c=world('mage'),before=JSON.stringify(c.p);
 for(const key of ['leafHarbor',...routeJobs.map(job=>'landing_'+job)])c.Story.ids[key]=c.MAPS.push({storyId:key})-1;
 for(const file of ['windhaven-quests','chapter'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c);
 c.save=()=>assert.fail('route list wrote to save');
 const list=c.LeafChapter.debugRoutes();
 for(const job of routeJobs){
  const q=list.find(q=>q.id==='departure:'+job);
  assert(q&&q.scene&&q.npcId==='leon'&&q.map===c.Story.ids.leafHarbor);
  assert(!q.title.includes('undefined'));
 }
 assert.equal(JSON.stringify(c.p),before);
});
