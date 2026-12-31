'use strict';
// Execute the production forge with one synthetic high-level item.
// The plan, inventory and slot are fixtures. Use the actual price, grade
// calculation, resource debit and failed-save behaviour from the game.
function audit(inputs,model){
 const check=(ok,id)=>{if(!ok)throw Error('Mismatch '+id)};
 const cut=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);check(i>=0&&j>i,a);return s.slice(i,j)};
 const game={},it={slot:'weapon',id:'demo'},plan=()=>({level:55,stat:{key:'attackFlat',value:49}});
 const gradeOf=Function('itemPlan',cut(inputs.model,'const gradeCap=', ';')+';\n'+cut(inputs.model,'function gradeOf(','function bestGrade(')+'\nreturn gradeOf;')(plan);
 game.LeafEquipment={allIds:[],gradeOf,intrinsic:()=>null};
 const api=game.LeafFirstJob={get:()=>it,plan,rows:p=>p.gear.inventory,eligible:()=>true,equipped:()=>false};
 api.price=Function('window','plan',cut(inputs.first,'const price=(item,row)=>',';')+';return price;')(game,plan);
 api.power=Function('window',cut(inputs.first,'function power(stat,n){','function load(a,preview=')+';return power;')(game);
 Function('window',inputs.forge)(game);
 const counters={paid:0,saveFailed:0,refused:0,reused:0};
 let trials=0;
 for(const [j,grade] of model.grades.entries()){
  for(let previous=0;previous<10;previous++){
   const rank=previous+1;
   const price=rank*grade.unit,basic=Math.max(0,rank-4),high=Math.max(0,rank-8),rate=model.rates[previous];
   for(const scenario of ['accept','fail','save','throw','coin','basic','high','stale']){
    if(scenario==='fail'&&rate===1||scenario==='basic'&&!basic||scenario==='high'&&!high)continue;
    const row={uid:'a',itemId:it.id,enhance:previous,options:Array(j+1).fill({walkPct:1})};
    const gear={version:1,inventory:[row],forgeShards:basic-Number(scenario==='basic'),forgeHighShards:high-Number(scenario==='high')};
    const player={job:'warrior',coins:price-Number(scenario==='coin'),gear};
    const f=game.LeafForge.session({player,slot:0,current:(a,i)=>a===player&&!i,first:true,
     random:()=>scenario==='fail'?rate:rate-1e-9,
     persist:()=>{if(scenario==='throw')throw Error('fixture');return scenario!=='save'}});
    const q=f.quote(row.uid);
    check(q.grade===j+1&&q.chance/100===rate&&q.cost===price&&q.basic===basic&&q.high===high,'ticket '+JSON.stringify({q,rate}));
    if(scenario==='stale')player.coins+=1;
    const before=JSON.stringify(player),result=f.attempt(q);
    if(scenario==='accept'||scenario==='fail'){
     check(result?.success===(scenario==='accept')&&row.enhance===previous+Number(result.success),'level');
     check(!player.coins&&!gear.forgeShards&&!gear.forgeHighShards,'debit');counters.paid++;
    }else{
     check(result===null&&JSON.stringify(player)===before,'rollback '+scenario);
     if(scenario==='save'||scenario==='throw')counters.saveFailed++;else counters.refused++;
    }
    const after=JSON.stringify(player);
    check(f.attempt(q)===null&&after===JSON.stringify(player),'replayed quote');
    counters.reused++;trials++;
   }
  }
 }
 return {trials,...counters};
}
if(require.main===module){
 const fs=require('node:fs'),read=p=>fs.readFileSync(__dirname+'/../../dist/gear/'+p+'.js','utf8');
 const inputs={first:read('first-job'),model:read('model'),forge:read('forge')};
 const projection=require('./reports-a15aba86/costs.json');
 console.log(JSON.stringify(audit(inputs,projection),null,2));
}
module.exports=audit;
