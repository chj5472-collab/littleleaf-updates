'use strict';
// The demo is a copy of v1.0.675 with the active game overlay. Only disposable
// profiles are used. Story position, intervening walks and enemy proximity are
// staged. All dialogue, choices, collection and reports use the real Space key.
const {chromium}=require('playwright'),{prep,skills}=require('./village-offers.cjs');
const fs=require('fs'),path=require('path'),assert=require('assert/strict');
const out=process.env.PATROL_OUT||'guild-play';fs.mkdirSync(out,{recursive:true});
let file;
const areas={
 warrior:['caldeonAcademy',788,'caldeonCity','cloverMeadow','dandelionWay'],
 mage:['stillwater_hall',535,'stillwater_market','stillwater_1','stillwater_2'],
 archer:['pinewatch_hall',535,'pinewatch_market','pinewatch_1','pinewatch_2'],
 fighter:['emberstep_hall',535,'emberstep_market','emberstep_1','emberstep_2']
};
const kinds=['mine','gather','explore'];
function info(){
 const m=MAPS[p.map];
 return {map:m.storyId,x:p.x,lv:p.level,me:p.job,coins:p.coins,gear:[p.gear?.forgeShards||0,p.gear?.forgeHighShards||0],
  life:p.story.life?.guild,act:LeafGuild.motion()?.kind,ui:[menuOpen,Story.paused,StoryEvents.active(),StoryDialogue.active()],
  line:document.querySelector('#ld-line')?.textContent,quests:LeafGuild.log().map(q=>q.status)};
}
async function review(b,job,desktop=null){
 const [school,teacher,market]=areas[job],small=job==='mage'||job==='fighter';
 const t=desktop||await b.newPage({viewport:small?{width:960,height:540}:{width:1280,height:720}}),errors=[];
 t.setDefaultTimeout(22000);t.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack.slice(0,450))});
 t.on('console',m=>{if(m.type()==='warning'&&m.text().includes('일손 모션'))errors.push(m.text())});
 const read=(f,v)=>t.evaluate(f,v),wait=n=>t.waitForTimeout(n),key=(k='Space')=>t.keyboard.press(k,{delay:36});
 const still=async()=>{await t.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active());await wait(220)};
 const shot=k=>t.screenshot({path:path.join(out,job+'-'+k+'.jpg'),quality:90});
 const go=async id=>{await read(id=>loadMap(Story.ids[id]),id);await still();assert.equal((await read(info)).map,id)};
 const place=async x=>{
  await read(x=>{Object.assign(p,{x,y:GROUND,vx:0,vy:0,dir:1});immune=20;cam=cameraForPlayer();hud()},x);await wait(295);
 };
 const reload=async()=>{
  await t.reload({waitUntil:'domcontentloaded'});await t.click('#titleStart');await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');await still()
 };
 const conversation=async(name,accept=false)=>{
  await key();await t.waitForFunction(()=>StoryDialogue.active());
  await wait(210);await shot(name);
  for(let i=0;i<15;i++){
   if(await t.locator('.ls-crossroads').count()){
    assert(accept);await wait(420);await shot(name+'-choice');await key();await still();return;
   }
   const s=await read(info);if(!s.ui[2]&&!s.ui[3]&&!accept)return;
   if(s.ui[3])await key();
   await wait(165);
  }
  throw Error('unfinished '+name);
 };
 const people=()=>read(()=>LeafGuild.people(MAPS[p.map]).map(n=>n.x));
 try{
  if(!desktop)await t.goto(file,{waitUntil:'domcontentloaded'});
  await read(prep,{job,c:0,weapon:skills[job][0],id:skills[job][1]});await still();
  const before=await read(()=>{
   p.level=14;const q=LeafGuild.log().length;p.level=15;
   if(p.job==='warrior')p.story.journal.windhaven.patrol={stage:9,count:0,paid:{}};
   return q;
  });
  assert.equal(before,0);await go(school);assert(await read(()=>save()));await reload();await place(teacher-52);
  assert.deepEqual((await read(info)).quests,['active']);await conversation('teacher');await still();
  assert((await read(info)).life?.introduced);await go(market);
  const xs=await people();assert.equal(xs.length,3);
  for(let i=0;i<3;i++){
   await place(xs[i]-55);if(i===1)await shot('street');
   await conversation('learn-'+kinds[i],true);assert.equal((await read(info)).life.tools[kinds[i]],1);
  }
  console.log('GUILD',job,'accepted',JSON.stringify(await read(info)));
  await reload();assert.deepEqual((await read(info)).quests,['completed','active','active','active']);
  // Count real render passes, not just the state timer or a static pose.
  await read(()=>{
   const work=LeafWorkMotion;
   window.workFrames=[];
   window.LeafWorkMotion={...work,draw(...args){
    const result=work.draw(...args),state=LeafGuild.motion();
    if(state&&result){
     if(args[0].globalAlpha!==1&&playerHitFlashUntil<=time)throw Error('dimmed tool during work');
     workFrames.push(state.progress);
     if(window.study){
      // Crop the live field at the player's feet. The canvas has the actual
      // camera transform here and the HUD has not been painted over it.
      const {canvas,frames}=study, bucket=Math.floor(state.progress*26);
      if(!frames[bucket]){
       const c=args[0],m=c.getTransform(),point=m.transformPoint(new DOMPoint(p.x+state.dir*18,p.y));
       const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
       ctx.drawImage(c.canvas,Math.round(point.x-136*m.a),Math.round(point.y-186*m.d),Math.round(272*m.a),Math.round(208*m.d),0,0,272,208);
       frames[bucket]=canvas.toDataURL('image/png').split(',')[1];
      }
     }
    }
    return result;
   }};
  });
  const first=await read(info);
  const [a,z]=job==='warrior'?areas.warrior.slice(-2):await read(()=>MAPS.filter(m=>m?.journey?.key===LeafJobChapters.paths[p.job][0]&&m.journey.hunt).slice(0,2).map(m=>m.storyId));
  assert(a&&z);
  if(process.env.WORK_BREAK==='1'){
   await read(()=>{p.story.life.guild.wear={mine:29,gather:29,explore:29};if(!save())throw Error('Cannot stage final use')});
   await reload();
   const tools=()=>read(()=>Object.fromEntries(['mine','gather','explore'].map(k=>[k,LeafLife.condition(k).left])));
   const field=async area=>{
    await go(area);await read(()=>{for(const m of mobs){m.alive=false;m.respawn=999}immune=90});
   };
   const interact=async (kind,possible)=>{
    const role=kind===4?'explore':kind===1||kind===2?'mine':'gather';
    const pos=await read(k=>{const m=MAPS[p.map];return (k===4?LeafGuild.monument(m):LeafRoads.gatherNodes(m).find(n=>n.kind===k)).x},kind);
    await place(pos);const was=await tools(),before=await read(info);
    await key();
    if(possible){
     await t.waitForFunction(r=>LeafGuild.motion()?.kind===r,role);await wait(375);await shot('final-'+role+'-'+was[role]);
     await t.waitForFunction(()=>!LeafGuild.motion());await wait(150);
     assert.deepEqual(await tools(),{...was,[role]:was[role]-1});
    }else{
     await wait(270);assert(!await read(()=>LeafGuild.motion()));
     const toast=await read(()=>document.getElementById('toast').textContent);
     console.log('BREAK_REFUSED',job,role,toast);assert(toast.includes('내구도 0'),toast);
     assert.deepEqual(await read(info).then(x=>[x.life,x.coins,x.gear]),[before.life,before.coins,before.gear]);
    }
   };
   assert.deepEqual(await tools(),{mine:1,gather:1,explore:1});await field(a);
   for(const kind of [1,0,4])await interact(kind,true);
   await reload();assert.deepEqual(await tools(),{mine:0,gather:0,explore:0});
   await field(z);for(const kind of [2,3,4])await interact(kind,false);
   await go(market);
   for(const [i,k] of kinds.entries()){
    const before=await tools();await place(xs[i]-41);await key();await wait(320);
    assert.deepEqual(await tools(),{...before,[k]:30});
   }
   assert.equal((await read(info)).coins,first.coins+30);
   await reload();assert.deepEqual(await tools(),{mine:30,gather:30,explore:30});
   await field(z);for(const kind of [2,3,4])await interact(kind,true);
   await go(market);
   for(let i=0;i<3;i++){await place(xs[i]-54);await conversation('report-'+kinds[i]);await still()}
   await reload();assert.deepEqual(await tools(),{mine:29,gather:29,explore:29});
   const end=await read(info);assert.deepEqual(end.quests,['completed','completed','completed','completed']);
   assert.equal(end.coins,first.coins+660);assert.deepEqual(errors,[]);
   console.log('BREAK_PASS',job,JSON.stringify({tools:await tools(),coins:end.coins}));return;
  }
  for(const id of [a,z]){
   await go(id);
   // Isolate the input, not the reward and wear transaction.
   await read(()=>{for(const m of mobs){m.x=80;m.vx=0;m.alive=false;m.respawn=999}immune=90;p.hp=maxHP()});
   const nodes=await read(()=>{const m=MAPS[p.map];return [...LeafRoads.gatherNodes(m),LeafGuild.monument(m)]});
   if(!nodes[4])throw Error('No stele '+JSON.stringify(nodes));
   for(const kind of id===a?[1,2,0,3,4]:[4]){
    const node=kind===4?nodes[4]:nodes.find(n=>n.kind===kind);await place(node.x-42);
    if(kind===1){
     await key();await t.waitForFunction(()=>!!LeafGuild.motion());await t.keyboard.down('ArrowLeft');await wait(180);await t.keyboard.up('ArrowLeft');
     assert(!await read(()=>LeafGuild.motion()));assert.equal(await read(()=>LeafLife.condition('mine').left),30);await place(node.x-42);
    }
    const role=kind===4?'explore':kind===1||kind===2?'mine':'gather';
    if(process.env.WORK_CONTACT==='1'&&id===a&&[1,0,4].includes(kind)){
     // Clover rabbits return immediately to their own stretch of ground.
     // Pick the overlapping patrol instead of dragging the first one across the field.
     const near=job==='warrior'&&await read(x=>{
      const candidates=mobs.filter(m=>m.touch>0&&m.base===GROUND);
      const here=m=>m.site?Math.max(m.site.l,Math.min(m.site.h,x)):x;
      const m=candidates.sort((a,b)=>Math.abs(x-here(a))-Math.abs(x-here(b)))[0];
      if(!m)return null;
      window.patrolForTool=m;
      return {pos:x+Math.min(57,Math.max(-57,here(m)-x)),name:m.monsterId||m.name,site:[m.site?.l,m.site?.h],x};
     },node.x);
     if(near){console.log('PATROL',job,role,near);await place(near.pos)}
     const start=await read(()=>{
      p.hp=Math.min(100,maxHP()-55);p.potions=1;
      if(controlOnKey('Digit1')!=='potion')placeOnKeyboard('potion','Digit1');
      return {hp:p.hp,wear:JSON.stringify(p.story.life.guild.wear),coins:p.coins};
     });
     await key();await t.waitForFunction(()=>!!LeafGuild.motion());await key('Digit1');
     const contact=await read(()=>{
      const m=window.patrolForTool||mobs.find(v=>v.touch>0);delete window.patrolForTool;
      if(!m)throw Error('No contact enemy '+JSON.stringify(mobs.map(v=>[v.name,v.base,v.touch]).slice(0,4)));
      const result={hp:p.hp,drinks:p.potions,progress:LeafGuild.motion()?.progress,enemy:m.monsterId||m.name,touch:m.touch};
      Object.assign(m,{x:p.x+6,y:GROUND,base:GROUND,home:p.x+6,vx:0,alive:true,respawn:0,hp:m.maxHP});
      immune=0;window.contactEnemy=m;
      return result;
     });
     console.log('LIVE_POTION',job,role,start.hp,JSON.stringify(contact));
     assert(contact.drinks===0&&contact.hp>start.hp&&contact.progress>=0);
     await t.waitForFunction(h=>p.hp<h,contact.hp,{timeout:1700});
     const hit=await read(()=>{
      const result={hp:p.hp,stopped:!LeafGuild.motion(),wear:JSON.stringify(p.story.life.guild.wear),coins:p.coins,toast:document.querySelector('#toast').innerText};
      const m=window.contactEnemy;m.alive=false;m.respawn=999;m.x=80;immune=90;delete window.contactEnemy;
      return result;
     });
     console.log('LIVE_HIT',job,role,JSON.stringify(hit));
     assert(hit.hp>start.hp&&hit.hp<contact.hp&&hit.stopped);
     assert.equal(hit.coins,start.coins);assert.equal(hit.wear,start.wear);
     await wait(780);await place(node.x-42);await read(()=>{p.hp=maxHP()});
    }
    // This sequence used to finish the job despite the hit. Isolate the
    // event from enemy AI and trigger the actual consumable and damage code.
    if(id===a&&[1,0,4].includes(kind)){
     await read(()=>{p.hp=Math.min(100,maxHP()-55);p.potions=1});
     const start=await read(()=>({hp:p.hp,wear:LeafGuild.motion(),state:JSON.stringify([p.story.life,p.story.gathering,p.story.materials,p.coins,p.gear.forgeShards])}));
     await key();await t.waitForFunction(()=>!!LeafGuild.motion());
     const sequence=await read(()=>{
      const drank=LeafConsumables.use('mixed_potion',activeCharacterSlot);
      const healed=p.hp,afterUse=!!LeafGuild.motion();
      showPlayerDamage(0);const shield=!!LeafGuild.motion();
      p.hp-=20;showPlayerDamage(20);
      return {drank:drank.ok,healed,afterUse,shield,hp:p.hp,interrupted:!LeafGuild.motion()};
     });
     console.log('RECOVER_HIT',job,role,start.hp,JSON.stringify(sequence));
     assert(sequence.drank&&sequence.afterUse&&sequence.shield&&sequence.hp>start.hp);
     if(process.env.OLD_HIT==='1'){
      assert(!sequence.interrupted);await t.waitForFunction(()=>!LeafGuild.motion());
      const wear=await read(r=>LeafLife.condition(r).left,role);
      assert.equal(wear,29);console.log('OLD_HIT_PAID',job,role,wear);return;
     }
     assert(sequence.interrupted);
     await wait(710);
     const after=await read(()=>JSON.stringify([p.story.life,p.story.gathering,p.story.materials,p.coins,p.gear.forgeShards]));
     assert.equal(after,start.state);
     await read(()=>{p.hp=maxHP()});
    }
    await read(film=>{
     workFrames.length=0;
     if(film){
      const canvas=document.createElement('canvas');canvas.width=272;canvas.height=208;
      window.study={canvas,frames:[]};
     }
    },process.env.STUDY==='1'&&id===a);
    const delayTool=process.env.DELAY_TOOL==='1'&&id===a;
    if(delayTool)await read(role=>{
     // Delay only this player's tool art. Retain real image decoding and the
     // normal draw, input, reward and save paths after restoring the getters.
     const proto=HTMLImageElement.prototype;
     const restore=[];
     for(const key of ['naturalWidth','complete']){
      const d=Object.getOwnPropertyDescriptor(proto,key);
      Object.defineProperty(proto,key,{...d,get(){
       return this.src.endsWith('/guild/'+role+'1.webp')?(key==='complete'?false:0):d.get.call(this);
      }});
      restore.push(()=>Object.defineProperty(proto,key,d));
     }
     window.releaseArt=()=>restore.forEach(f=>f());
    },role);
    await key();await t.waitForFunction(k=>LeafGuild.motion()?.kind===k,role);
    if(delayTool){
     await wait(670);
     const held=await read(()=>[LeafGuild.motion()?.progress,workFrames.length]);
     if(kind===3)await shot('tool-wait');
     await read(()=>{window.releaseArt();delete window.releaseArt});
     assert.deepEqual(held,[0,0],role+' waits for its own tool');console.log('WAITED',job,kind,...held);
    }
    await wait(450);await shot('work-'+kind);
    if(delayTool)assert(!/준비 중/.test(await read(()=>document.getElementById('toast').textContent)));
    await t.waitForFunction(()=>!LeafGuild.motion());await wait(160);
    if(process.env.STUDY==='1'&&id===a){
     const images=await read(()=>{const a=study.frames;delete window.study;return a});
     const n=[22,29,26,24,26][kind];
     const saved=images.map((v,i)=>v?i:null).filter(i=>i!=null);
     assert(saved.length>=4,'Missing working poses');
     const base=[29+26,0,29,29+26+22,29+26+22+24][kind];
     const folder=path.join(out,'frames',job);
     fs.mkdirSync(folder,{recursive:true});
     for(let i=0;i<n;i++){
      const target=i*25/(n-1);
      const k=saved.reduce((a,b)=>Math.abs(a-target)<=Math.abs(b-target)?a:b);
      fs.writeFileSync(path.join(folder,'work'+String(i+base).padStart(3,'0')+'.png'),Buffer.from(images[k],'base64'));
     }
     console.log('TAKES',job,kind,saved.length);
    }
    const frames=await read(()=>workFrames);
    assert(frames.length>=3&&frames[0]<.52&&frames.at(-1)>.60,job+' '+kind+' '+JSON.stringify(frames));
    console.log('MOTION',job,kind,frames.length,frames[0],frames.at(-1));
    const left=await read(role=>LeafLife.condition(role).left,role);
    const reward=await read(()=>document.getElementById('toast').textContent);
    assert(reward.includes('내구도 '+left+'/30'),reward);
    if(id===a&&kind===4)assert.notEqual(await read(()=>LeafGuild.log().at(-1).map===p.map),true,'길돌이 남은 다른 사냥터로 안내');
    console.log('FIELD',job,id,kind,JSON.stringify((await read(info)).life.wear),reward);
   }
  }
  const got=await read(info);assert.deepEqual(got.life.wear,{mine:2,gather:2,explore:2});
  assert.deepEqual(got.quests,['completed','ready','ready','ready']);assert.equal(got.gear[0],first.gear[0]+2);
  assert.equal(got.coins,first.coins+60);await go(market);
  for(let i=0;i<3;i++){await place(xs[i]-54);await conversation('finish-'+kinds[i]);await still()}
  const result=await read(info);assert.equal(result.coins,first.coins+660);
  assert.deepEqual(result.quests,['completed','completed','completed','completed']);await reload();
  const after=await read(info);assert.deepEqual(result.life,after.life);assert.equal(result.coins,after.coins);assert.deepEqual(result.gear,after.gear);
  assert.deepEqual(errors,[]);console.log('GUILD_PASS',job,JSON.stringify(after));
 }catch(e){console.error('GUILD_FAILURE',job,JSON.stringify(await read(info).catch(()=>null)));await shot('problem');throw e}
 finally{if(!desktop)await t.close()}
}
async function packaged(job){
 // Only run on a fresh hosted runner. Never enter a developer's local profile.
 assert.equal(process.env.GITHUB_ACTIONS,'true');assert.equal(process.env.RUNNER_ENVIRONMENT,'github-hosted');
 const profile=path.join(process.env.APPDATA,'LittleLeaf-StoryDev-v2');
 assert(!fs.existsSync(profile),'An existing game profile must not be used');
 const { _electron }=require('playwright');
 const app=await _electron.launch({executablePath:path.resolve(process.env.LEAF_TEST_EXE),timeout:42000,
  args:['--disable-gpu'],env:{...process.env,LITTLELEAF_OFFLINE:'1'}});
 try{
  const t=await app.firstWindow({timeout:36000});
  await t.waitForURL('leaf://game/index.html',{timeout:44000});await t.waitForFunction(()=>typeof Story!=='undefined'&&!!document.querySelector('#lab-badge'));
  const full=()=>app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].isFullScreen());
  const initial=await full();
  for(const state of [!initial,initial]){
   await t.keyboard.press('F11');
   for(let i=0;i<18&&await full()!==state;i++)await t.waitForTimeout(150);
   assert.equal(await full(),state);await t.waitForTimeout(340);
  }
  console.log('NATIVE_WINDOW',t.url(),await t.title(),initial,await full());
  await review(null,job,t);console.log('NATIVE_PASS',job);
 }finally{await app.close()}
}
(async()=>{
 if(process.env.LEAF_TEST_EXE){await packaged(process.argv[2]||'warrior');return}
 const game=await require('./serve-game.cjs')();file=game.url;
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const job of process.argv.length>2?process.argv.slice(2):Object.keys(areas))await review(b,job)}
 finally{await b.close();game.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
