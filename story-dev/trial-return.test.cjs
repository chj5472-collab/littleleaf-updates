'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
const program=new vm.Script(['windhaven-quests','chapter','trial'].map(id=>readFileSync(join(__dirname,'dist','events',id+'.js'),'utf8')).join('\n')+'\nwindow.StoryTrial=StoryTrial;');
function fixture(mode='active'){
 const empty=()=>{},listeners={},events=[],saves=[],jobs=['warrior','mage','archer','fighter'];
 function element(){const refs={};return {children:[],querySelector:v=>refs[v]??=element(),append:empty,focus:empty,setAttribute:empty,classList:{add:empty,remove:empty,toggle:empty}}}
 const hero={level:11,xp:71,job:null,map:0,hp:100,x:290,y:574,story:{id:'patrol',chapter:1,history:{},items:[],journal:{}}};
 const g={p:hero,started:true,activeCharacterSlot:1,menuOpen:false,MAPS:[{pathHall:true}],GROUND:574,SkyTrial:{hallStones:[290,580,870,1160]},
  addEventListener:(k,f)=>listeners[k]=f,document:{createElement:element,body:element()},$:element,Story:{paused:false},
  JOB_SKILLS:{a:{name:'a'},c:{name:'c'}},JOBS:Object.fromEntries(jobs.map(k=>[k,{name:k,skills:['a','b','c']}])),
  JOB_ITEMS:Object.fromEntries(jobs.map((k,i)=>[k,{[['greatsword','staff','longbow','handWrap'][i]]:{name:k}}])),
  mobs:[],platforms:[],projectiles:[],floats:[],action:null,cam:0,jobEvents:[],jobFX:[],jobCooldowns:{},cool:0,skillCool:0,
  rockCool:0,jumpCool:0,jumpFX:0,immune:0,attack:0,diagonalJumpDirection:0,fighterHighJump:false,skillTab:0,
  msg:t=>events.push(t),setFirstJob:id=>{g.p.job=id;g.p.jobSkills={}},structuredClone:o=>JSON.parse(JSON.stringify(o)),
  prepareChangedPlayerArt:empty,maxHP:()=>110,maxMP:()=>75,cameraForPlayer:()=>0,spawn:()=>({}),jobSkillIcon:empty,
  clearHeldInputs:empty,refreshMenus:empty,hud:empty,save:()=>{saves.push({slot:g.activeCharacterSlot,hero:g.structuredClone(g.p)});return true}};
 g.window=g;
 program.runInNewContext(g);
 const api=g.LeafWindhaven;
 g.LeafChapter.debugStart(mode==='before'?api.bossId:api.trialId);
 const journal=hero.story.journal.windhaven;
 delete journal.debugReplay;
 if(mode==='active')hero.story.journal.windhaven={...journal,active:{counts:[0,0,0,0],seen:[]}};
 const hall=()=>g.StoryTrial.open(0);
 const key=code=>listeners.keydown({code,type:'keydown',preventDefault:empty,stopImmediatePropagation:empty});
 function hit(i){key('Digit'+(i+1));g.StoryTrial.contact()}
 return {events,saves,g,hero,hall,key,hit,leave:()=>listeners.pagehide?.(),counts:()=>hero.story.journal.windhaven.active?.counts};
}
for(const mode of ['before','available','active']){
 test('성소 · '+mode+' · Esc 종료와 재접속',()=>{
  const {events,saves,g,hero,hall,key,hit,leave,counts}=fixture(mode);
  hall();hit(0);hit(0);hit(2);leave();
  assert.equal(g.p,hero);assert.equal(g.activeCharacterSlot,1);
  assert.ok(saves.every(s=>s.slot===1&&s.hero.job===null&&s.hero.level===11&&s.hero.xp===71));
  const restored=saves.at(-1).hero.story;
  hero.story=restored;
  if(mode==='active')assert.deepEqual([...counts()],[1,0,1,0]);
  else assert.equal(counts(),undefined);
  hall();for(let i=0;i<4;i++)hit(i);key('Escape');
  if(mode==='active'){
   assert.deepEqual([...counts()],[1,1,1,1]);
   assert.match(events.at(-1),/체험 완료/);
  }else{
   assert.equal(counts(),undefined);
   assert.match(events.at(-1),/자유 연습/);
  }
  assert.equal(hero.story.journal.windhaven.destinationJob,undefined);
 });
}
