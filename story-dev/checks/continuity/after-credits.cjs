'use strict';
// On the same character that returned from credits. No save writes or fixtures.
// Use the skill card, walk to the speaker and travel via the route list.
const assert=require('node:assert/strict'),path=require('node:path');
module.exports=async function afterCredits(page,role,output){
 const key=k=>page.keyboard.press(k,{delay:45});
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active()&&!StoryDialogue.active(),null,{timeout:30000});
 const shot=label=>page.screenshot({path:path.join(output,'after-'+label+'.jpg'),quality:80});
 const [card,second]=require('./promotion.cjs')(role);
 const state=()=>page.evaluate(()=>{
  const end=p.story.journal.finale;
  return {slot:activeCharacterSlot,name:custom.name,job:p.job,second:p.secondJob,level:p.level,
   map:MAPS[p.map].storyId,weapon:p.equipment.weapon,coins:p.coins,sp:advancementPoints(),
   skills:advancementSkills().map(id=>({id,rank:p.jobSkills[id]||0})),
   ended:end.ended,books:end.books.map(b=>[b.step,b.boss,b.posted,b.response])};
 });
 await idle();
 const before=await state();
 assert.equal(before.slot,0);assert.equal(before.job,role);assert.equal(before.second,second);
 assert.equal(before.level,60);assert.equal(before.ended,true);assert.equal(before.map,'finale_5_0');
 assert(before.books.length===6&&before.books.every(b=>b[0]===6&&b[1]&&b[2]));
 await key('KeyK');await page.locator('#tabQigong').click();
 await page.waitForFunction(()=>LeafWindows.has('skills')&&skillTab==='advancement');
 const id=await page.evaluate(()=>advancementSkills().find(k=>{
  const b=document.querySelector('#jobcard-'+k+' .invest-button'),d=JOB_SKILLS[k];
  return b&&!b.disabled&&!d.freeSP&&!d.questOnly;
 }));
 assert(id,'No paid skill at level 60');
 const slot=page.locator('#jobcard-'+id);
 await slot.locator('.invest-button').click();await page.waitForTimeout(340);
 const paid=await state(),skill=before.skills.find(k=>k.id===id);
 assert.deepEqual(paid,{...before,sp:before.sp-1,skills:before.skills.map(s=>s.id===id?{id,rank:s.rank+1}:s)});
 await shot('skill');await key('Escape');await idle();
 // Allow for inertia. Do not place the player or trigger NPC callbacks.
 for(let tries=0;tries<3;tries++){
  const x=await page.evaluate(()=>p.x);if(Math.abs(x-650)<=35)break;
  const right=x<650,arrow=right?'ArrowRight':'ArrowLeft';
  await page.keyboard.down(arrow);
  try{await page.waitForFunction(r=>r?p.x>=626:p.x<=674,right,{timeout:22000})}
  finally{await page.keyboard.up(arrow)}
  await page.waitForTimeout(360);
 }
 const x=await page.evaluate(()=>p.x);assert(Math.abs(x-650)<=80,'Speaker distance '+x);
 await key('Space');
 const box=page.locator('#leaf-expedition-routes[open]');await box.waitFor({state:'visible',timeout:9000});
 const buttons={};
 for(const label of ['거점 이동','심층 입구 이동','놓친 기억']){
  const count=await box.locator('button[aria-label$="'+label+'"]').count();
  assert.equal(count,6,label);buttons[label]=count;
 }
 await shot('routes');await box.locator('button[aria-label$="거점 이동"]').first().click();
 await page.waitForFunction(()=>!window.leafLoading&&MAPS[p.map].storyId==='finale_0_0',null,{timeout:50000});
 await idle();await page.waitForTimeout(550);
 const first=await state();assert.deepEqual(first,{...paid,map:'finale_0_0'});
 await page.reload({waitUntil:'domcontentloaded'});
 await require('./finale-play.cjs').selectSlot(page,first.slot,first.name);
 await idle();assert.deepEqual(await state(),first);await shot('rejoined');
 console.log('AFTER_CREDITS',JSON.stringify({role,card,second,slot:first.slot,name:first.name,weapon:first.weapon,
  level:first.level,books:first.books,coins:first.coins,skill:id,ranks:[skill.rank,skill.rank+1],sp:[before.sp,paid.sp],buttons,
  map:first.map,reloaded:true}));
 if(process.env.LEAF_REVIEW_ULTIMATE==='1')await postGameGrant(page,first,shot,idle,key);
};
// Optional end-to-end check on the character that just rejoined the first outpost.
// Only the developer panel and normal character selection write the save here.
async function postGameGrant(page,first,shot,idle,key){
 function inspect(skill){
 const id=p.secondJob,meta=LeafJobChapters.debugPlans().mastery.find(k=>k.secondJob===id);
 const row=skill&&LeafJobChapters.log().find(r=>r.id==='mastery:'+skill);
 const control=skill?keyboardControl(skill):'';
 return {id,job:p.job,lv:p.level,xp:p.xp,coins:p.coins,weapon:p.equipment?.weapon,location:MAPS[p.map].storyId,
  base:skillPoints(),first:jobPoints(),second:advancementPoints(),rank:p.jobSkills[skill]||0,
  other:Object.fromEntries(Object.entries(p.jobSkills).filter(([k])=>k!==skill)),
  progress:p.story.journal?.mastery?.[skill]??null,legacy:meta?p[meta.legacy]??null:null,
  status:row?.status||null,claimed:!!row?.claimed,
  finale:JSON.stringify(p.story.journal?.finale),owned:quickConfig.learned.filter(k=>k===skill).length,
  key:bindings[control]??null,control,restorable:!!custom.labReturn,bindings:Object.fromEntries(Object.entries(bindings).filter(([k])=>k!==control))};
}
 const skill=await page.evaluate(()=>advancementSkills().find(k=>JOB_SKILLS[k].questOnly)||null);
 const read=()=>page.evaluate(inspect,skill);
 const rejoin=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});
  await require('./finale-play.cjs').selectSlot(page,first.slot,first.name);await idle();
 };
 const open=async()=>{await key('F8');await page.locator('#lab-box[open]').waitFor()};
 const answer=d=>d.accept();
 page.on('dialog',answer);
 try{
  const before=await read();assert.equal(before.id,first.second);assert.equal(before.lv,60);
  await open();
  if(!skill){
   assert.equal(first.second,'qigong');assert(await page.isDisabled('#lab-ultimate'));
   await key('F8');await idle();assert.deepEqual(await read(),before);
   console.log('POST_PANEL',first.second,'no quest');return;
  }
  assert.equal(before.rank,0);
  assert(!await page.isDisabled('#lab-ultimate'));await shot('before-grant');
  await page.click('#lab-ultimate');await idle();
  const after=await read();
  for(const k of ['id','job','lv','xp','location','coins','weapon','base','first','second','other','finale','bindings'])assert.deepEqual(after[k],before[k],k);
  assert.equal(after.rank,1);assert.equal(after.status,'completed');assert.equal(after.progress,20);assert(after.claimed);
  await rejoin();assert.deepEqual(await read(),after,'grant after rejoin');
  await open();assert(await page.isDisabled('#lab-ultimate'));await shot('granted');
  await page.click('#lab-undo');await idle();assert.deepEqual(await read(),before,'undo');
  await rejoin();assert.deepEqual(await read(),before,'undo after rejoin');
  console.log('POST_PANEL',first.second,skill,after.key,after.rank,after.progress,after.status,'undo reloaded');
 }finally{page.off('dialog',answer)}
}
