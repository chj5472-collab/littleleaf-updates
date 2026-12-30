'use strict';
// Browser path from a prepared Lv.58 save at the entrance. From the title,
// use only the journal, movement, dialogue, puzzle hints and the character slot.
const {plans,prep}=require('./journal-play.cjs');
const {chromium}=require('playwright'),serve=require('./serve-game.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
const job=process.argv[2]||'archer',[second,weapon,skills]=plans[job];
const initialXP=5175.5;
function state(){
 const b=p.story.journal.finale.books[5],area=MAPS[p.map];
 return {slot:activeCharacterSlot,job:p.job,second:p.secondJob,hp:p.hp,level:p.level,xp:p.xp,
  area:area.storyId,x:p.x,y:p.y,ground:GROUND,step:b.step,trail:b.trail,esc:b.escort?.i||0,dusk:b.dusk?.i||0,
  escortX:LeafEscort.marker(area)?.x,leafX:LeafDusk.marker(area)?.x,guard:!!Story.god,paused:Story.paused,
  msg:document.querySelector('#toast')?.textContent,dialog:StoryDialogue.active(),busy:StoryEvents.active(),
  panel:!!document.querySelector('#ll-episode[open]'),menu:menuOpen,alive:p.hp>0};
}
async function test(b,url){
 const t=await b.newPage({viewport:{width:1280,height:720}}),errors=[],data=[],hints=[];
 t.on('pageerror',e=>errors.push(e.message));t.setDefaultTimeout(20000);
 const wait=n=>t.waitForTimeout(n),snap=()=>t.evaluate(state);
 const shot=tag=>t.screenshot({path:path.join(out,job+'-'+tag+'.jpg'),quality:85});
 const key=async(k='Space')=>{await t.keyboard.press(k,{delay:38});await wait(99)};
 const join=async()=>{
  await t.reload({waitUntil:'domcontentloaded'});
  for(const k of ['#titleStart','.save-slot:not(.empty-slot)','#enterSlot'])await t.click(k);
  await idle();
 };
 async function idle(){
  await t.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&!menuOpen&&!StoryDialogue.active()&&!StoryEvents.active()&&p.hp>0);
  await wait(170);
 }
 async function walked(label){
  for(let i=0;i<7;i++){
   const {x,y,ground,[label]:target,alive}=await snap();assert(alive&&target);
   if(Math.abs(target-x)<63&&Math.abs(y-ground)<19)return;
   const dir=target>x?'ArrowRight':'ArrowLeft';
   await t.keyboard.down(dir);
   try{await t.waitForFunction(({target,d})=>!p.hp||(p.x-target)*d>=-36,{target,d:target>x?1:-1},{timeout:19000})}
   finally{await t.keyboard.up(dir)}
   await wait(130);
  }
  throw Error('Could not approach '+label);
 }
 async function record(tag,n){
  const s=await snap();
  assert(s.alive&&!s.guard);assert.equal(s.step,4);assert.equal(s.area,'finale_5_3');
  assert.deepEqual(s.trail,[0,113,0,176]);
  assert.equal(s.esc+s.dusk,n);
  let xp=initialXP+n*1655,level=58;
  if(xp>=8275){level++;xp-=8275}
  if(xp>=8450){level++;xp=0}
  assert.equal(s.level,level);assert.equal(s.xp,xp);
  const card=t.locator('#jrhud .jrmain[data-id="lastleaf:5"]');await card.waitFor();
  const guide=await card.innerText();
  data.push({tag,...s,guide});console.log(tag,s.level,s.xp,s.esc,s.dusk,Math.round(s.x),s.hp);
  fs.writeFileSync(path.join(out,job+'.json'),JSON.stringify({job,data,hints,errors},null,2)+'\n');
  return guide;
 }
 const panel=t.locator('#ll-episode[open]'),hint=panel.locator('.ep-details [role=status]');
 async function dialogue(want){
  for(let i=0;i<95;i++){
   const s=await snap();assert(s.alive);
   if(want?s.panel:!s.panel&&!s.paused&&!s.dialog&&!s.busy&&!s.menu)return;
   if(s.dialog)await key();else await wait(92);
  }
  throw Error('Dialogue stalled');
 }
 async function puzzle(i,escort){
  const tag=escort?'child':'leaf'+i;
  await walked(escort?'escortX':'leafX');await key();await dialogue(true);
  await wait(340);if(escort||i===6)await shot(tag);
  for(let n=0;n<44;n++){
   if(await panel.getAttribute('data-won')==='true')break;
   await key('KeyH');await panel.locator('.ep-details [data-kind=hint]').waitFor();
   const text=(await hint.innerText()).trim();hints.push({tag,text});
   if(escort){
    const arrow=text.match(/다음 한 걸음\s*([↑←↓→])/);
    assert(arrow,text);await key({'↑':'ArrowUp','←':'ArrowLeft','→':'ArrowRight','↓':'ArrowDown'}[arrow[1]]);
   }else{
    const move=text.match(/(왼쪽|오른쪽)\s*(\d+)\s*칸/);
    assert(move||text.includes('제자리'),text);
    if(move)for(let k=0;k<Number(move[2]);k++)await key(move[1]==='왼쪽'?'ArrowLeft':'ArrowRight');
    if(text.includes('뛰기'))await key('ArrowUp');
    await key();await wait(145);
   }
  }
  await t.locator('#ll-episode[open][data-won="true"]').waitFor();
  await wait(330);await key();await dialogue(false);await idle();
 }
 try{
  await t.goto(url,{waitUntil:'domcontentloaded'});
  await t.evaluate(prep,{job,second,weapon,skills,c:5,level:58,field:3});await idle();
  await t.evaluate(xp=>{
   const a=p.story.journal.finale.books[5];
   Object.assign(a,{first:145,last:190,trail:[0,113,0,176],posted:false});
   p.xp=xp;save();
  },initialXP);
  await join();const first=await record('arrival',0);
  assert(first.includes('검은 잎 6장면')&&first.includes('아이 1구간'),first);
  await key('KeyQ');const q=t.locator('#jrwin .jrnear:visible');await q.waitFor();
  assert.match(await q.innerText(),/검은 잎 6장면.*아이 1구간.*60/);
  await shot('start');await key('Escape');await idle();
  let order=process.env.LEAF_FIRST?[0,0,0,0,0,0,1]:[1,0,0,0,0,0,0];
  for(const [i,child] of order.entries()){
   await puzzle(i,!!child);await record('paid'+(i+1),i+1);
   if(!i||i===5)await shot('paid'+(i+1));
  }
  await shot('cap');await join();await record('rejoined',7);
  assert.deepEqual(errors,[]);await shot('saved');console.log('PASS',job,hints.length);
 }catch(e){
  console.error('FAIL',await snap().catch(()=>null),await hint.innerText({timeout:390}).catch(()=>null));
  await shot('failure').catch(()=>{});throw e;
 }finally{await t.close()}
}
(async()=>{
 const s=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu','--disable-accelerated-2d-canvas']});
 try{await test(b,s.url)}finally{await b.close();s.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
