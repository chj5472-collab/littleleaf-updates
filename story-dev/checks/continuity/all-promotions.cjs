'use strict';
// A separate browser per promotion. Start from a staged Lv.30 final town
// save only. Use the normal teacher and card, then the accelerated finale.
// RUN ONLY with GAME pointing to an isolated development installation.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {checkpoint,promotions}=require('../../second-play.cjs');
const {continueFinale}=require('./finale-play.cjs');
async function run(){
 const job=process.env.LEAF_ROUTE;
 assert(Object.hasOwn(promotions,job)&&process.env.OUTPUT&&process.env.GAME);
 const cards=Object.entries(promotions[job]).filter(([card])=>!process.env.CARD||card===process.env.CARD);
 assert(cards.length>0);
 fs.mkdirSync(process.env.OUTPUT,{recursive:true});
 for(const [card,second] of cards){
  try{
   await checkpoint(job,'promote',card,async(page,start)=>{
    assert.equal(start[1],second);assert.equal(start[2],30);assert(start[4]);
    const output=path.resolve(process.env.OUTPUT,second);
    const result=await continueFinale(page,job,{output});
    assert.equal(result.second,second);assert.equal(result.level,60);
    assert(result.creditsSeen&&result.ended&&result.reloaded);
    const end=await page.evaluate(()=>[p.job,p.secondJob,p.level,MAPS[p.map].storyId,p.equipment.weapon]);
    assert.deepEqual(end,[job,second,60,'finale_5_0',start[4]]);
    console.log('ROUTE_OK',JSON.stringify({start,end,chapters:result.books.length,portals:result.portals,keys:result.inputs,credits:result.creditsSeen,reloaded:result.reloaded}));
   });
  }catch(e){console.error('ROUTE_FAIL',job,card,String(e.stack||e).slice(0,640));process.exitCode=1}
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
