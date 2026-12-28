const {webp,expedition}=require('./field-fixtures.cjs');
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f));

function yard(id='avoid',still=false){
 const p={x:455,y:574,level:7,coins:0,skills:{rock:1},story:{id,status:'ready',place:'training',count:0,items:[]}};
 const urls=[],draws=[],notes=[],angles=[];
 const ac={state:'running',currentTime:1,
  createOscillator:()=>({frequency:{setValueAtTime(f){notes.push(f)},exponentialRampToValueAtTime(){}},connect(){},start(){},stop(){}}),
  createGain:()=>({gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}})
 };
 const w=vm.createContext({
  MAPS:[],WORLD:1710,GROUND:574,W:1280,ElinaHome:{},p,mobs:[],activeCharacterSlot:0,started:true,menuOpen:false,bindings:{talk:'Space'},keyName:key=>key,
  save(){},hud(){},msg(){},gainXP(){},xpToNextLevel:()=>250,maxMP:()=>100,matchMedia:()=>({matches:still}),
  Image:class{set src(url){urls.push(url)}},leafSound:{storyBus:()=>({ac,out:{}})},
  spawn:(x,y=574)=>({home:x,x,y,base:y,seed:0,alive:true})
 });
 w.window=w;
 for(const name of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard','dist/maps/highland-routes','dist/maps/wind-forest','dist/maps/leon-training','story'])
  vm.runInContext(read(name+'.js').toString(),w,{filename:name});
 const s=vm.runInContext('Story',w);s.register(w.MAPS);
 const map=w.MAPS[p.map=s.ids.training],art=map.leafField;s.arrive();
 const g=new Proxy({
  drawImage(img,...args){draws.push([art.images().indexOf(img),...args])},
  rotate(a){angles.push(a)},createLinearGradient:()=>({addColorStop(){}})
 },{get:(o,k)=>o[k]??(()=>{})});
 function render(t,view=0){
  angles.length=draws.length=0;
  assert.equal(art.draw(g,view,1280,t,p.story),true);
  return draws.slice();
 }
 function ready(){art.images().forEach((img,i)=>{img.naturalWidth=[1710,552,512][i]})}
 return {p,w,s,map,art,training:vm.runInContext('LeonTraining',w),render,ready,urls,notes,angles,g};
}

test('training loads only its own two textures and shares just the windleaf sheet with the pass',()=>{
 const {s,w,map,art,urls,ready,g,render}=yard();
 assert.equal(map.music,'leonTraining');assert.equal(map.width,1710);assert.equal(urls.length,0);
 assert.equal(art.draw(g,0,1280,0),false);ready();
 const imgs=art.images();assert.equal(art.images(),imgs);
 assert.deepEqual(urls,['assets/story/leon-training/terrace.webp','assets/story/leon-training/equipment.webp','assets/story/wind-forest/windleaf.webp']);
 const bg=read('dist/'+urls[0]),props=read('dist/'+urls[1]);
 assert.deepEqual(webp(bg).slice(0,2),[1710,720]);
 assert.deepEqual(webp(props),[1104,1144,1]);
 const far=render(1,430);
 assert.deepEqual(far.slice(0,2),[[0,360,0,1280,550,0,0,1280,550],[0,430,550,1280,170,0,550,1280,170]]);
 assert.ok(!far.some(d=>d[3]===152));
 const beams=far.filter(d=>d[3]===300).map(d=>[d[5]+3,d[6]+Math.round(.2*d[8]),d[7]-6]);
 assert.deepEqual(beams,Array.from(map.platforms.filter(b=>b.x+b.w>=430),b=>[b.x,b.y,b.w]));
 assert.equal(w.MAPS[s.ids.wind].windArt.images()[2],imgs[2]);
 assert.equal(urls.filter(x=>x.includes('windleaf')).length,1);
});

test('straw dummy reacts only within facing and reach and never creates a reward or a target',()=>{
 const {p,w,training,render,ready,notes,angles,s}=yard('drill');ready();
 p.x=220;
 const before=JSON.stringify(p);
 training.strike(p,-1,105,0);training.strike(p,1,64,.1);training.strike({...p,y:457},1,105,.3);
 assert.deepEqual(notes,[]);
 training.strike(p,1,105,1);training.strike(p,1,105,1.01);render(1.06);
 assert.deepEqual(notes,[162,574,1140]);assert.ok(angles[0]>.1);
 assert.equal(w.mobs.length,0);assert.equal(JSON.stringify(p),before);
 s.arrive();render(1.1);assert.equal(angles[0],0);
});

test('legacy low beam remains visual only, with one pair of chimes and no repeat upon reentry',()=>{
 const {p,s,render,ready,notes}=yard();ready();p.story.status='active';
 assert.equal(s.target(),null);assert.ok(!s.stages.some(q=>q.id==='avoid'));
 p.x=758;render(1);s.talk();assert.equal(p.story.count,0);
 p.y=363;s.talk();assert.equal(p.story.count,0);
 p.y=457;p.story.count=1;render(2);render(2.1);assert.equal(p.story.count,1);
 assert.equal(s.target(),null);s.arrive();render(2.3);
 assert.deepEqual(notes,[740,1109]);
 const still=yard('avoid',true);still.ready();still.p.story.status='active';
 assert.deepEqual(still.render(1),still.render(2));assert.notDeepEqual(render(3),render(4));
});

test('the throwing lesson stays on flat ground and the drill counts 40 distinct defeats',()=>{
 const {s,p,w,map}=yard('skill');
 // Retain coverage for the archived encounter rules without putting them on today's route.
 s.stages.push({id:'skill',place:'training',lv:5,goal:'돌',total:1},{id:'drill',place:'training',lv:6,goal:'처치',total:40});s.accept(true);
 function fall(m,kind){m.alive=false;s.killed(m,kind);s.killed(m,kind)}
 assert.equal(w.mobs[0].base,574);p.x=750;fall(w.mobs[0],'basic');assert.equal(p.story.count,0);
 assert.equal(w.mobs[0].base,574);assert.ok(Math.abs(w.mobs[0].home-p.x)>153);fall(w.mobs[0],'rock');assert.equal(p.story.count,1);
 Object.assign(p.story,{id:'drill',status:'active',count:0});s.arrive();
 assert.equal(map.platforms.length,7);assert.equal(w.mobs.length,9);
 assert.ok(new Set(w.mobs.map(m=>m.base)).size>=4);
 for(let i=0;i<40;i++){
  const m=w.mobs[0];
  assert.deepEqual([m.monsterId,m.hp,m.touch,m.level],['grass_slime',60,5,6]);
  if(m.base!==574)assert.ok(map.platforms.some(b=>b.y===m.base&&b.x<m.home&&m.home<b.x+b.w));
  assert.equal(new Set(w.mobs.map(r=>r.home+'/'+r.base)).size,w.mobs.length);
  p.x=i%2?1350:480;
  fall(m,'basic');assert.equal(p.story.count,i+1);assert.equal(p.story.paidKills.drill,i+1);
  if(i===11)s.arrive();
 }
 assert.equal(w.mobs.length,0);
 s.summon(562);assert.equal(w.mobs[0].home,562);
});

test('both audio loops have a complete final granule and the map hooks ship in the overlay',()=>{
 for(const [name,seconds] of [['music/two-steps',40],['story/leon-training/stream',12]]){
  const data=read('dist/assets/'+name+'.ogg'),end=data.lastIndexOf('OggS');
  assert.ok(end>0);assert.equal(data[end+5]&4,4);assert.equal(data.readBigUInt64LE(end+6),BigInt(seconds*32000));
 }
 const rules=JSON.parse(read('rules.json')).map(r=>r[2]).join('\n');
 assert.match(rules,/maps\/wind-forest.js.+maps\/leon-training.js/);
 assert.match(rules,/LeonTraining\.strike/);assert.match(rules,/LeonTraining\.ambience/);
 assert.match(rules,/two-steps\.ogg',loopEnd:40/);
});
