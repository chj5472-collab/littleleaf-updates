'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {setup}=require('./harvest-maps.test.cjs');
const {dimensions}=require('./check-map.cjs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function world(){
 const c=setup({Image:class{async decode(){}cloneNode(){return new this.constructor()}},
  save(){return true},leafSound:{play(){}},LeafMedals:{owns:()=>true},LeafQuestLog:{snapshot:()=>({slot:0,quests:[]})}});
 for(const file of ['gear/materials','gear/model','gear/ledger','gear/weapon-catalog','gear/first-job-data','gear/first-job-drops',
  'gear/shared-armor','gear/first-job','gear/options','events/last-leaf','events/finale','events/achievements','events/perfect','events/windhaven-quests']){
  vm.runInContext(read('dist/'+file+'.js'),c,{filename:file});
 }
 for(const id of 'farm hill wind mushroom crystal mistVale mapleDusk whisperWood darkSanctum cave'.split(' ')){
  c.Story.ids[id]=c.MAPS.length;c.MAPS.push({storyId:id,name:id,width:1800});
 }
 c.LeafFinale.install(c.MAPS,c.Story.ids);
 Object.assign(c.p,{level:25,coins:0,gear:{collection:[]}});
 c.p.story.chapter=1;
 const source=read('story.js');
 vm.runInContext('const pickups=window.drops=[],questArt={};function prepareDropArt(){}\n'+
  source.slice(source.indexOf(' function scatter(m,loot){'),source.indexOf(' const nearDrop='))+'\nStory.scatter=scatter;',c);
 c.go('caldeonCity');return c;
}
test('도감은 4직업이 실제로 만나는 종만 집계하며 폐기된 사냥터의 저장 기록은 그대로 보존한다',()=>{
 const c=world(),f=c.LeafRoads,p=c.p;
 const legacy=p.story.monsterBook={version:1,entries:{'stonewind/old':{kills:80}}};
 assert.equal(f.catalog().length,80);
 assert.equal(f.monsterBook().length,141);
 for(const job of [null,'warrior','archer','mage','fighter']){
  p.job=job;
  const rows=f.trackList(p);
  assert.equal(rows.length,!job?8:job==='warrior'?57:60);
  assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
  assert.equal(rows.filter(r=>r.key==='east').length,job==='warrior'?5:0);
  assert(!rows.some(r=>['stonewind','frostkeep'].includes(r.key)));
  for(const row of rows){
   assert(row.name&&row.sources.length>0);
   assert(row.sources.every(s=>s.level>0&&s.name&&c.MAPS[c.Story.ids[s.id]]?.storyId===s.id),row.id);
   if(['opening','east'].includes(row.key)){
    assert(row.description);
    const items=f.getFieldDrops(row);
    const expected=row.key==='opening'?22:[12,12,10,10,21][row.species];
    assert.equal(items.length,expected,row.id);
    assert(items.every(d=>d.name&&d.id));
    assert.equal(new Set(items.map(d=>d.id)).size,items.length);
   }
  }
 }
 assert.equal(legacy.entries['stonewind/old'].kills,80);
});
test('첫 직업 선택 이전 도감, 토벌 기록 복원, 드롭과 전리품 기록, 재접속과 슬롯 분리',()=>{
 const c=world(),f=c.LeafRoads,p=c.p;
 p.job=null;delete p.story.chapter;
 c.go('farm');
 const id='opening/grass_slime',m={monsterId:'grass_slime',storyMob:true,source:'story',alive:false,x:600};
 vm.runInContext('Math.random=()=>0',c);
 c.Story.scatter(m,{item:{itemId:c.LeafEquipment.allIds[0]},coins:3});
 assert.equal(f.knowledge(p,id).kills,1);
 assert.equal(p.story.monsterBook.drops[id].length,2);
 c.Story.scatter(m,{coins:1});c.Story.scatter({...m,source:'debug'},{});
 assert.equal(f.knowledge(p,id).kills,1);
 p.story=JSON.parse(JSON.stringify(p.story));
 p.story.mossbackCleared=true;
 p.story.journal.windhaven.history=c.LeafWindhaven.list(true).filter(q=>q.objectives.some(o=>o.kind==='kill')).map(q=>q.id);
 assert.equal(f.trackList(p).filter(row=>f.knowledge(p,row.id).seen).length,8);
 assert.equal(f.knowledge(p,'opening/dewOtter').kills,0);
 assert.equal(f.knowledge({story:{}},id).seen,false);
 c.go('cloverMeadow');p.job='warrior';
 const rabbit={...m,monsterId:'cloverRabbit',site:{k:4},paid:true};c.mobs=[rabbit];
 const first=vm.runInContext("StoryLedger.eastRoadGear(p,0,'cloverRabbit')",c);
 c.Story.scatter(rabbit,{first,miscChance:.48});
 assert.equal(f.knowledge(p,'east/cloverRabbit').kills,1);
 assert.equal(p.story.monsterBook.drops['east/cloverRabbit'].length,4);
});
test('업적은 전사 거점 4곳과 현재 보스 2종, 다른 직업 보스 4종, 직업 경로 도감 완성 보상을 한 번만 인정한다',()=>{
 const c=world(),p=c.p,f=c.LeafRoads;
 const medal=id=>c.LeafAchievements.read(p,0).find(d=>d.id===id);
 for(const id of ['caldeonCity','boriyeoul','ashgate','dawnwall']){c.go(id);c.atlas.visit()}
 assert(medal('towns').earned);assert(!medal('boss-1').earned);
 p.story.journal.harvest={i:20};
 assert(medal('boss-1').earned);assert(!medal('boss-4').earned);
 p.story.journal.pilgrimage={dawnwall:{step:12}};
 assert.equal(medal('boss-4').goal,2);assert(medal('boss-4').earned);
 assert(!medal('perfect:stonewind'));p.achievements={version:1,records:{'perfect:stonewind':2}};
 assert(medal('perfect:stonewind').claimed);
 for(const job of ['mage','fighter','archer']){
  p.job=job;p.story.journal.pilgrimage={};
  assert(!medal('boss-1').earned);
  for(const key of c.LeafJobChapters.paths[job])p.story.journal.pilgrimage[key]={step:12};
  assert.equal(medal('boss-4').goal,4);assert(medal('boss-4').earned);
 }
 p.job='warrior';p.story.monsterBook={version:1,entries:{}};
 for(const r of f.trackList(p))p.story.monsterBook.entries[r.id]={seen:true,kills:1};
 assert(medal('discoveries-all').earned);
 assert.equal(c.LeafAchievements.claim(p,0,'discoveries-all'),200);
 assert.equal(c.LeafAchievements.claim(p,0,'discoveries-all'),false);
 assert.equal(p.coins,200);assert(medal('perfect:stonewind').claimed);
});
test('아르덴은 보고 후 마지막 구름다리에서 재도전 가능하며 첫 처치 의뢰와 기본 장비를 다시 지급하지 않는다',async()=>{
 const c=world(),p=c.p,f=c.LeafRoads;
 const xp=[];c.gainXP=n=>xp.push(n);
 const enter=async()=>{
  c.go('ag_span');
  const gate=f.gates().find(g=>g.to===c.Story.ids.ag_keep);assert(gate);
  p.x=gate.x;assert(f.portal());assert.equal(p.map,c.Story.ids.ag_keep);
  await Promise.resolve();f.tick(.2);
 };
 p.story.journal.harvest={i:19,accepted:true,kills:0,sites:[],paid:[]};
 vm.runInContext('Math.random=()=>.10',c);
 await enter();
 const boss=c.mobs[0];assert(boss.roadBoss&&!boss.roadRematch);
 boss.alive=false;f.killed(boss);f.killed(boss);
 assert.equal(p.story.journal.harvest.kills,1);
 assert.equal(xp.length,1);
 assert.equal(c.drops.filter(d=>d.type==='gear').length,2);
 await enter();assert(!c.mobs.length);
 const {harvest}=p.story.journal;
 Object.assign(harvest,{i:20,accepted:false,kills:0});
 for(const [i,rate] of [[20,.14999],[22,.15]]){
  if(i===22){p.level=32;p.secondJob='paladin'}
  harvest.i=i;
  const before=JSON.stringify(harvest);
  c.drops.length=0;vm.runInContext('Math.random=()=>'+rate,c);
  await enter();
  const retry=c.mobs[0];assert(retry?.roadRematch);assert.equal(retry.monsterId,'arden');
  assert.equal(retry.xp,0);retry.alive=false;f.killed(retry);f.killed(retry);
  assert.equal(xp.length,1);assert.equal(JSON.stringify(harvest),before);
  assert(!c.drops.some(d=>d.type==='coin'));
  const gear=c.drops.filter(d=>d.type==='gear');
  assert.equal(gear.length,rate<.15?1:0);
  if(gear.length)assert.equal(gear[0].value.itemId,'mantle_ashgate');
  assert.equal(c.events.filter(e=>e.type==='leaf:arden-clear').length,1);
  assert(p.story.roadRespawns.ag_keep>Date.now());
  await enter();assert(!c.mobs.length);p.story.roadRespawns.ag_keep=Date.now()-1;
 }
 assert.equal(f.knowledge(p,'ashgate/arden').kills,3);
});

test('상세 도감은 전직 전에도 열리고 141종의 대기 프레임은 모두 원본 시트 안에 있다',()=>{
 const c=world(),f=c.LeafRoads;
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.attrs={};this.value='';this.textContent=''}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=v}
  addEventListener(){}
  showModal(){this.open=true}
  close(){this.open=false}
  getContext(){return {drawImage:(img,...args)=>frames.push([img.src,...args])}}
 }
 const body=new Element('body'),frames=[],queue=[],sizes=new Map();
 c.Image=class{set src(s){this.path=s;this.onload?.()}get src(){return this.path}};
 c.requestAnimationFrame=cb=>queue.push(cb);
 const flush=t=>queue.splice(0).forEach(cb=>cb(t));
 c.document={body,createElement:tag=>new Element(tag)};
 c.p.job=null;delete c.p.story.chapter;
 assert(f.openFieldBook());
 const [dialog]=body.children;
 const find=(n,fn)=>fn(n)?n:n.children.map(x=>find(x,fn)).find(Boolean);
 const readText=n=>[n.textContent,...n.children.map(readText)].join(' ');
 assert(readText(dialog).includes('발견 0 / 8종'));
 const job=find(dialog,n=>n.attrs['aria-label']==='직업');
 job.value='all';job.onchange();
 const list=dialog.children[3].children[0],rows=f.monsterBook();
 assert.equal(list.children.length,rows.length);
 for(const [k,row] of rows.entries()){
  frames.length=0;list.children[k].onclick();
  for(let i=1;i<=38;i++)flush(i*1000/24);
  assert.equal(queue.length,1);assert(frames.length>=3);
  assert(new Set(frames.map(frame=>frame.slice(1).join('/'))).size>=2,row.id);
  for(const [file,x,y,w,h,dx,dy,dw,dh] of frames){
   if(!sizes.has(file))sizes.set(file,dimensions(__dirname+'/dist/'+file));
   const [width,height]=sizes.get(file);
   assert(x>=0&&y>=0&&x+w<=width&&y+h<=height,file+' '+row.id);
   assert(dx>=0&&dy>=0&&dx+dw<=142&&dy+dh<=126,row.id);
  }
 }
 find(dialog,n=>n.textContent==='닫기').onclick();
 flush(2500);assert.equal(queue.length,0);assert(!c.Story.paused);
});

test('현재 네 석상 보고 기록은 기존 레온 업적과 이끼거북 재도전을 복원하되 첫 보상을 중복 지급하지 않는다',()=>{
 const c=world(),p=c.p,api=c.LeafPerfect;
 p.story.status='done';p.secondJob='paladin';p.level=35;
 c.go('dawnwall');assert(!api.canRetry());
 p.story.journal.windhaven.history=[c.LeafWindhaven.bossId,c.LeafWindhaven.trialId];
 const cards=c.LeafAchievements.read(p,0);
 for(const id of ['story-windhaven:20','story-windhaven:24'])assert(cards.find(r=>r.id===id).earned);
 assert(api.canRetry());assert.equal(c.LeafAchievements.claim(p,0,'story-windhaven:24'),5);
 p.story.history={'windhaven:24':{}};
 assert.equal(c.LeafAchievements.claim(p,0,'story-windhaven:24'),false);
 api.retry(p,0);assert.equal(p.map,c.Story.ids.cave);
 const m={storyMob:true,storyBoss:true,monsterId:'corrupted_crystal_slime',source:'echo',alive:true};
 c.mobs=[m];api.start(m);m.alive=false;
 assert(api.resolveEcho(m));assert(api.resolveEcho(m));
 assert.equal(p.achievements.records[api.common.id],1);
 assert.equal(c.LeafRoads.knowledge(p,'opening/corrupted_crystal_slime').kills,1);
 assert.equal(c.drops.length,0);
 assert(api.retreat());assert.equal(p.map,c.Story.ids.dawnwall);
});
