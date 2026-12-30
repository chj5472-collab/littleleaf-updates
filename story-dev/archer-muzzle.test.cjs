'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path'),rules=require('./rules.json');
const dir=process.env.LEAF_TEST_DIST||path.resolve(__dirname,'../overlay/dist');
const line=rules.find(row=>row[2].startsWith('function leafMuzzleTarget('))[2].split('function heavyProjectileDamage')[0];
let game=fs.readFileSync(path.join(dir,'game.js'),'utf8');
if(!game.includes('function leafMuzzleTarget(')){
 for(const [file,before,after] of rules)if(file==='game.js')game=game.replace(before,()=>after);
}
const parts=['monsterHitHeight','monsterHitHalfWidth','segmentCrossesMonster'].map(name=>{
 const start=game.indexOf('function '+name+'('),end=game.indexOf('\n}',start);
 assert.ok(start>=0&&end>start,name);
 return game.slice(start,end+2);
});
function world(){
 const p={job:'archer',x:500,y:574,map:0},mobs=[];
 const find=vm.runInNewContext([...parts,line,'leafMuzzleTarget'].join('\n'),{p,mobs,MAPS:[{}]});
 return {p,mobs,find};
}
for(const dir of [-1,1]){
 for(const [weapon,heights] of [['shortbow',[77]],['longbow',[80]],['crossbow',[58,69.3,64]]]){
  test(weapon+' '+dir+' forward center and at hand only, actual fire heights',()=>{
   const {p,mobs,find}=world();
   const same={alive:true,x:p.x,y:p.y},front={...same,x:p.x+dir*17};
   mobs.push({...same,x:p.x-dir},{...same,x:p.x+dir*41},{...same,alive:false},front,same);
   for(const kind of ['arrow','piercing'])for(const height of heights){
    const shot={kind,dir,y:p.y-height,forwardOrigin:p.x,trail:[{}],hits:new Set()},x=p.x+dir*40;
    assert.equal(find(shot,x),same);
    shot.hits.add(same);assert.equal(find(shot,x),front);
    shot.hits.add(front);assert.equal(find(shot,x),null);
    shot.hits.clear();shot.trail.push({});assert.equal(find(shot,x),null);
    shot.trail.pop();p.secondJob='mechanic';assert.equal(find(shot,x),null);p.secondJob=null;
    for(const k of ['rainColumn','lockRay'])assert.equal(find({...shot,[k]:true},x),null);
   }
  });
 }
 test('direction '+dir+' first-frame contact uses real body extents including high and low platforms',()=>{
  const {p,mobs,find}=world(),x=p.x+dir*40;
  const shot={kind:'arrow',dir,y:p.y-77,trail:[{}],hits:new Set()};
  function seen(y,extra={}){
   const mob={x:p.x+dir*14,y,alive:true,...extra};mobs.splice(0,mobs.length,mob);return find(shot,x)===mob;
  }
  assert.ok(seen(574,{harvest:{def:{height:48,half:17}}}));
  assert.ok(seen(530));
  assert.ok(!seen(490));
  assert.ok(!seen(640));
  assert.ok(seen(640,{roadBoss:true}));
  assert.ok(!seen(690,{roadBoss:true}));
 });
}

