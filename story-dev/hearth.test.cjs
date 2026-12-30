'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {world,flush}=require('./second-sim.cjs');
const read=id=>fs.readFileSync(__dirname+'/dist/events/'+id+'.js','utf8');
const cases=require('./hearth-routes.json');
const jobs=['mage','archer','fighter'];
const packs=[...jobs,'vowelspring','nightpine','openhand'];
function setup(job,part,old=false){
 const c=world(job),j=c.p.story.journal,route=c.LeafJobChapters.paths[job],key=route[part];
 Object.assign(c.p,{job,x:1350,y:574,level:14+5*part,hp:150});
 j.pilgrimage=Object.fromEntries(route.slice(0,part).map(k=>[k,{step:13,count:0,seen:[]}]));
 j.pilgrimage[key]={step:old?13:12,count:0,seen:[]};
 for(const id of ['road-voices','hearth',...packs.map(r=>'hearth-'+r)])vm.runInContext(read(id),c,{filename:id});
 c.save=()=>!c.writeFailed;c.immune=0;c.actions=[];c.opens=0;
 c.StoryEvents.play=async steps=>{
  c.actions.push(steps);
  steps.find(s=>s.type==='choice')?.select(c.choice??0);
  if(c.interrupt)c.interrupt();
  return c.result||'complete';
 };
 c.LeafRoads={...c.LeafRoads,caseArt:()=>({})};
 c.LeafEpisodes={open:async(id,a,valid,_,field)=>{
  assert(valid());assert.equal(id,key);assert.equal(a.episode,j.hearth[key]);
  assert(field.scene.goals.length>=3);c.opens++;
  if(c.openGate)return c.openGate(valid);
  if(c.partial){a.episode.state={step:1};return false}
  a.episode.won=true;return !c.left;
 }};
 c.loadMap(c.Story.ids[key]);c.p.x=old?(part===3?856:1784):1350;c.p.y=574;
 c.speak=async()=>{c.LeafRoads.talk();await flush()};
 c.id='vow:'+key+':12';c.key=key;c.j=j;
 c.q=()=>c.LeafJobChapters.log().find(r=>r.id===c.id);
 c.h=c.LeafHearth;
 c.talks=()=>c.actions.flat().flatMap(s=>s.lines?s.lines.map(l=>l.line):[]);
 return c;
}
for(const job of jobs){
 for(let part=0;part<4;part++){
  test(job+' '+(part+1)+' town work is resumable before a single 20% report',async()=>{
   const c=setup(job,part),{key,h}=c;
   c.partial=true;await c.speak();
   assert.equal(c.q().status,'active');assert.match(c.q().objectives[0].label,/이어/);
   assert.equal(c.xp,0);assert.equal(h.spot(),undefined);
   assert.equal(c.j.hearth[key].state.step,1);
   c.j.hearth=JSON.parse(JSON.stringify(c.j.hearth));c.partial=false;
   await c.speak();
   assert.equal(c.opens,2);assert.equal(c.j.pilgrimage[key].step,13);
   assert.equal(c.xp,c.p.level*20);assert.equal(c.q().status,'completed');
   assert(c.j.hearth[key].read&&h.spot().ready);
   const voice=c.LeafRoadVoices[key],prior=c.talks();
   assert.equal(prior.filter(s=>s===voice.close[0]).length,1);
   assert.deepEqual(prior.slice(-voice.bridge.length),Array.from(voice.bridge));
   const site=h.spot();
   assert(c.LeafRoads.miniMarkers().some(m=>m.x===site.x&&m.name===site.name));
   assert(c.LeafRoads.gates().every(g=>Math.abs(g.x-site.x)>150));
   c.p.x=site.x;await c.speak();assert.equal(c.xp,c.p.level*20);
   assert.equal(c.opens,2);assert(c.talks().length>prior.length);
   const other=c.LeafJobChapters.paths[job][part===3?2:3];
   c.loadMap(c.Story.ids[other]);c.p.x=site.x;
   // Earlier, already reported villages retain their own keepsakes.
   if(part===3){
    assert.equal(h.spot().key,other);assert.equal(h.spot().ready,false);
    assert.notEqual(h.spot().name,site.name);assert.equal(h.spot().x,1784);
   }else assert.equal(h.spot(),undefined);
   assert.equal(h.talk(),false);
  });
  test(job+' '+(part+1)+' the old town, quick exit and help all permit a later visit',async()=>{
   for(const mode of ['old','help','skip']){
    const c=setup(job,part,mode==='old');
    if(mode!=='old'){
     if(mode==='help')c.choice=1;
     if(mode==='skip')c.result='skip';
     await c.speak();
     assert.equal(c.xp,c.p.level*20);assert.equal(c.opens,0);
     delete c.result;delete c.choice;
    }
    const before=c.xp,site=c.h.spot();
    assert(site?.done&&!site.ready);
    c.p.x=site.x;await c.speak();
    assert(c.h.spot().ready);assert.equal(c.xp,before);
    assert.equal(c.j.pilgrimage[c.key].step,13);
   }
  });
 }
}
test('slot, story, location, HP and report identity guard the checkpoint before and after opening',async()=>{
 for(const change of [c=>c.activeCharacterSlot++,c=>c.p.map++,c=>c.p.hp=0,c=>c.p.story={...c.p.story},
  c=>c.j.pilgrimage[c.key]={...c.j.pilgrimage[c.key]},c=>c.p={...c.p}]){
  for(const late of [false,true]){
   const c=setup('mage',0);
   if(late)c.openGate=valid=>{change(c);assert(!valid());return true};
   else c.interrupt=()=>change(c);
   await c.speak();
   assert.equal(c.xp,0);assert.equal(c.opens,+late);
   if(!late)assert(!c.j.hearth);
  }
 }
});
test('a failed save, simultaneous requests and closing the solved board cannot duplicate credit',async()=>{
 const c=setup('archer',2);
 c.writeFailed=true;await c.speak();
 assert(!c.j.hearth[c.key]);assert.equal(c.opens,0);assert.equal(c.xp,0);
 c.writeFailed=false;c.left=true;
 await Promise.all([c.speak(),c.speak()]);
 assert.equal(c.opens,1);assert.equal(c.xp,0);assert(c.j.hearth[c.key].won);
 assert.equal(c.q().status,'ready');
 await c.speak();
 assert.equal(c.opens,1);assert.equal(c.xp,480);
});
test('misplaced progress does not change the story, and the 25-30 segment keeps its old bridge',async()=>{
 for(const job of jobs){
  const c=setup(job,3);
  c.choice=1;await c.speak();assert.equal(c.opens,0);assert.equal(c.xp,580);
  assert.deepEqual(c.talks().slice(-c.LeafRoadVoices[c.key].bridge.length),Array.from(c.LeafRoadVoices[c.key].bridge));
  const site=c.h.spot();assert.equal(site.ready,false);
  assert.equal(c.LeafJobChapters.active().current().promotion,true);
  assert.equal(site.x,856);
  assert.match(c.q().description,/생명의 샘 오른쪽/);
  for(const x of [690,790,920,1070,1255,1440,1784,1830,2060,2225,2480]){
   c.p.x=x;assert(!c.h.talk(),'Captured another interaction at '+x);
  }
  const d=setup(job,0);d.j.hearth={[d.key]:{version:1,state:{step:999},won:true}};
  await d.speak();assert.equal(d.xp,280);assert.equal(d.opens,1);
 }
});
const stories={};
for(const job of packs)vm.runInNewContext(read('hearth-'+job),{window:{LeafHearth:{register(k,s){assert(!stories[k]);stories[k]=s}}}});
test('the twelve playable scenes have independent titles and keepsakes',()=>{
 assert.equal(Object.keys(stories).length,12);
 assert.equal(new Set(Object.values(stories).map(p=>p.scene.title)).size,12);
 assert.equal(new Set(Object.values(stories).map(p=>p.token)).size,12);
});
for(const [key,pack] of Object.entries(stories)){
 test(key+' can be solved with just the keyboard and a fresh JSON save for every input',()=>{
  let poses=0;
  const scene=pack.scene,env={key:'Space',advised:false,time:1,elapsed:.22,prev:null,action:'',errors:0,
   label(value,x,y){assert(Number.isFinite(x)&&Number.isFinite(y),'Invalid text position in '+key)},
   actor(x,y,dir,distance,scale){
    assert([x,y,dir,distance,scale].every(Number.isFinite),'The scene already owns its context');
    assert(x>0&&x<960&&y>0&&y<=376&&Math.abs(dir)===1&&scale>0);
    poses++;
   }};
  let s=scene.initial(env),won=false;
  const visited=new Set();
  const g=new Proxy({},{get:(o,k)=>o[k]??(k==='measureText'?t=>({width:String(t).length*18}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{})});
  const path=cases[key];assert(path.length>2);
  pack.icon(g,0);
  for(const action of path){
   assert(['left','right','up','down','use'].includes(action));
   assert(!won);assert(scene.help(s,env));assert(scene.hint(s,env));
   const unchanged=JSON.stringify(s);
   scene.draw(g,s,env);assert.equal(JSON.stringify(s),unchanged);
   visited.add(s.step);env.prev=s;s=JSON.parse(unchanged);
   const r=scene.act(s,action,env)||{};
   assert(Number.isInteger(s.step)&&s.step>=0&&s.step<scene.goals.length);
   assert(JSON.stringify(s).length<8000);won=!!r.won;env.action=action;
  }
  assert(won);assert.equal(visited.size,scene.goals.length);
  scene.draw(g,s,env);
  if(['stillwater','nightpine','vowelspring','openhand'].includes(key))assert(poses>=path.length);
 });
}

test('a named seat is consumed once, only in its own town and report phase',()=>{
 for(const job of jobs)for(let i=0;i<4;i++)for(const done of [false,true]){
  const c=setup(job,i,done),{p,h,key}=c;
  assert.equal(h.seat(),undefined);
  c.j.hearth={[key]:{version:1,state:{step:0}}};
  const token=key+(done?'/table':'/host');
  assert.equal(h.seat(),token);
  p.x=288;
  assert.equal(h.seat(),undefined);
  for(const s of [token+'bad',key+(done?'/host':'/table'),'elsewhere/table']){
   p.hearthSeat=s;h.rejoin();assert.equal(p.x,288);assert(!p.hearthSeat);
  }
  p.hp=0;p.hearthSeat=token;h.rejoin();assert.equal(p.x,288);
  p.hp=100;p.hearthSeat=token;h.rejoin();assert.equal(p.x,done?(i===3?800:1682):1335);
  assert.equal(h.seat(),token);assert(!p.hearthSeat);
  p.y-=85;assert.equal(h.seat(),undefined);p.y+=85;
  p.hp=0;assert.equal(h.seat(),undefined);p.hp=100;
  p.x=401;h.rejoin();assert.equal(p.x,401);
  p.hearthSeat=token;c.j.hearth[key].version=91;h.rejoin();assert.equal(p.x,401);
 }
});

test('the saved level check respects a hero who earned the next region early',()=>{
 const rules=JSON.parse(fs.readFileSync(__dirname+'/rules.json','utf8'));
 const raw=rules.find(r=>r[2].includes('if(p.level<MAPS[p.map].min&&!MAPS[p.map].finale'))[2]+'&&!MAPS[p.map].rabbit&&!MAPS[p.map].prairie)p.map=0;';
 for(const job of jobs)for(let part=1;part<4;part++){
  const c=setup(job,part),here=c.p.map,area=c.MAPS[here];c.p.level=area.min-1;
  assert.equal(area.journey.job,job);assert(c.LeafJobChapters.eligible(area.journey.key));
  vm.runInContext(raw,c);assert.equal(c.p.map,here);
  const previous=c.LeafJobChapters.paths[job][part-1];
  c.j.pilgrimage[previous].step=12;
  vm.runInContext(raw,c);assert.equal(c.p.map,0);
 }
});
test('the village can return to an unfinished farewell without respawning the defeated boss',()=>{
 for(const job of jobs)for(let part=0;part<4;part++){
  const c=setup(job,part),page=c.j.pilgrimage[c.key];page.step=11;
  const back=()=>c.LeafRoads.gates().find(g=>c.MAPS[g.to]?.journey?.i===6);
  assert(!back());page.count=1;const gate=back();assert(gate);
  c.loadMap(gate.to);assert(!c.mobs.some(m=>m.roadBoss&&m.alive));
  page.step=12;c.loadMap(c.Story.ids[c.key]);assert(!back());
 }
});
