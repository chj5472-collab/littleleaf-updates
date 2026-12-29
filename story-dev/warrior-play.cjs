'use strict';
// Start on a real landing_warrior save. The page is observed only.
// continueWarrior(page, {until:10|15|20|25|30, output, timeoutMs})
const fs=require('node:fs'),path=require('node:path');

async function continueWarrior(page,{until=30,output=process.env.OUTPUT||'first-warrior',timeoutMs=5*3600000}={}){
 if(![10,15,20,25,30].includes(until))throw Error('Unknown warrior milestone '+until);
 fs.mkdirSync(output,{recursive:true});
 const start=Date.now(),wait=n=>page.waitForTimeout(n),key=k=>page.keyboard.press(k);
 const hold=async(k,n)=>{await page.keyboard.down(k);try{await wait(n)}finally{await page.keyboard.up(k)}};
 const loc=q=>page.locator(q).first(),click=async q=>loc(q).click({timeout:3500});
 const shot=name=>page.screenshot({path:path.join(output,'warrior-'+name+'.jpg'),quality:74,timeout:10000});
 const seen=new Set(),errors=[];
 const onError=err=>errors.push(String(err.stack||err).slice(0,900));
 page.on('pageerror',onError);
 let stocked='',state,stage,signature,feast=false,award=0,change=start,heartbeat=0,trained=0,drank=0,shopping=false,skipShop='',lastMap;
 function log(event,detail){
  const {foes,...summary}=state||{};
  const entry={time:new Date().toISOString(),seconds:Math.round((Date.now()-start)/1000),event,...summary,detail};
  fs.appendFileSync(path.join(output,'warrior-play.jsonl'),JSON.stringify(entry)+'\n');
  console.log('warrior',entry.seconds,event,entry.map,entry.level,entry.palace,entry.patrol,entry.harvest,entry.task,entry.xp,entry.hp,entry.coins,entry.potions,detail||'');
 }
 async function snapshot(){
  return page.evaluate(()=>{
   const m=MAPS[p.map],j=p.story?.journal||{},w=j.windhaven||{},h=j.harvest,place=m.storyId;
   const reading=!!StoryDialogue.active(),scene=!!StoryEvents.active(),loading=!!window.leafLoading;
   const menu=menuOpen||['inventory','equipment','character','skills','settings','codex'].find(k=>window.LeafWindows?.has(k));
   const awake=started&&!loading&&!reading&&!scene&&!Story.paused&&!menu&&p.hp>0;
   const dawn=m.journey?.key==='dawnwall',chapter=dawn&&awake?LeafJobChapters.active():null;
   const q=chapter?.current(),a=chapter?LeafJobChapters.archive():null;
   const guide=awake&&h&&h.i!==22?LeafHarvest.guidance():null;
   const focus=awake&&!h&&w.patrol?.stage!==9?LeafHarbor.capitalFocus(place):null;
   const vendor=m.shops?.find(s=>s.target==='caldeon_potion'||s.generalStore);
   const canDouble=!!p.jobSkills?.doubleAttack&&p.mp>=11&&(!jobCooldowns.doubleAttack||jobCooldowns.doubleAttack<=0);
   const shopOpen=!!document.querySelector('dialog.ll-shop[open]');
   const enemies=awake?mobs.filter(v=>v.alive&&Math.abs(v.y-p.y)<68).map(v=>({
    x:Math.round(v.x),id:v.monsterId,dust:!!v.dust,last:!!v.site?.last,hp:v.hp
   })):[];
   return {map:place,width:m.width,level:p.level,xp:p.xp,job:p.job,second:p.secondJob,x:Math.round(p.x),y:Math.round(p.y),
    hp:p.hp,max:maxHP(),mp:p.mp,dir:p.dir,potions:p.potions,coins:p.coins,started,loading,reading,scene,paused:!!Story.paused,menu,
    cut:document.querySelector('#leaf-scene canvas[data-cut]')?.dataset.cut,action:!!action,attacking:cool>0,
    rock:typeof rockCool!=='undefined'&&rockCool<=0,skills:p.jobSkills,canDouble,
    palace:w.palaceStep,rabbits:w.rabbitKills,rabbitScene:w.rabbitScene,dust:[w.roomDust,w.atonementDust,w.dustCleared,w.academyDust],
    broom:awake&&!p.job&&LeafChapter.needsBroom()&&!LeafChapter.broomWorn(),
    patrol:w.patrol?.stage,n:w.patrol?.count,harvest:h?.i,accepted:h?.accepted,kills:h?.kills,items:h?.items,sites:h?.sites,
    award:h?.paid?.[10],guide,focus,foes:enemies,vendor:place==='ashgate'?330:vendor?.x,spring:m.spring&&!p.story.springs?.active?.[m.spring.id]?m.spring.x:null,healAt:m.spring?.x,
    road:dawn?m.journey.i:null,task:q?.id,target:q?.map,kind:q?.kind,total:q?.total,promotion:q?.promotion,
    count:dawn?LeafJobChapters.tally('dawnwall'):null,door:chapter?LeafRoads.gates().at(-1)?.x:null,
    archive:a&&(!a.rows||a.rows.some(row=>['ready','available'].includes(row.status)))?a.x:null,
    shop:shopOpen,workshop:!!document.querySelector('dialog.lfw[open]')};
  });
 }
 async function move(s,x,button){
  if(!Number.isFinite(x))throw Error('Missing destination '+button);
  if(s.y<554){await hold('ArrowDown',400);return}
  const d=x-s.x;
  if(button==='ArrowDown'&&s.y===574&&Math.abs(d)>235&&s.foes.some(m=>(m.x-s.x)*Math.sign(d)>0&&(m.x-s.x)*Math.sign(d)<181)){
   const dir=d>0?'ArrowRight':'ArrowLeft';
   await page.keyboard.down(dir);try{await key('ArrowUp');await wait(830)}finally{await page.keyboard.up(dir)}
   return;
  }
  if(Math.abs(d)>21)return hold(d<0?'ArrowLeft':'ArrowRight',Math.min(720,Math.max(48,Math.abs(d)*3.5)));
  await key(button);await wait(button==='ArrowDown'?600:300);
 }
 async function invest(){
  await key('KeyK');await wait(260);
  if(await loc('#tabJob').isVisible()){
   await click('#tabJob');await wait(120);
   for(const id of ['doubleAttack','vitality','megaSlash','earthQuake','crescentSlash','ironGuard']){
    const q='#jobcard-'+id+' .invest-button:enabled:visible';
    for(let i=0;i<5&&await loc(q).isVisible();i++){await click(q);await wait(130)}
   }
  }
  if(await page.evaluate(()=>menuOpen||window.LeafWindows?.has('skills')))await key('Escape');
  await wait(210);await key('KeyO');await wait(290);
  const b='.stat-board-header .invest-button:enabled:visible';
  if(await loc(b).isVisible()){await click(b);await wait(220)}
  if(await page.evaluate(()=>menuOpen||['equipment','character'].some(k=>window.LeafWindows?.has(k))))await key('Escape');
  await wait(210);
 }
 async function equip(){
  await key('KeyI');await wait(310);
  const sel='.ll-objective:visible';
  if(!await loc(sel).isVisible()&&await loc('#inventoryDetails .skill-tab:has-text("장비")').isVisible())await click('#inventoryDetails .skill-tab:has-text("장비")');
  await loc(sel).dblclick({timeout:4000});await wait(250);
  if(await page.evaluate(()=>menuOpen||window.LeafWindows?.has('inventory')))await key('Escape');
  await wait(250);
 }
 async function purchase(s){
  const potion='.lm-buy:visible:has-text("혼합 물약")';
  if(await loc(potion).isVisible()){
   await click(potion);await wait(210);
   if(await loc('.lm-count:visible').isVisible()){
    const input=loc('.lm-count:visible'),max=Number(await input.getAttribute('max'))||Math.floor(s.coins/8);
    await input.click();await key('Control+a');await page.keyboard.type(String(Math.max(1,Math.min(max,90-s.potions))));
    await click('.lm-confirm:visible');await wait(310);
   }
  }
  if(await loc('.ll-shop-head button:last-child:visible').isVisible())await click('.ll-shop-head button:last-child:visible');
  else await key('Escape');
  await wait(310);skipShop=s.map;shopping=false;
 }
 async function resupply(s){
  const tab='dialog.lfw[open] button:text-is("보급품")';
  if(await loc(tab).isVisible())await click(tab);
  const row='.lfw-line:has-text("혼합 물약") button:has-text("5개"):enabled';
  for(let i=0;i<16&&await loc(row).isVisible();i++){
   await click(row);await click('.lfw-list button:has-text("구매 확정")');await wait(100);
  }
  await click('dialog.lfw[open] button:text-is("닫기")');await wait(300);
  skipShop=s.map;shopping=false;
 }
 async function fight(s){
  const list=s.foes.filter(v=>s.rabbitScene!=='last'||v.last);
  const mob=list.sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
  if(!mob){await key('KeyZ');await wait(290);return}
  const dx=mob.x-s.x,r=Math.abs(dx),dir=dx<0?'ArrowLeft':'ArrowRight';
  if(s.action){await key('KeyZ');await wait(100);return}
  if(!s.job&&!mob.dust&&s.rock&&!s.attacking&&r>105&&r<330&&dx*s.dir>0){await key('KeyC');await wait(210);return}
  if(r>(mob.dust?52:75)||dx*s.dir<0){
   await key('KeyZ');await hold(dir,Math.min(480,Math.max(52,(r-34)*3.4)));return
  }
  if(!s.attacking){
   await key(s.canDouble?'KeyA':'KeyX');
  }
  await key('KeyZ');await wait(110);
 }
 function done(s){
  return s.job==='warrior'&&({10:true,15:s.map==='boriyeoul'&&s.level>=15,20:s.map==='ashgate'&&s.level>=20,
   25:s.map==='dawnwall'&&s.level>=25,30:s.second==='darkKnight'&&s.map==='finale_0_0'})[until];
 }
 async function step(s){
  if(!s.started||s.loading)return wait(230);
  if(s.reading||s.scene&&s.harvest!==10){await key('Space');return wait(275)}
  if(s.menu==='secondJob'){await click('#chooseDarkKnight');return wait(900)}
  if(s.shop&&shopping)return purchase(s);
  if(s.workshop&&shopping)return resupply(s);
  if(s.paused&&!s.menu)return wait(220);
  if(s.menu){await key('Escape');return wait(320)}
  if(!s.hp)return wait(600);
  if(s.hp<Math.min(s.max-48,s.max*.52)&&s.potions>0&&Date.now()-drank>800){await key('Digit1');drank=Date.now()}
  if(s.broom)return equip();
  if(s.job==='warrior'&&!s.second&&trained<s.level&&!s.action&&s.hp>s.max*.45){
   trained=s.level;return invest();
  }
  if(s.job&&s.spring!=null&&['ashgate','boriyeoul','dawnwall'].includes(s.map))return move(s,s.spring,'Space');
  if(s.job&&s.healAt!=null&&s.hp<s.max-12&&['ashgate','dawnwall','boriyeoul'].includes(s.map))return move(s,s.healAt,'Space');
  if(s.job&&(s.vendor!=null||s.road===0)&&s.potions<40&&s.coins>=40&&skipShop!==s.map){
   shopping=true;return move(s,s.vendor??330,'Space');
  }
  // Keep the main destination. Returning for another four potions at every
  // crossing could consume the entire stock before leaving the first map.
  if(s.map==='ag_road'&&s.potions<5&&s.harvest!==22&&s.guide?.[5]&&s.guide[2]<s.width/2){
   const leg=s.harvest+':'+s.accepted;
   if(leg!==stocked&&s.coins>=120){stocked=leg;return move(s,s.width-150,'ArrowDown')}
  }
  if(s.road===1&&s.potions<4&&s.coins<120&&s.target!=='dawnwall'&&s.hp>s.max*.35)return fight(s);
  if(s.focus?.length)return move(s,s.focus[0],s.focus[2]==='dropThrough'?'ArrowDown':'Space');
  if(s.guide?.length)return move(s,s.guide[2],s.guide[0]==='pickup'?'KeyZ':s.guide[5]?'ArrowDown':'Space');
  if(s.harvest===22&&!s.second){
   if(s.map==='caldeonAcademy')return move(s,1200,'ArrowDown');
   if(s.road!==null){
    if(s.archive!=null)return move(s,s.archive,'Space');
    if(s.promotion&&s.level<30){
     if(s.road===4)return fight(s);
     return move(s,s.road<=3||s.road===6?150:s.width-150,'ArrowDown');
    }
    if(s.target!==s.map)return move(s,s.door,'ArrowDown');
    if(s.kind==='talk')return move(s,s.width/2,'Space');
    if(s.count>=s.total)return move(s,s.x,'Space');
    if(s.kind==='inspect')return move(s,Math.round(520+(s.width-1040)*(s.count+1)/(s.total+1)),'Space');
   }
  }
  return fight(s);
 }
 try{
 await page.evaluate(()=>{
  const open=window.LeafFeastStage.open;
  window.LeafFeastStage.open=function(...args){
   const stage=open.apply(this,args),frame=stage.frame;
   stage.frame=function(...params){
    const result=frame.apply(this,params);
    const canvas=document.querySelector('#leaf-scene canvas');
    if(canvas?.isConnected&&canvas.width&&canvas.height)canvas.dataset.cut=params[0];
    return result;
   };
   return stage;
  };
 });
  log('start',until);
  while(Date.now()-start<timeoutMs){
   const s=state=await snapshot(),now=Date.now();
   if(errors.length)throw Error(errors[0]);
   if(s.map!==lastMap){lastMap=s.map;skipShop='';shopping=false}
   const k=[s.map,s.job,s.level,s.palace,s.patrol,s.harvest,s.accepted,s.rabbitScene,s.task].join('/');
   const progress=JSON.stringify([s.coins,s.potions,s.job,s.level,s.xp,s.palace,s.dust,s.patrol,s.n,s.rabbits,s.harvest,s.accepted,s.items,s.kills,s.sites,s.count,s.cut]);
   if(progress!==signature){signature=progress;change=now}
   if(!s.loading&&!s.reading&&!s.scene&&k!==stage){stage=k;log('stage');heartbeat=now}
   if(now-heartbeat>=60000){log('running');heartbeat=now}
   if(s.harvest===10&&!s.scene&&!s.loading)feast=true;
   if(feast&&s.harvest===11&&!s.scene&&!s.loading){
    const cues=await page.evaluate(()=>LeafFeast.cuts.map(row=>row[0]));
    const missing=cues.filter(id=>!seen.has(id));
    if(missing.length||!(s.award>0))throw Error('Incomplete festival '+JSON.stringify({missing,award:s.award}));
    award=s.award;feast=false;log('festival-complete',cues.length);
   }
   if(award&&s.award!==award)throw Error('Festival receipt changed');
   if(s.cut&&!seen.has(s.cut)){seen.add(s.cut);log('cut',s.cut)}
   if(!s.loading&&['landing_warrior','boriyeoul','ashgate','dawnwall'].includes(s.map)&&!seen.has(s.map)){
    seen.add(s.map);await shot(s.map);
   }
   if(!s.loading&&!s.paused&&!s.scene&&!s.reading&&done(s)){await shot('level-'+until);log('complete');return s}
   if(now-change>240000)throw Error('Warrior progression stalled '+stage);
   await step(s);
  }
  throw Error('Warrior play deadline exceeded');
 }catch(e){log('error',String(e));await shot('failure').catch(()=>{});throw e}
 finally{page.off('pageerror',onError)}
}
module.exports={continueWarrior};
