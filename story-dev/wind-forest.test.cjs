'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function scene(still=false){
 const urls=[],frames=[],rotations=[];
 const p={x:440,y:574,level:5,coins:0,story:{id:'rage',status:'ready',place:'wind',count:0,items:[]}};
 const w=vm.createContext({
  MAPS:[],WORLD:2320,W:1280,GROUND:574,ElinaHome:{},p,mobs:[],activeCharacterSlot:0,
  started:true,menuOpen:false,matchMedia:()=>({matches:still}),
  Image:class{set src(url){urls.push(url)}},
  spawn:(x,y=574)=>({home:x,x,base:y,y,alive:true,seed:0,hurt:0}),
  save(){},hud(){},msg(){},gainXP(){},xpToNextLevel:()=>200
 });
 w.window=w;
 for(const file of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard','dist/maps/wind-forest','story'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,file+'.js'),'utf8'),w,{filename:file});
 const s=vm.runInContext('Story',w);s.register(w.MAPS);
 const map=w.MAPS[p.map=s.ids.wind],art=map.windArt;s.arrive();
 const g=new Proxy({
  createLinearGradient:()=>({addColorStop(){}}),rotate(a){rotations.push(a)},
  drawImage(img,...args){frames.push([art.images().indexOf(img),...args])}
 },{get:(o,k)=>o[k]??(()=>{})});
 function ready(){art.images().forEach((img,i)=>{img.naturalWidth=[2320,628,512][i]})}
 function render(t,view=0){
  frames.length=rotations.length=0;
  assert.equal(art.draw(g,view,1280,t),true);
  return rotations.slice();
 }
 return {w,s,p,map,art,urls,g,ready,render,frames};
}
test('wind alone loads the full route, two platform tiles and four rows of poses',()=>{
 const {w,map,art,urls,g,ready,render,frames}=scene();
 assert.equal(w.MAPS.filter(m=>m.windArt).length,1);
 assert.equal(map.music,'windForest');assert.equal(map.width,2320);
 assert.equal(urls.length,0);assert.equal(art.draw(g,0,1280,0),false);
 ready();assert.equal(urls.length,3);
 const sizes=urls.map(url=>{
  const buf=fs.readFileSync(path.join(__dirname,'dist',url));
  assert.equal(buf.toString('ascii',8,12),'WEBP');
  if(buf.toString('ascii',12,16)==='VP8 ')return [buf.readUInt16LE(26),buf.readUInt16LE(28)];
  const bits=buf.readUInt32LE(21);
  return [1+(bits&16383),1+((bits>>>14)&16383)];
 });
 assert.deepEqual(sizes,[[2320,720],[628,332],[512,512]]);
 render(1,1040);
 assert.deepEqual(frames.slice(0,2),[[0,672,0,1280,550,0,0,1280,550],[0,1040,550,1280,170,0,550,1280,170]]);
 render(2,510);
 const tops=frames.filter(r=>r[0]===1&&r[2]===2).map(r=>[r[5]+2,r[6]+(r[1]===2?18:13),r[7]-4]);
 assert.deepEqual(tops,Array.from(map.platforms.filter(b=>b.x<=1790&&b.x+b.w>=510),b=>[b.x,b.y,b.w]));
 assert.notDeepEqual(render(1),render(2));
 const still=scene(true);still.ready();assert.deepEqual(still.render(1),still.render(2));
});
test('grass slimes keep their IDs and one kill per reward through respawns and reentry',()=>{
 const {w,s,p,map}=scene();
 s.accept(true);
 assert.equal(w.mobs.length,5);assert.deepEqual(new Set(w.mobs.map(m=>m.base)),new Set([574,457,363]));
 for(let i=0;i<10;i++){
  assert.equal(new Set(w.mobs.map(m=>m.home)).size,w.mobs.length);
  const m=w.mobs[0];
  assert.deepEqual([m.monsterId,m.level,m.hp,m.touch],['grass_slime',5,54,5]);
  if(m.base!==574)assert.ok(map.platforms.some(b=>b.y===m.base&&b.x+50<=m.home&&m.home+50<=b.x+b.w));
  p.x=i%2?1850:440;
  m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
  assert.equal(p.story.count,i+1);assert.equal(p.story.paidKills.rage,i+1);
  if(i===3)s.arrive();
 }
 assert.equal(w.mobs.length,0);
 Object.assign(p.story,{id:'patrol',status:'active',count:29});s.arrive();
 assert.equal(w.mobs.length,1);
 const m=w.mobs[0];m.alive=false;s.killed(m,'basic');
 assert.equal(p.story.count,30);assert.equal(p.story.paidKills.patrol,30);
 s.summon(451);assert.equal(w.mobs[0].home,451);
});
test('all 16 poses use the same contact point and the last four never keep a live target',()=>{
 const {s,w,art,ready,g,frames,render}=scene();
 ready();s.accept(true);const m=w.mobs[0];
 const cells=()=>frames.filter(r=>r[0]===2).map(r=>{
  assert.deepEqual(r.slice(3),[128,128,-64,-114,128,128]);return (r[1]+4*r[2])/128;
 });
 for(const t of [0,.9,1.28,1.5])art.slime(g,m,t,0,1280);
 m.walking=true;for(const t of [0,.19,.33,.51])art.slime(g,m,t,0,1280);
 for(const hurt of [.30,.2,.1,.04]){m.hurt=hurt;art.slime(g,m,0,0,1280)}
 assert.deepEqual(cells(),Array.from({length:12},(_,i)=>i));
 assert.equal(art.slime(g,{...m,monsterId:'crystal_slime'},0,0,1280),false);
 m.alive=false;art.burst(m,1,1.1);s.killed(m,'basic');
 assert.ok(!w.mobs.includes(m));
 for(const [i,t] of [1.03,1.13,1.23,1.38].entries()){render(t);assert.deepEqual(cells(),[12+i])}
 render(1.55);assert.deepEqual(cells(),[]);
 art.burst(m,2,1.1);art.enter();render(2.1);assert.deepEqual(cells(),[]);
});
test('wind ambience does not start after exit and reuses decoded audio',async()=>{
 const {art,w}=scene();let loads=0,plays=0,stops=0;
 w.fetch=async url=>{loads++;return {ok:true,arrayBuffer:()=>fs.readFileSync(path.join(__dirname,'dist',url))}};
 const ac={currentTime:2,decodeAudioData:b=>{assert.equal(b.toString('ascii',0,4),'OggS');return {}},
  createBufferSource:()=>({connect(){},start(){plays++},stop(){stops++}}),
  createGain:()=>({connect(){},gain:{setTargetAtTime(){}}})};
 const tick=on=>art.ambience(ac,{},on);
 tick(true);tick(true);tick(false);
 await new Promise(r=>setImmediate(r));assert.equal(plays,0);
 tick(true);tick(true);tick(false);tick(false);tick(true);
 assert.deepEqual([loads,plays,stops],[1,2,1]);
});
