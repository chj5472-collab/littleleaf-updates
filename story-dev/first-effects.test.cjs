'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const src=file=>fs.readFileSync(path.join(__dirname,'dist',file+'.js'),'utf8');
test('쌍월참 1~10랭크 · 전직 전후 설명이 실제 타격당 피해와 기절 시간에 맞는다',()=>{
 const p={job:'warrior',jobSkills:{},level:29,story:{journal:{}},x:500,y:400};
 const hits=[],ctx=vm.createContext({p,FIGHTER_TIMINGS:{},leafSound:{play(){}},
  mobs:[{alive:true,x:p.x,y:p.y}],damageMob:(m,id,dir,amount,stun)=>hits.push([amount,stun])});
 ctx.window=ctx;
 const run=s=>vm.runInContext(s,ctx);
 // In the development build Twin Moon is installed after the rank migration.
 for(const id of ['jobs-data','gear/stomp','gear/twin-moon'])run(src(id));
 const jobs=src('jobs');
 run(jobs.slice(jobs.indexOf('function hitTwinMoon('),jobs.indexOf('const crossfireStartOffset=')));
 ctx.basicPower=()=>100;
 const def=run('JOB_SKILLS.earthQuake');
 assert.equal(def.max,10);
 for(const promotion of [null,'darkKnight','paladin','bladeDancer']){
  p.secondJob=promotion;p.level=promotion?30:29;
  for(let rank=1;rank<=def.max;rank++){
   hits.length=0;p.jobSkills.earthQuake=rank;
   ctx.hitTwinMoon({dir:1},false);ctx.hitTwinMoon({dir:1},true);
   const text=def.desc(rank),[amount,stun]=hits[1];
   assert.equal(hits[0][0],amount);
   assert.equal(text.includes('푸른 달'),!promotion);
   assert.equal(Number(text.match(/공격력 ([\d.]+)%/)[1]),Math.round(amount*100)/100);
   assert.equal(Number(text.match(/([\d.]+)초 기절/)[1]),Math.round(stun*100)/100);
  }
  assert.deepEqual(hits,[[400,.45],[400,2]]);
 }
});
