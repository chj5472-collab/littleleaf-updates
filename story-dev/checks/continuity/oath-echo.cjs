'use strict';
// Isolated saved checkpoints. Use the same opening quest and mentor interaction as a returning player.
const assert=require('node:assert/strict'),{chromium}=require('playwright'),serve=require('./serve-game.cjs');
const {prep,plans}=require('./journal-play.cjs'),fs=require('node:fs'),path=require('node:path');
const out=process.env.OUTPUT;if(out)fs.mkdirSync(out,{recursive:true});
async function play(browser,url,job){
 const [second,weapon,skills]=plans[job],errors=[];
 const page=await browser.newPage({viewport:{width:960,height:540}});
 page.setDefaultTimeout(28000);page.on('pageerror',e=>errors.push(e.message));
 const key=k=>page.keyboard.press(k,{delay:41}),wait=ms=>page.waitForTimeout(ms);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&p.hp>0);
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.evaluate(prep,{job,second,weapon,skills,level:60,c:5,field:0});
  await idle();
  for(const n of [0,1]){
   for(const phase of ['arrival','home']){
    const end=phase==='home';
    const expected=await page.evaluate(({n,end,phase})=>{
     const j=p.story.journal;j.secondOath={[p.job]:n};
     const f=j.finale;f.ended=end;f.chapter=end?5:0;
     Object.assign(f.books[0],{step:end?6:0,posted:end,boss:end?1:0});
     Object.assign(f.books[5],{step:6,boss:1,posted:true});
     const m=LeafJobChapters.debugPlans().mastery.find(row=>row.secondJob===p.secondJob);
     if(m)p.jobSkills[m.skill]=1;
     loadMap(Story.ids['finale_'+f.chapter+'_0']);
     return LeafJobChapters.pledgeEcho(phase);
    },{n,end,phase});
    await idle();
    await page.evaluate(end=>{
     TerrainTraversal.detach();Object.assign(p,{x:end?1190:650,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();hud();save();
    },end);
    await wait(240);await key('Space');await page.waitForFunction(()=>StoryDialogue.active());
    const heard=[];
    for(let i=0;i<(end?8:1);i++){
     if(await page.locator('.ld-next span').innerText()==='바로 보기')await key('Space');
     await page.waitForFunction(()=>StoryDialogue.active()&&document.querySelector('.ld-next span').textContent==='다음');
     const txt=await page.locator('#ld-line').innerText();
     heard.push(txt);
     if(txt===expected){
      if(out&&n===1)await page.screenshot({path:path.join(out,job+'-'+phase+'.jpg'),quality:84});
      break;
     }
     await key('Space');await wait(270);
     if(!await page.evaluate(()=>StoryDialogue.active()))break;
    }
    assert(heard.includes(expected),JSON.stringify([expected,heard]));
    console.log('ECHO',job,n,phase,expected);
    await key('Escape');await idle();
   }
  }
  assert.deepEqual(errors,[]);
 }catch(e){console.error('CHECK',job,errors,await page.evaluate(()=>[p.level,p.job,menuOpen,MAPS[p.map].storyId,p.story.journal.finale.ended,document.querySelector('#ld-line')?.innerText]));throw e}
 finally{await page.close()}
}
(async()=>{
 const server=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
 try{for(const job of Object.keys(plans))await play(browser,server.url,job)}
 finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
