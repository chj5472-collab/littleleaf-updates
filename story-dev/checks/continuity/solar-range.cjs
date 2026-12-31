'use strict';
// Geometry probe only. Run from an assembled GAME in isolated pages.
// Suppress damage and all writes during the synchronous scan.
const {prep}=require('./journal-play.cjs'),serve=require('./serve-game.cjs');
const {chromium}=require('playwright'),assert=require('node:assert/strict');
function scan(boss){
 const target=mobs.find(m=>m.alive&&!!m.finaleBoss===boss&&m.finale&&!m.elite);
 if(!target)throw Error('missing target');
 const list=mobs,orig=damageMob,desk={...target},hits=[];
 try{
  mobs=[desk];damageMob=(m,k)=>{if(m!==desk||k!=='druidSun')throw Error(k);hits.push(k)};
  const originX=1500,originY=GROUND;
  function intervals(dir,offset,blast){
   const result=[];
   for(let gap=0;gap<=1050;gap++){
    hits.length=0;desk.x=originX+gap*dir;desk.y=originY+offset;
    hitSunflower({originX,originY,dir,power:100,rank:5},blast);
    if(hits.length>1)throw Error('multiple hits per pulse');
    if(!hits.length)continue;
    const last=result.at(-1);
    if(last&&last[1]+1===gap)last[1]=gap;
    else result.push([gap,gap]);
   }
   return result;
  }
  const h=monsterHitHeight(desk),key=MAPS[p.map].storyId;
  return {map:key,boss,height:h,halfWidth:monsterHitHalfWidth(desk,h),scans:[-120,0,120].map(y=>{
   const run=dir=>({beam:intervals(dir,y,false),blast:intervals(dir,y,true)});
   return {y,right:run(1),left:run(-1)};
  })};
 }finally{damageMob=orig;mobs=list}
}
(async()=>{
 const server=await serve(),b=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-gpu']});
 try{
  for(const field of [1,4]){
   const page=await b.newPage();await page.goto(server.url,{waitUntil:'domcontentloaded'});
   await page.evaluate(prep,{job:'mage',second:'druid',weapon:'staff',level:60,c:5,field,skills:['druidSun']});
   await page.waitForFunction(()=>started&&!window.leafLoading&&!Story.paused&&mobs.some(m=>m.finale));
   const r=await page.evaluate(scan,field===4);
   for(const row of r.scans)assert.deepEqual(row.left,row.right);
   for(const band of Object.values(r.scans[1].right))assert.ok(band.some(([a,z])=>a<=600&&z>=600));
   console.log('BEAM',JSON.stringify(r));await page.close();
  }
 }finally{await b.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
