'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const local=!fs.existsSync(path.join(__dirname,'rules.json'));
const root=local?path.resolve(__dirname,'../../../review-current/story-dev'):__dirname;
const read=f=>fs.readFileSync(path.resolve(root,f),'utf8');
const springs=local?fs.readFileSync(path.join(__dirname,'springs.js'),'utf8'):read('dist/events/springs.js');
const story=read('story.js');
const name=story.slice(story.indexOf(' function npcName('),story.indexOf(' let npcLabel=null;')).trim();
const npcName=vm.runInNewContext('('+name+')',{npcQuestMark(){throw Error('Unexpected quest marker')}});
function canvas(){
 const calls=[],g={calls,depth:0,save(){g.depth++},restore(){g.depth--},beginPath(){},
 measureText(s){return {width:s.length*15.25}},roundRect(...args){calls.push(['plate',g.fillStyle,...args])},fill(){},
 strokeText(...args){calls.push(['outline',g.strokeStyle,g.lineWidth,...args])},fillText(...args){calls.push(['glyphs',g.fillStyle,...args])}};
 return g;
}
test('Player labels stay on the actor in the field, indoors and in attack closeups. No panel or marker.',()=>{
 const rules=JSON.parse(read('rules.json'));
 if(local)for(const r of require('./rules.append.json'))if(!rules.some(t=>t[0]===r[0]&&t[1]===r[1]&&t[2]===r[2]))rules.push(r);
 let game=read('../overlay/dist/game.js');
 for(const [id,before,after] of rules)if(id==='game.js'){
  assert.equal(game.split(before).length,2,before);game=game.replace(before,()=>after);
 }
 new vm.Script(game);
 const patches=game.match(/Story\.npcName\(ctx,custom\.name,[^;]+;/g);
 assert.equal(patches.length,2);
 assert(!game.includes('text(ctx,custom.name,'));
 assert(game.includes('window.LeafAchievements?.display?.('));
 for(const code of patches)for(const x of [25,145,690,1440,1784,2220,2840])for(const interior of [null,{actorScale:1.4}]){
  const ctx=canvas();
  vm.runInNewContext(code,{Story:{npcName},ctx,p:{x,y:574},currentMap:{interior},fieldArtScale:{player:.85},custom:{name:'현장검수'}});
  const indoor=code.includes('interior')&&interior;
  const y=574-124*.85*(indoor?indoor.actorScale:1)-(indoor?22:14)-6;
  assert.deepEqual(ctx.calls,[['outline','#182522',3,'현장검수',x,y],['glyphs','#fff8dc','현장검수',x,y]]);
  assert.equal(ctx.depth,0);
 }
});
test('Spring label fits the current key and only appears near usable springs. Original baseline retained.',()=>{
 for(const [id,lift] of [['spring_sunleaf',318],['spring_caldeon',234],['spring_emberstep',185],['spring_tidebreak',185],['spring_cinderpit',185]]){
  const spring={id,x:690,y:574,rangeX:100,rangeY:20},p={x:690,y:574,map:0,story:{springs:{active:{}}}};
  const w={p,MAPS:[{spring}],Story:{paused:false,control:()=> 'Page Down'}};w.window=w;
  vm.runInNewContext(springs,w);
  for(const active of [true,false])for(const x of [590,690,790,791]){
   p.x=x;p.story.springs.active[id]=active;const g=canvas();
   w.LeafSprings.draw(g);assert.equal(g.depth,0);
   if(x===791){assert.equal(g.calls.length,0);continue}
   const label='생명의 샘 · '+(active?'회복':'활성화')+'  Page Down',width=Math.ceil(g.measureText(label).width)+26;
   assert.deepEqual(g.calls,[['plate','#111728dc',690-width/2,574-lift-20,width,30,9],['glyphs','#b9fff7',label,690,574-lift]]);
  }
  p.x=690;
  for(const [dry,paused] of [[true,false],[false,true]]){
   spring.dry=dry;w.Story.paused=paused;const g=canvas();w.LeafSprings.draw(g);assert(!g.calls.length);
  }
 }
});

