'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const clone=value=>JSON.parse(JSON.stringify(value));
const settle=()=>new Promise(resolve=>setImmediate(resolve));
const builds=[
 ['archer','shadowArcher','fanShot'],['mage','druid','lightningChain'],['warrior','darkKnight','crescentSlash']
];

// Run the shipped maps, combat receipts, dialogue commits and rescue checkpoints
// together. Supply just the host services, including a separate durable slot.
function patrol(chapter=0,stage=1,build=builds[chapter%builds.length]){
 const [job,secondJob,kind]=build;
 const run={drops:0,receipts:[],lines:[],result:'complete'};
 const count=stage===1?'first':'last';
 const c={started:true,characterCreated:true,activeCharacterSlot:0,secondJobTestVisit:false,
  W:5200,GROUND:574,MAPS:[],mobs:[],time:2,menuOpen:null,StoryCamera:{left:()=>0},
  LeafHarvestProps:{draw(){}},LeafGateCast:{draw(){}},Windhaven:{data:{springs:{}}},
  ctx:{measureText:s=>({width:s.length*12}),fillText(){},fillRect(){},save(){},restore(){},translate(){},scale(){}},
  Story:{ids:{},control:()=> 'F',useLocalPortal:()=>false,scatter(){run.drops++},
   npcName(g,label,x,y){if(label==='★')run.star={x,y}}},
  StoryEvents:{active:()=>false,play:async steps=>{
   for(const step of steps)for(const line of step.lines||[])run.lines.push(line);
   return run.result;
  }},
  JOB_SKILLS:{[kind]:{name:kind}},
  p:{job,secondJob,jobSkills:{[kind]:1},level:30+5*chapter+(stage===3?3:0),x:390,y:574,
   hp:175,mp:100,xp:0,coins:5,kills:0,story:{journal:{finale:{version:1,chapter,books:[],ended:false}}}},
  spawn:(x,y)=>({base:y,home:x,x,y,hp:1,alive:true,stun:0}),
  xpToNextLevel:()=>5000,gainXP(xp){c.p.xp+=xp;c.save()},
  save(){if(run.full)return false;run.receipts.push(clone(c.p));return true},
  msg(){},hud(){},leafSound:{play(){}}};
 c.window=c;vm.createContext(c);
 for(const id of ['last-leaf','memory-groves','rescue-skills','rescue-voices','field-rescue','finale']){
  const file=__dirname+'/dist/events/'+id+'.js';
  vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
 }
 const f=c.LeafFinale,rescue=c.LeafFieldRescue;
 f.install(c.MAPS,c.Story.ids);
 c.p.story.journal.finale.books[chapter]={patrols:true,step:stage,first:0,last:0,clues:[],boss:0};
 const book=()=>c.p.story.journal.finale.books[chapter],page=()=>book().rescue?.[stage];
 c.p.map=c.Story.ids['finale_'+chapter+'_'+stage];
 const map=c.MAPS[c.p.map];c.p.story.place=map.storyId;c.WORLD=map.width;c.platforms=map.platforms;f.enter();
 const pin=()=>rescue.marker(map);
 // Identify the real marked monster exactly as the player sees it. A trail
 // entrance can offset the interaction point from the monster's spawn.
 function target(){
  run.star=null;rescue.draw(c.ctx,c.time);rescue.focus(c.ctx);
  if(!run.star)return;
  const m=c.mobs.find(m=>m.alive&&m.x===run.star.x&&m.y===pin().y);
  assert(m,'별표가 가리키는 실제 적');
  assert.equal(run.star.y,m.y-(m.role==='fly'?(m.elite?144:119):98)-33);
  return m;
 }
 const walk=({x,y})=>Object.assign(c.p,{x,y});
 async function speak(result='complete'){
  run.lines=[];run.result=result;walk(pin());assert(f.talk());assert(!f.talk());await settle();
  return run.lines.map(v=>v.line);
 }
 const resume=()=>{c.p=clone(run.receipts.at(-1));f.enter()};
 const touch=m=>rescue.contact(m,kind,false,false);
 const kill=m=>{m.hp=0;m.alive=false;f.killed(m);f.killed(m)};
 const totals=()=>[book()[count],book().trail?.[stage]||0,c.p.kills,run.drops,c.p.xp,c.p.coins];
 function clear(){
  const step=page().step;walk(pin());assert(f.talk());
  assert.equal(page().step,step+1);assert.equal(page().ready,false);
 }
 return Object.assign(run,{c,f,rescue,map,book,page,pin,target,walk,speak,resume,touch,kill,totals,clear,kind});
}

test('6장 12개 피난길에서 전술은 표식만 열고, 출구 보고 때만 기존 점수와 짧은 증언을 남긴다',async()=>{
 for(let chapter=0;chapter<6;chapter++)for(const stage of [1,3]){
  const g=patrol(chapter,stage),{c,page,pin,target,resume,totals}=g;
  const voice=c.LeafRescueVoices.line(chapter,stage);assert(voice);
  assert(!(await g.speak()).includes(voice));
  const before=totals();let defended=0;
  while(pin()?.kind==='quest'){
   const m=target(),step=page().step;
   if(m){
    defended++;m.x+=19;g.walk(m);
    const hp=m.hp;g.touch(m);
    assert.equal(m.hp,hp);assert(m.alive&&!m.paid);
    assert(page().ready&&page().breakthrough,g.map.storyId);
    assert.equal(page().step,step);assert.equal(page().points,0);assert.deepEqual(totals(),before);
    const writes=g.receipts.length;
    m.stun=0;m.warn={};g.touch(m);
    assert.equal(g.receipts.length,writes);assert(m.warn&&!m.stun);
    resume();assert(page().ready&&page().breakthrough);assert.equal(page().step,step);
   }else{
    const checkpoint=clone(page());
    g.touch(c.mobs[0]);assert.deepEqual(clone(page()),checkpoint,'운반과 설치는 직접 수행');
   }
   g.clear();
  }
  assert.equal(defended,stage===1?2:3);assert.equal(pin().kind,'questNpc');
  resume();assert(page().breakthrough);assert.deepEqual(totals(),before);
  const lines=await g.speak(),points=stage===1?20:30;
  assert.equal(lines.length,2);assert.equal(lines[0],voice);assert.notEqual(lines[1],voice);
  assert.equal(g.lines[0].npcId,g.lines[1].npcId);
  assert.equal(page().points,points);
  assert.deepEqual(totals(),[points,0,0,0,c.mobs[0].xp*points,5]);
  const final=totals();resume();assert(!pin());assert(!g.f.talk());
  g.touch(c.mobs[0]);assert.deepEqual(totals(),final);
 }
});

test('일반 공격, 다른 표적·층, 사망한 적, 옛 방의 개체, 사망·이탈한 주인공은 전술을 발동하지 않는다',async()=>{
 const g=patrol(),{c,page,rescue,touch,kind}=g;
 touch(c.mobs[0]);assert(!page());
 await g.speak('cancel');assert(!page());await g.speak();
 const old=g.target();g.resume();
 const m=g.target(),same=c.mobs.find(o=>o!==m&&o.base===m.base),other=c.mobs.find(o=>o.base!==m.base);
 assert(same&&other);g.walk(m);
 const writes=g.receipts.length;
 const before=clone(page());
 m.warn={};same.x=m.x;other.home=m.home;other.x=m.x;
 for(const o of [old,{...m},same,other])touch(o);
 rescue.contact(m,'basic',false,false);rescue.contact(m,kind,true,false);
 c.p.jobSkills[kind]=0;touch(m);c.p.jobSkills[kind]=1;
 for(const [object,key,value] of [[m,'alive',false],[m,'finaleBoss',true],[c,'activeCharacterSlot',1],
   [m,'paid',true],[m,'deep',true],[m,'passage',true],[m,'boss',true],[m,'finale',false],
   [c.p,'hp',0],[c,'menuOpen','inventory'],[c,'leafLoading',true]]){
  const saved=object[key];object[key]=value;touch(m);object[key]=saved;
 }
 assert.deepEqual(clone(page()),before);assert.equal(g.receipts.length,writes);assert(m.warn&&!m.stun);
});

test('요괴술사의 구슬과 실제 소환수, 격투가의 기공 기술과 복제 타격을 구분한다',async()=>{
 for(const [job,second,id,origin,summon] of [
  ['mage','yokai','foxSummon','basic',true],['fighter','qigong','qiWave','qiWave',false]
 ]){
  const g=patrol(3,3,[job,second,id]);await g.speak();
  const m=g.target();assert(m);g.walk(m);
  g.rescue.contact(m,'basic',false,false);
  g.rescue.contact(m,origin,true,summon);
  assert(!g.page().ready&&!g.page().breakthrough);
  g.rescue.contact(m,origin,false,summon);
  assert(g.page().ready&&g.page().breakthrough);assert.equal(m.stun,3);
  m.cd=0;assert(!g.f.strike(m,.1));assert(!m.warn);
  assert.deepEqual(g.totals(),[0,0,0,0,0,5]);
 }
});

test('저장 실패 시 표식과 경고를 유지하고 재시도하면 중심에서 같은 층 260px까지 한 번만 멈춘다',async()=>{
 const g=patrol(),{c,page,touch}=g;await g.speak();
 const m=g.target();m.x+=47;g.walk(m);
 const nearby=(dx,dy=0,alive=true)=>{
  const o={...m,home:m.home+dx,x:m.x+dx,base:m.base+dy,y:m.y+dy,alive,warn:{},stun:0};
  c.mobs.push(o);return o;
 };
 m.warn={};
 const longer=nearby(25);longer.stun=4;
 const within=[m,nearby(-260),nearby(260)],outside=[nearby(-261),nearby(261),nearby(3,-145),nearby(8,0,false)];
 const before=clone(page());g.full=true;touch(m);
 assert.deepEqual(clone(page()),before);
 assert(within.every(o=>o.warn&&!o.stun));
 g.full=false;touch(m);assert(page().ready&&page().breakthrough);
 assert.equal(longer.stun,4);assert(!longer.warn);
 assert(within.every(o=>!o.warn&&o.stun===3));assert(outside.every(o=>o.warn&&!o.stun));
 assert.deepEqual(g.totals(),[0,0,0,0,0,5]);
});

test('무리 대장은 별표와 다른 개체여도 유효하고 마지막 일격 뒤 3점과 처치 한 번만 기록한다',async()=>{
 const g=patrol(),{c,page,book,totals}=g;await g.speak();
 const marked=g.target();
 const [captain,fallen]=c.mobs.filter(m=>m.base===c.GROUND&&m!==marked);
 g.walk(captain);book().trail=[0,24,0,0];g.kill(fallen);assert(captain.echo);
 const before=totals();
 captain.hp=0;g.touch(captain);assert(page().ready&&page().breakthrough);
 assert.deepEqual(totals(),before);assert(captain.alive&&!captain.paid);
 g.kill(captain);g.touch(captain);g.resume();
 assert(page().ready&&page().breakthrough);
 assert.deepEqual(totals(),[4,26,2,2,before[4]+3*captain.xp,5]);
});

test('전술과 보통 처치를 섞은 뒤 대화 취소, 저장 실패, 재접속에도 보고 보상은 한 번뿐이다',async()=>{
 const g=patrol(2,3),{page,totals}=g;await g.speak();
 g.touch(g.target());g.clear();
 while(g.pin().kind==='quest'){
  const m=g.target();if(m)g.kill(m);
  g.clear();
 }
 const before=totals();
 await g.speak('cancel');assert.deepEqual(totals(),before);assert.equal(page().points,0);
 g.full=true;await g.speak();assert.deepEqual(totals(),before);assert.equal(page().points,0);
 g.full=false;g.resume();assert(page().breakthrough);assert.equal(g.pin().kind,'questNpc');
 const lines=await g.speak();assert.equal(lines[0],g.c.LeafRescueVoices.line(2,3));
 assert.equal(page().points,30);assert.equal(totals()[0],before[0]+30);
 const paid=totals();g.resume();assert(!g.pin());assert.deepEqual(totals(),paid);
});

test('전술을 쓰지 않은 옛 저장은 기본 보고와 처치, 드롭 및 경험치를 유지한다',async()=>{
 const g=patrol();await g.speak();g.resume();
 while(g.pin().kind==='quest'){
  const m=g.target();if(m){g.rescue.contact(m,'basic',false,false);g.kill(m)}
  g.clear();
 }
 assert(!g.page().breakthrough);const before=g.totals();
 const lines=await g.speak();assert.equal(lines.length,1);
 assert.notEqual(lines[0],g.c.LeafRescueVoices.line(0,1));
 assert.deepEqual(g.totals(),[22,2,2,2,before[4]+20*g.c.mobs[0].xp,5]);
});

test('타이틀에서 불러오는 동안에는 상호작용하지 않고 복귀 즉시 의뢰와 진행 중인 별표가 보인다',async()=>{
 for(let c=0;c<6;c++)for(const field of [1,3]){
  const g=patrol(c,field);
  g.c.started=false;g.f.enter();
  assert(!g.pin());assert(!g.f.talk());
  g.c.started=true;assert.equal(g.pin().kind,'questNpc');
  await g.speak();
  while(!g.target())g.clear();
  const mark=g.pin(),actor=g.target();
  g.c.started=false;g.resume();
  assert(!g.pin());assert(!g.f.talk());
  g.touch(actor);assert(!g.page().ready);
  g.c.started=true;
  assert.deepEqual(g.pin(),mark);
  g.touch(g.target());assert(g.page().breakthrough);
  g.c.started=false;g.resume();g.c.started=true;
  assert(g.page().ready);assert(g.pin());g.clear();
 }
});
