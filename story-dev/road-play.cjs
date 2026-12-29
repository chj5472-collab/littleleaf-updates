'use strict';
// Continue the SAME Playwright page after continueJob(). No setup, save imports,
// teleports, combat hooks, input injection via DOM, or simulated clock.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const choices={mage:'Druid',archer:'ShadowArcher',fighter:'Qi'};

// Observation only. Return snapshots, never handles to mutable game objects.
function observe(){
 const map=MAPS[p.map],j=map.journey,a=LeafJobChapters.active(),q=a?.current();
 const common={job:p.job,second:p.secondJob,level:p.level,xp:p.xp,hp:p.hp,max:maxHP(),mp:p.mp,
  nearRope:map.traversal?.climbs?.some(c=>Math.abs(c.x-p.x)<95),onRope:!!(map.traversal&&typeof TerrainTraversal!=='undefined'&&TerrainTraversal.climbing(map)),
  map:map.storyId,x:p.x,y:p.y,dir:p.dir,kills:p.kills||0,potions:p.potions||0,coins:p.coins||0,
  loading:!!window.leafLoading,paused:Story.paused,menu:menuOpen,dialogue:StoryDialogue.active(),scene:StoryEvents.active()};
 if(!j||!q||common.loading||common.second)return common;
 const region=j.key,part=j.part,fields=MAPS.filter(m=>m.journey?.key===region&&m.journey?.hunt);
 const survey=p.story.journal.surveys?.[region],archive=LeafJobChapters.archive();
 const gathered=id=>[0,1,2].some(n=>p.story.gathering?.cooldowns?.[id+':g'+n]);
 const samples=fields.filter(m=>gathered(m.storyId)).length;
 const trial=fields.sort((b,c)=>c.min-b.min)[0];
 // Some layouts have no ground spawns. Lane centers are on platforms. A normal
 // jump reaches the first tier from below, away from the ladders at their edges.
 const lanes=j.hunt?.slots||[];
 const live=mobs.filter(m=>m.alive&&m.road);
 const accessible=live.filter(m=>m.base>=GROUND-110);
 const closest=accessible.sort((a,b)=>(a.base===p.y?0:360)+Math.abs(a.x-p.x)-(b.base===p.y?0:360)-Math.abs(b.x-p.x))[0];
 const ledge=closest&&closest.base<GROUND-70&&lanes[closest.lane]?{lane:closest.lane,x:lanes[closest.lane].x,y:closest.base}:null;
 const goal=MAPS[Story.ids[q.map]]?.journey;
 const doors=LeafRoads.gates().map(d=>({x:d.x,map:MAPS[d.to].storyId}));
 const actions=activeJobSkills().map((id,i)=>({id,code:bindings['job'+(i+1)],learned:p.jobSkills[id]||0,
   ready:!(jobCooldowns[id]>0)&&p.mp>=JOB_SKILLS[id].mp}));
 return {...common,region,part,area:j.i,width:map.width,doors,hunt:!!j.hunt,
  spring:map.spring?.x,registered:!!p.story.springs?.active?.[map.spring?.id],
  archive:archive&&{x:archive.x,copy:!archive.rows,accept:!survey,report:archive.mark==='report'},
  gather:survey&&j.hunt&&samples<2&&!gathered(map.storyId)?LeafRoads.gatherNodes(map).map(n=>({x:n.x,ms:n.seconds*1000})):[],
  freeArea:trial.journey.i,quest:q.id,kind:q.kind,target:q.map,targetArea:goal?.i,targetRegion:goal?.key,
  count:LeafJobChapters.tally(a.key),seen:LeafJobChapters.seen(a.key),clue:q.target,total:q.total,promotion:!!q.promotion,
  actions,stats:availableStats(),sp:jobPoints(),skills:JOBS[p.job].skills,
  busy:!!action,ledge,foes:mobs.filter(m=>m.alive&&m.road&&(ledge?m.lane===ledge.lane:Math.abs(m.base-GROUND)<70))
    .map(m=>({x:m.x,hp:m.hp,name:m.monsterId,boss:!!m.roadBoss,lane:m.lane}))};
}
async function continueRoad(page,job){
 if(!Object.hasOwn(choices,job))throw Error('Unsupported route: '+job);
 const output=process.env.OUTPUT||os.tmpdir(),prefix=path.join(output,'road-'+job);
 fs.mkdirSync(output,{recursive:true});
 const start=Date.now(),wait=ms=>page.waitForTimeout(ms),key=k=>page.keyboard.press(k);
 const shot=name=>page.screenshot({path:prefix+'-'+name+'.png'});
 const hold=async(k,ms)=>{await page.keyboard.down(k);try{await wait(ms)}finally{await page.keyboard.up(k)}};
 const click=sel=>page.locator(sel).first().click({timeout:5000});
 const record=(event,s)=>{
  const row={elapsedMs:Date.now()-start,event,job,level:s.level,xp:s.xp,map:s.map,quest:s.quest,
   count:s.count,kills:s.kills,hp:s.hp,potions:s.potions,coins:s.coins,secondJob:s.second};
  fs.appendFileSync(prefix+'.jsonl',JSON.stringify(row)+'\n');console.log('road',JSON.stringify(row));
 };
 const move=async(s,x,margin=18)=>{
  if(Math.abs(s.y-574)>1){await hold('ArrowDown',320);return false}
  const d=x-s.x;
  if(Math.abs(d)<=margin)return true;
  await hold(d<0?'ArrowLeft':'ArrowRight',Math.min(s.hunt?210:720,Math.max(52,Math.abs(d)*3.05)));return false;
 };
 const talk=async(s,x)=>{
  if(await move(s,x)){await key('Space');await wait(310)}
 };
 const travel=async(s,x)=>{
  if(!s.doors.some(d=>d.x===x))throw Error('No open door at '+x+' in '+s.map);
  const facing=x>s.x?1:-1;
  // Clear the rope horizontally before trying to jump over another foe.
  // Alternating up and down near ground level can keep attaching at the same x.
  if(s.onRope){await hold(facing>0?'ArrowRight':'ArrowLeft',370);return}
  if(s.hunt && !s.nearRope && s.y===574 && Math.abs(x-s.x)>220 && s.foes.some(m=>(m.x-s.x)*facing>0&&(m.x-s.x)*facing<185)){
   const dir=facing>0?'ArrowRight':'ArrowLeft';
   await page.keyboard.down(dir);try{await key('ArrowUp');await wait(850)}finally{await page.keyboard.up(dir)}
   return;
  }
  if(await move(s,x,35)){await key('ArrowDown');await wait(470)}
 };
 const buy=async s=>{
  if(!await move(s,330))return;
  await key('Space');
  const shop=page.locator('dialog.lfw[open]');
  await shop.waitFor({timeout:5500});
  const tab=shop.getByRole('button',{name:'보급품',exact:true});
  if(await tab.isVisible())await tab.click();
  const line=shop.locator('.lfw-line').filter({hasText:'혼합 물약'});
  const n=Math.min(Math.ceil((45-s.potions)/5),Math.floor(s.coins/40));
  for(let i=0;i<n;i++){
   await line.getByRole('button',{name:/^5개/}).click({timeout:3500});
   await shop.getByRole('button',{name:'구매 확정'}).click({timeout:3500});
  }
  await shop.getByRole('button',{name:'닫기',exact:true}).click();
  if(await page.evaluate(()=>p.potions)<s.potions+n*5)throw Error('Road supply purchase was not credited');
 };
 const improve=async s=>{
  if(s.stats){
   await key('KeyO');await wait(280);
   const stats=page.locator('.stat-board-header .invest-button:enabled:visible').first();
   if(await stats.count())await stats.click();
   await key('Escape');await wait(270);
  }
  if(s.sp){
   await key('KeyK');await click('#tabJob');await wait(280);
   for(let n=0;n<s.sp;n++){
    let learned=false;
    for(const i of [0,2,1,4,3,5]){
     const id=s.skills[i];if(!id)continue;
     const invest=page.locator('#jobcard-'+id+' .invest-button:enabled');
     if(await invest.count()){await invest.click({timeout:3500});await wait(175);learned=true;break}
    }
    if(!learned)break;
   }
   await key('Escape');await wait(250);
  }
  // Only use the UI's unambiguous upgrade arrow. Never sell, destroy or reroll.
  await key('KeyI');await wait(290);
  const tab=page.locator('#inventoryDetails .skill-tab:visible').filter({hasText:/^장비$/});
  if(await tab.count())await tab.first().click();
  for(let i=0;i<10;i++){
   const cell=page.locator('#inventoryDetails button.ll-cell:has(.lb-up):not([aria-pressed="true"])').first();
   if(!await cell.count())break;
   await cell.dblclick({timeout:4500});await wait(310);
  }
  await key('Escape');await wait(310);
 };
 let lastTarget=null,lastPosition=null,lastHit=Date.now(),loot=null,healed=0;
 const fight=async s=>{
  const target=s.foes.sort((a,b)=>Math.abs(a.x-s.x)-Math.abs(b.x-s.x))[0];
  const now=Date.now();
  if(now-changed>30000&&now-lastReport>25000){lastReport=now;console.log('slow combat',JSON.stringify([s.map,s.x,s.y,s.ledge,target,s.busy,s.actions,s.hp,s.potions]))}
  if(s.ledge&&Math.abs(s.y-s.ledge.y)>1){
   if(await move(s,s.ledge.x,14)){await key('ArrowUp');await wait(880)}
   return;
  }
  if(!s.ledge&&s.y<573){await hold('ArrowDown',305);return}
  if(loot){
   if(now<loot.until){
    await page.keyboard.down('KeyZ');
    try{
     if(Math.abs(loot.x-s.x)>40)await hold(loot.x<s.x?'ArrowLeft':'ArrowRight',Math.min(460,Math.abs(loot.x-s.x)*3));
     else{await wait(315);loot=null}
    }finally{await page.keyboard.up('KeyZ')}
    return;
   }
   loot=null;
  }
  if(!target){await key('KeyZ');await hold(s.x>s.width/2?'ArrowLeft':'ArrowRight',450);return}
  const dx=target.x-s.x,d=Math.abs(dx),dir=dx<0?'ArrowLeft':'ArrowRight';
  const mark=[s.map,target.lane,Math.ceil(target.hp)].join('/');
  if(mark!==lastTarget){lastHit=now;lastTarget=mark}
  const reach=job==='fighter'?68:target.boss?280:230;
  lastPosition={x:target.x,map:s.map,kills:s.kills};
  if(d<46&&now-lastHit>2900&&(job==='archer'||job==='mage')){
   const back=s.x>s.width-245?'ArrowLeft':s.x<245?'ArrowRight':dx<0?'ArrowRight':'ArrowLeft';
   await hold(back,540);await hold(back==='ArrowRight'?'ArrowLeft':'ArrowRight',40);
   await key('KeyA');await wait(220);return;
  }
  if(d>reach){
   await hold(dir,Math.min(590,Math.max(65,(d-reach+28)*3)));return;
  }
  if(dx*s.dir<0&&d>4){await hold(dir,56);return}
  if(!s.busy){
   const ability=s.actions.find(o=>o.code&&o.learned&&o.ready&&o.id!=='windStep');
   if(ability)await key(ability.code);else await hold('KeyX',260);
  }
  await key('KeyZ');await wait(100);
 };
 let lastReport=0,trained=0,nextEquip=0,stage='',snapshot='',changed=start,returning=false,fallen=false;
 const gathered=new Map();
 async function step(s){
  if(s.job!==job)throw Error('Unexpected job: '+s.job);
  if(s.loading)return;
  if(s.second){
   if(s.map==='finale_0_0'){
    if(s.level<30||s.second!==({mage:'druid',archer:'shadowArcher',fighter:'qigong'})[job])throw Error('Unexpected promotion '+JSON.stringify(s));
    await shot('promoted');record('promotion',s);return true;
   }
   return;
  }
  if(!s.hp){if(!fallen){record('death',s);fallen=true}return}
  fallen=false;
  if(s.menu==='secondJob'||s.promotion&&s.level>=30&&await page.locator('#choose'+choices[job]+':visible').count()){
   await shot('choices');await click('#choose'+choices[job]);await wait(550);return;
  }
  if(s.scene){await key('Escape');await wait(310);return}
  if(s.dialogue){await key('Space');await wait(135);return}
  if(s.menu){await key('Escape');await wait(280);return}
  if(s.paused)return;
  if(!s.region){
   if(s.map==='landing_'+job)return travel({...s,doors:[{x:126}]},126);
   throw Error('No active road at '+s.map);
  }
  const id=[s.quest,s.map,s.level].join('/');
  if(stage!==id){
   stage=id;record('stage',s);lastPosition=loot=null;
   if(s.area===6&&s.kind==='kill')await shot('boss-'+s.region);
  }
  if(lastPosition&&s.kills>lastPosition.kills){
   if(lastPosition.map===s.map)loot={x:lastPosition.x,until:Date.now()+1500};
   lastPosition=null;
   if(s.kills%20===0)record('kills',s);
  }
  if(s.area&&s.hp<s.max*.58&&s.potions&&Date.now()-healed>420){
   await key('Digit1');healed=Date.now();return;
  }
  const local=s.map===s.target,complete=s.count>=s.total;
  if(!s.area){
   returning=false;
   if(!s.registered||s.hp<s.max*.85)return talk(s,s.spring);
   if(s.archive?.accept||s.archive?.report)return talk(s,s.archive.x);
   if(s.potions<20&&s.coins>=40)return buy(s);
  }
  // Use the stat board, skill cards and inventory after each level and at
  // quiet field checkpoints. Avoid opening menus while an enemy is attacking.
  if(!s.area||local&&(complete||s.kind==='inspect')){
   if(trained<s.level||nextEquip<=s.kills){
    await improve(s);trained=s.level;nextEquip=s.kills+35;return;
   }
  }
  if(s.archive?.copy)return talk(s,s.archive.x);
  const practice=s.promotion&&s.level<30;
  if(local&&!practice){
   if(s.kind==='talk')return talk(s,s.width/2);
   if(complete)return talk(s,s.x);
   if(s.kind==='inspect'){
    const n=Array.from({length:s.total},(_,i)=>i+1).find(i=>!s.seen.includes(s.clue+'_'+i));
    if(!n)throw Error('Missing clue '+s.quest);
    return talk(s,Math.round(520+(s.width-1040)*n/(s.total+1)));
   }
  }
  if(!returning&&s.area===1&&s.targetArea>1&&s.potions<4&&s.coins<120&&s.hp>s.max*.38)return fight(s);
  if(s.area&&s.area<6&&!s.potions&&(s.coins>=40||s.hp<s.max*.36))returning=true;
  if(returning)return travel(s,s.width-150);
  if(!s.area&&s.region!==s.targetRegion)return travel(s,2040);
  const destination=practice?s.freeArea:s.targetArea;
  if(s.area!==destination){
   const forward=s.area<destination||s.area===6&&destination===0;
   return travel(s,forward?150:s.width-150);
  }
  if(!practice&&s.kind!=='kill')throw Error('Unsupported objective '+s.quest);
  // One successful sample in each of two hunting grounds is sufficient.
  // If an attack interrupts gathering, try another node instead of blocking combat.
  const attempts=gathered.get(s.map)||0;
  if(s.gather.length&&attempts<s.gather.length){
   const sorted=s.gather.slice().sort((a,b)=>b.x-a.x),node=sorted[attempts];
   if(s.foes.some(m=>Math.abs(m.x-node.x)<205)){gathered.set(s.map,attempts+1);return}
   if(await move(s,node.x,27)){
    await key('Space');await wait(node.ms+470);gathered.set(s.map,attempts+1);
   }
   return;
  }
  return fight(s);
 }
 const errors=[],onError=e=>errors.push(e.message);
 page.on('pageerror',onError);
 try{
  for(;;){
   const s=await page.evaluate(observe);
   if(errors.length)throw Error('Browser exception: '+errors[0]);
   const progress=[s.quest,s.count,s.level,s.xp,s.kills,s.second,s.coins].join('/');
   if(!s.loading&&progress!==snapshot){snapshot=progress;changed=Date.now()}
   if(Date.now()-changed>240000)throw Error('No objective or combat progress for 240s: '+JSON.stringify(s));
   if(await step(s)===true)return {job,secondJob:s.second,level:s.level,map:s.map,kills:s.kills,elapsedMs:Date.now()-start};
   await wait(75);
  }
 }catch(err){
  await shot('failure').catch(()=>{});
  const s=await page.evaluate(observe).catch(()=>null);
  if(s){record('error',s);console.error('road failure',JSON.stringify(s))}
  throw err;
 }finally{page.off('pageerror',onError)}
}
module.exports={continueRoad};
