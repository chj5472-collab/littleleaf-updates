'use strict';
// Seed only the report condition. Use the HUD, Q and actual inventory to go back.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {prep,plans}=require('./journal-play.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
// Stage the finished hunt on the field. The return scroll must use the
// current chapter's hub, even for old saves without a visited-town flag.
function seed(c){
 const {books}=p.story.journal.finale;
 Object.assign(books[c],{step:5,boss:1,first:300,last:315});
 Object.assign(p.story.consumables.counts,{return_nearest:2,return_boriyeoul:2});
 p.story.consumables.visited.boriyeoul=true;
 if(!save())throw Error('Could not seed return');
}
function state(){
 const q=LeafFinale.log().at(-1);
 return {map:MAPS[p.map].storyId,id:q.id,status:q.status,to:MAPS[q.map].storyId,
  counts:p.story.consumables.counts,tip:document.querySelector('#jrhud .jrmain .jrscroll')?.textContent||null};
}
async function check(){
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage','--disable-accelerated-2d-canvas']});
 const page=await b.newPage({viewport:{width:1280,height:720}}),log=[],errors=[];
 page.setDefaultTimeout(40000);page.on('pageerror',e=>errors.push(e.stack.slice(0,260)));
 const read=()=>page.evaluate(state),wait=n=>page.waitForTimeout(n);
 const shot=k=>page.screenshot({path:path.join(out,k+'.jpg'),quality:84});
 const press=k=>page.keyboard.press(k,{delay:56});
 const stable=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryDialogue.active()&&!StoryEvents.active());await wait(360)};
 const rejoin=async()=>{await page.reload({waitUntil:'domcontentloaded'});await require('./finale-play.cjs').selectSlot(page,0);await stable();await page.evaluate(()=>{Story.god=true})};

 try{
  await page.goto(s.url,{waitUntil:'domcontentloaded'});
  for(const c of (process.argv.length>2?process.argv.slice(2).map(Number):[0,1,2,3,4,5])){
   const job=['warrior','mage','archer','fighter','mage','archer'][c];
   const [second,weapon,skills]=plans[job],map='finale_'+c+'_3',to='finale_'+c+'_0',id='return_nearest',item='가까운 마을 귀환 주문서';
   await page.evaluate(prep,{job,second,weapon,skills,c,level:35+5*c,field:3});await stable();
   await page.evaluate(seed,c);await rejoin();await wait(600);
   const before=await read();console.log('BEFORE',JSON.stringify(before));assert.equal(before.status,'ready');assert.equal(before.tip,'소비 · '+item);
   await shot(map+'-tip');await press('KeyQ');await page.locator('#jrwin button[data-id="'+before.id+'"]').first().click();
   const hint=page.locator('#jrwin article .jrscroll');await hint.waitFor({state:'visible',timeout:4000});
   assert((await hint.innerText()).includes(item));for(const [width,height]of [[1280,720],[960,540]]){
    await page.setViewportSize({width,height});await wait(450);await shot(map+'-book'+width);
    const box=await page.locator('#jrwin article .jrwhere').boundingBox();assert(box&&box.y+box.height<=height);
    const check=await page.locator('#jrwin article').evaluate(article=>{
     const rect=s=>article.querySelector(s).getBoundingClientRect(),actions=rect('footer');
     return {buttons:actions.bottom<=article.getBoundingClientRect().bottom+1,scroll:rect('.jrscroll').bottom<=actions.top};
    });
    assert(check.buttons);if(!check.scroll){await hint.scrollIntoViewIfNeeded();await hint.evaluate(e=>e.scrollIntoView({block:'center'}));await wait(250);await shot(map+'-via'+width)}
   }
   await page.setViewportSize({width:1280,height:720});await wait(320);
   await press('Escape');await stable();await press('KeyI');await wait(290);
   await page.getByText('소비',{exact:true}).filter({visible:true}).first().click({timeout:3500});
   await wait(200);await shot(map+'-bag');
   const cell=page.locator('[aria-label*="'+item+'"],[title*="'+item+'"],[data-id="'+id+'"],[data-supply="'+id+'"]').filter({visible:true}).first();
   await cell.dblclick({timeout:3500});
   await page.waitForFunction(to=>MAPS[p.map].storyId===to,to,{timeout:13000});await stable();await rejoin();
   const after=await read();console.log('ARRIVED',JSON.stringify(after));
   assert.equal(after.map,to);assert.equal(after.id,before.id);assert.equal(after.status,'ready');
   assert.equal(after.tip,null);assert.equal(after.counts[id],1);assert.equal(after.counts[id==='return_nearest'?'return_boriyeoul':'return_nearest'],2);
   log.push({job,second,before,after});await shot(map+'-arrived');
  }
  assert.deepEqual(errors,[]);
 }catch(e){await shot('stop');console.log('DEBUG',await read().catch(()=>null),await page.evaluate(()=>[...document.querySelectorAll('img[src*="supplies"]')].filter(i=>i.offsetWidth).map(i=>i.parentElement.outerHTML.slice(0,230)).slice(0,4)));throw e}
 finally{fs.writeFileSync(path.join(out,'returns.json'),JSON.stringify({log,errors},null,2));await b.close();s.close()}
}
check().catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1});
