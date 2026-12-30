'use strict';
// A single isolated post-game character. Start from a cleared story and five
// previous deep records. Enter the last challenge and craft through game UI.
const assert=require('node:assert/strict');
async function stage(page,press,load,move){
 const base=await page.evaluate(()=>{
  const s=p.story.journal.finale;
  s.ended=true;s.books[5].step=6;s.books[5].boss=1;
  for(let i=0;i<5;i++)s.books[i].best=99;
  const recipe=LeafLife.recipes(p,9).find(r=>r.gear?.level===60);
  p.story.materials=Object.fromEntries(recipe.cost.map(([k,n])=>[k,n*2]));
  loadMap(Story.ids.finale_5_0);save();return [LeafLife.deepCount(p),LeafLife.deepReady(p)];
 });
 assert.deepEqual(base,[5,false]);
 await load();await move(650);await press('Space');
 await page.locator('#leaf-expedition-routes[open] section button[aria-label$="심층 입구 이동"]').nth(5).click();
 await page.waitForFunction(()=>MAPS[p.map]?.storyId==='finale_5_4');await load();
 await move(1270);await press('Space');await page.waitForFunction(()=>mobs.some(m=>m.deep&&m.alive));
 console.log('START_DEEP',await page.evaluate(()=>mobs.find(m=>m.deep).hp));
}
async function finish(page,press,load,shot,read){
 const receipt=()=>page.evaluate(()=>{
  const s=p.story.journal.finale,id=p.story.life?.deepPiece;
  return [s.ended,s.books[5].best,s.books[5].boss,LeafLife.deepCount(p),LeafLife.deepReady(p),id||null,
    LeafLife.recipes(p,9).filter(r=>r.deep).length,p.story.materials];
 });
 const before=await receipt();console.log('READY',JSON.stringify(before));assert(before[1]>0);assert.deepEqual(before.slice(2,7),[2,6,true,null,7]);
 await press('KeyP');await page.getByRole('button',{name:'제작',exact:true}).first().click();
 const cards=page.locator('.life-card.life-deep');await cards.first().waitFor();assert.equal(await cards.count(),7);
 await cards.first().getByText('선택',{exact:true}).click();
 await cards.first().getByText('취소',{exact:true}).click();assert.deepEqual(await receipt(),before);
 await cards.first().getByText('선택',{exact:true}).click();await shot('choose');
 await cards.first().getByText('제작 확정',{exact:true}).click();await page.waitForFunction(()=>!!p.story.life?.deepPiece);
 const after=await receipt();console.log('PIECE',JSON.stringify(after));
 assert.deepEqual(after.slice(0,4),before.slice(0,4));assert(!after[4]&&after[5]&&after[6]===0);
 for(const [k,n] of Object.entries(before[7]))assert.equal(after[7][k],n/2);
 assert.equal(await cards.count(),0);await shot('crafted');
 await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await load();
 assert.deepEqual(await receipt(),after);assert.equal((await read()).step,6);
 await shot('rejoined');console.log('DEEP_PASS',JSON.stringify(after));
}
module.exports={stage,finish};
