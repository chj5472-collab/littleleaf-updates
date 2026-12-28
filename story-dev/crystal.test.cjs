'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function fight(hz=60){
 const m={storyBoss:true,alive:true,x:960,y:574,hp:1000,maxHP:1000,touch:12,source:'story'},sounds=[];
 const c=vm.createContext({mobs:[m],p:{x:800,y:574,story:{}},GROUND:574,WORLD:2000,W:1280,cam:300,immune:0,Story:{god:false},
  WindForest:{makeAmbience:()=>()=>{}},Image:class{naturalWidth=960},text(){},ctx:new Proxy({},{get:()=>()=>{}}),leafSound:{play:k=>sounds.push(k)}});
 for(const file of ['maps/crystal-heart','events/crystal'])vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c);
 const [boss,art]=vm.runInContext('[StoryCrystal,CrystalHeart]',c);art.images();
 function step(){const hit=boss.tick(m,1/hz);boss.draw();art.slime(c.ctx,m,0,300,1280);return hit}
 function until(phase){for(let n=1;n<=hz*5;n++){step();if(m.crystal.phase===phase)return n/hz}assert.fail('phase '+phase)}
 return {m,c,boss,art,step,until,sounds};
}
for(const hz of [30,60,120]){
 test(hz+' Hz: locked slam and single vine, both avoidable by walking',()=>{
  for(const dodge of [true,false]){
   const {m,c,step,until,boss}=fight(hz);
   for(const [kind,time] of [['slam',1.2],['vine',1.5]]){
    until('warn');const a=m.crystal,x=a.x;
    assert.equal(a.kind,kind);assert.equal(a.duration,time);
    let hits=0,elapsed=0;
    do{
     if(dodge&&elapsed>.45)c.p.x-=260/hz;
     hits+=+step();elapsed+=1/hz;assert.equal(a.x,x);
    }while(a.phase!=='rest'&&elapsed<4);
    assert.equal(hits,dodge?0:1);assert.equal(boss.damage(m),12);
    c.p.x=800;
   }
  }
 });
 test(hz+' Hz: quarter-health attack replaces tell once and never tracks',()=>{
  for(const move of [true,false]){
   const {m,c,step,until,boss}=fight(hz);until('warn');m.hp=251;step();assert.equal(m.crystal.kind,'slam');
   m.hp=250;step();assert.equal(m.crystal.kind,'burst');assert.equal(m.crystal.left,2.4);
   const x=c.p.x;let hits=0,first=0;
   for(let n=1;n<=hz*3;n++){
    if(move&&n>hz*.9)c.p.x+=260/hz;
    if(step()){hits++;first=n/hz;assert.equal(boss.damage(m),36)}
    assert.equal(m.crystal.x,x)
   }
   assert.equal(hits,move?0:1);if(!move)assert(Math.abs(first-2.4)<=1/hz+.001);
   m.hp=1;for(let n=0;n<hz*13;n++){step();if(m.crystal.phase==='warn')assert.notEqual(m.crystal.kind,'burst')}
  }
 });
}
test('low HP, immunity, death and both arena edges',()=>{
 for(const x of [35,1965])for(const mode of ['escape','dead','god','immune']){
  const {c,m,step,sounds}=fight();m.hp=54;c.p.x=x;step();assert.equal(m.crystal.kind,'burst');
  if(mode==='dead')m.alive=false;
  if(mode==='god')c.Story.god=true;
  if(mode==='immune')c.immune=3;
  if(mode==='escape')c.p.x=x===35?300:1700;
  for(let n=0;n<180;n++)assert(!step());
  assert.equal(sounds.length,mode==='dead'?0:1);
 }
});
test('a defeated boss cannot pay or record twice',()=>{
 const {c,m,boss}=fight();let loot=0,perfect=0;
 Object.assign(c,{window:c,activeCharacterSlot:0,LeafEquipment:{huntIds:['blade']},LeafPerfect:{finish(){perfect++}},
  StoryLedger:{groundGear:()=>({itemId:'blade'}),fieldGear:()=>({itemId:'extra'})},save(){},hud(){}});
 c.Story.scatter=(_,drop)=>{assert.equal(drop.item.itemId,'blade');assert.equal(drop.extra.itemId,'extra');assert(drop.coins>=15&&drop.coins<=25);loot++};
 m.alive=false;boss.finish(m);boss.finish(m);
 assert.equal(loot,1);assert.equal(perfect,1);assert(c.p.story.mossbackCleared);assert.equal(c.mobs.length,0);
});
test('saved chapter cave visit spawns one Lv.10 mossback and lets Z claim its reward',()=>{
 const w=vm.createContext({p:{map:0,x:980,y:574,hp:145,level:10,story:{chapter:1,place:'cave',id:'patrol',status:'done'}},
  MAPS:[{storyId:'cave',platforms:[]}],activeCharacterSlot:0,mobs:[],GROUND:574,WORLD:2000,Image:class{},
  spawn:(x,y=574)=>({x,y,base:y,alive:true}),keys:new Set(),bindings:{pickup:'Z'},save(){},hud(){}});
 w.window=w;
 for(const name of ['dist/gear/model','dist/gear/ledger','dist/gear/materials','dist/maps/story-field','dist/events/crystal','story'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+name+'.js','utf8'),w,{filename:name});
 const S=vm.runInContext('Math.random=()=>0;Story',w);S.refreshChapter();S.refreshChapter();
 assert.equal(w.mobs.length,1);const m=w.mobs[0];
 assert(m.mossback&&m.storyBoss&&m.level===10&&m.hp===1000&&m.maxHP===1000);assert.equal(S.monsters[m.monsterId],'잠식된 이끼거북');
 m.alive=false;S.killed(m,'basic');assert(w.p.story.mossbackCleared);
 S.collectField(.7);assert(!w.p.coins);w.keys.add('Z');S.collectField(.26);S.collectField(.26);
 assert(w.p.coins>=15&&w.p.coins<=25);assert.deepEqual([...w.p.gear.inventory.map(r=>r.itemId)],['amethyst_fang','iron_dagger']);
});
test('fixed boss bar stays continuous and disappears on defeat',()=>{
 const {art,c,m}=fight(),rects=[],titles=[];
 m.mossback=true;m.maxHP=1000;
 c.text=(_,label)=>titles.push(label);
 const g={save(){},restore(){},translate(x,y){assert.equal(x,640);assert(y>0&&y<140)},
  fillRect(x,y,w,h){if(y===28&&h===16&&x===-292)rects.push([this.fillStyle,w])}};
 for(const hp of [1000,251,250,1,0]){
  m.hp=hp;m.alive=hp>0;m.x+=400;
  art.bossBar(g,[m],1280,1000-hp);
 }
 assert.equal(titles.length,4);
 assert(titles.every(t=>t==='Lv.10  잠식된 이끼거북'));
 assert.deepEqual(rects.filter(([color])=>color==='#a51d41').map(([,w])=>w),[584,147,146,1]);
});
test('boss warnings do not reveal time remaining or skill names',()=>{
 const {art,c}=fight();
 for(const [kind,width,height] of [['slam',270,78],['vine',150,164],['burst',490,310]]){
  function render(left){
   const ops=[];
   c.text=()=>assert.fail('Unexpected warning caption');
   const ctx=new Proxy({},{get:(_,key)=>(...args)=>ops.push([key,...args]),set:(_,key,val)=>{ops.push([key,val]);return true}});
   art.zone(ctx,{kind,phase:'warn',lo:300,hi:300+width,left,duration:1},{height,name:kind},574,0,1280);
   return ops;
  }
  const start=render(1);
  assert(start.some(([op,x,y,w,h])=>op==='rect'&&x===300&&y===518&&w===width&&h===62));
  assert.deepEqual(render(.01),start);
 }
});
test('defeat animation survives removal, expires and clears on re-entry',()=>{
 const {art,m}=fight();let draws=0;
 const g=new Proxy({},{get:()=>()=>{draws++}});
 const frame=t=>{draws=0;art.effects(g,[],574,300,1280,t);return draws};
 art.burst(m,0,1);assert.equal(frame(.2),0);
 m.alive=false;art.burst(m,1,1);
 assert(frame(1.3)>0);assert(frame(1.75)>0);assert(frame(3.1)>0);
 art.burst(m,3.2,1);assert.equal(frame(3.6),0);
 art.burst({...m},4,1);art.enter();assert.equal(frame(4.2),0);
});
test('longer defeat cue keeps all mossback attack samples isolated',async()=>{
 const starts=[],m={x:0,y:0,mossback:true};
 const node=()=>({connect(){},gain:{},playbackRate:{},start(...args){starts.push(args)}});
 const ac={state:'running',currentTime:1,createBufferSource:node,createGain:node,decodeAudioData:async()=>({})};
 const c=vm.createContext({window:{},p:m,performance:{now:()=>1},document:{hidden:false},
  leafSound:{storyBus:()=>({ac,out:{gain:{value:1}}})},fetch:async()=>({ok:true,arrayBuffer:async()=>({})})});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/ascent-sound.js','utf8'),c);
 const sound=c.window.AscentSound;sound.enter({storyId:'cave'});
 await new Promise(resolve=>setImmediate(resolve));
 for(const i of [0,1,3,4,2,2])sound.play(m,i);
 assert.deepEqual(starts,[[0,0,1.48],[0,1.5,1.48],[0,6,1.48],[0,7.5,1.48],[0,3,2.75]]);
});
