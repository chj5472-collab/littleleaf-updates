'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {prep}=require('./village-offers.cjs');
const serve=require('./serve-game.cjs');
async function run(){
 const s=await serve(),errors=[],out=process.env.OUTPUT||'./lab-journey';
 fs.mkdirSync(out,{recursive:true});
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
 const page=await b.newPage({viewport:{width:960,height:540}});page.setDefaultTimeout(20000);
 page.on('pageerror',e=>{console.log('PAGE',e.stack.slice(0,530));errors.push(e.message)});
 page.on('console',m=>{if(m.type()==='error')console.log('CONSOLE',m.text().slice(0,290))});
 page.on('dialog',d=>d.accept());
 const ev=(fn,a)=>page.evaluate(fn,a),key=k=>page.keyboard.press(k,{delay:38}),wait=n=>page.waitForTimeout(n);
 const idle=async()=>{await page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());await wait(155)};
 const shot=k=>page.screenshot({path:out+'/'+k+'.jpg',quality:92});
 const status=()=>ev(()=>[p.level,p.job,p.secondJob,p.equipment?.weapon,MAPS[p.map]?.storyId,p.coins,p.xp,p.story?.journal?.labGuild]);
 const f8=async()=>{await idle();await key('F8');await page.locator('#lab-box[open]').waitFor()};
 try{
  await page.goto(s.url,{waitUntil:'domcontentloaded'});
  await ev(prep,{job:'warrior',id:'doubleAttack',weapon:'greatsword',c:0});
  await idle();const before=await status();console.log('SLOT',JSON.stringify(before));
  // Use a separate context for destructive jumps. Enumerate today's options.
  // Map IO is stubbed in this check only. See lab-journey for live travel.
  await f8();
  const batch=await ev(()=>{
   const el=k=>document.querySelector('#lab-'+k),all=[];
   const pick=(k,v)=>{el(k).value=v;el(k).dispatchEvent(new Event('change'))};
   for(const j of [...el('job').options]){
    pick('job',j.value);
    for(const g of [...el('section').options]){
     pick('section',g.value);
     for(const row of [...el('stage').options])all.push([j.value,g.value,row.value]);
    }
   }
   return all;
  });
  await key('F8');await idle();
  const sweep=await ev(rows=>{
   const base=JSON.stringify(p),baseCustom=JSON.stringify(custom),backup=loadMap,bad=[],summary={},log=console.error,consoleErr=[];
   let moving='',n=0;const drift=[];
   const el=k=>document.querySelector('#lab-'+k);
   console.error=(...a)=>consoleErr.push([moving,a[0]?.toString(),a[1]?.toString()]);
   try {
    loadMap=i=>{p.map=i;if(MAPS[i]?.storyId)p.story.place=MAPS[i].storyId};
    for(const [job,section,id] of rows){
     if(id.startsWith('life:'))continue;
     try{
      moving=id;
      Object.assign(p,JSON.parse(base));Object.assign(custom,JSON.parse(baseCustom));delete custom.labReturn;
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'F8'}));
      if(!el('box').open)throw Error('not open');
      for(const [k,v] of [['job',job],['section',section],['stage',id]]){
       if(el(k).value===v)continue;
       el(k).value=v;el(k).dispatchEvent(new Event('change'));
       if(el(k).value!==v)throw Error('not selectable '+k);
      }
      if(el('jump').disabled)throw Error('disabled');
      el('jump').click();
      if(el('box').open)throw Error('did not start');
      const m=MAPS[p.map],j=p.story.journal;
      if(!m?.storyId)throw Error('invalid destination '+p.map);
      if(job==='common'){
       if(p.job)throw Error('expected adventurer');
       if(!id.startsWith('windhaven:')&&p.story.id!==id)throw Error('wrong quest '+p.story.id);
      }else if(job==='guild'){
       if(j?.labGuild!==id)throw Error('wrong guild');
      }else if(job==='finale'){
       if(!p.secondJob||j?.labLate!==id)throw Error('wrong campaign '+j?.labLate);
      }else if(['academy','city','departure'].includes(section)){
       if(p.job)throw Error('already promoted');
      }else if(section==='oath'){
       if(p.job||j.firstOath?.job!==job)throw Error('incorrect oath');
      }else if(job!==p.job)throw Error('job '+p.job);
      else if(section==='father'&&j.labFather!==id)throw Error('father '+j.labFather);
      else if(['barley','patrol','ashgate','side'].includes(section)&&LeafWarriorLab.current()?.id!==id)throw Error('warrior '+LeafWarriorLab.current()?.id);
      else if(!['barley','patrol','ashgate','side','father'].includes(section)&&LeafFirstLab.current()?.id!==id)throw Error('first '+LeafFirstLab.current()?.id);
      window.dispatchEvent(new KeyboardEvent('keydown',{code:'F8'}));
      if(!el('box').open)throw Error('reopen');
      if(el('stage').value!==id)drift.push([id,el('stage').value]);
      el('close').click();
      summary[job]=(summary[job]||0)+1;n++;
     }catch(e){
      bad.push([id,e.message]);
      if(el('box').open)el('close').click();
      if(bad.length>=25)break;
     }
    }
   }finally{loadMap=backup;console.error=log}
   return {n,summary,bad,drift,consoleErr:consoleErr.slice(0,15)};
  },batch);
  console.log(JSON.stringify(sweep));
  assert.deepEqual(sweep.consoleErr,[]);assert.deepEqual(sweep.bad,[]);assert.deepEqual(sweep.drift,[]);assert.equal(sweep.n,505);
  assert.deepEqual(errors,[]);console.log('LAB_PASS');
 }catch(e){await shot('failure-sweep').catch(()=>{});console.log('FAIL_STATE',JSON.stringify(await status().catch(()=>null)));throw e}
 finally{await b.close();s.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
