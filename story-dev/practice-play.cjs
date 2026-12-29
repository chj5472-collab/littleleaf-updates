'use strict';
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const cases={
 warrior:{darkKnight:'greatsword',paladin:'swordShield',bladeDancer:'dualBlades'},
 mage:{druid:'staff',elementalMaster:'distanceStaff',scholar:'broom',yokai:'orb'},
 archer:{shadowArcher:'shortbow',heavyArcher:'longbow',mechanic:'crossbow'},
 fighter:{qigong:'handWrap',wildcard:'leatherFist',breaker:'ironFist'}
};
const chrome=process.env.CHROME||chromium.executablePath();
const url=require('node:url').pathToFileURL(path.resolve(process.env.GAME||'shortqa/game','index.html')).href;
const starters={"darkKnight":"crossfire","bladeDancer":"bladeFlurry","paladin":"holySword","elementalMaster":"emberBloom","druid":"druidLinkBeam","scholar":"constellation","yokai":"foxSummon","shadowArcher":"shadowEnchant","heavyArcher":"siegeMode","mechanic":"laserArm","qigong":"qiWave","wildcard":"cardSnap","breaker":"deadBolt"};
const args=['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files'];
function prep({job,second,weapon,stage}){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='직업검수';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.level=30;p.secondJob=stage===1?null:second;
 if(job==='warrior'){
  p.story.springs={active:{spring_caldeon:true},last:'spring_caldeon'};
  Object.assign(p.story.journal.windhaven,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:9,count:0,paid:{}}});
  p.story.journal.harvest={i:22,items:0,kills:0,accepted:false,sites:[],paid:[]};
 }
 const j=p.story.journal;
 j.pilgrimage={};
 for(let k of LeafJobChapters.paths[job])j.pilgrimage[k]={step:13,count:0,seen:[]};
 j.finale={version:1,chapter:0,books:Array.from({length:6},(_,i)=>({step:1,boss:0,first:0,last:0,clues:i<5?[0,1,2]:[],patrols:1})),ended:false};
 if(stage===1)delete j.finale;delete j.windhaven.debugReplay;
 p.equipment={weapon,armor:false};
 for(const id of jobSkillIds())p.jobSkills[id]=1;
 initJobState();initializeStats();p.hp=maxHP();p.mp=maxMP();p.potions=5;
 const id='finale_0_1';p.map=Story.ids[id];p.story.place=id;
 p.coins=0;p.story.springs={active:{spring_windhaven:true},last:'spring_windhaven'};p.story.consumables={counts:{return_windhaven:0},visited:{windhaven:true},until:{}};delete j.windhaven.farewellJob;delete j.windhaven.passageJob;loadMap(p.map);StoryLedger.session(p,0);save();
 return {map:id,location:p.map,skills:advancementSkills(),weapon:p.equipment.weapon,job:p.job,second:p.secondJob};
}

(async()=>{
 const assert=require('node:assert/strict'),errors=[];
 const b=await chromium.launch({executablePath:chrome,args,headless:true});
 try{
 for(const [job,tree] of Object.entries(cases))for(const [second,weapon] of Object.entries(tree)){
  const id=starters[second];if(process.argv[2]&&second!==process.argv[2])continue;
  const t=await b.newPage({viewport:{width:1280,height:720}});
  const wait=ms=>t.waitForTimeout(ms);
  t.setDefaultTimeout(10000);t.on('pageerror',e=>errors.push([second,e.message]));
  try{
   await t.goto(url);await wait(620);
   await t.evaluate(prep,{job,second,weapon,stage:2});
   const enter=async()=>{
    await t.reload({waitUntil:'domcontentloaded'});await wait(580);
    await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');
    await t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused);await wait(300);
   };
   await enter();
   const snapshot=()=>t.evaluate(()=>({id:p.secondJob,room:MAPS[p.map].storyId,stage:p.story.journal.finale?.books[0].step,n:p.potions,skill:p.story.journal.finale?.books[0]?.practice?.skill,hint:window.LeafPractice?.hint(),msg:document.getElementById('toast')?.textContent}));
   const details=await t.evaluate(id=>{
    const m=mobs.find(m=>m.alive&&m.base===GROUND);
    p.x=m?Math.max(100,m.x-86):520;p.y=GROUND;p.vy=p.vx=0;p.onGround=true;p.dir=1;
    immune=50;cam=cameraForPlayer();p.mp=maxMP();p.hp=maxHP();
    p.jobSkills[id]=1;jobCooldowns[id]=0;action=null;
    p.directKeys=true;
    for(const key of Object.keys(bindings))if(bindings[key]==='KeyJ'||/^job[0-9]+$/.test(key))bindings[key]=null;
    const name=keyboardControl(id);swapBinding(name,'KeyJ');
    const before=LeafPractice.hint();
    hud();save();
    return {before,k:controlOnKey('KeyJ'),id,name};
   },id);
   await wait(720);
   let prior=await snapshot();assert.equal(prior.id,second);assert.equal(prior.room,'finale_0_1');assert.equal(prior.n,5);
   assert.equal(details.k,details.name);assert.match(prior.hint.heading,/J/);
   const visible=await t.evaluate(()=>document.querySelector('#questPanel')?.textContent.includes('첫 실전'));
   if(!visible)throw Error('practice not in track');
   if(second==='wildcard'){
    await t.keyboard.press('j',{delay:90});await wait(400);
    const refused=await snapshot();console.log('missing cards',JSON.stringify(refused));
    assert.equal(refused.n,5);assert(!refused.skill);assert.match(refused.msg,/카드/);
    await t.evaluate(()=>{swapBinding('basic','KeyX')});
    for(let trial=0;trial<3;trial++){
     await t.evaluate(()=>{
      const m=mobs.find(m=>m.alive&&m.base===GROUND&&m.x>280&&m.x<MAPS[p.map].width-280);
      if(!m)throw Error('no ground target');
      p.x=m.x-152;p.dir=1;p.vx=p.vy=0;p.y=GROUND;p.onGround=true;cam=cameraForPlayer();
     });
     await t.keyboard.press('x',{delay:110});await wait(940);
     console.log('after normal attack',await t.evaluate(()=>mobs.filter(m=>m.alive&&m.hp<m.maxHP).map(m=>[m.x,m.hp,m.maxHP,Object.keys(m).filter(k=>/card/i.test(k)).map(k=>[k,m[k]?.length??m[k]])]).slice(0,4)));
     await t.keyboard.press('j',{delay:140});await wait(480);
     if((await snapshot()).skill)break;
    }
   }else{await t.keyboard.press('j',{delay:230});await wait(490)}
   const after=await snapshot();console.log('field trial',second,JSON.stringify({details,after}));
   assert.equal(after.n,13);assert.equal(after.skill,id);assert(!after.hint);
   if(second==='darkKnight'||second==='heavyArcher'||second==='druid'||second==='breaker'){
    await enter();const loaded=await snapshot();assert.equal(loaded.skill,id);assert.equal(loaded.n,13);assert(!loaded.hint);
    await t.keyboard.press('j',{delay:145});await wait(250);assert.equal((await snapshot()).n,13);
   }
   console.log('PASS practice',second,id);
  }catch(e){console.log('FAIL practice',second,e.stack.slice(0,230),await t.evaluate(()=>({map:p.map,place:MAPS[p.map]?.storyId,second:p.secondJob,head:window.LeafPractice?.hint(),active:started,top:document.querySelector('#questPanel')?.textContent.slice(0,175)})).catch(()=>null));errors.push([second,e.message])}
  finally{await t.close()}
 }
 console.log('practice failures',JSON.stringify(errors));assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
