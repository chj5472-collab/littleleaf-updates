'use strict';
// First five memories are already complete. Only the approach and initial
// receipt are staged. No health changes, forced boss, teleport or clock edits
// from the last bridge conversation until the save after the credits.
const assert=require('node:assert/strict');
async function fromDusk(page,shot){
 const key=async k=>{await page.keyboard.press(k||'Space',{delay:45});await page.waitForTimeout(135)};
 await page.evaluate(()=>{
  const b=p.story.journal.finale.books[5];
  b.dusk={v:1,i:5,paid:Array(5).fill(1655)};
  p.xp=xpToNextLevel(59)-.5;
  loadMap(Story.ids.finale_5_3);
 });
 await page.waitForFunction(()=>!window.leafLoading&&MAPS[p.map].storyId==='finale_5_3'&&!Story.paused&&p.hp>0);
 await page.evaluate(()=>{
  const pin=LeafDusk.marker(MAPS[p.map]);if(!pin||pin.i!==5)throw Error('Missing last leaf');
  TerrainTraversal.detach();Object.assign(p,{x:pin.x,y:pin.y,vx:0,vy:0,onGround:true,dir:1});
  immune=2;cam=cameraForPlayer();hud();if(!save())throw Error('Stage failed');
 });
 const board=page.locator('#ll-episode[open]');
 const ready=async()=>page.evaluate(()=>({board:!!document.querySelector('#ll-episode[open]'),
  talk:StoryDialogue.active(),busy:StoryEvents.active()||Story.paused||menuOpen||window.leafLoading}));
 async function next(open){
  for(let n=0;n<92;n++){
   const s=await ready();
   if(open?s.board:(!s.busy&&!s.talk&&!s.board))return;
   if(s.talk)await key();
   else await page.waitForTimeout(110);
  }
  throw Error('Bridge conversation '+open);
 }
 await key();await next(true);
 for(let i=0;i<6;i++){
  assert.equal(await board.getAttribute('data-step'),String(i));
  await key('KeyH');const hint=board.locator('.ep-details [data-kind=hint]');
  await hint.waitFor();
  const text=await hint.innerText(),dx=text.match(/(왼쪽|오른쪽)\s+(\d+)칸/);
  assert(dx||text.includes('제자리'),text);
  for(let n=0;n<Number(dx?.[2]||0);n++)await key(dx[1]==='왼쪽'?'ArrowLeft':'ArrowRight');
  if(text.includes('뛰기')){
   await key('ArrowUp');await page.waitForTimeout(230);await shot('air');
  }
  await key();
 }
 assert.equal(await board.getAttribute('data-won'),'true');
 await key();await next(false);
 const get=()=>page.evaluate(()=>{
  const m=MAPS[p.map],b=p.story.journal.finale.books[5];
  return {area:m.storyId,remaining:m.width-150-p.x,onFloor:p.y===GROUND,hp:p.hp,level:p.level,xp:p.xp,paid:b.dusk?.paid,active:!!LeafDusk.marker(m),invulnerable:!!Story.god};
 });
 const paid=await get();assert.equal(paid.level,60);assert.equal(paid.xp,0);assert.equal(paid.active,false);
 assert.equal(paid.invulnerable,false);assert.deepEqual(paid.paid,[1655,1655,1655,1655,1655,.5]);
 for(let i=0;i<57;i++){
  const s=await get();
  if(s.area==='finale_5_4')break;
  assert.equal(s.area,'finale_5_3');assert(s.hp>0);
  if(Math.abs(s.remaining)<40&&s.onFloor)await key('ArrowDown');
  else if(Math.abs(s.remaining)>=40)await page.keyboard.press(s.remaining>0?'ArrowRight':'ArrowLeft',{delay:Math.min(570,Math.max(62,Math.abs(s.remaining)*2.6))});
  await page.waitForTimeout(70);
 }
 await page.waitForFunction(()=>!window.leafLoading&&MAPS[p.map].storyId==='finale_5_4'&&mobs.some(m=>m.alive&&m.finaleBoss),null,{timeout:8500});
 console.log('DUSK_PORTAL',await page.evaluate(()=>p.secondJob),JSON.stringify(paid));
}
module.exports=fromDusk;
