'use strict';
// Deterministic ledger simulation, no timing or player DPS assumptions.
// Uses game XP functions and journal state machines. No combat engine, gear, potions or random loot.
const {world,nativeXP,journey}=require('./second-sim.cjs'),vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
async function late(side){
 const c=world('mage');nativeXP(c);
 const next=c.xpToNextLevel;
 Object.assign(c,{leafSound:{setTheme(){},sfx(){}},mobs:[],MAPS:[],Story:{ids:{},scatter(){},useLocalPortal(){return false}},Windhaven:{data:{springs:{}}},
  StoryEvents:{active:()=>false,play:async()=> 'complete'},started:true,activeCharacterSlot:0,menuOpen:false,
  p:{level:30,hp:150,coins:0,xp:0,job:'mage',secondJob:'druid',story:{journal:{}}},
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),gainXP(n){const p=c.p;p.xp+=n;while(p.level<60&&p.xp>=next(p.level))p.xp-=next(p.level++);if(p.level===60)p.xp=0},
  loadMap(i){c.p.map=i;c.p.story.place=c.MAPS[i].storyId;c.LeafFinale.enter()}});
 for(const file of ['last-leaf','finale'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c);
 const api=c.LeafFinale;api.install(c.MAPS,c.Story.ids);assert(api.begin());
 const go=(i,k)=>c.loadMap(c.Story.ids['finale_'+i+'_'+k]);
 const talk=async(x,y=574)=>{Object.assign(c.p,{x,y});assert(api.talk());await new Promise(r=>setImmediate(r))};
 let count=0,echoes=0;
 const kill=()=>{const m=c.mobs.find(x=>x.alive&&x.echo)||c.mobs.find(x=>x.alive);assert(m);count++;if(m.echo)echoes++;m.alive=false;api.killed(m);m.t=0;api.tick(.02)};
 const result=[];
 for(let i=0;i<6;i++){
  go(i,0);await talk(650);if(side)await talk(850);
  count=0;echoes=0;
  const book=c.p.story.journal.finale.books[i];
  go(i,1);while(book.step===1){assert(count<api.goal(i,1));kill()}
  assert.equal(book.step,2);
  go(i,2);
  if(side){
   for(const b of c.MAPS[c.p.map].platforms.filter(b=>b.y>434).slice(0,3))await talk(b.x+b.w/2,b.y);
   go(i,0);await talk(850);go(i,2);
  }
  for(const n of [740,1590,2430])await talk(n);
  go(i,3);assert.equal(book.step,3);
  while(book.step===3){assert(count<api.goal(i,1)+api.goal(i,3));kill()}
  assert.equal(book.step,4);
  let extra=0;
  while(c.p.level<35+i*5){assert(++extra<450);kill()}
  go(i,4);assert(c.mobs[0].finaleBoss);kill();await talk(760);await talk(650);
  result.push({level:c.p.level,required:count-extra,extra,echoes});
 }
 assert(c.p.story.journal.finale.ended);return result;
}
(async()=>{for(const side of [false,true]){
 for(const job of ['mage','archer','fighter','warrior']){
  const c=world(job);nativeXP(c);const {extra,kills,levels}=await journey(c,0,{train:true,survey:side});
  console.log(JSON.stringify({job,side,extra,kills,levels}));
 }
 console.log(JSON.stringify({side,late:await late(side)}));
}})().catch(err=>{console.error(err);process.exitCode=1});
