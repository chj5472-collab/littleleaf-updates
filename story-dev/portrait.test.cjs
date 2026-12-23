'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {inspectPortrait}=require('./check-portrait.cjs');

test('대화창 상반신은 허리선이 아래에 닿아도 위와 양쪽에 여백이 있어야 한다',()=>{
 const alpha=Buffer.alloc(100*150);
 for(let y=3;y<150;y++)alpha.fill(255,y*100+2,y*100+98);
 assert.deepEqual(inspectPortrait(alpha,100,150).errors,[]);
 alpha[20]=alpha[6400]=alpha[8499]=255;
 const result=inspectPortrait(alpha,100,150);
 assert.equal(result.errors.length,3);
 assert.deepEqual(result.frames,[{cell:1,left:0,top:0,right:0}]);
});

test('시트 안쪽 경계도 칸마다 검사하고 비어 있는 예비 칸은 무시한다',()=>{
 const alpha=Buffer.alloc(200*200);
 alpha[50*200+99]=255;
 alpha[50*200+100]=255;
 alpha[150*200+50]=255;
 const {frames,errors}=inspectPortrait(alpha,200,200,2,2);
 assert.equal(frames.length,3);
 assert.equal(errors.length,2);
 assert.match(errors[0],/1번 칸 오른쪽/);
 assert.match(errors[1],/2번 칸 왼쪽/);
});

test('비어 있는 파일과 정사각형 칸이 아닌 시트는 검사를 통과하지 않는다',()=>{
 const alpha=Buffer.alloc(100*100);
 assert.equal(inspectPortrait(alpha,100,100).errors.length,1);
 assert.throws(()=>inspectPortrait(alpha,100,100,3,1),/균등/);
 assert.throws(()=>inspectPortrait(alpha,100,100,2,1),/정사각형/);
});
