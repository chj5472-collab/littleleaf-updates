'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const src=fs.readFileSync(__dirname+'/dist/maps/harbor.js','utf8');
for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · 귀환 후에도 미라가 재출항을 안내하고 승선권을 다시 쓰지 않는다',()=>{
  const w={destinationJob:job,items:{['pass_'+job]:1}};
  const p={level:10,job:null,secondJob:null,story:{journal:{windhaven:w}}};
  const harbor=vm.runInNewContext(src+'\nLeafHarbor',{p});
  assert.equal(harbor.focus()[0],248);
  w.farewellJob=job;
  assert.match(harbor.focus()[3],/승선권/);
  delete w.items['pass_'+job];
  assert.equal(harbor.focus().length,0);
  w.passageJob=w.arrivedJob=job;
  const saved=JSON.stringify(p.story);
  assert.deepEqual([...harbor.focus()],[445,574,'talk','미라에게 다시 출항 요청하기']);
  p.job=job;assert.equal(harbor.focus()[0],445);
  p.job=job==='warrior'?'mage':'warrior';assert.equal(harbor.focus().length,0);
  assert.equal(JSON.stringify(p.story),saved);
 });
}
test('일반 항구의 다섯 번째 인자(스토리)는 출항 연출 플래그가 아니다',()=>{
 const names=[],w={destinationJob:'mage',items:{pass_mage:1}},p={x:251,story:{journal:{windhaven:w}}};
 const harbor=vm.runInNewContext(src+'\nLeafHarbor',{p,Image:class{naturalWidth=5},
  StoryMotionArt:{actor(){}},Story:{npcName(_ctx,name,x,y,color,badge){names.push([name,badge])}}});
 const g=new Proxy({},{get:(obj,key)=>obj[key]??(()=>{})});
 harbor.draw(g,0,960,0,p.story,0);
 assert.deepEqual(names,[['레온','offer'],['미라 · 출항 준비',null]]);
 w.farewellJob='mage';names.length=0;
 harbor.draw(g,0,960,0,p.story,0);
 assert.deepEqual(names,[['레온',null],['미라 · 출항 준비','report']]);
 names.length=0;harbor.draw(g,0,960,0,true);
 assert.deepEqual(names,[]);
});
