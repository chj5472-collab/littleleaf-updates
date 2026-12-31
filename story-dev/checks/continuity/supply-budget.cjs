'use strict';
// From this directory run node supply-budget.cjs [gear-projection.json].
// Refresh the first input using pace/gear-projection.cjs on the assembled game.
// No character, random source, storage or game state is changed.
function budget(projection,sample,trials,finale,consumables,story){
 function check(x){if(!x)throw Error('Review data and coefficients before updating this comparison.')}
 check(finale.includes('coins:m.finaleBoss?220+45*c:7+c')&&finale.includes('if(!replay)p.coins+=600+c*200;'));
 check(story.includes('p.coins=(p.coins??0)+d.value;')&&story.includes("if(loot.coins)add('coin',loot.coins"));
 check(consumables.includes("'hp_potion','체력 물약',10,3,150,0")&&consumables.includes("'mp_potion','마나 물약',10,3,0,150"));
 const mainFights=['darkKnight','heavyArcher','shadowArcher'].map(job=>{
  const f=trials.fights[job].victory;
  check(f.price===10*(f.usedHP+f.usedMP));
  return {job,hp:f.usedHP,mp:f.usedMP,price:f.price};
 });
 const reserve={hp:Math.max(...mainFights.map(f=>f.hp)),mp:Math.max(...mainFights.map(f=>f.mp))};
 reserve.price=10*(reserve.hp+reserve.mp);
 const routes={};
 for(const [name,route] of Object.entries(projection.routes)){
  routes[name]=route.chapters.map(({level,kills},c)=>{
   check(kills.length===3&&kills.every(n=>Number.isInteger(n)&&n>=0));
   const count=kills.reduce((a,b)=>a+b),coin=7+c,field=count*coin;
   const pickups=Math.ceil(reserve.price/coin);
   return {level,count,coin,field,atQuarter:Math.floor(count/4)*coin,atHalf:Math.floor(count/2)*coin,
    pickups,percent:+(100*pickups/count).toFixed(2),keeperDrop:220+45*c,firstReport:600+c*200};
  });
  check(routes[name].reduce((s,r)=>s+r.count,0)===route.total);
 }
 const observed=sample.samples.map(s=>{
  check(s.mixed===0&&s.cost===10*(s.hp+s.mp)&&s.level===s.start&&s.net===s.coins-s.cost);
  const refill=(max,last)=>Math.ceil(Math.max(0,max-last)/150);
  const hp=refill(s.maxHP,s.finalHP),mp=refill(s.maxMP,s.finalMP);
  const budget=s.cost+10*(hp+mp);
  return {job:s.job,level:s.start,gear:s.gear,kills:s.kills,picked:s.coins,spent:s.cost,refillHP:hp,refillMP:mp,budget,left:s.coins-budget};
 });
 const total=k=>observed.reduce((s,r)=>s+r[k],0);
 check(new Set(observed.map(o=>[o.job,o.level,o.gear].join('/'))).size===16);
 return {assumptions:[
  'Kill inputs are modeled, not quest progress points. Field amounts require pickup. No starting wallet, previous payouts, merchant income, profession rewards or optional quest coins counted.',
  'Quarter and half assume that many complete field drops, rounded down. A first report pays after the fight. Keeper coins also require pickup.',
  'Reserve compares the separate maximum HP and MP consumptions of three prepared final encounters. It is neither a required minimum nor a ceiling. Excludes the deep rematch.',
  'Historical field samples use actual picked coins, not all dropped coins. Replace every consumed potion, then price the remaining HP and MP deficit separately with whole 150-point potions at base price.',
  'Assume no healing bonus or spring. Excludes all other expenses, free returns, equipment acquisition, survival during an extended hunt and running out between shops.'
 ],samples:sample.build,encounters:trials.build,mainFights,reserve,routes,observed,
 summary:{samples:observed.length,positive:observed.filter(r=>r.left>0).length,coins:total('picked'),consumed:total('spent'),refill:total('budget')-total('spent'),left:total('left'),least:Math.min(...observed.map(r=>r.left)),most:Math.max(...observed.map(r=>r.left))}};
}
if(require.main===module){
 const read=f=>require('node:fs').readFileSync(f,'utf8');
 const data=budget(JSON.parse(read(process.argv[2]||__dirname+'/outfit-a4dffb8f/projection.json')),
  require('./visibility-6b4a8893/gear.json'),require('./mentor-d8ffbe5d/trials.json'),
  ...['dist/events/finale.js','dist/events/consumables.js','story.js'].map(f=>read(__dirname+'/../../'+f)));
 console.log(JSON.stringify(data,null,2));
}
module.exports=budget;
