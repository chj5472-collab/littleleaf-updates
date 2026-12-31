'use strict';
// Isolated pre-promotion save, then keyboard/toolbar and actual map gates.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const serve=require('./serve-game.cjs'),{fixture}=require('./second-oath.cjs');
const out=path.resolve(process.env.OUTPUT||'town-hud');fs.mkdirSync(out,{recursive:true});
function inspect(){
 const rack=$('quickRack'),stack=$('quickStack'),m=MAPS[p.map];
 const bounds=n=>{if(!n)return;const b=n.getBoundingClientRect(),s=getComputedStyle(n);
  return [b.left,b.top,b.right,b.bottom,+s.opacity].map((v,i)=>i===4?v:Math.round(v))};
 const r=bounds(rack),toast=$('toast');
 return {map:m.storyId,stage:m.finale?.stage,x:Math.round(p.x),y:p.y,cam,world:bounds($('world')),
  spring:p.story.springs?.last,pots:p.potions,practice:p.story.journal.finale?.books[0]?.practice?.amount,
  mask:getComputedStyle(rack).maskImage.slice(0,96),edge:rack.style.getPropertyValue('--leaf-street-edge'),
  rack:r,stack:bounds(stack),main:bounds(document.querySelector('.leaf-main-keys')),
  attrs:{...rack.dataset},hover:rack.matches(':hover'),focus:rack.matches(':has(:focus-visible)'),
  active:document.activeElement?.id,disabled:!!menuOpen,inGame:stack.contains(rack),
  toast:bounds(toast),text:toast?.textContent?.slice(0,84),style:toast?.style?.cssText,
  guide:bounds($('leaf-guide')),panel:bounds($('questPanel')),vitals:bounds(document.querySelector('.status.panel')),
  scene:Story.paused,hud:$('questPanel')?.innerText,buffs:bounds($('quickBuffs'))};
}
async function run(browser,url,w){
 const t=await browser.newPage({viewport:{width:w,height:w*9/16}}),errors=[],job='archer';
 t.setDefaultTimeout(18000);t.on('pageerror',e=>errors.push(e.stack.slice(0,310)));
 const wait=n=>t.waitForTimeout(n);
 const key=async(k='Space')=>{await t.keyboard.press(k,{delay:45});await wait(100)};
 const idle=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0);
 const read=async(tag,shot=false)=>{
  const r=await t.evaluate(inspect);console.log('TOWN',w,tag,JSON.stringify(r));
  if(shot)await t.screenshot({path:path.join(out,w+'-'+tag+'.jpg'),quality:79});return r;
 };
 async function travel(x){
  const d=await t.evaluate(x=>x-p.x,x);if(Math.abs(d)<13)return;
  const dir=d>0?'ArrowRight':'ArrowLeft';
  await t.keyboard.down(dir);try{await t.waitForFunction(([x,d])=>d*(p.x-x)>=0,[x,d])}finally{await t.keyboard.up(dir)}
  await wait(205);
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.evaluate(fixture,{job,answer:null});await t.reload({waitUntil:'domcontentloaded'});
  for(const sel of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(sel);await idle();
  await travel(await t.evaluate(()=>MAPS[p.map].width/2));await t.waitForFunction(()=>LeafJobChapters.promotionReady()&&!p.vx&&!p.vy);
  await key();await t.waitForFunction(()=>StoryDialogue.active());await key('Escape');
  await t.waitForFunction(()=>menuOpen==='secondJob');await t.click('#chooseShadowArcher');
  await t.waitForFunction(()=>p.secondJob&&MAPS[p.map].storyId==='finale_0_0');await idle();
  const early=await read('entry',true);await wait(400);const settled=await read('settled',true);
  await t.mouse.move(14,133);await wait(360);const town=await read('idle',true);
  await t.mouse.move(town.rack[0]+38,town.rack[1]+35);await wait(315);const hover=await read('hover');
  await t.mouse.move(14,133);await wait(330);await read('leave');
  await key('KeyK');await t.waitForFunction(()=>LeafWindows.has('skills'));await wait(240);
  const edit=await read('skills');await key('Escape');await idle();await wait(320);await read('closed');
  await travel(628);await key();await t.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());
  await wait(405);await key('Escape');await idle();await wait(300);const accepted=await read('accepted');
  async function journal(shot){
   await key('KeyQ');const j=t.locator('#journal[open]');await j.waitFor();
   await j.locator('.jrlist button[data-id="lastleaf:0"]').click();await wait(180);
   const desc=await j.locator('article').innerText();
   console.log('TOWN_LOG',w,JSON.stringify(desc.slice(0,450)));
   if(shot)await t.screenshot({path:path.join(out,w+'-journal.jpg'),quality:83});
   await key('Escape');await idle();return desc;
  }
  const start=await journal(true);
  await travel(1038);await key();await idle();await wait(550);const spring=await read('spring',true);
  const registered=await journal(false);
  await t.mouse.move(14,133);await travel(1518);await key();await wait(205);
  for(let n=0;n<6&&await t.evaluate(()=>StoryDialogue.active());n++)await key();
  const desk=t.locator('dialog.ll-shop[open]'),market=desk.locator('.lm-market');
  await market.waitFor();await market.locator('.lm-inventory').waitFor();
  const stock=await market.locator('.lm-counter').innerText();
  for(const label of ['구매','판매','재구매','물약','귀환'])assert(stock.includes(label),stock);
  await t.screenshot({path:path.join(out,w+'-shop.jpg'),quality:83});
  await key('Escape');await desk.waitFor({state:'hidden'});await idle();await wait(350);
  const closed=await read('shop-closed',true);
  assert(closed.panel[2]>closed.panel[0]);assert.match(closed.hud,/메인 퀘스트[\s\S]*물잠긴 이정표[\s\S]*나루토끼 토벌[\s\S]*일반 퀘스트/);
  const view=await t.locator('#jrhud').evaluate(el=>[el.scrollHeight,el.clientHeight,getComputedStyle(el).overflowY]);
  if(view[0]>view[1]){
   assert(['auto','scroll'].includes(view[2]));
   await t.mouse.move(closed.panel[0]+70,closed.panel[1]+120);
   await t.mouse.wheel(0,320);await t.waitForFunction(()=>$('jrhud').scrollTop>0);
   await t.mouse.wheel(0,-320);await t.waitForFunction(()=>$('jrhud').scrollTop===0);await t.mouse.move(14,133);
  }
  console.log('ROSIE_PASS',w,JSON.stringify(view));
  await travel(2045);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_1');await idle();await wait(350);
  const hunt=await read('field',true);
  await key('KeyE');await wait(480);const reward=await read('reward',true);
  await travel(177);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_0');await idle();await wait(360);
  const back=await read('back',true);assert.deepEqual(errors,[]);
  assert.match(accepted.hud,/나루토끼 토벌/);assert.match(hunt.hud,/첫 실전/);
  assert.match(back.hud,/물잠긴 이정표/);
  assert.equal(spring.spring,'spring_finale_0_0');
  assert.match(start,/부활 지점 등록/);assert.doesNotMatch(registered,/부활 지점 등록/);
  for(const label of [start,registered]){
   assert.match(label,/로지/);assert.match(label,/혼합 물약 8개/);
  }
  assert.equal(reward.practice,8);assert.equal(reward.pots,hunt.pots+8);
  assert.equal(back.pots,reward.pots);assert.equal(back.practice,8);
  for(const r of [settled,town]){
   assert.equal(r.toast[4],1);assert(r.toast[1]>=r.guide[3]+6);assert(r.toast[3]<=(574-282)*w/1280-6);
   assert('cityStreet' in r.attrs);
   if(w===1280)assert.match(r.mask,/linear-gradient/);
  }
  if(w===960)for(const r of [early,town,back])assert(r.rack[4]<=.2);
  assert(hover.rack[4]>.97);assert.equal(hover.mask,'none');
  for(const r of [hunt,edit]){assert(!('cityStreet' in r.attrs));assert.equal(r.edge,'')}
  assert(hunt.rack[4]>.97);assert('cityStreet' in back.attrs);
  console.log('STREET_PASS',w,spring.spring,hunt.pots,reward.pots,town.toast,town.edge);
 }catch(e){await read('error').catch(()=>{});console.error('STREET_FAIL',w,String(e.stack).slice(0,550),errors);process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{await Promise.all([960,1280].map(w=>run(browser,server.url,w)))}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
