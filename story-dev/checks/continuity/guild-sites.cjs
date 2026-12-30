'use strict';
// Inventory the installed maps in a running copy. This does not accept tasks,
// unlock destinations or write to player saves.
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url'),path=require('node:path');
const assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,args:['--allow-file-access-from-files','--no-sandbox','--disable-gpu']});
 try{
  const t=await b.newPage();
  await t.goto(pathToFileURL(path.resolve(process.env.GAME,'index.html')).href);
  const rows=await t.evaluate(()=>MAPS.flatMap(m=>{
   if(!m)return [];
   const team=LeafGuild.people(m);if(!team.length)return [];
   const other=[...m.npcs||[],...m.shops||[],...m.localLinks||[],m.spring].filter(n=>Number.isFinite(n?.x));
   const x=team.map(n=>n.x),near=team.flatMap(n=>other.filter(k=>Math.abs(k.x-n.x)<155).map(k=>[n.x,k.x,k.npcName||k.name||k.to]));
   return [{id:m.storyId,name:m.name,x,width:m.width,near}];
  }));
  console.table(rows.map(r=>[r.id,r.name,r.width,r.x.join(','),JSON.stringify(r.near)]));
  assert.equal(rows.length,17);
  for(const r of rows){
   assert.equal(r.x.length,3);assert(r.x.every((x,i,a)=>x>80&&x<r.width-80&&(!i||x-a[i-1]>=160)),r.id);
   for(const [x,y] of r.near)assert(Math.abs(x-y)>80,r.id+' '+x+' '+y);
  }
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
