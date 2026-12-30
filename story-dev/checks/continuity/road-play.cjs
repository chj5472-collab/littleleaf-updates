'use strict';
// Accelerated QA for a disposable profile already inside the game.
// Start on the same page as second-play.cjs. All map changes, inspections,
// dialogue receipts and promotions belong to the normal input handlers.
// Only a local kill counter (including bosses), XP gaps and coordinates are
// staged. This is NOT a combat, reward drop, side quest or timing benchmark.
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const promotion=require('./promotion.cjs');

function anchor(job){
 if(!started||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0||p.job!==job||p.level<10||
    p.secondJob||!p.story?.journal||!LeafJobChapters.active())throw Error('Expected an active first-job character: '+job);
 return {job,slot:activeCharacterSlot,hero:p,journal:p.story.journal,name:custom.name,route:Array.from(LeafJobChapters.paths[job])};
}

// Runs in the page. The handle pins the original character and journal, not a
// serialized copy. Never reset a quest, change its step or overwrite seen clues.
function inspect({owner,prepare}){
 const {job,hero,slot,journal,name,route}=owner;
 if(!started||hero!==p||p.job!==job||p.story?.journal!==journal||name!==custom.name||slot!==activeCharacterSlot)
  throw Error('The character, save slot or journal changed during road QA');
 const m=MAPS[p.map],j=m?.journey,a=LeafJobChapters.active(),q=a?.current();
 const progress=route.map(k=>journal.pilgrimage?.[k]?.step??0);
 const s={slot,job,map:m?.storyId,level:p.level,xp:p.xp,kills:p.kills||0,hp:p.hp,
  second:p.secondJob||null,chapter:a?.key,quest:q?.id,kind:q?.kind,goal:q?.total,
  target:q?.map,progress,area:j?.i,x:Math.round(p.x),y:Math.round(p.y),
  menu:menuOpen,scene:StoryEvents.active(),dialogue:StoryDialogue.active(),
  choice:!!document.querySelector('.ls-crossroads'),help:document.querySelector('.ls-crossroads button:last-of-type')?.textContent?.includes('도움 요청'),paused:Story.paused,loading:!!window.leafLoading,
  episode:!!window.LeafEpisodes?.active(),busy:!!action,
  count:a?LeafJobChapters.tally(a.key):0,finale:!!journal.finale};
 if(!prepare||s.loading||s.menu||s.scene||s.dialogue||s.episode||s.paused||s.second||s.busy||p.hp<=0)return s;
 if(!q||!route.includes(a.key)||!q.id.startsWith('vow:'))throw Error('No active road objective on '+s.map);
 const target=MAPS[Story.ids[q.map]]?.journey,book=journal.pilgrimage?.[a.key];
 if(target?.key!==a.key||target.job!==job||j&&j.job!==job||!j&&s.map!=='landing_'+job)
  throw Error('Invalid road '+JSON.stringify(s));
 const idx=route.indexOf(a.key),step=progress[idx];
 const expected='vow:'+a.key+(q.promotion?'':':'+step);
 if(q.id!==expected||q.promotion&&!(idx===route.length-1&&step===13))throw Error('Journal mismatch '+s.quest);
 // Top up only the missing XP. Existing quest XP, skills, loot, and money stay.
 const level=q.promotion?30:q.level;
 if(!Number.isInteger(level)||level<10||level>30)throw Error('Unexpected goal level: '+level);
 if(p.level<level){
  let gap=-p.xp;
  for(let n=p.level;n<level;n++)gap+=xpToNextLevel(n);
  if(!Number.isSafeInteger(2*gap)||gap<=0)throw Error('Bad level gap '+gap);
  gainXP(gap);
  if(p.level!==level)throw Error('Could not reach Lv.'+level);
  s.addedXP=gap;s.level=p.level;s.xp=p.xp;
 }
 function stand(x){
  if(!Number.isFinite(x)||x<32||x>m.width-32)throw Error('Bad interaction position: '+x);
  Object.assign(p,{x,y:GROUND,vx:0,vy:0});
  cam=cameraForPlayer();s.x=x;s.y=GROUND;
 }
 if(s.map!==q.map){
  // Doors are read from the live map. Fields run leftwards, the boss's
  // left exit returns home, and the next district opens only after report.
  const doors=LeafRoads.gates();
  const x=!j?126:!j.i?(a.key===j.key?150:idx>route.indexOf(j.key)?2040:m.width-150):
   (j.key===a.key&&(j.i<target.i||j.i===6&&target.i===0)?150:m.width-150);
  const door=doors.find(d=>MAPS[d.to]?.storyId===q.map)||doors.find(d=>d.x===x);
  const next=MAPS[door?.to];
  if(!door||!next?.journey||next.journey.job!==job||next===m)throw Error('No route '+s.map+' -> '+q.map);
  stand(door.x);s.to=next.storyId;s.input=bindings.dropThrough||'ArrowDown';
  return s;
 }
 let x=Math.round(m.width/2);
 if(q.kind==='kill'){
  if(!book||book.step!==step||!Number.isInteger(book.count)||book.count<0||book.count>q.total||
     (j.i===6?q.total!==1:!j.hunt||q.total<=1))throw Error('Invalid hunt '+q.id);
  if(book.count<q.total){
   s.staged=q.total-book.count;book.count=q.total;s.count=book.count;
   hud();
  }
 }else if(q.kind==='inspect'){
  const seen=LeafJobChapters.seen(a.key);
  const n=Array.from({length:q.total},(_,i)=>i+1).find(i=>!seen.includes(q.target+'_'+i));
  if(n!=null){
   x=Math.round(520+(m.width-1040)*n/(q.total+1));s.clue=n;
  }else if(s.count<q.total)throw Error('Inconsistent clues '+q.id);
 }else if(q.kind!=='talk'||j.i!==0)throw Error('Invalid audience '+q.id);
 stand(x);s.input=bindings.talk||'Space';
 return s;
}

// Opt in with LEAF_ROAD_SKILL=1 in a test profile. Use the skill window and
// an unoccupied key only. Cast once on quiet ground, never farm a mob.
async function checkVolley(page,id,shot){
 const card='#jobcard-'+id;
 const press=k=>page.keyboard.press(k),click=sel=>page.locator(sel).first().click({timeout:4500});
 const until=(f,arg)=>page.waitForFunction(f,arg,{timeout:5000,polling:35});
 const before=await page.evaluate(id=>({rank:p.jobSkills?.[id]||0,sp:jobPoints(),listed:activeJobSkills().includes(id),
  available:p.level>=JOB_SKILLS[id]?.min,weapon:p.equipment?.weapon}),id);
 if(!before.listed||!before.available||!before.weapon)throw Error('Unavailable skill '+id+' '+JSON.stringify(before));
 if(!before.rank&&!before.sp)return {id,skipped:'No spare SP in existing profile'};
 await press('KeyK');await click('#tabJob');
 if(!before.rank){
  await click(card+' .invest-button:enabled');
  await until(k=>p.jobSkills[k]>0,id);
 }
 await click(card+' h3');
 await click('#skillsPanel .ls-bind:visible');
 const code=await page.evaluate(()=>{
  const free=[...document.querySelectorAll('#bindingRows [data-code]')]
   .filter(el=>el.getClientRects().length&&!el.disabled).map(el=>el.dataset.code);
  return ['KeyJ','KeyU','KeyB','KeyN','KeyL','KeyH','Digit7','Digit8','Digit9','Digit0']
   .find(key=>free.includes(key)&&!controlOnKey(key));
 });
 if(!code)throw Error('No open key on the skill keyboard');
 await click('#bindingRows [data-code="'+code+'"]');
 await until(({id,code})=>controlOnKey(code)===keyboardControl(id),{id,code});
 await press('Escape');
 await until(id=>!menuOpen&&!window.LeafWindows?.has('skills')&&!Story.paused&&!action&&cool<=0&&
   !(jobCooldowns[id]>0)&&p.mp>=JOB_SKILLS[id].mp,id);
 const mp=await page.evaluate(()=>p.mp);
 await press(code);
 const cast=await page.waitForFunction(id=>action?.kind===id&&jobCooldowns[id]>0&&action,id,{timeout:3200,polling:25});
 try{
  await until(a=>a?.firedVolley===true,cast);
  const info=await page.evaluate(({id,code})=>({id,code,rank:p.jobSkills[id],mpAfter:p.mp,
   cooldown:jobCooldowns[id],slot:activeCharacterSlot,weapon:p.equipment?.weapon}),{id,code});
  if(info.rank!==(before.rank||1)||!(info.cooldown>0)||info.mpAfter>=mp)throw Error('Missing cast receipt '+id);
  await shot('skill-'+id);
  await until(()=>!action);
  return {...info,mpBefore:mp};
 }finally{await cast.dispose().catch(()=>{})}
}

async function continueRoad(page,job,{untilGuild=false}={}){
 if(!['mage','archer','fighter'].includes(job))throw Error('Unsupported route: '+job);
 const [card,secondJob]=promotion(job),start=Date.now();
 const output=process.env.OUTPUT||os.tmpdir(),prefix=path.join(output,'road-'+job);
 fs.mkdirSync(output,{recursive:true});
 const wait=ms=>page.waitForTimeout(ms),press=k=>page.keyboard.press(k);
 const shot=title=>page.screenshot({path:prefix+'-'+title+'.png',timeout:12000});
 const errors=[],onError=e=>errors.push(String(e.stack||e.message).slice(0,700));
 const totals={portals:0,stagedHunts:0,stagedBosses:0,addedXP:0,clues:0,accepts:0,reports:0};
 const log=(event,s,details={},quiet=false)=>{
  const row={event,elapsedMs:Date.now()-start,mode:'accelerated',job,slot:s.slot,level:s.level,
   map:s.map,quest:s.quest,progress:s.progress,...details};
  fs.appendFileSync(prefix+'.jsonl',JSON.stringify(row)+'\n');
  if(!quiet)console.log('road',JSON.stringify(row));
 };
 const skill=process.env.LEAF_ROAD_SKILL==='1'&&({mage:'lightningChain',archer:'fanShot'})[job];
 let owner,last,pending,stamp,chosen=false,volley;
 let changed=start;
 const read=prepare=>page.evaluate(inspect,{owner,prepare});
 page.on('pageerror',onError);
 try{
  await page.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:25000});
  owner=await page.evaluateHandle(anchor,job);
  last=await read(false);
  log('resume',last,{kills:last.kills});
  let recorded=last;
  for(;;){
   const s=last=await read(true);
   if(errors.length)throw Error('Road browser exception: '+errors[0]);
   // The last clue may open dialogue before the quest advances.
   // Observe each journal transition even after the input has been consumed.
   if(s.quest!==recorded.quest&&!s.second&&s.quest&&!s.loading){
    const delta=s.progress.map((v,i)=>v-recorded.progress[i]);
    if(delta.filter(n=>n===1).length!==1||delta.some(n=>n<0||n>1))
     throw Error('Nonsequential journal '+recorded.quest+' to '+s.quest);
    log('journal',s,{previous:recorded.quest},true);recorded=s;
   }
   const token=JSON.stringify([s.map,s.quest,s.count,s.progress,s.level,s.second]);
   if(token!==stamp){changed=Date.now();stamp=token}
   if(Date.now()-start>900000||Date.now()-changed>49000)throw Error('No road progress '+JSON.stringify(s));
   if(s.loading){await wait(75);continue}
   if(s.hp<=0)throw Error('Character fell at '+s.map);
   if(pending){
    if(pending.to){
     if(s.map!==pending.to)throw Error('Portal arrived at '+s.map+' instead of '+pending.to);
     totals.portals++;log('portal',s,{from:pending.map},true);pending=null;
    }else if(pending.quest!==s.quest){
     const diffs=s.progress.map((n,i)=>n-pending.progress[i]);
     if(diffs.filter(n=>n===1).length!==1||diffs.some(n=>n<0||n>1))
      throw Error('Missing or duplicate receipt for '+pending.quest);
     const event=pending.quest.endsWith(':0')?'accept':pending.quest.endsWith(':12')?'report':'receipt';
     if(event==='accept')totals.accepts++;
     if(event==='report')totals.reports++;
     log(event,s,{cleared:pending.quest},event==='receipt');
     pending=null;
    }else if(pending.clue&&s.count>pending.count)pending=null;
   }
   if(s.second){
    if(!chosen||s.second!==secondJob||s.level<30||!s.progress.every(n=>n===13))throw Error('Unexpected promotion '+JSON.stringify(s));
    if(s.map!=='finale_0_0'||!s.finale||s.paused||s.menu){await wait(65);continue}
    if(volley?.code){
     const kept=await page.evaluate(({id,rank,code})=>p.jobSkills?.[id]===rank&&controlOnKey(code)===keyboardControl(id),volley);
     if(!kept)throw Error('Lost learned skill or binding after promotion '+volley.id);
     log('skill-retained',s,volley);
    }
    await shot('promoted');
    if(errors.length)throw Error(errors[0]);
    const result={job,secondJob,level:s.level,map:s.map,kills:s.kills,elapsedMs:Date.now()-start};
    log('promotion',s,{...result,...totals});
    return result;
   }
   if(s.menu==='secondJob'){
    if(chosen){await wait(100);continue}
    if(!s.progress.every(n=>n===13)||s.level<30)throw Error('Premature second-job menu');
    const button=page.locator('#choose'+card);
    await button.waitFor({state:'visible',timeout:6000});await shot('choices');
    chosen=true;pending=null;await button.click({timeout:6000});await wait(120);continue;
   }
   if(s.episode){await press('Escape');await wait(140);continue}
   if(s.dialogue||s.scene){
    // Advance main audiences in person, and take the game's skip in optional
    // field scenes and the post-report village activity. No forced completion.
    const help=s.choice&&s.help;
    if(help){
     await wait(400);await page.locator('.ls-crossroads button').nth(1).click({timeout:3000});
    }else if(s.kind==='talk'&&!s.choice){
     if(s.dialogue)await press('Space');
    }else await press('Escape');
    await wait(62);continue;
   }
   if(s.paused||s.busy||chosen){await wait(70);continue}
   if(s.menu)throw Error('Unexpected menu '+s.menu);
   if(untilGuild&&s.level>=15&&s.progress[0]===13&&!s.to&&s.area===0&&s.quest?.endsWith(':0')&&s.progress[1]===0){
    log('first-section',s,{...totals});return s;
   }
   if(!s.input)throw Error('Missing road action '+JSON.stringify(s));
   totals.addedXP+=s.addedXP||0;
   if(skill&&!volley&&!s.to&&s.level>=25&&s.kind==='talk'&&s.area===0){
    volley=await checkVolley(page,skill,shot);
    log(volley.skipped?'skill-skip':'skill-cast',s,volley);
    continue;
   }
   if(s.to){
    pending=s;await press(s.input);
    await page.waitForFunction(before=>MAPS[p.map].storyId!==before,s.map,{timeout:22500});
   }else{
    if(s.staged){
     if(s.area===6)totals.stagedBosses++;else totals.stagedHunts++;
     log('debug-count',s,{added:s.staged},true);
    }
    if(s.clue)totals.clues++;
    pending=s;await press(s.input);
   }
   await wait(65);
  }
 }catch(e){
  await shot('failure').catch(()=>{});
  if(owner)last=await read(false).catch(()=>last);
  if(last)log('failure',last,{message:e.message,...totals,state:last});
  throw e;
 }finally{
  page.off('pageerror',onError);
  if(owner)await owner.dispose().catch(()=>{});
 }
}
module.exports={continueRoad};
