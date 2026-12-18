'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function fight(dt=1/60,width=1650){
 const m={storyBoss:true,alive:true,x:720,hp:396,maxHP:396,stun:0},sounds=[];
 const c={mobs:[m],p:{x:450,y:574},GROUND:574,WORLD:width,W:1280,cam:0,immune:0,Story:{god:false},
  bindings:{jump:'Up'},keyName:x=>x,text(){},ctx:new Proxy({},{get:()=>()=>{}}),leafSound:{play:k=>sounds.push(k)}};
 const boss=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/crystal.js','utf8')+';StoryCrystal',c);
 function step(){const hit=boss.tick(m,dt);boss.draw();return hit}
 function until(phase){
  for(let i=0;i<400;i++){assert(!step());if(m.crystal.phase===phase)return}
  assert.fail('missing phase '+phase);
 }
 return {m,c,step,until,sounds};
}
test('spikes lock the warning location and strike at most once',()=>{
 for(const dx of [0,84,85,-85]){
  const {m,c,step,until,sounds}=fight();until('warn');c.p.x+=dx;
  for(let i=0;i<66;i++)assert(!step());
  let hits=0;for(let i=0;i<28;i++)hits+=Number(step());
  assert.equal(hits,Math.abs(dx)<=84?1:0);assert.equal(m.crystal.phase,'rest');assert.equal(sounds.length,1);
 }
});
test('wave moves both ways and a normal jump clears it',()=>{
 for(const dir of [-1,1])for(const jump of [true,false]){
  const {m,c,step,until,sounds}=fight();until('warn');c.p.x=950;
  until('rest');until('warn');assert(m.crystal.wave);c.p.x=m.x+dir*300;until('strike');
  let hits=0,vy=0;
  for(let i=0;i<110;i++){
   if(jump&&i===12)vy=-650;
   vy+=1550/60;c.p.y=Math.min(c.GROUND,c.p.y+vy/60);
   hits+=Number(step());
  }
  assert.equal(hits,jump?0:1);assert.equal(sounds.length,2);
 }
});
test('invulnerability, debug protection, death and resets',()=>{
 for(const mode of ['immune','god','dead','jump']){
  const {m,c,step,until,sounds}=fight();until('warn');
  if(mode==='immune')c.immune=2;
  if(mode==='god')c.Story.god=true;
  if(mode==='dead')m.alive=false;
  if(mode==='jump')c.p.y-=113;
  for(let i=0;i<100;i++)assert(!step());
  assert.equal(sounds.length,mode==='dead'?0:1);
  assert(!fight().m.crystal);
 }
});
test('expanded cave keeps the same warning times, half-health break and far-edge wave',()=>{
 for(const hz of [30,40,60,120])for(const hp of [199,198])for(const side of [-1,1]){
  const dt=Math.min(.033,1/hz),{m,c,step}=fight(dt,2000);
  m.hp=hp;
  const advance=(phase,seconds)=>{
   let elapsed=0,hits=0;
   do{hits+=Number(step());elapsed+=dt;assert.ok(elapsed<5)}while(m.crystal.phase!==phase);
   assert.ok(Math.abs(elapsed-seconds)<=dt+.00001,phase+' at '+hz);
   return hits;
  };
  assert.equal(advance('warn',1.4),0);
  c.p.x=side<0?35:c.WORLD-35;
  assert.equal(advance('strike',1.15),0);
  assert.equal(advance('rest',.32),0);
  assert.equal(advance('warn',hp<=198?1.1:1.7),0);
  assert.equal(m.crystal.wave,true);
  assert.equal(advance('strike',.95),0);
  assert.equal(advance('rest',Math.max(m.x,c.WORLD-m.x)/580+.1),1);
 }
});
