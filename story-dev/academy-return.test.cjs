'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),test=require('node:test');
const {setup}=require('./harvest-maps.test.cjs');
function route(){
 const c=setup();
 c.MAPS[0].portals=[];c.Windhaven.data.windhaven={portals:[]};c.LeafWindhaven={list:()=>[]};
 Object.assign(c.Story,{here:()=>true,shopAt:()=>null,exit:()=>undefined});
 for(const file of ['maps/harbor','events/chapter','events/consumables'])vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c);
 vm.runInContext('LeafHarbor.install(MAPS,Story.ids)',c);
 const js=fs.readFileSync(__dirname+'/dist/gear/journal.js','utf8');
 vm.runInContext(js.slice(js.indexOf(' function returnScroll('),js.indexOf(' function academyGoal(')),c);
 c.p.story.chapter=true;
 Object.assign(c.p.story.journal.windhaven,{cityIntro:true,index:3,gatePermit:true,patrol:{stage:1,count:60,paid:{}}});
 c.p.story.consumables={version:1,counts:{return_nearest:1,return_caldeon:1},visited:{caldeonCity:true},until:{}};
 c.go('cloverMeadow');
 c.q=c.LeafChapter.log().at(-1);
 assert.equal(c.q.id,'caldeon:cloverPatrol');
 return c;
}
test('기사단장 토벌 보고는 시가지 귀환과 훈련소 포탈을 구분하고 보고와 수량은 유지한다',()=>{
 const c=route(),{p,q,returnScroll:tip}=c;
 const before=JSON.stringify(p);
 assert.equal(tip(q,0),'가까운 마을 귀환 주문서');
 assert.match(c.returnLeg(q),/시가지 귀환 후 훈련소 포탈/);
 assert.equal(JSON.stringify(p),before);
 c.menuOpen='questLog';
 assert.equal(tip(q,0),'가까운 마을 귀환 주문서');
 assert.equal(c.LeafConsumables.use('return_nearest',0).code,'busy');
 c.menuOpen=null;
 assert(c.LeafConsumables.use('return_nearest',0).ok);
 assert.equal(p.map,c.Story.ids.caldeonCity);
 assert.equal(p.story.journal.windhaven.patrol.stage,1);
 assert.equal(c.LeafChapter.log().at(-1).status,'ready');
 p.story.consumables.until.scroll=0;
 assert.equal(tip(q,0),'');
});
test('시가지가 아닌 목적지, 부족한 수량, 잠긴 포탈, 보스전과 이동 횟수 동률은 제외한다',()=>{
 const c=route(),{p,q,returnScroll:tip}=c,d=p.story.consumables;
 assert.equal(tip({...q,status:'active'},0),'');
 assert.equal(tip({...q,targetNpcId:'someone'},0),'');
 assert.equal(tip(q,1),'');
 d.visited.boriyeoul=true;
 c.go('barleyFields');
 assert.equal(c.LeafConsumables.previewReturn('return_nearest',0).mapId,'boriyeoul');
 assert.equal(tip(q,0),'칼데온 귀환 주문서');
 d.counts.return_caldeon=0;assert.equal(tip(q,0),'');
 c.go('cloverMeadow');d.counts.return_nearest=0;assert.equal(tip(q,0),'');
 d.counts.return_caldeon=1;
 d.until.scroll=Date.now()+10000;assert.equal(tip(q,0),'');
 d.until.scroll=0;
 for(const id of ['ag_keep','caldeonAcademy','caldeonBarracks','caldeonEastGate','caldeonPalace']){
  c.go(id);assert.equal(tip(q,0),'',id);
 }
 c.go('eastCaravan');assert.equal(tip(q,0),'칼데온 귀환 주문서');
 c.Story.paused=true;assert.equal(tip(q,0),'');c.Story.paused=false;
 c.MAPS[c.Story.ids.caldeonCity].fieldLinks=[];
 assert.equal(tip(q,0),'');
});
test('아르덴 이후 잿빛 관문에서 훈련소로 돌아가는 마지막 보고도 안내한다',()=>{
 const c=route();c.p.level=25;c.p.story.journal.windhaven.patrol.stage=9;
 c.p.story.journal.harvest={i:21,kills:0,items:0,sites:[],accepted:false,paid:[]};
 c.go('ashgate');c.LeafConsumables.arrive();
 const q=c.LeafHarvest.log().at(-1);
 assert.equal(q.id,'harvest:22');assert.equal(q.status,'active');
 assert.equal(c.returnScroll(q,0),'칼데온 귀환 주문서');
});
