'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function field(hp){
 const sounds=[],layers=[],dots=[];
 const g={save(){},restore(){},rotate(){},translate(){},drawImage(){layers.push(this.globalAlpha)},fillRect(){dots.push(this.globalAlpha)},
  createLinearGradient(){return {addColorStop(){}}}};
 const c={p:{story:{},hp},W:1280,H:720,maxHP:()=>100,activeCharacterSlot:0,action:null,
  Story:{},StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false},started:true,menuOpen:false,
  leafSound:{play:(...args)=>sounds.push(args)},document:{createElement:()=>({getContext:()=>({...g,fillRect(){}})})}};
 c.window=c;vm.runInNewContext(read('dist/events/low-health.js'),c);
 return {c,sounds,layers,dots,draw:t=>c.LeafLowHealth.draw(g,t)};
}
test('30% tint only, 20% dotted pulse, 10% faster double beat',()=>{
 const {c,draw,layers,dots,sounds}=field(31);
 draw(0);draw(300);assert.equal(layers.length,0);
 c.p.hp=30;draw(500);assert(layers[0]>0);assert.equal(dots.length+sounds.length,0);
 c.p.hp=20;draw(600);draw(780);draw(1100);draw(1599);assert(dots.length>0);
 assert.deepEqual(sounds.map(a=>a[0]),['leafHeart','leafHeartEcho']);
 draw(1600);assert.equal(sounds.length,3);
 c.p.hp=10;draw(1738);draw(2224);assert.equal(sounds.length,4);
 draw(2225);assert.equal(sounds.length,5);assert.equal(sounds.at(-1)[1],1);
});
test('healing cancels the second beat immediately and fades the veil in half a second',()=>{
 const {c,draw,layers,sounds}=field(5);draw(0);draw(300);
 c.p.hp=31;draw(400);assert(layers.at(-1)<layers[0]);draw(800);draw(1300);
 assert.equal(layers.length,2);assert.equal(sounds.length,1);
});
test('no sound or graphics during death, dialogue, cutscene, F8, menu, hidden tab or loading',()=>{
 for(const mute of [c=>c.p.hp=0,c=>c.StoryDialogue.active=()=>true,c=>c.StoryEvents.active=()=>true,c=>c.Story.paused=true,c=>c.menuOpen=true,c=>c.document.hidden=true,c=>c.leafLoading=true]){
  const {c,draw,layers,sounds}=field(5);mute(c);draw(0);draw(300);
  assert.equal(layers.length+sounds.length,0);
 }
});
test('runtime installs the world overlay once and sends both thumps through the effects volume guard',()=>{
 for(const file of ['index.html','game.js','audio.js']){
  let body=read('../overlay/dist/'+file);
  for(const [f,a,b] of require('./rules.json'))if(f===file){
   assert.equal(body.split(a).length,2,a.slice(0,60));body=body.replace(a,()=>b);
  }
  if(file==='index.html'){assert.equal(body.split('events/low-health.js').length,2);continue}
  new vm.Script(body);
  if(file==='game.js'){assert.equal(body.split('LeafLowHealth?.draw(ctx,now)').length,2);continue}
  const hits=[],c={ctx:{state:'running',currentTime:0},prefs:{effects:0},document:{},lowImpact:(...args)=>hits.push(args)};
  vm.runInNewContext(body.slice(body.indexOf(' function play(name,motion)'),body.indexOf("  if(name==='leafText')"))+'}',c);
  c.play('leafHeart',1);assert.equal(hits.length,0);
  c.prefs.effects=10;c.play('leafHeart',1);c.play('leafHeartEcho',1);
  assert.equal(hits.length,4);assert(hits[0][4]>hits[2][4]);
 }
});
