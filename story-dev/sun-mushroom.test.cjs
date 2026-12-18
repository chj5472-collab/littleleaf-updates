'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f));
function forest(id='hunt',still=false){
 const p={x:430,y:574,vy:0,level:id==='watch'?8:7,coins:0,skills:{rock:1},
  story:{id,status:'ready',place:'mushroom',count:0,items:[]}};
 const urls=[],draws=[],pixels=[];
 const w=vm.createContext({
  MAPS:[],WORLD:2370,GROUND:574,W:1280,ElinaHome:{},p,mobs:[],activeCharacterSlot:0,started:true,menuOpen:false,
  bindings:{talk:'Space'},keyName:k=>k,save(){},hud(){},msg(){},gainXP(){},xpToNextLevel:()=>350,maxMP:()=>110,
  matchMedia:()=>({matches:still}),Image:class{set src(url){urls.push(url)}},
  spawn:(x,y=574)=>({home:x,x,y,base:y,seed:0,alive:true})
 });
 w.window=w;
 for(const name of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard',
  'dist/maps/wind-forest','dist/maps/sun-mushroom','story'])vm.runInContext(read(name+'.js').toString(),w,{filename:name});
 const s=vm.runInContext('Story',w);s.register(w.MAPS);
 const map=w.MAPS[p.map=s.ids.mushroom],art=map.leafField;s.arrive();
 const gradient=()=>({addColorStop(){}});
 const g=new Proxy({
  drawImage(img,...args){draws.push([art.images().indexOf(img),...args])},
  createLinearGradient:gradient,createRadialGradient:gradient,fillRect(...args){pixels.push(args)}
 },{get:(o,k)=>o[k]??(()=>{})});
 function render(t,view=0){
  pixels.length=draws.length=0;
  assert.equal(art.draw(g,view,1280,t,p.story),true);
  return draws.slice();
 }
 function ready(){art.images().forEach((img,i)=>{img.naturalWidth=[2370,320,512][i]})}
 return {p,w,s,map,art,render,ready,urls,g,draws,pixels};
}
test('the sunlit glade preloads only its three images and all eleven cap tops follow the collision spans',()=>{
 const {map,art,urls,ready,g,render}=forest();
 assert.equal(map.music,'sunMushroom');assert.equal(map.width,2370);assert.equal(urls.length,0);
 assert.equal(art.draw(g,0,1280,0),false);ready();
 assert.equal(art.images(),art.images());
 assert.deepEqual(urls,['glade','caps','redcap'].map(k=>'assets/story/sun-mushroom/'+k+'.webp'));
 const [bg,caps,cels]=urls.map(f=>read('dist/'+f));
 assert.deepEqual([bg.readUInt16LE(26),bg.readUInt16LE(28)],[2370,720]);
 for(const [file,width,height] of [[caps,320,216],[cels,512,512]]){
  const bits=file.readUInt32LE(21);
  assert.deepEqual([1+(bits&16383),1+((bits>>>14)&16383),(bits>>>28)&1],[width,height,1]);
 }
 assert.equal(map.platforms.length,11);
 for(const [view,far] of [[0,0],[545,352],[1090,704]]){
  const draws=render(.15,view);
  assert.deepEqual(draws.slice(0,2),[[0,far,0,1280,550,0,0,1280,550],[0,view,550,1280,170,0,550,1280,170]]);
  const visible=map.platforms.filter(b=>b.x+b.w+20>=view&&b.x-20<=view+1280);
  assert.deepEqual(draws.filter(d=>d[0]===1).map(d=>[d[5]+20,d[6]+11,d[7]-40]),Array.from(visible,b=>[b.x,b.y,b.w]));
 }
});
test('landing releases a single spore cloud without moving the cap or changing the player',()=>{
 for(const still of [false,true]){
  const {p,map,art,render,ready,g,pixels}=forest('hunt',still);ready();
  const frame=render(0),first=pixels.slice();
  assert.deepEqual(frame,render(1));assert.equal(JSON.stringify(first)===JSON.stringify(pixels),still);
  function shade(y,vy){
   Object.assign(p,{x:734,y,vy});const before=JSON.stringify(p);
   pixels.length=0;art.shadow(g,p,574,map.platforms);assert.equal(JSON.stringify(p),before);
   return pixels.length;
  }
  assert.equal(shade(451,80),0);assert.equal(shade(457,0)>0,!still);
  render(1.63);assert.equal(shade(457,0),0);
  shade(453,40);shade(457,0);art.enter();assert.equal(shade(457,0),0);
 }
});
test('all 16 cels play on the existing body anchor, respecting hidden, debug and removed slimes',()=>{
 const {g,art,ready,draws,render,s}=forest();
 const m={monsterId:'mushroom_slime',x:770,y:457,seed:0,alive:true,source:'story',facing:1};
 assert.equal(art.slime(g,m,0,0,1280),false);ready();
 assert.equal(art.slime(g,{...m,monsterId:'grass_slime'},0,0,1280),false);
 assert.ok(art.slime(g,m,0,1000,1280));assert.equal(draws.length,0);
 const cel=d=>{assert.equal(d[0],2);assert.deepEqual(d.slice(3),[128,128,-64,-114,128,128]);return d[2]/32+d[1]/128};
 const before=JSON.stringify(m);
 for(const [k,t] of [0,.88,1.6,2.25,.01,.19,.34,.54,.61,.8,.12,.21].entries()){
  const a={...m,walking:k>=4&&k<8,strikeEnd:k===8||k===9?1:0,hurt:k<10?0:k===10?.32:.13};
  assert.equal(art.slime(g,a,t,0,1280),true);assert.equal(cel(draws.pop()),k);
 }
 assert.equal(JSON.stringify(m),before);
 const dead={...m,alive:false};
 art.burst({...dead,source:'debug'},1,1.1);
 assert.ok(!render(1).some(d=>d[0]===2));
 art.slime(g,{...dead,source:'debug',death:.38},1,0,1280);assert.equal(cel(draws.pop()),12);
 art.burst(dead,2,1.1);
 for(const [i,t] of [2,2.15,2.32,2.48].entries()){
  const result=render(t);assert.equal(cel(result.at(-1)),12+i);
  assert.ok(art.slime(g,dead,t,0,1280));assert.equal(draws.length,result.length);
 }
 assert.ok(!render(2.57).some(d=>d[0]===2));
 art.burst(dead,3,1.1);s.arrive();assert.ok(!render(3).some(d=>d[0]===2));
});
for(const [id,n,hp,touch,level,total] of [['hunt',10,68,6,7,50],['watch',11,80,7,8,60]]){
 test(id+' keeps mushroom IDs, staggered homes and one XP/drop record per kill after re-entry',()=>{
  const {p,w,s,map}=forest(id);s.accept(true);
  assert.equal(s.target(),null);
  for(let i=0;i<total;i++){
   assert.equal(w.mobs.length,Math.min(n,total-i));
   const m=w.mobs[0];
   assert.deepEqual([m.monsterId,m.hp,m.touch,m.level],['mushroom_slime',hp,touch,level]);
   if(m.base!==574)assert.ok(map.platforms.some(b=>b.y===m.base&&b.x<m.home&&m.home<b.x+b.w));
   assert.equal(new Set(w.mobs.map(a=>a.home+'/'+a.base)).size,w.mobs.length);
   p.x=i%2?1370:430;m.alive=false;
   s.killed(m,'basic');s.killed(m,'basic');
   assert.deepEqual([p.story.count,p.story.paidKills[id],p.story.xpKills[id]],[i+1,i+1,i+1]);
   if(i===18)s.arrive();
  }
  assert.equal(w.mobs.length,0);
 });
}
test('the music and brook loop at complete granules and use separate mixer channels',()=>{
 for(const [file,seconds] of [['music/sunlit-spores',48],['story/sun-mushroom/brook',16]]){
  const data=read('dist/assets/'+file+'.ogg'),end=data.lastIndexOf('OggS');
  assert.ok(end>0);assert.equal(data[end+5]&4,4);assert.equal(data.readBigUInt64LE(end+6),BigInt(seconds*32000));
 }
 const rules=JSON.parse(read('rules.json')).map(r=>r[2]).join('\n');
 assert.match(rules,/maps\/wind-forest.js.+maps\/sun-mushroom.js/);
 assert.match(rules,/SunMushroom\.ambience\(ctx,effects,theme==='sunMushroom'.+prefs.effects>0/);
 assert.match(rules,/sunlit-spores\.ogg',loopEnd:48/);
});
