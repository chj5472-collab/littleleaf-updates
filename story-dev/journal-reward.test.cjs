'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
const section=(s,e)=>js.slice(js.indexOf(' function '+s+'('),js.indexOf(' function '+e+'('));
function open(q){
 const element=()=>({style:{},children:[],querySelectorAll:()=>[],append(el){this.children.push(el)}});
 const detail=element(),row=element(),pin=element(),ctx={
  detail,window:{},types:{main:'메인',side:'일반'},states:{},notice:'',
  ico:()=>'',symbol:()=>'',escape:String,number:String,reportLine:()=>'',portrait:()=>'',supplyIcon:()=>'',locationOf:()=>null,
  document:{createElement:element,createTextNode:String},
  find:s=>s==='.rewards'?row:s==='.jrpin'?(detail.innerHTML.includes('class="jrpin"')?pin:null):element(),
  q:{id:'demo',type:'main',description:'',status:'active',objectives:[],...q}
 };
 vm.runInNewContext(section('fillReward','locationOf')+section('opportunities','draw')+section('returnScroll','academyGoal')+'showDetail(q,{tracked:[],split:true})',ctx);
 return {info:detail.innerHTML,reward:row.children.flatMap(entry=>entry.children.filter(s=>typeof s==='string')).join(' ')||row.textContent,pin:pin.onclick};
}
test('수락 전 일반 의뢰에는 추적 버튼과 핸들러가 없다',()=>{
 assert.equal(open({id:'twins:1',type:'side',status:'available'}).pin,undefined);
 assert.equal(typeof open({id:'twins:1',type:'side'}).pin,'function');
});
test('승선권은 목적지와 수량을 표시하고 장비 보상은 중복 표기하지 않는다',()=>{
 for(const town of ['선택한 마을','솔바람 초소','수도 칼데온','마법도시 아르카나','청운도']){
  const itemLabel=town+'행 승선권 × 1';
  assert.equal(open({id:'windhaven:four-statues',reward:{itemLabel,items:[]}}).reward,itemLabel);
 }
 const blade=open({id:'windhaven:blade-lesson',reward:{itemLabel:'강철 사냥칼 × 1',items:['steel_hunting_knife']}});
 assert.equal(blade.reward,'steel_hunting_knife');
 assert.doesNotMatch(blade.info,/수락할 때/);
 assert.equal(open({reward:{items:[]}}).reward,'별도 보상 없음');
});
test('수락 때 지급된 튜토리얼 장비와 수확제 완료 훈장을 구분한다',()=>{
 for(const id of ['knife','gear'])assert.match(open({id,reward:{items:['iron_dagger']}}).info,/수락할 때/);
 const badge=open({id:'harvest:11',reward:{items:['보리 기사단의 훈장']}});
 assert.doesNotMatch(badge.info,/수락할 때/);
 assert.equal(badge.reward,'보리 기사단의 훈장');
});
