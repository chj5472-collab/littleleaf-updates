const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function game(){
 const c={keyName:x=>x,bindings:{},p:{skills:{rock:1},coins:0,level:1,x:400,y:574,potions:0},MAPS:[],GROUND:574,WORLD:2000,H:720,JOB_GATE:100,ElinaHome:{},ElinaYard:{scene:['homeYard','yard',0,2000],id:'homeYard'},
 StoryField:{shopFor(){},monsterId(){}},mobs:[],spawn:x=>({x,alive:true}),msg(){},hud(){},save(){},maxMP:()=>100,maxHP:()=>100,xpToNextLevel:()=>101,gainXP(n){c.xp+=n},xp:0,StoryRewards:{show(){}},initializeStats(){},restoreCharacterQuickbar(){},cameraForPlayer:()=>0,cam:0,started:true,menuOpen:false};
 const [s,pro]=vm.runInNewContext(fs.readFileSync(__dirname+'/'+'story.js','utf8')+';[Story,StoryPrologue]',c);
 s.register(c.MAPS);pro.connect({mapId:'homeYard',spawn:{x:456,y:574},door:{x:1756,y:574},tree:{x:470,y:430}});
 c.loadMap=i=>{c.p.map=i;c.WORLD=c.MAPS[i].width;s.arrive()};
 c.reload=()=>{c.p=JSON.parse(JSON.stringify(c.p));s.restore();s.arrive()};
 return Object.assign(c,{s,pro});
}
test('reset and return respect the yard until entry',()=>{
 const c=game(),s=c.s;s.jump('dream',true);c.reload();assert(c.pro.outside());assert.equal(c.p.story.prologue,'wake');
 c.p.story.prologue='walk';c.loadMap(s.ids.village);assert.equal(s.destination(),s.ids.homeYard);
 c.loadMap(s.destination());assert(c.pro.outside());c.p.story.prologue='inside';assert.equal(s.destination(),s.ids.home);
 s.jump('dream');assert.equal(c.p.map,s.ids.home);
});
test('debug mobs cannot consume the final story spawn',()=>{
 const c=game(),s=c.s;s.jump('grass');s.accept();s.summon(1100);
 const mob=c.mobs[0];mob.alive=false;s.killed(mob,'rock');
 assert.equal(c.mobs.filter(m=>m.source==='story'&&m.alive).length,5);
 assert.equal(c.p.story.count,0);
});
test('24 quests with reloads, one reward per quest, no replay or forced grants',()=>{
 const c=game(),s=c.s;s.jump('dream');let coins=0;
 for(const q of s.stages){
  assert.equal(s.current().id,q.id);c.loadMap(s.ids[q.place]);s.accept();c.reload();
  if(q.id==='farm')s.practice('farm');
  if(q.id==='stone'){assert.equal(s.lesson()[0],'skills');c.p.skills.rock=1}
  for(let i=0;i<q.total;i++){
   if(['처치','돌'].includes(q.goal)){
    const m=c.mobs.find(x=>x.alive);assert(m);m.alive=false;s.killed(m,q.goal==='돌'?'rock':'basic');
   }else if(q.goal==='물약')s.healed();
   else if(['gear','stat','knife'].includes(q.id))s.practice(q.id);
   else {[c.p.x,c.p.y]=s.target();s.talk()}
   assert.equal(c.p.story.count,i+1,q.id);
   if(i===0)c.reload();
  }
  s.complete();c.reload();coins+=5*q.lv;assert.equal(c.p.coins,coins);assert(c.p.story.history[q.id]);
 }
 assert.equal(s.stages.length,24);assert.equal(s.exit(),c.JOB_GATE);assert.equal(c.xp,909);assert.equal(c.p.gear,undefined);
 s.jump('dream');s.accept();s.complete();assert.equal(c.p.coins,coins);assert.equal(c.xp,909);
 const fresh=game();fresh.s.jump('knife');fresh.s.complete(true);assert.equal(fresh.p.coins,0);assert(!fresh.p.story.history.knife);
});
