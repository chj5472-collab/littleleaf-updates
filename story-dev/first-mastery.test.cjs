'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const test=require('node:test'),assert=require('node:assert/strict');
const src=name=>fs.readFileSync(path.join(__dirname,'dist',name),'utf8');
function create(job){
 const c=vm.createContext({p:{job,level:29,jobSkills:{},story:{journal:{}}},FIGHTER_TIMINGS:{},Image:class{},isQiMaster:()=>false,isBreaker:()=>false,isWildcard:()=>false,fx(){},leafSound:{play(){}},monsterHitHeight:()=>52,mobs:[],hits:[]});
 c.window=c;
 const run=s=>vm.runInContext(s,c);
 for(const name of ['jobs-data','gear/rush-slash','gear/golden-cross','gear/crescent','gear/volley','gear/stomp'])run(src(name+'.js'));
 return {c,run,ids:Array.from(run('JOBS[p.job].skills'))};
}
for(const job of ['warrior','archer','mage','fighter']){
 test(job+' · all six first-job skills reach full rank by level 29 and the first pool stops',()=>{
  const {c,run,ids}=create(job);
  assert.equal(new Set(ids).size,6);
  const rows=ids.map(id=>run('JOB_SKILLS.'+id));
  assert.deepEqual(rows.map(d=>d.min).sort((a,b)=>a-b),[10,12,16,20,22,25]);
  for(const skill of rows){
   assert.equal(skill.max,10);
   for(let n=1;n<=10;n++)assert.doesNotMatch(skill.desc(n),/NaN|undefined|\.\d{4}/);
  }
  for(let lv=10;lv<=60;lv++){
   c.p.level=lv;
   assert.equal(run('jobBudget()'),Math.min(60,(lv-9)*3));
  }
  c.p.level=29;
  for(const id of ids)c.p.jobSkills[id]=10;
  assert.equal(run('jobPoints()'),0);
 });
 test(job+' · a legacy paid rank keeps its old effect exactly and migrates only once',()=>{
  const {c,run,ids}=create(job);
  for(let i=0;i<ids.length;i++){
   const id=ids[i],oldMax=i===0||i===5?5:4;
   if(id==='thunderStomp')continue;
   for(let n=0;n<=oldMax;n++){
    c.p.story.journal={untouched:{id:7}};
    c.p.jobSkills={[id]:n,independent:4};
    run('migrateFirstSkills()');
    const mapped=c.p.jobSkills[id];
    assert.equal(run("firstPower('"+id+"')"),n);
    assert(mapped<=n*3);
    assert.equal(c.p.jobSkills.independent,4);
    assert.equal(c.p.story.journal.untouched.id,7);
    run('migrateFirstSkills()');
    assert.equal(c.p.jobSkills[id],mapped);
   }
  }
 });
}
function field(){
 const {c,run}=create('fighter');
 Object.assign(c.p,{hp:200,map:3,x:0,y:400,jobSkills:{thunderStomp:10}});
 c.damageMob=(m,kind,dir,amount)=>c.hits.push({x:m.x,kind,dir,amount});
 const add=(x,y=400)=>c.mobs.push({alive:true,x,y});
 const release=()=>{c.LeafStomp.release({dir:1,elapsed:.26,impactAt:.26},100);return run("jobFX.at(-1)")};
 return {c,add,release};
}
for(const hz of [1,30,60,120])test('진각파 · '+hz+' Hz · sweeps both edges once and excludes other platforms',()=>{
 const {c,add,release}=field();
 for(const x of [0,-320,320,-321,321,-130,130])add(x);
 add(-8,300);add(20,485);add(11);c.mobs.at(-1).dust=true;
 const wave=release();
 for(let i=0;i<hz;i++)c.LeafStomp.advance(wave,1/hz);
 assert.deepEqual(Array.from(c.hits,h=>h.x).sort((a,b)=>a-b),[-320,-130,0,130,320]);
 for(const hit of c.hits){
  assert.equal(hit.amount,350);assert.equal(hit.kind,'thunderStomp');
  assert.equal(hit.dir,Math.sign(hit.x)||1);
 }
});
test('진각파 · nearest six at most, cancels on transfer, no impact below Lv22',()=>{
 const {c,add,release}=field();
 for(let x=8;x>=1;x--)add(30*x);
 c.p.level=21;assert.equal(release(),undefined);
 c.p.level=22;
 const gone=release();c.p.map=4;c.LeafStomp.advance(gone,.29);
 assert.equal(c.hits.length,0);
 c.LeafStomp.advance(release(),.26);
 assert.deepEqual(Array.from(c.hits,h=>h.x),[30,60,90,120,150,180]);
});
