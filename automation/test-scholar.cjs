'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(process.argv[2]+'/'+name+'.js','utf8');
const game=read('game'),mage=read('mage');
const context=vm.createContext({assert,console,leafSound:{play(){}},isQiMaster:()=>false,isWildcard:()=>false,isBreaker:()=>false,statValue:()=>0,mainStat:()=>'',pistonRank:()=>0,cardTempoRank:()=>0,
 monsterHitHeight:()=>60,segmentCrossesMonster:()=>true,meteorLandingY:()=>574,playUltimateCutin(){},fieldArtScale:{player:.85},WORLD:3500,
 custom:{gender:'male'},started:true,menuOpen:null,save(){},hud(){},refreshMenus(){},learnedQuickSkill(){}});
for(const src of [read('jobs-data'),mage.slice(mage.indexOf('let scholarFlight=')),game.match(/^const maxMP=.*$/m)[0],read('jobs').match(/^function learnJobSkill.*$/m)[0]])vm.runInContext(src,context);
vm.runInContext(`
let p={job:'mage',secondJob:'scholar',level:30,equipment:{weapon:'broom'},jobSkills:{},x:800,y:574,dir:1,mp:2000,hp:100};
let action=null,mobs=[],hits=[];
function damageMob(m,id,dir,amount){hits.push([id,amount]);}
initJobState();
assert.deepEqual(scholarSkills.map(id=>p.jobSkills[id]),[1,1,0,0,0,0,0,0]);
assert.equal(advancementPoints(),1);
for(const [i,id] of scholarSkills.entries()){
 assert.equal(JOB_SKILLS[id].min,[30,30,33,35,40,45,48,50][i]);
 if(i>1){p.level=JOB_SKILLS[id].min-1;assert.equal(learnJobSkill(id),false);}
}
p.level=60;
const before=maxMP(),atk=basicPower();
for(const id of scholarSkills)while(p.jobSkills[id]<JOB_SKILLS[id].max)assert.ok(learnJobSkill(id));
assert.equal(advancementPoints(),0);initJobState();
assert.equal(maxMP(),before+500);assert.ok(Math.abs(basicPower()-atk*1.1)<1e-6);
for(const id of scholarSkills)assert.equal(p.jobSkills[id],JOB_SKILLS[id].max);
basicPower=()=>100;
for(const max of [false,true]){
 for(const id of scholarSkills)p.jobSkills[id]=max?JOB_SKILLS[id].max:1;
 resetScholarFlight();p.mp=2000;hits=[];
 mobs=Array.from({length:10},(_,i)=>({x:810+i,y:574,alive:true,hp:1000}));
 scholarInput='A';startScholarSkill('constellation');action.elapsed=2;releaseScholarInput('A');
 assert.equal(action.targets.length,max?8:5);assert.equal(constellationTrails[0].amount,max?300:150);
 assert.equal(jobCooldowns.constellation,3);assert.equal(p.mp,1965);
 mobs.length=1;startScholarSkill('meteorChalk');assert.equal(action.duration,3);
 for(let i=0;i<1350;i++)tickScholarSpells(.01);
 assert.equal(hits.length,10);assert.ok(hits.every(h=>h[1]===(max?400:200)));
 hits=[];throwGiantStar(1);for(let i=0;i<50;i++)tickScholarSpells(.01);
 assert.equal(hits.filter(h=>h[0]==='giantStar'&&h[1]===(max?250:100)).length,3);
 assert.equal(giantShots[0].power,max?400:200);
 tailFollowers.push({});launchTailStars(100);assert.equal(tailShots[0].amount,max?150:50);
 const mp=p.mp;startScholarSkill('scholarFairy');assert.ok(fairy);assert.equal(p.mp,mp);
 spendFairyMana('meteorChalk');assert.equal(mp-p.mp,max?35:50);dismissScholarFairy();assert.equal(fairy,null);
 hits=[];startScholarSkill('starWhale');tickStarWhales(2.8);assert.equal(hits.length,1);tickStarWhales(.3);tickStarWhales(2);
 assert.equal(hits.length,3);assert.ok(hits.every(h=>h[1]===(max?500:300)));
 hits=[];startScholarSkill('lastWish');
 for(let i=0;i<6;i++){action.elapsed=2.3+i*.5;tickLastWish(action);assert.equal(hits.length,i+1);}
 action.elapsed=6;tickLastWish(action);tickLastWish(action);
 assert.deepEqual(hits.map(h=>h[1]),[300,300,300,300,300,300,1800]);
}
`,context);
console.log('PASS scholar progression, SP, reload, mana and combat at first and master ranks');
