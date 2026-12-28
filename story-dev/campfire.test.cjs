'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f));
function camp(id='paths',still=false){
 const p={x:220,y:574,vy:0,level:id==='gate'?10:8,coins:300,skills:{rock:1},
  story:{id,status:'ready',place:'camp',count:0,items:[],history:{}}};
 const urls=[],draws=[],actors=[],translations=[];
 const gradient=()=>({addColorStop(){}});
 const ctx=new Proxy({
  drawImage(img,...args){draws.push([img.src,...args])},
  translate(...args){translations.push(args)},
  createLinearGradient:gradient,createRadialGradient:gradient
 },{get:(o,k)=>o[k]??(()=>{})});
 const w=vm.createContext({
  MAPS:[],WORLD:1380,GROUND:574,W:1280,JOB_GATE:121,cam:0,time:0,ElinaHome:{},ctx,p,
  mobs:[],activeCharacterSlot:0,started:true,menuOpen:false,bindings:{talk:'Space'},keyName:k=>k,
  save(){},hud(){},msg(){},gainXP(){},xpToNextLevel:()=>400,maxMP:()=>120,round(){},text(){},ellipse(){},drawTravelPortal(x,name){w.portal=[x,name]},
  StoryActors:{draw:()=>false,markNpc:x=>w.merchantPin=x,sprite:(name,x)=>actors.push([name,x])},
  StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false,open(q,mode,next){next()}},StoryRewards:{show(){}},
  matchMedia:()=>({matches:still}),Image:class{set src(url){urls.push(url);this.url=url}get src(){return this.url}}
 });
 w.window=w;
 for(const name of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard',
  'dist/maps/wind-forest','dist/maps/campfire','story'])vm.runInContext(read(name+'.js').toString(),w,{filename:name});
 const s=vm.runInContext('Story',w);s.register(w.MAPS);w.MAPS[121]={name:"갈림길"};
 const map=w.MAPS[p.map=s.ids.camp],art=map.leafField;s.arrive();
 function ready(){
  art.images().forEach((img,i)=>{img.naturalWidth=[1380,508,640][i]});
  vm.runInContext('StoryField.images(MAPS[p.map])',w).forEach(img=>{img.naturalWidth=480});
 }
 function render(t,x=220){
  draws.length=actors.length=translations.length=0;
  w.time=t;p.x=x;w.cam=Math.min(100,Math.max(0,x-512));
  assert.equal(art.draw(ctx,w.cam,1280,t),true);s.scenery();
  const [,left,top]=draws.find(([f,,y])=>f.endsWith('provisions.webp')&&y>=116);
  return (top-116)/144*3+left/120;
 }
 return {p,w,s,map,art,render,ready,urls,ctx,draws,actors,translations};
}
test('camp lazily loads three textures and draws the shop without a duplicate legacy Leon',()=>{
 const {w,map,art,ready,render,urls,ctx,draws,actors,translations}=camp();
 assert.equal(map.music,'campfire');assert.equal(map.width,1380);assert.equal(urls.length,0);
 assert.equal(art.draw(ctx,0,1280,0),false);ready();render(1,1150);
 assert.deepEqual(urls,['campfire/lake','campfire/provisions','campfire/flame','shops/camp'].map(k=>'assets/story/'+k+'.webp'));
 const [lake,...sheets]=urls.slice(0,3).map(f=>read('dist/'+f));
 assert.deepEqual([(lake.readUInt32LE(21)&16383)+1,((lake.readUInt32LE(21)>>>14)&16383)+1],[1380,720]);
 assert.deepEqual(sheets.map(b=>{
  if(b.toString('ascii',12,16)==='VP8X'){
   assert.ok(b[20]&16);return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
  }
  assert.equal(b.toString('ascii',12,16),'VP8L');const size=b.readUInt32LE(21);
  return [(size&16383)+1,((size>>>14)&16383)+1];
 }),[[508,412],[640,480]]);
 assert.deepEqual(draws.slice(0,2).map(row=>row.slice(1,5)),[[68,0,1280,550],[100,550,1280,170]]);
 assert.equal(draws.filter(([f])=>f.endsWith('shops/camp.webp')).length,1);
 assert.deepEqual(actors,[]);
 assert.equal(w.merchantPin,856);
 assert.ok(translations.some(([x,y])=>x===856&&y===574));
});
test('all 48 flame frames play and a six-pose merchant greets once per approach',()=>{
 const {render,ready,draws,s}=camp();ready();
 const fire=new Set(),poses=new Set();
 for(let i=0;i<80;i++){
  poses.add(render(i/20+.001,720));
  const cells=draws.filter(([f])=>f.endsWith('flame.webp'));
  assert.equal(cells.length,2);const [,x,y]=cells[1];fire.add(y/80*8+x/80);
 }
 assert.equal(fire.size,48);assert.equal(poses.size,6);
 render(4,655);assert.equal(render(4.1,706),0);
 render(4.2,582);assert.equal(render(4.3,721),3);
 s.arrive();assert.equal(render(5,721),3);
 const still=camp('paths',true);still.ready();assert.equal(still.render(0,920),0);
 const first=still.draws.slice();still.render(2.5,920);assert.deepEqual(still.draws,first);
});
for(const id of ['paths','gate']){
 test(id+' keeps the shop separate from dialogue and never opens a retired right portal',()=>{
  const {s,p,w,map,render,ready,actors}=camp(id);ready();
  for(const x of [842,856,922,1002])for(const y of [554,574,594])assert.equal(s.shopAt(x,y),map.shop);
  for(const x of [480,841,1003,1230])assert.equal(s.shopAt(x,574),null);
  assert.equal(s.shopAt(922,553),null);assert.equal(s.shopAt(922,595),null);
  assert.equal(s.exit(),undefined);assert.equal(w.mobs.length,0);
  p.x=404;s.talk();render(1,1175);assert.deepEqual(actors,[]);
  assert.equal(s.portalX(),1230);
  assert.equal(w.portal,undefined);
  assert.equal(s.exit(),undefined);
  assert.equal(p.story.id,id);
  assert.equal(s.shopAt(922,574).target,'camp');
 });
}
test('camp music and the fire loop use separate channels and stop the fire when inactive',async()=>{
 const {w}=camp();
 for(const [file,seconds] of [['music/lantern-lake',60],['music/coals-and-stars',3413333/32000],['story/campfire/hearth',20]]){
  const data=read('dist/assets/'+file+'.ogg'),end=data.lastIndexOf('OggS');
  assert.ok(end>0);assert.equal(data[end+5]&4,4);assert.equal(data.readBigUInt64LE(end+6),BigInt(seconds*32000));
 }
 const rules=JSON.parse(read('rules.json')).map(r=>r[2]).join('\n');
 assert.match(rules,/maps\/wind-forest.js.+maps\/campfire.js/);
 assert.match(rules,/Campfire\.ambience\(ctx,effects,theme==='campfire'.+!document.hidden&&prefs.effects>0/);
 assert.match(rules,/campfire:\{file:'coals-and-stars\.ogg'\}/);
 const calls=[],source={connect(){},start(){calls.push('start')},stop(){calls.push('stop')}};
 const ac={currentTime:0,decodeAudioData:async d=>d,createBufferSource:()=>source,
  createGain:()=>({gain:{setTargetAtTime(){}},connect(){}})};
 w.fetch=async url=>{calls.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(4)}};
 const play=vm.runInContext('Campfire.ambience',w);
 play(ac,{},true);play(ac,{},false);await new Promise(setImmediate);
 assert.deepEqual(calls,['assets/story/campfire/hearth.ogg']);
 play(ac,{},true);play(ac,{},true);assert.equal(source.loopEnd,20);
 play(ac,{},false);play(ac,{},false);
 assert.deepEqual(calls.slice(1),['start','stop']);
});
