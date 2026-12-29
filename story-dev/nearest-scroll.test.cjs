'use strict';
const {setup:harvestWorld}=require('./harvest-maps.test.cjs'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),test=require('node:test');
function setup(){
 const c=harvestWorld();
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/consumables.js','utf8'),c);
 c.p.story.journal.harvest={i:22,kills:0,items:0,sites:[],accepted:false,paid:[]};
 Object.assign(c.Story,{here:()=>true,shopAt:()=>null,exit:()=>undefined});
 c.p.story.consumables={version:1,visited:{ashgate:true,boriyeoul:true,caldeonCity:true,windhaven:true},until:{},counts:{return_nearest:5,return_boriyeoul:2}};
 return c;
}
for(const second of [false,true])test((second?'2차':'1차')+' 전사, 양쪽 마을 방문 후 거리상 가까운 마을로만 귀환',()=>{
 const {p,Story:S,MAPS:M,LeafConsumables:C,LeafHarvestMaps:H}=setup();
 if(second){p.secondJob='paladin';p.level=33}
 const route=H.route, near=route.indexOf('boriyeoul'),far=route.indexOf('ashgate');
 for(const id of route.slice(near+1)){
  p.map=S.ids[id];const i=route.indexOf(id);
  if(i===far||M[p.map].returnBlocked)continue;
  const expected=i-near<Math.abs(i-far)?'boriyeoul':'ashgate';
  const state=p.story.consumables;state.until.scroll=0;state.counts.return_nearest=1;
  assert.equal(C.previewReturn('return_nearest',0).mapId,expected,id);
  assert.equal(state.counts.return_nearest,1);
  assert.ok(C.use('return_nearest',0).ok,id);
  assert.equal(M[p.map].storyId,expected,id);
  assert.equal(state.counts.return_nearest,0);
 }
});
test('방문 전·통행 불가·지정 귀환과 이동 실패 원복',()=>{
 const {p,Story:S,MAPS:M,LeafConsumables:C}=setup();
 const d=p.story.consumables,near=()=>C.previewReturn('return_nearest',0).mapId;
 p.map=S.ids.sparrowField; d.visited.boriyeoul=false;assert.equal(near(),'ashgate');
 d.visited.boriyeoul=true;M[S.ids.barleyWaves].closed=true;assert.equal(near(),'ashgate');
 M[S.ids.barleyWaves].closed=false;M[S.ids.boriyeoul].returnBlocked=true;assert.equal(near(),'ashgate');
 M[S.ids.boriyeoul].returnBlocked=false;p.map=S.ids.boarGlen;
 assert.equal(C.previewReturn('return_boriyeoul',0).mapId,'boriyeoul');
 d.visited.ashgate=false;assert.equal(near(),'boriyeoul');
});
test('이동 실패 시 주문서와 쿨타임 원복',()=>{
 const c=setup(); c.loadMap=()=>{}; c.p.map=c.Story.ids.windmillHill;
 const d=c.p.story.consumables;
 assert.equal(c.LeafConsumables.use('return_nearest',0).code,'move');
 assert.equal(d.counts.return_nearest,5);assert.equal(d.until.scroll,undefined);
});
