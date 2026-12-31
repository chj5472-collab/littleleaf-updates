'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),cp=require('node:child_process');
const local=fs.existsSync(path.join(__dirname,'patch.py'));
const dist=process.env.LEAF_PASSAGE_DIST||path.join(__dirname,local?(fs.existsSync(path.join(__dirname,'../game/events/finale.js'))?'../game':'../../story-dev/dist'):'dist');
const edits=local?JSON.parse(cp.execFileSync('python3',[path.join(__dirname,'patch.py'),'--json'],{encoding:'utf8'})):{};
function read(file){
 let s=fs.readFileSync(local&&file==='events/passage.js'?path.join(__dirname,'passage.js'):path.join(dist,file),'utf8');
 for(const [old,next] of edits[file]||[]){
  if(s.includes(next))continue;
  assert.equal(s.split(old).length,2,file+' '+old.slice(0,32));
  s=s.replace(old,()=>next);
 }
 return s;
}
const code=Object.fromEntries(['last-leaf','springs','memory-groves','passage','finale'].map(f=>[f,new vm.Script(read('events/'+f+'.js'),{filename:f+'.js'})]));
const native=fs.existsSync(path.join(dist,'game.js'))?read('game.js'):null;
const damage=native?.slice(native.indexOf('function damageMob('),native.indexOf('function launchRock('));
const flush=()=>new Promise(r=>setImmediate(r));
function world(c=0,job='warrior',second='paladin'){
 const events=[],scenes=[],left=[],sounds=[],paint=[],facts=[];
 const g={GROUND:574,W:1280,H:720,time:0,mobs:[],cam:0,immune:0,started:true,activeCharacterSlot:0,menuOpen:null,action:null,
  p:{map:0,story:{journal:{}},level:30+c*5,hp:310,mp:230,coins:132,xp:371,kills:44,job,secondJob:second,vy:0,dir:1},
  MAPS:[],Windhaven:{data:{springs:{}}},Story:{ids:{},paused:false,control:()=> 'Space',useLocalPortal(){
   const e=g.MAPS[g.p.map].localLinks.find(q=>Math.abs(g.p.x-q.x)<140);if(!e)return false;
   g.loadMap(g.Story.ids[e.to]);g.p.x=e.arrival;return true;
  },scatter:()=>facts.push('drop'),npcName(){}},
  StoryEvents:{active:()=>false,async play(list){
   for(const s of list){if(s.type==='choice'&&g.choice!==undefined)s.select(g.choice);if(s.tag)events.push(s.tag)}
   if(g.during)g.during();
   return g.result||'complete';
  }},
  LeafPassageStory:{chapters:Array.from({length:6},(_,i)=>({title:'협력 '+i,rooms:['열린 길','돌아가는 길','마지막 방'],enemy:'심장 '+i})),
   steps(i,name,h){assert.equal(h,g.p);scenes.push(i+':'+name);return [{type:'wait',ms:1,tag:name}]},
   leave(i,name){left.push(i+':'+name)},draw(ctx,s){assert(Number.isFinite(s.x));assert.equal(s.w,2400);paint.push(s.phase)}},
  events,scenes,left,sounds,paint,facts,leafSound:{play:id=>sounds.push(id),setTheme(){}},
  StoryCamera:{left:()=>g.cam},StoryActors:{sprite(){}},drawTravelPortal(){},drawFireballBurn(){},drawMobHealth(){},
  CustomEvent:class{},dispatchEvent(){},performance,maxHP:()=>310,maxMP:()=>230,
  ctx:{fillRect(...args){assert(args.every(Number.isFinite))},fillText(line,...args){assert(!line.includes('undefined'));assert(args.every(Number.isFinite))},save(){},restore(){},translate(x,y){assert(Number.isFinite(x+y))}},
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true,hurt:0,death:0,knock:0,stun:0,t:0,seed:0}),
  save(){g.saved=JSON.stringify(g.p);return true},hud(){},msg(t){g.notice=t},
  xpToNextLevel:l=>420+l*100,gainXP:amount=>g.p.xp+=amount,
  LeafLife:{recordKill:()=>facts.push('book')},LeafFirstJob:{hit:(p,m,k,n)=>n,drain(){},roll:()=>facts.push('roll')},
  LeafJobChapters:{masteryKill:()=>facts.push('mastery')},
  cameraForPlayer:()=>Math.min(Math.max(g.p.x-g.W/2,0),g.MAPS[g.p.map].width-g.W),
  loadMap(i){
   assert(g.MAPS[i]);Object.assign(g.p,{map:i,x:220,y:574,vx:0,vy:0});g.p.story.place=g.MAPS[i].storyId;g.immune=1;
   g.LeafFinale.enter();g.cam=g.cameraForPlayer();g.save();
  },
  isPaladin:()=>false,isBreaker:()=>false,StoryLedger:{criticalHit:()=>false},monsterDeathDuration:()=>.38,
  floats:[],clearElementalStatuses(){},offerSoul(){},offerDruidFertilizer(){},invalidateDruidLinkMonster(){}
 };
 g.window=g;vm.createContext(g);
 for(const script of Object.values(code))script.runInContext(g);
 if(damage)vm.runInContext(damage,g);
 const f=g.LeafFinale,api=g.LeafPassage;
 f.install(g.MAPS,g.Story.ids);
 const arc=g.p.story.journal.finale={chapter:c,books:[],ended:false};
 for(let i=0;i<=c;i++)arc.books.push({step:i===c?0:6,first:0,last:0,boss:0,clues:[]});
 const go=id=>g.loadMap(g.Story.ids[id]);
 const book=()=>g.p.story.journal.finale.books[c];
 const page=()=>book().passage;
 const tick=async(dt=.05)=>{g.time+=dt;f.tick(dt);await flush()};
 const restart=()=>{const saved=JSON.parse(g.saved);g.p=saved;g.p.map=0;f.restore();g.loadMap(g.p.map)};
 const enter=async()=>{
  go('finale_'+c+'_0');g.p.x=650;assert(f.talk());await flush();
  assert.equal(page().status,'new');assert.equal(book().step,1);
  go('finale_'+c+'_1');book().first=f.goal(c,1)-1;
  const mob=g.mobs[0];mob.alive=false;f.killed(mob);g.facts.length=0;
  assert.equal(book().step,2);assert.equal(f.log().at(-1).region,'협력 '+c);
  g.p.x=g.MAPS[g.p.map].width-150;assert(f.portal());assert.equal(g.MAPS[g.p.map].storyId,'passage_'+c);
  await tick();await tick();assert.equal(api.state().phase,'battle');
 };
 const hit=(m,n,kind='basic')=>{
  if(damage)g.damageMob(m,kind,1,n,0,false);
  else if(m.alive){m.hp=Math.max(0,m.hp-f.absorb(m,n));if(!m.hp){m.alive=false;f.killed(m)}}
 };
 const win=async()=>{
  const m=g.mobs.find(e=>e.chief);assert(m?.alive);hit(m,m.maxHP*3);
  assert(m.paid);f.killed(m);
  assert(g.mobs.every(e=>!e.alive));await tick(.91);
 };
 go('finale_'+c+'_0');
 return {g,api,f,book,page,tick,restart,go,enter,win,hit};
}
test('All six passages, three rooms with real target deaths, loading, script handoffs and no double progress',async()=>{
 for(let c=0;c<6;c++){
  const {g,f,api,enter,book,page,tick,restart,win,go}=world(c);
  assert.equal(g.MAPS.length,42);assert.equal(new Set(g.MAPS.map(m=>m.storyId)).size,42);
  assert(g.MAPS.slice(30,36).every(m=>m.finale.grove));
  await enter();
  const m=g.MAPS[g.p.map];assert.equal(m.platforms.length,12);assert.equal(m.traversal.climbs.length,6);
  for(const b of m.platforms){
   assert(b.x>0&&b.x+b.w<m.width);
   if(b.y<420)assert(m.platforms.some(l=>l.y>b.y&&l.y-b.y<=115&&Math.min(l.x+l.w,b.x+b.w)-Math.max(l.x,b.x)>=99));
  }
  const before=JSON.stringify([g.p.kills,g.p.coins,g.p.xp,book().first,book().last,book().trail]);
  for(let n=1;n<=3;n++){
   for(let k=0;k<3;k++){
    const s=api.state();assert.equal(s.room,n);assert.equal(s.wave,k);assert.equal(s.phase,'battle');
    if(n===3&&k===2)assert.equal(s.target.name,'심장 '+c);
    assert(g.mobs.every(q=>q.foe>=c*3&&q.foe<c*3+3&&!q.boss&&!q.finaleBoss&&!q.echo&&q.hp>0));
    const goal=g.mobs[0];assert(goal.chief);
    assert(goal.y===574||m.platforms.some(b=>b.y===goal.y&&goal.x>b.x&&goal.x<b.x+b.w));
    g.p.x=goal.x;g.p.y=574;g.cam=g.cameraForPlayer();
    if(k===1){restart();await tick();assert.equal(api.state().wave,1);assert.equal(api.state().phase,'battle')}
    const enemy=g.mobs[0];g.immune=0;g.p.x=enemy.x;g.p.y=enemy.y;
    f.strike(enemy,2.1);assert(enemy.warn?.zones?.length);
    for(const w of [960,1280,1920]){g.W=w;f.draw();f.drawEnemy(enemy)}
    const dz=enemy.warn.zones[0];g.p.x=dz.x;g.p.y=dz.y;assert(f.strike(enemy,2.1));
    g.p.y=574;g.p.x=enemy.home;await win();
   }
   if(n<3){
    assert.equal(api.state().phase,'clear');
    if(n===1)restart();
    assert.equal(api.state().phase,'clear');
    assert.match(f.log().at(-1).description,/지상으로 내려와 오른쪽 끝으로/);
    assert.equal(f.log().at(-1).objectives[0].label,'오른쪽 다음 방으로');
    g.p.x=n*2400-83;await tick();assert.equal(api.state().room,n+1);await tick();await tick();
   }
  }
  assert.equal(page().status,'done');assert.equal(book().step,2);assert.equal(book().clues.length,0);
  assert.deepEqual(g.events,['brief','room1','room2','room3','finish']);
  assert.equal(before,JSON.stringify([g.p.kills,g.p.coins,g.p.xp,book().first,book().last,book().trail]));
  assert.deepEqual(g.facts,[]);restart();assert.equal(api.state().phase,'done');assert(!g.mobs.length);
  g.p.x=m.width-150;assert(f.portal());assert.equal(g.MAPS[g.p.map].storyId,'finale_'+c+'_2');
  assert.equal(api.state(),undefined);assert(f.log().at(-1).region===g.LastLeaf.rows[c].places[2]);
  book().step=5;book().boss=1;go('finale_'+c+'_0');g.p.x=650;assert(f.talk());await flush();
  assert.equal(book().step,6);assert.equal(g.events.at(-1),'report');assert.deepEqual(g.scenes,g.left);
 }
});
test('No hidden skill requirement in any of the thirteen paths. A missing hotkey never changes the action bar',async()=>{
 const jobs={warrior:['darkKnight','paladin','bladeDancer'],mage:['elementalMaster','druid','scholar','yokai'],
  archer:['shadowArcher','heavyArcher','mechanic'],fighter:['qigong','wildcard','breaker']};
 for(const [job,list] of Object.entries(jobs))for(const second of list){
  const {g,f,api,enter,win,tick}=world(0,job,second);
  g.p.jobSkills={};g.bindings={basic:'KeyX'};g.advancementSkills=()=>[];
  await enter();const q=api.state(),m=g.mobs[0];
  Object.assign(g.p,q.pad);await tick(.2);
  assert(api.state().surge>0);assert(f.absorb(m,100)>100);await win();
  assert.deepEqual(g.p.jobSkills,{});assert.deepEqual(g.bindings,{basic:'KeyX'});
 }
});
test('Return to town, re-enter, registered spring revival, walk back and resume the saved formation',async()=>{
 const {g,f,api,enter,win,book,page,tick,go}=world(0);
 const town=g.MAPS[g.Story.ids.finale_0_0];
 const spring=town.spring;
 g.p.story.springs={last:spring.id,active:{[spring.id]:true}};
 await enter();await win();assert.equal(page().wave,1);
 g.choice=0;assert(f.talk());await flush();assert.equal(g.p.map,g.Story.ids.finale_0_0);
 g.p.x=650;assert(f.talk());await flush();await tick();assert.equal(api.state().wave,1);
 g.p.hp=0;assert(g.LeafSprings.revive());assert.equal(g.p.x,spring.x);assert.equal(g.p.hp,310);assert.equal(g.p.map,g.Story.ids.finale_0_0);
 g.p.x=650;assert(f.talk());await flush();await tick();
 g.p.x=150;assert(f.portal());assert.equal(g.p.map,g.Story.ids.finale_0_1);
 g.p.x=g.MAPS[g.p.map].width-150;assert(f.portal());await tick();assert.equal(api.state().wave,1);
 g.p.x=7200-150;assert(f.portal());await tick();assert.equal(g.p.map,g.Story.ids.passage_0);assert(g.p.x<2400);
 g.p.x=750;g.p.y=574;g.choice=undefined;g.result='skip';assert(f.talk());await flush();
 assert.equal(page().status,'open');assert.equal(g.p.map,g.Story.ids.passage_0);
 g.choice=1;g.result='complete';assert(f.talk());await flush();
 assert.equal(page().status,'skip');assert.equal(book().step,2);assert.equal(g.p.map,g.Story.ids.finale_0_2);
 go('finale_0_1');g.p.x=g.MAPS[g.p.map].width-150;assert(f.portal());assert.equal(g.p.map,g.Story.ids.finale_0_2);
});
test('Missing, future, malformed or already investigated records never block existing fields',async()=>{
 for(const v of [null,undefined,{},'invalid',{v:2,room:1,wave:0,seen:false,status:'open'},{v:1,room:9,wave:2,seen:true,status:'open'}]){
  const {g,book,f,go}=world();
  Object.assign(book(),{step:2,patrols:true,passage:v});
  go('finale_0_1');g.p.x=g.MAPS[g.p.map].width-150;assert(f.portal());assert.equal(g.p.map,g.Story.ids.finale_0_2);
  go('passage_0');assert(!g.mobs.length);assert(f.portal());assert.equal(g.p.map,g.Story.ids.finale_0_0);
 }
 const {g,f,enter,book,go}=world();await enter();book().clues=[0];
 go('finale_0_1');g.p.x=g.MAPS[g.p.map].width-150;assert(f.portal());assert.equal(g.p.map,g.Story.ids.finale_0_2);
});
test('Stale scene commits, stale deaths, paused input, helper damage and invulnerability are isolated',async()=>{
 const {g,api,enter,f,tick,win,hit,page}=world(3);
 await enter();const stale=g.mobs[0],later=g.mobs[1];
 hit(later,later.maxHP*3,'burn');assert.equal(page().wave,0);assert(!later.alive);
 stale.cd=0;g.p.x=stale.x;f.strike(stale,.1);assert(stale.warn);
 const target=stale.warn.zones[0];Object.assign(g.p,{x:target.x,y:target.y});
 g.immune=1;assert(!f.strike(stale,2));
 g.p.y=574;g.menuOpen='bag';await tick(.6);assert.equal(page().wave,0);assert.equal(stale.cd,3.1);
 g.menuOpen=null;await win();f.killed(stale);assert.equal(page().wave,1);await win();await win();
 g.p.x=2350;await tick();g.during=()=>g.activeCharacterSlot++;
 await tick();assert.equal(api.state(),undefined);assert.equal(page().seen,false);
});

test('After the credits skipped chapters and saves from earlier builds may earn the lost memory without replaying quest rewards',async()=>{
 for(let c=0;c<6;c++){
  const {g,f,api,book,page,tick,restart,win}=world(c);
  const ledger=g.p.story.journal.finale;ledger.chapter=5;
  Object.assign(book(),{step:6,boss:1,best:54,posted:true,clues:[0,1,2]});
  if(c%2)book().passage={v:1,status:'skip',room:2,wave:1,seen:true};
  assert.equal(api.recover(c),false);
  ledger.ended=true;g.p.level=60;
  assert.equal(api.recover(-1),false);assert.equal(api.recover(7),false);
  assert.equal(api.recover(c),true);assert.equal(api.recover(c),false);
  assert.equal(page().returned,true);
  await tick();await tick();const start=api.state();
  assert.equal(start.room,c%2?2:1);assert.equal(start.wave,c%2?1:0);assert.equal(start.phase,'battle');
  await win();const old=page().wave;
  g.p.y=574;assert(f.talk());await flush();
  assert.equal(g.p.map,g.Story.ids['finale_'+c+'_0']);
  assert.equal(api.recover(c),true);restart();await tick();
  assert.equal(api.state().wave,old);
  let turns=0;
  while(page().status!=='done'&&++turns<20){
   const v=api.state();
   if(v.phase==='battle')await win();
   else if(v.phase==='clear'){g.p.x=v.room*2400-83;await tick()}
   else await tick();
  }
  assert.equal(page().status,'done');
  assert.equal(g.p.story.journal.finale.ended,true);
  assert.deepEqual([book().step,book().best,book().posted,g.p.coins,g.p.xp,g.p.kills],[6,54,true,132,371,44]);
  restart();assert.equal(api.state().phase,'done');g.p.x=7050;
  assert(f.portal());assert.equal(g.p.map,g.Story.ids['finale_'+c+'_0']);
  assert.equal(api.recover(c),false);
 }
});

test('발자국 경고는 그려진 높이만 맞고 발판 아래로 통과한 뒤에는 피할 수 있다',async()=>{
 const {g,enter,f}=world(5);
 await enter();const m=g.mobs[0];m.cd=0;
 Object.assign(g.p,{x:m.x,y:m.y});f.strike(m,.05);assert(m.warn);
 const w=JSON.parse(JSON.stringify(m.warn)),v={...w.zones[0],y:460,h:72};
 g.immune=0;
 for(const [height,hit] of [[460,true],[389,true],[388,false],[461,false],[492,false],[574,false]]){
  m.warn={...w,t:.001,zones:[v]};
  Object.assign(g.p,{x:v.x,y:height});assert.equal(f.strike(m,.05),hit,'feet '+height);
 }
});

test('Every chapter can cooperate on real shelves, recover a field action, and secure the last hit',async()=>{
 for(let c=0;c<6;c++){
  const {g,api,f,tick,win,enter,page,restart,hit,go}=world(c);
  await enter();const map=g.p.map,patrolKills=g.p.kills;
  assert(f.portal());assert.equal(g.p.map,map);
  for(let n=1;n<=3;n++){
   await win();
   const old=g.mobs[0];g.p.x=2400*(n-1)+1060;
   assert(f.talk());assert.equal(api.state().phase,'guide');
   assert.equal(g.mobs.length,0);f.killed(old);assert.equal(page().wave,1);
   for(let i=0;i<=n;i++){
    restart();const q=api.state().guide;
    assert.equal(q.i,i);assert.equal(q.total,n+1);
    if(q.y!==574)assert(g.MAPS[map].platforms.some(b=>b.y===q.y&&b.x+75<=q.x&&b.x+b.w-75>=q.x));
    Object.assign(g.p,{x:q.x,y:q.y,dir:q.dir,vx:0,vy:0});f.draw();
    if(c===0){
     await tick();assert.equal(api.state().guide.i,i);
     g.p.y=q.y-22;g.p.vy=3;await tick();g.p.vy=0;g.p.y=q.y;await tick();
    }else if(c===1||c===2){
     if(c===2){g.p.dir=-q.dir;assert(f.talk());assert.equal(api.state().guide.i,i);g.p.dir=q.dir}
     assert(f.talk());if(c===2){f.draw();await tick(.5)}
    }else if(c===3||c===4){
     if(c===3){g.p.dir=-q.dir;await tick(1);assert.equal(api.state().guide.i,i);g.p.dir=q.dir}
     await tick(.1);f.draw();await tick(.81);
    }else{
     await tick();assert(api.state().guide.echo);f.draw();
     g.p.x+=105;await tick();
    }
   }
   assert.equal(page().teamwork,(1<<n)-1);assert.equal(page().guiding,undefined);
   assert.equal(page().wave,2);g.p.y=574;await tick(.6);
   const {pad,secondPad}=api.state();
   assert(pad&&secondPad);assert.notEqual(secondPad.y,pad.y);
   const upper=pad.y<574?pad:secondPad;
   assert(g.MAPS[map].platforms.some(k=>k.y===upper.y&&k.x<=upper.x-60&&k.x+k.w>=upper.x+60));
   assert.equal(Math.max(pad.y,secondPad.y),574);
   g.save();restart();await tick();assert.deepEqual(api.state().secondPad,secondPad);
   Object.assign(g.p,secondPad);await tick(.16);
   assert.equal(api.state().surge,8);assert.equal(api.state().pad,null);assert.equal(api.state().secondPad,null);
   Object.assign(g.p,pad);await tick(.23);assert(api.state().surge<8);
   await tick(8.1);await tick(.25);assert.equal(api.state().surge,0);
   g.p.y=574;
   if(n!==3){
    await win();g.p.x=n*2400-84;await tick();await tick();await tick();
   }else{
    const boss=g.mobs[0];hit(boss,boss.maxHP*2);g.choice=1;
    assert.equal(api.state().phase,'finish');assert(f.talk());await flush();
    assert.equal(page().status,'open');assert.equal(g.p.map,map);
    go('finale_'+c+'_0');g.p.x=650;assert(f.talk());await flush();
    assert.equal(g.p.map,map);await tick();assert.equal(page().status,'done');
    assert.equal(g.events.filter(x=>x==='finish').length,1);
   }
  }
  assert.deepEqual(g.facts,[]);assert.equal(g.p.kills,patrolKills);
 }
});
test('An abandoned or malformed guide restarts only the outstanding formation',async()=>{
 const {g,api,f,enter,win,tick,restart,page}=world(1);
 await enter();await win();g.p.x=1060;assert(f.talk());g.p.x=520;g.choice=1;
 assert(f.talk());await flush();await tick(.6);
 assert.equal(api.state().phase,'battle');assert.equal(page().wave,1);
 assert.equal(page().guiding,undefined);
 for(const i of [-1,2,1.1,'0',null]){
  page().guiding={v:1,n:1,c:1,i};g.save();restart();await tick();
  assert.equal(api.state().phase,'battle');assert.equal(page().wave,1);
 }
});
test('Edda holds the telegraphed facing through a cancelled strike',async()=>{
 const {g,api,f,tick,enter}=world(3);await enter();
 const m=g.mobs[0];m.cd=0;g.p.x=m.x+50;f.strike(m,.1);
 assert.equal(m.warn.dir,1);
 Object.assign(g.p,api.state().pad);await tick(.18);assert.equal(m.warn,null);
 g.p.x=m.x+28;assert.equal(f.absorb(m,100),142);
 g.p.x=m.x-28;assert(Math.abs(f.absorb(m,100)-191.7)<.001);
 await tick(8.1);assert.equal(f.absorb(m,100),100);
});

test('Second formation shows both choices, rebound key and direction even after support; attacks still take precedence',async()=>{
 const {g,api,f,enter,win,tick,page}=world(0);
 await enter();await win();g.Story.control=()=> 'G';await tick(5.5);
 const lines=[];g.ctx.fillText=t=>lines.push(t);
 const shown=()=>{lines.length=0;f.draw();return lines.join(' / ')};
 g.p.x=300;assert.match(shown(),/전투 또는 → 지상 물꼬 돌리기 · G/);
 assert.match(f.log().at(-1).objectives[0].label,/전투 또는 물꼬 돌리기/);
 Object.assign(g.p,api.state().pad);await tick(.2);assert(api.state().surge>0);
 g.p.x=1500;assert.match(shown(),/전투 또는 ← 지상 물꼬 돌리기 · G/);
 g.p.x=1060;g.p.y=395;assert.match(shown(),/전투 또는 ↓ 지상 물꼬 돌리기 · G/);
 assert(f.talk());assert.equal(api.state().phase,'battle');
 g.p.y=574;await win();assert.equal(page().wave,2);assert.equal(api.state().secondPad,null);
});
test('Only the current room can add a second support spot, including old and malformed records',async()=>{
 const {g,api,enter,win,page,restart,tick}=world(1);
 await enter();await win();await win();
 for(const v of [undefined,2,4,6,-1,9,1.25,'1',null,1,7]){
  page().teamwork=v;g.save();restart();await tick();
  assert.equal(!!api.state().secondPad,v===1||v===7);
 }
});
test('Guide exit warns on save failure and keeps return separate from skip',async()=>{
 const {g,api,f,enter,win,page}=world(0);
 await enter();await win();g.p.x=1060;g.save=()=>false;assert(f.talk());
 assert.equal(api.state().phase,'guide');g.p.x=520;
 let item;
 g.StoryEvents.play=async steps=>{item=steps.find(x=>x.type==='choice');if(g.choice!=null)item.select(g.choice);return 'complete'};
 assert(f.talk());await flush();
 assert.match(item.prompt,/저장 실패/);assert.match(item.prompt,/엔딩 후/);
 assert.deepEqual([...item.options],['거점에서 정비하기','전투로 돌아가기','협력 던전 건너뛰기']);
 assert.equal(api.state().phase,'guide');assert.equal(page().status,'open');
 g.choice=2;assert(f.talk());await flush();assert.equal(page().status,'skip');
});
test('Leon enters opposite the hero for the dawn camp report only and leaves on interruption',async()=>{
 for(const x of [640,660]){
  const {g,f,book}=world(4);Object.assign(book(),{step:5,boss:1,response:0});g.p.x=x;
  g.Windhaven.fieldSpring=()=>{};g.LeafSprings={...g.LeafSprings,draw(){}};
  g.LeafGateCast={draw(){}};
  const visits=[];g.StoryActors.sprite=(name,at,dir)=>{if(name==='레온')visits.push([at,dir])};
  g.StoryEvents.active=()=>true;
  let actors,finish;
  g.StoryEvents.play=steps=>{actors=steps.filter(s=>s.type==='actor');return new Promise(r=>finish=r)};
  assert(f.talk());assert.equal(actors.length,2);f.draw();assert.equal(visits.length,0);
  actors[0].update(.45);f.draw();actors[0].update(1);f.draw();
  assert.equal(visits.length,2);const [arrive,stop]=visits;
  assert(Math.abs(arrive[0]-650)>Math.abs(stop[0]-650));assert((stop[0]-650)*(x-650)<0);
  assert.equal(stop[1],Math.sign(x-650));
  if(x===660){actors[1].update(1);f.draw();assert.equal(visits.length,2)}
  finish('cancel');await flush();f.draw();assert.equal(visits.length,2);assert.equal(book().step,5);
 }
});

test('Actual passage fields expose support, choice, active objectives and warnings only while relevant',async()=>{
 for(let c=0;c<6;c++){
  const {g,api,f,tick,win,enter}=world(c);
  const seen=()=>{const list=[];f.combatCues((...a)=>list.push(a));return list};
  assert.deepEqual(seen(),[]);await enter();
  const pad=api.state().pad;
  assert(seen().some(z=>z[0]===pad.x&&z[1]===pad.y&&z[2]===62));
  Object.assign(g.p,pad);await tick(.16);assert(!seen().some(z=>z[2]===62));
  g.p.y=574;await win();g.p.x=1060;
  const enemy=g.mobs[0];enemy.warn={zones:[{x:1280,y:574,r:73,h:85}]};
  const danger=seen();assert.deepEqual(danger[0],[1280,574,73,60]);
  assert(danger.some(t=>t[0]===1060&&t[3]===132));
  assert(f.talk());const guide=api.state().guide;
  assert.deepEqual(seen()[0],[guide.x,guide.y,78,131]);assert(!seen().some(t=>t[2]===73));
  g.activeCharacterSlot++;assert.deepEqual(seen(),[]);
 }
});

test('협력 던전의 궁극기 수련과 보고는 실제 출구만 안내한다',async()=>{
 for(const c of [4,5]){
  const {g,f,enter,book,page,go}=world(c,'mage','druid');
  await enter();
  vm.runInContext(read('events/job-chapters.js'),g);
  const m=g.MAPS[g.p.map],at=i=>g.MAPS[g.Story.ids['finale_'+c+'_'+i]];
  const check=(target,x,to)=>{
   const name=f.nextStop(target),gate=f.nextGate(name);
   assert.equal(name,to.name);assert.equal(gate?.x,x);assert.equal(gate.to,to.storyId);
  };
  const j=g.p.story.journal;
  j.mastery={druidWorldTree:19};
  const before=JSON.stringify(g.p);
  const active=g.LeafJobChapters.log().find(q=>q.id==='mastery:druidWorldTree');
  assert.match(active.fieldNote,/협력 던전/);assert(active.description.includes(active.fieldNote));
  check(g.MAPS[active.map],150,at(1));
  assert.equal(f.nextStop(at(2)),undefined);assert.equal(f.nextGate(at(2).name),undefined);
  assert.equal(f.nextStop(at(4)),undefined);assert.equal(JSON.stringify(g.p),before);
  j.mastery.druidWorldTree=20;
  const ready=g.LeafJobChapters.log().find(q=>q.id==='mastery:druidWorldTree');
  assert.equal(ready.status,'ready');assert.equal(ready.fieldNote,undefined);
  check(g.MAPS[ready.map],150,at(1));g.p.x=150;assert(f.portal());assert.equal(g.MAPS[g.p.map],at(1));
  Object.assign(page(),{status:'done',room:3,wave:3,seen:true});
  go(m.storyId);check(at(2),m.width-150,at(2));check(at(4),m.width-150,at(2));
  g.p.x=m.width-150;assert(f.portal());assert.equal(g.MAPS[g.p.map],at(2));
  j.finale.ended=true;Object.assign(book(),{step:6,boss:1});page().returned=true;
  go(m.storyId);check(at(2),m.width-150,at(0));
  g.p.x=m.width-150;assert(f.portal());assert.equal(g.MAPS[g.p.map],at(0));
 }
});

test('the journal keeps the first practical lesson when the next objective becomes a passage',async()=>{
 const {g,f,go,book}=world();
 g.p.x=650;assert(f.talk());await flush();go('finale_0_1');
 book().first=f.goal(0,1)-1;const foe=g.mobs[0];foe.alive=false;f.killed(foe);
 assert.equal(book().step,2);
 const next=f.log().at(-1);
 assert.match(next.description,/마지막으로 통과한 곳/);
 g.LeafPractice={hint:()=>({heading:'R · 홀리 소드',detail:'정면을 베어요',reward:'혼합 물약 8개'})};
 const active=f.log().at(-1);
 assert.equal(active.map,next.map);assert.deepEqual(active.objectives,next.objectives);
 assert(active.description.startsWith(next.description));assert.match(active.description,/첫 실전 · R · 홀리 소드/);
 assert.equal(active.description.split('혼합 물약 8개').length,2);
 g.LeafPractice.hint=()=>undefined;
 assert.equal(f.log().at(-1).description,next.description);
});
