'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8');
const need=l=>3200+175*(l-29);
const finished=()=>({v:1,i:3,paid:[1,1,1]});
const format=n=>n.toLocaleString('ko-KR');
function setup(c){
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?4:6,first:95+i*10,last:115+i*15,clues:[0,1,2],
  boss:i===c?0:1,patrols:true,posted:true,escort:finished(),trail:[0,105,19,135]}));
 const p={job:'mage',secondJob:'scholar',level:34+c*5,hp:250,xp:0,story:{journal:{
  finale:{version:1,chapter:c,books,ended:false},entries:{},muted:[],pins:['twins:'+c]}}};
 const g=vm.createContext({p,MAPS:[],GROUND:574,Story:{ids:{}},Windhaven:{data:{springs:{}}},xpToNextLevel:need});
 g.window=g;
 for(const name of ['last-leaf','escort','finale'])vm.runInContext(read('events/'+name),g);
 g.LeafFinale.install(g.MAPS,g.Story.ids);
 const index=k=>g.Story.ids['finale_'+c+'_'+k],field=k=>g.MAPS[index(k)];
 p.map=index(3);
 const source=read('gear/journal');
 const render=vm.runInContext('(()=>{const ico=()=>"";'+
  source.slice(source.indexOf(' const escape='),source.indexOf(' const supplies='))+
  source.slice(source.indexOf(' function preparation('),source.indexOf(' function oathPreparation('))+
  'return preparation})()',g);
 function get(){
  const before=JSON.stringify(p);
  const q=g.LeafFinale.log().find(x=>x.id==='lastleaf:'+c);
  const html=render(q);
  assert.equal(q.map,index(3));assert.equal(JSON.stringify(p),before);
  return {plan:JSON.parse(JSON.stringify(q.preparation)),html};
 }
 return {g,p,b:books[c],c,index,field,get,target:35+5*c};
}
// Independent, kill-by-kill simulator. Take the optional rewards first,
// including level-ups, then calculate each ordinary foe at the current level.
function route(w,optional,path){
 const {c,p,b,target,field}=w;
 let level=p.level,xp=p.xp,total=0;
 const trail=[...(b.trail||[0,0,0,0])];
 function gain(n){
  xp+=n;
  while(level<target&&xp>=need(level)){xp-=need(level);level++}
 }
 gain(optional);
 const legs=[];
 for(const [k,max] of path){
  const m=field(k),base=Math.ceil(need(m.min)/(b.patrols?145+14*c:58+5*c)),marks=[];
  let count=0;
  while(level<target&&count<max){
   const d=Math.max(0,level-m.min-3);
   let reward=Math.max(1,Math.round(base*Math.max(.1,1-d*.15)));
   count++;total++;trail[k]++;
   if([20,40].includes(trail[k])){marks.push(trail[k]);reward+=Math.round(need(m.min)*.2)}
   gain(reward);
   assert(total<4000,'route did not converge');
  }
  if(count)legs.push({map:w.index(k),area:m.name,mob:m.mob,count,marks});
 }
 assert.equal(level,target);
 return {kills:total,route:legs};
}
function check(w){
 const {plan,html}=w.get(),{optional,kills,shorter,tasks}=plan;
 assert.equal((html.match(/data-prep-map=/g)||[]).length,tasks.length);
 const run=via=>route(w,optional,[...via,[3,Infinity]]);
 assert.equal(kills,run([]).kills);
 let best=kills;
 const stops=k=>[0,20,40].map(n=>[k,Math.max(0,n-(w.b.trail?.[k]||0))]);
 for(const a of stops(1))for(const b of stops(2)){
  best=Math.min(best,run([a,b]).kills,run([b,a]).kills);
 }
 if(!kills)assert(!html.includes('약 0마리'));
 else assert(html.includes('약 '+format(kills)+'마리'));
 if(best===kills){assert(!shorter);assert(!html.includes('생태 조사 병행'));return plan}
 assert.equal(shorter.kills,best);assert(html.includes('생태 조사 병행 · 약 '+format(best)+'마리'));
 assert(html.includes(w.field(3).name)&&html.includes(w.field(3).mob));
 const path=shorter.route.map(({map,count,area,mob,marks})=>{
  const k=w.g.MAPS[map].finale.stage;
  assert([1,2,3].includes(k));assert(count>0);
  assert.equal(area,w.field(k).name);assert.equal(mob,w.field(k).mob);
  assert(html.includes(area+' · '+mob+' '+format(count)+'마리'),html);
  if(k!==3){
   assert(marks.length);assert(html.includes('data-prep-map="'+map+'"'));
   assert(html.includes('누적 '+marks.join('·')+'마리 보상'));
  }
  return [k,count];
 });
 assert.deepEqual(route(w,optional,path),shorter);
 return plan;
}
test('마지막 샘 · 19마리에서 시작하면 검은 잉크병 21마리로 두 번 조사 보상을 받는다',()=>{
 const w=setup(5);w.p.xp=4450;
 const result=check(w);
 assert.equal(result.left,4000);assert.equal(result.kills,103);
 assert.deepEqual(result.shorter,{kills:21,route:[{map:w.index(2),area:'거꾸로 흐르는 밤',mob:'검은 잉크병',count:21,marks:[20,40]}]});
 assert.equal(result.tasks[0].xp,1620);assert.equal(result.tasks.length,1);
 w.b.trail[2]=20;w.p.xp+=38+1620;
 assert.equal(check(w).shorter.kills,20);
 w.b.trail[2]=40;assert(!check(w).shorter);
});
for(let c=0;c<6;c++)test('원정 '+(c+1)+'장 · 지역별 일반 처치와 조사, 레벨 변경 순서, 구 저장, 표시 및 원장 보존',()=>{
 const w=setup(c),{p,b,target}=w;
 for(const patrols of [true,false]){
  b.patrols=patrols;
  for(const counts of [[0,0,0],[19,39,18],[20,19,39],[39,18,40],[41,40,39],[120,0,130],[18,114,156]]){
   b.trail=[0,...counts];
   for(const [level,xp] of [[target-2,need(target-2)-37],[target-1,0],[target-1,need(target-1)-.5]]){
    Object.assign(p,{level,xp});check(w);
   }
  }
  delete b.trail;p.level=target-2;p.xp=0;check(w);
 }
 b.patrols=true;b.trail=[0,10,1,52];
 p.level=target-2;p.xp=need(p.level)-100;
 b.posted=false;b.seals=[0,1,2];b.escort={v:1,i:2,paid:[1,1]};
 const optional=Math.round(need(target-3)*.2)+Math.round(need(target-2)*.2);
 assert.equal(check(w).optional,optional);
 p.level=target-1;p.xp=need(p.level)-optional;assert.equal(check(w).kills,0);
 b.posted=true;b.escort=finished();p.level=target-2;p.xp=0;
 const all=check(w).shorter;assert.equal(all.route.length,3);
});
test('58→59레벨 경계 · 먼저 조사한 장소와 보고 경험치에 따라 저레벨 사냥터의 처치 수가 바뀐다',()=>{
 const w=setup(5);
 w.b.trail=[0,10,39,40];w.p.level=58;w.p.xp=need(58)-370;
 // Ten kills at 37 EXP level us up. The other twenty pay 31 EXP each.
 // Starting with the ink bottle pays that reduced rate for all thirty.
 assert.equal(route(w,0,[[2,1],[1,30],[3,Infinity]]).kills,112);
 const best=check(w).shorter;
 assert.equal(best.kills,110);
 assert.deepEqual(best.route.map(x=>[x.map,x.count]),[[w.index(1),30],[w.index(2),1],[w.index(3),79]]);
 w.b.posted=false;w.b.seals=[0,1,2];
 const paid=check(w);assert.equal(paid.optional,1620);assert.equal(paid.shorter.kills,70);
});

test('해가 지는 쪽과 동행 병행, 건너뛰기, 만렙 직전 안내를 각각 계산',()=>{
 const w=setup(5);
 vm.runInContext(read('events/dusk'),w.g);
 w.p.level=58;w.p.xp=0;delete w.b.escort;w.b.trail=[0,130,0,178];
 const {plan,html}=w.get();
 assert.equal(plan.optional,4965);assert.equal(plan.dusk.xp,9930);
 assert.equal(plan.dusk.kills,175);assert.equal(plan.dusk.together,47);
 assert(html.includes('남은 6장면'));assert(html.includes('의뢰·동행까지 마치면 약 47마리'));
 assert.equal(plan.kills,302);assert.equal(plan.shorter.kills,220);
 w.p.level=59;w.p.xp=need(59)-.5;
 assert(w.get().html.includes('1개만 마쳐도 Lv. 60 달성'));
 w.b.dusk={v:1,i:6,paid:Array(6).fill(1655)};
 assert.equal(w.get().plan.dusk,undefined);
});
