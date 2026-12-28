const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/dist/maps/roads30.js','utf8');
const coins=vm.runInNewContext(src.match(/const roadCoins=.*;/)[0]+'roadCoins');
test('expedition supplies remain affordable before the second job; no rematch currency',()=>{
 for(const part of [0,1,2,3]){
  assert.equal(coins(part,false),part+3);
  assert.equal(coins(part,true),10+part*5);
  assert.equal(coins(part,true,true),0);
  assert.equal(coins(part,false,true),0);
  assert(coins(part,false)*14>=40);
 }
 assert(src.includes("row.coins??roadCoins(row.part,row.kind==='boss')"));
 assert(src.includes("coins:roadCoins(j.part,m.roadBoss,m.roadRematch)"));
});