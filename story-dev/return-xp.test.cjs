'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {nativeXP}=require('./second-sim.cjs'),{setup}=require('./harvest-maps.test.cjs');
test('칼데온 동쪽은 전직자의 5레벨 차부터 감산하고 동렙 이월을 보존한다',()=>{
 const c=setup(),{p}=c;nativeXP(c);c.Story.here=()=>true;c.StoryLedger={eastRoadGear:()=>[]};c.Story.scatter=()=>{};
 for(const f of ['events/windhaven-quests','events/chapter','maps/ascent-hunt'])vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c);
 const H=vm.runInContext('AscentHunt',c);
 c.LeafChapter={fieldXP:c.LeafChapter.fieldXP,record(){}};
 function kill(i,l,job='warrior'){
  Object.assign(p,{job,level:l,xp:.5});c.go(['cloverMeadow','dandelionWay','dewbrookMeadow','poppyHill','barleyFields'][i]);
  const m=H.create({k:c.MAPS[p.map].ascent,x:450,y:574});
  m.alive=false;c.mobs.push(m);H.defeat(m);H.defeat(m);return p.xp-.5;
 }
 p.story.fieldXPRemainder=119;p.story.barleyXPRemainder=100;
 for(let i=0;i<5;i++){
  const base=i?7:6;
  assert.equal(kill(i,i+15),base);assert.equal(kill(i,i+16),1);assert.equal(kill(i,35),1);assert.equal(kill(i,10,null),base);
 }
 assert.equal(p.story.fieldXPRemainder,119);assert.equal(p.story.barleyXPRemainder,100);
 const amount=Math.floor(100*230/200)+c.xpToNextLevel(15);
 assert.equal(kill(4,15),Math.floor(amount/230));assert.equal(p.story.barleyXPRemainder,amount%230);assert.equal(p.story.barleyXPRemainderGoal,230);
 const young=119+c.xpToNextLevel(14);
 assert.equal(kill(4,14),Math.floor(young/150));assert.equal(p.story.fieldXPRemainder,young%150);
});
