'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const full=fs.existsSync(root+'/game.js');
const game=full&&require('./patch.cjs')(root)['game.js'];
function prepare(player,skills,learned=[],menuOpen='secondJob'){
 const calls=[];
 const run=game.slice(game.indexOf('function prepareChangedPlayerArt(){'),game.indexOf('function cameraForPlayer(){'));
 const ctx={p:player,menuOpen,jobEquipmentImages:()=>[],quickConfig:{learned},
  JOB_SKILLS:skills,advancementSkills:()=>Object.keys(skills),
  learnedQuickSkill(id){calls.push(id);learned.push(id)}};
 vm.runInNewContext(run+';prepareChangedPlayerArt();prepareChangedPlayerArt();',ctx);
 return calls;
}
const active={type:'active'},passive={type:'passive'};
test('druid can use the free beam before the first post-promotion save',{skip:!full},()=>{
 const p={secondJob:'druid',jobSkills:{druidLinkBeam:0,druidGarden:0}};
 const defs={druidLinkBeam:active,druidGarden:active};
 assert.deepEqual(prepare(p,defs),['druidLinkBeam']);
 assert.equal(p.jobSkills.druidLinkBeam,1);assert.equal(p.jobSkills.druidGarden,0);
 p.jobSkills.druidLinkBeam=9;
 assert.deepEqual(prepare(p,defs,['druidLinkBeam']),[]);
 assert.equal(p.jobSkills.druidLinkBeam,9);
});
test('warrior choices fill the same active shortcut as on reload, only at promotion',{skip:!full},()=>{
 for(const [secondJob,id] of [['paladin','holySword'],['darkKnight','crossfire'],['bladeDancer','bladeFlurry']]){
  const p={secondJob,jobSkills:{[id]:1,passive:1,locked:0}};
  const skills={[id]:active,passive,locked:active};
  assert.deepEqual(prepare(p,skills,[],null),[]);
  assert.deepEqual(prepare(p,skills),[id]);
  assert.deepEqual(prepare(p,skills,[id]),[]);
 }
});

test('new Qi masters equip the starter wraps before saving and old empty saves stay empty', {skip:!full},()=>{
 const who={secondJob:'qigong',equipment:{weapon:null,armor:false},jobSkills:{qiWave:1}};
 const defs={qiWave:active};
 prepare(who,defs,['qiWave'],null);assert.equal(who.equipment.weapon,null);
 prepare(who,defs,['qiWave']);assert.equal(who.equipment.weapon,'handWrap');
});
