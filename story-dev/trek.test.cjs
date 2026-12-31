'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const local=fs.existsSync(path.join(__dirname,'trek.js'));
const root=process.env.LEAF_STORY_DEV||(local?path.resolve(__dirname,'../../review-current/story-dev'):__dirname);
const {world,flush}=require(path.join(root,'second-sim.cjs'));
const clone=v=>JSON.parse(JSON.stringify(v));
const folder=local?__dirname:path.join(root,'dist/events');
function read(file){
 return new vm.Script(fs.readFileSync(file,'utf8'),{filename:file});
}
const load=name=>read(path.join(folder,name+'.js'));
const traversal=read(path.join(root,'dist/maps/terrain-traversal.js'));
const logic=load('trek'),jobs=['mage','archer','fighter'],packs=jobs.map(job=>load('trek-'+job));
const receipts=read(path.join(root,'dist/events/witnesses.js')),data=new Map();
for(const script of packs)script.runInNewContext({window:{LeafTrek:{register(k,i,s){
 const id=k+':'+i;assert(!data.has(id));data.set(id,s);
}}}});
const envs=new Map();
for(const job of jobs){
 const c=world(job);
 traversal.runInContext(c);c.terrain=vm.runInContext('TerrainTraversal',c);
 receipts.runInContext(c);
 logic.runInContext(c);for(const pack of packs)pack.runInContext(c);
 envs.set(job,{job,c,keys:c.LeafJobChapters.paths[job],fresh:clone(c.p)});
}
function rooms({c,keys},key){
 assert(keys.includes(key));
 const maps=c.MAPS.filter(m=>m?.journey?.key===key&&m.journey.hunt).sort((a,b)=>a.journey.i-b.journey.i);
 assert.equal(maps.length,4);
 if(key==='openhand')return maps.filter(m=>m.journey.i>=4);
 if(key==='vowelspring'||key==='nightpine')return [maps.find(m=>m.journey.i===5)];
 if(key==='cinderpit')return [maps[1],maps[2],maps[3]];
 return [maps[1],maps[3]];
}
function setup(env,m,pick){
 const {c,fresh,keys,job}=env,{key,i}=m.journey,part=keys.indexOf(key);
 const p=c.p=clone(fresh);
 Object.assign(c,{started:true,activeCharacterSlot:0,menuOpen:null,leafLoading:false,action:null,time:0,xp:0,equippedWeapon:()=>({range:340})});
 Object.assign(p,{job,level:10+5*part+i-1,x:m.width/2,y:c.GROUND,dir:1,vx:0,vy:0});
 c.Story.paused=false;
 const chapters=c.LeafJobChapters,r=c.LeafTrek,roads=c.LeafRoads;
 const pilgrimage=p.story.journal.pilgrimage={};
 for(const prev of keys.slice(0,part))pilgrimage[prev]={step:13,count:0,seen:[]};
 const step=2*i-1;
 pilgrimage[key]={step,count:0,seen:[]};
 const q=chapters.active().current(),id='vow:'+key+':'+(step-1);
 assert.equal(q.id,'vow:'+key+':'+step);assert(q.total>1);assert.equal(q.map,m.storyId);
 const prior=p.story.journal.witnesses={};
 if(pick!=null)prior[id]={pick,hits:2};
 const book=()=>c.p.story.journal.pilgrimage[key];
 const log=()=>chapters.log().find(row=>row.id===q.id);
 const mode={short:false,help:false,skip:false},spoken=[],menus=[],snapshots=[];
 const enter=()=>{c.loadMap(c.Story.ids[q.map]);c.terrain.enter(m)};
 const reload=()=>{
  c.p=clone(c.p);c.action=null;c.p.vy=0;c.p.y=c.GROUND;enter();
 };
 enter();
 assert(!r.field());assert(!r.handle(q,()=>assert.fail('토벌 완료 전 지급')));
 book().count=q.total;
 c.save=()=>{snapshots.push(clone(c.p));return true};
 c.StoryEvents.play=async events=>{
  if(c.action||c.Story.paused||Math.abs(c.p.vy)>.01)return 'busy';
  if(mode.skip)return 'skip';
  for(const e of events){
   if(e.type==='dialogue')for(const l of e.lines){
    assert(l.line.trim()&&!/undefined|NaN/.test(l.line));
    if(l.speaker!=='모험가')assert(roads.dialogueFace(l.speaker),l.speaker);
    spoken.push(l.line);
   }
   if(e.type==='choice'){
    assert.equal(e.options.length,2);
    menus.push(e);
    e.select(menus.length===1?Number(mode.short):Number(mode.help));
   }
  }
  return 'complete';
 };
 const talk=async()=>{assert(roads.talk());await flush()};
 return {c,q,r,roads,chapters,m,key,i,mode,book,log,reload,spoken,menus,snapshots,talk,id,step};
}
function climbTo(c,m,s){
 const b=s.climb,v=c.terrain,p=c.p;
 assert(b&&b.bottom===c.GROUND&&b.top===s.y);
 p.x=b.x;p.y=c.GROUND;p.vy=0;
 assert(v.attach(m,p,-1));
 for(let n=0;n<185&&v.climbing(m);n++)assert(v.stepClimb(m,p,1/60,{up:true}));
 assert(!v.climbing(m));assert.equal(p.y,b.top);
 const ledge=m.platforms.find(o=>o.y===p.y&&o.x<=p.x&&o.x+o.w>=p.x);
 assert(ledge);assert.equal(ledge.x,s.left);assert.equal(ledge.x+ledge.w,s.right);
 // No jump, empty air, or neighboring ledge between the climb and the goal.
 while(Math.abs(p.x-s.x)>0){
  p.x+=Math.sign(s.x-p.x)*Math.min(6,Math.abs(s.x-p.x));
  assert(p.x>=ledge.x&&p.x<=ledge.x+ledge.w);
 }
}
test('23개 사냥터의 46개 동선 · 실제 등반과 발판, 목격자, 도달 범위 검증',()=>{
 assert.equal(data.size,23);
 for(const env of envs.values()){
  const {c,keys}=env;
  for(const key of keys)for(const m of rooms(env,key)){
   const i=m.journey.i,s=data.get(key+':'+i);
   assert(s,key);assert.equal(c.LeafWitnesses[key][i-2].choices.length,s.routes.length);
   assert(c.LeafRoads.dialogueFace(s.npc),s.npc);
   assert(s.intro.length>=3&&s.legacy.length);
   assert.notDeepEqual(s.routes[0].lead,s.routes[1].lead);
   c.terrain.enter(m);
   for(const pick of [0,1]){
    const path=c.LeafTrek.route(m,pick);
    assert(path?.length>=3&&path.length<=4);
    assert(path.some(a=>a.climb&&a.y<=c.GROUND-200),key+' · 높은 곳');
    for(const [n,a] of path.entries()){
     assert(a.x>=350&&a.x<=m.width-350&&a.object&&a.label&&a.lines.length);
     if(n)assert.notEqual(a.at,path[n-1].at);
     if(a.climb){
      assert(a.x>=a.left+90&&a.x<=a.right-90);
      assert(Math.abs(a.climb.x-a.x)>=110);
      climbTo(c,m,a);
     }else{
      assert.equal(a.y,c.GROUND);
      for(const node of c.LeafRoads.gatherNodes(m))assert(Math.abs(node.x-a.x)>=120);
      for(const b of m.traversal.climbs)assert(Math.abs(b.x-a.x)>=110);
     }
    }
   }
   assert.equal(c.LeafTrek.route({...m,traversal:{climbs:[]}},0),undefined);
  }
 }
});
function hit(e,f,bare=false){
 const {c,r}=e,p=c.p;
 if(p.job==='fighter'||bare){
  c.equippedWeapon=()=>null;
  if(p.job!=='fighter'&&r.field().phase==='action')assert(r.field().tip.includes('맨손'));
  assert(!r.hand(-1,105));assert(!r.hand(1,20));
  return r.hand(1,105);
 }
 assert(!r.hand(1,200));
 const v={x:f.cx+32,y:f.cy,dir:1,life:.5,kind:p.job==='mage'?'bolt':'arrow'};
 assert(!r.projectile({...v,kind:'rock'},f.cx-39,f.cy));
 assert(!r.projectile({...v,y:f.cy-110},f.cx-39,f.cy-110));
 return r.projectile(v,f.cx-39,f.cy);
}
async function act(e,resume=false,bare=false){
 const {c,m,book,talk,r,roads,snapshots,reload}=e,p=c.p,f=r.field();
 const a=r.route(m,f.pick)[f.step],before=book().trek;
 assert.equal(f.phase,'action');
 assert.equal(f.object,a.object);assert.equal(f.label,a.label);
 assert(roads.miniMarkers().some(o=>o.x===f.x&&o.name===f.object));
 assert(roads.guidance().length>=4);
 if(f.climb){
  p.x=f.x;p.y=c.GROUND;
  assert(!r.field().near);assert(roads.guidance().length>=4);
  if(f.action==='strike')assert(!r.hand(1,150));
  climbTo(c,m,a);
 }
 p.x=f.x;p.y=f.y;p.vy=0;c.time=0;
 if(['talk','lift','place','rescue'].includes(f.action)){
  await talk();
 }else{
  if(f.action==='strike'){
   p.x=f.x-60;c.action={kind:'basic'};
   if(f.pulse){c.time=Math.PI/2.1;assert(!hit(e,f,bare));assert.equal(book().trek,before);c.time=0}
   assert(hit(e,f,bare));assert(!hit(e,f,bare));
  }else if(f.action==='jump'||f.action==='down'){
   r.tick(.016);
   const d=f.action==='jump'?-1:1;
   p.y=f.y+d*60;p.vy=d*175;r.tick(.016);
  }else{
   const d=f.action==='cross'?1:-1;
   p.x=f.x+d*7;r.tick(.016);p.x=f.x-d*7;r.tick(.016);
   assert.equal(book().trek,before);
   p.x=f.x+d*7;r.tick(.016);
  }
  assert(r.burst());assert(book().trek.reply);assert.equal(r.field().phase,'reply');
  assert(snapshots.at(-1).story.journal.pilgrimage[f.key].trek.reply);
  p.y=f.action==='down'?c.GROUND:f.y;c.action=null;p.vy=0;
  if(resume){reload();assert(!r.burst());assert.equal(r.field().phase,'reply');await talk()}
  else{r.tick(.016);await flush()}
 }
 assert.equal(r.field().step,f.step+1);
 assert.equal(c.xp,0);assert.equal(book().count,e.q.total);assert.equal(book().step,e.step);
 if(a.carry)assert.equal(r.field().carry,a.carry);
 if(a.action==='place')assert.equal(r.field().carry,'');
}
for(const env of envs.values())for(const key of env.keys)for(const m of rooms(env,key))for(const pick of [0,1]){
 test(key+' · '+m.name+' · 목격자 '+(pick+1)+'번 선택부터 다음 단서까지',async()=>{
  const e=setup(env,m,pick),{r,c,log,book,roads,i,q,talk,step,menus,spoken,id,reload}=e;
  const script=data.get(key+':'+i),branch=script.routes[pick];
  const receipt=Math.round(c.xpToNextLevel(q.level)*.2);
  const before=clone(c.p.story.journal.witnesses[id]);
  assert.equal(r.field().phase,'intro');assert.equal(r.field().pick,pick);
  assert.equal(log().title,script.title);assert.equal(log().reward.xp,receipt);
  assert(roads.talk());assert(roads.talk());await flush();
  assert.equal(menus.length,1);assert.equal(r.field().phase,'action');
  assert.deepEqual(spoken.slice(-branch.lead.length),Array.from(branch.lead,z=>z.replace(/^@/,'')));
  for(let n=0;n<branch.steps.length;n++){
   const f=r.field();assert.equal(f.step,n);assert.equal(f.pick,pick);
   assert.equal(log().objectives[0].count,n);assert.equal(log().status,'active');
   roads.tick(.016);assert(!c.mobs.some(m=>m.alive),'탐험 도중 리스폰');
   await act(e,!!pick);
   reload();
   assert.equal(r.field().step,n+1);assert(!book().trek.reply);
  }
  assert.equal(r.field().phase,'finish');assert.equal(log().status,'ready');
  assert.deepEqual(clone(c.p.story.journal.witnesses[id]),before);
  assert(roads.talk());assert(roads.talk());await flush();
  assert(!r.field());assert.equal(book().step,step+1);assert.equal(c.xp,receipt);
  assert.equal(book().trek,undefined);assert.equal(log().status,'completed');
  assert.equal(spoken.filter(s=>s===q.line).length,1);
  reload();assert(!r.field());assert.equal(c.xp,receipt);
  // The ordinary clue is still read in exactly the same place as before.
  c.p.x=m.width/2;await talk();assert.equal(book().step,step+2);assert.equal(c.xp,receipt*2);
 });
}
test('이전 목격자를 건너뛴 경우, 중간 저장이 낡은 경우, 간단히 보기',async()=>{
 for(const env of envs.values())for(const key of env.keys)for(const m of rooms(env,key)){
  const {c,r,q,mode,book,talk,i,step,spoken}=setup(env,m,null);
  book().trek={v:4,step:99,pick:0};
  assert.equal(r.field().pick,null);
  mode.short=true;await talk();
  assert(!r.field());assert.equal(book().step,step+1);
  assert.equal(c.xp,Math.round(c.xpToNextLevel(q.level)*.2));
  const s=data.get(key+':'+i);
  assert(spoken.includes(s.legacy[0].replace(/^@/,'')));
 }
});
test('이탈 · 재입장 · 조작 도움 · 건너뛰기 · 슬롯 변경',async()=>{
 const env=envs.get('mage'),m=rooms(env,'stillwater')[0];
 const e=setup(env,m,0),{c,book,talk,r,mode,roads,q}=e;
 await talk();await act(e);
 const snapshot=clone(book());c.p.x=150;c.p.y=c.GROUND;
 assert(roads.portal());assert(!r.field());assert(!r.handle(q,()=>assert.fail('이탈 후 지급')));
 c.p.x=c.MAPS[c.p.map].width-150;assert(roads.portal());assert.deepEqual(clone(book()),snapshot);
 mode.help=true;await talk();
 assert(!r.field());assert.equal(c.xp,Math.round(c.xpToNextLevel(q.level)*.2));
 const retry=setup(env,m,0);retry.mode.skip=true;await retry.talk();
 assert(!r.field());assert.equal(book().step,e.step+1);
 for(const change of ['hero','slot','job','count','death','map','roster']){
  const e=setup(env,m,1);await e.talk();
  const before=book(),checkpoint=clone(before.trek);
  let done;
  c.StoryEvents.play=async events=>new Promise(resolve=>{done=()=>{events[0].select(1);resolve('complete')}});
  c.p.y=c.GROUND;c.p.x=50;assert(roads.talk());
  if(change==='hero')c.p=clone(c.p);
  if(change==='slot')c.activeCharacterSlot++;
  if(change==='job')c.p.secondJob='scholar';
  if(change==='count')before.count--;
  if(change==='death')c.p.hp=0;
  if(change==='map')c.loadMap(c.Story.ids.stillwater);
  if(change==='roster')c.mobs=[];
  done();await flush();
  assert.deepEqual(clone(before.trek),checkpoint);assert.equal(c.xp,0);
 }
});
test('장비를 벗은 마법사·궁수도 같은 발판에서 맨손 공격 가능',async()=>{
 for(const job of ['mage','archer']){
  const env=envs.get(job),m=rooms(env,env.keys[0])[0],e=setup(env,m,job==='mage'?0:1);
  await e.talk();const f=e.r;
  while(f.field().phase==='action'&&f.field().action!=='strike')await act(e);
  assert.equal(f.field().action,'strike');await act(e,false,true);
 }
});

// Real maps and traversal, with a small stand-in for the base game's combat
// function. The browser smoke test exercises the real hotkeys and MP debit.
function trails(job){
 const c=world(job);
 traversal.runInContext(c);c.terrain=vm.runInContext('TerrainTraversal',c);
 logic.runInContext(c);load('first-trails').runInContext(c);load('trek-art').runInContext(c);
 const skill={mage:'magicBolt',archer:'twinShot',fighter:'fistChain'}[job];
 c.JOBS[job].skills=[skill];c.JOB_SKILLS={[skill]:{type:'active',name:skill}};
 c.jobCooldowns={};c.castJobSkill=id=>{
  if(c.block)return false;
  c.action={kind:id};
  if(!c.free)c.p.mp--;
  return true;
 };
 load('practice').runInContext(c);
 return {job,c,skill,keys:c.LeafJobChapters.paths[job],fresh:clone(c.p)};
}
const trailRoom=(env,key)=>env.c.MAPS.find(m=>m?.journey?.key===key&&m.journey.i===1);
function enterTrail(env,key){
 const m=trailRoom(env,key),e=setup(env,m,null),{c,book}=e;
 const id=env.skill;
 c.p.jobSkills={[id]:1};c.p.mp=300;
 book().count=1;
 c.mobs.push({x:c.p.x+76,y:c.GROUND,source:key,road:true,roadSlot:0,roadMap:m.storyId,alive:true});
 return e;
}
for(const job of jobs){
 const env=trails(job);
 for(const key of env.keys)for(const skill of [false,true]){
  test(key+' · 첫 사냥터 '+(skill?'기술':'기본')+' 경로의 네 동작과 재접속, 보고',async()=>{
   const e=enterTrail(env,key),{r,c,m,book,q,log,talk,spoken,reload}=e;
   assert(!r.field());assert(log().description.includes('액티브'));
   if(skill){
    assert(c.castJobSkill(env.skill));c.action=null;
    assert.equal(book().trailSkill,env.skill);assert(log().description.includes(env.skill));
   }
   c.mobs.length=0;book().count=q.total;reload();
   const f=r.field();
   assert(f,key);assert.equal(f.pick,Number(skill));assert(c.LeafRoads.dialogueFace(f.npc),f.npc);
   assert.equal(log().title,f.title);
   const route=r.route(m,f.pick);assert.equal(route.length,4);assert(route.some(a=>a.climb));
   for(const [i,a] of route.entries()){
    if(i)assert.notEqual(a.at,route[i-1].at);
    const icon=c.LeafTrekArt.code(key,a.object);
    assert(Number.isInteger(icon)&&icon>=0&&icon<700&&icon%100<16,a.object);
    if(a.climb)climbTo(c,m,a);
   }
   reload();await talk();assert.equal(r.field().phase,'action');
   for(let j=0;j<4;j++){await act(e,j===1);reload();assert.equal(r.field().step,j+1)}
   assert.equal(r.field().phase,'finish');
   await talk();reload();
   assert(!r.field());assert.equal(book().step,2);
   const receipt=Math.round(c.xpToNextLevel(q.level)*.2);
   assert.equal(c.xp,receipt);
   const note=c.p.story.journal.firstTrails[key];
   assert.equal(note.pick,Number(skill));assert.equal(note.direct,true);
   assert.equal(note.skill,skill?env.skill:undefined);
   assert(log().description.includes(c.LeafFirstTrails.recall(key)));
   assert.equal(spoken.filter(v=>v===q.line).length,1);
   c.p.x=m.width/2;await talk();assert.equal(book().step,3);assert.equal(c.xp,receipt*2);
  });
 }
 test(job+' · skipped encounter, cooldown, empty field, stale slot and failed save',async()=>{
  const key=env.keys[0],id=env.skill;
  const {c,r,book,q,mode,talk}=enterTrail(env,key);
  c.block=true;assert.equal(c.castJobSkill(id),false);c.block=false;
  c.free=true;assert(c.castJobSkill(id));c.free=false;
  c.jobCooldowns[id]=1;c.castJobSkill(id);c.jobCooldowns[id]=0;
  const active=c.LeafFirstTrails.start(id);assert(active);
  c.activeCharacterSlot=2;c.LeafFirstTrails.found(active);c.activeCharacterSlot=0;
  const save=c.save;c.save=()=>false;c.castJobSkill(id);c.save=save;
  c.mobs.length=0;c.castJobSkill(id);
  assert(!book().trailSkill);
  c.action=null;book().count=q.total;
  c.save=()=>false;await talk();assert.equal(r.field().phase,'intro');assert(!book().trek);
  c.save=save;mode.skip=true;await talk();
  assert.equal(book().step,2);assert.equal(c.xp,Math.round(c.xpToNextLevel(q.level)*.2));
  assert(!c.p.story.journal.firstTrails?.[key]);
 });
}
