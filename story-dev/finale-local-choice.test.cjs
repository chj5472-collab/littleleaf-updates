'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),vm=require('node:vm'),fs=require('node:fs');
const need=level=>3200+175*(level-29);
const paid=(i,xp)=>({v:1,i,paid:Array(i).fill(xp)});
function expedition(c){
 const books=Array.from({length:c+1},(_,i)=>({step:i===c?4:6,first:95+i*10,last:115+i*15,boss:i===c?0:1,
  clues:[0,1,2],posted:i!==c,patrols:true,trail:[0,113,0,176]}));
 const a=books[c],journal={finale:{version:1,chapter:c,books},muted:[],pins:['twins:'+c]};
 const target=35+c*5,level=target-2;
 const p={job:'fighter',secondJob:'qigong',level,xp:0,hp:300,x:2500,y:574,story:{journal}};
 const g=vm.createContext({p,MAPS:[],GROUND:574,Story:{ids:{}},Windhaven:{data:{springs:{}}},xpToNextLevel:need});
 g.window=g;
 for(const key of ['last-leaf','escort','dusk','finale'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+key+'.js','utf8'),g);
 g.LeafFinale.install(g.MAPS,g.Story.ids);
 const field=g.Story.ids['finale_'+c+'_3'];
 p.map=field;
 const plan=()=>{
  const before=JSON.stringify(p),q=g.LeafFinale.log().at(-1);
  assert.equal(JSON.stringify(p),before);assert.equal(q.map,p.level>=target?g.Story.ids['finale_'+c+'_4']:field);
  return JSON.parse(JSON.stringify(q.preparation||null));
 };
 return {p,g,a,journal,plan,target,level};
}
test('마른 수문 · 단서 한 곳과 동행 한 구간의 경험치를 남은 총보상과 구별',()=>{
 const {p,a,plan,journal}=expedition(0);
 Object.assign(p,{level:34,xp:need(34)-500});
 const q=plan(),rewards=q.tasks.map(t=>[t.unit,t.nextXP,t.totalXP]);
 assert.deepEqual(rewards,[['단서',559,2422],['구간',780,2340],['조사',745,1490]]);
 assert.equal(q.left,500);assert.equal(q.huntOnly,19);
 assert.deepEqual(q.local,{escort:1,dusk:0,kills:0,xp:780,label:'기록 속 아이 1구간'});
 a.seals=[0,1,2];
 const report=plan().tasks.find(t=>t.unit==='보고');
 assert.equal(report.nextXP,745);assert.equal(report.totalXP,745);
 journal.muted.push('lastleaf:post:0');
 assert(!plan().tasks.some(t=>t.unit==='보고'));
 a.escort=paid(3,780);assert.equal(plan().local,undefined);
 assert.equal(plan().kills,plan().huntOnly);
});
test('첫 수호자 · 사냥만, 같은 사냥터 동행, 주민 보고까지 포함한 사냥 수가 다르다',()=>{
 const {p,a,plan}=expedition(0);
 p.xp=704.5;
 const q=plan();assert.equal(q.left,7270.5);
 assert.equal(q.huntOnly,270);assert.equal(q.local.kills,183);
 assert.equal(q.optional,4762);assert.equal(q.kills,93);
 assert.equal(q.shorter.kills,40);
 // One more ordinary kill grants the survey. A detour with no saving is unnecessary.
 p.level=34;p.xp=need(34)-805;a.trail[3]=19;a.escort=paid(2,780);
 const tie=plan();assert.equal(tie.huntOnly,1);assert.equal(tie.local,undefined);
});
test('첫 잎의 다리 · 검은 잎 여섯 장면과 동행 한 구간만으로 만렙 도달',()=>{
 const {p,g,a,plan}=expedition(5);
 p.xp=5175.5;
 const q=plan();
 assert.equal(q.left,11549.5);assert.equal(q.huntOnly,297);
 assert.deepEqual(q.local,{dusk:6,escort:1,xp:11549.5,kills:0,label:'검은 잎 6장면 + 기록 속 아이 1구간'});
 assert.equal(q.dusk.kills,42);assert.equal(q.kills,34);
 // Reloaded receipts must reduce the remaining count without changing the chosen map.
 a.dusk=paid(5,1655);a.escort=paid(2,1655);
 const v=plan();assert.equal(v.local.dusk,1);assert.equal(v.local.escort,1);
 assert.equal(v.local.xp,3310);assert.equal(v.local.kills,212);
 a.dusk=paid(6,1655);a.escort=paid(3,1655);assert(!plan().local);
 a.dusk=undefined;a.escort=undefined;p.level=59;p.xp=need(59)-2000;
 assert.equal(plan().local.label,'검은 잎 2장면');
 p.x=g.LeafEscort.marker(g.MAPS[p.map]).x;
 assert.equal(plan().local.label,'기록 속 아이 2구간');
});
test('만렙 직전 · 58레벨에서 시작해 두 번 성장할 때도 다음 지급과 남은 합계에 한도 적용',()=>{
 const {p,plan}=expedition(5);
 p.xp=need(58)-1;
 const q=plan(),d=q.tasks.find(t=>t.unit==='장면');
 assert.equal(q.left,8451);assert.equal(d.nextXP,1655);assert.equal(d.totalXP,8451);
 assert.equal(q.local.xp,8451);assert.equal(q.local.dusk,6);assert.equal(q.local.escort,0);
 Object.assign(p,{level:59,xp:need(59)-.5});
 const capped=plan();
 assert.equal(capped.local.xp,.5);assert.equal(capped.local.kills,0);
 for(const t of capped.tasks){assert.equal(t.nextXP,.5);assert.equal(t.totalXP,.5)}
 p.level=60;p.xp=0;assert.equal(plan(),null);
});
test('여섯 지역 · 구 저장과 새 의뢰 모두 한 마리씩 계산한 최소 처치·활동 수와 일치',()=>{
 for(let c=0;c<6;c++){
  const {p,a,level,target,plan}=expedition(c),unit=Math.round(need(level)*.2);
  for(const patrols of [true,false])for(const n of [0,19,20,39,40,131]){
   a.patrols=patrols;a.trail[3]=n;
   const rate=Math.ceil(need(level)/(patrols?145+14*c:58+5*c));
   for(const cleared of [0,2,3]){
    a.escort=paid(cleared,unit);
    if(c===5)a.dusk=paid(cleared*2,unit);
    for(const gap of [.5,unit+.5,need(target-1)+1]){
     p.level=gap>need(target-1)?level:target-1;
     p.xp=need(p.level)+(p.level===level?need(target-1):0)-gap;
     const q=plan(),options=[];
     for(let e=0;e<=3-cleared;e++)for(let d=0;d<=(c===5?6-cleared*2:0);d++){
      let xp=(d+e)*unit,kills=0;
      while(xp<gap){kills++;xp+=rate;if([20,40].includes(n+kills))xp+=unit}
      options.push({kills,activities:d+e});
     }
     assert.equal(q.huntOnly,options[0].kills);
     const best=options.sort((a,b)=>a.kills-b.kills||a.activities-b.activities)[0];
     assert.equal(q.local?.kills??q.huntOnly,best.kills);
     assert.equal(q.local?q.local.escort+q.local.dusk:0,best.activities);
    }
   }
  }
 }
});
