'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path');
const {prep,skills}=require('./village-offers.cjs');
const out=process.env.PATROL_OUT||fs.mkdtempSync(path.join(require('node:os').tmpdir(),'leaf-other-counters-'));
fs.mkdirSync(out,{recursive:true});
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
const areas={warrior:['dawnwall','windhaven','boriyeoul','ashgate'],mage:['wordfall','unbound','vowelspring'],archer:['reedveil','saltflight','nightpine'],fighter:['tidebreak','cinderpit','openhand']};
const kinds=['mine','gather','explore'];
async function run(browser,job,towns){
 const width=job==='warrior'||job==='archer'?1280:960;
 const page=await browser.newPage({viewport:{width,height:width*9/16},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));page.setDefaultTimeout(15000);
 await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.evaluate(prep,{job,c:job==='warrior'?0:3,weapon:skills[job][0],id:skills[job][1]});
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
 await ready();
 await page.evaluate(()=>{
  p.story.life={...p.story.life,guild:{introduced:true,tools:{mine:1,gather:1,explore:1},wear:{mine:10,gather:9,explore:10},
   jobs:{mine:{paid:true},gather:{paid:true},explore:{paid:true}}}};
  p.level=30;p.coins=50000;p.hp=maxHP();p.mp=maxMP();
 });
 const root=page.locator('dialog.ll-shop[open]');
 const screenshot=name=>page.screenshot({path:path.join(out,name+'.jpg'),quality:88,timeout:4900});
 const account=()=>page.evaluate(()=>({slot:activeCharacterSlot,job:p.job,level:p.level,k:MAPS[p.map].storyId,coins:p.coins,xp:p.xp,guild:p.story.life.guild}));
 const info=()=>page.evaluate(()=>({x:p.x,y:p.y,target:Story.shopAt()?.target,k:MAPS[p.map].storyId,paused:Story.paused,active:StoryDialogue.active(),open:[...document.querySelectorAll('dialog[open]')].map(el=>el.innerText.slice(0,180))}));
 for(const town of towns){
  let step='join';
  try{
   await page.evaluate(k=>{const to=Story.ids[k];if(!Number.isInteger(to))throw Error('Unknown '+k);loadMap(to)},town);
   await ready();await page.evaluate(()=>{if(!save())throw Error('Failed to stage')});
   await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
   await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await ready();
   await page.locator('#titleStart').waitFor({state:'hidden'});
   const current=await account();assert.equal(current.k,town);assert.equal(current.job,job);
   const npcs=await page.evaluate(()=>LeafGuild.people(MAPS[p.map]).map(({x,y,kind,who})=>({x,y,kind,who,items:LeafLife.tools(kind).map(t=>t.name)})));
   assert.deepEqual(npcs.map(n=>n.kind),kinds);
   const visits=[];
   for(const {x,y,who,kind,items} of npcs){
    step=kind;
    if(y<574){
     await page.evaluate(()=>{const rope=MAPS[p.map].traversal.climbs[0];Object.assign(p,{x:rope.x,y:GROUND,vx:0,vy:0,dir:1});cam=cameraForPlayer();hud()});
     await page.keyboard.down('ArrowUp');
     try{await page.waitForFunction(y=>p.y<=y+1,y,{timeout:6500})}finally{await page.keyboard.up('ArrowUp')}
    }else await page.evaluate(x=>{Object.assign(p,{x:x-50,y:GROUND,vx:0,vy:0,dir:1});cam=cameraForPlayer();hud()},x);
    await page.waitForFunction(k=>LeafLife.atTool(k),kind,{timeout:2500});
    await page.waitForTimeout(220);
    await screenshot(town+'-'+kind+'-field');
    await page.keyboard.press('Space',{delay:40});
    await root.waitFor({timeout:3600});
    const header=await root.getAttribute('aria-label');assert(header.includes(who),header);
    const names=await root.locator('.lm-tool .lm-name-text').allTextContents();assert.deepEqual(names,items.slice(1));
    assert((await root.locator('.lm-tool-slot').innerText()).includes(items[0]));
    const clips=await root.evaluate(async d=>{
      const icons=[...d.querySelectorAll('.lm-tool-icon')];await Promise.allSettled(icons.map(i=>i.decode()));
      const problems=icons.filter(i=>!i.naturalWidth).map(i=>i.src);
      for(const n of d.querySelectorAll('.lm-tool,.lm-repair,.lm-tool-slot,.ll-shop-head')){
       const r=n.getBoundingClientRect();
       if(r.width<6||r.height<7||r.right>innerWidth+1||r.left<0||r.top<0||r.bottom>innerHeight+1||n.scrollWidth>n.clientWidth+1)problems.push([n.className,r.toJSON()]);
      }return problems;
    });
    assert.deepEqual(clips,[]);await screenshot(town+'-'+kind+'-shop');
    await page.keyboard.press('Escape',{delay:30});await root.waitFor({state:'hidden',timeout:2000});await ready();
    assert.deepEqual(await account(),current);visits.push({x,kind,header,items,clips});
   }
   assert.deepEqual(errors,[]);
   fs.writeFileSync(path.join(out,town+'.json'),JSON.stringify({town,job,width,current,visits,errors},null,2));
   console.log('PASS',town,visits.length);
  }catch(e){console.error('FAIL',town,step,await info().catch(String),errors,e);await screenshot(town+'-blocked').catch(()=>{});process.exitCode=1;break}
 }
 await page.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--allow-file-access-from-files','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{const list=process.argv.slice(2);for(const [job,towns]of Object.entries(areas)){const need=towns.filter(t=>!list.length||list.includes(t));if(need.length)await run(b,job,need)}}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
