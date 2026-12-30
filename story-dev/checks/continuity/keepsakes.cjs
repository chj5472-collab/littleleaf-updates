'use strict';
// Isolated report histories, then only normal equipment UI and slot loads.
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const {plans,prep}=require('./journal-play.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.OUTPUT||'keepsake-proof';fs.mkdirSync(out,{recursive:true});
async function check(browser,url,job,count,width){
 const [second,weapon,skills]=plans[job],errors=[];
 const page=await browser.newPage({viewport:{width,height:width===960?540:720}});
 page.setDefaultTimeout(17000);page.on('pageerror',e=>errors.push(e.message));
 const read=(f,a)=>page.evaluate(f,a),wait=n=>page.waitForTimeout(n),key=k=>page.keyboard.press(k,{delay:45});
 const shot=id=>page.screenshot({path:path.join(out,job+'-'+id+'.jpg'),quality:85});
 const stable=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());await wait(180)};
 const resume=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});
  for(const selector of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await page.click(selector);
  await stable();await page.locator('#titleScreen').waitFor({state:'hidden'});
 };
 const trigger=page.locator('.ljb-keepsake'),dialog=page.locator('dialog.ljb-keepsakes[open]');
 const action=id=>dialog.locator('[data-keepsake="'+id+'"]');
 const info=()=>read(()=>({job:p.secondJob,slot:activeCharacterSlot,id:LeafFirstJob.wornKeepsake(p)?.id||null,
  radius:LeafFirstJob.stat(p,'radius'),power:LeafFirstJob.keepsakeBonus(p,'attackPct'),
  bag:JSON.stringify(p.gear?.inventory),worn:JSON.stringify(p.gear?.firstEquipped),coins:p.coins,
  books:JSON.stringify(p.story.journal.finale.books.map(b=>b.step))}));
 const open=async()=>{
  await key('KeyO');await trigger.waitFor();await trigger.click();await dialog.waitFor();await wait(230);
  assert.equal(await dialog.locator('button[data-keepsake]').count(),6);
  assert.equal(await dialog.locator('button[data-keepsake]:enabled').count(),count);
  const marks=await dialog.locator('.ljb-keepsake-row canvas').evaluateAll(icons=>icons.map(icon=>{
   const pixels=icon.getContext('2d').getImageData(0,0,24,24).data;
   return pixels.filter((v,i)=>i%4===3&&v).length>65&&icon.clientHeight===48?icon.toDataURL():null
  }));
  assert(!marks.includes(null));assert.equal(new Set(marks).size,6);
  const fit=await dialog.evaluate(d=>{
   const r=d.getBoundingClientRect(),list=d.querySelector('.ljb-keepsake-list');
   return list.getBoundingClientRect().top-d.querySelector("small").getBoundingClientRect().bottom<16&&r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1&&list.scrollWidth<=list.clientWidth+1;
  });assert(fit,'layout overflow');
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,skills,c:Math.min(count,5),level:Math.min(60,31+count*5),field:0});
  await stable();
  await read(count=>{
   const s=p.story.journal.finale;
   if(count===6){s.books[5].step=6;s.books[5].boss=1;s.ended=true}
   if(!save())throw Error('could not stage report');
  },count);
  await resume();const baseline=await info();assert.equal(baseline.id,null);assert.equal(baseline.job,second);
  await open();await shot('list');
  if(count){
   await action('bell').click();await dialog.waitFor({state:'hidden'});await trigger.waitFor();
   await key('Escape');await stable();await resume();const equipped=await info();
   assert.deepEqual(equipped,{...baseline,id:'bell',radius:baseline.radius+36});
   await open();
   if(count===6){
    await action('vein').click();await dialog.waitFor({state:'hidden'});await key('Escape');await stable();
    await resume();assert.deepEqual(await info(),{...baseline,id:'vein',power:3});
    await open();await shot('end');
   }
   await action(count===6?'vein':'bell').click();await dialog.waitFor({state:'hidden'});
   await key('Escape');await stable();await resume();assert.deepEqual(await info(),baseline);
  }else{
   await dialog.getByRole('button',{name:'닫기',exact:true}).click();
   await key('Escape');await stable();assert.deepEqual(await info(),baseline);
  }
  if(job==='mage'){
   // The letter field is stage 2. First approach via stage 1, then backtrack from 3.
   const town=await read(()=>{
    const j=p.story.journal,b=j.finale.books[1];b.posted=false;b.seals=[];p.level=39;
    j.pins=['lastleaf:1','lastleaf:post:1'];hud();save();
    return [0,1,2,3].map(i=>MAPS[Story.ids['finale_1_'+i]].name);
   });
   await resume();
   const panel=page.locator('#questPanel'),row=panel.locator('.jrside[data-id="lastleaf:post:1"]');
   if(!await panel.evaluate(p=>p.open))await panel.locator('summary').click();
   await row.waitFor();
   assert((await row.innerText()).includes('오른쪽 → 포탈 · '+town[1]));
   for(const i of [1,2,3]){
    await read(i=>loadMap(Story.ids['finale_1_'+i]),i);await stable();await row.waitFor();
    const label=await row.innerText();
    assert(label.includes(town[2]),label);
    if(i===2)assert(!label.includes('포탈 ·'),label);
    else assert(label.includes((i===1?'오른쪽 →':'← 왼쪽')+' 포탈 · '+town[2]),label);
   }
   await shot('route');console.log('ROUTE_PASS',job,town);
  }
  assert.deepEqual(errors,[]);console.log('KEEPSAKE_PASS',job,count,width,second);
 }catch(e){
  await shot('failure').catch(()=>{});
  console.error('KEEPSAKE_FAIL',job,errors,await read(()=>[menuOpen,characterTab,document.querySelector('.ljb-status')?.textContent,document.querySelector('dialog[open]')?.innerText?.slice(0,120)]).catch(()=>null));throw e
 }finally{await page.close()}
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const cases=[['fighter',6,960],['warrior',0,1280],['mage',1,1280],['archer',3,960]];
  for(const c of cases)if(process.argv.length<=2||process.argv.slice(2).includes(c[0]))await check(browser,host.url,...c);
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
