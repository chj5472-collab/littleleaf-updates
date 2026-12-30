'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=name=>fs.readFileSync(__dirname+'/'+name,'utf8');
const story=read('story.js'),roads=read('dist/maps/roads30.js'),trial=read('dist/events/trial.js');
const helper=story.slice(story.indexOf(' function npcName('),story.indexOf(' let npcLabel=null;'));
function canvas(){
 const calls=[];const ctx={save(){},restore(){},strokeText(...args){calls.push(['outline',...args])},fillText(...args){calls.push(['text',...args])},
  fillRect(){throw Error('NPC name cannot draw a panel')},roundRect(){throw Error('NPC name cannot draw a panel')}};
 return {ctx,calls};
}
test('NPC name draws only readable outlined text, never a background panel',()=>{
 const {ctx,calls}=canvas();const fn=vm.runInNewContext('('+helper.trim()+')');
 fn(ctx,'레온',350,428);assert.deepEqual(calls,[['outline','레온',350,428],['text','레온',350,428]]);
});
test('town NPC and merchant names do not change when approached; portal tags remain separate',()=>{
 const {ctx,calls}=canvas(),portalTags=[];
 const p={map:0,x:0,y:574},c={p,MAPS:[{storyId:'windhaven',portals:[{x:800,to:'wood',label:'숲길'}]}],
  Story:{npcName:vm.runInNewContext('('+helper.trim()+')'),control(){throw Error('NPC near-key prompt')}},
  StoryDialogue:{active:()=>false},StoryEvents:{active:()=>false},
  StoryActors:{markNpc(){},sprite(){}},WindhavenArt:{TownArt:{tag(g,x,y,label){portalTags.push(label)}}}};
 c.window=c;vm.createContext(c);
 vm.runInContext(read('dist/maps/windhaven-data.js'),c);
 vm.runInContext(read('dist/maps/windhaven.js'),c);
 const f=c.LeafWindhavenField;
 f.foreground(ctx,'windhaven',0,5400,0);const first=calls.splice(0);
 p.x=3050;f.foreground(ctx,'windhaven',0,5400,0);assert.deepEqual(calls.splice(0),first);
 const labels=first.filter(x=>x[0]==='text').map(x=>x[1]);
 assert.deepEqual(labels,['로한 · 무기 상점','아스트리드 · 방어구 상점','네리 · 잡화상점','보든 · 대장간','레온']);
 assert(portalTags.length>0);
 const n={npcName:'베론',target:'veron',role:'상점',x:448,y:574};
 f.merchantTag(ctx,n,0,1280);assert.equal(calls.at(-1)[1],'베론 · 농장 상점');
});
test('legacy NPCs, mentors, job-town NPCs and Leon use the common name renderer',()=>{
 assert(roads.includes("Story.npcName?.(g,name,actorX(),412,undefined,q.id?.endsWith(':12')?'report':'offer')"));
 assert(roads.includes("smithName='대장장이 · 보급품'"));
 assert(roads.includes("Story.npcName?.(g,desk?'대장장이':smithName,x,y)"));
 assert(roads.includes("const y=desk?382:412;"));
 assert(roads.includes("Story.npcName?.(g,'레온',actorX(),438)"));
 assert(!story.includes("const action=ready?'대화':report?'보고':'도움말'"));
 let code=fs.readFileSync(__dirname+'/../overlay/dist/game.js','utf8');
 for(const [file,a,b] of require('./rules.json'))if(file==='game.js'){
  assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b);
 }
 assert(code.includes('Story.npcName(ctx,fieldNpcName(),350,npcTop-16,undefined,p.rewards[p.map]?null:'));
 assert(code.includes('Story.npcName(ctx,name,x,GROUND-120-16)'));
 assert(!code.includes("text(ctx,keyName(bindings.talk)+' · 대화',350"));
 new vm.Script(code);
});
