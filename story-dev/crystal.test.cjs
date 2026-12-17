'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function fight(){
 const m={storyBoss:true,alive:true,x:720,hp:330,maxHP:330,stun:0},sounds=[];
 const c={mobs:[m],p:{x:450,y:574},GROUND:574,WORLD:1650,W:1280,cam:0,immune:0,Story:{god:false},
  bindings:{jump:'Up'},keyName:x=>x,text(){},ctx:new Proxy({},{get:()=>()=>{}}),leafSound:{play:k=>sounds.push(k)}};
 const boss=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/events/crystal.js','utf8')+';StoryCrystal',c);
 function step(){const hit=boss.tick(m,1/60);boss.draw();return hit}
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
