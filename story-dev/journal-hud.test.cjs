'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
const render=vm.runInNewContext(`(()=>{
 const hud={},summary={},ico=()=>'',symbol=()=>'',escape=String,number=String;
 const current=()=>true,board={classList:{contains:()=>false}},targetIcon=()=>'',window={};
 let previous=new Set();
 ${js.slice(js.indexOf(' const doneGoal='),js.indexOf(' function goal('))}
 ${js.slice(js.indexOf(' function goal('),js.indexOf('\n }',js.indexOf(' function goal('))+3)}
 ${js.slice(js.indexOf(' function renderHud('),js.indexOf(' function clear('))}
 return (guidance,status='active')=>{
  const objectives=['풀방울 처치','꽃송이 줍기','열매 줍기'].map(label=>({label,count:16,total:30}));
  renderHud({tracked:['leon'],quests:[{id:'leon',reportNpcId:'leon',status,objectives}],guidance},'Q');
  return hud.innerHTML;
 };
})()`);
test('active HUD displays a visible hunt tally just once',()=>{
 const html=render('풀방울 처치 · 16 / 30');
 assert.equal(html.split('풀방울 처치').length,2);
 assert.match(html,/<b>16<\/b> \/ 30/);
 assert.doesNotMatch(html,/jrguide/);
});
test('preserve navigation, hidden goals and pre-acceptance instructions',()=>{
 for(const [hint,status] of [['바람이 머무는 숲으로 이동'],['열매 줍기 · 16 / 30'],['풀방울 처치 · 16 / 30','available']]){
  assert.ok(render(hint,status).includes('<span class="jrguide">'+hint+'</span>'));
 }
});

test('ready card keeps a single report line and preserves destination details',()=>{
 const html=render('레온과 대화','ready');
 assert.match(html,/레온에게 보고 · 지금 가능/);
 assert.doesNotMatch(html,/레온과 대화/);
 assert.match(render('바람결 마을에서 레온과 대화','ready'),/바람결 마을에서 레온과 대화/);
 const trip=render('바람결 마을의 레온에게 보고 · 검게 물든 성소 입장','ready');
 assert.equal(trip.split('레온에게 보고').length,2);
 assert.match(trip,/보고 대기/);
 assert.match(trip,/검게 물든 성소 입장/);
 assert.doesNotMatch(trip,/지금 가능/);
});
