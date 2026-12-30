'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const local=fs.existsSync(path.join(__dirname,'reunion.js'));
const root=process.env.LEAF_STORY_DEV||(local?path.resolve(__dirname,'../../review-current/story-dev'):__dirname);
const {world,flush}=require(path.join(root,'second-sim.cjs'));
const clone=v=>JSON.parse(JSON.stringify(v));
const folder=local?__dirname:path.join(root,'dist/events');
const load=name=>{
 const filename=path.join(folder,name+'.js');
 return new vm.Script(fs.readFileSync(filename,'utf8'),{filename});
};
const logic=load('reunion'),packs=['voices-near','voices-far'].map(load);
const voices=load('road-voices'),last=load('last-leaf');
const data=new Map();
for(const script of packs)script.runInNewContext({window:{LeafReunion:{register(k,s){assert(!data.has(k));data.set(k,s)}}}});
const paths={mage:['stillwater','wordfall','unbound','vowelspring'],archer:['pinewatch','reedveil','saltflight','nightpine'],
 fighter:['emberstep','tidebreak','cinderpit','openhand'],warrior:['dawnwall']};
const envs=new Map();
function setup(job,key,pick=0){
 if(!envs.has(job)){
  const c=world(job);
  if(!c.LeafRoadAnswers)voices.runInContext(c);
  if(!c.LastLeaf?.memoryOfHome)last.runInContext(c);
  if(!c.LeafReunion){logic.runInContext(c);for(const script of packs)script.runInContext(c)}
  envs.set(job,{c,fresh:clone(c.p)});
 }
 const {c,fresh}=envs.get(job),p=c.p=clone(fresh),at=paths[job].indexOf(key);
 Object.assign(c,{started:true,activeCharacterSlot:0,menuOpen:null,leafLoading:false,action:null,time:2,xp:0,custom:{name:'새봄'}});
 Object.assign(p,{job,level:job==='warrior'?29:14+5*at,x:984,y:c.GROUND,dir:1,vx:0,vy:0});
 c.Story.paused=false;
 const chapters=c.LeafJobChapters,r=c.LeafReunion,roads=c.LeafRoads;
 const pilgrimage=p.story.journal.pilgrimage={};
 for(const prev of paths[job].slice(0,at))pilgrimage[prev]={step:13,count:0,seen:[]};
 pilgrimage[key]={step:11,count:1,seen:[]};
 const q=chapters.active().current();
 assert.equal(q.id,'vow:'+key+':11');assert.equal(q.total,1);assert.equal(q.kind,'kill');
 c.loadMap(c.Story.ids[q.map]);assert.equal(c.MAPS[c.p.map].journey.i,6);
 const book=()=>c.p.story.journal.pilgrimage[key];
 const log=()=>chapters.log().find(row=>row.id===q.id);
 const mode={pick,help:false,skip:false},spoken=[],menus=[],snapshots=[];
 const reload=()=>{
  c.p=clone(c.p);c.action=null;c.p.vy=0;c.p.y=c.GROUND;
  c.loadMap(c.p.map);
 };
 c.save=()=>{snapshots.push(clone(c.p));return true};
 c.StoryEvents.play=async events=>{
  // Same two-option and idle restrictions as StoryEvents.play.
  if(c.action||c.Story.paused||Math.abs(c.p.vy)>.01)return 'busy';
  if(mode.skip)return 'skip';
  for(const event of events){
   if(event.type==='dialogue'){
    for(const line of event.lines){
     assert(line.line&&line.line.trim()&&!/undefined|NaN|\{name\}/.test(line.line));
     if(line.speaker!=='모험가')assert(roads.dialogueFace(line.speaker),line.speaker);
     spoken.push(line.line);
    }
   }
   if(event.type==='choice'){
    assert.equal(event.options.length,2);
    menus.push(event);
    event.select(menus.length===1?mode.pick:Number(mode.help));
   }
   if(event.type==='walk'){
    assert(event.x>=32&&event.x<=c.MAPS[c.p.map].width-32&&event.ms>0);
    c.p.x=event.x;
   }
  }
  return 'complete';
 };
 const talk=async()=>{assert(roads.talk());await flush()};
 return {c,q,r,roads,chapters,key,mode,book,log,reload,spoken,menus,snapshots,talk};
}
function contact(env,f){
 const {c,r}=env,p=c.p;
 const ranged=p.job==='archer'||p.job==='mage';
 p.x=f.x-85;p.y=c.GROUND;p.dir=1;
 if(!ranged){
  assert(!r.hand(-1,100));assert(!r.hand(1,25));
  return r.hand(1,105);
 }
 const dart={kind:p.job==='archer'?'arrow':'bolt',x:f.cx+52,y:f.cy,dir:1,life:.5};
 assert(!r.projectile({...dart,life:0},f.cx-52,f.cy));
 assert(!r.projectile({...dart,kind:'rock'},f.cx-52,f.cy));
 assert(!r.projectile({...dart,y:f.cy-111},f.cx-52,f.cy-111));
 if(f.high)assert(!r.projectile({...dart,y:c.GROUND-76},f.cx-52,c.GROUND-76));
 return r.projectile(dart,f.cx-52,f.cy);
}
async function perform(env,reconnect=false){
 const {c,r,book,roads,reload,talk,snapshots}=env,p=c.p;
 let f=r.field();
 assert.equal(f.phase,'action');assert.equal(c.xp,0);
 assert.equal(f.cx,f.x);assert.equal(f.y,c.GROUND);
 assert(f.x>=320&&f.x<=c.MAPS[c.p.map].width-320);
 assert(r.guide().length>=4&&r.guide()[1]);
 assert(roads.guidance().length>=4);
 const step=f.step;
 const initial=snapshots.length;
 if(f.action==='talk'){
  p.x=f.x;await talk();
 }else{
  if(f.action==='jump'){
   p.y=c.GROUND-100;p.x=f.x+170;p.vy=-190;r.tick(.016);assert(!book().reunion.reply);
   p.x=f.x;r.tick(.016);r.tick(.016);
  }else if(f.action==='strike'){
   c.action={kind:'basic'};
   if(f.pulse){
    c.time=Math.PI/2.1;f=r.field();assert(!f.open);
    assert(!contact(env,f));assert(!book().reunion.reply);
   }
   c.time=0;f=r.field();assert(f.open);
   assert(contact(env,f));assert(!contact(env,f));r.tick(.016);
  }else{
   const dir=f.action==='cross'?1:-1;
   p.x=f.x+dir*6;r.tick(.016);
   p.x=f.x-dir*6;r.tick(.016);
   assert(!book().reunion.reply,'반대 방향으로 지나가면 그대로');
   p.x=f.x+dir*6;r.tick(.016);
  }
  assert.equal(r.field().phase,'reply');assert.equal(r.field().step,step);
  assert(r.burst());assert(snapshots.length>initial);
  assert(snapshots.at(-1).story.journal.pilgrimage[f.key].reunion.reply);
  c.action=null;p.y=c.GROUND;p.vy=0;
  if(reconnect){
   reload();assert(!r.burst());assert.equal(r.field().phase,'reply');
   await talk();
  }else{
   r.tick(.016);await flush();
  }
 }
 assert.equal(r.field().step,step+1);
 assert.equal(book().count,1);assert.equal(book().step,11);assert.equal(c.xp,0);
}
test('13개 장의 본래 보고와 별개인 승리 장면 · 두 가지 선택과 실제 조작',()=>{
 assert.deepEqual([...data.keys()].sort(),Object.values(paths).flat().sort());
 for(const [key,s] of data){
  assert(s.title.trim()&&s.question.trim()&&s.intro.length>=2&&s.ending.length);
  assert.equal(s.choices.length,2);assert.notEqual(s.choices[0].text,s.choices[1].text);
  const signature=c=>c.steps.map(a=>[a.action,a.object,a.x].join('/')).join('|');
  assert.notEqual(signature(s.choices[0]),signature(s.choices[1]));
  for(const c of s.choices){
   assert(c.steps.length>=2&&c.steps.length<=3);
   assert(c.steps.some(a=>a.action!=='talk'),key);
   for(const [index,a] of c.steps.entries()){
    assert(a.object.trim()&&a.label.trim()&&a.lines.length);
    if(index)assert(Math.abs(a.x-c.steps[index-1].x)>=420,key+' · '+a.label);
   }
  }
 }
});
for(const [job,keys] of Object.entries(paths))for(const key of keys)for(const pick of [0,1]){
 test(key+' · '+(pick+1)+'번 선택부터 보고까지 · 재접속·중복 입력',async()=>{
  const e=setup(job,key,pick),{c,book,log,q,roads,r,reload,talk,menus,spoken}=e;
  const script=data.get(key),branch=script.choices[pick];
  const receipt=Math.round(c.xpToNextLevel(q.level)*.2);
  book().count=0;
  assert(!r.field());assert(!r.handle(q,()=>assert.fail('승리 전 지급')));
  book().count=1;assert.equal(r.field().phase,'intro');assert.equal(log().title,script.title);
  assert(roads.talk());assert(roads.talk());await flush();
  assert.equal(menus.length,1);assert.equal(menus[0].prompt,script.question);
  assert.equal(r.field().pick,pick);assert.equal(r.field().phase,'action');
  assert.equal(log().reward.xp,receipt);
  const before=clone(book());
  c.p.x=916;await talk();assert.deepEqual(clone(book()),before,'제자리 대화 연타');
  reload();
  for(const [index,step] of branch.steps.entries()){
   const f=r.field();
   assert.equal(f.phase,'action');assert.equal(f.step,index);
   assert.equal(f.object,step.object);assert.equal(f.label,step.label);
   assert.equal(log().objectives[0].count,index);assert.equal(log().status,'active');
   assert(roads.miniMarkers().some(m=>m.x===step.x&&m.name===step.object));
   await perform(e,!!pick);
   reload();
   assert.equal(!!book().reunion.reply,false);assert.equal(book().reunion.step,index+1);
  }
  assert.equal(r.field().phase,'finish');assert.equal(log().status,'ready');
  assert.equal(c.xp,0);assert.equal(book().count,1);
  assert(roads.talk());assert(roads.talk());await flush();
  assert(!r.field());assert.equal(c.xp,receipt);assert.equal(book().step,12);
  assert(!book().reunion);assert.equal(log().status,'completed');
  assert.equal(c.p.story.journal.roadAnswers[key],pick);
  assert(log().description.includes(branch.text));
  assert.equal(spoken.filter(s=>s===q.line).length,1);
  for(const s of script.ending)assert(spoken.includes(Array.isArray(s)?s[1]:s));
  if(key==='stillwater')assert(spoken.some(s=>s.includes('새봄')));
  reload();assert(!r.field());roads.talk();await flush();assert.equal(c.xp,receipt);
  c.p.x=150;assert(roads.portal());assert.equal(c.MAPS[c.p.map].storyId,key);
  c.p.x=c.MAPS[c.p.map].width/2;
  const j=c.p.story.journal,answers=c.LeafRoadAnswers,leaf=c.LastLeaf;
  const plain=c.LeafRoadVoices[key].close;
  const changes=()=>plain.map((_,i)=>answers.report(j,key,i)).filter(Boolean);
  assert.equal(changes().length,1);assert(!plain.includes(changes()[0]));
  const echoes=()=>leaf.homecoming[job].map((_,i)=>answers.expedition(j,job,i));
  assert.equal(echoes().filter(Boolean).length,0);
  const start=spoken.length;
  await talk();assert.equal(book().step,13);assert.equal(c.xp,receipt*2);
  assert(spoken.slice(start).includes(changes()[0]));
  assert.equal(echoes().filter(Boolean).length,1);
  const chapter=echoes().findIndex(Boolean),base=leaf.homecoming[job][chapter];
  const report=leaf.memoryOfHome(job,chapter,j);
  assert.equal(report,base+'|'+echoes()[chapter]);
  const dialogue=leaf.lines(report).slice(-2);
  assert.equal(dialogue[0].npcId,['lin','pio','ren','edda','leon'][chapter]);
  assert.equal(dialogue[1].npcId,'player');
  assert(dialogue.every(v=>v.line.length>0&&v.line.length<=65));
  const alt=clone(j);alt.roadAnswers[key]=1-pick;
  assert.notEqual(leaf.memoryOfHome(job,chapter,alt),report);
  for(const choice of [null,undefined,false,'0',2,-1,{}]){
   alt.roadAnswers[key]=choice;
   assert.equal(leaf.memoryOfHome(job,chapter,alt),base);
   assert(!plain.some((_,i)=>answers.report(alt,key,i)));
  }
  reload();assert.equal(leaf.memoryOfHome(job,chapter,c.p.story.journal),report);
  assert.equal(leaf.memoryOfHome(job,chapter,{}),base);
  c.loadMap(c.Story.ids[q.map]);assert(!r.field());assert(!r.handle(q,()=>assert.fail('재도전 중 중복 지급')));
 });
}
test('이전 저장·깨진 위치는 새 선택으로, 도움은 보고를 한 번만 열고 건너뛰기도 가능',async()=>{
 for(const bad of [null,{},true,{v:1,pick:9,step:0},{v:1,pick:0,step:91,reply:false,help:false},{v:1,pick:0,step:0,reply:true,help:true}]){
  const e=setup('archer','pinewatch'),{c,q,r,book,talk,mode}=e;
  book().reunion=bad;assert.equal(r.field().phase,'intro');
  await talk();assert.equal(r.field().phase,'action');
  mode.help=true;await talk();assert(!r.field());assert.equal(book().step,12);
  assert.equal(c.xp,Math.round(c.xpToNextLevel(q.level)*.2));
  assert(e.spoken.includes(q.line));
  assert.equal(c.p.story.journal.roadAnswers.pinewatch,0);
 }
 for(const atIntro of [true,false]){
  const {talk,r,mode,c,book}=setup('mage','wordfall');
  if(!atIntro)await talk();
  mode.skip=true;await talk();assert.equal(book().step,12);
  assert.equal(c.xp,380);assert(!r.field());
  assert.equal(c.p.story.journal.roadAnswers?.wordfall,undefined);
 }
});
test('구간을 이탈해도 이전 단계 유지 · 도움 연출 도중 저장하면 해당 지점부터',async()=>{
 const e=setup('fighter','emberstep'),{c,r,q,book,reload,roads,talk,mode}=e;
 await talk();await perform(e);
 const checkpoint=clone(book());
 c.p.x=c.MAPS[c.p.map].width-150;assert(roads.portal());assert(!r.field());
 assert(!r.handle(q,()=>assert.fail('옆 사냥터에서 완료')));
 c.p.x=150;assert(roads.portal());assert.deepEqual(clone(book()),checkpoint);
 assert.equal(r.field().step,1);
 c.p.x=910;mode.help=true;
 const play=c.StoryEvents.play;
 c.StoryEvents.play=async steps=>steps.some(s=>s.type==='walk')?'cancel':play(steps);
 await talk();assert.equal(c.xp,0);assert.equal(r.field().phase,'finish');assert(r.field().help);
 reload();c.StoryEvents.play=play;await talk();
 assert.equal(book().step,12);assert.equal(c.xp,280);
});
test('동작 중에는 다음 대사를 기다리고, 메뉴·사망·전직·취소 상태에서 성공 처리하지 않는다',async()=>{
 const e=setup('fighter','tidebreak',1),{r,book,c,talk}=e;
 c.action={kind:'basic'};await talk();assert(!book().reunion);c.action=null;
 await talk();const f=r.field(),raw=clone(book());
 c.p.x=f.x;c.p.y-=99;c.p.vy=-90;
 for(const [obj,k,x] of [[c,'menuOpen','gear'],[c,'leafLoading',true],[c.Story,'paused',true],[c,'started',false],
  [c.p,'secondJob','breaker'],[c.p,'hp',0],[c,'activeCharacterSlot',-1]]){
  const old=obj[k];obj[k]=x;r.tick(.016);assert.deepEqual(clone(book()),raw);obj[k]=old;
 }
 r.tick(.016);assert.equal(r.field().phase,'reply');
 c.p.y=c.GROUND;c.p.vy=0;c.action={kind:'basic'};r.tick(.016);
 assert.equal(r.field().phase,'reply');c.action=null;r.tick(.016);await flush();
 assert.equal(r.field().step,1);assert.equal(c.xp,0);
});
test('이미 열린 선택 또는 마무리 도중 슬롯·맵·영웅·처치 기록이 바뀌면 무효',async()=>{
 for(const finish of [false,true])for(const change of ['slot','map','hero','count','job','hp','roster']){
  const {c,r,book,roads}=setup('archer','reedveil');
  if(finish)book().reunion={v:1,pick:0,step:3,reply:false,help:false};
  const own=book();
  let release;
  c.StoryEvents.play=events=>new Promise(resolve=>{release=()=>{
   events.find(s=>s.type==='choice')?.select(1);
   resolve('complete');
  }});
  assert(roads.talk());
  if(change==='slot')c.activeCharacterSlot++;
  if(change==='map')c.loadMap(c.Story.ids.reedveil);
  if(change==='hero')c.p=clone(c.p);
  if(change==='count')own.count=0;
  if(change==='job')c.p.secondJob='mechanic';
  if(change==='hp')c.p.hp=0;
  if(change==='roster')c.mobs=[];
  release();await flush();
  assert.equal(c.xp,0);assert.equal(book().step,11);assert.equal(!!own.reunion,finish);
  if(change==='job')assert(!r.field());
 }
});

for(const [job,key,pick,index] of [['mage','unbound',1,0],['archer','pinewatch',0,2]]){
 test(job+' · bare hands can reach high marks only during a correctly aimed jump',async()=>{
  const {c,r,book}=setup(job,key,pick);c.time=0;
  book().reunion={v:1,pick,step:index,reply:false,help:false};
  c.p.equipment={weapon:null};
  const f=r.field();assert(f.high&&f.open);assert.match(f.tip,/맨손/);
  c.p.x=f.x-80;c.p.y=c.GROUND;assert(!r.hand(1,105));
  c.p.y-=99;assert(!r.hand(-1,105));assert(!r.hand(1,30));
  c.p.equipment.weapon=job==='mage'?'staff':'shortbow';assert(!r.hand(1,105));
  c.p.equipment.weapon=null;assert(r.hand(1,105));assert.equal(r.field().phase,'reply');
  assert.equal(c.xp,0);assert(!r.hand(1,105));
 });
}
test('every real branch draws a preloaded native clue; non-action prompts survive hidden HUD',()=>{
 const c={window:null,Image:class{constructor(){this.naturalWidth=416}},cam:0,W:1980,GROUND:574,p:{x:730,y:574},
  Story:{control:()=>'Space'},LeafReunion:{burst:()=>null},time:2};
 c.window=c;load('reunion-art').runInNewContext(c);
 const art=c.LeafReunionArt;
 for(const [key,pack] of data){
  const images=art.images(key),names=new Set(images.map(img=>img.src));
  assert(images.length>0&&images.length===names.size);
  for(const image of images){
   const file=path.join(root,'dist',image.src);assert(fs.existsSync(file),file);
   assert.equal(fs.readFileSync(file).toString('ascii',8,12),'WEBP');
  }
  let hint='';
  art.draw({},{key,phase:'intro',tip:pack.title},(g,x,y,s)=>{hint=s});
  assert(hint.includes(pack.title)&&hint.includes('Space'));
  for(const path of pack.choices)for(const a of path.steps){
   let drawn=0;
   const g=new Proxy({
    createRadialGradient(){return {addColorStop(){}}},
    drawImage(img,x,y,w,h){assert(names.has(img.src));assert.equal(w,104);assert.equal(h,104);
     assert(x>=0&&x+w<=416&&y>=0&&y+h<=416);drawn++}
   },{get:(o,k)=>o[k]??(()=>{})});
   art.draw(g,{key,phase:'action',cx:a.x,cy:498,open:true,...a},()=>{});
   assert.equal(drawn,1,key+' · '+a.object);
  }
 }
});

test('F8 재진행은 처음 선택을 보존하며 과거 저장에 없던 선택을 만들지 않는다',async()=>{
 for(const first of [0,undefined]){
  const {c,book,talk,mode}=setup('fighter','openhand',1);
  const j=c.p.story.journal;
  j.labVowThrough={openhand:13};
  if(first===0)j.roadAnswers={openhand:first};
  await talk();mode.help=true;await talk();
  assert.equal(book().step,12);assert.equal(c.xp,0);
  assert.equal(j.roadAnswers?.openhand,first);
 }
});
test('도움 장면을 완료 전에 건너뛴 기록에 행동을 덧붙이지 않는다',async()=>{
 const {c,book,talk,mode}=setup('warrior','dawnwall',1);
 await talk();book().reunion.help=true;mode.skip=true;await talk();
 assert.equal(book().step,12);assert.equal(c.p.story.journal.roadAnswers?.dawnwall,undefined);
});
