'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function scene(cue){
 const log=[],pending=[];
 const world=vm.createContext({Image:class{},window:{},started:true,menuOpen:false,action:null,
  W:1280,WORLD:1930,GROUND:574,cam:650,p:{x:1398,y:574,vy:0,map:0,story:{actorCue:cue,status:'ready'}},
  MAPS:[{storyId:cue==='rescue'?'wind':'flowers'}],
  StoryEvents:{play(steps){const motion=steps.find(s=>s.type==='actor');motion.update(.5);motion.update(1);
   return new Promise(resolve=>pending.push(resolve))}},
  Story:{match:()=>true,converse:()=>log.push('talk')},save:()=>log.push('save'),hud(){}});
 const actors=vm.runInContext(fs.readFileSync(__dirname+'/dist/events/actors.js','utf8')+'\nStoryActors',world);
 return {world,actors,log,pending}
}
test('arrivals hand over once to dialogue, exit scenes only release input',async()=>{
 for(const cue of ['alarm','rescue','home','leave'])for(const reason of ['skip','complete']){
  const {actors,world,pending,log}=scene(cue);
  actors.tick();actors.tick();assert.equal(pending.length,1);
  pending.shift()(reason);await Promise.resolve();
  actors.tick();assert.equal(pending.length,0);
  const arrived=['alarm','rescue'].includes(cue);
  assert.deepEqual(log,arrived?['save','talk']:['save']);
  if(arrived)assert(Math.abs(world.p.x-world.p.story.actorX)<134);
 }
});
test('cancellation can retry, changing characters invalidates the old scene',async()=>{
 const {actors,world,pending,log}=scene('alarm');
 actors.tick();pending.shift()('cancel');await Promise.resolve();
 assert.equal(world.p.story.actorCue,'alarm');actors.tick();
 world.p.story={id:'dream'};pending.shift()('complete');await Promise.resolve();
 assert.deepEqual(log,[]);assert.equal(world.p.story.id,'dream');
});
