'use strict';
// Accelerated warrior QA only. Mutates the current TEST slot. No new game,
// quest starts/completions, map loads or promotions are injected here.
// F8 level helper, field counters, 1-HP targets and same-room positioning
// replace grinding. This does not measure combat, difficulty or playtime.
// continueWarrior(page, {until:10|15|20|25|30, output, timeoutMs})
const fs=require('node:fs'),path=require('node:path');

async function continueWarrior(page,{until=30,output=process.env.OUTPUT||'first-warrior',timeoutMs=23*60000}={}){
 const [card,career]=require('./promotion.cjs')('warrior');
 if(![10,15,20,25,30].includes(until))throw Error('Unknown warrior milestone '+until);
 fs.mkdirSync(output,{recursive:true});
 const start=Date.now(),wait=n=>page.waitForTimeout(n),key=k=>page.keyboard.press(k);
 const loc=q=>page.locator(q).first(),click=async q=>loc(q).click({timeout:3500});
 const shot=name=>page.screenshot({path:path.join(output,'warrior-'+name+'.jpg'),quality:74,timeout:10000});
 const seen=new Set(),errors=[];
 const onError=err=>errors.push(String(err.stack||err).slice(0,900));
 page.on('pageerror',onError);
 let state,signature,change=start,previous,baseline;
 const owner=await page.evaluateHandle(()=>{
  if(!started||activeCharacterSlot<0||!p?.story?.journal||p.job&&p.job!=='warrior'||p.secondJob)
   throw Error('Expected the active first-play warrior test character');
  const w=p.story.journal.windhaven;
  if(!p.job&&w?.arrivedJob!=='warrior'&&MAPS[p.map].storyId!=='landing_warrior')throw Error('Wrong dock');
  const identity={hero:p,slot:activeCharacterSlot,god:Story.god};
  Story.god=true;
  return identity;
 });
 function log(event,detail){
  const entry={time:new Date().toISOString(),seconds:+((Date.now()-start)/1000).toFixed(2),event,...state,detail};
  fs.appendFileSync(path.join(output,'warrior-play.jsonl'),JSON.stringify(entry)+'\n');
  if(event!=='input')console.log('warrior',entry.seconds,event,entry.map,entry.level,entry.palace,entry.patrol,entry.harvest,entry.task,detail||'');
 }
 async function equip(){
  await key('KeyI');await wait(310);
  const sel='.ll-objective:visible';
  if(!await loc(sel).isVisible()&&await loc('#inventoryDetails .skill-tab:has-text("장비")').isVisible())await click('#inventoryDetails .skill-tab:has-text("장비")');
  await loc(sel).dblclick({timeout:4000});await wait(250);
  if(await page.evaluate(()=>menuOpen||window.LeafWindows?.has('inventory')))await key('Escape');
  await wait(250);
 }
 function done(s){
  return s.job==='warrior'&&({10:true,15:s.map==='boriyeoul'&&s.level>=15,20:s.map==='ashgate'&&s.level>=20,
   25:s.map==='dawnwall'&&s.level>=25,30:s.second===career&&s.map==='finale_0_0'})[until];
 }

 async function snapshot(){
  return page.evaluate(owner=>{
   if(!started||p!==owner.hero||activeCharacterSlot!==owner.slot)throw Error('Test slot or player changed during warrior QA');
   const m=MAPS[p.map],place=m.storyId,j=p.story.journal,w=j.windhaven||{},h=j.harvest,book=j.pilgrimage?.dawnwall;
   const reading=!!StoryDialogue.active(),scene=!!StoryEvents.active(),loading=!!window.leafLoading;
   const menu=menuOpen||['inventory','equipment','character','skills','settings','codex'].find(k=>window.LeafWindows?.has(k));
   const episode=!!window.LeafEpisodes?.active(),paused=!!Story.paused;
   const options=[...document.querySelectorAll('.ls-crossroads button')].map(b=>b.textContent.trim());
   const ready=!loading&&!reading&&!scene&&!paused&&!menu&&!episode&&p.hp>0&&!action;
   const dawn=m.journey?.key==='dawnwall',q=dawn?LeafJobChapters.active()?.current():null;
   const result={slot:owner.slot,map:place,room:p.map,width:m.width,level:p.level,xp:p.xp,job:p.job,second:p.secondJob,x:Math.round(p.x),y:Math.round(p.y),
    hp:p.hp,max:maxHP(),mp:p.mp,dir:p.dir,potions:p.potions,coins:p.coins,started,loading,reading,scene,paused,menu,episode,options,
    action:!!action,attacking:cool>0,gate:!!w.gatePermit,city:!!w.cityIntro,fountain:!!p.story.springs?.active?.spring_caldeon,
    palace:w.palaceStep,rabbits:w.rabbitKills,rabbitScene:w.rabbitScene,dust:[w.roomDust,w.atonementDust,w.dustCleared,w.academyDust],
    patrol:w.patrol?.stage,n:w.patrol?.count,training:!!w.patrol?.training15,orders:w.patrol?.paid,
    harvest:h?.i,accepted:h?.accepted,kills:h?.kills,items:h?.items,sites:h?.sites,award:h?.paid?.[10],receipts:h?.paid,
    road:dawn?m.journey.i:null,task:q?.id,target:q?.map,kind:q?.kind,total:q?.total,promotion:q?.promotion,
    count:book?.count,chapter:book?.step,decision:book?.reunion?.pick,help:book?.reunion?.help,
    advance:!!document.querySelector('[id^="choose"]:is(#chooseDarkKnight,#chooseBladeDancer,#choosePaladin)')?.getClientRects().length};
   if(!ready||p.secondJob)return result;
   function walk(x,button,label,dir){
    if(!Number.isFinite(x))throw Error('Missing field location '+label+' at '+place);
    result.intent={x,button,label,dir};return result;
   }
   function filled(why){
    result.dev=why;save();hud();return result;
   }
   function train(level){
    if(!p.job||p.level>=level||level>30)throw Error('Unexpected level change');
    LeafWarriorLab.level(level);
    return filled('F8 level '+result.level+' -> '+level);
   }
   function strike(enemy,label){
    if(!enemy||cool>0)return result;
    const dir=enemy.x>m.width-80?1:enemy.x<80?-1:enemy.x<p.x?-1:1;
    result.dev=label+' HP '+enemy.hp+' -> 1';
    enemy.hp=1;
    return walk(enemy.x-dir*44,'KeyX',label,dir);
   }
   if(!p.job&&LeafChapter.needsBroom()){
    if(!LeafChapter.broomWorn()){result.equip=true;return result}
    const dust=mobs.filter(v=>v.dust&&v.alive&&LeafChapter.sweep(v,'basic'));
    // The last sweep in each room is a normal broom attack.
    if(dust.length>1){
     const name=({4:'dustCleared',7:'roomDust',8:'academyDust',14:'atonementDust'})[w.palaceStep];
     if(!name)throw Error('Unknown sweeping objective');
     for(const d of dust.slice(1)){w[name]=(w[name]||0)|(1<<d.dustIndex);d.alive=false;d.hp=0}
     return filled(name+' '+(dust.length-1)+' dust');
    }
    return strike(dust[0],'빗자루');
   }
   if(!p.job&&w.palaceStep===11&&m.rabbit){
    const kills=w.rabbitKills,total=kills.clover+kills.fluff;
    if(total>=25&&w.rabbitScene!=='last')return result;
    if(w.rabbitScene==='last'){
     if(total<29){
      const last=mobs.find(v=>v.alive&&v.site?.last);
      if(!last)return result;
      kills.clover=last.monsterId==='cloverRabbit'?14:15;
      kills.fluff=29-kills.clover;
      return filled('야영지 마지막 무리 29/30');
     }
     return strike(mobs.find(v=>v.alive&&v.site?.last),'야영지 마지막 토끼');
    }
    const species=m.rabbit==='cloverRabbit'?'clover':'fluff';
    const n=Math.min(15,kills[species]+25-total);
    if(kills[species]<n-1){kills[species]=n-1;return filled(species+' '+(n-1)+'/'+n)}
    if(kills[species]<n)return strike(mobs.find(v=>v.alive&&v.monsterId===m.rabbit&&Math.abs(v.y-GROUND)<45),'야영지 '+species);
   }
   if(!p.job||!h&&w.patrol?.stage!==9){
    const patrol=p.job==='warrior'&&LeafChapter.patrol();
    if(patrol){
     if((patrol.stage===3||patrol.stage===4)&&p.level<13)return train(13);
     if(patrol.stage===8&&p.level<15)return train(15);
     if(patrol.monster&&patrol.field===place&&!patrol.ready){
      w.patrol.count=patrol.total??60;
      return filled('기사단장 '+patrol.monster+' '+w.patrol.count);
     }
    }
    const focus=LeafHarbor.capitalFocus(place);
    if(focus?.length)return walk(focus[0],focus[2]==='dropThrough'?'ArrowDown':'Space',focus[3]);
    return result;
   }
   if(h&&h.i!==22){
    const row=LeafHarvest.log().find(row=>row.id==='harvest:'+(h.i+1));
    if(!row)return result;
    result.title=row.title;result.status=row.status;
    if(row.level>p.level)return train(row.level);
    if(h.accepted&&row.map===p.map&&row.status==='active'){
     const kills=row.objectives.find(o=>o.kind==='kill'),items=row.objectives.find(o=>o.kind==='collect');
     if(place==='ag_keep'&&kills&&h.kills<kills.total)
      return strike(mobs.find(v=>v.alive&&v.roadBoss&&!v.roadRematch),'아르덴');
     if(kills&&h.kills<kills.total||items&&h.items<items.total){
      if(kills)h.kills=kills.total;
      if(items)h.items=items.total;
      return filled(row.title+' '+h.kills+' kills, '+h.items+' items');
     }
    }
    const g=LeafHarvest.guidance();
    if(g?.length)return walk(g[2],g[0]==='pickup'?'KeyZ':g[5]?'ArrowDown':'Space',g[1]);
    return result;
   }
   if(h?.i===22&&place==='caldeonAcademy'){
    const door=LeafRoads.gates().find(d=>MAPS[d.to]?.storyId==='dawnwall');
    if(door)return walk(door.x,'ArrowDown','동문 진입');
   }
   if(!q)return result;
   if(p.level<q.level)return train(q.level);
   if(q.map!==place){
    const door=LeafRoads.gates().at(-1);
    if(door)return walk(door.x,'ArrowDown',MAPS[door.to]?.name);
    return result;
   }
   if(q.kind==='talk')return walk(m.width/2,'Space',q.label);
   if(q.kind==='kill'&&book.count<q.total){
    if(q.total===1)return strike(mobs.find(v=>v.alive&&v.roadBoss&&!v.roadRematch&&v.monsterId===q.target),'동문 보스');
    book.count=q.total;
    return filled(q.label+' '+q.total);
   }
   if(q.kind==='inspect'&&book.count<q.total){
    const g=LeafRoads.guidance();
    if(g?.length)return walk(g[2],'Space',g[1]);
    return result;
   }
   const r=window.LeafReunion?.field();
   if(r)result.reunion=r.phase;
   // Space away from the marker opens the built-in assistance choice.
   const x=r?.phase==='action'?(r.x>m.width/2?230:m.width-230):m.width/2;
   return walk(x,'Space',r?.tip||q.label);
  },owner);
 }

 async function step(s){
  if(s.dev)log('developer',s.dev);
  if(s.loading)return wait(95);
  if(!s.hp)throw Error('Unexpected death in accelerated warrior QA');
  if(s.options.length){
   const help=s.options.findIndex(t=>/도움을 받|맡기|간단히|나중에|다음에/.test(t));
   const index=help<0?0:help;
   log('choice',s.options[index]);await wait(390);
   await page.locator('.ls-crossroads button').nth(index).click({timeout:3500});
   return wait(145);
  }
  if(s.menu==='secondJob'||s.advance&&s.promotion){
   if(s.level<30||s.chapter!==13)throw Error('2nd promotion opened before final report');
   await shot('second-job');log('promotion-choice',career);
   await click('#choose'+card);return wait(450);
  }
  if(s.scene||s.reading||s.episode){
   // Retain the boss epilogue decision, skip its cutscene walk and the feast.
   const choiceIntro=s.task==='vow:dawnwall:11'&&s.count===1&&s.decision==null;
   const code=s.episode||s.scene&&!choiceIntro?'Escape':'Space';
   if(s.harvest===10&&s.scene&&!seen.has('feast')){
    seen.add('feast');log('festival-skip',code);await shot('festival-skip');
   }
   if(!previous?.scene||!s.scene&&!previous?.reading)log('input',code);
   await key(code);return wait(130);
  }
  if(s.menu){log('close-menu',s.menu);await key('Escape');return wait(205)}
  if(s.equip){log('equip','broom');return equip()}
  if(!s.intent)return wait(90);
  const positioned=await page.evaluate(({owner,room,intent})=>{
   if(p!==owner.hero||activeCharacterSlot!==owner.slot||p.map!==room||!started||
      window.leafLoading||Story.paused||StoryEvents.active()||StoryDialogue.active()||menuOpen||action)return false;
   const {x,dir}=intent;
   if(x<0||x>MAPS[room].width)throw Error('Invalid local target '+x);
   if(typeof TerrainTraversal!=='undefined')TerrainTraversal.detach();
   Object.assign(p,{x,y:GROUND,dir:dir||Math.sign(x-p.x)||p.dir,vx:0,vy:0});
   cam=cameraForPlayer();
   return true;
  },{owner,room:s.room,intent:s.intent});
  if(!positioned)return;
  log('input',s.intent);
  await key(s.intent.button);
  await wait(s.intent.button==='ArrowDown'?230:s.intent.button==='KeyX'?240:135);
 }
 function audit(s){
  if(!baseline){baseline=s;log('start',{until,mode:'F8 / same-map positioning / real reports, portals and promotions'})}
  const old=previous;
  if(!old||old.map!==s.map)log('enter',old?.map);
  if(old&&s.job!==old.job)log('first-job',s.job);
  if(old&&s.second!==old.second)log('second-job',s.second);
  if(old&&s.patrol!==old.patrol)log('commander',{from:old.patrol,to:s.patrol,paid:s.orders?.[old.patrol]});
  if(old&&s.harvest===old.harvest&&s.accepted&&!old.accepted)log('accepted',s.title);
  if(old&&old.harvest!=null&&s.harvest!==old.harvest){
   const paid=s.receipts?.[old.harvest];
   if(!(paid>0))throw Error('Missing report receipt for harvest '+old.harvest);
   log('report',{from:old.harvest,to:s.harvest,paid});
   if(old.harvest===10){
    if(s.harvest!==11||!(s.award>0))throw Error('Invalid festival handoff');
    log('festival-complete',{paid,cinematic:'skipped'});
   }
  }
  if(old?.award&&old.award!==s.award)throw Error('Festival receipt changed');
  if(old&&s.chapter!==old.chapter)log('dawnwall',{from:old.chapter,to:s.chapter});
  if(old&&s.palace!==old.palace)log('palace',s.palace);
  const k=JSON.stringify([s.map,s.gate,s.city,s.fountain,s.job,s.second,s.level,s.palace,s.rabbits,s.rabbitScene,s.dust,s.patrol,s.n,s.training,
   s.harvest,s.accepted,s.kills,s.items,s.sites,s.task,s.count,s.chapter,s.decision,s.help]);
  if(k!==signature){signature=k;change=Date.now()}
 }
 try{
  while(Date.now()-start<timeoutMs){
   const s=state=await snapshot();
   if(errors.length)throw Error(errors[0]);
   audit(s);
   if(!s.loading&&['landing_warrior','caldeonAcademy','boriyeoul','ashgate','ag_keep','dawnwall','finale_0_0'].includes(s.map)&&!seen.has(s.map)){
    seen.add(s.map);await shot(s.map);
   }
   if(!s.loading&&!s.paused&&!s.scene&&!s.reading&&!s.menu&&done(s)){
    if(until>=15&&baseline.patrol==null&&![1,2,5,6,7].every(n=>s.orders?.[n]>0))throw Error('Missing commander reports');
    if(until>=20&&!(s.award>0))throw Error('Missing festival receipt');
    if(until>=25&&s.harvest!==22)throw Error('Missing academy report');
    if(until===30&&(s.chapter!==13||s.level<30))throw Error('Missing dawnwall report or promotion');
    await shot('level-'+until);log('complete');return s;
   }
   if(!s.loading&&Date.now()-change>45000)throw Error('Warrior progression stalled '+signature);
   await step(s);previous=s;
  }
  throw Error('Warrior play deadline exceeded');
 }catch(e){log('error',String(e));await shot('failure').catch(()=>{});throw e}
 finally{
  page.off('pageerror',onError);
  await page.evaluate(o=>{Story.god=o.god},owner).catch(()=>{});
  await owner.dispose().catch(()=>{});
 }
}
module.exports={continueWarrior};
