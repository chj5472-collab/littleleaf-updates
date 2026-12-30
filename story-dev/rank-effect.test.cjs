'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
test('격투가 · 굳건한 신체의 모든 랭크에서 스탯 창의 민첩 보너스는 정수다',()=>{
 const p={job:'fighter',jobSkills:{},level:30};
 const ctx=vm.createContext({p,FIGHTER_TIMINGS:{}});
 ctx.window=ctx;
 const run=s=>vm.runInContext(s,ctx);
 for(const file of ['jobs-data','gear/stomp'])run(fs.readFileSync(path.join(__dirname,'dist',file+'.js'),'utf8'));
 const def=run('JOB_SKILLS.solidBody');
 for(const secondJob of [null,'qigong','breaker','wildcard']){
  p.secondJob=secondJob;
  for(let n=1;n<=def.max;n++){
   p.jobSkills.solidBody=n;
   const bonus=run('fighterConditioning()*3');
   assert.equal(bonus,n+2);
   assert(def.desc(n).includes('민첩 +'+bonus+' '));
  }
 }
});
