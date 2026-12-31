'use strict';
// Fixed-grade expedition gear. A failed attempt stays at its current rank.
// Quantiles are marginal. Joint spending caps are outside this model.
function project({forge,first,options,guild,smith,model}){
 function check(ok){if(!ok)throw Error('Review inputs before recalculating')}
 const list=(s,re)=>{const m=s.match(re);check(m);return JSON.parse(m[1].replaceAll("'",'"'))};
 const rates=list(forge,/const rates=(\[[0-9,]+\])/).map(n=>n/100);
 const prices=list(first,/const price=\(item,row\)=>(\[[0-9,]+\])/);
 const names=list(model,/const gradeNames=Object.freeze\((\[[^\]]+\])/).slice(0,5);
 const salvage=list(smith,/forgeShards\?\?0,count=(\[[0-9,]+\])/);
 const life=list(guild,/max=(\[[0-9,]+\])\[tier\],w=state.wear/);
 const repair=list(guild,/cost:wear\*(\[[0-9,]+\])/);
 for(const s of ['const basic=Math.max(0,target-4),high=Math.max(0,target-8);',
  'const cost=target*(jobGear?window.LeafFirstJob.price','if(success)row.enhance=ticket.level+1;',
  'roll<ticket.chance/100','player.coins-=ticket.cost;','gear.forgeShards-=ticket.basic;','gear.forgeHighShards-=ticket.high;'])check(forge.includes(s));
 check(first.includes('window.LeafEquipment.gradeOf(row):plan(item).rank]')&&options.includes('const cost=first&&index<0?window.LeafFirstJob.price('));
 check(guild.includes('limit=tier===3?2:3;')&&guild.includes('p.gear.forgeShards=a+tier;p.gear.forgeHighShards=b+Number(high)'));
 check(rates.length===10&&rates.every(n=>n>0&&n<=1)&&names.length===prices.length-1);
 const money=n=>Math.round(n*100)/100,rounded=o=>({...o,mean:money(o.mean)});
 // For cost w and success chance p, advance P to
 // Q[k] = p*P[k-w] + (1-p)*Q[k-w]. Zero-cost steps do not change the distribution.
 function metric(rank,copies,weight){
  let mean=0,min=0,dist=[1];
  for(let i=0;i<rank;i++){
   const cost=weight(i+1),p=rates[i];
   if(!cost)continue;
   mean+=cost/p*copies;min+=cost*copies;
   for(let j=0;j<copies;j++){
    const stop=p===1?1:Math.ceil(Math.log(1e-15)/Math.log(1-p));
    const next=Array(dist.length+cost*stop).fill(0);
    for(let k=cost;k<next.length;k++)next[k]=(dist[k-cost]||0)*p+(1-p)*next[k-cost];
    dist=next;
   }
  }
  let sum=0,expected=0,p50,p90;
  for(let k=0;k<dist.length;k++){
   expected+=dist[k]*k;sum+=dist[k];
   if(sum>=.5&&p50===undefined)p50=k;
   if(sum>=.9&&p90===undefined)p90=k;
  }
  check(Math.abs(sum-1)<1e-10&&Math.abs(expected-mean)<1e-7&&p50>=min&&p90>=p50);
  return {min,mean,p50,p90};
 }
 const grades=names.map((name,j)=>({name,unit:prices[j+1],salvage:salvage[j+1]}));
 const mining=life.slice(1).map((durability,i)=>({tier:i+1,durability,repairPerUse:repair[i+1],basicPerUse:i+1,crystalsPerHigh:i===2?2:3}));
 const rows=[];
 for(const copies of [1,7])for(const target of [3,4,5,8,9,10]){
  const units=metric(target,copies,r=>r);
  rows.push({copies,target,attempts:rounded(metric(target,copies,()=>1)),
   basic:rounded(metric(target,copies,r=>Math.max(0,r-4))),high:rounded(metric(target,copies,r=>Math.max(0,r-8))),
   coins:grades.map(g=>({name:g.name,...Object.fromEntries(Object.entries(units).map(([k,v])=>[k,money(v*g.unit)]))}))});
 }
 return {grades,rates,mining,rows};
}
if(require.main===module){
 const files={forge:'gear/forge',first:'gear/first-job',options:'gear/options',guild:'events/guild',smith:'gear/first-workshop',model:'gear/model'};
 const fs=require('node:fs');
 const inputs=Object.fromEntries(Object.entries(files).map(([key,p])=>[key,fs.readFileSync(__dirname+'/../../dist/'+p+'.js','utf8')]));
 console.log(JSON.stringify(project(inputs),null,2));
}
module.exports=project;
