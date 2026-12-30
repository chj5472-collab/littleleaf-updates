'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const clone=value=>JSON.parse(JSON.stringify(value));
const art=(api,time=1.7)=>{
 const rects=[],markers=[],stack=[];
 const g={fillStyle:'',globalAlpha:1,x:0,y:0,save(){stack.push([this.x,this.y,this.globalAlpha])},
  restore(){[this.x,this.y,this.globalAlpha]=stack.pop()},translate(x,y){this.x+=x;this.y+=y},
  fillRect(x,y,w,h){
   assert([x,y,w,h].every(Number.isFinite)&&w>0&&h>0);
   rects.push([x+this.x,y+this.y,w,h,this.fillStyle]);
  }};
 api.draw(g,time,(x,y,line)=>markers.push({x,y,line}));
 assert.equal(stack.length,0);assert.equal(g.globalAlpha,1);
 return {rects,markers};
};
function world(chapter=1,choice=0){
 const books=Array.from({length:chapter+1},(_,k)=>k===chapter?
  {step:4,boss:0,response:1-choice,first:45,last:50,clues:[0,1,2]}:
  {step:6,boss:1,response:choice,posted:true});
 const finale={chapter,books,version:1};
 const c={GROUND:574,started:true,activeCharacterSlot:0,MAPS:[],menuOpen:null,cam:0,
  p:{hp:55,mp:20,job:'archer',secondJob:'mechanic',level:30+5*chapter,x:2920,y:574,coins:973,xp:14,map:0,
   story:{journal:{finale}}},Story:{ids:{},control:key=>key==='talk'?'F':null,paused:false},
  loadMap(i){c.p.map=i},cameraForPlayer:()=>0,saves:0,save(){c.saves++;c.saved=clone(c.p);return true},
  hud(){},notes:[],msg(t){c.notes.push(t)},fx:[],leafSound:{play(k){c.fx.push(k)}},time:1,immune:0,maxHP:()=>100,maxMP:()=>100,mobs:[]};
 c.window=c;vm.createContext(c);
 for(const file of ['events/last-leaf','gear/expedition-shop','events/afterword','events/return-road']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c,{filename:file+'.js'});
 }
 for(let i=0;i<6;i++)for(const stage of [0,3,4]){
  const town=!stage,m={storyId:'finale_'+i+'_'+stage,finale:{chapter:i,stage},
   width:town?2220:3200,npcs:town?[400,650,850].map(x=>({x})):[]};
  c.Story.ids[m.storyId]=c.MAPS.push(m)-1;
  if(town)c.LeafExpeditionShop.install(m);
 }
 const go=(i,stage)=>{c.p.map=c.Story.ids['finale_'+i+'_'+stage]};
 go(chapter,3);
 const s=()=>c.p.story.journal.finale;
 const a=()=>s().books[chapter];
 const resume=()=>{c.p=clone(c.saved)};
 const play=(steps,commit)=>{assert(steps.length);for(const scene of steps){
  assert.equal(scene.type,'dialogue');for(const line of scene.lines){
   assert(line.line.trim());assert(['neutral','serious','happy'].includes(line.expression));
   assert(['player',c.LastLeaf.rows[chapter-1].speaker[0]].includes(line.npcId));
  }
 }commit()};
 const api=c.LeafAfterword,road=c.LeafReturnRoad;
 const arrive=()=>{assert(road.activate(play));assert(road.arriving());assert.equal(c.p.x,api.info().x)};
 return {c,go,s,a,resume,api,road,arrive,play};
}
const gifts=[
 ['아이가 준 방울','이름을 실은 종이배'],['고향의 씨앗','갓 구운 빵'],
 ['창가의 신호 끈','렌의 물통'],['형제의 명부','인장 탁본'],['작은 실내화','문틈의 메아리']
];
for(let chapter=1;chapter<=5;chapter++)for(const choice of [0,1]){
 test('memory road '+chapter+' · decision '+choice+' · clues, cancellation, reload, single aid and return',()=>{
  const {c,go,s,a,resume,api,road,arrive,play}=world(chapter,choice);
  const prior=clone(s().books[chapter-1]),initial=clone(a()),v=api.info();
  assert.deepEqual(art(api),{markers:[],rects:[]});assert.equal(api.help(chapter),null);
  assert.equal(v.choice,choice);assert.equal(v.town,chapter-1);assert.equal(v.aid,gifts[chapter-1][choice]);
  assert.equal(v.npcId,c.LastLeaf.rows[v.town].speaker[0]);
  assert.equal(c.LastLeaf.lines(v.request)[0].npcId,v.npcId);
  assert(c.LastLeaf.lines(v.thanks).length>1);
  arrive();resume();
  const town=c.MAPS[c.p.map];
  assert.equal(town.finale.chapter,chapter-1);assert.equal(town.finale.stage,0);
  for(const x of [...town.npcs.map(n=>n.x),1040,1190,1340,2070]){
   c.p.x=x;assert.equal(api.talk(play),false);
  }
  for(let step=0;step<3;step++){
   const hint=api.info();assert.equal(hint.step,step);assert(!hint.done);
   assert(town.npcs.every(n=>Math.abs(n.x-hint.x)>100));
   assert(hint.x-50>1610&&hint.x+50<1972);
   c.p.x=hint.x;
   const {markers,rects}=art(api);
   assert(rects.length>35);assert.equal(markers.length,1);assert.equal(markers[0].x,hint.x);
   assert(markers[0].line.startsWith('F · '));assert(markers[0].line.includes(hint.hint));
   c.p.x=hint.x===1680?1800:1680;
   const saved=clone(a());assert(api.talk(play));assert.deepEqual(clone(a()),saved);
   c.p.x=hint.x;
   let panel;
   assert(api.talk((steps,commit)=>{
    if(steps[0].type!=='choice')return play(steps,commit);
    panel=steps[0];commit();
   }));
   if(panel){
    assert.equal(step,1);assert.equal(panel.options.length,2);assert(panel.image.endsWith('.webp'));
    assert.equal(api.info().step,step,'Esc cannot supply a puzzle solution');
    const answer=chapter===3?0:1;
    for(const i of [1-answer,answer]){
     assert(api.talk(([entry],commit)=>{entry.select(i);commit()}));
     assert.equal(api.info().step,i===answer?step+1:step);
    }
   }
   assert.equal(api.info().step,step+1);resume();
   assert.equal(api.info().step,step+1);assert.equal(!!api.help(chapter),step===2);
  }
  assert.deepEqual(clone(s().books[chapter-1]),prior);
  const {afterword,openedRoad,...rest}=clone(a());
  assert.deepEqual(rest,initial);assert(openedRoad);assert.deepEqual(afterword,{step:3,choice});
  assert.equal(c.p.xp,14);assert.equal(c.p.coins,973);
  assert.equal(api.info().x,1340);assert(api.info().done);
  assert.equal(c.fx.filter(k=>k==='questDone').length,1);assert(!api.talk(play));
  assert(art(api).rects.length>35);assert.equal(art(api).markers.length,0);
  c.p.x=1340;assert(road.leave());assert.equal(c.MAPS[c.p.map].finale.stage,3);
  assert.equal(c.MAPS[c.p.map].finale.chapter,chapter);
  go(chapter,4);
  const keeper=()=>c.mobs[0]={alive:true,finaleBoss:true,warn:{},barrier:2};
  const m=keeper();assert.equal(road.gift(m).label,v.aid);
  assert(road.use(m));assert(m.giftUsed);assert(!road.use(m));
  const retry=keeper();assert.equal(road.gift(retry).label,v.aid);
  retry.deep=true;assert(!road.gift(retry));
  a().step=5;a().boss=1;assert(!api.info());a().step=6;
  s().ended=true;go(chapter-1,0);
  assert(art(api).rects.length>35);assert.equal(art(api).markers.length,0);assert(!api.talk(play));
 });
}
test('all towns retain distinct scenery per decision even after departing',()=>{
 const scenes=new Set();
 for(let chapter=1;chapter<=5;chapter++)for(const choice of [0,1]){
  const {api,arrive,a}=world(chapter,choice);arrive();a().afterword={step:3,choice};
  scenes.add(JSON.stringify(art(api).rects));
 }
 assert.equal(scenes.size,10);
});
test('malformed choices and incomplete stories cannot start or grant a visit',()=>{
 for(const choice of [2,'0',false,-1,{},[]]){
  const {s,api,road}=world();s().books[0].response=choice;
  assert(!api.info());assert(!api.help(1));assert(!road.info());
 }
 const {c,s,a,go,api,road,play}=world();
 const before=JSON.stringify(s());for(let i=0;i<8;i++){api.info(i);api.help(i)}
 assert.equal(JSON.stringify(s()),before,'reading the HUD never creates a receipt');
 go(0,0);c.p.x=1680;assert(!api.talk(play));assert.equal(art(api).rects.length,0);
 go(1,3);delete s().books[0].response;assert.equal(api.info().choice,null);assert(!api.help(1));
 s().books[0].response=0;
 for(const bad of [null,{step:3,choice:1},{step:3,choice:'0'},{step:4,choice:0},{step:'3',choice:0},{step:-1,choice:0}]){
  a().afterword=bad;assert.equal(api.info().step,0);assert(!api.help(1));
 }
 a().step=3;assert(!api.info());a().step=4;s().chapter=0;assert(!api.info(1));assert(!api.help(1));
 s().chapter=1;c.p.secondJob=null;assert(!api.info(1));assert(!api.help(1));
});
test('cancelling a conversation, changing slots, departure and stale commits never grant aid',()=>{
 for(const action of ['slot','hero','map','book','selection','active','clear','death','invite']){
  const {c,s,a,go,api,arrive}=world();arrive();
  const origin=a();let resolve;
  assert(api.talk((steps,commit)=>resolve=commit));assert(!origin.afterword);
  if(action==='slot')c.activeCharacterSlot=1;
  if(action==='hero')c.p=clone(c.p);
  if(action==='map')go(1,3);
  if(action==='book')s().books[1]=clone(a());
  if(action==='selection')s().books[0].response=1;
  if(action==='active')c.started=false;
  if(action==='clear')a().step=5;
  if(action==='death')c.p.hp=0;
  if(action==='invite')a().openedRoad=false;
  resolve();assert(!origin.afterword);assert(!a().afterword);assert(!api.help(1));
 }
});
test('duplicate scene completions, failed saves, interruption and a resumed return trip',()=>{
 const {c,a,api,road,arrive,play,resume}=world();arrive();
 const save=c.save;c.save=()=>false;
 assert(api.talk(play));assert(!Object.hasOwn(a(),'afterword'));
 c.save=save;let resolve;
 api.talk((steps,commit)=>resolve=commit);resolve();resolve();assert.equal(api.info().step,1);
 c.p.x=1340;assert(road.leave());resume();c.p.x=2920;arrive();assert.equal(c.p.x,api.info().x);
 assert.equal(api.info().step,1);assert(api.talk(play));assert.equal(api.info().step,2);
 c.p.x=api.info().x;c.save=()=>false;assert(api.talk(play));assert(!api.help(1));assert.equal(api.info().step,2);
 c.save=save;assert(api.talk(play));assert(api.help(1));
});

test('지나친 전갈과 도중에 닫은 전갈을 엔딩 뒤 원래 마을에서만 이어서 마친다',()=>{
 for(let chapter=1;chapter<=5;chapter++)for(const choice of [0,1]){
  const {c,go,a,s,api,road,play,resume}=world(chapter,choice);
  if(choice===1){a().afterword={choice,step:1};a().openedRoad=true}
  a().step=6;a().boss=1;s().ended=true;
  const before=clone(s().books[chapter-1]);
  assert(!api.info());assert(!road.info());assert(!road.activate(play));
  go(chapter-1,0);
  assert.equal(art(api).markers.length,1);
  const initial=api.pending(chapter);
  assert.equal(initial.step,choice);c.p.x=initial.x;
  c.save=()=>{throw Error('disk full')};
  const input=(steps,done)=>{for(const item of steps)if(item.type==='choice')item.select(0);done()};
  api.talk(input);assert.equal(api.pending(chapter).step,choice);
  c.save=()=>{c.saved=clone(c.p);return true};
  for(let i=choice;i<3;i++){
   const next=api.pending(chapter);
   assert.equal(next.step,i);c.p.x=next.x;
   assert(api.talk(input));
   if(api.pending(chapter)?.step===i)api.talk((steps,done)=>{steps[0].select(1);done()});
   resume();
  }
  assert(!api.pending(chapter));assert(!api.talk(input));
  assert.equal(api.help(chapter).aid,gifts[chapter-1][choice]);
  assert.deepEqual(clone(s().books[chapter-1]),before);
  assert.equal(a().step,6);assert.equal(a().boss,1);assert.equal(c.p.xp,14);
  go(chapter,4);c.mobs=[{alive:true,finaleBoss:true,finaleRematch:true}];
  assert.equal(road.gift(c.mobs[0]),undefined);
 }
});

test('미뤄 둔 답은 현장에서 직접 고르며 원래 단서와 보상을 바꾸지 않는다',()=>{
 for(let n=1;n<=5;n++)for(const late of [false,true])for(const chosen of [0,1]){
  const {c,s,a,api,road,arrive,go,play,resume}=world(n);
  const prior=s().books[n-1];prior.clues=[2,0,1];
  if(chosen)delete prior.response;else prior.response=null;
  const before=clone(prior),gathered=clone(a().clues),answer=a().response;
  if(late){a().boss=1;a().step=6;s().ended=true;go(n-1,0);c.p.x=1680}
  else arrive();
  const visit=()=>late?api.pending(n):api.info(n);
  assert.equal(visit().choice,null);assert.equal(art(api).markers.length,1);
  const ask=([q],done)=>{assert.equal(q.type,'choice');q.select(chosen);done();done()};
  assert(api.talk((steps,done)=>done()));assert(!a().afterword);
  const save=c.save;c.save=()=>false;assert(api.talk(ask));assert(!a().afterword);c.save=save;
  let finish;assert(api.talk(([q],done)=>{q.select(chosen);finish=done}));
  c.activeCharacterSlot=1;finish();assert(!a().afterword);c.activeCharacterSlot=0;
  assert(api.talk(ask));resume();assert.equal(visit().step,0);assert.equal(visit().choice,chosen);
  const act=(steps,done)=>steps[0].type==='choice'?(steps[0].select(n===3?0:1),done()):play(steps,done);
  for(let i=0;i<3;i++){
   assert(!api.help(n));c.p.x=visit().x;assert(api.talk(act));resume();
  }
  assert.equal(api.help(n).aid,gifts[n-1][chosen]);assert(!api.talk(act));
  assert.equal(c.p.xp,14);assert.equal(c.p.coins,973);assert.deepEqual(clone(s().books[n-1]),before);
  assert.deepEqual(clone(a().clues),gathered);assert.equal(a().response,answer);
  assert.equal(c.LastLeaf.reunion(n-1,prior.response,api.help(n)),c.LastLeaf.reunion(n-1,chosen,api.help(n)));
  assert.equal(a().step,late?6:4);assert.equal(a().boss,late?1:0);
  go(n,4);c.mobs=[{alive:true,finaleBoss:true}];assert.equal(!!road.gift(c.mobs[0]),!late);
 }
});
