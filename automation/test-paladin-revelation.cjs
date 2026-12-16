'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const root=process.argv[2]||path.join(__dirname,'../overlay/dist');
const sounds=[],hits=[];
const p={x:500,y:600,dir:1,vy:0,job:'warrior',secondJob:'paladin',level:60,equipment:{weapon:'swordShield'},jobSkills:{holyRevelation:1}};
const holyState={casts:new Map(),serial:0,revelation:null};
const mobs=[{x:680,y:600,alive:true},{x:790,y:600,alive:true}];
function crosses(m,x0,y0,x1,y1,xPadding=0,yPadding=0,below=yPadding){
 const left=m.x-26-xPadding,right=m.x+26+xPadding,top=m.y-80-below,bottom=m.y+yPadding,dx=x1-x0;
 if(Math.max(x0,x1)<left||Math.min(x0,x1)>right)return false;
 const enter=dx?Math.max(0,Math.min((left-x0)/dx,(right-x0)/dx)):0;
 const exit=dx?Math.min(1,Math.max((left-x0)/dx,(right-x0)/dx)):1;
 const a=y0+(y1-y0)*enter,b=y0+(y1-y0)*exit;
 return Math.min(a,b)<=bottom&&Math.max(a,b)>=top;
}
const c=vm.createContext({p,holyState,mobs,arch:{remaining:0},leafSound:{play:n=>sounds.push(n)},custom:{gender:'male'},fieldArtScale:{player:.85},action:null,cam:0,W:1280,WORLD:3000,isQiMaster:()=>false,isBreaker:()=>false,isWildcard:()=>false,monsterHitHeight:()=>80,damageMob:(m,k,d,v)=>hits.push({m,k,v}),segmentCrossesMonster:crosses});
vm.runInContext(fs.readFileSync(path.join(root,'jobs-data.js'),'utf8'),c);
c.basicPower=()=>100;
vm.runInContext(fs.readFileSync(path.join(root,'paladin-revelation.js'),'utf8'),c);
const run=x=>vm.runInContext(x,c);
// SP caps, free ranks, old-save refund and description/damage growth use the real job data.
const caps={holySword:17,holyShard:15,holyShield:15,holyOrb:15,gungnir:15,holyRevelation:15,archangel:1};
for(const [id,max] of Object.entries(caps))assert.equal(run(`JOB_SKILLS.${id}.max`),max,id);
assert.equal(run('JOB_SKILLS.archangel.freeSP'),true);
p.jobSkills={holySword:19,holyShard:18,holyShield:18,holyOrb:18,gungnir:18,holyRevelation:1,archangel:1};
run('initJobState()');
assert.equal(run('advancementPoints()'),14);
for(const [id,max] of Object.entries(caps))if(id!=='holyRevelation')assert.equal(p.jobSkills[id],max,id);
assert.equal(p.jobSkills.holyRevelation,1);
p.jobSkills.holyRevelation=15;
assert.equal(run('paladinSpent()'),91);assert.equal(run('advancementPoints()'),0);
const ranges={holySword:[80,120],holyShard:[80,150],holyShield:[250,350],holyOrb:[40,70],orbBuff:[3,15],gungnir:[400,550],gungnirPulse:[150,250],gungnirBuff:[10,20],holyRevelation:[25,45],revelationFinal:[1000,1500]};
for(const [id,[lo,hi]] of Object.entries(ranges)){
 const skill=id==='orbBuff'?'holyOrb':id==='gungnirPulse'||id==='gungnirBuff'?'gungnir':id==='revelationFinal'?'holyRevelation':id;
 const values=Array.from({length:caps[skill]},(_,i)=>run(`paladinPercent('${id}',${i+1})`));
 assert.equal(values[0],lo,id);assert.equal(values.at(-1),hi,id);assert(values.every((v,i)=>i===0||v>=values[i-1]),id);
}
assert.equal(run('holyShardHP(0)'),0);assert.equal(run('holyShardHP(1)'),28);assert.equal(run('holyShardHP(15)'),500);
p.level=47;run('initJobState()');assert.equal(p.jobSkills.holyRevelation,0);assert(run('paladinSpent()<=darkKnightBudget()'));
p.level=60;p.jobSkills={holySword:1,holyRevelation:15,archangel:1};
assert.equal(run('advancementPoints()'),76);
const step=(dt=.025)=>run(`tickRevelation(${dt});if(action){let prev=action.elapsed;action.elapsed+=${dt};advanceRevelation(action,prev);if(action.elapsed>=action.duration)action=null;}`);
const allocation=JSON.parse(run(`JSON.stringify((()=>{const enemies=Array.from({length:3},(_,i)=>({alive:true,x:700+i*80,y:600})),r={blades:Array.from({length:12},(_,i)=>({i,target:null}))};assignRevelationTargets(r,enemies);const initial=enemies.map(m=>r.blades.filter(b=>b.target===m).length);enemies[0].alive=false;assignRevelationTargets(r,enemies.filter(m=>m.alive));const afterDeath=enemies.slice(1).map(m=>r.blades.filter(b=>b.target===m).length),dead=r.blades.filter(b=>b.target===enemies[0]).length,boss={alive:true,x:900,y:600,isBoss:true};assignRevelationTargets(r,[...enemies.slice(1),boss]);return {initial,afterDeath,dead,boss:r.blades.filter(b=>b.target===boss).length};})())`));
assert.deepEqual(allocation.initial,[2,2,2]);assert.deepEqual(allocation.afterDeath,[2,2]);assert.equal(allocation.dead,0);assert.equal(allocation.boss,12);
run('beginRevelation()');assert.equal(c.action.kind,'holyRevelation');
for(let i=0;i<35;i++)step();assert.equal(holyState.revelation.blades.length,12);assert.equal(holyState.revelation.phase,'hunt');
for(let i=0;i<80;i++)step();
assert(hits.some(h=>h.m===mobs[0]&&h.v===45));assert(hits.some(h=>h.m===mobs[1]&&h.v===45));assert.equal(run('revelationRecall()'),true);
for(let i=0;i<110;i++)step();
assert(hits.some(h=>h.v===1500));assert.equal(hits.filter(h=>h.v===1500&&h.m===mobs[1]).length,1);
assert(sounds.includes('revelationImpact'));assert(sounds.includes('revelationGather'));assert(sounds.includes('revelationCut'));
for(let i=0;i<100;i++)step();assert.equal(holyState.revelation,null);
for(const [rank,cut,slam] of [[1,25,1000],[8,35,1250]]){
 hits.length=0;sounds.length=0;p.jobSkills.holyRevelation=rank;
 run('beginRevelation()');
 // A running cast retains the rank at the moment it started.
 p.jobSkills.holyRevelation=15;
 for(let i=0;i<565;i++)step();
 assert.equal(holyState.revelation,null);assert(sounds.includes('revelationImpact'));
 assert(hits.some(h=>h.v===cut));assert(hits.some(h=>h.v===slam));
 assert(hits.every(h=>h.v===cut||h.v===slam));
 const desc=run(`JOB_SKILLS.holyRevelation.desc(${rank})`);
 assert(desc.includes(cut+'%')&&desc.includes(slam+'%'));
}
const g=run('revelationWeaponGeometry(500,600,.85,1,8)');const l=run('revelationWeaponGeometry(500,600,.85,-1,8)');
assert(Math.abs(g.tipY-600)<.0001);assert(Math.abs(l.tipY-600)<.0001);assert(Math.abs(g.tipX+l.tipX-1000)<.001);assert(g.len>500);
for(const sex of ['male','female'])for(const mode of ['summon','slam'])assert(fs.statSync(path.join(root,'assets/paladin',sex+'-revelation-'+mode+'.webp')).size>1000);
for(const mode of ['summon','fusion','impact','flight','great','blade','icon'])assert(fs.statSync(path.join(root,'assets/paladin','revelation-'+mode+'.webp')).size>1000);
console.log('PASS Paladin 91 SP / old-save refund / rank caps and growth / Revelation 1,8,15 damage / inertial contact / target limits / recast / timeout / assets');
