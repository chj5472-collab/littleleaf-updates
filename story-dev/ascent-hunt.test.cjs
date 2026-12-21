'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function field(){
 const w=vm.createContext({MAPS:[{width:4500,height:2160},{name:'crystal'}],StoryField:{},WindForest:{},Windhaven:{linksFrom:()=>[],data:{links:[]}},
 Image:class{naturalWidth=1600},mobs:[],p:{map:2,x:0,y:574,story:{},coins:0},activeCharacterSlot:0,
 keys:new Set(),bindings:{pickup:'Z'},immune:0,GROUND:574,W:1280,cam:0,fieldArtScale:{monster:1.1},save(){},hud(){},
 xpToNextLevel:l=>l===10?750:50*l,gainXP(n){w.xp+=n},xp:0,spawn:(x,y)=>({x,y,base:y,home:x,alive:true,hurt:0,stun:0,seed:0})});
 w.window=w;
 for(const name of ['dist/events/windhaven-quests','dist/events/chapter','dist/maps/terrain-traversal','dist/maps/ascent','dist/maps/ascent-hunt','dist/gear/model','dist/gear/ledger','dist/gear/materials','story'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+name+'.js','utf8'),w,{filename:name});
 vm.runInContext('this.S=Story;this.hunt=AscentHunt;this.H=720;AscentFields.install(MAPS,{wind:0,windhaven:0,mushroom:0,crystal:1,camp:0})',w);
 return w;
}
for(let k=0;k<4;k++)test('Lv.'+(7+k)+' patrol, strike, ground loot, pickup and respawn',()=>{
 const w=field(),{S,hunt:H,p}=w;p.map=k+2;const map=w.MAPS[p.map];S.refreshChapter();
 const count=w.mobs.length;console.log(map.name,count);
 assert(count>=20&&count<=32);S.refreshChapter();assert.equal(w.mobs.length,count);
 for(const m of w.mobs){
  assert(m.level===7+k&&m.hp===m.maxHP);
  const {l,h,y}=m.site;
  if(y===574)assert(l>=450&&h<=4050);
  else assert(map.platforms.some(b=>b.y===y&&l>=b.x+65&&h<=b.x+b.w-65));
  for(const r of map.traversal.climbs)if(r.top===y||r.bottom===y)assert(r.x+92<=l||r.x-92>=h);
 }
 const m=w.mobs[0];p.x=m.x+93;p.y=m.y;m.cool=0;
 let hits=0;for(let j=0;j<120;j++)if(H.strike(m,1/60))hits++;
 assert.equal(hits,1);
 p.x=m.x;vm.runInContext('Math.random=()=>0',w);
 m.alive=false;S.killed(m,'basic');S.killed(m,'basic');
 assert.equal(w.xp,[3.5,4,4,6][k]);assert.equal(m.t,12+k);
 S.collectField(.7);assert.equal(p.coins,0);assert(!p.story.materials);
 w.keys.add('Z');S.collectField(.25);S.collectField(.25);
 assert.equal(p.coins,[3,3,4,4][k]);assert.equal(p.gear.inventory.length,1);
 assert.equal(p.story.materials[w.LeafMaterials.forMonster(m.monsterId).id],1);
 H.respawn();assert.equal(w.mobs[0],m);
 m.t=0;p.x=m.home;H.respawn();assert.equal(m.t,.5);
 p.x=0;m.t=0;H.respawn();assert(w.mobs[0]!==m&&w.mobs[0].alive);assert.equal(w.mobs.length,count);
});
test('dead ascent mobs draw the species animation without the common impact ring',()=>{
 const hook=require('./rules.json').find(([file,,s])=>file==='game.js'&&s.includes('AscentHunt.draw('))[2].split('if(drawStarterSlime')[0];
 const render=new Function('m','AscentHunt','ctx','time','drawMobHealth','drawFireballBurn',hook);
 for(let k=0;k<4;k++){
  const w=field();const hunt=w.hunt;w.p.map=2+k;w.S.refreshChapter();
  const m=w.mobs[0];let calls=0,frame;
  const g={save(){this.globalAlpha=1},restore(){},scale(){},translate(){},drawImage(_,x,y){frame=y/96*10+x/160}};
  const draw=()=>render(m,hunt,g,0,()=>calls++,()=>{});
  draw();assert.equal(calls,1);
  m.alive=false;w.S.killed(m,'basic');assert.equal(m.death,.58);
  for(let i=0;i<36;i++){
   m.death=.58*(1-(i+.5)/36);draw();assert.equal(frame,108+i);
  }
  assert(g.globalAlpha<.06);assert.equal(calls,1);
 }
});
