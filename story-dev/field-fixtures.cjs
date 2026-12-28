const fs=require('node:fs'),vm=require('node:vm');
function webp(b){
 if(b.toString('ascii',8,12)!=='WEBP')throw Error('Expected WebP');
 switch(b.toString('ascii',12,16)){
 case 'VP8X': return [1+b.readUIntLE(24,3),1+b.readUIntLE(27,3),Number(!!(b[20]&16))];
 case 'VP8L': {const bits=b.readUInt32LE(21);return [1+(bits&16383),1+((bits>>>14)&16383),(bits>>>28)&1]}
 case 'VP8 ': return [b.readUInt16LE(26)&16383,b.readUInt16LE(28)&16383,0];
 default: throw Error('Expected encoded frame');
 }
}
function world(expanded=false,withAudio=false){
 const noop=()=>{};
 const c=vm.createContext({started:true,characterCreated:true,secondJobTestVisit:null,activeCharacterSlot:0,menuOpen:false,W:1280,H:720,GROUND:574,WORLD:2050,cam:0,
  MAPS:[{},...['mage','warrior','archer','fighter'].map(job=>({room:true,job,width:1920}))],JOB_GATE:0,ROUTES:{mage:1,warrior:2,archer:3,fighter:4},mobs:[],ElinaHome:{},SkyTrial:{enter(){}},WindhavenArt:{},
  CustomEvent:class{},dispatchEvent:noop,Image:class{},performance,bindings:{},keyName:x=>x,StoryEvents:{active:()=>false},StoryTrial:{active:()=>false},
  StoryDialogue:{active:()=>false,open(q,mode,finish){finish()}},StoryRewards:{show:noop},StoryMotionArt:{prepareActor:noop},
  p:{level:5,coins:0,x:300,y:574,xp:0,hp:100,mp:100,skills:{rock:1},story:{id:'rage',status:'ready',count:0,place:'ruins',items:['검은 잎'],history:{ash:{}}}},
  save:noop,hud:noop,msg:noop,cameraForPlayer:()=>0,maxHP:()=>100,maxMP:()=>100,spentStats:()=>0,
  spawn:(x,y=574)=>({x,y,home:x,base:y,alive:true}),xpToNextLevel:l=>l===10?750:50*l,
  gainXP(n){const p=c.p;p.xp+=n;while(p.xp>=c.xpToNextLevel(p.level)){p.xp-=c.xpToNextLevel(p.level);p.level++}}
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
function expedition(){
 const {s,c,L}=world(true),p=c.p,api=c.LeafWindhaven;
 Object.assign(c,{initializeStats(){},restoreCharacterQuickbar(){},StoryActors:{tick(){}},StoryRaid:{tick(){}}});
 for(const name of ['maps/terrain-traversal','maps/ascent','maps/ascent-hunt','events/crystal'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+name+'.js','utf8'),c);
 vm.runInContext('AscentFields.install(MAPS,Story.ids)',c);
 function reload(){Object.assign(p,JSON.parse(JSON.stringify(p)));s.restore();c.loadMap(p.map)}
 c.s=s;return {s,c,L,p,api,reload};
}
module.exports={world,expedition,webp};
function checkTraining(stage,cap,total,stats,method='basic'){
 const assert=require('node:assert/strict');
 const {s,c,p,L,reload}=expedition(),id='windhaven:training-'+stage;
 s.jump(id);p.x=s.marker();s.talk();const q=L.current();
 assert.equal(q.status,'active');assert.equal(q.objectives[0].total,total);
 c.loadMap(s.ids[q.objectives[0].mapId]);
 const map=c.MAPS[p.map],budget=c.xpToNextLevel(stats[3])*.45;
 for(let i=0;i<total;i++){
  assert.notEqual(s.exit(),s.ids.cave);assert.equal(c.mobs.length,cap);
  const m=c.mobs[0];assert.deepEqual([m.monsterId,m.hp,m.touch,m.level],stats);
  if(m.base!==574)assert.ok(map.platforms.some(b=>b.y===m.base&&b.x<m.home&&m.home<b.x+b.w));
  assert.equal(new Set(c.mobs.map(a=>a.home+'/'+a.base)).size,cap);
  const before=p.coins;m.alive=false;s.killed(m,method);
  assert.equal(p.coins,before);p.x=m.x;p.y=m.base;s.pickup();s.collectField(.7);
  const paid=p.coins;assert(paid-before>=2&&paid-before<=4);
  s.killed(m,method);assert.equal(p.coins,paid);
  assert.equal(p.story.xpKills[id],(i+1)%total);
  assert.equal(L.current().objectives[0].count,i+1);
  assert.equal(p.xp,Math.floor(2*budget*(i+1)/total)/2);
  assert.equal(c.mobs.length,cap-1);L.respawn(14);
  if(i===18)reload();
 }
 assert.equal(c.mobs.length,cap);assert.equal(L.current().status,'ready');
 c.loadMap(s.ids[q.reportMapId]);p.x=s.marker();s.talk();
 assert.equal(p.story.history[id].xp,Math.round(c.xpToNextLevel(stats[3])*.3));
 assert.equal(p.xp,budget+p.story.history[id].xp);
 return L.current().id;
}
module.exports.checkTraining=checkTraining;
