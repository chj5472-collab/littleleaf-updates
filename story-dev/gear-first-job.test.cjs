'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const L=require('./dist/gear/job-layers.js');
const sheets=require('./gear-tools/job-sheets.cjs').build().sheets;
const jobs=['warrior','mage','archer','fighter'];
for(const job of jobs)test(job+' first-job equipment covers both motion sets without changing the ledger',()=>{
 const rows=sheets.filter(s=>s.job===job);
 const kits=new Set(rows.map(s=>s.kit));
 assert.equal(kits.size,job==='mage'?5:4);
 for(const kit of kits){
  for(const sex of ['male','female'])assert.ok(rows.some(s=>s.kit===kit&&s.sex===sex&&s.count));
  for(const armor of [false,true]){
   const weapon=kit==='unarmed'?null:kit;
   const actor=Object.freeze({job,equipment:Object.freeze({weapon,armor}),gear:Object.freeze({})});
   const plan=L.firstJob(actor);
   assert.equal(plan.kit,kit);assert.equal(plan.armor,armor);
   assert.equal(plan.weaponLayers.length===0,!weapon);
   for(const key of [...plan.weaponLayers,...plan.armorLayers])assert.ok(L.order.includes(key),key);
   assert.equal(plan.weaponLayers.includes('offhand'),['dualBlades','swordShield'].includes(kit));
   assert.equal(plan.weaponLayers.includes('handGear'),job==='fighter'&&!!weapon);
   assert.equal(plan.weaponLayers.includes('arrow'),job==='archer'&&!!weapon);
   assert.equal(L.firstJob({...actor,secondJob:'advanced'}),null);
   assert.equal(L.firstJob(actor,job==='mage'?'shortbow':'staff'),null);
   assert.equal(L.firstJob(actor,null).kit,'unarmed');
   assert.equal(actor.equipment.weapon,weapon);
  }
 }
});
test('unrelated actors retain the native path',()=>{
 for(const actor of [null,{}, {job:'water'},{job:'constructor'}])assert.equal(L.firstJob(actor),null);
});
