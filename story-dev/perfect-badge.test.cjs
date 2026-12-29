'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('직업 길 보스의 예고와 시간 막대 아래에 퍼펙트 표식을 두고 동굴로 돌아가면 위치를 복원한다',()=>{
 class Element{
  children=[];dataset={};style={};textContent='';
  setAttribute(){}
  querySelector(){return new Element()}
  append(...list){this.children.push(...list)}
 }
 const c={LeafAchievements:{defs:[]},document:{body:new Element(),createElement:()=>new Element()},
  $:()=>null,addEventListener(){},p:{map:0},MAPS:[{storyId:'cave'},{journey:{i:6}},{journey:{i:1}}],
  started:true,LeafPerfect:{status:()=>c.label},label:'◆ 퍼펙트 도전 중'};
 c.window=c;
 const file=__dirname+'/dist/events/medals.js';
 vm.runInNewContext(fs.readFileSync(file,'utf8'),c);
 const badge=c.document.body.children.find(n=>n.id==='perfect-status');
 const check=map=>{c.p.map=map;c.LeafMedals.check()};
 check(0);assert(!badge.style.top);
 check(1);assert.equal(badge.hidden,false);
 const rule=badge.style.top;
 const [,ratio,pad]=rule.match(/^calc\(50dvh - min\(100dvh, 56\.25vw\) \* ([.\d]+) \+ (\d+)px\)$/);
 for(const [w,h] of [[1280,720],[1920,1080],[1024,768],[1600,640],[390,844]]){
  const field=Math.min(h,w*9/16),end=(h-field)/2+197*field/720;
  assert(h/2-field*Number(ratio)+Number(pad)>=end+6,w+'×'+h);
 }
 c.label='퍼펙트 도전 실패';check(1);assert.equal(badge.style.top,rule);assert.equal(badge.dataset.failed,'true');
 check(0);assert(!badge.style.top);check(1);c.label='';check(2);assert(badge.hidden&&!badge.style.top);
});
