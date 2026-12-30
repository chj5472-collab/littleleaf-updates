'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const patch=require('./rules.json').find(([file,,replacement])=>file==='game.js'&&replacement.includes('Story.greet();'));
for(const [base,first,second,job,secondJob,notice] of [
 [9,3,91,'warrior','darkKnight','남은 SP 103 · 모험가 9 / 1차 3 / 2차 91'],
 [0,0,7,'archer','shadowArcher','남은 SP 7 · 모험가 0 / 1차 0 / 2차 7'],
 [0,3,0,'mage',null,'남은 SP 3 · 모험가 0 / 1차 3'],
 [0,0,0,'fighter','qigong',null],[3,0,0,null,null,'사용 가능한 스킬 포인트 3'],[0,0,0,null,null,null]
]){
 test('재접속 SP 알림 · '+(job||'모험가')+' '+[base,first,second].join('/'),()=>{
  const calls=[];
  vm.runInNewContext(patch[2],{p:{job,secondJob},skillPoints:()=>base,jobPoints:()=>first,advancementPoints:()=>second,
   msg:t=>calls.push(t),Story:{greet:()=>calls.push('greet')}});
  assert.deepEqual(calls,notice?[notice,'greet']:['greet']);
 });
}
