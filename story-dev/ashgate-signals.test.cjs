'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const {setup}=require('./harvest-maps.test.cjs');
const {nativeXP,flush}=require('./second-sim.cjs');
const routes=[
 ['ag_span',18,24,482],['ag_lock',15,22,426],['ag_road',24,20,370],
 ['ag_roost',25,21,398],['ag_wall',26,22,426],['ag_kennel',27,23,454]
];
const copy=value=>JSON.parse(JSON.stringify(value));
const mission=i=>({i,paid:[],kills:0,items:0,accepted:true,sites:[]});
function world(){
 const c=setup(),awards=[],messages=[],sounds=[];
 nativeXP(c);
 Object.assign(c,{msg:m=>messages.push(m),messages,awards,sounds,
  gainXP:n=>awards.push(n),leafSound:{play:id=>sounds.push(id)}});
 c.p.level=25;
 return c;
}
function kill(c){
 c.LeafRoads.tick(.2);
 const m=c.mobs.find(v=>v.alive);
 assert(m);m.hp=0;m.alive=false;c.LeafRoads.killed(m);
 assert(m.paid);assert(c.LeafHarvest.signal().ready);
}
function ascend(c,map){
 const {p,terrain:t,LeafHarvest:h}=c,a=h.signal();
 t.enter(map);p.x=a.rope;
 assert.equal(p.y,c.GROUND);assert(!h.talk());
 for(let n=0;n<80&&p.y>a.y;n++)assert(t.stepClimb(map,p,.05,{up:true}));
 assert.equal(p.y,a.y);assert(!t.climbing(map));
 const ledge=map.platforms.find(b=>b.y===p.y&&b.x<p.x&&b.x+b.w>p.x);
 assert(ledge);
 return ()=>{
  const {x,y}=h.signal();
  assert.equal(y,ledge.y);assert(x>ledge.x+58&&x<ledge.x+ledge.w-58);
  assert(map.traversal.climbs.every(r=>r.bottom!==y&&r.top!==y||Math.abs(r.x-x)>58));
  c.p.x=x;assert(h.signal().near);
 };
}
function hint(c){
 const lines=[];
 c.LeafHarvest.signalHint({save(){},restore(){},fillRect(){},fillText:t=>lines.push(t)});
 return lines.join(' ');
}
test('임의 순서로 여섯 발판 오르기, 각 권장 레벨 20%만 한 번 지급, 중간 단계와 완료 기록 복원',()=>{
 const c=world(),h=c.LeafHarvest;
 let total=0,stops=0;
 for(const [id,,level,value] of routes){
  const map=c.go(id),a=h.signal();
  assert.equal(a.count,stops);assert.equal(a.award,value);
  assert.equal(a.award,Math.round(c.xpToNextLevel(level)*.2));
  assert(!a.ready);assert.match(hint(c),new RegExp(a.target));
  kill(c);
  const walk=ascend(c,map);walk();
  const before=copy(c.p.story.journal.harvest),n=c.awards.length;
  if(a.dir){
   c.p.dir=-a.dir;assert(h.talk());assert.equal(c.awards.length,n);
   assert.match(hint(c),a.dir===1?/오른쪽/:/왼쪽/);c.p.dir=a.dir;
  }else{
   assert(h.talk());assert.equal(c.awards.length,n);
   c.p=copy(c.p);assert.equal(h.signal().step,1);
   if(id==='ag_road'||id==='ag_lock'){
    assert(!h.signal().near);assert(!h.talk());walk();
   }else assert.equal(h.signal().x,a.x);
  }
  assert(h.talk());total+=value;stops++;
  assert.equal(c.awards.length,n+1);assert.equal(c.awards.at(-1),value);
  assert.equal(h.signal().count,stops);assert(h.signal().done);assert.equal(hint(c),'');
  assert.deepEqual(copy(c.p.story.journal.harvest),before);
  c.p=copy(c.p);assert(h.signal().done);assert(!h.talk());assert.equal(c.awards.length,n+1);
 }
 assert.equal(total,2556);assert.equal(c.sounds.filter(s=>s==='questDone').length,6);
 assert.match(c.messages.at(-1),/6\/6/);
 for(const [id] of routes){c.go(id);assert(h.signal().done);assert.equal(h.signal().count,6)}
});
test('기존 의뢰와 같은 몬스터 한 마리로 해제하고 보고, 토벌 수 및 톱니 수집을 유지한다',async()=>{
 const c=world(),h=c.LeafHarvest;
 c.StoryEvents.play=async()=>'complete';
 for(const [id,i,,value] of routes){
  const s=c.p.story.journal.harvest=mission(i);
  c.Story.scatter=m=>{
   const drop=h.roll(m,()=>0);
   if(i===15){assert.equal(drop,'hoist_cog');assert(h.collect(drop))}
  };
  const map=c.go(id);kill(c);
  assert.equal(i===15?s.items:s.kills,1);assert.equal(c.p.story.journal.ashgateSignals?.[id],undefined);
  const objective=copy(h.guidance()),main=copy(s);
  ascend(c,map)();c.p.dir=h.signal().dir??1;
  assert(h.talk());
  if(!h.signal().done){c.p.x=h.signal().x;assert(h.talk())}
  assert.equal(c.awards.at(-1),value);
  assert.deepEqual(copy(s),main);assert.deepEqual(copy(h.guidance()),objective);
  const row=h.debugStages().find(q=>q.i===i);
  c.go(row.home);c.p.x=row.x;
  const pending=c.awards.length;
  assert(h.talk());assert.equal(s.i,i);assert.equal(s.paid[i],undefined);assert.equal(c.awards.length,pending);
  if(i===15)s.items=5;else s.kills=50;
  const n=c.awards.length;
  assert(h.talk());await new Promise(resolve=>setImmediate(resolve));
  assert.equal(c.awards.length,n+1);assert.equal(s.paid[i],value);assert.equal(s.i,row.next);
 }
});
test('과거 전사 기록과 다른 슬롯을 분리하며 대화, 사망, 메뉴, 공중, 다른 직업에서는 지급하지 않는다',()=>{
 const c=world(),h=c.LeafHarvest;
 const s=c.p.story.journal.harvest=mission(22);s.paid[24]=370;
 c.go('ag_wall');assert(h.signal().ready);
 const other=copy(c.p);other.story.journal.harvest=mission(24);
 const a=h.signal();Object.assign(c.p,{x:a.x,y:a.y,dir:a.dir});
 for(const change of [{menuOpen:'skills'},{started:false},{leafLoading:true}]){
  const old=c[Object.keys(change)[0]];
  Object.assign(c,change);assert(!h.talk());assert.equal(hint(c),'');c[Object.keys(change)[0]]=old;
 }
 c.StoryDialogue.active=()=>true;assert(!h.talk());c.StoryDialogue.active=()=>false;
 c.p.hp=0;assert(!h.talk());c.p.hp=100;
 c.p.vy=120;assert(!h.talk());c.p.vy=0;
 assert.equal(c.awards.length,0);assert(h.talk());assert.deepEqual(c.awards,[426]);
 assert.equal(s.paid[24],370);assert.equal(s.i,22);
 c.p=other;c.activeCharacterSlot=1;
 assert(!h.signal().ready);assert.equal(h.signal().count,0);
 Object.assign(c.p,{x:a.x,y:a.y,dir:a.dir});assert(h.talk());assert.deepEqual(c.awards,[426]);
 assert(!c.p.story.journal.ashgateSignals);
 c.p.story.journal.entries={'side:ashgate-rust':{counts:[7]}};
 assert(h.signal().ready);assert(h.talk());assert.deepEqual(c.awards,[426,426]);
 for(const job of ['archer','fighter','mage']){c.p.job=job;assert(!h.signal());assert(!h.talk())}
 c.p.job='warrior';c.p.level=19;assert(!h.signal());
 c.p.level=25;
 for(const id of ['ag_keep','ag_under','ashgate','boarGlen']){c.go(id);assert(!h.signal());assert.equal(hint(c),'')}
});
test('신호 조작은 기존 대화 키를 따르고 지상 채집, 문, 마차 단서에 관여하지 않는다',()=>{
 const c=world(),h=c.LeafHarvest;
 c.Story.control=id=>({talk:'F',jump:'J'})[id];
 c.p.story.journal.harvest=mission(22);
 for(const [id] of routes){
  const map=c.go(id),a=h.signal();
  for(const node of [...map.harvest.links,...c.LeafRoads.gatherNodes(map)]){
   c.p.x=node.x;assert(!h.talk());assert(!h.signal().near);
  }
  c.p.x=a.rope;assert.match(hint(c),/J/);
  ascend(c,map)();assert.match(hint(c),/F/);
 }
 c.go('ag_road');c.p.story.journal.harvest=mission(12);
 for(const x of [600,910,1190]){c.p.x=x;assert(h.talk())}
 assert.equal(c.p.story.journal.harvest.sites.length,3);
 assert(!c.p.story.journal.ashgateSignals);assert.deepEqual(c.awards,[]);
});
test('Lv20부터 관문 통과까지 같은 사냥과 보고를 마치고 선택 신호를 켠 경우에만 추가 사냥이 줄어든다',async()=>{
 async function journey(signals){
  const c=setup(),p=c.p,h=c.LeafHarvest;
  c.Story.here=()=>true;c.LeafWindhaven={list:()=>[]};
  c.Story.ids.caldeonAcademy=c.MAPS.push({storyId:'caldeonAcademy',width:2200,fieldLinks:[]})-1;
  nativeXP(c);
  require('node:vm').runInContext(require('node:fs').readFileSync(__dirname+'/dist/events/chapter.js','utf8'),c);
  p.story.journal.harvest={...mission(11),accepted:false};
  c.StoryEvents.play=async()=>'complete';
  const speak=async(id,x)=>{c.go(id);p.x=x;assert(h.talk());await flush()};
  let kills=0,extra=0;
  // Fix the two runs to the same five cog drops. This is not a time estimate.
  c.Story.scatter=m=>{const drop=h.roll(m,()=>kills%10===0?0:1);if(drop)assert(h.collect(drop))};
  const fight=id=>{
   c.go(id);c.LeafRoads.tick(.16);
   const m=c.mobs[0];assert(m);kills++;m.alive=false;m.hp=0;c.LeafRoads.killed(m);assert(m.paid);
  };
  const route=h.debugStages();
  for(const q of route.slice(route.findIndex(q=>q.i===11))){
   if(q.i===19){
    assert.equal(kills,300);assert(p.level<25);assert(!h.boss());
    while(p.level<25&&extra<750){fight('ag_span');extra++}
    assert.equal(p.level,25);
   }
   if(q.order)await speak(q.home,q.x);
   if(q.sites)for(const x of q.sites)await speak(q.field||q.home,x);
   if(q.field&&!q.sites){
    while(h.log().at(-1).status!=='ready'&&kills<1200)fight(q.field);
    if(signals&&q.i!==19){
     const a=h.signal();assert(a.ready);
     Object.assign(p,{x:a.x,y:a.y,dir:a.dir??1});assert(h.talk());
     if(!h.signal().done){p.x=h.signal().x;assert(h.talk())}
     assert(h.signal().done);
    }
   }
   await speak(q.home,q.x);
   assert.equal(p.story.journal.harvest.i,q.next);
  }
  assert.equal(kills-extra,301);assert.equal(p.story.journal.harvest.i,22);
  return extra;
 }
 assert.equal(await journey(false),461);
 assert.equal(await journey(true),136);
});
