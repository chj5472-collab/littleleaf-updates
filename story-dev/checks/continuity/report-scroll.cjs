'use strict';
// Seed only the report condition. Use the HUD, Q and actual inventory to go back.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const {prep}=require('./village-offers.cjs'),serve=require('./serve-game.cjs');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
function seed({i,map}){
 const j=p.story.journal;
 p.level=25;p.hp=maxHP();p.mp=maxMP();
 j.windhaven.patrol={stage:9,count:0,paid:{}};
 const paid=[];
 for(const q of LeafHarvest.debugStages()){if(q.i===i)break;paid[q.i]=Math.round(xpToNextLevel(q.level)*.2)}
 j.harvest={i,items:0,kills:50,sites:[],paid,accepted:true};
 delete j.pilgrimage.dawnwall;
 p.story.consumables={version:1,visited:{ashgate:true,boriyeoul:true},until:{},counts:{return_nearest:2,return_boriyeoul:2},boriyeoulGift:true};
 if(i===-1){
  delete j.harvest;
  Object.assign(j.windhaven,{cityIntro:true,index:3,gatePermit:true,patrol:{stage:1,count:60,paid:{}}});
  p.story.consumables.visited.caldeonCity=true;
  p.story.consumables.counts.return_nearest=0;p.story.consumables.counts.return_caldeon=2;
 }
 loadMap(Story.ids[map]);StoryLedger.session(p,0);if(!save())throw Error('Could not seed return');
}
function state(){
 const q=(p.story.journal.windhaven.patrol.stage===1?LeafChapter.log():LeafHarvest.log()).at(-1);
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
  await page.evaluate(prep,{job:'warrior',id:'doubleAttack',weapon:'greatsword',c:0});await stable();
  for(const [i,map,to,id,item]of [[-1,'cloverMeadow','caldeonCity','return_caldeon','칼데온 귀환 주문서'],[23,'boarGlen','boriyeoul','return_boriyeoul','보리여울 마을 귀환 주문서'],[18,'ag_span','ashgate','return_nearest','가까운 마을 귀환 주문서']]){
   if(process.argv.length>2&&!process.argv.slice(2).includes(map))continue;
   await page.evaluate(seed,{i,map});await stable();await rejoin();await wait(800);
   const before=await read();console.log('BEFORE',JSON.stringify(before));assert.equal(before.status,'ready');const extra=i===-1?'시가지 귀환 후 훈련소 포탈로 이동':'';
   assert.equal(before.tip,'소비 · '+item+extra);
   if(i===-1){assert.equal(before.id,'caldeon:cloverPatrol');assert.equal(before.to,'caldeonAcademy')}
   await shot(map+'-tip');await press('KeyQ');await page.locator('#jrwin button[data-id="'+before.id+'"]').first().click();
   const hint=page.locator('#jrwin article .jrscroll');await hint.waitFor({state:'visible',timeout:4000});
   assert((await hint.innerText()).includes(item));if(extra)assert((await hint.innerText()).includes(extra));for(const [width,height]of [[1280,720],[960,540]]){
    await page.setViewportSize({width,height});await wait(450);await shot(map+'-book'+width);
    const box=await page.locator('#jrwin article .jrwhere').boundingBox();assert(box&&box.y+box.height<=height);
    const check=await page.locator('#jrwin article').evaluate(article=>{
     const rect=s=>article.querySelector(s).getBoundingClientRect(),actions=rect('footer');
     return {buttons:actions.bottom<=article.getBoundingClientRect().bottom+1,scroll:rect('.jrscroll').bottom<=actions.top};
    });
    assert(check.buttons);if(width===1280)assert(check.scroll);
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
   assert.equal(after.tip,null);assert.equal(after.counts[id],1);for(const [other,n] of Object.entries(before.counts))if(other!==id)assert.equal(after.counts[other],n);
   log.push({before,after});await shot(map+'-arrived');
  }
  assert.deepEqual(errors,[]);
 }catch(e){await shot('stop');console.log('DEBUG',await read().catch(()=>null),await page.evaluate(()=>[...document.querySelectorAll('img[src*="supplies"]')].filter(i=>i.offsetWidth).map(i=>i.parentElement.outerHTML.slice(0,230)).slice(0,4)));throw e}
 finally{fs.writeFileSync(path.join(out,'returns.json'),JSON.stringify({log,errors},null,2));await b.close();s.close()}
}
check().catch(e=>{console.error(e.stack.slice(0,680));process.exitCode=1});
