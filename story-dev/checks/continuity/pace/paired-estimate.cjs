'use strict';
// node paired-estimate.cjs <folder with pace.json and gear.json>
// Offline replay of the historical receipts, without changing the player's save.
const path=require('node:path'),fs=require('node:fs');
const data=n=>JSON.parse(fs.readFileSync(path.resolve(process.argv[2],n+'.json'),'utf8'));
function estimate(pace,field,first,history,duels,keepers,dusk){
 const check=(ok,n)=>{if(!ok)throw Error(n)};
 const r=x=>{check(Number.isFinite(x),'non-finite value');return +x.toFixed(3)};
 const results={};
 const time=(sample,hp)=>sample.seconds*hp/(60*sample.taken);
 check(field.length===16&&Object.keys(pace.routes).length===4,'expected 16 samples and four profiles');
 for(const [job,p] of Object.entries(pace.routes)){
  const fresh=field.filter(row=>row.job===job);
  const old=history.samples.filter(row=>row.job===job);
  const boss=keepers.find(row=>row.job===job);
  const first60=first.find(row=>row.job===job);
  const memory=dusk.find(row=>row.job===job);
  check(fresh.length===4&&old.length===6&&boss.rejoined&&boss.career===p.career&&first60&&memory,job);
  const bossDelta=(boss.seconds-duels.battles[p.career].win.seconds)/60;
  const rates=fresh.map(t=>{
   check(t.seconds>=35&&t.seconds<38&&t.wall>0&&t.xp>0&&t.kills>0&&t.follow&&t.gear+t.lag===t.start-3,job+' sample');
   return {level:t.start,gear:t.gear,kills:t.kills,seconds:t.seconds,wall:t.wall,combatXP:t.xp,questXP:t.bonus,
    xpMinute:r(t.xp*60/t.seconds),wallXPMinute:r(t.xp*60/t.wall),killsMinute:r(t.kills*60/t.seconds),hpMinute:r(t.taken*60/t.seconds),
    lostHP:t.hpLost,hpPotions:t.hp,mpPotions:t.mp,mixed:t.mixed,power:t.power};
  });
  results[job]={career:p.career,rates,first60:first60.delta,boss:r(bossDelta),routes:{}};
  for(const [label,list] of Object.entries(p.fields)){
   const main=label==='main';
   const combat=p.minutes[main?'recovered':'withRegionalQuests'];
   const cooperation=p.minutes[main?'withCooperation':'regionalCooperation'];
   check(list.length===3&&Math.abs((cooperation-combat)-(p.cooperation.addedMinutes-p.cooperation.removedCombatMinutes))<.005,'replaced waves');
   const rows=[];
   for(const row of list){
    for(const i of [1,2]){
     const level=row.level+i+1,hp=row.hp[i];
     const before=hp/(row.baseHP*row.kpm);
     const sample=old.find(t=>t.start===level);
     check(sample&&sample.seconds>0&&sample.taken>0&&hp>=0,job+' field '+level);
     const minutes=lag=>{
      if(![48,58].includes(level))return time(sample,hp);
      const test=fresh.filter(t=>t.start===level&&t.lag===lag);
      check(test.length===1,job+' pair '+level);
      return time(test[0],hp);
     };
     rows.push({level,kills:row.kills[i],hp,before,current:minutes(0),earlier:minutes(10)});
    }
   }
   const variant=column=>{
    const adjustment=rows.reduce((n,t)=>n+t[column]-t.before,bossDelta+first60.delta);
    const estimate={adjustment:r(adjustment),combat:r(combat+adjustment),cooperation:r(cooperation+adjustment)};
    const last=rows.at(-1),receipt=memory.variants.find(t=>t.route==='passages');
    // Optional scenes only when the saved route matches the old ledger exactly.
    // Do not reuse the no-report character's saved XP on the regional route.
    if(main&&last.kills===receipt.from&&last.hp===memory.health.skipped&&receipt.to===215){
     const saved=last[column]*(1-memory.health.withLeon/memory.health.skipped);
     estimate.withLeon={kills:receipt.to,saved:r(saved),combat:memory.scene.map(x=>r(combat+adjustment+x-saved)),
      cooperation:memory.scene.map(x=>r(cooperation+adjustment+x-saved))};
    }
    return estimate;
   };
   results[job].routes[label]={combat,cooperation,current:variant('current'),earlier:variant('earlier'),
    rows:rows.map(t=>({...t,before:r(t.before),current:r(t.current),earlier:r(t.earlier)}))};
  }
 }
 return results;
}
const results=estimate(data('pace'),data('gear').samples,require('./first60.json'),require('./field-samples.json'),
 require('../return-journey/duels.json'),require('./visible-keepers.json'),require('./towns-dusk.json'));
console.log(JSON.stringify(results,null,2));
