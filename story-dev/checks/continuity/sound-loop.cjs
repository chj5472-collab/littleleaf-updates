'use strict';
// Probe only track names, source lifetimes and peak levels. No PCM or clip
// is written. Map placement is staged. Use isolated Chromium profiles.
const {plans,prep}=require('./journal-play.cjs'),{chromium}=require('playwright'),assert=require('node:assert/strict');
// file:// rejects local fetch in some Chromium builds. Use the same assets over loopback.
const serve=require('./serve-game.cjs');
function monitor(){
 const loops=[],taps=[],contexts=new Set();
 const begin=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(...args){
  const ret=begin.apply(this,args);
  contexts.add(this.context);
  if(this.loop&&this.buffer&&this.buffer.duration>4){
   const item={theme:window.MAPS?.[window.p?.map]?.music,seconds:+this.buffer.duration.toFixed(2),ended:false};
   loops.push(item);this.addEventListener('ended',()=>item.ended=true,{once:true});
  }
  return ret;
 };
 const connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(dest,...more){
  const ret=connect.call(this,dest,...more);
  if(dest instanceof AudioDestinationNode){
   const tap=this.context.createAnalyser();tap.fftSize=2048;
   connect.call(this,tap);
   taps.push(tap);contexts.add(this.context);
  }
  return ret;
 };
 window.soundStats=()=>{
  let peak=0;
  for(const a of taps){
   const buf=new Float32Array(a.fftSize);a.getFloatTimeDomainData(buf);
   for(const x of buf)peak=Math.max(peak,Math.abs(x));
  }
  return {context:[...contexts].map(n=>n.state),peak:+peak.toFixed(5),channels:taps.length,
   count:loops.length,active:loops.filter(a=>!a.ended).map(a=>a.seconds)};
 };
}
async function check(browser,url){
 const job='mage',[second,weapon,skills]=plans[job];
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[],music=[];
 page.on('pageerror',e=>errors.push(String(e)));
 page.on('response',r=>{
  const name=r.url().split('/').at(-1).split('?')[0];
  if(/\.(?:ogg|mp3|wav)$/.test(name)&&r.ok())music.push(name);
 });
 page.on('requestfailed',r=>{if(/\.(?:ogg|mp3)(\?|$)/.test(r.url()))errors.push(r.url().split('/').at(-1))});
 await page.addInitScript(monitor);await page.goto(url,{waitUntil:'domcontentloaded'});
 await page.evaluate(prep,{job,second,weapon,skills,level:60,c:5,field:0});
 const ready=()=>page.waitForFunction(()=>started&&!window.leafLoading&&!menuOpen&&!Story.paused);
 await ready();await page.reload({waitUntil:'domcontentloaded'});await page.click('#titleStart');await page.click('.save-slot:not(.empty-slot)');await page.click('#enterSlot');
 await ready();await page.keyboard.press('ArrowLeft');await page.waitForTimeout(900);
 console.log('SOUNDBOOT',await page.evaluate(()=>[Object.keys(leafSound),soundStats()]),music.slice(-3));
 let old,count;const bad=[];
 for(let c=0;c<6;c++)for(let f=0;f<5;f++){
  const before=music.length;
  const k=await page.evaluate(({c,f})=>{
   const id=Story.ids['finale_'+c+'_'+f];
   if(!MAPS[id])throw Error('Missing index');
   loadMap(id);return {id,name:MAPS[id].name,theme:MAPS[id].music};
  },{c,f});
  await ready();await page.evaluate(()=>{immune=12});
  const data=await page.evaluate(async t=>{
   const start=performance.now();let d,peak=0;
   do{
    await new Promise(r=>setTimeout(r,125));
    d=soundStats();peak=Math.max(d.peak,peak);
   }while(performance.now()-start<4500&&(!d.active.length||d.peak<.0001||d.active.length>1||performance.now()-start<850));
   return {...d,id:p.map,peak,current:MAPS[p.map].music};
  });
  const req=music.slice(before);
  console.log('THEME',c,f,k.name,k.theme,JSON.stringify(data),req.join(' '));
  if(data.id!==k.id||k.theme!==data.current||data.active.length!==1||data.peak<.0001||!data.context.includes('running'))bad.push(k.name);
  if(old===k.theme&&count!==data.count)bad.push('재시작 '+k.name);
  if(old!==k.theme&&count===data.count)bad.push('전환 '+k.name);
  old=k.theme;count=data.count;
 }
 console.log('MUSICCHECK',JSON.stringify({errors,bad}));assert.deepEqual(errors,[]);assert.deepEqual(bad,[]);
}
(async()=>{
 const server=await serve();
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-dev-shm-usage','--no-sandbox','--disable-gpu']});
 try{await check(browser,server.url)}finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
