'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const code=name=>new vm.Script(fs.readFileSync(path.join(__dirname,'dist',name),'utf8'),{filename:name});
const game=code('maps/oath-trials.js'),controller=code('events/first-oath.js');
const places={mage:'stillwater',archer:'pinewatch',fighter:'emberstep'};
function setup(job,n=0){
 const key=places[job],map={cityDistrict:'hall',storyId:key+'_hall',journey:{key,job,i:8}};
 const journal={firstOath:{job,stage:3+n},windhaven:{arrivedJob:job}};
 const hero={job:null,level:10,map:0,x:535,y:574,hp:55,mp:12,coins:17,xp:1234,equipment:{},story:{journal}};
 let now=3000,depth=0,saves=0;
 const notices=[],sounds=[],tiles=[],labels=[],names=[],boy=[];
 const sync=(...args)=>assert.ok(args.every(Number.isFinite),'finite world coordinates');
 const g={save(){++depth},restore(){assert.ok(depth>0);--depth},translate:sync,fillRect:sync,beginPath(){},
  ellipse:sync,fill(){},drawImage(img,x,y,w,h,...rest){
   assert.equal(w,104);assert.equal(h,104);
   assert.ok(x>=0&&x+w<=416&&y>=0&&y+h<=416);
   sync(...rest);tiles.push([img.src,x,y]);
  },fillText(name,...args){names.push(name);sync(...args)}};
 const param={setValueAtTime:sync,linearRampToValueAtTime:sync,exponentialRampToValueAtTime:sync};
 const bus={ac:{state:'running',currentTime:1,
  createOscillator:()=>({frequency:param,connect(){},start(time){sounds.push(time)},stop(){}}),
  createGain:()=>({gain:param,connect(){}})},out:{}};
 const env={p:hero,started:true,GROUND:574,cam:300,W:1280,MAPS:[map,{}],mobs:[],activeCharacterSlot:2,leafLoading:false,
  Story:{ids:{[map.storyId]:0},control:k=>{assert.equal(k,'talk');return 'F'}},
  LeafJobChapters:{teachers:{[job]:'교관'},paths:{[job]:[key]},townSpeaker:()=> '주민'},
  LeafHarvestProps:{image:()=>({naturalWidth:640}),draw:(g,id,x,y)=>{assert.equal(id,'boy');boy.push([x,y])}},
  custom:{name:'별사탕'},Image:class{naturalWidth=416},
  performance:{now:()=>now},leafSound:{storyBus:()=>bus},msg:s=>notices.push(s),
  save(){++saves;return true},hud(){},menuOpen:false};
 env.window=env;vm.createContext(env);game.runInContext(env);controller.runInContext(env);
 const api=env.LeafOathTrials,first=env.LeafFirstOath;
 function draw(prompt=true){
  const p=env.p;
  env.cam=Math.min(2220-env.W,Math.max(0,p.x-env.W/2));
  api.draw(g,job,p.story.journal.firstOath.stage-3,now*.001,prompt,(ctx,x,y,label)=>{
   assert.equal(ctx,g);assert.ok(y>380&&y<430);labels.push(label);
  });
  assert.equal(depth,0);
 }
 return {job,env,hero,journal,api,first,draw,bus,notices,sounds,tiles,labels,names,boy,saves:()=>saves,
  wait(ms){now+=ms},press(x){env.p.x=x;return api.touch(job,env.p.story.journal.firstOath.stage-3)}};
}
const paths={mage:[875,995,1260,1580],archer:[935,1320,1520],fighter:[935,935,1260,1260,1520,1640]};
for(const job of Object.keys(paths))test(job+' · real oath controller, remapped talk, visible feedback, three saved steps',()=>{
 const h=setup(job),{hero,env,api,first}=h;
 const init=JSON.parse(JSON.stringify(hero));
 assert.equal(api.step(job,3),null);assert.equal(api.step('warrior',0),null);
 assert.ok(api.step(job,0).x>820&&api.step(job,2).x<1810);
 const img=api.images(job)[0];assert.ok(img);assert.equal(api.images(job)[0],img);
 for(const x of paths[job]){
  const plan=first.plan();
  assert.ok(plan.trial&&plan.label&&plan.detail);
  assert.equal(first.guidance(plan)[2],x);
  hero.x=x;assert.equal(first.guidance(plan)[0],'talk');
  h.draw(false);const count=h.labels.length;
  h.draw();assert.equal(h.labels.length,count+1);assert.match(h.labels.at(-1),/^F/);
  const snapshot=JSON.stringify(hero);
  assert.equal(first.talk(plan,()=>assert.fail('no dialogue during a trial')),true);
  const after=first.plan();
  if(after.stage===plan.stage)assert.equal(JSON.stringify(hero),snapshot);
  else assert.equal(after.stage,plan.stage+1);
  h.draw();h.wait(60000);h.draw();
 }
 assert.ok(h.tiles.length&&h.sounds.length);
 assert.equal(first.plan().stage,6);assert.equal(first.plan().x,535);
 assert.equal(h.saves(),3);
 init.x=hero.x;init.story.journal.firstOath.stage=6;assert.equal(JSON.stringify(hero),JSON.stringify(init));
 if(job==='mage')assert.ok(h.names.includes(env.custom.name));
 if(job==='fighter')assert.deepEqual(h.boy.at(-1),[98,-17]);
});
test('both ink orders work, repeated side does not, reflection requires alignment',()=>{
 const h=setup('mage');
 assert.equal(h.press(935),false);assert.equal(h.press(995),false);
 assert.equal(h.press(995),false);assert.equal(h.press(875),true);
 h.journal.firstOath.stage=4;
 assert.equal(h.press(1305),false);assert.equal(h.press(1295),true);
 h.journal.firstOath.stage=5;
 assert.equal(h.press(1680),false);assert.equal(h.press(1580),true);
});
test('distress signal has three distinct cries, two reply lengths have different reeds, no timer or sound requirement',()=>{
 const h=setup('archer');
 assert.equal(h.press(935),true);assert.equal(h.sounds.length,6);
 assert.ok(h.sounds[0]<h.sounds[2]&&h.sounds[2]<h.sounds[4]);
 h.journal.firstOath.stage=4;h.bus.ac.state='suspended';
 assert.equal(h.press(1200),false);assert.equal(h.press(1260),false);
 h.wait(5*60000);assert.equal(h.press(1320),true);
 h.journal.firstOath.stage=5;
 assert.equal(h.press(1640),false);assert.equal(h.press(1520),true);
 assert.equal(h.sounds.length,6);
});
test('fighter catches once and can still set down the child after walking back',()=>{
 const h=setup('fighter',2);
 assert.equal(h.press(1640),false);assert.equal(h.press(1520),false);
 for(const dir of [1,-1]){
  h.hero.dir=dir;h.draw();
  assert.deepEqual(h.boy.at(-1),[h.hero.x+dir*26,h.hero.y-40]);
 }
 assert.equal(h.press(1520),false);assert.equal(h.press(1580),false);
 h.wait(3600000);assert.equal(h.press(1640),true);
});
test('partial steps reset on reload, slot swap, hall re-entry or character change',()=>{
 for(const swap of [
  h=>{h.env.mobs=[]},
  h=>{h.env.p=JSON.parse(JSON.stringify(h.env.p))},
  h=>{h.env.activeCharacterSlot++},
  h=>{h.journal.firstOath={...h.journal.firstOath}},
  h=>{h.env.MAPS[0]={...h.env.MAPS[0]}}
 ]){
  const h=setup('fighter',2);
  h.press(1520);assert.equal(h.api.guide('fighter',2).x,1640);
  swap(h);assert.equal(h.press(1640),false);assert.equal(h.api.guide('fighter',2).x,1520);
  assert.equal(h.press(1520),false);assert.equal(h.press(1640),true);
 }
});
test('wrong hall or oath, jumping, dead, loading, promoted and stale steps cannot be credited',()=>{
 const h=setup('archer');
 h.hero.map=1;assert.equal(h.press(935),false);h.hero.map=0;
 h.hero.y=510;assert.equal(h.press(935),false);h.hero.y=574;
 h.hero.hp=0;assert.equal(h.press(935),false);h.hero.hp=1;
 h.env.leafLoading=true;assert.equal(h.press(935),false);h.env.leafLoading=false;
 assert.equal(h.api.touch('fighter',0),false);assert.equal(h.api.touch('archer',1),false);
 h.hero.job='archer';assert.equal(h.press(935),false);h.draw();assert.equal(h.tiles.length,0);
});
test('teacher preview is passive, native-size scenery is reused, current partial action survives preview',()=>{
 const h=setup('fighter',2),{env,api}=h;
 assert.equal(h.press(1520),false);
 const tiles=[];
 const finite=(...a)=>assert.ok(a.every(Number.isFinite));
 const ctx={save(){},restore(){},translate:finite,fillRect:finite,fillText(){},drawImage(img,...args){
  finite(...args);
  if(!img.naturalWidth)assert.deepEqual([img.width,img.height,...args],[288,200,-144,-192]);
 }};
 env.document={createElement(name){
  assert.equal(name,'canvas');const tile={getContext:()=>ctx};tiles.push(tile);return tile;
 }};
 const saved=JSON.stringify(env.p);
 for(const job of Object.keys(paths)){
  for(let i=0;i<4;i++)api.draw(ctx,job,-1,i,true,()=>assert.fail('no preview prompt'));
 }
 assert.equal(tiles.length,9);
 assert.equal(JSON.stringify(env.p),saved);
 assert.equal(api.guide('fighter',2).x,1640);assert.equal(h.press(1640),true);
});

test('the mirror and name card replace only the nearby overhead label during the mage trial',()=>{
 const {api,hero,env}=setup('mage',1),room=env.MAPS[hero.map];
 for(const x of [1260,1580]){
  hero.x=x;
  assert.equal(api.nameOnDisplay(hero,room),true);
  assert.equal(api.nameOnDisplay({...hero,job:'mage'},room),false);
  assert.equal(api.nameOnDisplay(hero,{...room,cityDistrict:'market'}),false);
  assert.equal(api.nameOnDisplay({...hero,y:440},room),false);
 }
 hero.x=935;assert.equal(api.nameOnDisplay(hero,room),false);
});
