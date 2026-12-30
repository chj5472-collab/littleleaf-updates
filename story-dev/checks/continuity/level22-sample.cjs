'use strict';
// Isolated Lv.22 save or MAX_RANK=1 for Lv.29 in the last training field. Real keys during sampling.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const game=path.resolve(process.env.GAME||path.join(__dirname,'../game'));
const url=process.env.LEAF_TEST_URL||pathToFileURL(path.join(game,'index.html')).href;
const chrome=process.env.CHROME||[chromium.executablePath(),path.resolve(__dirname,'../../review-asset-18058902187/chromium')].find(f=>fs.existsSync(f));
const cfgs=[
 {job:'warrior',weapon:'swordShield',id:'crescentSlash',lateOnly:true},
 {job:'fighter',weapon:'handWrap',id:'skybreaker',lateOnly:true,max:4},
 {job:'mage',weapon:'staff',id:'lightningChain',icon:'chain',last:'meteor'},
 {job:'archer',weapon:'shortbow',id:'fanShot',icon:'fan',last:'arrowRain'}
];
const names=process.argv.slice(2);
assert.equal(names.length,1);
if(!process.env.OUTPUT)throw Error('Set OUTPUT to an empty directory for this run');
fs.mkdirSync(process.env.OUTPUT,{recursive:true});
assert(names.every(n=>cfgs.some(c=>n===c.job)));
const args=['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage'];
function prep({job,weapon,id,maxRank}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='연속기검수';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=maxRank?29:22;p.secondJob=null;
 const j=p.story.journal;
 j.pilgrimage={};j.windhaven.arrivedJob=job;
 delete j.windhaven.debugReplay;delete j.windhaven.farewellJob;delete j.windhaven.passageJob;
 p.equipment={weapon,armor:false};
 for(const [i,k] of JOBS[job].skills.entries())p.jobSkills[k]=k===id?(maxRank?JOB_SKILLS[k].max:1):Math.min(JOB_SKILLS[k].max,[4,4,4,0,0,0][i]||0);
 initJobState();initializeStats();
 p.stats[mainStat()]=(p.stats[mainStat()]||0)+Math.floor(availableStats()*.75);
 p.stats.vigor=(p.stats.vigor||0)+availableStats();
 p.hp=maxHP();p.mp=maxMP();p.potions=65;
 const keys=LeafJobChapters.paths[job];
 for(const key of keys.slice(0,maxRank?4:2))j.pilgrimage[key]={step:13,count:0,seen:[]};
 if(!maxRank)j.pilgrimage[keys[2]]={step:5,count:0,seen:[]};
 if(job==='warrior'){j.harvest={i:22,items:0,kills:0,sites:[],accepted:false,paid:[]};j.windhaven.palaceStep=17;}
 const town=maxRank?keys.at(-1):keys[2];p.map=Story.ids[town];p.story.place=town;
 p.coins=700;p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};
 p.story.consumables={counts:{return_windhaven:0,mixed_potion:65},visited:{windhaven:true},until:{}};
 loadMap(p.map);StoryLedger.session(p,0);save();
 return {level:p.level,skills:jobSkillIds(),name:JOB_SKILLS[id]?.name};
}
function stageField({job,id,maxRank}){
 const k=LeafJobChapters.paths[job].at(maxRank?-1:2),list=MAPS.filter(m=>m.journey?.key===k);
 const field=list.find(m=>m.journey.hunt&&(maxRank?m.journey.i===5:m.min===22));
 if(!field||!field.journey.hunt)throw Error('No matching field '+k);
 const control=keyboardControl(id);
 
 loadMap(Story.ids[field.storyId]);save();
 return {map:field.storyId,field:field.name,control,rank:p.jobSkills[id],level:p.level,skill:JOB_SKILLS[id].name};
}
(async()=>{
 const b=await chromium.launch({executablePath:chrome,args,headless:true});
 try{
  const cfg=cfgs.find(x=>x.job===names[0]),t=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
  t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(10000);
  await t.goto(url,{waitUntil:'domcontentloaded'});await t.waitForTimeout(350);
  cfg.maxRank=process.env.MAX_RANK==='1';
  assert(!(cfg.maxRank&&process.env.LEARN_FIRST==='1'));
  assert(!cfg.lateOnly||cfg.maxRank,'Use MAX_RANK=1 for this job');
  await t.evaluate(prep,cfg);
  const ready=()=>t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryEvents.active());
  await ready();
  if(process.env.LEARN_FIRST==='1'){
   const profile=await t.evaluate(({job,id})=>{
    const all=JOBS[job].skills.filter(k=>k!==id&&JOB_SKILLS[k].min<=22&&!JOB_SKILLS[k].freeSP&&!JOB_SKILLS[k].questOnly);
    p.jobSkills[id]=0;
    for(const k of all)p.jobSkills[k]=0;
    for(const k of all)while(jobPoints()>0&&p.jobSkills[k]<Math.min(JOB_SKILLS[k].max,23-JOB_SKILLS[k].min))p.jobSkills[k]++;
    const donor=all.find(k=>p.jobSkills[k]>1);
    if(!donor)throw Error('missing donor');
    const rank=p.jobSkills[donor];
    p.level=21;while(jobPoints()<1&&p.jobSkills[donor]>1)p.jobSkills[donor]--;
    save();
    return {job:JOBS[job].name,donor,name:JOB_SKILLS[donor].name,skill:JOB_SKILLS[id].name,rank};
   },cfg);
   await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');
   await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await ready();
   assert.equal(await t.evaluate(()=>p.level),21);
   assert(await t.evaluate(()=>jobPoints()>=1));
   const open=async()=>{
    await t.keyboard.press('KeyK');await t.waitForTimeout(360);
    if(!await t.locator('#jobCards').isVisible())await t.click('#tabJob');
    await t.locator('#jobCards').waitFor();
   };
   const choose=async name=>{await t.locator('#jobCards h3:visible').filter({hasText:name}).first().click();await t.waitForTimeout(260)};
   const learn=t.locator('#skillsPanel .ls-learn:visible');
   await open();await choose(profile.skill);
   assert(await learn.isDisabled());
   await t.keyboard.press('Escape');await ready();
   const before=await t.evaluate(({donor,rank})=>{p.level=22;p.jobSkills[donor]=rank;save();hud();return jobPoints()},profile);
   assert.equal(before,0);
   await open();await choose(profile.skill);assert(await learn.isDisabled());
   await choose(profile.name);await t.locator('.ls-refund:visible').click();await t.waitForTimeout(300);
   assert.equal(await t.evaluate(()=>jobPoints()),1);
   await choose(profile.skill);
   assert(await learn.isEnabled());
   await learn.click();await t.waitForTimeout(300);
   const data=await t.evaluate(({id,donor})=>[p.jobSkills[id],p.jobSkills[donor],jobPoints(),JOB_SKILLS[id].min,JOB_SKILLS[id].max],{id:cfg.id,donor:profile.donor});
   assert.deepEqual(data,[1,profile.rank-1,0,22,5]);
   console.log('LEARN',cfg.job,profile.skill,data);
   if(process.env.SKILL_VIEWPORTS==='1'){
    for(const [width,height]of [[960,540],[1024,600],[1280,720],[1366,768],[1440,900]]){
     await t.setViewportSize({width,height});
     await t.evaluate(()=>{document.getElementById('skillsPanel').scrollTop=0});
     await t.waitForTimeout(310);
     const visual=await t.evaluate(()=>{
      const pane=document.getElementById('skillsPanel'),sheet=pane.getBoundingClientRect();
      const footer=Array.from(pane.querySelectorAll('.ls-footer')).find(v=>v.offsetWidth);
      const controls=Array.from(footer.querySelectorAll('button')).filter(b=>b.offsetWidth);
      const visible=controls.every(b=>{
       const r=b.getBoundingClientRect(),hit=document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5);
       return r.left>=sheet.left&&r.top>=sheet.top&&r.right<=sheet.right&&r.bottom<=sheet.bottom&&b.contains(hit);
      });
      return {width:innerWidth,height:innerHeight,visible,n:controls.length,
       lastCard:Math.ceil(document.getElementById('jobCards').getBoundingClientRect().bottom),
       scroll:pane.scrollTop,panel:Math.round(sheet.bottom),actions:Math.round(footer.getBoundingClientRect().bottom),
       clips:pane.scrollWidth>pane.clientWidth+2};
     });
     console.log('SKILLVIEW',cfg.job,JSON.stringify(visual));
     if(process.env.PANEL_PICTURES==='1'&&[960,1280].includes(width)){
      const bytes=(await t.screenshot({type:'jpeg',quality:84})).toString('base64');
      for(let i=0;i<bytes.length;i+=3400)console.log('PANELSHOT'+cfg.job+width+' '+i+' '+bytes.slice(i,i+3400));
     }
     assert(visual.visible&&visual.lastCard<=visual.panel&&visual.n===2&&!visual.clips&&visual.scroll===0);
    }
    await t.setViewportSize({width:1280,height:720});
   }
   await t.keyboard.press('Escape');await ready();
  }
  const field=await t.evaluate(stageField,cfg);await ready();
  await t.waitForFunction(()=>mobs.filter(m=>m.alive&&m.road).length>=MAPS[p.map].journey.hunt.slots.length&&!action);
  const start=await t.evaluate(({id})=>{
    const ctrl=keyboardControl(id);
    return {ctrl,code:Object.values(bindings).find(k=>k&&controlOnKey(k)===ctrl),potion:bindings.potion,basic:bindings.basic,
      next:xpToNextLevel(p.level),hp:p.hp,mp:p.mp,potions:p.potions,stats:p.stats,atk:basicPower(),x:p.x,y:p.y,width:MAPS[p.map].width,
      targets:mobs.filter(m=>m.alive&&m.road).map(m=>[Math.round(m.x),Math.round(m.y),m.hp])}
  },cfg);console.log({field,start,errors});
  await t.reload({waitUntil:"domcontentloaded"});await t.click("#titleStart");await t.click(".save-slot:not(.empty-slot)");await t.click("#enterSlot");await ready();
  const begin=await t.evaluate(({id})=>{
    const raw=damageMob;
    const q=window.__sample={kills:0,xp:0,hits:0,basic:0,casts:[],clock:time,wall:performance.now(),native:0,begin:p.xp,initial:p.level,seen:[]};
    damageMob=function(m,kind,...rest){
     const hp=m.hp,alive=m.alive;
     const ret=raw.call(this,m,kind,...rest);
     if(alive&&m.hp<hp){
      if(!m.alive||m.hp<=0)q.kills++;
      if(kind===id){
       q.hits++;if(!q.last||time-q.last>2)q.seen.push(0);
       q.last=time;q.seen[q.seen.length-1]++;
      }else q.basic++;
     }
     return ret;
    };
    const cast=castJobSkill;
    castJobSkill=function(k,...others){
     const mp=p.mp,v=cast.call(this,k,...others);
     if(k===id&&mp>p.mp)q.casts.push([+(time-q.clock).toFixed(3),mp-p.mp]);
     return v;
    };
    return {name:MAPS[p.map].name,level:p.level,xp:p.xp,mp:p.mp,hp:p.hp,rank:p.jobSkills[id],potions:p.potions,power:basicPower(),weapon:p.equipment?.weapon};
  },cfg);
  console.log('begin',begin);
  assert.equal(begin.name,field.field);assert.equal(begin.level,cfg.maxRank?29:22);assert.equal(begin.rank,cfg.maxRank?(cfg.max||5):1);
  let walk='',dir=1,next=30,shot=false;
  const history=[],limit=Number(process.env.SAMPLE_SECONDS||300);
  const walkTo=async key=>{if(walk===key)return;if(walk)await t.keyboard.up(walk);if(key)await t.keyboard.down(key);walk=key};
  while(true){
    const v=await t.evaluate(({id})=>{
      const q=window.__sample;
      const d=p.dir||1;
      const around=mobs.filter(m=>m.alive&&m.road&&Math.abs(m.y-p.y)<60).map(m=>Math.round(m.x-p.x));
      const near=mobs.filter(m=>m.alive&&m.road&&Math.abs(m.y-p.y)<310).map(m=>Math.round(m.x-p.x));
      let xp=p.xp-q.begin;
      for(let lv=q.initial;lv<p.level;lv++)xp+=xpToNextLevel(lv);
      return {wall:+((performance.now()-q.wall)/1000).toFixed(2),elapsed:+(time-q.clock).toFixed(2),
       x:Math.round(p.x),d,around,near,act:action?.kind,ready:(jobCooldowns[id]||0)<=0,mp:p.mp,hp:p.hp,potions:p.potions,
       kills:q.kills,hits:q.hits,casts:q.casts.length,basic:q.basic,xp,level:p.level,menu:menuOpen,stop:Story.paused||StoryEvents.active()};
    },cfg);
    if(v.wall>=next||v.wall>=limit||v.hp<=0||v.stop||v.menu){
     const {around,near,...record}=v;console.log('reading',JSON.stringify(record));history.push(record);next+=30;
     if(v.wall>=limit||v.hp<=0||v.stop||v.menu)break;
    }
    if(v.x>start.width-245)dir=-1;
    if(v.x<200)dir=1;
    const reach=cfg.job==='fighter'?100:cfg.job==='warrior'?106:390;
    const ahead=v.around.some(dx=>dx*dir>-25&&dx*dir<reach);
    const line=v.near.some(dx=>dx*dir>=0&&dx*dir<530);
    const face=v.d===dir;
    const use=v.ready&&(cfg.job==='fighter'?v.around.some(dx=>dx*dir>0&&dx*dir<390)&&v.mp>=36:line&&v.mp>=18);
    await walkTo(face&&(ahead||use)?'':dir>0?'ArrowRight':'ArrowLeft');
    if(v.hp<start.hp*.58||v.mp<22)await t.keyboard.press(start.potion,{delay:22});
    if(face&&!v.act&&(use||ahead)){
     await t.keyboard.press(use?start.code:start.basic,{delay:39});
     if(use&&!shot&&v.hits>0){
      shot=true;await t.waitForTimeout(390);await t.screenshot({path:path.join(process.env.OUTPUT,cfg.job+'-field.jpg'),quality:85});
     }
    }
    await t.waitForTimeout(90);
  }
  await walkTo('');
  const totals=await t.evaluate(()=>({bursts:__sample.seen,charges:__sample.casts}));
  const last=history.at(-1),perMinute=+(last.xp*60/last.wall).toFixed(2);
  console.log('end',JSON.stringify({last,perMinute,totals,errors}));
  fs.writeFileSync(path.join(process.env.OUTPUT,cfg.job+'.json'),JSON.stringify({field,start,begin,history,totals,perMinute,errors},null,2)+'\n');
  assert.deepEqual(errors,[]);assert(last.xp>0&&last.hits>0);assert(last.wall>=limit);
  // Skybreaker hits all monsters within the impact radius.
  const bound={warrior:8,mage:6,archer:5,fighter:start.targets.length}[cfg.job];
  assert(totals.bursts.length>0&&totals.bursts.every(n=>n<=bound));
 }finally{await b.close()}
})().catch(e=>{console.log(e.stack);process.exitCode=1});
