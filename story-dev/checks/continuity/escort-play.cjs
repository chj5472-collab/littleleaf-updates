'use strict';
// Chrome exercises the public interaction. Stage the character, level and
// approach coordinates only. No puzzle state, quest reward or input is injected.
const {plans,prep}=require('./journal-play.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const url=require('node:url').pathToFileURL(require('node:path').resolve(process.env.GAME,'index.html')).href;
const routes=[
 [
  "←←←←↑↑←←↑",
  "→→↑↑↑↑→↑→↓←→↑←",
  "←↑→↑↑←←↓→↓←↓→→→↑↑←↑"
 ],
 [
  "→↑↑→→↑←←→→→↑",
  "←←←↓←←←→↑↑→→→→↑←↑↑",
  "←←←←←←↑↑↑↑→→→→→→↓↓↓↓↑↑↑"
 ],
 [
  "←←←↑←→↑→→↑↑↓←←←",
  "←↑←←←←←↓↓→→→→←↑↑↑→→→←",
  "←↑→→→↓↑↑↑←→→↑→→↓←↓↓↓←←←←↑↑↑"
 ],
 [
  "→→→↑↑↓↓→↑→↑↑→↑",
  "←↓←→↑↑→→→→↑←←←←↓↑←↑",
  "→↑↑↑←←↑↓→→↓↓→→↓←←←←←↑↑←↑↑→"
 ],
 [
  "↑→→→↓←←←↑↑←↑",
  "←←←←←→↑→↑→→→↓←↑→↑↑",
  "→→↑←←→↓↓↓↓←←↓↑→→←↑→↑↑→"
 ],
 [
  "↓→→→→←←↑←←←↓↑↑→→↑→↑",
  "←↑↑←←←←↓↓→→↓↓↑→↑←←↑→→→→↑→↓",
  "←↓←←←↑→↑→↑→→↓→→↑↑↑←←↓→↓←←←↑→"
 ]
];
const keys={'←':'ArrowLeft','→':'ArrowRight','↑':'ArrowUp','↓':'ArrowDown'};
async function visit(browser,c){
 const job=Object.keys(plans)[c%4],[second,weapon,skills]=plans[job];
 const page=await browser.newPage({viewport:{width:c===1?1024:1280,height:c===1?640:720}});
 const read=(f,arg)=>page.evaluate(f,arg),wait=n=>page.waitForTimeout(n);
 const tap=(key='Space')=>page.keyboard.press(key,{delay:24});
 const until=(f,t=10000)=>page.waitForFunction(f,null,{timeout:t});
 const errors=[];
 page.on('pageerror',e=>{errors.push(String(e));if(errors.length===1)console.error('pageerror',e.stack)});
 const current=()=>read(()=>{
  const m=MAPS[p.map],f=m?.finale,a=p.story?.journal?.finale?.books?.[f?.chapter];
  return {name:m?.name,job:p.job,hp:p.hp,level:p.level,xp:p.xp,x:p.x,y:p.y,step:a?.step,ledger:a?.escort,scene:StoryEvents.active(),
   say:StoryDialogue.active(),board:!!document.querySelector('#ll-episode[open]'),paused:Story.paused,menu:menuOpen,
   pin:window.LeafEscort?.marker(m),msg:document.querySelector('#ll-episode')?.innerText.slice(0,190)};
 });
 const reload=async()=>{
  await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
  await until(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused&&!StoryEvents.active());
 };
 const approach=async()=>{
  const target=await read(()=>{
   const field=MAPS[p.map],m=LeafEscort.marker(field);
   if(!m||!LeafFinale.miniMarkers().find(o=>o.x===m.x&&o.name===m.label))throw Error('Missing mini-map marker');
   if(LeafRoads.gatherNodes(field).some(o=>Math.abs(o.x-m.x)<=190))throw Error('Collection overlaps walking route');
   TerrainTraversal.detach();Object.assign(p,{x:m.x-36,y:GROUND,vx:0,vy:0,onGround:true});cam=cameraForPlayer();
   immune=Math.max(immune,5);return m.label;
  });assert(target.includes('두 길, 한 걸음'));await wait(190);
 };
 async function advance(expectBoard){
  for(let i=0;i<70;i++){
   const a=await current();
   if(expectBoard&&a.board)return;
   if(!expectBoard&&!a.board&&!a.paused&&!a.scene&&!a.say)return;
   if(a.say)await tap();
   await wait(a.say?145:87);
  }
  throw Error('Dialogue or episode unavailable '+JSON.stringify(await current()));
 }
 async function shot(id){
  if(!process.env.ESCORT_PICTURES)return;
  const b=(await page.screenshot({type:'jpeg',quality:62})).toString('base64');
  for(let i=0;i<b.length;i+=3400)console.log('ESCORTSHOT'+id+' '+i+' '+b.slice(i,i+3400));
 }
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await read(prep,{job,second,weapon,skills,c,level:33+5*c});
  await until(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
  await reload();
  // Count visible pixels changed by sprite draws on each half. A visible
  // cursor by itself is not evidence that a traveller was painted.
  await read(()=>{
   const proto=CanvasRenderingContext2D.prototype,draw=proto.drawImage;
   window.escortPixels=[0,0];
   proto.drawImage=function(...args){
    if(this.canvas.width!==960||this.canvas.height!==376||!this.canvas.closest?.('#ll-episode')||
       !args[0]?.naturalWidth&&args[0]?.width===960)return draw.apply(this,args);
    const t=this.getTransform(),x=Math.round(t.e),y=Math.round(t.f);
    if(!Number.isFinite(x)||x<31||x>929||y<64||y>366||Math.abs(t.a)>.8)return draw.apply(this,args);
    const side=+(x>480);
    if(window.escortPixels[side]>=120)return draw.apply(this,args);
    const before=this.getImageData(x-30,y-60,60,64).data;draw.apply(this,args);
    const after=this.getImageData(x-30,y-60,60,64).data;
    let pixels=0;
    for(let j=0;j<after.length;j+=4)if(Math.abs(before[j]-after[j])+Math.abs(before[j+1]-after[j+1])+Math.abs(before[j+2]-after[j+2])>18)pixels++;
    window.escortPixels[side]=Math.max(window.escortPixels[side],pixels);
   };
  });
  const start=await current(),pay=await read(()=>Math.round(xpToNextLevel(p.level)*.2));
  assert.equal(start.level,33+c*5);assert.equal(start.step,4);
  for(let i=0;i<3;i++){
   await approach();
   if(c===0&&i===0){
    await until(()=>Math.floor(time*12)%2===0);
    await shot('field');
   }
   await tap();await wait(100);await advance(true);
   await tap('h');await wait(80);
   const a=await current();assert(a.msg.includes('다음 한 걸음'));assert(a.msg.includes(routes[c][i][0]));
   if(i===0){
    await tap(keys[routes[c][i][0]]);
    await tap('Backspace');
    await wait(410);
    await shot(String(c));
    const pixels=await read(()=>window.escortPixels.slice());
    console.log('BOTH',job,c,pixels);
    assert(pixels.every(n=>n>80),JSON.stringify(pixels));
   }
   for(const [j,ch] of Array.from(routes[c][i]).entries()){
    await tap(keys[ch]);
    if(i===0&&j===3){
     const old=await current();assert(old.ledger.episode.state);
     await tap('Escape');await until(()=>!Story.paused&&!LeafEpisodes.active());
     if(c===0||c===5)await reload();
     await approach();await tap();await advance(true);
     assert.deepEqual((await current()).ledger,old.ledger);
    }
   }
   const win=await current();assert.equal(win.ledger.episode.won,true);assert.equal(win.xp,start.xp+i*pay);
   if(c===1&&i===1){
    await tap('Escape');await until(()=>!Story.paused);await reload();await approach();
   }
   await tap();await wait(140);await advance(false);
   const b=await current();assert.equal(b.step,4);assert.equal(b.xp,start.xp+(i+1)*pay);
   assert.equal(b.ledger.i,i+1);assert.deepEqual(b.ledger.paid,Array(i+1).fill(pay));
   if(i===2)assert(!b.pin);console.log('WALK',job,c,i,routes[c][i].length,pay,b.xp);
  }
  await reload();
  const end=await current();assert(!end.pin);assert.equal(end.ledger.i,3);assert.equal(end.xp,start.xp+3*pay);assert.equal(end.step,4);
  assert.deepEqual(errors,[]);console.log('SAVED',job,c,end.xp,'OK');
 }catch(e){
  console.log('FAILED',c,JSON.stringify(await current().catch(()=>null)));await shot('bad'+c);throw e;
 }finally{await page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{for(const c of [0,1,2,3,4,5])await visit(browser,c)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
