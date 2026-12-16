'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.argv[2]||path.join(__dirname,'../overlay/dist');
const mage=fs.readFileSync(path.join(root,'mage.js'),'utf8'),game=fs.readFileSync(path.join(root,'game.js'),'utf8');
const hits=[],sounds=[],art=[],fireballArt=[];
const context=vm.createContext({
 mobs:[],jobFX:[],p:{x:310,y:448,dir:1},cam:0,W:1300,H:800,time:0,
 hits,sounds,art,fireballArt,basicPower:()=>100,monsterHitHeight:()=>60,monsterHitHalfWidth:()=>20,
 damageMob(m,kind,dir,amount){assert(m.alive);hits.push({m,kind,dir,amount});m.hp-=amount;if(m.hp<=0)m.alive=false;},
 leafSound:{play(name){sounds.push(name)}},advanceSeasonCrownFx:()=>false,advanceLightningJudgmentFx:()=>false,advanceEarthBarrageFx:()=>false,
 ctx:{save(){},restore(){},drawImage(im,...args){art.push({name:im.name,args});}},
 portraitLayer(name,folder){return {name,folder,complete:true,naturalWidth:1600,naturalHeight:400}},
 drawMageSpellArt(...args){fireballArt.push(args)}
});
const run=s=>vm.runInContext(s,context);
const sub=(s,a,b)=>{const start=s.indexOf(a),end=s.indexOf(b,start+1);assert(start>=0&&end>start);return s.slice(start,end);};
run(fs.readFileSync(path.join(root,'jobs-data.js'),'utf8'));
run('basicPower=()=>100;');
run(sub(mage,"const burstElements=","let scholarFlight="));
run(fs.readFileSync(path.join(root,'elemental-status.js'),'utf8'));
run(sub(game,'function segmentCrossesMonster(','function advanceShadowVolley('));
run(`
function fixture(x,y=430,hp=1e6){return {x,y,hp,alive:true};}
function reset(list){mobs=list;jobFX=[];hits.length=sounds.length=art.length=fireballArt.length=0;}
function cast(rank=20){const a={kind:'emberBloom',dir:1,elapsed:0,hit:false};startElementSkill(a);releaseElementSkill(a,rank);return a;}
function seek(){return jobFX.filter(f=>f.phase==='emberSeeking');}
function advanceFor(seconds,move=()=>{}){for(let t=0;t<seconds-1e-9;t+=.01){move(t);for(const f of jobFX.slice()){advanceElementFx(f,.01);f.life-=.01;}jobFX=jobFX.filter(f=>f.life>0);}}
`);
run(`
const around=Array.from({length:12},(_,i)=>fixture(500+Math.cos(i*Math.PI/6)*190,430+Math.sin(i*Math.PI/6)*190));
const outside=fixture(880,430);
reset([...around,outside]);cast(20);
if(hits.length!==12)throw Error('all targets in blast must be hit');
`);
assert.equal(hits.length,12);assert(hits.every(h=>h.amount===350&&h.kind==='emberBloom'&&h.m.burn?.time===3));
assert(run('seek().every(f=>f.amount===300)'));assert.equal(run('outside.burn'),undefined);assert.equal(run('seek().length'),8);assert.equal(run('new Set(seek().map(f=>f.target)).size'),8);
assert.equal(run('jobFX.filter(f=>f.phase==="emberExplosion").length'),1);
console.log('PASS blast radius / all 12 targets / 3 second fire / exactly 8 seekers / distinct targets');
run('const lone=fixture(650,430);reset([lone]);cast(1);');
assert.equal(hits.length,1);assert.equal(hits[0].amount,200);
run('advanceFor(2.4,t=>{lone.x=650+60*Math.sin(t*3);lone.y=430+75*Math.sin(t*4);});');
assert.equal(hits.length,9,'one blast plus exactly eight seeking hits on a moving enemy');assert.equal(run('seek().length'),0);
assert(hits.every(h=>h.m===hits[0].m&&h.amount===200));assert.equal(run('lone.burn.time'),3);
console.log('PASS eight fireballs track moving enemy and hit just once each at rank one');
run('const doomed=fixture(640,430),other=fixture(940,420);reset([doomed,other]);cast(20);doomed.alive=false;advanceFor(2.4);');
assert.equal(hits.filter(h=>h.m===run('other')).length,8,'all remaining seekers reacquire surviving nearby target');assert.equal(hits.filter(h=>h.m===run('doomed')).length,1);
console.log('PASS target death retargeting and out-of-blast homing');
run('reset([]);cast();');assert.equal(run('seek().length'),8);run('advanceFor(1.2);');assert.equal(hits.length,0);assert.equal(run('seek().length'),0);
console.log('PASS eight visible shots even without targets; no phantom damage');
run(`reset([]);const a={kind:'emberBloom',dir:1,hit:false};startElementSkill(a);for(let i=0;i<6;i++){a.elapsed=a.impactAt*(i+.5)/6;drawElementCast(a);}for(let i=0;i<6;i++)drawEmberExplosion({x:a.x,y:a.y},(i+.5)/6);`);
assert.equal(art.length,12);
for(let i=0;i<12;i++){
 assert.equal(art[i].name,'fx-ember-bloom-'+Math.floor(i/4));assert.deepEqual(art[i].args.slice(0,4),[i%4*400,0,400,400]);
}
for(let i=0;i<3;i++){
 const asset=path.join(root,'assets','elemental-master','fx-ember-bloom-'+i+'.webp');
 const bytes=fs.readFileSync(asset);assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert(game.includes("'fx-ember-bloom-"+i+"'"));
}
console.log('PASS all 12 ordered 400px sprite cells rendered, all atlases preloaded');
