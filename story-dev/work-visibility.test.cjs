'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const dir=process.env.LEAF_TEST_DIST||path.resolve(__dirname,'../overlay/dist');
test('채집 중 보호 시간 때문에 캐릭터와 도구가 사라지지 않으며 실제 피격은 계속 표시한다',()=>{
 let src=fs.readFileSync(path.join(dir,'game.js'),'utf8');
 for(const [file,a,b] of require('./rules.json'))if(file==='game.js'){
  assert.equal(src.split(a).length,2);src=src.replace(a,()=>b);
 }
 const i=src.indexOf('const flashRemaining='),z=src.indexOf(" if(action?.kind==='bladeStep')drawBladeStepMarks",i);
 assert(i>=0&&z>i);
 const draw=new Function('secondJob','working','fishing','hit','time',`
  const window={LeafGuild:{motion:()=>working},LeafLife:{fishing:()=>fishing},LeafFieldReaction:{active:()=>false}};
  const ctx={globalAlpha:1,save(){}},currentMap={storyId:fishing?'camp':'field'},Story={paused:false},p={secondJob},
   action=null,adventurerLandingTime=0,adventurerHitTime=0,immune=.9,playerHitFlashUntil=hit?time+.48:0;
  ${src.slice(i,z)}
   return ctx.globalAlpha;
  }
  return 0;`);
 for(const second of [false,true]){
  assert.equal(draw(second,false,false,false,.1),second?0:.68);
  for(const fish of [false,true]){
   for(const t of [.01,.1,.18,.28,.36,.45])assert.equal(draw(second,!fish,fish,false,t),1);
   assert.equal(draw(second,!fish,fish,true,.1),second ? .32:.48);
  }
 }
});
