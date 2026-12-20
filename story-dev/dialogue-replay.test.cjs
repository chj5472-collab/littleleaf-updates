'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
function dialogue(){
 class Node{
  constructor(){this.nodes=new Map();this.children=[];this.dataset={};this.style={};this.classList={add(){},remove(){},toggle(){}};this.hidden=false;this.open=false}
  querySelector(k){if(!this.nodes.has(k)){const n=new Node();if(k==='.ld-choices')n.children=[new Node(),new Node()];this.nodes.set(k,n)}return this.nodes.get(k)}
  append(){} setAttribute(){} focus(){} animate(){} showModal(){this.open=true} close(){this.open=false}
 }
 const box=new Node(),body=new Node(),world=new Node(),events={};
 const c={document:{createElement:()=>box,body,getElementById:()=>world},Story:{paused:false,brief:()=>''},
 p:{story:{id:'farm'},helpSeen:{npcs:{'베론':true,'미아':true,'던컨':true,'엘리나':true}}},started:true,save(){},clearHeldInputs(){},
 custom:{name:'테스터',gender:'male'},bindings:{talk:'Space'},keyName:()=> 'Space',setTimeout:()=>1,clearTimeout(){},leafSound:{play(){}},StoryRaid:{line(){}}};
 c.window=c;c.addEventListener=(k,fn)=>events[k]=fn;
 const api=vm.runInNewContext(read('dist/dialogue/dialogue.js')+'\nStoryDialogue',c);
 const key=code=>events.keydown({code,preventDefault(){},stopImmediatePropagation(){}});
 return {c,api,box,key};
}
test('met NPC never silently accepts or reports a story quest, even on replay',()=>{
 const {c,api,box,key}=dialogue();let calls=0;
 const q={id:'farm',npc:'베론',title:'농장 일손 돕기',total:5,line:'당근을 뽑아 줘'};
 for(let i=0;i<2;i++){
  api.open(q,'offer',()=>calls++);
  assert.equal(box.open,true);assert.equal(api.active(),true);assert.equal(calls,0);
  key('Escape');assert.equal(calls,0);assert.equal(box.open,false);
 }
 api.open(q,'offer',()=>calls++);
 for(let i=0;api.active()&&i<40;i++)key('Space');
 assert.equal(calls,1);assert.equal(box.open,false);
 api.open(q,'report',()=>calls++);assert.equal(box.open,true);assert.equal(calls,1);
 for(let i=0;api.active()&&i<40;i++)key('Space');
 assert.equal(calls,2);
 api.open(q,'guide',()=>{},'당근을 더 뽑으세요.');assert.equal(box.open,true);key('Escape');
 api.open(q,'replay',()=>{});assert.equal(box.open,true);key('Escape');
 assert.equal(c.p.helpSeen.npcs['베론'],true);
});
test('optional merchant greeting can still skip after its first completed introduction',()=>{
 const {c,api,key,box}=dialogue();let called=0;
 const q={id:'windhaven-dialogue',npc:'상인',onceGreeting:true,fieldLines:['어서 오세요.']};
 api.open(q,'field',()=>called++);assert.equal(box.open,true);
 key('Escape');assert.equal(called,0);
 api.open(q,'field',()=>called++);key('Space');key('Space');
 assert.equal(called,1);assert.equal(c.p.helpSeen.npcs['상인'],true);
 api.open(q,'field',()=>called++);assert.equal(called,2);assert.equal(box.open,false);
});
test('chapter replay on paid Leon quest shows dialogue without advancing or paying twice',()=>{
 const receipt={xp:30,coins:0};
 const c={p:{story:{id:'patrol',status:'ready',history:{'windhaven:03':receipt}},x:480,y:574,hp:100,coins:5,level:5,map:0},MAPS:[{storyId:'wind'}],GROUND:574,activeCharacterSlot:0,started:true,menuOpen:false,
 Story:{refreshChapter(){},paused:false},StoryTrial:{active:()=>false},StoryDialogue:{open(q,m,fn){c.card=q;c.mode=m;c.finish=fn}},StoryRewards:{show(){throw Error('duplicate reward')}},xpToNextLevel:()=>100,gainXP(){throw Error('duplicate XP')},save(){},hud(){}};
 c.window=c;vm.runInNewContext(read('dist/events/windhaven-quests.js')+'\n'+read('dist/events/chapter.js'),c);
 const a=c.LeafChapter;
 for(const [id,number] of [['rage',1],['rescue',2],['patrol',3]]){
  assert.equal(a.debugStart(id),true);a.restore();assert.equal(a.number(),number);
  const before=JSON.stringify(c.p.story);
  assert.equal(a.replay(),true);assert.equal(c.mode,'replay');c.finish();
  assert.equal(JSON.stringify(c.p.story),before);
 }
 assert.equal(a.current().status,'available');
 assert.equal(a.talk('leon'),true);assert.equal(c.mode,'offer');assert.equal(a.current().status,'available');
 c.finish();assert.equal(a.current().status,'active');
 const state=c.p.story.journal.windhaven;c.p.story.journal.windhaven={...state,active:{counts:[30],seen:[]}};
 assert.equal(c.LeafWindhaven.report(0,'windhaven:03','leon'),true);
 assert.equal(c.p.story.history['windhaven:03'],receipt);assert.equal(c.p.coins,5);
 assert.equal(c.p.story.journal.windhaven.index,3);
 assert.equal(c.p.story.journal.windhaven.debugReplay,undefined);
});
test('developer accept shortcut opens a quest dialogue, never calls direct acceptance',()=>{
 const lab=read('lab.js'),start=lab.indexOf("wire('jump',"),end=lab.indexOf("wire('reset',",start);
 const handlers={},c={wire:(id,fn)=>handlers[id]=fn,s:{converse(){c.opens++},accept(){throw Error('silent accept')},complete(){}},p:{story:{id:'farm'}},opens:0};
 c.window=c;vm.runInNewContext(lab.slice(start,end),c);handlers.accept();
 assert.equal(c.opens,1);
});
