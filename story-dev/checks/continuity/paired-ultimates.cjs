'use strict';
// Two disposable slots in one origin. Both ultimately use KeyH.
const {chromium}=require('playwright'),assert=require('node:assert/strict'),serve=require('./serve-game.cjs');
const cases=[
 {id:'druid',name:'가람숲',skill:'druidWorldTree',lv:49,xp:43,count:null},
 {id:'shadowArcher',name:'가람달',skill:'shadowLegion',lv:57,xp:179,count:7}
];
function seed({id,name,skill,lv,xp,count}){
 started=characterCreated=true;activeCharacterSlot=0;custom.name=name;
 p.story={id:'dream',items:[],history:{},status:'ready',count:0,hotbar:{basic:true,potion:true}};
 p.level=1;p.xp=0;p.directKeys=true;
 if(!LeafCareerLab.second(id,lv))throw Error(id);
 if(count!=null)p.story.journal.mastery={[skill]:count};
 p.coins=2300+(count!=null?1:0);p.xp=xp;StoryLedger.session(p,activeCharacterSlot);
 if(!save())throw Error('initial slot');
 return localStorage.getItem(characterSlotKey(0));
}
function read(samples){
 return samples.map(({skill},i)=>{
  const k=characterSlotKey(i),{p:s,custom:a}=readCharacterSlot(i);
  const backup=JSON.parse(localStorage.getItem(k+'-f8-restore'));
  return {id:s.secondJob,name:a.name,lv:s.level,xp:s.xp,coins:s.coins,rank:s.jobSkills[skill]||0,count:s.story.journal.mastery?.[skill]??null,
   saved:a.labReturn&&backup?.token===a.labReturn?backup.data.custom.name:null};
 });
}
(async()=>{
 const server=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--disable-accelerated-2d-canvas','--no-sandbox']});
 const page=await b.newPage({viewport:{width:960,height:540}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>d.accept());
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());
 const snapshot=()=>page.evaluate(read,cases);
 const enter=async i=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  const button=page.locator('.save-slot').nth(i);assert.match(await button.innerText(),new RegExp(cases[i].name));await button.click();await page.click('#enterSlot');await idle();
  assert.deepEqual(await page.evaluate(()=>[activeCharacterSlot,custom.name,p.secondJob]),[i,cases[i].name,cases[i].id]);
  await page.keyboard.press('F8');await page.locator('#lab-box[open]').waitFor();
 };
 try{
  const rows=[];
  for(const q of cases){
   const isolated=await b.newPage();await isolated.goto(server.url,{waitUntil:'domcontentloaded'});
   rows.push(await isolated.evaluate(seed,q));await isolated.close();
  }
  await page.addInitScript(rows=>{
   if(location.protocol==='http:'&&!localStorage.getItem(rows[0][0]))for(const [k,v] of rows)localStorage.setItem(k,v);
  },rows.map((row,i)=>[i?'little-leaf-story-dev-v2-slot-'+i:'little-leaf-story-dev-v2',row]));
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  const initial=await snapshot();console.log('INITIAL',JSON.stringify(initial));
  for(const [i,q] of cases.entries())assert.deepEqual(initial[i],{id:q.id,name:q.name,lv:q.lv,xp:q.xp,coins:2300+i,rank:0,count:q.count,saved:null});
  const live=initial.slice();
  for(const [i,undo] of [[0,false],[1,false],[0,true],[1,true]]){
   await enter(i);assert.deepEqual(await snapshot(),live);
   assert.equal(await page.isDisabled('#lab-ultimate'),undo);
   assert.equal(await page.isDisabled('#lab-undo'),!undo);
   if(i===1&&!undo){
    await page.evaluate(()=>{
     const fn=Storage.prototype.setItem;
     Storage.prototype.setItem=function(k,v){
      if(k===characterSlotKey(1)+'-f8-restore'){Storage.prototype.setItem=fn;throw new DOMException('Test backup failure','QuotaExceededError')}
      return fn.call(this,k,v);
     };
    });
    await page.click('#lab-ultimate');assert(await page.isVisible('#lab-box[open]'));
    assert.match(await page.locator('#lab-status').textContent(),/변경하지 않았/);
    assert.deepEqual(await snapshot(),live);console.log('BACKUP_REFUSED');
   }
   if(!undo){
    const q=cases[i];
    // Allow the checkpoint and reject all subsequent slot writes until the
    // player frees space, including an attempted write during rollback.
    const capture=skill=>({level:p.level,xp:p.xp,rank:p.jobSkills[skill]||0,
     count:p.story.journal.mastery?.[skill]??null,coins:p.coins,
     learned:quickConfig.learned.includes(skill),slots:quickConfig.slots,
     key:Object.values(bindings).find(k=>k&&controlOnKey(k)===keyboardControl(skill))||null,
     token:custom.labReturn||null,last:custom.labUltimate||null});
    const before=await page.evaluate(capture,q.skill);
    await page.evaluate(()=>{
     const fn=Storage.prototype.setItem,slot=characterSlotKey(activeCharacterSlot);
     let writes=0;
     Storage.prototype.setItem=function(k,v){
      if(k===slot&&++writes>1)throw new DOMException('Test persistent save failure','QuotaExceededError');
      return fn.call(this,k,v);
     };
     window.resumeWrites=()=>{Storage.prototype.setItem=fn;return writes};
    });
    await page.click('#lab-ultimate');await idle();
    const after=await page.evaluate(capture,q.skill);
    const writes=await page.evaluate(()=>window.resumeWrites());
    console.log('ULTIMATE_REFUSAL',q.id,writes,JSON.stringify({before,after}));
    assert(writes>=2);assert.deepEqual(after,before);
    assert.deepEqual(await snapshot(),live);assert(await page.evaluate(()=>save()));
    await enter(i);assert.deepEqual(await snapshot(),live);
    assert.deepEqual(await page.evaluate(capture,q.skill),before);
    assert.equal(await page.isDisabled('#lab-ultimate'),false);
    console.log('REFUSAL_PASS',q.id);
   }
   await page.click(undo?'#lab-undo':'#lab-ultimate');await idle();
   const q=initial[i];
   live[i]=undo?q:{...q,lv:Math.max(q.lv,50),xp:q.lv<50?0:q.xp,rank:1,count:20,saved:q.name};
   const now=await snapshot();assert.deepEqual(now,live);console.log(undo?'UNDO':'GRANT',i,JSON.stringify(now));
  }
  await enter(0);assert.deepEqual(await snapshot(),initial);assert.deepEqual(errors,[]);console.log('TWO_SLOTS_PASS');
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
