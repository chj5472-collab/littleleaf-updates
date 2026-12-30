'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8');
const settle=()=>new Promise(resolve=>setImmediate(resolve));
function world(chapter=0,stage=1,job='warrior',options={}){
 const api={calls:[],effects:[],dialogues:[],drops:0,receipts:[],experience:[],labels:[],props:[],actors:[],frames:[]};
 const ctr=stage===1?'first':'last',mapKey='finale_'+chapter+'_'+stage;
 const book=()=>c.p.story.journal.finale.books[chapter],page=()=>book().rescue?.[stage];
 const c={started:true,characterCreated:true,activeCharacterSlot:0,secondJobTestVisit:false,menuOpen:null,mobs:[],
  W:5200,GROUND:574,MAPS:[],time:5,immune:0,StoryCamera:{left:()=>0},Windhaven:{data:{springs:{}}},
  ctx:{measureText:s=>({width:12*s.length}),fillText(){},fillRect(){},save(){},restore(){},translate(){},scale(){},drawImage(im,x,y,w,h){api.frames.push([im.src,x,y,w,h])}},
  Image:class{naturalWidth=896;complete=true},
  Story:{ids:{},control:()=> 'F',npcName:(g,label,x,y)=>api.labels.push({label,x,y}),
   scatter(){api.drops++},useLocalPortal(){return false}},
  StoryEvents:{active:()=>false,play:async steps=>{
   for(const st of steps)for(const line of st.lines||[]){
    assert(c.LeafGateCast.ids.includes(line.npcId));assert(line.speaker&&line.line);api.dialogues.push(line);
   }
   return api.resolve?api.resolve():'complete';
  }},
  leafSound:{play:key=>api.effects.push(key)},LeafHuntLog:{push:s=>api.calls.push(s)},msg:text=>api.calls.push(text),hud(){},
  p:{job,secondJob:'chosen',level:30+5*chapter+(stage===3?3:0),hp:150,maxHP:150,xp:0,mp:90,coins:3,x:310,y:574,
   story:{journal:{finale:{version:1,books:[],chapter,ended:false}}}},
  spawn:(x,y)=>({base:y,x,y,home:x,hp:1,alive:true,stun:0}),xpToNextLevel:l=>2000+30*l,
  gainXP(xp){api.experience.push(xp);c.p.xp+=xp;if(c.p.xp>=c.xpToNextLevel(c.p.level)){
   c.p.xp-=c.xpToNextLevel(c.p.level++);c.p.hp=999;c.p.mp=888;
  }c.save()},
  save(){if(api.full)return false;api.receipts.push(JSON.parse(JSON.stringify(c.p)));return true},
  loadMap(index){
   const map=c.MAPS[index];c.p.map=index;c.p.story.place=map.storyId;
   Object.assign(c,{WORLD:map.width,platforms:map.platforms});
   c.LeafFinale.enter();
  }};
 c.window=c;vm.createContext(c);
 for(const file of ['maps/gate-cast','maps/harvest-props','events/last-leaf','events/memory-groves','events/field-rescue','events/finale'])
  vm.runInContext(read(file),c,{filename:file});
 const f=c.LeafFinale,rescue=c.LeafFieldRescue;
 f.install(c.MAPS,c.Story.ids);
 const art=c.LeafHarvestProps,cast=c.LeafGateCast;
 c.LeafHarvestProps={draw(g,id,x,y,...args){api.props.push({id,x,y});assert(art.draw(g,id,x,y,...args))}};
 c.LeafGateCast={...cast,draw(g,id,x,y,t,dir,pose,walked){
  api.actors.push({id,x,y,dir,pose,walked});assert(cast.draw(g,id,x,y,t,dir,pose,walked));
 }};
 c.p.story.journal.finale.books[chapter]={patrols:true,step:stage,first:0,last:0,clues:[],boss:0,...options};
 const go=(id=mapKey)=>c.loadMap(c.Story.ids[id]);
 go();const map=c.MAPS[c.p.map];
 const render=()=>{
  api.props=[];api.labels=[];api.actors=[];rescue.draw(c.ctx,c.time);rescue.focus(c.ctx);
  return {post:api.props[0],mark:api.labels.find(l=>l.label==='★'),actor:api.actors[0],labels:api.labels};
 };
 const walk=(x,y=574)=>Object.assign(c.p,{x,y});
 const offer=async()=>{walk(310);assert(f.talk());await settle()};
 const kill=m=>{assert(m.alive);m.alive=false;f.killed(m);f.killed(m)};
 const refresh=()=>{c.p=JSON.parse(JSON.stringify(c.p));go()};
 const clear=()=>{
  const n=page().step;
  const {post,mark}=render();assert(post);
  walk(post.x,post.y);
  if(mark){
   assert(f.talk());assert.equal(page().step,n);
   const m=c.mobs.find(m=>m.alive&&m.x===mark.x&&m.y===post.y);
   assert(m);assert.equal(mark.y,m.y-(m.role==='fly'?(m.elite?144:119):98)-33);
   kill(m);assert(page().ready);
  }
  assert(f.talk());assert.equal(page().step,n+1);
  assert(!f.talk(),'no second interaction at the same coordinates');
  f.tick(.06);assert.equal(render().actor.pose,'walk');
  for(let i=0;i<35;i++)f.tick(.1);
  assert.equal(render().actor.pose,'idle');
 };
 const finish=async()=>{
  while(render().post)clear();walk(map.width-310);assert(f.talk());await settle();
 };
 return Object.assign(api,{c,f,rescue,map,ctr,book,page,render,walk,offer,kill,refresh,go,clear,finish});
}

test('원정에 한 번만 연결하며 6개 장마다 다른 피난길을 두 곳씩 제공한다',async()=>{
 const tags=require('./rules.json').map(r=>r[2]).join('');
 assert.equal((tags.match(/src="events\/field-rescue.js"/g)||[]).length,1);
 const names=new Set(),requests=new Set();
 for(let i=0;i<6;i++)for(const stage of [1,3]){
  const g=world(i,stage,['warrior','mage','archer','fighter'][i%4]),{c,f,map,render,book,page,ctr}=g;
  assert.equal(render().actor.x,390);
  assert(render().labels.some(x=>x.label.includes('피난길 돕기 · F')));
  const row=()=>f.log().find(q=>q.id==='lastleaf:'+i);
  assert(row().description.includes('피난길')||row().description.includes('토벌 일부'));
  await g.offer();assert.equal(page().step,0);assert(row().survey.includes('피난길'));
  requests.add(g.dialogues[0].line);
  const steps=stage===1?4:5,points=stage===1?20:30;
  for(let n=0;n<steps;n++){
   const {post}=render(),b=map.platforms.find(b=>b.y===post.y&&post.x>=b.x+40&&post.x<=b.x+b.w-40);
   assert(b,map.storyId);
   const grove=map.finale.trail;
   if(grove?.y===post.y)assert(Math.abs(grove.x-post.x)>175,map.storyId);
   assert(!map.traversal.climbs.some(t=>(t.top===b.y||t.bottom===b.y)&&Math.abs(t.x-post.x)<68),map.storyId);
   g.clear();g.refresh();assert.equal(page().step,n+1);
  }
  assert(!render().post);
  const before=book()[ctr],xp=c.p.xp,count=c.p.kills,trail=book().trail[stage],drops=g.drops;
  assert(before>0);
  await g.finish();
  assert.equal(book()[ctr],before+points);assert.equal(page().points,points);
  assert.equal(c.p.xp-xp,c.mobs[0].xp*points);
  assert.equal(c.p.kills,count);assert.equal(book().trail[stage],trail);assert.equal(g.drops,drops);
  assert(!render().actor);assert(!f.talk());
  assert.equal(g.dialogues.length,3);names.add(g.dialogues.at(-1).line);
  g.refresh();assert(!f.talk());assert.equal(book()[ctr],before+points);
  const frames=g.frames.filter(v=>v[0].includes('gate-cast'));
  assert(frames.some(([,x,y])=>y>=152||x>=768),'walking frames');
  assert(frames.every(([,x,y,w,h])=>x>=0&&x+w<=896&&y>=0&&y+h<=304));
 }
 assert.equal(names.size,12);assert.equal(requests.size,12);
});
test('전투 예고가 끝나기 전·피격·다른 높이는 무효이며 실제 점프 회피 후 매듭이 풀린다',async()=>{
 const g=world(),{c,f,book,page,render}=g;
 await g.offer();
 const {post,mark}=render();
 const m=c.mobs.find(m=>m.x===mark.x&&m.y===post.y);
 // Travel to the ledge after the short doorway protection has elapsed.
 assert.equal(c.immune,1.2);c.immune=Math.max(0,c.immune-1.3);
 g.walk(post.x,post.y);m.cd=0;
 f.strike(m,.01);assert(m.warn);assert(!page().ready);
 f.strike(m,.55);assert(!page().ready);
 assert(f.strike(m,.55));assert(!page().ready);
 m.x=m.home;m.cd=0;g.walk(post.x,post.y);
 f.strike(m,.01);assert(m.warn);g.walk(post.x,post.y-112);
 assert(!f.strike(m,1));assert(page().ready);
 assert(!book().trail);assert(!c.p.kills);assert(!g.drops);
 g.refresh();assert(page().ready);g.clear();
 assert.equal(page().step,1);
});
test('중간 귀환과 사망은 마지막 작업을 유지하며 새 캐릭터나 이전 개체가 보상을 받지 않는다',async()=>{
 const g=world(2,1),{c,f,book,page,render}=g;
 await g.offer();g.clear();g.clear();
 assert.equal(page().step,2);
 const old=c.mobs[0],saved=JSON.stringify(page());g.go('finale_2_0');assert(!render().actor);
 g.go();assert.equal(JSON.stringify(page()),saved);
 old.alive=false;f.killed(old);assert.equal(JSON.stringify(page()),saved);
 const {post}=render();g.walk(post.x,post.y);
 c.p.hp=0;assert(!f.talk());assert(!render().actor);
 c.p.hp=120;g.go('finale_2_0');g.go();assert.equal(page().step,2);
 g.walk(post.x,post.y);c.activeCharacterSlot=1;assert(!f.talk());assert.equal(page().step,2);
 c.activeCharacterSlot=0;
 const original=c.p;g.refresh();assert(f.talk());assert.equal(page().step,3);
 assert.equal(original.story.journal.finale.books[2].rescue[1].step,2);
 assert.equal(book().first,1);
});
test('저장 실패, 대화 취소, 슬롯 전환과 재접속이 지급 또는 진행을 복제하지 않는다',async()=>{
 const g=world(2,3),{c,f,page,render,book}=g;
 g.resolve=async()=>'cancel';await g.offer();assert(!page());
 g.resolve=async()=>{c.activeCharacterSlot=1;return 'complete'};
 await g.offer();assert(!page());c.activeCharacterSlot=0;
 delete g.resolve;g.full=true;await g.offer();assert(!page());
 g.full=false;await g.offer();
 while(render().post)g.clear();
 const before=book().last;
 g.walk(g.map.width-310);c.p.xp=c.xpToNextLevel(c.p.level)-1;
 const snap=JSON.stringify(c.p);
 g.full=true;assert(f.talk());await settle();assert.equal(JSON.stringify(c.p),snap);
 g.full=false;assert(f.talk());assert(!f.talk());await settle();
 assert.equal(book().last,before+30);assert.equal(page().points,30);
 assert.equal(c.p.level,44);const last=g.receipts.at(-1);
 g.refresh();assert(!f.talk());assert.equal(JSON.stringify(c.p),JSON.stringify(last));
});
test('실제 무리 대장 처치 3점과 조사 기록을 그대로 보존하고 피난길은 남은 점수만 지급한다',async()=>{
 const g=world(0,1,'mage',{trail:[0,24,0,0]}),{c,f,book,page,render}=g;
 await g.offer();
 const {mark,post}=render(),first=c.mobs.find(m=>m.x===mark.x&&m.y===post.y);
 assert.equal(mark.y,first.y-131);
 g.walk(first.x,first.y);
 g.kill(c.mobs.find(m=>m!==first&&m.base===first.base));assert(first.echo);
 g.clear();assert.equal(book().first,4);assert.equal(book().trail[1],26);
 while(render().post)g.clear();
 const goal=f.goal(0,1);
 book().first=goal-4;
 const trail=book().trail[1],kills=c.p.kills,xp=c.p.xp,paid=g.receipts.length;
 await g.finish();assert.equal(book().step,2);
 assert.equal(page().points,4);assert.equal(book().first,goal);
 assert.equal(book().trail[1],trail);assert.equal(c.p.kills,kills);
 assert.equal(c.p.xp-xp,c.mobs[0].xp*4+Math.round(c.xpToNextLevel(g.map.min)*.2));
 assert(g.receipts.slice(paid).every(r=>{
  const a=r.story.journal.finale.books[0];
  return a.step===2&&a.first===goal&&a.rescue[1].points===4;
 }));
 g.refresh();assert(!f.talk());assert.equal(book().step,2);
});
test('옛 계약은 그대로, 피난길 미수락과 도중 일반 토벌 완료 시 남은 보상이 없다',async()=>{
 for(const variant of ['legacy','regular','accepted','invalid']){
  const g=world(3,3,'fighter',variant==='legacy'?{patrols:false}:variant==='invalid'?{rescue:{3:{v:9}}}:{}),{c,f,book,render}=g;
  const goal=f.goal(3,3);
  if(variant==='legacy'||variant==='invalid'){
   assert(!f.talk());assert(!render().actor);
   if(variant==='legacy')assert.equal(goal,70);
  }
  if(variant==='accepted')await g.offer();
  book().last=goal-1;g.kill(c.mobs[0]);assert.equal(book().step,4);
  assert.equal(c.p.kills,1);
  if(variant==='accepted'){
   g.refresh();assert(render().actor);assert(render().post);
   while(render().post)g.clear();
   const xp=c.p.xp;
   await g.finish();assert(g.page().done);assert.equal(g.page().points,0);
   assert.equal(c.p.xp,xp);assert.equal(book().last,goal);continue;
  }
  assert(!render().actor);assert(!f.talk());
  g.refresh();assert(!render().actor);assert.equal(book().last,goal);
  if(variant==='regular'||variant==='legacy')assert(!book().rescue);
  if(variant==='invalid')assert.equal(g.page().v,9);
 }
});

test('마지막 토벌이 표식 적이면 구조 후속 작업과 보고는 유지하고 추가 점수는 주지 않는다',async()=>{
 const g=world(0,1),{c,f,book,page,render}=g;await g.offer();
 book().first=f.goal(0,1)-1;
 const {mark,post}=render(),m=c.mobs.find(m=>m.x===mark.x&&m.y===post.y);
 assert.equal(mark.y,m.y-131);
 g.kill(m);assert.equal(book().step,2);assert(page().ready);
 g.refresh();assert(render().post);assert(render().actor);
 while(render().post)g.clear();
 const before=[book().step,book().first,c.p.xp,c.p.coins,c.p.kills];
 c.immune=0;g.refresh();g.full=true;await g.finish();assert(!page().done);assert.equal(c.immune,0);
 g.full=false;await g.finish();assert(page().done);assert.equal(page().points,0);assert.equal(c.immune,1.2);
 c.immune=0;g.refresh();assert(!render().actor);assert.equal(c.immune,0);
 assert.deepEqual([book().step,book().first,c.p.xp,c.p.coins,c.p.kills],before);
});
test('미리 마친 피난길은 토벌 후 다음 거점을 열어도 출구에 한 번 보고할 수 있다',async()=>{
 const g=world(0,3),{c,f,book,page}=g;
 await g.offer();while(g.render().post)g.clear();
 book().last=f.goal(0,3)-1;g.kill(c.mobs.find(m=>m.alive));assert.equal(book().step,4);
 book().step=6;c.p.story.journal.finale.chapter=1;g.refresh();
 const before=c.p.xp;
 await g.finish();assert(page().done);assert.equal(c.p.xp,before);
 g.refresh();assert(!g.render().actor);assert(!f.talk());
});

test('피난길 미니맵은 시작 인물, 현장 목표, 마지막 보고를 따라가고 완료 즉시 사라진다',async()=>{
 for(let c=0;c<6;c++)for(const stage of [1,3]){
  const w=world(c,stage),pin=()=>w.rescue.marker(w.map);
  const verify=()=>assert(w.f.miniMarkers().some(p=>p.x===pin().x&&p.name===pin().name&&p.kind===pin().kind));
  assert.equal(pin().kind,'questNpc');assert.equal(pin().x,390);verify();
  assert.equal(w.rescue.marker({}),undefined);
  await w.offer();
  while(w.render().post){
   const point=pin();assert.equal(point.kind,'quest');assert.equal(point.x,w.render().post.x);verify();
   w.clear();
  }
  assert.equal(pin().x,w.map.width-390);assert.equal(pin().kind,'questNpc');verify();
  w.refresh();verify();await w.finish();assert.equal(pin(),undefined);
 }
});
