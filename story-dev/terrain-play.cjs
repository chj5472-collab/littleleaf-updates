'use strict';
// GAME=/path/to/dist CHROME=/path/to/chromium OUTPUT=terrain-original node terrain-play.cjs
// JOBS=archer LEVELS=10 TYPES=town,hunt ANGLES=left,center,right,upper MAPS=pinewatch
// ALL=1 includes every live first-job chapter field. BASELINE=/path/to/old/screens writes compare.html.
// PROBE=1 records large drawImage source cuts and scaled dimensions on one real rendering frame per pose.
// MOVE=1 tests jump/drop, a climb and a round-trip portal with real keys in hunting areas.
// TALK=1 ALL=1 TYPES=town checks approach, handoff, repeated visits and the first clue.
// Each job is an isolated QA save. Loads the real game and sets up the poses using its own map and camera.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..');
const game=path.resolve(process.env.GAME||path.join(root,'.test-game'));
const out=path.resolve(process.env.OUTPUT||path.join(root,'terrain-original'));
const split=(name,def)=>(process.env[name]||def).split(',').map(x=>x.trim()).filter(Boolean);
const jobs=split('JOBS','archer,mage,fighter,warrior'),levels=split('LEVELS','10,15,20,25').map(Number),types=split('TYPES','town,hunt,boss'),angles=split('ANGLES','left,center,right,upper'),maps=split('MAPS','');
if(angles.some(a=>!['left','center','right','upper'].includes(a)))throw Error('Use ANGLES=left,center,right,upper');
if(maps.length&&(jobs.length!==1||levels.length!==1))throw Error('Specify one JOBS and LEVELS when selecting MAPS by ID');
const baseline=process.env.BASELINE&&path.resolve(process.env.BASELINE);
if(baseline===out)throw Error('Use a separate OUTPUT directory for the new captures');
const base='http://127.0.0.1:8876/';
fs.mkdirSync(out,{recursive:true});
function init(job){
 started=true;characterCreated=true;activeCharacterSlot=0;custom.name='지형검수';
 p.story={id:'patrol',items:[],history:{},status:'done',chapter:1,journal:{windhaven:{},pins:[],entries:{},muted:[]}};
 p.level=10;p.xp=0;LeafChapter.debugRouteStart({job,map:Story.ids['landing_'+job]});
 setFirstJob(job);p.equipment.weapon=({mage:'staff',archer:'shortbow',fighter:'handWrap',warrior:'greatsword'})[job];
 if(job==='warrior'){
  p.story.springs={active:{spring_caldeon:true},last:'spring_caldeon'};
  Object.assign(p.story.journal.windhaven,{palaceStep:17,gatePermit:true,cityIntro:true,patrol:{stage:0,count:0,paid:{}}});
 }
 delete p.story.journal.windhaven.debugReplay;
 const home=job==='warrior'?'caldeonAcademy':LeafJobChapters.paths[job][0];
 p.map=MAPS.findIndex(m=>m.storyId===home);p.story.place=home;
 initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(p.map);save();
 return MAPS.flatMap((m,i)=>!m.storyId?[]:[{id:m.storyId,i,name:m.name,w:m.width,level:m.min,job:m.journey?.job,part:m.journey?.part,key:m.journey?.key,n:m.journey?.i,hunt:!!m.journey?.hunt,rabbit:m.rabbit,prairie:m.prairie,platforms:m.platforms?.length}]);
}
function prepare({job,level,i,type}){
 const m=MAPS[i],j=p.story.journal;
 p.level=Math.max(level,m.min||0);p.xp=0;
 if(job==='warrior'){
  j.windhaven.patrol.stage=level===10?0:9;
  if(level===10)delete j.harvest;
  else j.harvest={i:m.storyId==='ag_keep'?19:level===15?3:level===25?22:24,items:0,kills:0,accepted:m.storyId==='ag_keep',sites:[],paid:[]};
 }
 const order=LeafJobChapters.paths[job],part=job==='warrior'?0:(level-10)/5;
 j.pilgrimage={};
 for(const k of order.slice(0,part))j.pilgrimage[k]={step:13,count:0,seen:[]};
 if(type==='boss'&&m.journey&&order.includes(m.journey.key))j.pilgrimage[m.journey.key]={step:11,count:0,seen:[]};
 initializeStats();p.hp=maxHP();p.mp=maxMP();loadMap(i);
}
function pose(angle){
 const m=MAPS[p.map],upper=platforms.slice().sort((a,b)=>a.y-b.y||b.w-a.w)[0];
 if(angle==='upper'&&!upper)return false;
 const x=angle==='left'?210:angle==='right'?WORLD-210:angle==='upper'?Math.floor(upper.x+upper.w/2):Math.floor(WORLD/2);
 Object.assign(p,{x,y:angle==='upper'?upper.y:GROUND,vx:0,vy:0,dir:angle==='right'?-1:1});
 immune=3;cam=cameraForPlayer();hud();
 return {x,y:p.y};
}
function status(){
 const m=MAPS[p.map];
 return {map:m.storyId,name:m.name,job:p.job,level:p.level,x:p.x,y:p.y,cam,ground:GROUND,width:WORLD,
  platforms:platforms.length,foes:mobs.filter(v=>v.alive).length,paused:Story.paused,loading:!!window.leafLoading,
  screen:[innerWidth,innerHeight],canvas:[c.width,c.height]};
}
async function measure(){
 // Observe the live canvas for one animation frame, including the current camera transform.
 const calls=[],original=ctx.drawImage,owned=Object.hasOwn(ctx,'drawImage');
 try{
  ctx.drawImage=function(image,...a){
   const w=image.naturalWidth||image.width,h=image.naturalHeight||image.height;
   const [sx,sy,sw,sh]=a.length===8?a:[0,0,w,h];
   const [dw,dh]=a.length===2?[w,h]:a.slice(-2),tr=this.getTransform();
   const width=Math.abs(dw)*Math.hypot(tr.a,tr.b),height=Math.abs(dh)*Math.hypot(tr.c,tr.d);
   if(width>=240&&height>=20&&calls.length<96){
    const name=image.src?.startsWith('http:')?new URL(image.src).pathname:image.constructor.name;
    calls.push({name,source:[w,h],cut:[sx,sy,sw,sh],size:[width,height],ratio:[width/sw,height/sh]});
   }
   return original.call(this,image,...a);
  };
  await new Promise(resolve=>requestAnimationFrame(resolve));
 }finally{if(owned)ctx.drawImage=original;else delete ctx.drawImage}
 return calls;
}
function route(job,level,all){
 const special=job==='warrior'&&level<25;
 const key=special?'':job==='warrior'?'dawnwall':null;
 const pool=all.filter(m=>m.job===job&&(key?m.key===key:m.part===(level-10)/5));
 const first=(type,m)=>m?[{type,...m}]:[];
 const id=name=>all.find(m=>m.id===name);
 const role=m=>m.n===6?'boss':m.hunt||m.prairie||m.rabbit?'hunt':m.n?'story':'town';
 if(maps.length)return all.filter(m=>maps.includes(m.id)).map(m=>({...m,type:role(m)}));
 if(process.env.ALL==='1'){
  const warriorAreas={
   10:['caldeonGate','caldeonCity','caldeonPalace','caldeonAcademy','caldeonCommander','caldeonBarracks','caldeonYard','caldeonEastGate','eastCaravan','cloverMeadow','dandelionWay','dewbrookMeadow','poppyHill','barleyFields'],
   15:['boriyeoul','barleyWaves','sparrowField','windmillHill','goatRidge','brookwoodTrail','boarGlen'],
   20:['ashgate','ag_road','ag_roost','ag_wall','ag_lock','ag_under','ag_kennel','ag_span','ag_keep']
  };
  const group=special?warriorAreas[level].map(id):pool;
  if(group.some(m=>!m)||!group.length)throw Error('Missing map group '+job+' '+level);
  return group.map(m=>({...m,type:role(m)})).filter(m=>!process.env.TYPES||types.includes(m.type));
 }
 const town=special?id(({10:'caldeonAcademy',15:'boriyeoul',20:'ashgate'})[level]):pool.find(m=>m.n===0);
 const hunt=special?id(({10:'cloverMeadow',15:'windmillHill',20:'ag_road'})[level]):pool.find(m=>m.hunt);
 return [...first('town',town),...first('hunt',hunt),...first('boss',special?(level===20?id('ag_keep'):null):pool.find(m=>m.n===6))].filter(m=>types.includes(m.type));
}
async function traverse(t,job,m){
 const sample=await t.evaluate(()=>{
  const map=MAPS[p.map],climbs=map.traversal?.climbs||[];
  const climb=climbs.find(b=>b.bottom===GROUND)||climbs[0];
  let jump;
  for(const b of platforms){
   if(b.y<GROUND-117||b.y>=GROUND||b.movingTerrain)continue;
   const x=[b.x+b.w/2,b.x+50,b.x+b.w-50].find(x=>climbs.every(c=>Math.abs(c.x-x)>42)&&
    !platforms.some(o=>o!==b&&o.y>=GROUND-135&&o.y<GROUND&&o.x-13<x&&x<o.x+o.w+13));
   if(x!=null){jump={x,top:b.y,bottom:GROUND};break}
  }
  return {map:map.storyId,jump,climb,foes:mobs.filter(x=>x.alive).length};
 });
 const place=(x,y)=>t.evaluate(({x,y})=>{
  TerrainTraversal.detach();Object.assign(p,{x,y:y??GROUND,vx:0,vy:0});immune=12;cam=cameraForPlayer();
 },{x,y});
 const key=async(code,y,hold)=>{
  await t.keyboard.down(code);
  try{
   if(!hold)await t.keyboard.up(code);
   await t.waitForFunction(goal=>Math.abs(p.y-goal)<.01&&!p.vy, y,{timeout:10000});
  }finally{if(hold)await t.keyboard.up(code)}
 };
 for(const item of [sample.jump,sample.climb]){
  if(!item)continue;
  await place(item.x,item.bottom);
  await key('ArrowUp',item.top,item===sample.climb);
  await key('ArrowDown',item.bottom,item===sample.climb);
  item.roundTrip=true;
 }
 const gates=()=>t.evaluate(()=>{
  const map=MAPS[p.map],via=map.journey?LeafRoads.gates():map.fieldLinks?.length?map.fieldLinks:Story.localPortals();
  return via.map(g=>({...g,arrival:g.arrival?.x??g.arrival,to:typeof g.to==='string'?Story.ids[g.to]:g.to}));
 });
 const go=async gate=>{
  await place(gate.x);await t.keyboard.press('ArrowDown');
  await t.waitForFunction(i=>p.map===i&&!window.leafLoading,gate.to,{timeout:30000});
  const arrived=await t.evaluate(status);
  if(gate.arrival!=null&&Math.abs(arrived.x-gate.arrival)>2)throw Error('Portal arrival '+JSON.stringify({gate,arrived}));
  return {map:arrived.map,x:arrived.x,y:arrived.y};
 };
 const gate=(await gates()).sort((a,b)=>b.x-a.x)[0];
 if(gate){
  sample.outbound=await go(gate);
  const back=(await gates()).find(g=>g.to===m.i);
  if(!back)throw Error('Missing return portal '+JSON.stringify(sample));
  sample.returned=await go(back);
 }
 fs.appendFileSync(path.join(out,job+'-movement.jsonl'),JSON.stringify(sample)+'\n');
 console.log('MOVEMENT',JSON.stringify(sample));
}
async function conversation(t,tag){
 const pause=n=>t.waitForTimeout(n),key=k=>t.keyboard.press(k,{delay:60});
 const shot=async label=>{await pause(420);await t.screenshot({path:path.join(out,tag+'-'+label+'.jpg'),quality:95})};
 const scene=async()=>t.evaluate(()=>!!(StoryEvents.active()||StoryDialogue.active()));
 const speak=async label=>{
  await key('Space');
  await t.waitForFunction(()=>StoryDialogue.active(),undefined,{timeout:5000});
  await pause(1500);await shot(label);
  for(let i=0;i<14&&await scene();i++){await key('Space');await pause(280)}
  if(await scene())throw Error('Dialogue did not close in '+tag);
 };
 await t.evaluate(()=>{Object.assign(p,{x:WORLD/2,y:GROUND,vx:0,vy:0});cam=cameraForPlayer();hud()});
 await pause(650);await speak('meeting');
 const before=await t.evaluate(()=>[p.x-WORLD/2,p.dir,!!LeafJobChapters.resident(),p.xp,LeafJobChapters.active().current().id]);
 if(Math.abs(before[0])!==94||before[1]!==-Math.sign(before[0])||!before[2])throw Error(tag+' bad positions '+before);
 await speak('visit');
 const after=await t.evaluate(()=>[p.xp,LeafJobChapters.active().current().id]);
 if(before.slice(3).join()!==after.join())throw Error(tag+' repeated payment');
 await t.evaluate(()=>{p.x=LeafJobChapters.archive().x;cam=cameraForPlayer();hud()});await pause(320);
 await speak('maren');await shot('request');
 if(await t.evaluate(()=>LeafJobChapters.archive().mark))throw Error(tag+' offer persisted');
 await t.evaluate(()=>{
  const a=LeafJobChapters.active(),q=a.plan().rows[2];
  p.story.journal.pilgrimage[a.key]={step:2,count:0,seen:[]};loadMap(Story.ids[q.map]);
 });
 await t.waitForFunction(()=>!window.leafLoading);
 await t.evaluate(()=>{p.x=WORLD/2-110;p.y=GROUND;p.vx=0;p.vy=0;immune=20;cam=cameraForPlayer();hud()});
 await pause(480);await shot('clue');
 await t.keyboard.down('ArrowRight');await pause(265);await t.keyboard.up('ArrowRight');
 await speak('find');
 if(!await t.evaluate(()=>LeafJobChapters.active().current()?.id.endsWith(':3')))throw Error(tag+' clue not logged');
 console.log('TALK',tag,JSON.stringify(before));
}
async function run(browser,job){
 const t=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1});
 const errors=[];
 try{
  t.on('pageerror',e=>{console.error(e.stack?.slice(0,350));errors.push(e.message)});
  await t.route(base+'**',async route=>{
   const file=path.resolve(game,'.'+decodeURIComponent(new URL(route.request().url()).pathname));
   if(file.startsWith(game+path.sep)&&fs.existsSync(file))return route.fulfill({path:file});
   errors.push('missing asset '+file);console.error('MISS',file);await route.fulfill({status:404,body:''});
  });
  await t.goto(base+'index.html');await t.waitForTimeout(950);
  const all=await t.evaluate(init,job);fs.writeFileSync(path.join(out,job+'-maps.json'),JSON.stringify(all,null,1));
  await t.waitForTimeout(650);await t.reload();await t.waitForTimeout(900);
  await t.click('#titleStart');await t.waitForFunction(()=>!window.leafLoading);
  await t.click('.save-slot:not(.empty-slot)');await t.click('#enterSlot');
  const ready=()=>t.waitForFunction(()=>started&&!window.leafLoading,null,{timeout:35000});
  await ready();await t.waitForTimeout(800);
  for(const level of levels)for(const m of route(job,level,all)){
   const start=Date.now(),tag=job+'-'+level+'-'+m.type+'-'+m.id;
   if(!/^[a-zA-Z0-9_-]+$/.test(tag))throw Error('Unexpected map ID '+m.id);
   if(process.env.MOVE!=='1'&&process.env.RESUME&&angles.every(a=>a==='upper'&&!m.platforms||fs.existsSync(path.join(out,tag+'-'+a+'.png'))))continue;
   console.log('LOAD',tag);
   await t.evaluate(prepare,{job,level,i:m.i,type:m.type});await ready();await t.waitForTimeout(480);
   if(process.env.TALK==='1'){
    if(m.type==='town'&&m.key&&(job!=='warrior'||level===25))await conversation(t,tag);
    if(errors.length)throw Error(errors.join('\n'));
    continue;
   }
   if(['hunt','boss'].includes(m.type))await t.waitForFunction(()=>mobs.some(m=>m.alive),null,{timeout:8000});
   const loadMs=Date.now()-start;
   for(const angle of angles){
    const file=tag+'-'+angle+'.png',dest=path.join(out,file);
    if(process.env.RESUME&&fs.existsSync(dest))continue;
    const target=await t.evaluate(pose,angle);if(!target)continue;
    await t.waitForTimeout(angle==='upper'?1000:350);
    const state=await t.evaluate(status);
    if(state.loading||state.paused||state.map!==m.id||state.job!==job)throw Error('Wrong map or class: '+JSON.stringify(state));
    if(process.env.PROBE==='1'){
     const calls=await t.evaluate(measure);
     fs.appendFileSync(path.join(out,job+'-draws.jsonl'),JSON.stringify({file,calls})+'\n');
    }
    await t.screenshot({path:dest,timeout:20000});
    const row={file,target,loadMs,...state,errors};
    fs.appendFileSync(path.join(out,job+'.jsonl'),JSON.stringify(row)+'\n');
    console.log(JSON.stringify(row));
    if(Math.abs(target.y-state.y)>2||Math.abs(target.x-state.x)>2)throw Error('Pose did not settle at target '+file);
    if(errors.length)throw Error(errors.join('\n'));
   }
   if(process.env.MOVE==='1'&&m.type==='hunt')await traverse(t,job,m);
   if(errors.length)throw Error(errors.join('\n'));
  }
 }finally{await t.close()}
}
(async()=>{
 const chrome=process.env.CHROME||path.join(root,'review-asset-18058902187/chromium');
 const browser=await chromium.launch({executablePath:fs.existsSync(chrome)?chrome:undefined,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox']});
 try{for(const job of jobs)await run(browser,job)}finally{await browser.close();if(baseline)compare()}
})().catch(e=>{console.error(e);process.exitCode=1});

function compare(){
 const rel=path.relative(out,baseline).split(path.sep).map(encodeURIComponent).join('/');
 const files=fs.readdirSync(out).filter(name=>/^[a-zA-Z0-9_-]+[.]png$/.test(name));
 const pairs=files.filter(name=>fs.existsSync(path.join(baseline,name)));
 if(!pairs.length)throw Error('No matching captures in '+baseline);
 const page=`<!doctype html><html lang="ko"><meta charset="utf-8"><title>리틀리프 지형 비교</title>
<style>body{margin:12px;background:#19221f;color:#faf9ee;font:16px system-ui}nav{display:flex;align-items:center;gap:12px;padding:9px 0}input{width:24vw}main{position:relative;width:1280px;height:720px}img{position:absolute;inset:0;width:1280px;height:720px}select,button{padding:4px;font:inherit}</style>
<nav><button id="prev">이전</button><select id="map"></select><button id="next">다음</button>원본<input id="slide" type="range" min="0" max="100" value="50">수정본 <span id="count"></span></nav>
<main><img id="before" alt="원본"><img id="after" alt="수정본"></main>
<p>1280 × 720 원본 배율 · 경계선을 움직여 같은 위치를 비교하세요. ← →로 장면 이동, 스페이스로 전환</p>
<script>const files=${JSON.stringify(pairs)},base=${JSON.stringify(rel).replace(/</g,'\\u003c')},$=s=>document.getElementById(s);
for(const name of files)$('map').add(new Option(name.slice(0,-4),name));
function move(n=0){const i=($('map').selectedIndex+n+files.length)%files.length;$('map').selectedIndex=i;$('count').textContent=(i+1)+' / '+files.length;$('before').src=base+'/'+files[i];$('after').src=files[i]}
function split(){$('after').style.clipPath='inset(0 '+(100-$('slide').value)+'% 0 0)'}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);$('map').onchange=()=>move();$('slide').oninput=split;
document.onkeydown=e=>{if(e.code==='Space'){e.preventDefault();$('slide').value=+$('slide').value===100?0:100;split()}else if(['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();move(e.code==='ArrowLeft'?-1:1)}};move();split()</script></html>`;
 fs.writeFileSync(path.join(out,'compare.html'),page);
 console.log('Paired',pairs.length,'out of',files.length,'captures');
}
