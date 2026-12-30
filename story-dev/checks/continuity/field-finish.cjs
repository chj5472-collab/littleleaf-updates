'use strict';
// CHROME=/chromium GAME=/assembled OUTPUT=/tmp/checkclue91/current node checks/continuity/field-finish.cjs
// BASELINE=1 collects the same evidence on the old build without requiring the new copy.
// Throwaway browser contexts, one per class. Only positions and immunity are
// assisted after the saved checkpoint. The final enemy receives normal hits.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {prep,skills}=require('./village-offers.cjs'),serve=require('./serve-game.cjs');
const out=path.resolve(process.env.OUTPUT||process.env.PATROL_OUT||'/tmp/checkclue91');
fs.mkdirSync(out,{recursive:true});
const baseline=process.env.BASELINE==='1';
const cases=[
 {job:'warrior',key:'dawnwall',step:1,field:'dawnwall_1',clue:'바퀴 자국',next:'dawnwall_2',to:'바위 등성이'},
 {job:'mage',key:'stillwater',step:7,field:'st_lens',clue:'금 간 유리',npc:'유리공 윤',target:'유리 방울',next:'st_lake',to:'거꾸로 뜬 호수'}
];
function stage({key,step,field}){
 const a=LeafJobChapters.active(),plan=a.plan().rows,q=plan[step];
 if(a.key!==key||q.map!==field||q.kind!=='kill')throw Error('unexpected checkpoint');
 p.story.journal.pilgrimage[key]={step,count:q.total-1,seen:[]};
 p.level=q.level;p.map=Story.ids[field];p.story.place=field;
 p.hp=maxHP();p.mp=maxMP();
 loadMap(p.map);StoryLedger.session(p,0);
 if(!save())throw Error('checkpoint save failed');
 return q.total;
}
function observe(){
 const a=LeafJobChapters.active(),q=a.current(),s=p.story.journal.pilgrimage[a.key],j=LeafQuestLog.snapshot();
 const view=j.quests.find(row=>row.id===q.id);
 const witness=LeafFieldStories.field(),site=LeafFieldStories.target(witness);
 return {slot:activeCharacterSlot,field:MAPS[p.map].storyId,id:q.id,step:s.step,count:s.count,total:q.total,
  kills:p.kills||0,xp:p.xp,x:Math.round(p.x),y:p.y,dir:p.dir,guide:LeafRoads.guidance()?.slice(0,3),
  hud:document.querySelector('#jrhud .jrmain')?.innerText,toast:document.querySelector('#toast')?.innerText,
  tags:[...window.fieldTags].filter(([v,t])=>performance.now()-t<650).map(([v])=>v).slice(-32),
  tracked:j.tracked,description:view.description,status:view.status,site,reward:view.reward?.xp,
  talk:Story.control('talk'),portal:bindings.dropThrough||'ArrowDown'};
}
function stand({x,y,dir=1}){
 TerrainTraversal.detach();Object.assign(p,{x,y:y??GROUND,vx:0,vy:0,dir,onGround:true});immune=90;cam=cameraForPlayer();
}
async function run(browser,url,s){
 const {job,step,key,clue}=s,[weapon,id]=skills[job],trace=[],errors=[],inputs=[],lines=[];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 page.on('pageerror',e=>errors.push(e.stack||String(e)));
 page.setDefaultTimeout(16000);
 await page.addInitScript(()=>{
  // Observe canvas labels without replacing any game callbacks or changing draws.
  const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText;
  window.fieldTags=new Map();
  proto.fillText=function(v,...args){if(typeof v==='string')fieldTags.set(v,performance.now());return paint.call(this,v,...args)};
 });
 const read=(f,arg)=>page.evaluate(f,arg),wait=n=>page.waitForTimeout(n);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
 const tap=k=>{inputs.push(k);return page.keyboard.press(k,{delay:45})};
 const shot=name=>page.screenshot({path:path.join(out,job+'-'+name+'.jpg'),quality:88});
 const write=()=>fs.writeFileSync(path.join(out,job+'.json'),JSON.stringify({job,trace,inputs,lines,errors},null,2)+'\n');
 async function capture(name){
  await idle();await wait(270);const v={name,...await read(observe)};trace.push(v);write();
  console.log(job,name,v.field,v.step,v.count,v.kills,JSON.stringify(v.hud),JSON.stringify(v.guide),v.toast);
  await shot(name);assert.deepEqual(errors,[]);assert(v.tracked.includes(v.id));return v;
 }
 async function talk(){
  await idle();await page.waitForFunction(()=>!action);await tap('Space');await wait(220);
  for(let n=0;n<85;n++){
   const v=await read(()=>({busy:StoryEvents.active()||Story.paused,dialog:StoryDialogue.active(),
    choice:!!document.querySelector('.ls-crossroads button'),line:document.querySelector('#ld-line')?.innerText}));
   if(v.dialog&&v.line&&lines.at(-1)!==v.line){
    if(lines.length&&v.line.startsWith(lines.at(-1)))lines.pop();
    lines.push(v.line);
   }
   if(v.choice){await wait(390);await tap('Space')}
   else if(v.dialog)await tap('Space');
   else if(!v.busy)return;
   await wait(135);
  }
  throw Error('dialogue stalled');
 }
 async function finish(total){
  for(let i=0;i<80;i++){
   const target=await read(({key,total})=>{
    if(LeafJobChapters.tally(key)===total)return 'done';
    if(action)return;
    const foe=mobs.filter(m=>m.alive&&m.road&&m.source===key&&Math.abs(m.y-GROUND)<15)
     .sort((a,b)=>a.hp-b.hp||Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
    if(!foe)return;
    const dir=foe.x<260?-1:1;return {x:foe.x-dir*(p.job==='warrior'?55:96),dir};
   },{key,total});
   if(target==='done')return;
   if(target){await read(stand,target);await tap('KeyX')}
   await wait(166);
  }
  throw Error('last monster survived');
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:0,weapon,id});await idle();const total=await read(stage,s);
  await idle();await wait(480);await page.reload({waitUntil:'domcontentloaded'});
  await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await idle();await read(()=>{immune=90});await page.waitForFunction(()=>mobs.some(m=>m.alive&&m.road));
  const start=await capture('before');
  assert.equal(start.field,s.field);assert.equal(start.count,total-1);
  await finish(total);
  const done=await capture('action');
  assert.equal(done.count,total);assert(done.kills>start.kills);assert.equal(done.status,'ready');
  // Q is an inspection only. Neither the turn-in nor XP may be triggered by opening it.
  await page.waitForFunction(()=>!action);await tap('KeyQ');
  await page.waitForFunction(id=>document.querySelector('#jrwin button.current')?.dataset.id===id,done.id);
  done.journal=await page.locator('#jrwin article').innerText();write();await shot('journal');
  await tap('Escape');await idle();await wait(180);
  const closed=await read(observe);
  for(const k of ['id','count','xp','status'])assert.equal(closed[k],done[k],k+' mutated while reading Q');
  await talk();const find=await capture('clue');
  assert.equal(find.xp,done.xp+done.reward);assert.equal(find.step,step+1);assert(find.hud.includes(clue));assert(find.guide[1].includes(clue));
  await read(stand,{x:find.guide[2]-(s.npc?110:0)});await wait(210);await talk();
  if(s.npc){
   const witness=await capture('witness');assert(witness.hud.includes(s.target));
   assert.equal(witness.xp,find.xp);assert.equal(witness.site.n,2);assert.equal(witness.site.k,0);
   for(let i=0;i<18;i++){
    const t=await read(()=>LeafFieldStories.target(LeafFieldStories.field()));if(!t)break;
    const dir=t.turn||1;await read(stand,{x:t.cx-dir*105,y:t.y,dir});
    await page.waitForFunction(()=>!action);await tap('KeyX');await wait(520);
   }
   const report=await capture('report');assert(!report.site);assert(report.hud.includes(s.npc));
   assert.equal(report.xp,find.xp);assert.equal(report.status,'ready');
   await read(stand,{x:report.guide[2]-110});await wait(230);await talk();
  }
  const next=await capture('next');assert.equal(next.step,step+2);
  assert(next.hud.includes(s.to));assert(next.guide[1].includes(s.to));
  await read(stand,{x:next.guide[2]});await wait(220);await tap(next.portal);
  await page.waitForFunction(to=>MAPS[p.map]?.storyId===to&&!window.leafLoading,s.next);
  const arrived=await capture('arrived');assert.equal(arrived.step,step+2);
  assert.equal(arrived.xp,next.xp);
  if(!baseline){
   const label=clue+' 찾기',action='바닥에서 '+done.talk+' · '+label;
   assert(!start.hud.includes(label),'premature clue');
   for(const channel of ['hud','toast','journal']){
    const text=done[channel];
    assert(text.includes(action),channel+' '+text);
    assert(!text.includes('조사 마무리'),channel+' '+text);
   }
   assert(done.tags.some(t=>t.includes(label)&&t.includes(done.talk)),JSON.stringify(done.tags));
   assert(!done.tags.some(t=>t.includes('대화로 마무리')));
  }
 }catch(e){
  trace.push({name:'error',...await read(observe).catch(()=>({})),message:String(e)});
  await shot('error').catch(()=>{});throw e;
 }finally{write();await page.close()}
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{
  const selected=cases.filter(s=>!process.argv[2]||process.argv[2]===s.job);
  assert(selected.length,'Use warrior or mage');
  for(const s of selected){
   try{await run(browser,host.url,s)}catch(e){console.error(s.job,e);process.exitCode=1}
  }
 }finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

