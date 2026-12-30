'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {world,flush,nativeXP}=require('./second-sim.cjs');
const copy=data=>JSON.parse(JSON.stringify(data)),read=file=>fs.readFileSync(__dirname+'/'+file+'.js','utf8');
const lab=read('lab').split('window.LeafFirstLab=')[1].split('window.LeafLateLab=')[0];
function begin(job,part,level){
 const c=world(job);nativeXP(c);
 const {p,LeafJobChapters:chap,Story}=c,keys=chap.paths[job],key=keys[part],j=p.story.journal;
 Object.assign(p,{level:level||14+5*part,job,hp:54,mp:12});
 Object.assign(j,{entries:{},pins:[],muted:[],pilgrimage:Object.fromEntries(keys.slice(0,part+1).map(k=>[k,{step:k===key?12:13,count:0,seen:[]}]))});
 Object.assign(Story,{current:()=>null,stages:[]});
 c.LeafChapter={log:()=>[],on:()=>false,total:24};
 vm.runInContext(read('dist/events/quest-log'),c);
 vm.runInContext('window.LeafFirstLab='+lab,c);
 const io={writes:0};c.msg=text=>io.text=text;
 c.save=()=>{io.writes++;if(io.fail==='throw')throw Error('quota');if(io.fail)return false;io.slot=copy(c.p);return true};
 c.loadMap(Story.ids[key]);c.p.x=c.MAPS[p.map].width/2;
 const row=()=>c.LeafQuestLog.snapshot().quests.find(q=>q.type==='main'&&!q.claimed);
 const talk=async()=>{io.writes=0;io.text='';assert(c.LeafRoads.talk());await flush()};
 return {c,io,key,keys,row,talk};
}
for(const [job,name] of Object.entries({mage:'교관 세라',archer:'교관 리안',fighter:'사범 단',warrior:'교관 브란'})){
 test(job+' · 보고 후 다음 거점과 NPC를 알리고 마지막 거점에서 전직 담당자를 안내한다',async()=>{
  for(let i=0;i<(job==='warrior'?1:4);i++){
   const {c,io,row,talk,key,keys}=begin(job,i,job==='warrior'?29:14+5*i);
   const {p,LeafRoads:roads}=c;
   p.xp=c.xpToNextLevel(p.level)-1;
   const amount=row().reward.xp;
   await talk();
   assert.equal(p.xp,amount-1);assert.equal(io.writes,1);assert.equal(p.story.journal.pilgrimage[key].step,13);
   assert.equal(io.slot.level,p.level);
   c.p=copy(io.slot);c.loadMap(c.p.map);
   if(keys[i+1]){
    const next=keys[i+1],region=c.MAPS[c.Story.ids[next]].name;
    assert.equal(row().id,'vow:'+next+':0');assert(io.text.includes(region)&&io.text.includes(row().npc),io.text);
    const d=roads.gates().at(-1);assert.equal(c.MAPS[d.to].storyId,next);
    assert.equal(roads.guidance()[2],d.x);c.p.x=d.x;assert(roads.portal());
    c.p.x=c.MAPS[c.p.map].width/2;await talk();const q=row();
    assert.equal(q.id,'vow:'+next+':1');assert.equal(q.requestRegionId,next);assert.notEqual(q.targetRegionId,next);
   }else{
    c.p.x=c.MAPS[c.p.map].width/2;
    assert.equal(c.p.level,30);assert(c.LeafJobChapters.promotionReady());assert(io.text.includes(name),io.text);
    assert(row().objectives[0].label.includes(name));assert(roads.guidance()[1].includes(name));
   }
  }
 });
 test(job+' · 보고 저장 실패 시 단계를 열거나 레벨을 올리지 않고 재시도 한 번만 지급한다',async()=>{
  const {c,io,row,talk,key}=begin(job,0,job==='warrior'?29:14);
  c.p.xp=c.xpToNextLevel(c.p.level)-1;
  const prior=copy(c.p),xp=row().reward.xp;
  for(const fail of ['full','throw']){
   io.fail=fail;await talk();
   assert.equal(io.writes,1);assert.match(io.text,/저장/);
   assert.deepEqual(copy(c.p),prior);assert(!c.levelUpPending);assert.equal(row().id,'vow:'+key+':12');
  }
  io.fail=false;await talk();assert.equal(io.writes,1);
  assert.equal(c.p.xp,xp-1);assert.equal(c.p.level,prior.level+1);
  assert.deepEqual(io.slot,copy(c.p));
 });
 test(job+' · F8 재연 단계는 보상 미표시, 미보고 단계는 정상 지급',async()=>{
  const {c,io,row,talk,key}=begin(job,0,job==='warrior'?29:14);
  const lab=c.LeafFirstLab,find=n=>lab.rows().find(q=>q.id==='vow:'+key+':'+n);
  assert(lab.start(find(0)));
  c.p=copy(c.p);c.loadMap(c.p.map);
  assert.equal(row().reward,null);assert.match(row().description,/다시 보기/);
  await talk();assert.equal(c.p.xp,0);assert(!io.text.includes(' EXP'));assert.equal(row().reward,null);
  assert.equal(row().requestRegionId,key);assert.notEqual(row().targetRegionId,key);
  assert(lab.start(find(12)));const xp=row().reward.xp;assert(xp>0);
  await talk();assert.equal(c.p.xp,xp);
  assert(lab.start(find(12)));assert.equal(row().reward,null);
  await talk();assert.equal(c.p.xp,xp);
 });
}

for(const job of ['mage','archer','fighter']){
 test(job+' · 가까운 다음 마을 문과 재도전 문의 경계에서 이동키 안내와 목적지가 일치한다',async()=>{
  const {c,talk,key,keys}=begin(job,0,15);await talk();
  const {p,MAPS,Story,LeafRoads:roads}=c;
  const dest=Story.ids[keys[1]],current=Story.ids[key];
  const next=roads.routeGate(MAPS[dest]),retry=roads.gates().find(d=>MAPS[d.to].journey?.i===6);
  assert(next&&retry);assert(retry.x-next.x<206);
  assert.equal(roads.gateCue(next),'right');
  const mid=(next.x+retry.x)/2;
  p.x=mid+1;
  assert.equal(roads.gateCue(next),'left');
  assert.equal(roads.guidance()[0],'left');
  assert(roads.portal());assert.equal(p.map,retry.to);
  c.loadMap(current);p.x=mid-1;p.y=574;
  assert.equal(roads.gateCue(next),'dropThrough');
  assert.equal(roads.guidance()[0],'dropThrough');
  p.y=504;assert.notEqual(roads.gateCue(next),'dropThrough');
  assert(!roads.portal());p.y=574;
  assert(roads.portal());assert.equal(p.map,dest);
 });
}
