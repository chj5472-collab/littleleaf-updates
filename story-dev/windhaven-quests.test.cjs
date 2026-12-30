const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function game(){
 const c={mobs:[],GROUND:574,LeafChapter:{marker:()=>480,changed(){}},LeafConsumables:{giveWindhavenScroll:()=>true},LeafOptions:{describe:()=>({text:"after"})},started:true,activeCharacterSlot:0,MAPS:[{}],Story:{shopAt:()=>({target:c.MAPS[0]?.storyId==="camp"?"camp":"windhaven_smith"}),ids:{ridge:0}},save(){},hud(){},
  p:{x:480,y:574,hp:10,level:5,map:0,story:{id:'rage',count:7,items:['검은 잎'],history:{ash:{coins:12}}}}};
 c.window=c;
 c.StoryLedger={grantLeonBlade(p){return p.gear={inventory:[{itemId:'steel_hunting_knife',uid:p.story.forgeBladeUid=12,enhance:0}]}},lessonBlade:p=>p.gear.inventory[0]};
 vm.runInNewContext(read('dist/events/windhaven-quests.js'),c);
 c.go=storyId=>c.MAPS[0]={storyId,pathHall:storyId==='hall',leonX:storyId==='ridge'?350:0,room:storyId==='mentor',job:storyId==='mentor'?'knight':null};
 return Object.assign(c,{api:c.LeafWindhaven});
}
test('load rule installs once, legacy save remains unchanged until acceptance',()=>{
 const rules=JSON.parse(read('rules.json'));
 assert.equal(rules.filter(r=>r[2].includes('events/windhaven-quests.js')).length,1);
 const c=game(),a=c.api,before=JSON.stringify(c.p);
 const list=a.list();assert.equal(new Set(list.map(x=>x.id)).size,18);
 list[0].objectives[0].total=99;
 assert.equal(a.snapshot().current.objectives[0].total,1);
 assert.equal(a.snapshot().current.objectives[0].kind,'scene');
 assert.equal(c.LeafQuestItems.snapshot().length,9);
 assert.equal(JSON.stringify(c.p),before);
 c.go('wind');assert(!a.accept(1,list[0].id,'player'));
 c.leafLoading=true;assert(!a.accept(0,list[0].id,'player'));
 c.leafLoading=false;c.p.story={id:'dream'};assert.equal(a.snapshot(),null);
 c.p.story.journal={windhaven:{version:2}};assert.equal(a.snapshot(),null);
});
test('chapter through job and ridge, reverse parallel order, distinct objects, saved item handoffs',()=>{
 const c=game(),a=c.api;
 const count=id=>c.LeafQuestItems.snapshot().find(x=>x.id===id).count;
 for(const q of a.list()){
  const {id}=q;
  c.go('wrong');assert(!a.accept(0,id,q.npcId));
  c.go(q.giverMapId);
  if(id==='windhaven:training-04')c.p.story.journal.windhaven.route=true;
  assert(a.accept(0,id,q.npcId));
  assert(!a.accept(0,id,q.npcId));
  assert(!a.report(0,id,q.reportNpcId));
  if(id==='windhaven:03'){c.go('windhaven');assert(!a.record(0,id,{kind:'enter',key:'windhaven'}))}
  for(const o of [...q.objectives].sort((x,y)=>x.phase-y.phase||q.objectives.indexOf(y)-q.objectives.indexOf(x))){
   c.go(o.mapId||'camp');
   const e={kind:o.kind,key:o.key,npcId:q.reportNpcId};
   if(o.kind==='spring'){assert(!a.record(0,id,e));c.p.story.springs={active:{spring_windhaven:true}}}
   if(o.kind==='level'){assert(!a.record(0,id,e));c.p.level=10}
   if(o.kind==='enhance'||o.kind==='option'){
    assert(!a.record(0,id,e));c.p.gear.inventory[0].enhance=1;
    Object.assign(e,{uid:12,phase:'replace',before:'before',after:'after'});
    const write=c.save,before=JSON.stringify(c.p.story);
    for(const broken of [()=>false,()=>{throw Error('no storage')}]){
     c.save=broken;assert(!a.record(0,id,e));assert.equal(JSON.stringify(c.p.story),before);
    }
    c.save=write;
   }
   for(let n=0;n<o.total;n++){
    e.objectId='node'+n;
    if(o.kind==='kill'){
     c.mobs=[];assert(!a.record(0,id,e));
     e.mob={storyMob:true,source:'story',alive:false,monsterId:o.key};
     if(id===a.bossId)Object.assign(e.mob,{storyBoss:true,mossback:true,paid:true});
     c.mobs=[e.mob];
    }
    assert(!a.record(1,id,e));assert(a.record(0,id,e),id+' '+o.key);
    c.p=JSON.parse(JSON.stringify(c.p));
    if(o.kind==='inspect')assert(!a.record(0,id,e));
    if(o.kind==='collect')assert.equal(count(o.key),n+1);
   }
   assert(!a.record(0,id,e));
  }
  assert.equal(a.snapshot().current.status,'ready');
  c.go('wrong');assert(!a.report(0,id,q.reportNpcId));
  c.go(q.reportMapId);assert(!a.report(0,id,'wrong'));
  assert(a.report(0,id,q.reportNpcId,'warrior'));assert(!a.report(0,id,q.reportNpcId));
 }
 assert.equal(a.snapshot().current,null);assert.equal(a.snapshot().history.length,18);
 assert.equal(count(a.paths.warrior.ticket),1);
 for(const path of ['mage','archer','fighter'])assert.equal(count(a.paths[path].ticket),0);
 assert.equal(c.p.story.count,7);assert.equal(c.p.story.history.ash.coins,12);
});
