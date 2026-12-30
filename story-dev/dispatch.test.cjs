'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs');
const {world,flush}=require('./second-sim.cjs');
const roles=['mage','archer','fighter'];
function setup(job){
 const c=world(job),j=c.p.story.journal,route=c.LeafJobChapters.paths[job],key=route.at(-1);
 Object.assign(c.p,{job,x:1830,y:574,level:25,hp:150});
 j.pilgrimage=Object.fromEntries(route.slice(0,3).map(k=>[k,{step:13,count:0,seen:[]}]));
 c.save=()=>true;c.immune=0;
 for(const id of ['dispatch',...roles.map(r=>'dispatch-'+r)]){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+id+'.js','utf8'),c,{filename:id});
 }
 c.StoryEvents.play=async steps=>{
  steps.filter(s=>s.type==='choice').forEach(s=>s.select(c.option??0));
  return c.outcome||'complete';
 };
 c.LeafRoads={...c.LeafRoads,caseArt:()=>({})};
 c.LeafEpisodes={open:async(id,a,valid,_,f)=>{
  assert(valid());assert.equal(f.scene.goals.length,3);assert.equal(id,'dispatch:'+key+':'+c.MAPS[c.p.map].journey.i);
  if(c.partial)a.episode.state={step:1};else a.episode.won=true;
  return !c.partial;
 }};
 const enter=(i=0)=>{
  c.loadMap(c.Story.ids[key+(i?'_'+i:'')]);
  c.p.y=574;c.p.x=c.LeafDispatch.spot()?.x??1830;
 };
 enter();
 const say=async()=>{assert.equal(c.LeafRoads.talk(),true);await flush()};
 return {c,key,enter,say,rows:()=>c.LeafJobChapters.log().filter(q=>q.id.startsWith('dispatch:')),book:()=>c.p.story.journal.dispatch?.[key]};
}
for(const job of roles){
 test(job+' dispatch · an invitation on the first town visit, an offer only in this region until accepted',async()=>{
  const {c,key,enter,say,rows,book}=setup(job),d=c.LeafDispatch;
  const npc=d.client(key).name,town=c.p.map,priorKey=c.LeafJobChapters.paths[job][2];
  const chapters=c.p.story.journal.pilgrimage,invite=()=>d.invitation(key);
  c.p.level=23;
  const line=invite();
  assert(line.includes(npc)&&line.includes('오른쪽')&&line.length<=65);
  assert.equal(d.invitation(priorKey),'');
  chapters[priorKey].step=12;assert.equal(invite(),'');chapters[priorKey].step=13;
  c.option=1;await say();assert.equal(invite(),line);
  chapters[key]={step:1,count:0,seen:[]};assert.equal(invite(),'');
  const before=JSON.stringify(c.p.story.journal);
  for(let i=1;i<=5;i++){
   enter(i);
   const field=c.MAPS[c.p.map],offers=rows();
   assert.equal(offers.length,4);
   for(const q of offers){
    assert.equal(q.status,'available');assert(!q.claimed);
    assert.equal(q.map,town);assert.equal(q.requestMap,town);
    assert(q.description.includes('마을 중앙 오른쪽의 '+npc));
    assert(!q.description.includes('교관 오른쪽'));
    assert(q.description.includes(c.MAPS[c.Story.ids[key+'_'+(q.level-24)]].name));
    assert(q.objectives[0].label.startsWith('수락 후 '));
    assert.equal(q.objectives[0].count,0);
   }
   const nearby=offers.filter(q=>q.siteHint);
   assert.equal(nearby.length,field.journey.hunt?1:0);
   if(field.journey.hunt){
    const [r]=nearby;
    assert.equal(r.level,24+i);assert(r.description.includes(field.name));
    assert.equal(r.siteHint.town,c.MAPS[town].name);assert.equal(r.siteHint.started,false);
    assert(r.objectives[0].label.includes(r.siteHint.object));
   }
   assert(!d.spot());assert.equal(d.talk(),false);assert(!book());
  }
  assert.equal(c.xp,0);assert.equal(JSON.stringify(c.p.story.journal),before);
  c.loadMap(c.Story.ids[priorKey+'_1']);assert.equal(rows().length,0);
  delete chapters[key];enter();c.option=0;await say();assert(book());
  assert.equal(invite(),'');
  enter(1);assert.equal(d.spot().field.i,1);
  assert(rows().every(q=>q.status==='active'&&!q.objectives[0].label.startsWith('수락 후 ')));
  await say();c.p.level=25;enter();
  const ready=rows().find(q=>q.status==='ready');
  assert(ready.description.includes('마을 중앙 오른쪽의 '+npc+'에게 보고'));
  assert.equal(c.xp,0);await say();assert.equal(c.xp,500);
 });
 test(job+' dispatch · prior saves, unlock and optional acceptance',async()=>{
  const {c,key,rows,book,say,enter}=setup(job);
  assert.equal(c.LeafDispatch.spot().mark,'sideOffer');
  assert.equal(rows().length,4);assert(rows().every(q=>q.status==='available'&&q.id.includes(key)));
  assert(c.LeafRoads.dialogueFace(c.LeafDispatch.spot().name));
  c.p.level=24;assert.equal(rows().length,4);assert.equal(c.LeafDispatch.spot().mark,'sideOffer');c.p.level=25;
  const prior=c.p.story.journal.pilgrimage[c.LeafJobChapters.paths[job][2]];
  prior.step=12;assert(!rows().length&&!c.LeafDispatch.spot());prior.step=13;
  enter(1);assert(!c.LeafDispatch.spot());enter();
  c.option=1;await say();assert(!book());c.option=0;
  c.outcome='skip';await say();assert(!book());c.outcome='complete';
  c.save=()=>false;await say();assert(!book());c.save=()=>true;
  await say();assert(rows().every(q=>q.status==='active'));
  const start=JSON.stringify(book());await say();assert.equal(JSON.stringify(book()),start);
  assert.equal(c.xp,0);
 });
 test(job+' dispatch · 4 sites out of order, resume, partial and combined reports, return after promotion',async()=>{
  const {c,key,enter,say,rows,book}=setup(job);
  const chapter=JSON.stringify(c.p.story.journal.pilgrimage);
  await say();
  const sites=rows().map(q=>c.MAPS[q.map].journey.i).reverse();
  assert.equal(new Set(sites).size,4);
  for(const i of [0,1,2,3,4,5,6]){
   enter(i);const site=c.LeafDispatch.spot(),map=c.MAPS[c.p.map];
   if(!i)continue;
   if(!map.journey.hunt){assert(!site);continue}
   assert.equal(site.field.i,i);assert.equal(site.key,key);
   assert(c.LeafRoads.miniMarkers().some(m=>m.x===site.x&&m.name===site.name));
   assert(c.LeafRoads.gatherNodes(map).every(n=>Math.abs(n.x-site.x)>155));
   assert((map.traversal?.climbs||[]).every(n=>Math.abs(n.x-site.x)>110));
  }
  enter(5);c.partial=true;await say();assert.equal(c.immune,1.8);
  assert.equal(rows().at(-1).objectives[0].count,1);
  assert(!book().marks[5].won);c.partial=false;c.p.story=JSON.parse(JSON.stringify(c.p.story));
  for(const [n,i] of sites.entries()){
   enter(i);const site=c.LeafDispatch.spot();
   c.p.x=site.x+130;assert.equal(c.LeafDispatch.talk(),false);c.p.x=site.x;
   await say();assert(!c.LeafDispatch.spot());assert(book().marks[i].won);assert(!book().paid[i]);
   assert.equal(rows().find(q=>q.level===24+i).status,'ready');
   if(!n){
    assert.equal(c.xp,0);enter();assert.equal(c.LeafDispatch.spot().mark,'report');
    c.p.level=29;
    c.outcome='skip';await say();assert.equal(c.xp,580);
    await say();assert.equal(c.xp,580);assert.equal(rows().at(-1).status,'completed');
    c.outcome='complete';
   }
  }
  enter();c.p.level=30;c.p.secondJob='advanced';
  assert.equal(rows().filter(q=>q.status==='ready').length,3);
  const reward=rows().reduce((sum,q)=>sum+q.reward.xp,0);
  await say();assert.equal(c.xp,reward);assert(rows().every(q=>q.claimed));
  assert.equal(c.LeafDispatch.spot().mark,null);await say();assert.equal(c.xp,reward);
  assert.equal(JSON.stringify(c.p.story.journal.pilgrimage),chapter);
  assert.equal(Object.keys(book().paid).length,4);
 });
 test(job+' dispatch · no report on death, cancel, slot change, interrupted dialogue or duplicate input',async()=>{
  const {c,book,say,enter}=setup(job);await say();enter(1);await say();enter();
  c.outcome='cancel';await say();assert.equal(c.xp,0);c.outcome='complete';
  for(const prop of ['activeCharacterSlot','hp','map','story']){
   const target=prop==='activeCharacterSlot'?c:c.p,old=target[prop];
   assert(c.LeafDispatch.talk());assert.equal(c.LeafDispatch.talk(),false);
   target[prop]=prop==='story'?structuredClone(old):prop==='hp'?0:old+1;
   await flush();target[prop]=old;
   assert.equal(c.xp,0);assert(!book().paid[1]);
  }
  await say();assert.equal(c.xp,500);
 });
}

test('warrior has no fourth-town dispatch invitation or cross-job offers',()=>{
 const {c,key,rows}=setup('warrior');
 for(const k of [key,'vowelspring','nightpine','openhand','unknown'])assert.equal(c.LeafDispatch.invitation(k),'');
 assert.equal(rows().length,0);
});

for(const role of roles)test(role+' may help on arrival and report only from level 25',async()=>{
 const {c,enter,book,rows,say}=setup(role);c.p.level=23;
 await say();assert(book());
 enter(1);await say();assert(book().marks[1].won);
 enter();await say();assert.equal(c.xp,0);assert(!book().paid[1]);
 assert.equal(rows().find(q=>q.level===25).objectives[0].kind,'level');
 c.p.level=25;assert.equal(c.LeafDispatch.spot().mark,'report');
 await say();assert.equal(c.xp,500);await say();assert.equal(c.xp,500);
});
test('dispatch receipts at the cap survive a reload without promising or paying experience',async()=>{
 const {c,enter,say,book,rows}=setup('archer'),notes=[];
 c.msg=t=>notes.push(t);c.p.level=60;await say();
 for(const q of rows()){enter(c.MAPS[q.map].journey.i);await say()}
 enter();assert(rows().every(q=>q.status==='ready'&&q.reward.xp===0));
 await say();assert.equal(c.xp,0);assert(!notes.at(-1).includes('EXP'));
 for(const i of Object.keys(book().paid)){assert(book().paid[i]>0);assert.equal(book().atCap[i],true)}
 c.p.story=JSON.parse(JSON.stringify(c.p.story));await say();assert.equal(c.xp,0);
 assert(rows().every(q=>q.status==='completed'&&q.reward.xp===0));
});
