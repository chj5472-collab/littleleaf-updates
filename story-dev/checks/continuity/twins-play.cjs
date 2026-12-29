'use strict';
// Synthetic slot only. Position the hero at each station, then use game bindings
// for both portals, every seal, dialogue and both return points.
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{chromium}=require('playwright');
const url=process.env.LEAF_TEST_URL||require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const output=path.resolve(process.env.OUTPUT||'twins-check');fs.mkdirSync(output,{recursive:true});
const {plans,prep}=require('./journal-play.cjs');
const ready=()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused;
const where=()=>({id:MAPS[p.map].storyId,mobs:mobs.length,x:p.x,y:p.y,at:p.story.journal.finale.books.at(-1)?.twins,coins:p.coins,
 scene:StoryEvents.active(),menu:menuOpen,busy:Story.paused,hp:p.hp,toast:document.getElementById('toast')?.textContent?.slice(0,100)});
async function test(browser,c){
 const job=['mage','archer','warrior','fighter','mage','fighter'][c],page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>{if(!errors.length)console.error(e);errors.push(e.message)});
 const [second,weapon,skills]=plans[job],host='finale_'+c+'_2',area='twins_'+c;
 const press=async key=>{await page.keyboard.press(key,{delay:45});await page.waitForTimeout(85)};
 const photo=async name=>{await page.screenshot({path:path.join(output,c+'-'+name+'.jpg'),type:'jpeg',quality:85})};
 const warp=async q=>{await page.evaluate(o=>{
  TerrainTraversal.detach();Object.assign(p,{x:o.x,y:o.y??GROUND,vx:0,vy:0,dir:1,onGround:true});
  immune=Math.max(immune,2);cam=cameraForPlayer();
 },q);await page.waitForTimeout(90)};
 async function gate(q,id){
  await warp(q);await press('ArrowDown');
  await page.waitForFunction(id=>!window.leafLoading&&MAPS[p.map]?.storyId===id,id,{timeout:12500});
  await page.waitForFunction(ready);await page.waitForTimeout(260);
 }
 async function reload(){
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await page.waitForFunction(ready);await page.waitForTimeout(550);
 }
 async function scene(name){
  await press('Space');
  await page.waitForFunction(()=>StoryEvents.active(),null,{timeout:2400});
  if(name){await page.waitForTimeout(360);await photo(name)}
  await press('Escape');await page.waitForFunction(ready);
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,skills,c,level:35+5*c});
  await page.waitForFunction(ready);
  const {rooms,width,door}=await page.evaluate(c=>{
   const o=LeafTwinRoads.layout(c),m=MAPS[Story.ids['finale_'+c+'_2']];
   loadMap(Story.ids[m.storyId]);p.x=m.finale.twinsGate.x;p.y=GROUND;save();
   return {rooms:o.rooms,width:o.width,door:m.finale.twinsGate};
  },c);
  await page.waitForFunction(ready);await reload();await warp(door);
  await photo('host');await gate(door,area);await photo('start');
  const before=await page.evaluate(where);assert.equal(before.mobs,0);assert.equal(before.x,rooms[0].start);
  for(const [n,b] of rooms.entries()){
   await warp({x:b.start});await scene(n===0?'dialogue':null);
   const q=b.blue.length,chosen=q===2?[1,0]:[0,2,1];
   for(const [j,i] of chosen.entries()){
    await warp(b.blue[i]);await press('Space');
    assert.deepEqual((await page.evaluate(where)).at.blue,chosen.slice(0,j+1));
   }
   await photo('echo-'+n);
   if(n===1){
    const old=await page.evaluate(where);await reload();
    const next=await page.evaluate(where);assert.equal(next.id,area);assert.deepEqual(next.at,old.at);
   }
   if(n===1)chosen.reverse();
   for(const [j,i] of chosen.entries()){
    const k=(i+q-1-(n===2?c%2:0))%q;
    if(!j){
     await warp(b.gold[(k+1)%q]);await press('Space');assert.equal((await page.evaluate(where)).at.gold,0);
    }
    await warp(b.gold[k]);
    if(j+1===q)await scene(n===2?'ending':null);
    else{await press('Space');assert.equal((await page.evaluate(where)).at.gold,j+1)}
   }
   assert.equal((await page.evaluate(where)).at.n,n+1);
  }
  const after=await page.evaluate(where);
  assert.equal(after.coins-before.coins,450+c*90);
  const check=await page.evaluate(c=>{
   const cur=p.story.journal.finale.books[c],save=JSON.parse(localStorage.getItem(characterSlotKey(activeCharacterSlot))).p;
   const q=LeafTwins.log().find(q=>q.id==='twins:'+c);
   return [cur.step,cur.response,save.story.journal.finale.books[c].twins.n,save.coins===p.coins,q.status,q.objectives[0].count];
  },c);
  assert.deepEqual(check,[4,c%2,3,true,'completed',3]);
  await gate({x:width-150},host);assert.equal((await page.evaluate(where)).x,door.x);
  await gate(door,area);await press('Space');assert.equal((await page.evaluate(where)).coins,after.coins);
  await gate({x:150},host);assert.equal((await page.evaluate(where)).x,door.x);
  await page.evaluate(c=>{loadMap(Story.ids['finale_'+c+'_4'])},c);
  await page.waitForFunction(ready);await page.waitForTimeout(220);
  const hp=await page.evaluate(()=>{p.hp=Math.floor(maxHP()*.25);return [p.hp,maxHP()]});
  await page.waitForFunction(()=>mobs[0]?.twinAid,null,{timeout:3800});
  assert.equal((await page.evaluate(where)).hp,hp[0]+Math.ceil(hp[1]*.25));
  await page.evaluate(()=>{p.hp=Math.floor(maxHP()*.25)});await page.waitForTimeout(180);
  assert.equal((await page.evaluate(where)).hp,hp[0]);
  assert.deepEqual(errors,[]);console.log('twins',job,c+1,'OK',check);
 }catch(e){await photo('bad');console.error(c,await page.evaluate(where),errors.slice(0,3));throw e}
 finally{await page.close()}
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const c of (process.env.CHAPTERS||'0,1,2,3,4,5').split(',').map(Number))await test(browser,c)}
 finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
