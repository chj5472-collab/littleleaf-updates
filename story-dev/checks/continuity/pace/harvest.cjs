'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const base=path.resolve(__dirname,'../../..');
const {world,nativeXP,journey}=require(base+'/second-sim.cjs');
const c=require(base+'/harvest-maps.test.cjs').setup();c.Story.here=()=>true;c.LeafWindhaven={list:()=>[]};
nativeXP(c);const read=(file)=>fs.readFileSync(base+'/dist/'+file+'.js','utf8');vm.runInContext(read('events/chapter'),c);
const roads=read('maps/roads30'),commands=read('events/warrior-harvest');
const harvestXP=vm.runInContext(roads.slice(roads.indexOf('function harvestXP'),roads.indexOf('const rematchSeconds'))+';harvestXP',c);
const {rows,order,destination}=vm.runInContext(commands.replace('return Object.freeze({passed,nextStop','return Object.freeze({rows,order,destination,passed,nextStop')+';LeafHarvest',c);
const h=c.LeafHarvestMaps;
const per={};for(const m of h.route){
 if(!c.Story.ids[m])continue;
 let map=c.go(m); c.LeafRoads.tick(.2);let f=c.mobs[0];if(!f)continue;
 let coins=0;c.Story.scatter=(m,r)=>{coins=r.coins};f.alive=false;f.hp=0;c.LeafRoads.killed(f);
 per[m]={level:f.level,hp:f.maxHP,touch:f.touch,coins,field:m,width:map.width};
}
const keep=c.LeafRoads.encounter(25,true,1);per.ag_keep={level:25,field:'ag_keep',hp:keep.hp,touch:keep.touch,coins:15,width:1672};
const X=c.xpToNextLevel;
const snapshots=[];
function harvest({side=false,flour=50,cogs=50,spawnXP=0,same=false,log=false,ledger=null}={}){
 const p=c.p;p.level=15;p.xp=spawnXP;p.story={journal:{}};
 function gain(x){p.xp+=x;while(p.xp>=X(p.level))p.xp-=X(p.level++);}
 let levelling=false;
 let part=0,kills=[0,0],extra=[0,0],coins=[0,0],rewards=[0,0],rewardCoins=0;
 const fields={18:'goatRidge',19:'brookwoodTrail',20:'ag_road',21:'ag_roost',22:'ag_lock',23:'ag_kennel',24:'ag_span'};
 const fight=(id,n)=>{
  const f=per[id];assert(f);
  for(let j=0;j<n;j++){
   const xp=harvestXP(f.level,id==='ag_keep',true);
   if(ledger)ledger.push({level:p.level,field:id,xp,boss:id==='ag_keep',extra:levelling});
   gain(xp);kills[part]++;coins[part]+=f.coins;
  }
 };
 const reward=n=>{gain(n);rewards[part]+=n};
 for(const i of order){
  const row=rows[i];
  if(i===11||i===19){
   if(log)console.log('Gate',row.minimum,p.level,p.xp,kills[part],rewards[part]);
   levelling=true;
   while(p.level<row.minimum){fight(same?fields[p.level]:destination(null,row),1);extra[part]++}
   levelling=false;
   if(i===11)part=1;
  }
  if(row.field&&!row.sites)fight(row.field,i===5?Math.max(row.total,flour):i===15?cogs:row.total);
  reward(Math.round(X(row.level)*.2));
  if(side&&[24,25,26,15,27,18].includes(i))reward(Math.round(X(row.level)*.2));
  if(side&&i===9){
   reward(Math.round(X(15)*.15)+Math.round(X(17)*.15));rewardCoins+=1200;
  }
  if(side&&i===23){
   assert(p.level>=18);
   for(const n of [5,3,3,4,5,0,10])reward(Math.round(X(18)*n/100));
   rewardCoins+=900;
  }
  if(log)console.log(i,row.title,p.level,p.xp,kills.join('/'));
 }
 return {side,same,spawnXP,flour,cogs,kills,extra,rewards,coins,rewardCoins,hp:p.level,xp:p.xp};
}
// Use the same evaluated quest rows for EXP and dialogue. A patrol builds
// its report in a factory, and an ordinary offer may be a plain q.order.
const dialogue=Object.fromEntries(order.map(i=>{
 const row=rows[i];
 const offer=row.order&&!row.start?(row.offer?.()??[{line:row.order}]):[];
 const lines=[...offer,...row.lines].map(v=>v.line);
 assert(lines.every(s=>typeof s==='string'&&s.length>0));
 return [i,lines];
}));
// Keep the historical receipt intact. Only the arrival in Boriyeoul is
// unchanged. Re-evaluate the two training detours before the Lv.25 chapter.
function warriorEntryXP(){
 const spawnXP=require('./main-journey.json').main.warrior.city.left;
 return harvest({spawnXP}).xp;
}
module.exports={harvest,war:c,dialogue,warriorEntryXP};
