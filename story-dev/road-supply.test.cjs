const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(__dirname+'/dist/maps/roads30.js','utf8');
const coins=vm.runInNewContext(src.match(/const roadCoins=.*;/)[0]+'roadCoins',{window:{}});
test('expedition supplies remain affordable before the second job; no rematch currency',()=>{
 for(const part of [0,1,2,3]){
  assert.equal(coins(part,false),part+3);
  assert.equal(coins(part,true),10+part*5);
  assert.equal(coins(part,true,true),0);
  assert.equal(coins(part,false,true),0);
  assert(coins(part,false)*14>=40);
 }
});
test('all twelve harvest fields agree with the book, with one payment per enemy',()=>{
 const c=require('./harvest-maps.test.cjs').setup(),out=[];
 c.Story.scatter=(m,reward)=>out.push(reward.coins);
 const maps=c.LeafHarvestMaps;
 const payout=vm.runInNewContext(src.match(/const roadCoins=.*;/)[0]+'roadCoins',{window:c});
 const book=c.LeafRoads.monsterBook();
 assert.equal(maps.hunts.length,12);
 for(const id of maps.hunts){
  c.go(id);
  for(let i=0;i<9;i++)c.LeafRoads.tick(.16);
  const m=c.mobs.find(m=>m.alive);
  const row=book.find(r=>r.monsterId===m.monsterId&&r.sources.some(x=>x.id===id));
  const amount=id.startsWith('ag_')?5:4;
  assert.equal(payout(row.part,row.kind==='boss',false,row.sources[0].id),amount,id);
  m.alive=false;c.LeafRoads.killed(m);c.LeafRoads.killed(m);
  assert.deepEqual(out.splice(0),[amount],id);
 }
});
