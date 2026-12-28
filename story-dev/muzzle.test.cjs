'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const source=require('./rules.json').find(row=>row[2].startsWith('function leafMuzzleTarget('))[2].split('function heavyProjectileDamage')[0];
for(const [job,kind] of [['mage','lightning'],['mage','fireball'],['archer','arrow'],['archer','piercing']]){
 test(job+' '+kind+' bridges the first frame only, including an enemy at the player center',()=>{
  const p={job,x:500},mobs=[],find=vm.runInNewContext(source+';leafMuzzleTarget',{p,mobs});
  for(const dir of [1,-1]){
   const shot={kind,dir,y:540,trail:[{}],hits:new Set()},at=500+dir*40;
   const same={x:500,y:574,alive:true},near={...same,x:500+dir*17};
   mobs.splice(0,mobs.length,{...same,x:500-dir},{...same,y:462},{...same,alive:false},{...same,x:500+dir*180},near,same);
   assert.equal(find(shot,at),same);
   shot.hits.add(same);assert.equal(find(shot,at),near);
   shot.hits.add(near);assert.equal(find(shot,at),null);
   shot.hits.clear();shot.trail.push({});assert.equal(find(shot,at),null);
   shot.trail.pop();p.secondJob='other';assert.equal(find(shot,at),null);p.secondJob=null;
  }
 });
}
