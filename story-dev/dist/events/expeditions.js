'use strict';
// Chapter data has five field legs and a return to the lookout. Only the job's own receipt chain unlocks it.
window.LeafExpeditions=(()=>{
 const budgets={
  15:{xp:[1250,1370,1490,1610,1730],kills:30,mob:25,boss:150},
  20:{xp:[1850,1990,2130,2270,2410],kills:38,mob:30,boss:180},
  25:{xp:[2550,2710,2870,3035,3200],kills:48,mob:35,boss:210}
 };
 function build({job,key,title,level,after,requires,clue,places:labels,cast,foes,opening,paths,legs,boss,returning}){
  const room='ridge',places={ridge:'약속의 전망대'},people={hero:'모험가',leon:'레온'},enemies={},rows=[];
  const maps=labels.map((label,i)=>{const id=i?key+'_'+i:key;places[id]=label;return id});
  const actors=cast.map((name,i)=>{const id=key+'_npc'+i;people[id]=name;return id});
  const targets=foes.map((name,i)=>{const id=key+'_mob'+i;enemies[id]=name;return id});
  const budget=budgets[level],scale=(level-15)/5;
  const hero=t=>['모험가',t],leon=t=>['레온',t];
  function add(lv,name,map,who,kind,target,total,label,xp,coins,lines,items=[],potions=0){
   const id=key+':'+String(rows.length+1).padStart(2,'0');
   const q={id,level:lv,title:name,map,who,kind,target,total,label,lines,reward:{xp,coins:coins?coins+4*scale:0,items,potions}};
   rows.push(q);return q;
  }
  const [intro,ask,answer,question,send,pledge]=opening;
  const start=add(level,intro,room,'leon','talk','leon',1,labels[0]+'에서 레온과 대화 · '+intro,0,0,
   [hero(ask),leon(answer),leon(question),leon(send),hero(pledge)]);
  start.decision={page:2,options:paths.map(([label,reply],i)=>({id:i?'b':'a',label,reply:'모험가　'+reply}))};
  // Each leg specifies speaker, scene, exchange, first encounter, interaction, second encounter and outcome.
  legs.forEach(({actor,scene,exchange:[line,reply],first,task,second,outcome},i)=>{
   const lv=level+i,map=maps[i+1],who=actors[actor],say=t=>[people[who],t],last=i===4;
   const count=budget.kills+4*i;
   const split={warrior:[1,1,2,1,0],mage:[3,0,0,1,2],archer:[2,0,2,0,1],fighter:[0,2,1,2,0]};
   const half=count/2-split[job][i];
   const pool=budget.xp[i]-count*budget.mob-(last?budget.boss:0);
   const unit=Math.floor(pool/25)*5;
   function hunt([enemy,name,why],n,xp,coins,zone=map){
    add(lv,name,zone,who,'kill',targets[enemy],n,foes[enemy]+' 처치 · '+name,xp,coins,[say(why)]);
   }
   if(!last)add(lv,scene,i?map:maps[0],who,'talk',who,1,cast[actor]+' 대화 · '+scene,unit,[14,14,14,15][i],[say(line),hero(reply)]);
   hunt(first,half,unit,[22,22,23,24,24][i]);
   function inspect([name,label,order,words],suffix){
    const target=key+'_site'+i+suffix;
    return {title:name,label,order:[...order].map(n=>target+'_'+n),target,lines:[hero(words)]};
   }
   const site=inspect(task,'');
   const q=add(lv,site.title,map,'hero','inspect',site.target,3,site.label,unit,[16,15,16,18,16][i],site.lines);
   q.order=site.order;
   if(!i)q.variants={b:inspect(paths[1][2],'b')};
   hunt(second,count-half,i?unit:pool-unit*3,[24,23,24,25,24][i],last?maps[6]:map);
   if(last){
    add(lv,foes.at(-1),maps[6],who,'kill',targets.at(-1),1,boss[0],unit,38,
     [say(line),hero(reply),[foes.at(-1),boss[1]],hero(boss[2])],[clue]);
   }
   if(outcome){
    const [name,npcLine,heroLine]=last?[scene,...outcome]:outcome;
    add(lv,name,last?maps[0]:map,who,'talk',who,1,cast[actor]+' 대화 · '+name,
     pool-unit*4,last?17:16,[say(npcLine),hero(heroLine)],[],last?4:2);
   }
  });
  const finish=add(level+5,title,room,'leon','talk','leon',1,labels[0]+'에서 레온에게 보고 · '+title,0,25,
   [leon(returning[0]),hero(returning[1]),leon(returning[2]),hero(returning[3])]);
  finish.replies={a:hero(paths[0][2]),b:hero(paths[1][3])};
  return LeafJobChapters.create({job,key,title,room,mentor:'leon',places,people,enemies,rows,after,requires});
 }
 return Object.freeze({build,killXP(level,isBoss){
  const budget=budgets[level];
  return budget?(isBoss?budget.boss:budget.mob):0;
 }});
})();
