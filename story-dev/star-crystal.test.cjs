'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f));
function forest(id='test',still=false){
 const p={x:430,y:574,vy:0,level:9,xp:0,coins:0,skills:{rock:1},
  story:{id,status:'ready',place:'crystal',count:0,items:[]}};
 const urls=[],draws=[],pixels=[];
 const w=vm.createContext({
  MAPS:[],WORLD:1950,GROUND:574,W:1280,ElinaHome:{},p,mobs:[],activeCharacterSlot:0,started:true,menuOpen:false,
  bindings:{talk:'Space'},keyName:k=>k,save(){},hud(){},msg(){},gainXP(){},xpToNextLevel:()=>450,maxMP:()=>110,
  matchMedia:()=>({matches:still}),Image:class{set src(url){urls.push(url)}},
  spawn:(x,y=574)=>({home:x,x,y,base:y,seed:0,alive:true})
 });
 w.window=w;
 for(const name of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard',
  'dist/maps/wind-forest','dist/maps/star-crystal','story'])vm.runInContext(read(name+'.js').toString(),w,{filename:name});
 const s=vm.runInContext('Story',w);s.register(w.MAPS);
 const map=w.MAPS[p.map=s.ids.crystal],art=map.leafField;s.arrive();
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
 function ready(){art.images().forEach((img,i)=>{img.naturalWidth=[1950,320,512][i]})}
 return {p,w,s,map,art,render,ready,urls,g,draws,pixels};
}
test('the star lake loads only its three images and all nine shelf tops follow collision',()=>{
 const {map,art,urls,ready,g,render}=forest();
 assert.equal(map.music,'starCrystal');assert.equal(map.width,1950);assert.equal(urls.length,0);
 assert.equal(art.draw(g,0,1280,0),false);ready();
 assert.equal(art.images(),art.images());
 assert.deepEqual(urls,['lake','quartz','stardrop'].map(k=>'assets/story/star-crystal/'+k+'.webp'));
 const [bg,quartz,cels]=urls.map(f=>read('dist/'+f));
 assert.deepEqual([bg.readUInt16LE(26),bg.readUInt16LE(28)],[1950,720]);
 for(const [file,width,height] of [[quartz,320,240],[cels,512,512]]){
  const bits=file.readUInt32LE(21);
  assert.deepEqual([1+(bits&16383),1+((bits>>>14)&16383),(bits>>>28)&1],[width,height,1]);
 }
 assert.equal(map.platforms.length,9);
 for(const [view,far] of [[0,0],[335,260],[670,520]]){
  const draws=render(.15,view);
  assert.deepEqual(draws.slice(0,2),[[0,far,0,1280,550,0,0,1280,550],[0,view,550,1280,170,0,550,1280,170]]);
  const visible=map.platforms.filter(b=>b.x+b.w+2>=view&&b.x-2<=view+1280);
  assert.deepEqual(draws.filter(d=>d[0]===1&&d[4]===64),Array.from(visible,b=>
   [1,0,b.x>=1540?128:b.x>=940?64:0,320,64,b.x-2,b.y-5,b.w+4,64]));
 }
});
test('landing releases a brief burst of gems without moving the shelf or changing the player',()=>{
 for(const still of [false,true]){
  const {p,map,art,render,ready,g,pixels}=forest('test',still);ready();
  const frame=render(0),first=pixels.slice();
  assert.deepEqual(frame,render(1));
  assert.equal(JSON.stringify(first)===JSON.stringify(pixels),still);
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
 const m={monsterId:'crystal_slime',x:770,y:457,seed:0,alive:true,source:'story',facing:1};
 assert.equal(art.slime(g,m,0,0,1280),false);ready();
 assert.equal(art.slime(g,{...m,monsterId:'grass_slime'},0,0,1280),false);
 assert.ok(art.slime(g,m,0,1000,1280));assert.equal(draws.length,0);
 const cel=d=>{assert.equal(d[0],2);assert.deepEqual(d.slice(3),[128,128,-64,-114,128,128]);return d[2]/32+d[1]/128};
 const before=JSON.stringify(m);
 for(const [k,t] of [0,1,2.25,2.52,.01,.19,.34,.65,.61,.8,.12,.21].entries()){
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
 assert.ok(!render(2.59).some(d=>d[0]===2));
 art.burst(dead,3,1.1);s.arrive();assert.ok(!render(3).some(d=>d[0]===2));
});
test('last test counts each kill once, keeps all 12 homes and unlocks the cave at level 10',()=>{
  const {p,w,s,map}=forest(),n=12,total=79;
  w.StoryRewards={show(){}};
  w.gainXP=x=>{p.xp+=x;if(p.xp>=450){p.xp-=450;p.level++}};
  s.accept(true);
  assert.equal(s.target(),null);
  for(let i=0;i<total;i++){
   assert.notEqual(s.exit(),s.ids.cave);
   assert.equal(w.mobs.length,n);
   const m=w.mobs[0];
   assert.deepEqual([m.monsterId,m.hp,m.touch,m.level],['crystal_slime',98,8,9]);
   if(m.base!==574)assert.ok(map.platforms.some(b=>b.y===m.base&&b.x<m.home&&m.home<b.x+b.w));
   assert.equal(new Set(w.mobs.map(a=>a.home+'/'+a.base)).size,w.mobs.length);
   p.x=i%2?1370:430;m.alive=false;
   const before=p.coins;
   s.killed(m,'basic');
   assert.equal(p.coins,before);p.x=m.x;p.y=m.base;s.pickup();s.collectField(.25);
   const paid=p.coins;
   assert.ok(paid>before);
   s.killed(m,'basic');
   assert.equal(p.coins,paid);
   assert.equal(p.story.xpKills.test,i+1);
   assert.equal(p.story.count,Number(p.level>=10));
   assert.equal(p.xp,((i+1)*4+(i>=69?135:0))%450);
   // 70 kills award the one-off XP bonus. Keep all spawn sites until level 10.
   if(i===69){
    assert.equal(p.story.crystalBonus,true);
    assert.equal(p.xp,415);s.complete();
    assert.deepEqual([p.story.id,p.story.status,p.level],['test','active',9]);
   }
   if(i===18)s.arrive();
  }
  assert.equal(w.mobs.length,0);
  assert.equal(p.xp,1);
  assert.equal(p.level,10);
  const coins=p.coins;
  s.complete();
  assert.deepEqual([p.coins-coins,p.xp],[45,1]);
  assert.deepEqual([p.story.id,p.level,s.exit()],['boss',10,s.ids.cave]);
});
test('the music and crystal chimes loop at complete granules and use separate mixer channels',()=>{
 for(const [file,seconds] of [['music/fractured-stars',60],['story/star-crystal/resonance',24]]){
  const data=read('dist/assets/'+file+'.ogg'),end=data.lastIndexOf('OggS');
  assert.ok(end>0);assert.equal(data[end+5]&4,4);assert.equal(data.readBigUInt64LE(end+6),BigInt(seconds*32000));
 }
 const rules=JSON.parse(read('rules.json')).map(r=>r[2]).join('\n');
 assert.match(rules,/maps\/wind-forest.js.+maps\/star-crystal.js/);
 assert.match(rules,/StarCrystal\.ambience\(ctx,effects,theme==='starCrystal'.+prefs.effects>0/);
 assert.match(rules,/fractured-stars\.ogg',loopEnd:60/);
});
