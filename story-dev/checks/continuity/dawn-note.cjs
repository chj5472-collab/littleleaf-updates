'use strict';
// CHROME=/chromium GAME=/assembled OUTPUT=/tmp/dawnnote91 node checks/continuity/dawn-note.cjs
// A disposable save starts at the unopened watch log. Only movement and
// immunity are assisted after loading. All lines, clues and the optional
// lantern puzzle advance through keyboard input, with no skip command.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),serve=require('./serve-game.cjs');
const {prep,skills}=require('./village-offers.cjs');
const out=path.resolve(process.env.OUTPUT||process.env.PATROL_OUT||'/tmp/dawnnote91');
fs.mkdirSync(out,{recursive:true});
const quotes=[
 '「통행인 한 명. 햇살잎 마을. 행선지 미상.」',
 '「마차에 탄 아이가 내 이름을 묻는다. 나는 문을 지키는 사람이라고 대답했다.」',
 '「아이가 내 손에 열쇠를 쥐여 주었다. 주인이 돌아오면 전해 달라고 했다.」'
];
function stage(){
 p.story.journal.pilgrimage.dawnwall={step:6,count:0,seen:[]};
 p.map=Story.ids.dawnwall_3;p.story.place='dawnwall_3';p.level=28;p.xp=0;
 p.hp=maxHP();p.mp=maxMP();loadMap(p.map);StoryLedger.session(p,0);
 if(!save())throw Error('temporary slot save failed');
}
function position(x){
 TerrainTraversal.detach();Object.assign(p,{x,y:GROUND,vx:0,vy:0,onGround:true,dir:1});
 immune=90;cam=cameraForPlayer();
}
function status(){
 const j=p.story.journal,v=j.pilgrimage.dawnwall,book=LeafQuestLog.snapshot();
 const quest=book.quests.find(q=>q.id==='vow:dawnwall:'+v.step);
 return {slot:activeCharacterSlot,hero:custom.name,map:MAPS[p.map].storyId,step:v.step,count:v.count,seen:v.seen,
  kills:p.kills||0,level:p.level,xp:p.xp,reward:quest?.reward?.xp,description:quest?.description,
  guide:LeafRoads.guidance()?.slice(0,3),hud:document.querySelector('#jrhud .jrmain')?.innerText,
  portal:bindings.dropThrough,lantern:j.roadCases?.dawnwall};
}
function line(){
 const e=document.querySelector('#ld-line'),name=document.querySelector('#ld-name'),face=document.querySelector('.ld-portrait');
 if(!StoryDialogue.active()||!e?.getClientRects().length)return;
 return {speaker:name.innerText,hero:!!name.closest('.ld-right'),text:e.innerText,portrait:face.dataset.face,
  art:face.style.backgroundImage!=='none',expression:face.dataset.expression,
  overflow:e.scrollWidth>e.clientWidth+2||e.scrollHeight>e.clientHeight+2,
  full:document.querySelector('.ld-next span')?.textContent!=='바로 보기'};
}
// Read the rendered world at the hero, not tag coordinates from the code.
// At 1280x720 the gold letters and cyan guide used to share rows 383–395.
// Ignore isolated highlights and the trail dots, and require both runs to
// be present so losing either the title or the arrow cannot pass the test.
function labelGap(){
 const center=Math.round(p.x-Story.camera.left()),top=280,w=220,h=154;
 const copy=document.createElement('canvas');copy.width=1280;copy.height=720;
 const g=copy.getContext('2d');g.drawImage(document.getElementById('world'),0,0,1280,720);
 const {data}=g.getImageData(center-w/2,top,w,h),gold=[],cyan=[];
 for(let y=0;y<h;y++){
  let letters=0,arrow=0;
  for(let x=0;x<w;x++){
   const off=4*(y*w+x),r=data[off],g=data[off+1],b=data[off+2];
   if(r>188&&g>142&&r>b+57)letters++;
   if(Math.abs(x-w/2)<20&&g>175&&b>150&&r+35<g&&r+16<b)arrow++;
  }
  if(letters>=6)gold.push(top+y);
  if(arrow>=6)cyan.push(top+y);
 }
 return {center,letters:[gold[0],gold.at(-1)],arrow:[cyan[0],cyan.at(-1)],
  goldRows:gold.length,cyanRows:cyan.length,gap:cyan[0]-gold.at(-1)-1};
}
async function run(browser,url){
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],states=[],speech=[],keys=[];
 page.setDefaultTimeout(24000);page.on('pageerror',e=>errors.push(e.stack||String(e)));
 const read=(fn,arg)=>page.evaluate(fn,arg),wait=n=>page.waitForTimeout(n);
 const idle=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active()&&!StoryDialogue.active()&&!LeafEpisodes.active());
 const press=(key='Space')=>{keys.push(key);return page.keyboard.press(key,{delay:46})};
 const shot=id=>page.screenshot({path:path.join(out,id+'.jpg'),quality:88});
 const write=()=>fs.writeFileSync(path.join(out,'result.json'),JSON.stringify({errors,states,speech,keys},null,2)+'\n');
 async function capture(id){
  await idle();await wait(260);const s={id,...await read(status)};states.push(s);write();
  console.log(id,s.map,s.step,s.count,s.xp,s.guide,s.description);await shot(id);
  assert.equal(s.hero,'새잎');assert.equal(s.slot,0);assert.deepEqual(errors,[]);
  return s;
 }
 async function aim(s,word){
  assert(s.guide[1].includes(word),JSON.stringify(s.guide));assert(Number.isFinite(s.guide[2]));
  await read(position,s.guide[2]);await wait(230);
  const near=await read(status);assert.equal(near.guide[0],'talk');assert(near.guide[1].includes(word));
 }
 async function converse(id,n){
  await press();await page.waitForFunction(()=>StoryDialogue.active());
  const lines=[];
  for(let i=0;i<n;i++){
   await page.waitForFunction(()=>StoryDialogue.active()&&document.querySelector('.ld-next span')?.textContent==='다음');
   await wait(95);const v=await read(line);assert(v?.full);
   lines.push(v);speech.push({id,...v});write();console.log(id,v.speaker,v.text);
   await shot(id+'-'+(i+1));assert.equal(v.speaker,'새잎');assert(v.hero&&v.art&&!v.overflow,JSON.stringify(v));
   assert(!v.text.includes('브란'));await press();
   if(i+1<n)await page.waitForFunction(old=>document.querySelector('#ld-line')?.innerText!==old,v.text);
  }
  await page.waitForFunction(()=>!StoryDialogue.active()&&!StoryEvents.active());return lines;
 }
 async function gate(s,name,dest){
  assert(s.hud.includes(name)&&s.guide[1].includes(name));await read(position,s.guide[2]);await wait(220);
  await press(s.portal||'ArrowDown');await page.waitForFunction(k=>MAPS[p.map].storyId===k&&!window.leafLoading,dest);
  await idle();await read(()=>{immune=90});
 }
 try{
  const [weapon,id]=skills.warrior;
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job:'warrior',weapon,id,c:0});await idle();await read(stage);await idle();await wait(420);
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');
  await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');await idle();await read(()=>{immune=90});
  const start=await capture('start');assert.equal(start.step,6);assert.equal(start.count,0);
  await aim(start,'초소 일지');const note=await converse('note',7);
  assert.deepEqual(note.filter(v=>v.text.startsWith('「')).map(v=>v.text),quotes);
  assert(note.at(-1).text.includes('이가 하나 빠진 열쇠'));
  const exit=await capture('to-barracks');assert.equal(exit.step,7);assert.equal(exit.xp,start.xp+start.reward);
  await gate(exit,'오래된 병영','dawnwall_4');
  const clues=['낡은 군번줄','병영 예비 열쇠','교대 일지'];
  for(const [i,word] of clues.entries()){
   const s=await capture('clue-'+(i+1));assert.equal(s.step,7);assert.equal(s.count,i);
   assert.equal(s.xp,exit.xp);assert(s.description.includes('병영 예비 열쇠'));
   await aim(s,word);await shot('near-'+(i+1));
   s.pixels=await read(labelGap);write();console.log('label',word,s.pixels);
   if(i===2)break;
   await press();await page.waitForFunction(k=>LeafJobChapters.tally('dawnwall')===k,i+1);
  }
  const [spare]=await converse('spare',1);
  assert(spare.text.includes('예비 열쇠')&&spare.text.includes('이가 전부 붙어'));
  await page.waitForFunction(()=>LeafEpisodes.active());await wait(220);await shot('lantern');
  // Two fast couriers cross, then return the lantern one by one to escort
  // the slower pair. Selection starts at the first person on the lit bank.
  const buttons={S:'Space',R:'ArrowRight',U:'ArrowUp'};
  for(const trip of ['SRSU','SU','RRSRSU','SU','SRSU'])for(const k of trip)await press(buttons[k]);
  await page.waitForFunction(()=>document.querySelector('#ll-episode')?.dataset.won==='true');
  await shot('rescued');await press();
  const signed=await capture('signature');assert.equal(signed.step,8);assert(signed.hud.includes('긁힌 서명'));
  assert.equal(signed.xp,exit.xp+exit.reward);assert.equal(signed.lantern.state.used,15);
  await aim(signed,'긁힌 서명');const [message]=await converse('reading',1);
  assert(message.text.includes('아르덴의 서명')&&message.text.includes('책임은 내가 진다'));
  const gateToCourt=await capture('to-court');assert.equal(gateToCourt.step,9);
  assert.equal(gateToCourt.xp,signed.xp+signed.reward);
  await gate(gateToCourt,'동문 안뜰','dawnwall_5');
  const end=await capture('arrived');assert.equal(end.step,9);assert.equal(end.kills,start.kills);assert.equal(end.xp,gateToCourt.xp);
  for(const s of states.filter(v=>v.id.startsWith('clue-'))){
   const {goldRows,cyanRows,gap}=s.pixels;
   assert(goldRows>=5&&cyanRows>=8,s.id+' missing label or chevron');
   assert(gap>=12,s.id+' label and chevron overlap '+JSON.stringify(s.pixels));
  }
  console.log('PASS',speech.length,'lines',keys.length,'keys',end.map);
 }catch(e){
  console.error('FAILED',String(e));errors.push(String(e));states.push({id:'error',...await read(status).catch(()=>({})),line:await read(line).catch(()=>null)});
  await shot('problem').catch(()=>{});throw e;
 }finally{write();await page.close()}
}
(async()=>{
 const host=await serve(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{await run(browser,host.url)}finally{await browser.close();host.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

