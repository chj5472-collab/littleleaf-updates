'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function world(expanded=false,withAudio=false){
 const noop=()=>{};
 const c=vm.createContext({started:true,characterCreated:true,secondJobTestVisit:null,activeCharacterSlot:0,menuOpen:false,W:1280,H:720,GROUND:574,WORLD:2050,cam:0,
  MAPS:[{},...['mage','warrior','archer','fighter'].map(job=>({room:true,job,width:1920}))],JOB_GATE:0,ROUTES:{mage:1,warrior:2,archer:3,fighter:4},mobs:[],ElinaHome:{},SkyTrial:{enter(){}},WindhavenArt:{},
  CustomEvent:class{},dispatchEvent:noop,Image:class{},performance,bindings:{},keyName:x=>x,StoryEvents:{active:()=>false},StoryTrial:{active:()=>false},
  StoryDialogue:{active:()=>false,open(q,mode,finish){finish()}},StoryRewards:{show:noop},StoryMotionArt:{prepareActor:noop},
  p:{level:5,coins:0,x:300,y:574,xp:0,hp:100,mp:100,skills:{rock:1},story:{id:'rage',status:'ready',count:0,place:'ruins',items:['검은 잎'],history:{ash:{}}}},
  save:noop,hud:noop,msg:noop,cameraForPlayer:()=>0,maxHP:()=>100,maxMP:()=>100,spentStats:()=>0,
  spawn:(x,y=574)=>({x,y,home:x,base:y,alive:true}),xpToNextLevel:l=>50*l,
  gainXP(n){const p=c.p;p.xp+=n;while(p.xp>=50*p.level){p.xp-=50*p.level;p.level++}}
 });
 c.window=c;
 for(const path of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard','dist/maps/windhaven-data','dist/maps/windhaven','story','dist/events/quest-log','dist/events/consumables','dist/events/springs','dist/events/windhaven-quests','dist/events/chapter','dist/events/achievements','dist/events/perfect'])
  vm.runInContext(fs.readFileSync(__dirname+'/'+path+'.js','utf8'),c,{filename:path});
 if(expanded)for(const file of ['wind-forest','leon-training','sun-mushroom','star-crystal','highland-routes','highlands'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c,{filename:file});
 if(withAudio)for(const file of ['starflower-grove','campfire','crystal-heart'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/'+file+'.js','utf8'),c);
 const s=vm.runInContext('Story',c);
 s.register(c.MAPS);s.installPaths(c.MAPS);
 c.loadMap=(i,right=false)=>{c.p.map=i;c.WORLD=c.MAPS[i].width;c.p.x=right?c.WORLD-210:220;c.p.y=574;s.arrive()};
 return {s,c,L:c.LeafChapter};
}
function dialogue(c){
 const noop=()=>{},nodes=new Map();
 function node(key){
  if(!nodes.has(key))nodes.set(key,{setAttribute:noop,append:noop,focus:noop,animate:noop,showModal:noop,
   close:noop,querySelector:node,children:[],style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop}});
  return nodes.get(key);
 }
 let press;
 Object.assign(c,{custom:{name:'모험가'},leafSound:{play:noop},clearHeldInputs:noop,setTimeout:noop,clearTimeout:noop,
  addEventListener:(event,fn)=>{if(event==='keydown')press=fn},
  document:{body:node('body'),createElement:node,getElementById:node}});
 node('.ld-choices').children=[node('accept'),node('later')];
 const box=vm.runInContext(fs.readFileSync(__dirname+'/dist/dialogue/dialogue.js','utf8')+';StoryDialogue',c);
 delete c.addEventListener;
 return {box,node,key:(code='Space')=>press({code,stopImmediatePropagation:noop,preventDefault:noop})};
}
function installPortal(c){
 let src=fs.readFileSync((process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist')+'/game.js','utf8');
 for(const [file,from,to] of require('./rules.json'))if(file==='game.js'){
  assert.equal(src.split(from).length,2);src=src.replace(from,()=>to);
 }
 for(const name of ['previousMapIndex','travelPortal']){
  const i=src.indexOf('function '+name+'(');assert(i>=0);
  vm.runInContext(src.slice(i,src.indexOf('\n}',i)+2),c);
 }
}
test('forest entry waits for loading, opens the original monologue automatically and never needs a self-report',()=>{
 for(const chapter of [false,true]){
  const {s,c,L}=world(chapter),p=c.p,{box,node,key}=dialogue(c);
  installPortal(c);if(chapter)s.restore();
  c.loadMap(s.ids.ruins);L.tick();assert(!box.active());
  c.leafLoading=true;c.loadMap(s.ids.wind);L.tick();assert(!box.active());
  c.leafLoading=false;L.tick();assert(box.active());key();
  assert.equal(node('#ld-line').textContent,'…또 한 마리.');
  assert.equal(node('#ld-name').textContent,'모험가');
  assert.equal(s.soloLabel(),'');assert.equal(s.marker(),null);
  if(chapter){for(let i=0;i<5;i++)key()}else key('Escape');
  assert(!box.active());assert.equal(p.story.id,'rescue');assert.equal(p.story.actorCue,'rescue');
  assert.equal(c.mobs.length,0);assert(!L.open({to:'windhaven'}));
  c.loadMap(s.ids.wind);L.tick();assert(!box.active());
  c.action=null;c.StoryEvents.play=steps=>({then:finish=>finish('complete')});
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/actors.js','utf8')+';StoryActors.tick()',c);
  assert(box.active());key();assert.equal(node('#ld-name').textContent,'레온');
  assert.match(node('#ld-line').textContent,/뒤꿈치/);
  for(let i=0;i<50&&node('.ld-choices').hidden;i++)key();
  assert.equal(node('.ld-choices').hidden,false);
  assert.equal(node('.ld-brief').querySelector('strong').textContent,'레온의 첫 수련');
  key();assert(!box.active());assert.equal(L.current().status,'active');
  assert.equal(p.xp,65);const cap=c.mobs.length;assert(cap>1);
  for(let i=0;i<30;i++){
   if(i===14){Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map)}
   const [m,other]=c.mobs;
   m.alive=false;s.killed(m,'basic');s.killed(m,'basic');
   assert.equal(c.mobs.length,cap-1);L.respawn(14);assert.equal(c.mobs.length,cap);assert(c.mobs.includes(other));
   assert.equal(L.current().objectives[0].count,i+1);assert(!L.open({to:'windhaven'}));
  }
  assert.equal(L.current().status,'ready');assert.equal(p.xp,177.5);
  const extra=c.mobs[0];extra.alive=false;s.killed(extra,'rock');L.respawn(14);
  assert.equal(L.current().objectives[0].count,30);
  const survivors=c.mobs.slice();
  if(chapter){p.level=7;p.xp=340}
  const before=p.xp,level=p.level,expected=Math.round(c.xpToNextLevel(level)*0.3);
  let finishExit,actor;
  c.StoryEvents.play=steps=>({then:finish=>{finishExit=finish;actor=steps.find(x=>x.type==='actor')}});
  p.x=L.marker();p.y=574;s.talk();assert(box.active());key();key();key();
  assert.match(node('#ld-line').textContent,/바람결 마을/);assert(!L.open({to:'windhaven'}));
  key();assert(!box.active());assert.equal(p.story.status,'done');
  assert.equal(p.story.history['windhaven:03'].xp,expected);
  assert.equal(p.xp,(before+expected)%c.xpToNextLevel(level));
  assert.equal(L.current(),null);assert(!L.on());assert(!L.talk('leon'));
  assert(!L.open({to:'windhaven'}));assert.equal(c.LeafQuestLog.snapshot().tracked.length,0);
  const frames=[];
  c.ctx={save(){},restore(){},globalAlpha:1};c.ellipse=()=>{};
  c.StoryMotionArt.actor=(ctx,name,x,y,dir,speed,d)=>{frames.push({name,x,dir,speed,d});return true};
  for(const t of [0,.3,.55]){actor.update(t);vm.runInContext('StoryActors.draw()',c)}
  assert(frames.length>=2&&frames.every(f=>f.dir===1&&f.speed>0&&f.name==='레온'));
  assert(frames[1].x>frames[0].x&&frames[1].d>frames[0].d);
  actor.update(1);finishExit('complete');assert.equal(s.marker(),null);
  assert(survivors.every(m=>c.mobs.includes(m)));assert.equal(c.mobs.length,cap);
  assert.equal(s.exit(),s.ids.windhaven);assert.equal(p.map,s.ids.wind);
  const after=c.mobs[0];after.alive=false;s.killed(after,'basic');L.respawn(14);assert.equal(c.mobs.length,cap);
  const xp=p.xp;Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map);
  assert.equal(p.xp,xp);assert.equal(c.mobs.length,cap);assert.equal(s.marker(),null);
  p.x=s.portalX();assert(p.x>c.WORLD-200);p.y=500;assert(!c.travelPortal());p.y=574;assert(c.travelPortal());
  assert.equal(p.map,s.ids.windhaven);assert.equal(p.x,220);
  assert(!L.open({to:'training'}));assert.equal(c.mobs.length,0);
  assert.equal(c.MAPS[p.map].npcs.length,5);assert.equal(c.MAPS[p.map].shops.length,4);
  s.restore();assert.equal(p.map,s.ids.windhaven);
  L.tick();assert(box.active());key();assert.match(node('#ld-line').textContent,/생명의 샘/);
  for(let i=0;i<10&&box.active();i++)key();
  assert.equal(L.current().objectives[0].kind,'spring');assert.equal(p.xp,xp);
  for(const shop of c.MAPS[p.map].shops){
   p.x=shop.x;assert.equal(s.shopAt()?.target,shop.target);
  }
  p.x=150;assert(c.travelPortal());assert.equal(p.map,s.ids.wind);assert.equal(c.mobs.length,cap);assert.equal(s.marker(),null);
 }
});
test('retired quests stop without touching job, skills, inventory or rewards',()=>{
 for(const job of ['warrior','mage','fighter','archer']){
  const {s,c,L}=world(),p=c.p;
  Object.assign(p,{job,secondJob:job?'advanced':null,level:32,coins:983,skills:{strike:5},gear:{bag:[1]},map:job?1:s.ids.windhaven});
  Object.assign(p.story,{chapter:1,id:job?'gate':'patrol',place:'windhaven',journal:{windhaven:{version:1,index:job?24:2,history:[],items:{},active:{counts:[13]}}}});
  s.restore();assert.equal(L.current(),null);assert.equal(p.story.status,'done');assert.equal(p.map,s.ids.windhaven);
  assert.equal(p.job,job);assert.equal(p.secondJob,job?'advanced':null);assert.equal(p.level,32);
  assert.equal(p.coins,983);assert.equal(p.skills.strike,5);assert.equal(p.gear.bag[0],1);
 }
});
test('ash report switches route once and blocks premature exits',()=>{
 const {c,s,L}=world();
 const a=c.p.story;
 Object.assign(a,{id:'ash',status:'active',count:1,items:[],history:{}});
 c.p.level=4;c.loadMap(s.ids.ruins);s.complete();
 assert.equal(L.number(),1);assert.equal(L.on(),true);assert.equal(s.exit(),s.ids.wind);
 for(const to of ['training','camp','mushroom','cave','trial','hall','windhaven'])assert.equal(L.open({to}),false);
});

test('old patrol progress resumes in the forest',()=>{
 const {s,c,L}=world(),p=c.p;
 Object.assign(p.story,{chapter:1,id:'patrol',status:'active',journal:{windhaven:{version:1,index:2,history:[],items:{},active:{counts:[13]}}}});
 s.restore();c.loadMap(p.map);assert.equal(p.map,s.ids.wind);
 assert.equal(L.current().objectives[0].count,13);assert(c.mobs.length>0);
});
test('all forest gates stay closed after the first meeting even when standing at the portal',()=>{
 const {c,s,L}=world(true),p=c.p;
 Object.assign(p.story,{id:'rescue',status:'done',place:'wind'});
 s.restore();c.loadMap(s.ids.wind);
 for(const e of c.MAPS[p.map].fieldLinks){
  p.x=e.x;p.y=e.y;
  assert(!L.open(e));assert(!L.cross(e.from,e.to));assert(!L.portal());
  assert.equal(s.exit(),undefined);assert.equal(s.target(),null);
 }
});
