'use strict';
// Isolate the legacy skill engines with ordinary story map flags. Check the
// rendered update loop separately with checks/continuity/garden-guardian.cjs.
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(__dirname+'/'+file,'utf8');
const sprites=read('../overlay/dist/druid-garden-art.js');
const scripts=[read('dist/jobs-data.js'),read('dist/fighter.js'),sprites,read('dist/druid-garden.js'),read('dist/druid-link.js')].join('\n');
const setup=`const window={},leafSound={play(){}},KING_COURT=91,GROUND=574,WORLD=1200,platforms=[],activeCharacterSlot=0,
 started=true,action=null,menuOpen=null,MAPS=Array.from({length:4},(_,i)=>({storyId:'scene'+i})),
 isSafeMap=()=>true,hits=[],monsterHitHeight=()=>52,monsterHitHalfWidth=()=>66,
 damageMob=(_m,_id,_dir,power)=>hits.push(power),
 p={job:'mage',secondJob:'druid',map:0,hp:800,x:300,y:574,dir:1,jobSkills:{druidGarden:15,druidBond:1}};
let mobs=[]; Math.random=()=>.5;`;
const run=(fps)=>{
 basicPower=()=>100;
 const tick=(n,fn)=>{for(let i=0;i<Math.round(n*fps);i++)fn(1/fps)};
 const count=()=>[druidGardenPlants.length,druidFertilizers.length];
 const enemy={finale:true,alive:true,hp:50000,x:650,y:574,home:650,base:574};
 mobs=[enemy];
 const grow=n=>tick(n,updateDruidGarden);
 grow(5);
 const seeds=count();
 const dead={...enemy,alive:false,hp:0};mobs.push(dead);
 const fertilizer=[offerDruidFertilizer(dead),offerDruidFertilizer(dead)];
 grow(6);const fieldShots=hits.length;grow(14);
 const dew=dewDrops.length;
 p.map=1;mobs=[];grow(5);const town=count();
 p.map=2;mobs=[{...enemy,trialTarget:true}];grow(5);const dummy=count();
 p.map=3;hits.length=0;
 const boss={...enemy,boss:true,finaleBoss:true};mobs=[boss];
 grow(5);const bossSeeds=count();grow(6);const bossShots=hits.length;
 boss.alive=false;boss.hp=0;grow(.2);const cleared=count();
 p.jobSkills.druidBond=0;
 const solar=delay=>{
  resetAwakening();hits.length=0;
  const cast={dir:1,elapsed:0},shower={};
  mobs=[{...enemy,x:p.x+650}];
  startGrowthRain(shower);
  tick(delay,updateAwakening);
  startSunflower(cast,5);
  tick(6.25,dt=>{cast.elapsed+=dt;updateAwakening(dt);advanceSunflower(cast)});
  return hits.map(n=>Math.round(n*10)/10);
 };
 const sun=solar(1.1),late=solar(5.9),dry=solar(6.1);
 const hook=tag=>{
  const m={...enemy,x:950,home:950,...tag};
  p.x=300;p.y=574;grabFollowTarget=null;
  mobs=[m];
  const a={kind:'ironGrab',elapsed:0,dir:1};
  startBreakerSkill(a,1);
  tick(1.7,dt=>{if(a.elapsed<a.duration){const prev=a.elapsed;a.elapsed+=dt;advanceBreakerSkill(a,prev)}});
  return [Math.round(p.x),Math.round(m.x),m.home===950,grabFollowTarget===m];
 };
 return {seeds,fertilizer,fieldShots,dew,town,dummy,bossSeeds,bossShots,cleared,sun,late,dry,
  hook:['king','boss','storyBoss','finaleBoss'].map(key=>hook({[key]:true})),mob:hook({})};
};
for(const fps of [30,60,120])test('Story garden, full solar burst and grab path at '+fps+' FPS',()=>{
 const result=vm.runInNewContext(setup+'\n'+scripts+'\n('+run+')(fps)',{fps});
 const r=JSON.parse(JSON.stringify(result));
 assert.deepEqual(r.seeds,[2,0]);
 assert.deepEqual(r.fertilizer,[true,false]);
 assert.equal(r.fieldShots,5);assert.equal(r.dew,1);
 for(const state of [r.cleared,r.town,r.dummy])assert.deepEqual(state,[0,0]);
 assert.deepEqual(r.bossSeeds,[2,3]);assert.equal(r.bossShots,9);
 const series=(damage,burst)=>[...Array(10).fill(damage),burst];
 assert.deepEqual(r.sun,series(195,1105));
 assert.deepEqual(r.late,r.sun);
 assert.deepEqual(r.dry,series(150,850));
 for(const grab of r.hook)assert.deepEqual(grab,[854,950,true,true]);
 assert.deepEqual(r.mob,[300,396,false,false]);
});

const ui=read('dist/ui.js');
const follow=ui.slice(ui.indexOf('function followUpKey('),ui.indexOf('function updateExtraSlots()'));
function cue(id,overrides={}){
 const yes=()=>true;
 const context={id,action:null,equippedWeapon:yes,activeGlaive:null,projectiles:[],energyPalmTime:0,
  isBladeDancer:yes,isQiMaster:yes,isPaladin:yes,isBreaker:yes,isYokai:yes,isShadowArcher:yes,
  redlinePins:[.36,.72,1.08],redlineWindow:.3,grabWindup:.10,cool:0,...overrides};
 return vm.runInNewContext(follow+';followUpKey(id)||null',context);
}
test('Second press hints stop at the gameplay boundaries',()=>{
 for(const [id,label,open,closed] of [
  ['qiVortex','흡입',{projectiles:[{kind:'qiVortex',life:1}]},{projectiles:[{kind:'qiVortex',life:1,pulling:true}]}],
  ['energyPalm','방출',{energyPalmTime:.1,action:{kind:'basic'}},{energyPalmTime:2,action:{kind:'qiDragon'}}],
  ['moonGlaive','분열',{activeGlaive:{phase:'spin'}},{activeGlaive:{phase:'out',recall:true}}],
  ['redline','강타',{action:{kind:'redline',elapsed:1.18,pins:3}},{action:{kind:'redline',elapsed:1.18,pins:3,firedAt:1.1}}],
  ['ironGrab','이동',{action:{kind:'ironGrab',phase:'launch',elapsed:.11}},{action:{kind:'ironGrab',phase:'launch',elapsed:.09}}],
  ['samgwi','폭발',{samgwiCast:{t:4.8}},{samgwiCast:{t:4.8,burst:4.79}}],
  ['frostNova','파열',{iceShield:{}},{iceShield:{},cool:.1}],
  ['siegeMode','해제',{action:{resumeSiege:true}},{action:null}]
 ]){
  assert.equal(cue(id,open),label);
  assert.equal(cue(id,closed),null,id);
 }
});

for(const fps of [30,60,120])test('정원의 개화 시간과 단비 중 실제 연사 간격 · '+fps+' FPS',()=>{
 const result=vm.runInNewContext(setup+'\n'+scripts+'\n('+((fps)=>{
  basicPower=()=>100;
  const record=wet=>{
   resetAwakening();if(wet)startGrowthRain({});
   mobs=[{finale:true,alive:true,hp:50000,x:620,y:574,home:620,base:574}];
   const plant={id:1,x:480,y:574,dir:1,state:'flower',stateAge:0,age:0,shots:0,cooldown:0};
   const shots=[],settings=druidGardenSettings();
   for(let n=1;n<=4*fps;n++){
    const count=plant.shots;advanceDruidGardenPlant(plant,1/fps,settings);
    if(count!==plant.shots)shots.push(n);
   }
   return {shots,age:plant.stateAge};
  };
  return [record(false),record(true)];
 }).toString()+')(fps)',{fps});
 for(const [i,s] of result.entries()){
  assert(Math.abs(s.age-4)<1e-6);assert.equal(s.shots.length,i?6:4);
  for(let n=1;n<s.shots.length;n++)assert.equal(s.shots[n]-s.shots[n-1],fps*(i?.7:1));
 }
});
test('일반 적을 모으되 수호자는 끌려가거나 경고를 멈추지 않고 타격만 받는다',()=>{
 const jobs=read('dist/jobs.js');
 const grasp=jobs.slice(jobs.indexOf('const graspWindup='),jobs.indexOf('function advanceShadowBlade('));
 const probe=()=>{
  const one=(x,flags={})=>({x,y:574,home:x,base:574,alive:true,hp:9999,...flags});
  const boss=one(710,{boss:true,finaleBoss:true}),foe=one(750);mobs=[boss,foe];
  p.x=300;
  const a={kind:'abyssGrasp',dir:1,elapsed:1.25,soulPower:140};
  action=a;startGrasp(a,selectGraspTargets(),1);advanceGrasp(a,0);
  const first=[graspHolds(boss),graspHolds(foe),hits.length,boss.x,boss.home,foe.home];
  const wave={x:625,y:550,pulling:true,dir:1,life:vortexLife-vortexFlight,hitCount:0,amount:160};
  updateVortex(wave,.1);
  const still=boss.x;updateVortex(wave,1.72);
  const count=[hits.filter(m=>m===boss).length,hits.filter(m=>m===foe).length];
  const upper={target:boss,dir:1,contactX:boss.x,space:60,entry:0,finish:.60,floor:574,rank:1,power:100,scrapes:0,elapsed:.6};
  advanceGroundUpper(upper);
  return [first,still,boss.x,boss.base,boss.home,upper.contactX,p.x,count,[hits.filter(m=>m===boss).length,hits.filter(m=>m===foe).length]];
 };
 const scope={fx(){},jobFX:[],performance:{now:()=>0}};
 const r=vm.runInNewContext(setup.replace('hits.push(power)','hits.push(_m)').replace('action=null,','').replace('let mobs=[]','let action=null,mobs=[]')+'\n'+scripts+'\n'+grasp+'\n breakerBlastContact=()=>{};('+probe+')()',scope);
 assert.deepEqual(JSON.parse(JSON.stringify(r)),[[false,true,4,710,710,358],710,710,574,710,710,650,[10,10],[14,14]]);
});
