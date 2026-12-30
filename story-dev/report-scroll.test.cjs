'use strict';
const {setup:harvestWorld}=require('./harvest-maps.test.cjs'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),test=require('node:test');
function setup(){
 const c=harvestWorld();
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/consumables.js','utf8'),c);
 c.p.story.journal.harvest={i:22,kills:0,items:0,sites:[],accepted:false,paid:[]};
 Object.assign(c.Story,{here:()=>true,shopAt:()=>null,exit:()=>undefined});
 c.p.story.consumables={version:1,visited:{ashgate:true,boriyeoul:true,caldeonCity:true,windhaven:true},until:{},counts:{return_nearest:5,return_boriyeoul:2}};
 const code=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
 vm.runInContext(code.slice(code.indexOf(' function returnScroll('),code.indexOf(' function academyGoal(')),c);
 c.tip=(id,status='ready',slot=0)=>c.returnScroll({status,map:c.Story.ids[id]},slot);
 return c;
}

test('보리여울 보고는 가까운 마을의 실제 행선지를 확인하고 필요한 경우에만 지정 주문서를 안내한다',()=>{
 const {p,Story:S,tip}=setup(),d=p.story.consumables;
 p.map=S.ids.boarGlen;
 const before=JSON.stringify(p);
 assert.equal(tip('boriyeoul'),'보리여울 마을 귀환 주문서');
 assert.equal(tip('ashgate'),'가까운 마을 귀환 주문서');
 assert.equal(tip('ashgate','active'),'');
 assert.equal(tip('ashgate','completed'),'');
 assert.equal(tip('ashgate','ready',1),'');
 assert.equal(JSON.stringify(p),before);
 d.counts.return_boriyeoul=0;
 assert.equal(tip('boriyeoul'),'');
 d.visited.ashgate=false;
 assert.equal(tip('boriyeoul'),'가까운 마을 귀환 주문서');
 assert.equal(tip('ashgate'),'');
 p.map=S.ids.boriyeoul;assert.equal(tip('boriyeoul'),'');
});
test('보스방과 공용 재사용 대기 중에는 안내하지 않고 Q를 켜도 사용은 막는다',()=>{
 const c=setup(),{p,Story:S,tip,LeafConsumables:C}=c,d=p.story.consumables;
 p.map=S.ids.ag_keep;
 assert.equal(tip('ashgate'),'');
 p.map=S.ids.ag_span;d.until.scroll=Date.now()+10000;
 assert.equal(tip('ashgate'),'');
 d.until.scroll=0;c.menuOpen='questLog';
 assert.equal(tip('ashgate'),'가까운 마을 귀환 주문서');
 assert.equal(C.use('return_nearest',0).code,'busy');
 assert.equal(d.counts.return_nearest,5);
 c.Story.paused=true;assert.equal(tip('ashgate'),'');
 c.Story.paused=false;c.menuOpen='inventory';c.closeMenu=()=>{c.menuOpen=null};
 assert(C.use('return_nearest',0).ok);
 assert.equal(p.map,S.ids.ashgate);
 assert.equal(d.counts.return_nearest,4);
 assert.equal(tip('ashgate'),'');
});
