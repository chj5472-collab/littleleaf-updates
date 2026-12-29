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
 let farming=false,returning=false,prepared=false,lastHit,loot,gearAt=0,state,stage,signature,feast=false,award=0,change=start,heartbeat=0,trained=0,drank=0,shopping=false,skipShop='',lastMap;
 function log(event,detail){
  const {foes,...summary}=state||{};
  const entry={time:new Date().toISOString(),seconds:Math.round((Date.now()-start)/1000),event,...summary,detail};
  fs.appendFileSync(path.join(output,'warrior-play.jsonl'),JSON.stringify(entry)+'\n');
  console.log('warrior',entry.seconds,event,entry.map,entry.level,entry.palace,entry.patrol,entry.harvest,entry.task,entry.xp,entry.hp,entry.coins,entry.potions,entry.hpStock,entry.defense,entry.kills,entry.count,detail||'');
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
   const canDouble=!!p.jobSkills?.doubleAttack&&p.mp>=JOB_SKILLS.doubleAttack.mp&&(!jobCooldowns.doubleAttack||jobCooldowns.doubleAttack<=0);
   const shopOpen=!!document.querySelector('dialog.ll-shop[open]');
   const lanes=dawn&&awake&&m.journey.hunt?.slots;
   const closeFoe=lanes&&mobs.filter(v=>v.alive&&v.road&&v.base>=GROUND-110)
    .sort((a,b)=>(a.base===p.y?0:360)+Math.abs(a.x-p.x)-(b.base===p.y?0:360)-Math.abs(b.x-p.x))[0];
   const ledge=closeFoe&&closeFoe.base<GROUND-70&&lanes[closeFoe.lane]?{x:lanes[closeFoe.lane].x,y:closeFoe.base}:null;
   const enemies=awake?mobs.filter(v=>v.alive&&Math.abs(v.y-p.y)<68).map(v=>({
    x:Math.round(v.x),id:v.monsterId,dust:!!v.dust,last:!!v.site?.last,hp:v.hp
   })):[];
   return {map:place,width:m.width,level:p.level,xp:p.xp,job:p.job,second:p.secondJob,x:Math.round(p.x),y:Math.round(p.y),
    hp:p.hp,max:maxHP(),mp:p.mp,maxMP:maxMP(),defense:defense(),totalKills:p.kills||0,
    hpStock:p.story?.consumables?.counts?.hp_potion||0,hpKey:bindings.supply_hp_potion,potionKey:bindings.potion,dir:p.dir,potions:p.potions,coins:p.coins,started,loading,reading,scene,paused:!!Story.paused,menu,
    cut:document.querySelector('#leaf-scene canvas[data-cut]')?.dataset.cut,action:!!action,attacking:cool>0,
    rock:typeof rockCool!=='undefined'&&rockCool<=0,skills:p.jobSkills,canDouble,
    palace:w.palaceStep,rabbits:w.rabbitKills,rabbitScene:w.rabbitScene,dust:[w.roomDust,w.atonementDust,w.dustCleared,w.academyDust],
    broom:awake&&!p.job&&LeafChapter.needsBroom()&&!LeafChapter.broomWorn(),
    patrol:w.patrol?.stage,n:w.patrol?.count,harvest:h?.i,accepted:h?.accepted,kills:h?.kills,items:h?.items,sites:h?.sites,
    award:h?.paid?.[10],guide,focus,ledge,foes:enemies,vendor:place==='ashgate'?330:vendor?.x,spring:m.spring&&!p.story.springs?.active?.[m.spring.id]?m.spring.x:null,healAt:m.spring?.x,
    seen:chapter?LeafJobChapters.seen('dawnwall'):[],clue:q?.target,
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
  if(Math.abs(d)>21)return hold(d<0?'ArrowLeft':'ArrowRight',Math.min(s.foes.length?205:720,Math.max(48,Math.abs(d)*3.05)));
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
 // Collect only earned rewards and use the same visible equipment arrows
 // a player sees. Never sell, reroll, or destroy existing items.
 async function prepare(s){
  prepared=true;
  await key('KeyY');await wait(300);
  if(await loc('#leaf-medals[open]').isVisible()){
   const take='#leaf-medals footer button:enabled';
   if(await loc(take).isVisible()){await click(take);await wait(270)}
   await click('#leaf-medals header button');await wait(260);
  }
  await key('KeyI');await wait(310);
  const tab='#inventoryDetails .skill-tab:visible:text-is("장비")';
  if(await loc(tab).isVisible())await click(tab);
  const up='#inventoryDetails button.ll-cell:has(.lb-up):not([aria-pressed="true"]):visible';
  for(let i=0;i<10&&await loc(up).isVisible();i++){
   await loc(up).dblclick({timeout:3500});await wait(330);
  }
  if(await page.evaluate(()=>menuOpen||window.LeafWindows?.has('inventory')))await key('Escape');
  await wait(300);gearAt=s.totalKills+45;
  state=await snapshot();log('prepared');
 }
 async function bindHP(){
  await key('KeyI');await wait(310);
  const tab='#inventoryDetails .skill-tab:visible:text-is("소비")';
  if(await loc(tab).isVisible())await click(tab);
  await loc('#inventoryDetails [data-supply="hp_potion"]').click({button:'right',timeout:4000});
  const free='.lsu-keys button[title="등록"]:enabled:visible';
  const two=free+':text-is("2")';
  await click(await loc(two).isVisible()?two:free);
  await wait(280);
  if(await page.evaluate(()=>menuOpen||window.LeafWindows?.has('inventory')))await key('Escape');
  await wait(280);
  state=await snapshot();if(!state.hpKey)throw Error('HP potion has no shortcut after binding');
  log('bound-hp',state.hpKey);
 }
 async function resupply(s){
  const tab='dialog.lfw[open] button:text-is("보급품")';
  if(await loc(tab).isVisible())await click(tab);
  const shop=page.locator('dialog.lfw[open]');
  // HP potion restores 150 for ten coins. Keep some mixed potions for MP.
  let wallet=s.coins,bought=0,mixed=0;
  async function order(name,amount,price){
   const row=shop.locator('.lfw-line').filter({hasText:name}).filter({hasNotText:'작은'});
   let left=Math.min(amount,Math.floor(wallet/price)),n=0;
   while(left>0){
    const pack=left>=5?5:1;
    await row.getByRole('button',{name:new RegExp('^'+pack+'개')}).click({timeout:4000});
    await click('.lfw-list button:has-text("구매 확정")');await wait(170);
    wallet-=price*pack;n+=pack;left-=pack;
   }
   return n;
  }
  bought+=await order('체력 물약',12-s.hpStock,10);
  mixed+=await order('혼합 물약',10-s.potions,8);
  bought+=await order('체력 물약',40-s.hpStock-bought,10);
  mixed+=await order('혼합 물약',24-s.potions-mixed,8);
  await click('dialog.lfw[open] button:text-is("닫기")');await wait(300);
  state=await snapshot();
  if(state.hpStock!==s.hpStock+bought||state.potions!==s.potions+mixed)throw Error('Purchases not credited');
  log('bought',JSON.stringify({bought,mixed}));skipShop=s.map;shopping=false;
 }
 async function fight(s){
  // On the last East Gate hunt all eight enemies in the older profile
  // patrol ledges. Reach one of the low lanes with an ordinary jump.
  if(s.ledge&&Math.abs(s.y-s.ledge.y)>1){
   if(Math.abs(s.x-s.ledge.x)<18&&s.y===574){await key('ArrowUp');await wait(880)}
   else await move(s,s.ledge.x,'ArrowUp');
   return;
  }
  if(s.road&&!s.ledge&&s.y<573){await hold('ArrowDown',330);return}
  const list=s.foes.filter(v=>s.rabbitScene!=='last'||v.last);
  const mob=list.sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
  if(!mob){await key('KeyZ');await wait(290);return}
  const dx=mob.x-s.x,r=Math.abs(dx),dir=dx<0?'ArrowLeft':'ArrowRight';
  if(s.action){await key('KeyZ');await wait(100);return}
  if(!s.job&&!mob.dust&&s.rock&&!s.attacking&&r>105&&r<330&&dx*s.dir>0){await key('KeyC');await wait(210);return}
  lastHit={x:mob.x,map:s.map,kills:s.totalKills};
  if(r>(mob.dust?52:s.canDouble?114:74)||dx*s.dir<0&&r>4){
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
  if(!s.hp){lastHit=loot=null;return wait(600)}
  if(Date.now()-drank>480&&(s.foes.length||s.road>0||s.map?.startsWith('ag_'))){
   const hp=s.hpStock>0&&s.hpKey&&s.hp<=s.max-142;
   const mixed=s.potions>0&&s.potionKey&&(s.hp<s.max*.58||s.mp<35&&s.hp<s.max-25);
   if(hp||mixed){await key(hp?s.hpKey:s.potionKey);drank=Date.now();await wait(110);return}
  }
  if(s.job==='warrior'&&s.level>=20){
   if(lastHit&&lastHit.map===s.map&&s.totalKills>lastHit.kills){loot={x:lastHit.x,until:Date.now()+1050};lastHit=null}
   if(loot&&Date.now()<loot.until){
    await page.keyboard.down('KeyZ');
    try{
     if(Math.abs(loot.x-s.x)>40)await hold(loot.x<s.x?'ArrowLeft':'ArrowRight',Math.min(450,Math.abs(loot.x-s.x)*3));
     else{await wait(360);loot=null}
    }finally{await page.keyboard.up('KeyZ')}
    return;
   }
   loot=null;
  }
  if(s.broom)return equip();
  if(s.job==='warrior'&&!s.second&&trained<s.level&&!s.action&&s.hp>s.max*.45&&(!s.foes.length||s.level<20)){
   trained=s.level;return invest();
  }
  if(s.job&&s.spring!=null&&['ashgate','boriyeoul','dawnwall'].includes(s.map))return move(s,s.spring,'Space');
  if(s.job&&s.healAt!=null&&s.hp<s.max-12&&['ashgate','dawnwall','boriyeoul'].includes(s.map))return move(s,s.healAt,'Space');
  const safe=s.map==='ashgate'||s.road===0,stock=s.hpStock+Math.floor(s.potions/3);
  if(safe){
   returning=farming=false;
   if(!prepared||s.totalKills>=gearAt)return prepare(s);
   if(s.hpStock&&!s.hpKey)return bindHP();
   if((s.hpStock<25||s.potions<6)&&s.coins>=10&&skipShop!==s.map){
    shopping=true;return move(s,330,'Space');
   }
  }else if(s.job&&s.vendor!=null&&s.potions<40&&s.coins>=40&&skipShop!==s.map){
   shopping=true;return move(s,s.vendor,'Space');
  }
  // Don't repeat a penniless crossing. Hunt only in the first field near
  // town until we can fund the next leg, then walk to the smith and spring.
  const first=s.map==='ag_road'||s.road===1;
  const outbound=s.map==='ag_road'?s.guide?.[5]&&s.guide[2]<s.width/2:
   s.road===1&&(s.promotion&&s.level<30||s.target!=='dawnwall'&&s.target!==s.map);
  if(first&&outbound&&stock<10)farming=true;
  if(farming&&first){
   if(s.coins+stock*10>=160||s.hp<s.max*.43&&!stock)returning=true;
   if(!returning)return fight(s);
  }
  if(s.road>0&&s.road<6&&!stock&&s.hp<s.max*.38)returning=true;
  if(returning&&(first||s.road>0))return move(s,s.width-150,'ArrowDown');
  if(s.focus?.length)return move(s,s.focus[0],s.focus[2]==='dropThrough'?'ArrowDown':'Space');
  if(s.guide?.length)return move(s,s.guide[2],s.guide[0]==='pickup'?'KeyZ':s.guide[5]?'ArrowDown':'Space');
  if(s.harvest===22&&!s.second){
   if(s.map==='caldeonAcademy')return move(s,1200,'ArrowDown');
   if(s.road!==null){
    if(s.archive!=null)return move(s,s.archive,'Space');
    if(s.promotion&&s.level<30){
     if(s.road===3)return fight(s);
     return move(s,s.road<3||s.road===6?150:s.width-150,'ArrowDown');
    }
    if(s.target!==s.map)return move(s,s.door,'ArrowDown');
    if(s.kind==='talk')return move(s,s.width/2,'Space');
    if(s.count>=s.total)return move(s,s.x,'Space');
    if(s.kind==='inspect'){
     const n=Array.from({length:s.total},(_,i)=>i+1).find(i=>!s.seen.includes(s.clue+'_'+i));
     if(!n)throw Error('Missing clue '+s.task);
     return move(s,Math.round(520+(s.width-1040)*n/(s.total+1)),'Space');
    }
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
   if(s.map!==lastMap){lastMap=s.map;skipShop='';shopping=prepared=false;loot=lastHit=null}
   const k=[s.map,s.job,s.level,s.palace,s.patrol,s.harvest,s.accepted,s.rabbitScene,s.task].join('/');
   const progress=JSON.stringify([s.coins,s.potions,s.hpStock,s.totalKills,s.job,s.level,s.xp,s.palace,s.dust,s.patrol,s.n,s.rabbits,s.harvest,s.accepted,s.items,s.kills,s.sites,s.count,s.cut]);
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

