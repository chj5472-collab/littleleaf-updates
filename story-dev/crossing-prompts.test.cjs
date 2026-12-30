'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=(name)=>fs.readFileSync(__dirname+'/dist/'+name+'.js','utf8');
const tick=()=>new Promise(done=>setImmediate(done));
test('receipt waits for the immediately accepted statue trial and never follows a switched slot',()=>{
 const tutorial=src('events/tutorial'),small={},callbacks=[],noop=()=>{};
 const note={setAttribute:noop,querySelector:sel=>sel==='small'?small:{},querySelectorAll:()=>[],append:noop,getAnimations:()=>[],animate:noop,style:{}};
 const c={document:{createElement:()=>note,body:{append:noop}},setTimeout:(f,n)=>{if(!n)callbacks.push(f)},clearTimeout:noop,
  p:{},started:true,activeCharacterSlot:1,LeafWindhaven:{bossId:'windhaven:sealed-guardian'},leafSound:{play:noop},
  Story:{instruction:()=> '레온과 대화'},StoryDialogue:{active:()=>false},StoryEvents:{active:()=>false}};
 c.window=c;
 const rewards=vm.runInNewContext(tutorial.slice(tutorial.indexOf('const StoryRewards='),tutorial.indexOf('// Gameplay frame'))+';StoryRewards',c);
 const pay=()=>rewards.show({title:'문 너머의 발톱 소리',id:c.LeafWindhaven.bossId,objectives:[{kind:'kill'}]},{xp:225});
 pay();assert(note.hidden);c.Story.instruction=()=> '동쪽 성소에서 네 직업 체험 · 0/4';callbacks.shift()();
 assert.match(small.textContent,/동쪽 성소/);assert.doesNotMatch(small.textContent,/레온/);
 note.hidden=true;pay();c.activeCharacterSlot++;callbacks.shift()();assert(note.hidden);
});
test('sailor and mentor face the hero at conversational distance, cancel on slot change',async()=>{
 const q={destinationJob:'fighter',items:{pass_fighter:1}},p={map:0,y:574,story:{journal:{windhaven:q}}};
 const shown=[],c={p,activeCharacterSlot:0,MAPS:[{storyId:'leafHarbor'}],menuOpen:false,started:true,Story:{},
  StoryEvents:{play:async steps=>{p.x=steps[0].x;p.dir=steps[1].dir;return 'complete'}},
  StoryDialogue:{active:()=>false,open:talk=>shown.push(talk.npc)}};
 c.window=c;
 const harbor=vm.runInNewContext(src('maps/harbor')+';LeafHarbor',c);
 for(const [x,dir,name] of [[248,-1,'레온'],[445,1,'미라']]){
  p.x=x;assert(harbor.talk());await tick();assert.equal(shown.pop(),name);
  assert.equal(p.dir,dir);assert.equal(x-p.x,92*dir);
  assert(Math.abs(p.x-248)>90&&Math.abs(p.x-445)>90);
 }
 p.x=445;assert(harbor.talk());c.activeCharacterSlot++;await tick();assert.equal(shown.length,0);
});
test('a fully absorbed hit never displays a negative zero and real damage stays visible',()=>{
 const r=require('./rules.json').find(([k,a])=>k==='game.js'&&a==='function showPlayerDamage(amount){');
 assert(r);
 const reader=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
 const fn=fs.readFileSync(reader+'/game.js','utf8').match(/function showPlayerDamage\(amount\)\{[\s\S]*?\n\}/)[0].replace(r[1],r[2]);
 let interrupted=0;
 const window={LeafGuild:{interruptOnHit(){interrupted++}}};
 const floats=[],hurt=vm.runInNewContext('('+fn+')',{floats,p:{x:5,y:574},window});
 hurt(0);hurt(.22);
 assert.equal(interrupted,0);
 hurt(16);
 assert.equal(interrupted,1);
 assert.deepEqual(floats.map(f=>f.txt),['−16']);
});
