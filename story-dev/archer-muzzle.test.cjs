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


test('원정 보스 밀착 관통 및 시즈모드 공성 행진',()=>{
 const read=f=>fs.readFileSync(path.join(f==='siege-march.js'?dir:path.join(__dirname,'dist'),f),'utf8');
 const src=[...parts,...['jobs-data.js','jobs.js','siege-march.js'].map(read)].join('\n');
 const run=vm.runInNewContext(src+`
  let action,p,mobs,projectiles,damageMob;
  basicPower=()=>100;fx=()=>{};
  (dir,hz,mode)=>{
   const shadow=mode==='shadowArcher',siege=mode==='siegeMode',hits=[];
   p={job:'archer',secondJob:shadow?mode:'heavyArcher',level:58,x:500,y:574,dir,vy:0,hp:100,mp:100,
    equipment:{weapon:shadow?'shortbow':'longbow'},jobSkills:shadow?{abyssPiercer:15}:{siegeMode:1,siegeMarch:1}};
   action=null;jobCooldowns={};projectiles=[];
   mobs=(shadow?[-1,0,1,24,29,30,31,70,500,600]:[300]).map(d=>({d,x:p.x+dir*d,y:p.y,alive:true,finale:true,finaleBoss:true,boss:true}));
   if(shadow)Object.assign(mobs[2],{finale:false,finaleBoss:false,boss:false,harvest:{def:{height:68,half:17}}});
   damageMob=(m,k,d,n)=>hits.push([m.d,n]);
   if(siege)assert.ok(castJobSkill('siegeMode'));
   const before=action,id=shadow?'abyssPiercer':'siegeMarch';
   assert.ok(castJobSkill(id));assert.equal(p.mp,shadow?20:40);assert.equal(jobCooldowns[id],shadow?12:75);
   if(shadow){
    releaseGreatArrow(action.dir,action.rank);
    const r=projectiles[0];for(let i=0;i<hz&&r.life>0;i++)advanceGreatArrow(r,1/hz);
   }else{
    assert.equal(action.resumeSiege,before);action.cutin=false;
    for(let i=1;i<=4.1*hz;i++){const prev=action.elapsed;action.elapsed=i/hz;advanceMarch(action,prev)}
   }
   return JSON.stringify(hits);
  }`,{assert,W:1240,MAPS:[{}],cool:0,started:true,menuOpen:false,custom:{},playUltimateCutin(){},save(){},leafSound:{play(){}}});
 for(const face of [-1,1])for(const hz of [30,60,120]){
  assert.deepEqual(JSON.parse(run(face,hz,'shadowArcher')),[0,1,24,29,30,31,70,500].map(d=>[d,1100]));
  assert.deepEqual(JSON.parse(run(face,hz,'heavyArcher')),[[300,3500]]);
  assert.deepEqual(JSON.parse(run(face,hz,'siegeMode')),[[300,5250]]);
 }
});
