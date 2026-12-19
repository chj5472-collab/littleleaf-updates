'use strict';
// Exercise the actual development adapter, independently of F8 sample prices and rolls.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
function setup(){
 const ctx=vm.createContext({StoryField:{},xpToNextLevel:()=>100,Math:Object.create(Math)});
 ctx.window=ctx;
 for(const file of ['model','options','forge','ledger'])vm.runInContext(read('dist/gear/'+file+'.js'),ctx);
 const story=vm.runInContext(read('story.js')+'\n;Story',ctx);
 return {ctx,story,ledger:vm.runInContext('StoryLedger',ctx)};
}
const cases=[
 ['grass','grass_slime','sprout_slime_cap',5,1,2],
 ['stone','grass_slime','hill_leaf_pants',5,1,3],
 ['rage','grass_slime','windleaf_tunic',7,2,4],
 ['patrol','grass_slime','farm_pants',7,2,4],
 ['skill','grass_slime','jade_training_gloves',7,2,5],
 ['drill','grass_slime','cotton_gloves',7,2,5],
 ['hunt','mushroom_slime','redcap_boots',8,3,6],
 ['watch','mushroom_slime','worn_leather_shoes',8,3,6],
 ['test','crystal_slime','starlight_cape',10,4,7],
 ['boss','corrupted_crystal_slime','amethyst_fang',100,15,25]
];
test('ten live quests use the expected thresholds, coin ranges, pickup owner and one roll per enemy',()=>{
 const {ctx,story,ledger}=setup();
 for(const [id,monsterId,itemId,percent,low,high] of cases){
  const q=story.stages.find(s=>s.id===id);
  const defeat=(roll,count)=>{
   const player={level:q.lv,story:{id,status:'active',count,history:{}}};
   const mob={monsterId,storyMob:true,source:'story',storyBoss:id==='boss',alive:false};
   const kind=q.goal==='돌'?'rock':'basic';
   const sequence=[roll,roll];ctx.Math.random=()=>sequence.shift();
   assert.equal(ledger.defeat(player,0,{...mob,source:'debug'},q,kind),undefined);
   const loot=ledger.defeat(player,0,mob,q,kind);
   assert(loot,id);assert.equal(sequence.length,0);
   assert.equal(ledger.defeat(player,0,mob,q,kind),undefined);
   assert.equal(loot.coins,low+Math.floor(roll*(high-low+1)));
   if(loot.item){
    ctx.Math.random=()=>.15;
    assert.equal(loot.item.itemId,itemId);
    assert.equal(ledger.collectGear(player,1,loot.item),undefined);
    assert.equal(ledger.collectGear(player,0,loot.item).itemId,itemId);
    assert.equal(ledger.collectGear(player,0,loot.item),undefined);
    assert.equal(player.gear.inventory.length,1);
   }
   return Number(!!loot.item);
  };
  // One sample strictly inside each 1% bucket. Stone's first valid kill is guaranteed.
  let hits=0;
  for(let n=0;n<100;n++)hits+=defeat((n+.5)/100,id==='stone'?1:0);
  assert.equal(hits,percent,id);
  if(id==='stone')assert.equal(defeat(.999,0),1);
 }
});
test('pre-camp economy separates quest rewards, eligible kills, training and random equipment',t=>{
 const {story}=setup(),before=story.stages.slice(0,story.stages.findIndex(q=>q.place==='camp'));
 const rewards=list=>list.reduce((n,q)=>n+story.reward(q).coins,0);
 const drops=[0,0,0];
 for(const [id,,,,low,high] of cases){
  const stage=before.find(q=>q.id===id);
  if(!stage)continue;
  assert(['돌','처치'].includes(stage.goal));
  [low,(low+high)/2,high].forEach((n,i)=>drops[i]+=n*stage.total);
 }
 assert.equal(rewards(before),410);assert.equal(rewards(story.stages),670);
 // The hill now requires five rock kills, each worth 1–3 coins.
 assert.equal(before.find(q=>q.id==='stone').total,5);
 assert.deepEqual(drops,[322,506,690]);
 t.diagnostic(JSON.stringify({beforeCamp:rewards(before),all:rewards(story.stages),drops}));
});
