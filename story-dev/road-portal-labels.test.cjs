'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8');
const roads=read('maps/roads30.js');
function fixture(){
 const rects=[],text=[],dest={name:'아르카나 협곡 선착장',storyId:'st_lens',range:'Lv.12~14',journey:{hunt:true}};
 const panel={addEventListener(){},setAttribute(k,v){this[k]=v},removeAttribute(k){delete this[k]},
  getBoundingClientRect:()=>({left:697,top:85,right:932,bottom:241,width:235,height:156})};
 const world={getBoundingClientRect:()=>({left:0,top:0,width:960,height:540})};
 const g={save(){},restore(){},beginPath(){},fill(){},measureText:()=>({width:160}),
  roundRect:(x,y,w,h)=>rects.push([x-c.cam,y,w,h]),fillText:(s,x,y)=>text.push([s,x-c.cam,y])};
 const c={g,cam:1528,W:1280,H:720,GROUND:574,rematchX:2225,MAPS:[dest],map:{},gate:2730,px:2040,
  current:()=>c.map,close:(x,r)=>Math.abs(c.px-x)<=r,gates:()=>[{x:c.gate,to:0}],
  gateEnemies:()=>['종이여우','유리날개'],objective:()=>({map:dest.storyId}),
  SproutPortal:{draw(){},height:168},Story:{control:()=>'↓',camera:{left:()=>c.cam}},
  document:{getElementById:id=>({world,questPanel:panel})[id],querySelectorAll:()=>[]},
  addEventListener(){},menuOpen:false,performance};
 c.p={get x(){return c.px}};c.window=c;vm.createContext(c);
 const slice=(a,b)=>roads.slice(roads.indexOf(a),roads.indexOf(b,roads.indexOf(a)));
 vm.runInContext(slice(' function nearestGate(',' function gateCue(')+slice(' const tagWidths=',' function mobLabel(')+
  slice(' const activeSign=',' function sign(){')+'\nfunction draw(){activeSign.map=null;'+
  slice('  const doors=gates();','  if(j){')+'}\nwindow.LeafRoads={portalHint};',c);
 vm.runInContext(read('gear/hud-overlap.js'),c);
 return {c,panel,text,rects,show:()=>{text.length=rects.length=0;c.draw()}};
}
test('Road gate signs fit the viewport without dragging the label or leaving a stray level row',()=>{
 const {c,show,text,rects}=fixture();
 for(const x of [78,1202,150,1130]){
  c.gate=c.cam+x;show();
  assert.deepEqual(text.map(t=>t[2]),[378,344]);
  for(const [left,,width] of rects){
   assert(left>=8&&left+width<=1272);assert(Math.abs(left+width/2-x)<=32);
  }
 }
 for(const x of [10,1250,-35,1310]){
  c.gate=c.cam+x;show();assert.equal(text.length,0);assert.equal(rects.length,0);
 }
});
test('Only a nearby gate beneath the tracker can dim it and map changes immediately clear the effect',()=>{
 const {c,show,panel}=fixture();
 const faded=()=>{c.LeafQuestOverlap(c.px-c.cam,574,.85);return panel['data-leaf-overlap']==='player'};
 c.gate=c.px=c.cam+1130;show();assert(faded());
 c.px-=104;assert(!faded());c.px+=104;
 show();assert(faded());c.map={};assert(!faded());
 c.gate=c.px=c.cam+150;show();assert(!faded());
});
