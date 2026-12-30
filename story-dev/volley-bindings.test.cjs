'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const test=require('node:test'),assert=require('node:assert/strict');
function read(...names){
 const name=names.map(n=>path.resolve(__dirname,n)).find(f=>fs.existsSync(f));
 assert.ok(name,'Missing '+names[0]);
 return fs.readFileSync(name,'utf8');
}
const source=read('bindings.js','dist/gear/volley-bindings.js','dist/gear/bindings.js');
const base=name=>read('../overlay/dist/'+name,'../../review-current/overlay/dist/'+name,'../game/'+name);
const data=base('jobs-data.js'),game=base('game.js');
function boot(job,secondJob){
 const p={job,secondJob,level:60,quickbarVersion:1,directKeys:true,bindingVersion:4};
 const c=vm.createContext({p});c.window=c;
 const run=s=>vm.runInContext(s,c);
 run(data);
 if(job==='fighter')run(base('fighter.js').split('\n').filter(line=>/^function is(QiMaster|Breaker|Wildcard)\(/.test(line)).join('\n'));
 const old=Array.from(run('activeJobSkills()'));
 p.jobSkills=Object.fromEntries(old.map(k=>[k,1]));
 // Use the real old class tables, including the archer's active Keen Eye.
 run("for(const [j,k] of [['mage','lightningChain'],['archer','fanShot'],['fighter','thunderStomp']]){"+
     "if(!JOBS[j].skills.includes(k))JOBS[j].skills.push(k);JOB_SKILLS[k]={min:22,max:5,type:'active'};}");
 run(game.slice(game.indexOf('const jobSkillSets='),game.indexOf('const DEFAULT_BINDINGS=')));
 const now=Array.from(run('activeJobSkills()')),defaults=Object.fromEntries(Array.from(run('jobControls'),k=>[k,null]));
 Object.assign(defaults,{job1:'KeyA',job2:'KeyS',job3:'KeyD',job4:'KeyF',job5:'KeyG',job6:'KeyR',job8:'KeyT'});
 Object.defineProperty(defaults,'potion',{enumerable:true,get(){assert.fail('unrelated default getter')}});
 run(source);
 return {c,p,old,now,defaults,restore:(hero=p)=>c.LeafVolleyBindings.restore(hero,defaults)};
}
for(const [job,advanced] of [['mage',['scholar','elementalMaster','druid','yokai']],['archer',['mechanic','heavyArcher','shadowArcher']],['fighter',['breaker','qigong','wildcard']]]){
 for(const sub of advanced)test('Lv22 '+sub+' · keep old keys, ranks and both layouts after reload',()=>{
  const {p,old,now,defaults,restore}=boot(job,sub);
  const first=job==='archer'?6:5,id=job==='archer'?'fanShot':job==='fighter'?'thunderStomp':'lightningChain';
  assert.equal(now[first-1],id);assert.ok(Object.hasOwn(defaults,'job'+now.length));
  const oldKeys=Object.fromEntries(old.map((k,i)=>['job'+(i+1),i===6?null:'Key'+'ABCDEFGHIJKLM'[i]]));
  p.bindings=Object.freeze({...oldKeys,talk:'Space',quick7:'Digit1'});
  const slots=Object.freeze(['basic','job1','job5','job6','job'+old.length,old.at(-1),null,'quick7']);
  p.desktopQuickbar=Object.freeze({slots,rows:2,learned:[old.at(-1)]});
  p.mobileQuickbar={slots:[...slots].reverse(),rows:3};
  const resolved=(bar,ids)=>Array.from(bar.slots,k=>/^job\d+$/.test(k)?ids[+k.slice(3)-1]:k);
  const prev=[p.desktopQuickbar,p.mobileQuickbar].map(b=>resolved(b,old));
  assert.equal(restore(),true);
  for(const [i,key] of old.entries()){
   assert.equal(p.bindings['job'+(now.indexOf(key)+1)],oldKeys['job'+(i+1)],key);
   assert.equal(p.jobSkills[key],1);
  }
  assert.equal(p.jobSkills[id],0);
  assert.equal(p.bindings['job'+first],null);assert.equal(p.bindings.talk,'Space');
  assert.equal(p.bindings.quick7,'Digit1');
  assert.deepEqual([p.desktopQuickbar,p.mobileQuickbar].map(b=>resolved(b,now)),prev);
  assert.equal(p.desktopQuickbar.rows,2);assert.equal(p.mobileQuickbar.rows,3);
  const save=JSON.stringify(p),copy=JSON.parse(save);
  assert.equal(restore(copy),false);assert.equal(JSON.stringify(copy),save);
 });
}
test('partial key map · retain explicit nulls and use the old default for missing entries',()=>{
 const {p,restore}=boot('mage','yokai');
 p.bindings={job6:null,job12:'KeyQ'};
 assert.equal(restore(),true);
 assert.equal(p.bindings.job6,'KeyG');assert.equal(p.bindings.job7,null);
 assert.equal(p.bindings.job9,'KeyT');assert.equal(p.bindings.job13,'KeyQ');
});
test('shared legacy bar · copy once for this character only',()=>{
 const {p,c,restore}=boot('archer','heavyArcher');
 delete p.quickbarVersion;p.directKeys=false;
 const bar={rows:2,slots:['job5','job6','job12','twinShot']};
 c.legacyQuickbar=()=>bar;
 assert.equal(restore(),true);
 assert.deepEqual(bar.slots,['job5','job6','job12','twinShot']);
 assert.deepEqual(Array.from(p.desktopQuickbar.slots),['job5','job7','job13','twinShot']);
 assert.notEqual(p.desktopQuickbar.slots,p.mobileQuickbar.slots);
 assert.equal(p.bindings.job7,'KeyR');
});
test('no change to first jobs, unrelated classes or existing Lv22 rank maps',()=>{
 const {p,restore}=boot('mage','scholar');
 for(const hero of [{...p,secondJob:null},{...p,job:'warrior'},{...p,job:'fighter',jobSkills:{thunderStomp:0}},
  {...p,level:24},{...p,jobSkills:{lightningChain:0}},{...p,job:'archer',jobSkills:{fanShot:5}}]){
  const before=JSON.stringify(hero);
  assert.equal(restore(hero),false);assert.equal(JSON.stringify(hero),before);
 }
});

for(const [job,sub,n,skill] of [['mage','scholar',5,'magicBolt'],['archer','heavyArcher',6,'twinShot']]){
 test(job+' · normalize legacy DigitN defaults before moving a second-job key',()=>{
  for(const version of [undefined,1,2,3,4]){
   const {p,restore,defaults}=boot(job,sub),src='job'+n;
   p.directKeys=false;p.bindingVersion=version;
   p.bindings={[src]:'Digit'+n,job8:'Digit8',job9:'Digit9',job10:'Digit2'};
   const slots=Array(16).fill(null);slots[n+5]=skill;
   p.desktopQuickbar={slots};
   assert(restore());
   assert.equal(p.bindings['job'+(n+1)],version>=3?'Digit'+n:defaults[src]);
   assert.equal(p.bindings.job9,version>=3?'Digit8':defaults.job8);
   assert.equal(p.bindings.job10,'Digit9');assert.equal(p.bindings.job11,'Digit2');
   assert.equal(p.desktopQuickbar.slots[n+5],skill);
   assert.equal(restore(),false);
  }
 });
}
