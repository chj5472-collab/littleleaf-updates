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

test('Robin approaches from the village and Leon waits for the hero to catch their breath',()=>{
 for(const cue of ['home','leave','rescue','alarm']){
  const {actors,world}=scene(cue);
  let steps;
  world.StoryEvents.play=list=>{steps=list;return new Promise(()=>{})};
  actors.tick();
  const moves=steps.filter(x=>x.type==='actor');
  if(cue==='home'){
   assert.equal(moves.length,1);assert(steps.some(x=>x.type==='wait'&&x.ms===520));
  }
  if(cue==='alarm'){
   assert.equal(steps[0].dir,-1);assert.equal(steps.at(-1).ms,140);
   assert.equal(steps.find(x=>x.type==='wait'&&x.art==='sleep').ms,3600);
  }
  if(cue==='rescue')assert.equal(steps.at(-1).ms,560);
 }
});

function dialogue(){
 const nodes=new Map(),timers=new Map(),phases=[];
 let listener,serial=0,done=0;
 const node=id=>{
  if(!nodes.has(id))nodes.set(id,{dataset:{},style:{},classList:{toggle(){},add(){},remove(){}},
   setAttribute(){},focus(){},showModal(){},close(){},animate(){},append(){},querySelector:s=>node(id+' '+s)});
  return nodes.get(id);
 };
 node('box .ld-choices').children=[node('yes'),node('no')];
 const w=vm.createContext({document:{body:node('body'),createElement:()=>node('box'),getElementById:node},
  window:{addEventListener(name,f){if(name==='keydown')listener=f}},custom:{gender:'female',name:'여울'},
  Story:{brief:()=>''},StoryRaid:{line:i=>phases.push(i)},leafSound:{play(){}},started:true,
  clearHeldInputs(){},keyName:k=>k,bindings:{talk:'Space'},p:{story:{prologue:'inside'}},
  setTimeout(fn,ms){timers.set(++serial,{fn,ms});return serial},clearTimeout(n){timers.delete(n)}});
 const api=vm.runInContext(fs.readFileSync(__dirname+'/dist/dialogue/dialogue.js','utf8')+';StoryDialogue',w);
 const key=(code='Space')=>listener({code,stopImmediatePropagation(){},preventDefault(){}});
 function play(id,npc,mode='offer'){
  const lines=[];
  api.open({id,npc},mode,()=>done++);
  while(api.active()){
   assert(lines.length<25);
   if(timers.size)key();
   lines.push([node('box #ld-name').textContent,node('box #ld-line').textContent]);
   key();
  }
  assert.equal(timers.size,0);
  return lines;
 }
 return {api,play,key,timers,phases,done:()=>done,w};
}
test('bread, flowers and farewell keep the right speakers and leave controls in the brief',()=>{
 const {play,done,phases}=dialogue();
 const morning=play('dream','엘리나'),farewell=play('farewell','엘리나');
 assert.match(morning.at(-1)[1],/바삭/);
 assert.equal(farewell.length,13);assert.match(farewell[5][1],/바삭/);
 assert.equal(farewell[10][0],'엘리나');assert.equal(farewell[11][0],'여울');
 assert.equal(phases.at(-1),-1);
 for(const [id,name] of [['veronTrade','베론'],['grass','베론'],['rescue','레온'],['farewell','엘리나'],['ash','모험가']]){
  const lines=play(id,name);
  if(id==='veronTrade')assert.match(lines.map(pair=>pair[1]).join(' '),/판매 탭을 누르고/);
  for(const [,line] of lines)assert.doesNotMatch(line,id==='veronTrade'?/우클릭|퀵슬롯|마우스|경험치|레벨|EXP|더블 클릭/:/우클릭|퀵슬롯|누르|마우스|경험치|레벨|EXP|더블 클릭/);
 }
 assert.equal(done(),7);
});
test('rewinding and cancelling during the silence clears the pending line and restores input',()=>{
 const {api,key,timers,phases,done,w}=dialogue();
 api.open({id:'farewell',npc:'엘리나'},'offer',()=>assert.fail('cancelled'));
 for(let i=0;i<11;i++){key();key()}
 assert.equal(phases.at(-1),11);assert.equal([...timers.values()][0].ms,1250);
 key('Backspace');assert.equal(phases.at(-1),10);assert.equal(timers.size,0);
 key();key('Escape');assert.equal(timers.size,0);assert.equal(w.Story.paused,false);
 assert.equal(phases.at(-1),-1);assert.equal(done(),0);
});
