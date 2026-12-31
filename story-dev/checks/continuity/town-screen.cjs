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
  rack:r,stack:bounds(stack),main:bounds(document.querySelector('.leaf-main-keys')),
  attrs:{...rack.dataset},hover:rack.matches(':hover'),focus:rack.matches(':has(:focus-visible)'),
  active:document.activeElement?.id,disabled:!!menuOpen,inGame:stack.contains(rack),
  toast:bounds(toast),text:toast?.textContent?.slice(0,84),style:toast?.style?.cssText,
  guide:bounds($('leaf-guide')),panel:bounds($('questPanel')),vitals:bounds(document.querySelector('.status.panel')),
  scene:Story.paused,hud:$('questPanel')?.innerText?.slice(0,96),buffs:bounds($('quickBuffs'))};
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
  await read('skills');await key('Escape');await idle();await wait(320);await read('closed');
  await travel(628);await key();await t.waitForFunction(()=>StoryEvents.active()||StoryDialogue.active());
  await wait(405);await key('Escape');await idle();await wait(300);await read('accepted');
  await travel(2045);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_1');await idle();await wait(350);
  const hunt=await read('field',true);
  await travel(177);await key('ArrowDown');await t.waitForFunction(()=>MAPS[p.map].storyId==='finale_0_0');await idle();await wait(360);
  const back=await read('back',true);assert.deepEqual(errors,[]);
  console.log('STREET_PASS',w);
 }catch(e){await read('error').catch(()=>{});console.error('STREET_FAIL',w,String(e.stack).slice(0,550),errors);process.exitCode=1}
 finally{await t.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas']});
 try{await Promise.all([960,1280].map(w=>run(browser,server.url,w)))}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
