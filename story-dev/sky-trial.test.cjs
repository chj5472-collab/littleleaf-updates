'use strict';
const test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const root=__dirname;
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
function setup(extra={}){
 const p={map:0,x:285,y:574,dir:1,vy:0,vx:0,coins:100,skills:{rock:1},level:8,story:{id:'try',place:'trial',status:'ready',items:[],count:0,history:{}}};
 const listeners={},noop=()=>{},urls=[],shown=[],draws=[],grad=()=>({addColorStop:noop});
 const output={};let dialog;
 function node(tag){
  const el={classList:{add:noop,remove:noop,toggle:noop},setAttribute:noop,focus:noop,
   children:[],append(...items){this.children.push(...items)},replaceChildren(){this.children=[]},
   showModal(){this.open=true},close(){this.open=false},querySelector:k=>k==='output'?output:node()};
  if(tag==='dialog')dialog=el;
  return el;
 }
 const ctx=new Proxy({createRadialGradient:grad,createLinearGradient:grad,drawImage(img,...args){draws.push([img.src,...args])}},
  {get:(o,k)=>o[k]??noop});
 const w=vm.createContext({Image:class{set src(v){urls.push(v);this.url=v}get src(){return this.url}},
  MAPS:[],WORLD:1650,W:1280,H:720,ctx,p,cam:0,GROUND:574,time:0,started:true,menuOpen:false,activeCharacterSlot:0,custom:{gender:'female',style:2},
  cameraForPlayer:()=>0,spawn:(x)=>({x,y:574,home:x,seed:.23,hurt:0,alive:true}),platforms:[],mobs:[],projectiles:[],floats:[],jobEvents:[],jobFX:[],jobCooldowns:{},action:null,cool:0,skillCool:0,rockCool:0,jumpCool:0,jumpFX:0,
  immune:0,attack:0,diagonalJumpDirection:0,fighterHighJump:false,skillTab:0,keys:new Set(),
  document:{body:node(),createElement:node,querySelector:()=>null},advanceJob:noop,addEventListener:(name,fn)=>{listeners[name]=fn},
  structuredClone,clearHeldInputs:noop,refreshMenus:noop,prepareChangedPlayerArt:noop,$:node,jobSkillIcon:k=>k,trainingStats:()=>({}),playerHitFlashUntil:0,
  matchMedia:()=>({matches:false}),StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false,open(q,mode,next){next()}},StoryRewards:{show:noop},
  StoryActors:{draw:()=>false,sprite:(name,x)=>shown.push([name,x])},round:noop,ellipse:noop,text:noop,drawTravelPortal(x,name){shown.push([name,x])},
  performance:{now:()=>w.time*1000},hud:noop,msg:noop,save:noop,gainXP:noop,xpToNextLevel:()=>400,ElinaHome:{},
  bindings:{talk:'Space',dropThrough:'ArrowDown'},keyName:k=>k==='ArrowDown'?'↓':k,JOB_GATE:121,...extra});
 w.window=w;
 const run=(code,name)=>vm.runInContext(code,w,{filename:name||'trial'});
 for(const n of ['gear/model','gear/ledger','maps/story-field','maps/elina-yard','maps/story-motion-art','maps/wind-forest','maps/sky-trial'])run(read('dist/'+n+'.js'),n);
 run(read('story.js'),'story.js');
 run(read("../overlay/dist/jobs-data.js"),"jobs-data");run(read("../overlay/dist/jobs.js"),"jobs");
 w.maxHP=()=>800;w.maxMP=()=>120;
 const s=run('Story');s.register(w.MAPS);p.map=s.ids.trial;s.arrive();
 const map=w.MAPS[p.map],field=map.leafField;
 function key(code){listeners.keydown({code,type:'keydown',preventDefault:noop,stopImmediatePropagation:noop})}
 function ready(){field.images().forEach((a,i)=>{a.naturalWidth=i?1200:1650})}
 function render(t=0,view=0){
  shown.length=draws.length=0;w.time=t;w.cam=view;
  assert.equal(field.draw(ctx,view,1280,t),true);s.scenery();return draws.slice();
 }
 run(read('dist/events/trial.js'),'events/trial');
 function open(){p.x=400;s.talk();return run('StoryTrial')}
 return {w,p,s,field,map,open,key,urls,shown,draws,ready,render,output,dialog};
}
test('sky terrace uses two local textures, preserves the walkable surface and draws Leon once',()=>{
 const {map,field,w,urls,ready,render,shown}=setup();
 assert.equal(map.music,'skyTrial');assert.equal(map.width,1650);assert.equal(map.platforms.length,0);
 assert.equal(urls.length,0);assert.equal(field.draw(w.ctx,0,1280,0),false);
 ready();assert.equal(field.images(),field.images());
 assert.deepEqual(urls,['terrace','spirits'].map(id=>'assets/story/sky-trial/'+id+'.webp'));
 const [bg,atlas]=urls.map(f=>fs.readFileSync(path.join(root,'dist',f)));
 assert.deepEqual([bg.readUInt16LE(26),bg.readUInt16LE(28)],[1650,720]);
 const size=atlas.readUInt32LE(21);assert.equal(atlas.toString('ascii',12,16),'VP8L');
 assert.deepEqual([(size&16383)+1,((size>>>14)&16383)+1],[1200,496]);
 const start=render();
 assert.deepEqual(shown,[['레온',480]]);
 assert.deepEqual(start.filter(r=>r[3]===192).map(r=>r[1]),[0,192,384,576]);
 assert.deepEqual(render(0,370).slice(0,2).map(r=>r.slice(1,5)),[[283,0,1280,484],[370,484,1280,236]]);
 assert.equal(w.mobs.length,0);
});
test('the actual four trial choices light only their own guardian and floor seal',()=>{
 const {p,w,s,open,key,ready,render,shown,output,dialog}=setup();ready();render();
 const trial=open();assert.ok(trial.active());
 const original=structuredClone(p);
 let count=0;
 for(const [i,job] of ['warrior','mage','archer','fighter'].entries()){
  key('Digit'+(i+1));assert.equal(w.p.job,job);assert.equal(w.activeCharacterSlot,null);
  assert.deepEqual([w.p.level,w.p.x,w.p.y],[16,510,574]);
  const xs=i===0||i===3?[593,712,831]:[840,959,1078];
  assert.deepEqual(Array.from(w.mobs,m=>m.x),xs);
  for(const m of w.mobs)assert.ok(m.trialTarget&&m.y===574&&m.touch===0&&m.xp===0&&m.hp===1000000);
  const pose=render(i*3);
  const seals=pose.filter(r=>r[2]===256);
  assert.equal(seals.length,4);assert.ok(seals.every(r=>r[1]===240*i));
  assert.deepEqual(shown,[]);assert.equal(s.exit(),undefined);
  trial.contact();count++;assert.ok(output.textContent.endsWith(count+"/4"));
  w.p.x=638;key('KeyR');assert.equal(w.p.x,510);assert.equal(w.p.job,job);
  assert.deepEqual(p,original);
 }
 assert.equal(count,4);
 key('Escape');assert.equal(w.p,p);assert.deepEqual(p,original);
 assert.equal(w.activeCharacterSlot,0);assert.equal(w.mobs.length,0);
 assert.ok(render(17).filter(r=>r[2]===256).every(r=>r[1]===960));
 assert.deepEqual(shown,[['레온',480]]);
 s.talk();assert.ok(trial.active());key('Enter');
 assert.ok(dialog.open&&trial.active());assert.notEqual(w.p,p);
 const finish=dialog.children.at(-1).children.at(-1);
 assert.match(finish.textContent,/수련 마치기/);finish.onclick();
 assert.ok(!dialog.open&&!trial.active());
 assert.equal(w.p,p);assert.equal(p.story.id,'watch');assert.equal(w.mobs.length,0);
 assert.equal(s.exit(),s.ids.mushroom);assert.equal(s.portalX(),1500);
 render(18,370);assert.deepEqual(shown,[['햇살 버섯숲',1500]]);
});
test('wisp art is isolated to training targets and never changes hit or reward state',()=>{
 const {w,open,field,ready,draws}=setup();ready();open();
 const m=w.mobs[0],cells=new Set();
 function show(t){
  draws.length=0;const before={...m};
  assert.equal(field.slime(w.ctx,m,t,0,1280),true);
  assert.deepEqual({...m},before);assert.equal(draws.length,1);
  const [,x,y,width,height]=draws[0];
  assert.deepEqual([width,height],[96,96]);cells.add((x-768)/96+y/96*3);
 }
 for(let i=0;i<90;i++)show(i/30);
 for(m.hurt of [.32,.20,.08])show(4);
 assert.deepEqual([...cells].sort(),[0,1,2,3,4,5]);
 draws.length=0;assert.equal(field.slime(w.ctx,m,5,800,1280),true);
 assert.equal(field.slime(w.ctx,{...m,trialTarget:false},5,0,1280),false);assert.equal(draws.length,0);
});
test('reduced motion holds the ring and hover but preserves class choice and impact feedback',()=>{
 const {open,w,field,key,draws,ready,render}=setup({matchMedia:()=>({matches:true})});
 ready();open();key('Digit3');
 const first=render(1);assert.deepEqual(render(3.6),first);
 const m=w.mobs[0],show=t=>{draws.length=0;field.slime(w.ctx,m,t,0,1280);return draws.slice()};
 const idle=show(0);assert.deepEqual(show(1.54),idle);
 m.hurt=.32;assert.notDeepEqual(show(1.54),idle);
 key('Digit4');assert.notDeepEqual(render(4),first);
});
test('sky trial uses independent 64-second music and 24-second wind loops',()=>{
 for(const [file,seconds] of [['music/four-petals',64],['story/sky-trial/wind',24]]){
  const b=fs.readFileSync(path.join(root,'dist/assets',file+'.ogg')),end=b.lastIndexOf('OggS');
  assert.ok(end>0);assert.equal(b[end+5]&4,4);
  assert.equal(b.readBigUInt64LE(end+6),BigInt(seconds*32000));
 }
 const rules=JSON.parse(read('rules.json')).map(r=>r[2]).join('\n');
 assert.match(rules,/maps\/wind-forest.js.+maps\/sky-trial.js/);
 assert.match(rules,/SkyTrial\.ambience\(ctx,effects,theme==='skyTrial'.+!document.hidden&&prefs.effects>0/);
 assert.match(rules,/four-petals\.ogg',loopEnd:64/);
});
test('the hall and ridge load only their own floor and the shared guardian atlas',()=>{
 const {w,s,urls,draws}=setup();
 w.MAPS[w.JOB_GATE]={};s.installPaths(w.MAPS);
 const hall=w.MAPS[w.JOB_GATE],ridge=w.MAPS[s.ids.ridge];
 assert.deepEqual(urls,[]);
 assert.equal(hall.leafField.draw(w.ctx,0,1280,1),false);
 for(const [map,key,width] of [[hall,'hall',1510],[ridge,'ridge',1280]]){
  const field=map.leafField,images=field.images();
  assert.equal(field.images(),images);assert.equal(map.width,width);
  assert.equal(images.length,2);assert.equal(images[0].src,'assets/story/sky-trial/'+key+'.webp');
  const b=fs.readFileSync(path.join(root,'dist',images[0].src));
  const size=b.toString('ascii',12,16)==='VP8L'
   ?[1+(b.readUInt32LE(21)&0x3fff),1+((b.readUInt32LE(21)>>>14)&0x3fff)]
   :[b.readUInt16LE(26),b.readUInt16LE(28)];
  assert.deepEqual(size,[width,720]);
  images[0].naturalWidth=width;images[1].naturalWidth=1200;
  for(const x of [0,width-1280]){
   draws.length=0;assert(field.draw(w.ctx,x,1280,1));
   assert.deepEqual(draws[0].slice(1),[x,0,1280,720,0,0,1280,720]);
   assert.equal(draws.filter(r=>r[0]===images[0].src).length,1);
   assert.deepEqual(draws.filter(r=>r[3]===192).map(r=>r[5]+96+x),map===hall?[290,580,870,1160]:[]);
  }
 }
 assert.equal(hall.leafField.images()[1],ridge.leafField.images()[1]);
 assert.deepEqual(urls,['sky-trial/hall','sky-trial/spirits','motions/village','sky-trial/ridge'].map(k=>'assets/story/'+k+'.webp'));
 assert.equal(ridge.leonX,350);
});
test('hall light matches the interaction boundaries and follows the job during practice',()=>{
 const {w,p,s,draws,key}=setup();
 w.MAPS[w.JOB_GATE]={};s.installPaths(w.MAPS);p.level=10;p.map=w.JOB_GATE;
 const field=w.MAPS[p.map].leafField;
 field.images().forEach((image,i)=>{image.naturalWidth=i?1200:1510});
 const wheels=()=>{
  draws.length=0;assert(field.draw(w.ctx,0,1280,2));
  return draws.filter(r=>r[2]===256).map(r=>r[1]/240);
 };
 const trial=vm.runInContext('StoryTrial',w);
 for(const [i,x] of [290,580,870,1160].entries()){
  for(const delta of [-123,-122,0,122,123]){
   p.x=x+delta;
   assert.deepEqual(wheels(),Math.abs(delta)<=122?[i,i]:[]);
  }
  p.x=x;p.y=554;assert.deepEqual(wheels(),[]);
  p.y=555;assert.deepEqual(wheels(),[i,i]);p.y=574;
  trial.interact(x);assert(trial.active());
  assert.deepEqual(wheels(),[i,i,i,i]);
  assert.equal(w.p.x,510);key('Escape');assert.equal(w.p,p);assert(!trial.active());
 }
 p.job='warrior';assert.deepEqual(wheels(),[]);
});
