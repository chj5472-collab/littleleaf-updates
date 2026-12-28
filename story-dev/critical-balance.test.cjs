'use strict';
// Verify the live ledger against the design and enumerate the roll distribution offline.
const {test}=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,'dist',f+'.js'),'utf8');
const ctx=vm.createContext({});ctx.window=ctx;
for(const f of ['model','ledger','options'])vm.runInContext(read('gear/'+f),ctx);
const {slots}=ctx.LeafEquipment,{odds}=ctx.LeafOptions;
const base={warrior:[5,60],mage:[6,50],archer:[10,30],fighter:[12,25]};
const tiers=[[0,0],[5,20],[8,25],[10,30]];
const ledger=vm.runInContext('StoryLedger',ctx);
function stats(job,equipped=[]){
 const player={},m=ctx.LeafEquipment.create({player,slot:0});
 for(const [i,rank] of equipped.entries()){
  const row=m.receive(ctx.LeafEquipment.allIds[i]);
  row.options=[{critChancePct:tiers[rank][0]}];
  assert(m.equip(row.uid));
 }
 player.job=job;
 return [ledger.critChance(player),ledger.critDamage(player)];
}
const uplift=([c,d])=>c*d/100;
test('starter crit rules: one option works independently and the starter ledger alone defers to class base rates',()=>{
 assert.equal(slots.length,7);assert.deepEqual([...odds],[70,25,5]);
 assert.deepEqual(stats(null),[0,0]);
 assert.deepEqual(tiers.map(uplift),[0,1,2,3]);
 assert.deepEqual(stats(null,[1,2,3]),[23,30]);
 assert.deepEqual(stats(null,[3,2,1]),[23,30]);
 const full=slots.map(()=>3);
 assert.deepEqual(stats(null,full),[70.5,30]);
 for(const [job,pair] of Object.entries(base)){
  assert(read('events/trial').includes("['"+job+"'"));
  assert.deepEqual(stats(job,full),pair);
  assert.equal(uplift(pair),3);
 }
});
test('exact seven-slot distribution, no rerolls, upgrades, codex or base equipment stats',t=>{
 function expected(attack,walk,critical){
  let total=0,weight=0,withCrit=0,critOnly=0;
  function visit(n,prob,a,c,d){
   if(!n){
    weight+=prob;
    if(c)withCrit+=prob;
    critOnly+=prob*uplift([c,d]);
    total+=prob*((100+Math.min(15,a))*(1+c*d/10000)-100);
    return;
   }
   visit(n-1,prob*walk,a,c,d);
   for(let i=1;i<=3;i++){
    const mass=prob*odds[i-1]/100;
    visit(n-1,mass*attack,a+i,c,d);
    if(critical)visit(n-1,mass*critical,a,c+tiers[i][0],Math.max(d,tiers[i][1]));
   }
  }
  visit(slots.length,1,0,0,0);
  assert(Math.abs(weight-1)<1e-9);
  return {total,withCrit,critOnly};
 }
 const current=expected(.5,.5,0),alternate=expected(.4,.4,.2),proposal=expected(.3,.5,.2);
 assert(Math.abs(proposal.withCrit-(1-.8**7))<1e-9);
 assert(Math.abs(proposal.total-current.total)<.25);
 t.diagnostic(JSON.stringify({current,alternate,proposal}));
});
