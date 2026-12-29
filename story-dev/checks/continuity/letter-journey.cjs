'use strict';
// Isolated browser storage. Build a promoted slot for a second-half regression.
// No personal save files or browser profiles are accepted.
const {chromium}=require('playwright'),path=require('node:path');
const {prep,plans}=require('./journal-play.cjs');
const {continueFinale,selectSlot}=require('./finale-play.cjs');
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
async function run(browser,job){
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 try{
  const [second,weapon,skills]=plans[job];
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,skills,level:30,field:0,c:0});
  await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused);
  await page.evaluate(()=>{
   p.story.journal.finale={version:1,chapter:0,books:[{step:0,first:0,last:0,clues:[],boss:0}],ended:false};
   save();
  });
  await page.reload({waitUntil:'domcontentloaded'});await selectSlot(page,0);
  await continueFinale(page,job,{output:path.resolve(process.env.OUTPUT||'check-letters',job)});
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const jobs=(process.env.LEAF_ROUTES||'mage,archer,warrior,fighter').split(',');
  for(let j=0;j<jobs.length;j+=2){
   const result=await Promise.allSettled(jobs.slice(j,j+2).map(job=>run(browser,job)));
   for(const r of result)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1}
   if(process.exitCode)break;
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
