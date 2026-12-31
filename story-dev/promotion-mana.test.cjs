'use strict';
const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm');
const ui=require('node:fs').readFileSync(require.resolve('./dist/ui.js'),'utf8');
const start=ui.indexOf('function chooseAdvancement('), end=ui.indexOf('function closeMenu()',start);
assert(start>=0&&end>start);
const program=new vm.Script(ui.slice(start,end)+"\nchooseAdvancement('druid')");

test('전직 직후 보주의 최대 MP가 빠져도 저장값과 HUD가 음수가 되지 않는다',()=>{
 for(const [mp,left] of [[0,0],[1,0],[28.75,0],[34,0],[35,0],[36,1],[80.25,45.25],[515,480],[516,480]]){
  const p={job:'mage',mp,equipment:{weapon:'orb'},jobSkills:{lightningChain:4}};
  const ignore=()=>{}, off=()=>false, observed=[];
  const ctx={
   p,menuOpen:'secondJob',skillTab:'job',JOBS:{mage:{advancements:{druid:{}}}},
   welcomeSelectionReady:()=>true,maxMP:()=>p.equipment.weapon==='orb'?515:480,
   isTanjiro:off,isDarkKnight:off,isMechanic:off,isHeavyArcher:off,isShadowArcher:off,
   isPaladin:off,isBladeDancer:off,isElementalMaster:off,isDruid:()=>p.secondJob==='druid',
   druidSkills:[],resetWorldTree:ignore,resetSeasonCrown:ignore,resetDruidState:ignore,resetDruidGarden:ignore,
   resetDruidLink:ignore,advancementSkills:()=>[],prepareChangedPlayerArt:ignore,closeMenu:ignore,
   save:()=>observed.push(['save',p.mp]),hud:()=>observed.push(['hud',p.mp]),msg:ignore,currentJobName:()=>'드루이드'
  };
  program.runInNewContext(ctx);
  assert.equal(p.equipment.weapon,'staff');
  assert.equal(p.jobSkills.lightningChain,4);
  assert.deepEqual(observed,[['save',left],['hud',left]],'before '+mp);
  program.runInNewContext(ctx);
  assert.equal(observed.length,2);
 }
});
