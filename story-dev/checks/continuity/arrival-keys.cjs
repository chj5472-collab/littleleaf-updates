'use strict';
// Walk the same saved adventurer from the pier to the first hunt's offer.
// No clicks on game objects, story API calls that advance a receipt or save writes.
const assert=require('node:assert/strict');
const routes={
 mage:{town:'stillwater',weapon:'staff',offsets:[[-60,60],[0],[0]]},
 archer:{town:'pinewatch',weapon:'shortbow',offsets:[[0],[60],[-60]]},
 fighter:{town:'emberstep',weapon:'handWrap',offsets:[[0,0],[0,0],[-60,60]]}
};
function observation(){
 const q=LeafJobChapters.active()?.current(),plan=(typeof LeafFirstOath!=='undefined'?LeafFirstOath.plan():null);
 return {map:MAPS[p.map].storyId,x:p.x,slot:activeCharacterSlot,name:custom.name,
  job:p.job,weapon:p.equipment.weapon,level:p.level,task:q?.id,target:q?.map,kind:q?.kind,
  plan:plan&&{id:plan.id,stage:plan.stage,x:plan.x,label:plan.label,detail:plan.detail,
   map:typeof plan.map==='number'?MAPS[plan.map]?.storyId:plan.map}};
}
function controls(page,capture){
 const read=()=>page.evaluate(observation),wait=t=>page.waitForTimeout(t);
 const press=code=>page.keyboard.press(code,{delay:50});
 async function ready(id){
  await page.waitForFunction(id=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&
   !StoryEvents.active()&&!StoryDialogue.active()&&(!id||MAPS[p.map].storyId===id),id||null,{timeout:40000});
  await wait(175);
 }
 async function walk(x){
  for(let n=0;n<6;n++){
   const s=await read(),d=Math.sign(x-s.x);
   if(Math.abs(s.x-x)<18)return;
   const code=d<0?'ArrowLeft':'ArrowRight';
   await page.keyboard.down(code);
   try{await page.waitForFunction(([x,d])=>d*(p.x-x)>=-8,[x,d],{timeout:22000})}
   finally{await page.keyboard.up(code)}
   await wait(160);
  }
  assert(Math.abs(x-(await read()).x)<25,'Missed interaction at '+x);
 }
 async function portal(map,x,label){
  await walk(x);await press('ArrowDown');await ready(map);await capture(label);
 }
 async function dialogue(label){
  await page.waitForFunction(()=>StoryDialogue.active(),null,{timeout:8000});
  await wait(240);await capture(label);
  let count=0;
  while(await page.evaluate(()=>StoryDialogue.active())){
   assert(++count<=96,'Conversation did not end: '+label);
   await press('Space');await wait(85);
  }
  await ready();
 }
 async function talk(x,label){
  await walk(x);await press('Space');await dialogue(label);
 }
 return {read,wait,press,ready,walk,portal,dialogue,talk};
}
const nothing=async()=>{};
async function arrival(page,job,{capture=nothing,reopen}={}){
 const {town,weapon,offsets}=routes[job],dock='landing_'+job,hall=town+'_hall';
 const {read,ready,talk,portal,walk,press,wait,dialogue}=controls(page,capture);
 await ready();
 const initial=await read();
 assert(!initial.job&&initial.level>=10&&Number.isInteger(initial.slot)&&initial.slot>=0);
 const owner=s=>assert.deepEqual([s.name,s.slot,s.level],[initial.name,initial.slot,initial.level],'Oath changed character');
 const stage=async n=>{
  const s=await read();
  owner(s);assert(!s.job&&(!s.task||s.task==='oath:'+job),'Unexpected promotion '+JSON.stringify(s));
  assert.equal(s.plan?.stage,n,'Unexpected goal '+JSON.stringify(s));
  assert.equal(s.plan.id,'oath:'+job);assert.equal(s.plan.map,n===0?dock:n===1?town:hall);
  assert(s.plan.label&&s.plan.detail&&Number.isFinite(s.plan.x),'Missing oath hint '+n);
  if(n<3||n===6)assert.equal(s.plan.x,n===0?350:n===1?1440:535);
  return s;
 };
 const first=initial.plan?.stage;
 assert(Number.isInteger(first)&&first>=0&&first<=6,'Missing oath '+JSON.stringify(initial));
 await stage(first);
 // A saved visit to the market or school must also be able to return.
 if(initial.map===town+'_market'||(initial.map===hall&&first<2))
  await portal(town,150,'return-square');
 if(first===0){
  if((await read()).map===town)await portal(dock,2730,'return-dock');
  await ready(dock);await talk(350,'oath');await stage(1);await capture('introduced');
 }
 if((await read()).map===dock)await portal(town,126,'arrived-square');
 if(first<=1){
  await ready(town);await talk(1440,'welcome');await stage(2);await capture('school-guide');
 }
 if((await read()).map===town)await portal(hall,2475,'school');
 await ready(hall);
 if(first<=2){
  await talk(535,'teacher');await stage(3);await capture('trial-guide');
 }
 for(let n=Math.max(first-3,0);n<3;n++){
  const before=await stage(n+3);
  const point=await page.evaluate(([job,n])=>LeafOathTrials.step(job,n),[job,n]);
  assert(Number.isFinite(point?.x)&&point.label,'Missing trial '+n);
  assert.equal(before.map,hall);assert.equal(before.plan.x,point.x);assert.equal(before.plan.label,point.label);
  const moves=offsets[n];
  for(let k=0;k<moves.length;k++){
   const x=point.x+moves[k];
   await walk(x);await press('Space');await wait(320);
   const tag='mark-'+(n+1)+'-'+(k+1);
   if(await page.evaluate(()=>StoryDialogue.active()||StoryEvents.active()))await dialogue(tag+'-dialogue');
   else await ready(hall);
   const after=await stage(n+3+Number(k===moves.length-1));
   await capture(tag);
   console.log('OATH',job,point.label,x,after.plan.stage,after.plan.label);
  }
  if(n===0&&reopen){
   const prior=await read();await reopen(hall);
   const loaded=await stage(4);assert.deepEqual(loaded.plan,prior.plan,'Trial progress lost');
   await capture('resumed-trial');
  }
 }
 await stage(6);
 if(process.env.OATH_RETRY==='1'){
  await page.evaluate(()=>{
   const put=Storage.prototype.setItem,id=characterSlotKey(activeCharacterSlot);
   let rejected=0;
   Storage.prototype.setItem=function(k,v){
    if(k===id&&JSON.parse(v).p?.story?.journal?.firstOath?.stage===7){
     rejected++;throw new DOMException('test quota','QuotaExceededError');
    }
    return put.apply(this,arguments);
   };
   window.retryPromotion=()=>{
    Storage.prototype.setItem=put;
    const old=JSON.parse(localStorage.getItem(id)).p;
    return [rejected,old.story.journal.firstOath.stage,old.job||''];
   };
  });
  await talk(535,'blocked-pledge');await ready(hall);await stage(6);
  const [n,step,role]=await page.evaluate(()=>retryPromotion());assert(n>0&&step===6&&!role);
  await capture('retry-pledge');
  if(reopen){await reopen(hall);await stage(6)}
 }
 await talk(535,'pledge');await ready(hall);
 const changed=await read();owner(changed);
 assert.equal(changed.job,job);assert.equal(changed.weapon,weapon);assert(!changed.plan);
 assert.equal(changed.task,'vow:'+town+':0');await capture('changed');
 if(process.env.OATH_RETRY==='1'){
  const guidance=()=>page.evaluate(()=>LeafRoads.guidance().slice(0,3));
  const [side,label,x]=await guidance();
  assert.equal(side,'left');assert.equal(x,150);await walk(150);
  assert.equal((await guidance())[0],'dropThrough');await capture('square-gate');
  console.log('OATH_RETRY',job,side,label,x,changed.weapon);
 }
 await portal(town,150,'promoted-square');
 const result=await read();owner(result);
 assert.equal(result.task,changed.task);assert.equal(result.target,town);
 return result;
}
async function firstOffer(page,job,capture=nothing){
 const {town}=routes[job],{ready,read,talk}=controls(page,capture);
 await ready(town);
 const before=await read();assert.equal(before.job,job);assert.equal(before.task,'vow:'+town+':0');
 await talk(1440,'first-offer');
 const after=await read();assert.equal(after.job,job);assert.equal(after.task,'vow:'+town+':1');
 assert.equal(after.kind,'kill');
 const firstField=await page.evaluate(()=>LeafRoads.gates().find(g=>MAPS[g.to]?.journey?.i===1&&g.x===150)?.to);
 assert.equal(await page.evaluate(i=>MAPS[i]?.storyId,firstField),after.target);
 assert(after.target&&after.target!==town);await capture('accepted');
 return after;
}
module.exports={arrival,firstOffer};
