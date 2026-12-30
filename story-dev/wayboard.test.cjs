'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),vm=require('node:vm'),fs=require('node:fs');
const chapters=fs.readFileSync(__dirname+'/dist/events/job-chapters.js','utf8');
const src=fs.readFileSync(__dirname+'/dist/events/wayboard.js','utf8');
function home(job){
 const p={job,level:27,hp:200,map:0,x:2480,y:574,story:{journal:{pilgrimage:{last:{step:13}}}}};
 const c={window:null,p,MAPS:[{storyId:'last',name:'마지막 마을'}],Story:{ids:{last:0}},started:true,menuOpen:null,activeCharacterSlot:0,GROUND:574,leafLoading:false,
  LeafJobChapters:{paths:{[job]:['last']},eligible:k=>k==='last',teachers:{[job]:'교관'}},
  LeafEpisodes:{open:async()=>false},StoryEvents:{play:async()=>'complete'},LeafRoads:{caseArt:()=>({})},
  xpToNextLevel:n=>n*101,total:0,gainXP(n){c.total+=n},save:()=>true,hud(){},msg(){}};
 const fixture=c.LeafJobChapters;
 c.window=c;vm.createContext(c);vm.runInContext(chapters,c);
 c.LeafJobChapters={...fixture,saveHandoff:c.LeafJobChapters.saveHandoff};
 vm.runInContext(src,c);return c;
}
const flush=()=>new Promise(r=>setImmediate(r));
for(const [job,n] of Object.entries({warrior:2,mage:4,archer:4,fighter:4})){
 test(job+' · hints lead to a flag after any reachable detour',()=>{
  const board=home(job).LeafWayboard;
  for(let i=0;i<n;i++){
   const scene=board.sceneFor(job,i),queue=[scene.initial()],states=new Set();let won=false;
   for(let k=0;k<queue.length;k++){
    const start=queue[k],id=JSON.stringify(start);if(states.has(id))continue;states.add(id);
    const next={...start};
    let solved=false;
    for(let t=0;t<65;t++){
     const cmd=scene.advice(next);assert(cmd);
     if(scene.act(next,cmd).won){solved=true;break}
    }
    assert(solved,scene.title+' '+id);
    for(const cmd of ['left','right','up','down','use']){
     const v={...start};
     if(scene.act(v,cmd).won)won=true;else queue.push(v);
    }
   }
   assert(won&&states.size>40);
  }
 });
 test(job+' · no reward on abandonment, slot changes or Lv.60, even after reopening',async()=>{
  const c=home(job),j=c.p.story.journal,board=c.LeafWayboard;
  j.pilgrimage.last.step=12;assert(!board.spot());assert.equal(board.log().length,0);
  j.pilgrimage.last.step=13;
  c.save=()=>false;assert(board.talk());await flush();
  assert.equal(board.spot().mark,'sideOffer');assert.equal(c.total,0);
  c.save=()=>true;assert(board.talk());await flush();
  assert.equal(board.log()[0].status,'active');assert.equal(c.total,0);
  j.wayboard.last[0].won=true;assert(board.talk());c.activeCharacterSlot=1;await flush();
  assert.equal(board.log()[0].status,'ready');assert.equal(c.total,0);
  c.activeCharacterSlot=0;c.p.level=60;c.p.secondJob='advanced';
  assert(board.talk());await flush();
  assert.equal(c.total,0);assert.equal(board.log()[0].status,'completed');assert.equal(board.log()[0].reward.xp,0);
  assert.equal(board.spot().i,1);assert.equal(board.estimate(),0);
 });
}
