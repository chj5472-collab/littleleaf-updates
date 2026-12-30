'use strict';
// Stage only the quest ledger. Use the real save picker, Q and atlas buttons.
// GAME and CHROME are the unpacked game directory and Chromium executable.
// PATROL_OUT holds screenshots and a compact report for the two viewports.
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url'),{chromium}=require('playwright');
assert(process.env.GAME,'Set GAME to the directory containing index.html');
const game=path.resolve(process.env.GAME),url=pathToFileURL(path.join(game,'index.html')).href;
const out=path.resolve(process.env.PATROL_OUT||path.join(__dirname,'proof'));fs.mkdirSync(out,{recursive:true});
const {prep,plans}=require('./journal-play.cjs');
const tests=[
 {id:'study',level:59,xp:4450,trail:[0,121,19,138],kills:103,withSurvey:21,via:'거꾸로 흐르는 밤',line:'검은 잉크병 21마리'},
 {id:'after20',level:59,xp:6108,trail:[0,121,20,138],kills:61,withSurvey:20,via:'거꾸로 흐르는 밤',line:'검은 잉크병 20마리'},
 {id:'three',level:58,xp:7905,trail:[0,10,39,40],kills:227,withSurvey:110,via:'이름 없는 정원',line:'기록을 먹는 벌레 30마리'},
 {id:'long',level:57,xp:480,trail:[0,18,15,18],offers:true,via:'거꾸로 흐르는 밤'},
 {id:'done',level:59,xp:8449.5,trail:[0,121,40,138],kills:1,withSurvey:0}
];
const results=[];
async function verify(browser,width){
 const height=width*9/16;
 const page=await browser.newPage({viewport:{width,height}}),errors=[];
 const shot=id=>page.screenshot({path:path.join(out,'survey-'+width+'-'+id+'.jpg'),type:'jpeg',quality:90});
 page.on('pageerror',e=>errors.push(e.stack));
 page.setDefaultTimeout(18000);
 // Menus float over the live field. Prevent incidental hits, but leave mobs,
 // clocks, animations and keyboard handlers active.
 const protect=()=>page.evaluate(()=>{
  if(typeof immune==='number')immune=180;
  p.hp=maxHP();p.mp=maxMP();
 });
 const unobstructed=()=>page.waitForFunction(()=>started&&p.hp>0&&!window.leafLoading&&
  !menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&
  !document.querySelector('dialog:modal')&&!document.querySelector('#game')?.inert);
 page.on('dialog',d=>{errors.push('Unexpected browser prompt: '+d.message());void d.dismiss()});
 const stable=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
 const key=k=>page.keyboard.press(k,{delay:45});
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const job=width===960?'archer':'warrior',[second,weapon,skills]=plans[job];
  await page.evaluate(prep,{job,second,weapon,skills,c:5,level:59,field:1});await stable();
  // A direct jump to field three does not discover the earlier atlas pins.
  // Visit each map and let the game record it in this disposable profile.
  for(const i of [1,2,3]){
   if(i!==1)await page.evaluate(i=>loadMap(Story.ids['finale_5_'+i]),i);
   await stable();await protect();
   await page.waitForFunction(i=>MAPS[p.map].storyId==='finale_5_'+i&&
    LeafAtlasData.pages().some(page=>page.nodes.some(n=>n.id==='finale_5_'+i)),i);
  }
  for(const f of tests){
   await page.evaluate(f=>{
    const b=p.story.journal.finale.books[5];Object.assign(b,{trail:f.trail,posted:!f.offers,first:145,last:190,
     seals:f.offers?[1]:[0,1,2],escort:{v:1,i:f.offers?1:3,paid:f.offers?[1655]:[1655,1655,1655]}});
    Object.assign(p,{xp:f.xp,level:f.level,hp:maxHP(),mp:maxMP()});save();hud();
   },f);
   if(f.id==='study'){
    await page.reload({waitUntil:'domcontentloaded'});
    await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
    await stable();await protect();await page.waitForTimeout(420);
    for(const i of [1,2,3])assert(await page.evaluate(i=>LeafAtlasData.pages().some(page=>
     page.nodes.some(n=>n.id==='finale_5_'+i)),i),'missing visit after rejoin '+i);
   }
   await unobstructed();await protect();
   const tracked=page.locator('#jrhud [data-id="lastleaf:5"]:visible').first();
   await tracked.waitFor();
   await page.waitForFunction(()=>document.querySelector('#jrhud [data-id="lastleaf:5"]')?.innerText.includes('수호자 준비'));
   const ledger=()=>page.evaluate(()=>JSON.stringify([p.story.journal.finale,p.story.journal.pins,p.map,p.xp,p.level]));
   const before=await ledger();
   await page.mouse.move(5,5);
   await page.locator('#world').focus();
   await key('KeyQ');
   const journal=page.locator('dialog#journal[open]'),card=journal.locator('#jrwin .jrprep:visible').first();
   await journal.waitFor();
   if(!await card.isVisible())await journal.locator('.jrlist button[data-id="lastleaf:5"]').click();
   await card.waitFor();await page.evaluate(()=>document.fonts.ready.then(()=>true));await page.waitForTimeout(170);
   const result=await card.evaluate(el=>{
    const rect=n=>n.getBoundingClientRect(),article=el.closest('article'),buttons=Array.from(el.querySelectorAll('button'));
    const collide=(l,r)=>l.left+1<r.right&&r.left+1<l.right&&l.top+1<r.bottom&&r.top+1<l.bottom;
    const issues=[];
    for(const node of [el,article,...el.children,...buttons.flatMap(b=>[...b.children])]){
     if(node.clientWidth>0&&node.scrollWidth>node.clientWidth+2)issues.push('overflow '+node.outerHTML.slice(0,80));
    }
    for(const parent of [el,...buttons]){
     const a=Array.from(parent.children).map(rect);
     for(let i=1;i<a.length;i++)if(collide(a[i-1],a[i]))issues.push('overlap '+parent.innerText.slice(0,40));
    }
    const h=rect(el),view=rect(article),last=el.querySelector('.jrplan:last-child');
    return {text:el.innerText,issues,cardHeight:h.height,viewHeight:view.height,needScroll:h.bottom>view.bottom+1,
     visibleBottom:Math.round(view.bottom-rect(last).bottom),sides:[h.left|0,h.right|0]};
   });
   const row={width,id:f.id,job,...result};
   results.push(row);
   const text=result.text.replace(/\s+/g,' ');
   console.log(width,f.id,'issues',result.issues,'visibleBottom',result.visibleBottom,text);
   await shot(f.id);
   assert.deepEqual(result.issues,[]);
   if(f.id==='study')assert(text.includes('4,000 EXP 남음')&&text.includes('누적 20·40마리 보상'),text);
   if(f.kills)assert(text.includes('새벽감시학 약 '+f.kills+'마리'),text);
   if(f.withSurvey)assert(text.includes('생태 조사 병행 · 약 '+f.withSurvey+'마리')&&text.includes(f.line),text);
   if(f.withSurvey===0)assert(!text.includes('생태 조사 병행'),text);
   if(result.needScroll){
    const last=card.locator('.jrplan').last();
    await last.scrollIntoViewIfNeeded();
    await page.waitForTimeout(80);await shot(f.id+'-scroll');
    assert(await last.evaluate(e=>{
     const a=e.closest('article').getBoundingClientRect(),b=e.getBoundingClientRect();
     return b.top>=a.top-1&&b.bottom<=a.bottom+1;
    }));
   }
   if(f.via){
    const btn=card.locator('button[data-prep-map]').filter({hasText:f.via}).filter({hasText:'생태 조사'});
    assert.equal(await btn.count(),1);
    const index=Number(await btn.getAttribute('data-prep-map'));
    assert.equal(await page.evaluate(i=>MAPS[i].name,index),f.via);
    await btn.scrollIntoViewIfNeeded();
    await btn.click();
    const atlas=page.locator('#leaf-atlas:visible');
    await atlas.waitFor();await journal.waitFor({state:'hidden'});
    // Check the active destination, not just text somewhere on the same page.
    // Windows can deliver a hover when a new dialog appears under the mouse.
    const pin=atlas.locator('.la-pin:focus');
    row.focus=await pin.count()?await pin.getAttribute('aria-label'):'';
    const selected=atlas.locator('.la-meta h3');
    row.arrival=await selected.innerText();
    assert(row.arrival===f.via||row.focus.startsWith(f.via),JSON.stringify(row));
    if(row.arrival!==f.via){
     console.warn('SURVEY pointer over another pin',row.arrival,'focus',row.focus);
     await shot(f.id+'-hover');
     await pin.click();
    }
    assert.equal(await selected.innerText(),f.via);
    if(f.id==='study'){
     await shot('atlas');
     // Independently exercise a second pin and return to the survey.
     const home=atlas.locator('.la-pin[aria-current="location"]');
     await home.click();assert.equal(await selected.innerText(),'첫 잎의 다리');
     await atlas.locator('.la-pin[aria-label^="'+f.via+'"]').click();
     assert.equal(await selected.innerText(),f.via);
    }
    await atlas.locator('.la-close').click();await atlas.waitFor({state:'hidden'});
   }else{
    await key('Escape');await journal.waitFor({state:'hidden'});
   }
   await unobstructed();assert.equal(await ledger(),before);
   assert.deepEqual(errors,[]);
  }
 }catch(e){
  await shot('failure').catch(()=>{});
  const state=await page.evaluate(()=>({
   map:typeof p==='object'&&MAPS[p.map]?.storyId,hp:typeof p==='object'&&p.hp,
   dialogs:Array.from(document.querySelectorAll('dialog[open]'),n=>n.id||n.className),
   notice:document.querySelector('#jrwin footer small')?.innerText
  })).catch(String);
  console.error('SURVEY',width,state,errors);throw e;
 }finally{await page.close()}
}
(async()=>{
 const chrome=process.env.CHROME?path.resolve(process.env.CHROME):undefined;
 const b=await chromium.launch({executablePath:chrome,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas','--allow-file-access-from-files']});
 try{for(const width of [960,1280])await verify(b,width)}finally{
  fs.writeFileSync(path.join(out,'survey-results.json'),JSON.stringify(results,null,2));await b.close();
 }
})().catch(e=>{console.error(e);process.exitCode=1});