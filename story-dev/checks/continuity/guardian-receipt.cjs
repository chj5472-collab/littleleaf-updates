'use strict';
// Disposable level and arena. Contact position and the fatal hit are staged,
// but projectile hits, pickups and both re-entries use the running game.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const {seed}=require('./pace/rotation-58.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT||'guardian-receipt';
require('node:fs').mkdirSync(out,{recursive:true});
function equip(role){
 if(!LeafCareerLab.level(60))throw Error('level');
 if(role==='shadowArcher'){
  while((p.jobSkills.abyssPiercer||0)<15)if(!learnJobSkill('abyssPiercer'))throw Error('learn');
  placeOnKeyboard(keyboardControl('abyssPiercer'),'KeyD');
 }else{
  if(!p.jobSkills.siegeMarch&&!LeafCareerLab.grantUltimate('siegeMarch'))throw Error('quest grant');
  placeOnKeyboard(keyboardControl('siegeMode'),'KeyD');
  placeOnKeyboard(keyboardControl('siegeMarch'),'KeyF');
 }
 const b=p.story.journal.finale.books[5];
 Object.assign(b,{step:4,boss:0,first:LeafFinale.goal(5,1),last:LeafFinale.goal(5,3)});
 p.hp=maxHP();p.mp=maxMP();
 if(Story.god||!save())throw Error('unsaved setup');
 loadMap(Story.ids.finale_5_4);
}
function monitor({distance,dir}){
 const target=mobs.find(m=>m.finaleBoss&&m.alive);
 const initial=damageMob;
 Object.assign(p,{x:target.x-dir*distance,dir});
 cam=cameraForPlayer();
 // Prevent contact knockback from displacing this exact-distance fixture.
 immune=12;
 window.fired=[];window.aim=[];
 const begin=releaseGreatArrow;
 releaseGreatArrow=function(...args){
  // Align the archer with the moving guardian at the actual release frame.
  p.x=target.x-dir*distance;
  aim.push((target.x-p.x)*dir);return begin.apply(this,args);
 };
 damageMob=function(m,kind,face,amount,...rest){
  const before=m.hp;
  const result=initial.call(this,m,kind,face,amount,...rest);
  if(m===target)fired.push([kind,face,amount,before-m.hp,basicPower()]);
  return result;
 };
}
function status(){
 const b=p.story.journal.finale.books[5];
 return {map:MAPS[p.map].storyId,job:p.secondJob,place:p.story.place,hp:p.hp,mp:p.mp,x:p.x,dx:mobs[0]?.x-p.x,weapon:p.equipment.weapon,
  boss:b.boss,step:b.step,guardian:mobs.filter(m=>m.alive&&m.finaleBoss).length,
  trophy:b.keeperDrop,info:Story.keeperLoot(),size:p.gear.inventory.length,kills:p.kills,
  aim:window.aim,fired:window.fired,cd:{...jobCooldowns},action:action?.kind};
}
async function run(browser,url,role,dir,mode=false){
 const t=await browser.newPage({viewport:{width:1280,height:720}}),errors=[];
 t.on('pageerror',e=>errors.push(e.stack.slice(0,270)));
 t.setDefaultTimeout(20000);
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&p.hp>0);
 const key=s=>t.keyboard.press(s,{delay:35});
 const shot=n=>t.screenshot({path:require('node:path').join(out,n+'.jpg'),quality:80});
 const rejoin=async()=>{
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await idle();
 };
 const archer=role==='shadowArcher',distance=archer?24:340;
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(seed,role);await idle();
  await t.evaluate(equip,role);await idle();await rejoin();
  await t.locator('#titleScreen').waitFor({state:'hidden'});
  await t.evaluate(monitor,{distance,dir});
  if(mode){await key('KeyD');await t.waitForFunction(()=>action?.kind==='siegeMode')}
  await key(archer?'KeyD':'KeyF');
  await t.waitForFunction(()=>fired.length);
  if(mode||archer&&dir===1)await shot(mode?'siege':'piercer');
  await t.waitForFunction(()=>!action||action.kind==='siegeMode');
  const last=await t.evaluate(status);
  console.log('ARROW',role,dir,mode,JSON.stringify(last));
  assert.equal(last.fired.length,1);
  const [kind,face,power,dmg,basic]=last.fired[0];
  assert.equal(kind,archer?'piercing':'siegeMarch');assert.equal(face,dir);assert(dmg>0);
  assert(Math.abs(power/basic-(archer?11:mode?52.5:35))<1e-6);
  if(mode)assert.equal(last.action,'siegeMode');
  if(archer)assert(last.aim.length===1&&Math.abs(last.aim[0]-distance)<.01);
  if(archer&&dir===1){
   const victory=await t.evaluate(()=>{
    const m=mobs.find(m=>m.finaleBoss&&m.alive);
    damageMob(m,'basic',1,1e8,0,false);
    return [m.alive,m.paid,p.story.journal.finale.books[5].keeperDrop];
   });
   assert(!victory[0]&&victory[1]&&victory[2]?.lines>=3);
   await rejoin();const first=await t.evaluate(status);
   console.log('KEEPER_REJOIN',JSON.stringify(first));
   assert.deepEqual(first.trophy,victory[2]);assert.equal(first.boss,1);
   assert.equal(first.step,5);assert.equal(first.guardian,0);assert.equal(first.size,last.size);
   assert(first.info);
   if(first.info[0]!=='pickup'){
    const right=first.info[0]==='right',direction=right?'ArrowRight':'ArrowLeft';
    await t.keyboard.down(direction);
    try{await t.waitForFunction(()=>Story.keeperLoot()?.[0]==='pickup')}
    finally{await t.keyboard.up(direction)}
   }
   await shot('keeper');
   await key('KeyZ');
   await t.waitForFunction(()=>!p.story.journal.finale.books[5].keeperDrop);
   await rejoin();const claimed=await t.evaluate(status);
   assert(!claimed.trophy&&!claimed.info);assert.equal(claimed.boss,1);assert.equal(claimed.step,5);
   assert.equal(claimed.kills,first.kills);assert.equal(claimed.size,last.size+1);
   const [item,lines]=await t.evaluate(()=>{const row=p.gear.inventory.at(-1);return [row.itemId,row.options.length]});
   assert.equal(item,victory[2].itemId);assert.equal(lines,victory[2].lines);
   console.log('KEEPER_CLAIM',JSON.stringify({item,lines,claimed}));
  }
  assert.deepEqual(errors,[]);
 }catch(e){
  console.error('ARROW_FAIL',role,dir,mode,e.stack,JSON.stringify({errors,values:await t.evaluate(status).catch(String)}));
  process.exitCode=1;
 }finally{await t.close()}
}
(async()=>{
 const game=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--autoplay-policy=no-user-gesture-required']});
 try{
  for(const dir of [1,-1])await run(browser,game.url,'shadowArcher',dir);
  for(const mode of [false,true])await run(browser,game.url,'heavyArcher',1,mode);
 }finally{await browser.close();game.close()}
})();
