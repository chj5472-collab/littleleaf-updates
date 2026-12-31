'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.LEAF_STORY_DEV||__dirname;
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
let game=read('../overlay/dist/game.js');
for(const [file,a,b] of JSON.parse(read('rules.json')))if(file==='game.js'){
 assert.equal(game.split(a).length,2,a.slice(0,90));game=game.replace(a,()=>b);
}
new vm.Script(game);
function section(src,a,b){
 const start=src.indexOf(a),end=src.indexOf(b,start+1);
 assert(start>=0&&end>start,a+' ... '+b);return src.slice(start,end);
}
const jobs=read('dist/jobs.js');
const combat=[
 section(game,'function damageMob(','function launchRock('),
 section(game,'function heavyProjectileDamage(','function skillLocksMovement('),
 section(jobs,'function addPlayerProjectile(','function areaHit('),
 section(jobs,'function applyJobSkill(','function moveBackstep('),
 'function step(dt){',section(game,'for(const r of projectiles){if(r.skyBomb)','if(MAPS[p.map].ascent!=null)AscentHunt.respawn()'),'}'
].join('\n');
const road=section(read('dist/maps/roads30.js'),'function damage(m,amount,basic,interval)','function install(');
const gear=section(read('dist/gear/first-job.js'),'function hit(a,m,kind,amount,','function drain(');
function scene(stats={pierce:15}){
 const hits=[],basicFlags=[],sounds=[],effects=[],contacts=[];
 const hit=vm.runInNewContext(gear+';hit',{load:()=>({stats,buffs:{}}),empty:{}});
 const scale=vm.runInNewContext(road+';damage',{});
 const m={alive:true,x:144,y:559,hp:10000,maxHP:10000,road:true,stun:0};
 const c={mobs:[m],projectiles:[],floats:[],MAPS:[{}],fieldArtScale:{player:1},
  p:{x:100,y:574,map:0,level:60,job:'archer',secondJob:'shadowArcher',gear:{firstEquipped:{}}},
  isPaladin:()=>false,isBreaker:()=>false,isHeavyArcher:()=>false,elementalCasts:[],FIGHTER_TIMINGS:{},
  basicPower:()=>100,damage:()=>100,firstPower:()=>1,equippedWeapon:()=>({interval:.84}),
  StoryLedger:{criticalHit:()=>false},leafSound:{play:s=>sounds.push(s)},fx:k=>effects.push(k),
  LeafRoads:{damage(...args){basicFlags.push(args[2]);return scale(...args)},react(){}},
  LeafFirstJob:{hit(a,m,k,n,b){hits.push([k,b]);return hit(a,m,k,n,b)},drain(){}},
  LeafFinale:{absorb:(m,n)=>n},LeafFieldRescue:{contact:(m,k)=>contacts.push(k)},
  siegeAim:()=>({angle:0}),guideArrow(){},leafMuzzleTarget:()=>null,heavyBasicIndex:0,
  // The standalone summon asset sends these two payloads through the real scoped dispatcher.
  advanceLegion:r=>c.damageMob(m,r.bolt?'arrow':'piercing',1,r.bolt?110:1400,0,false)
 };
 c.window=c;vm.runInNewContext(combat,c);
 return {c,m,hits,basicFlags,sounds,effects,contacts};
}
function near(actual,expected){assert(Math.abs(actual-expected)<1e-7,actual+' vs '+expected)}
test('plain arrow retains road weapon speed and basic bonuses, twin shot stays a skill',()=>{
 const {c,m,hits,basicFlags,sounds,effects}=scene({basic:8,skill:7,pierce:15});
 c.applyHit({kind:'basic',heavyShot:0,dir:1});c.step(.04);
 c.shoot('arrow',1,100,{twin:true});c.step(.04);
 assert.deepEqual(basicFlags,[true,false]);
 assert.deepEqual(hits,[['arrow',true],['arrow',false]]);
 near(m.maxHP-m.hp,108*Math.pow(2,.62)+107);
 assert(sounds.includes('arrowImpact'));assert(effects.includes('doubleShotImpact'));
});
test('actual piercing shot retains the 15% cloak bonus, original audio and impact',()=>{
 const {c,m,hits,basicFlags,sounds,effects}=scene();
 c.applyJobSkill({kind:'piercingShot',dir:1,shortbow:true});c.step(.04);
 assert.deepEqual(basicFlags,[false]);assert.deepEqual(hits,[['piercing',false]]);
 near(m.maxHP-m.hp,160*1.15);
 assert(sounds.includes('pierceHit'));assert(effects.includes('pierceImpact'));
});
test('siege mode projectiles use their skill origin and keep arrow audio',()=>{
 const {c,m,hits,basicFlags,sounds}=scene({basic:8,skill:7,pierce:15});
 c.p.secondJob='heavyArcher';c.applyHit({kind:'siegeMode',dir:1});c.step(.04);
 assert.deepEqual(basicFlags,[false]);assert.deepEqual(hits,[['siegeMode',false]]);
 near(m.maxHP-m.hp,321);assert(sounds.includes('arrowImpact'));
});
test('shadow legion finisher cannot borrow the piercing shot cloak bonus',()=>{
 const {c,m,hits,contacts}=scene();m.road=false;m.finale=true;
 c.projectiles.push({kind:'shadowLegion',life:1});c.step(.04);
 near(m.maxHP-m.hp,1400);assert.deepEqual(hits,[['shadowLegion',false]]);
 assert.deepEqual(contacts,['shadowLegion']);
});
test('summoned arrows use skill bonuses without leaking into the next basic arrow',()=>{
 const {c,m,hits,basicFlags}=scene({basic:8,skill:7,pierce:15});
 c.projectiles.push({kind:'shadowLegion',life:1,bolt:true});
 c.shoot('arrow',1,100);c.step(.04);
 assert.deepEqual(basicFlags,[false,true]);
 assert.deepEqual(hits,[['shadowLegion',false],['arrow',true]]);
 near(m.maxHP-m.hp,110*1.07+108*Math.pow(2,.62));
});
test('explicit piercing origin wins inside a scoped attack, leaving impact sound intact',()=>{
 const {c,m,hits,sounds,contacts}=scene();m.road=false;m.finale=true;
 c.scopedArrow('shadowLegion',()=>c.damageMob(m,'piercing',1,100,0,true,0,false,'abyssPiercer'));
 assert.deepEqual(hits,[['abyssPiercer',false]]);near(m.maxHP-m.hp,100);
 assert.deepEqual(contacts,['abyssPiercer']);assert.deepEqual(sounds,['pierceHit']);
});
