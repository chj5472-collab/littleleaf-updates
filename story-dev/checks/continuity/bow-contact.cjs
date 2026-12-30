'use strict';
const {chromium}=require('playwright'),path=require('node:path');
const game=require('node:url').pathToFileURL(path.resolve(process.env.GAME,'index.html')).href;
(async()=>{
const b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-accelerated-2d-canvas','--disable-gpu','--allow-file-access-from-files']});
try{
const t=await b.newPage({viewport:{width:1280,height:720}});const errors=[];t.on('pageerror',e=>errors.push(e.message));
await t.goto(game);
await t.evaluate(()=>{
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='궁수검사';
 const job='archer';p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=16;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids.landing_archer});delete p.story.journal.windhaven.debugReplay;
 setFirstJob(job);p.equipment.weapon='shortbow';p.story.journal.pilgrimage={pinewatch:{step:1,count:0,seen:[]}};p.jobSkills[JOBS[job].skills[0]]=1;
 p.jobSkills.piercingShot=1;placeOnKeyboard('job'+(activeJobSkills().indexOf('piercingShot')+1),'KeyS');p.map=Story.ids.pw_fern;p.story.place='pw_fern';initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);Story.god=true;StoryLedger.session(p,0);save();
});
await t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen);
const wait=x=>t.waitForTimeout(x),key=x=>t.keyboard.press(x);
const combat=()=>t.evaluate(()=>{
 const a=LeafJobChapters.active(),q=a.current(),foes=mobs.filter(m=>m.alive&&m.road&&Math.abs(m.y-p.y)<70);
 const mob=foes.sort((a,b)=>Math.abs(a.x-p.x)-Math.abs(b.x-p.x))[0];
 return {count:LeafJobChapters.tally(a.key),target:mob?.x,dx:mob?.x-p.x,hp:p.hp,max:maxHP(),dir:p.dir,x:p.x,goal:q.total,id:q.id,act:action?.kind,dy:mob?.y-p.y,life:mob?.hp,who:mob?.monsterId,top:mob?.maxHP,stun:mob?.stun,paused:Story.paused}
});
await t.waitForFunction(()=>mobs.filter(m=>m.road&&m.y===GROUND).length>=4);
await t.evaluate(()=>{
 window.rabbits=mobs.filter(m=>m.road&&m.y===GROUND).slice(0,4);
 const damage=damageMob;
 damageMob=function(m,...args){
  const before=m.hp,result=damage(m,...args);
  if(rabbits.includes(m))window.trace.push([rabbits.indexOf(m),args[0],args[1],Math.round(before-m.hp)]);
  return result;
 };
});
let failed=0;
for(const w of ['shortbow','longbow','crossbow'])for(const dir of [1,-1])for(const k of ['KeyX','KeyA','KeyS']){
 await t.evaluate(({w,dir})=>{
  window.trace=[];
  action=null;cool=0;skillCool=0;jobCooldowns={};jobEvents=[];projectiles=[];p.mp=maxMP();p.equipment.weapon=w;
  Object.assign(p,{x:3000,y:GROUND,vx:0,vy:0,dir});cam=cameraForPlayer();
  for(const m of mobs.filter(m=>m.road&&m.y===GROUND)){
   const i=rabbits.indexOf(m);
   const x=p.x+dir*([-1,0,104,195][i]??-1200);
   Object.assign(m,{x,home:x,stun:55,hurt:0,hp:5000,maxHP:5000,knock:0});
  }
 },{w,dir});
 await key(k); await wait(k==='KeyS'?1220:990);
 const res=await t.evaluate(()=>({hits:trace,dir:p.dir,equip:p.equipment.weapon,action:action?.kind,life:rabbits.map(m=>m.hp),cd:jobCooldowns}));
 const ids=res.hits.map(a=>a[0]).sort().join('');
 const expected=k==='KeyA'?'11':k==='KeyS'?'123':w==='crossbow'?'12':'1';
 const ok=ids===expected&&res.hits.every(a=>a[2]===dir&&a[3]>0);
 console.log(ok?'PASS':'FAIL',w,dir,k,JSON.stringify(res));
 failed+=Number(!ok);
}
console.log({failed,errors});if(failed||errors.length)process.exitCode=1;
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
