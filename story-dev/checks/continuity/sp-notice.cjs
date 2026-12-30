'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright');
const {prep,plans}=require('./journal-play.cjs'),serve=require('./serve-game.cjs');
async function main(){
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-dev-shm-usage','--no-sandbox']});
 try{
  for(const [job,[second,weapon,skills]] of Object.entries(plans)){
   const page=await browser.newPage({viewport:{width:960,height:540}}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.goto(server.url,{waitUntil:'domcontentloaded'});
   await page.evaluate(prep,{job,second,weapon,skills,level:60,c:5,field:0});
   await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
   await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen);
   const result=await page.evaluate(()=>{
    const el=document.querySelector('#toast'),rect=el.getBoundingClientRect();
    return {job:p.job,second:p.secondJob,level:p.level,notice:el.textContent,badge:Number(document.querySelector('#pointBadge').textContent),
     base:skillPoints(),first:jobPoints(),last:advancementPoints(),fits:rect.left>=0&&rect.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1};
   });
   console.log('SP_NOTICE',JSON.stringify(result));
   const {notice,badge,base,first,last}=result;
   assert.equal(result.job,job);assert.equal(result.second,second);assert.equal(result.level,60);
   assert.equal(badge,base+first+last);
   assert.equal(notice,'남은 SP '+badge+' · 모험가 '+base+' / 1차 '+first+' / 2차 '+last);
   assert(result.fits);assert.deepEqual(errors,[]);
   await page.close();
  }
 }finally{await browser.close();server.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});
