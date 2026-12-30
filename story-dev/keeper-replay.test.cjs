'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=name=>fs.readFileSync(__dirname+'/'+name+'.js','utf8');
const lab=read('lab'),late=lab.slice(lab.indexOf('window.LeafLateLab=(()=>'),lab.indexOf('window.LeafGuildLab=(()=>'));
function session(){
 const p={level:35,hp:500,job:'mage',secondJob:'druid',equipment:{weapon:'staff'},coins:0,xp:0,story:{journal:{}}};
 const g=vm.createContext({p,started:true,menuOpen:false,GROUND:574,activeCharacterSlot:0,MAPS:[],mobs:[],cam:0,
  Story:{ids:{},scatter(m,{first}){
   g.loot=first;if(first.length)g.ledger.keepTrophy(g.p,0,g.MAPS[g.p.map].finale.chapter,first[0]);
  }},StoryEvents:{play:async()=> 'complete',active:()=>false},Windhaven:{data:{springs:{}}},
  Image:class{async decode(){}cloneNode(){return new this.constructor()}},cameraForPlayer:()=>0,
  xpToNextLevel:()=>5000,gainXP(n){g.p.xp+=n},spawn:(x,y)=>({x,y,base:y,alive:true}),
  save:()=>true,hud(){},msg(){},loadMap(i){g.p.map=i;g.p.story.place=g.MAPS[i].storyId;g.LeafFinale.enter()}});
 g.window=g;
 for(const file of ['gear/model','gear/ledger','gear/weapon-catalog','gear/first-job-data','gear/first-job-drops',
   'gear/shared-armor','gear/first-job','gear/options','events/last-leaf','events/afterword','events/return-road','events/finale'])
  vm.runInContext(read('dist/'+file),g,{filename:file+'.js'});
 vm.runInContext(late,g);
 g.ledger=vm.runInContext('StoryLedger',g);
 g.ledger.session(p,0);
 const f=g.LeafFinale,l=g.LeafLateLab;
 f.install(g.MAPS,g.Story.ids);assert(f.begin());
 const start=(id,objective=false)=>{const q=l.rows().find(q=>q.id===id);assert(q,id);assert(l.start(q,objective))};
 const rejoin=()=>{g.p=JSON.parse(JSON.stringify(g.p));g.ledger.restore(g.p);g.ledger.session(g.p,0);f.restore();f.enter()};
 const kill=roll=>{
  const m=g.mobs[0];assert(m.alive&&m.finaleBoss);
  vm.runInContext('Math.random=()=>'+roll,g);m.alive=false;f.killed(m);return g.loot.length;
 };
 const talk=async x=>{Object.assign(g.p,{x,y:g.GROUND});assert(f.talk());await new Promise(setImmediate)};
 const book=i=>g.p.story.journal.finale.books[i];
 return {g,book,f,start,rejoin,kill,talk};
}
test('첫 수호자 처치는 보장하며 F8 재연은 재도전 확률을 쓰고 두 번째 보장품은 남기지 않는다',()=>{
 for(const [roll,expected] of [[.35,0],[.349,1]]){
  const {book,start,kill,rejoin,g}=session();
  start('late:0:main:4');assert.equal(kill(.9),1);assert(book(0).keeperDrop);
  assert(g.ledger.collectGear(g.p,0,g.loot[0]));assert(!book(0).keeperDrop);
  start('late:0:main:4');rejoin();
  assert.equal(book(0).labVictories,1);assert.equal(book(0).boss,0);
  assert.equal(kill(roll),expected);assert.equal(book(0).boss,2);assert(!book(0).keeperDrop);
  assert.equal(g.p.xp,1000);
 }
});
test('보고 전 재연은 보고만 지급하고 보고 후 재연은 이미 받은 보상을 다시 안내하지 않는다',async()=>{
 const {book,start,kill,rejoin,g,f,talk}=session();
 const row=()=>f.log()[0];
 start('late:0:main:4');assert.match(row().description,/첫 수호자/);kill(.9);
 start('late:0:main:4');rejoin();assert.doesNotMatch(row().description,/첫 수호자/);
 assert.equal(row().reward.coins,600);assert.equal(row().reward.xp,1000);
 kill(.9);await talk(760);await talk(650);
 assert.equal(book(0).step,6);assert.equal(g.p.coins,600);assert.equal(g.p.xp,2000);
 start('late:0:main:4');rejoin();assert.equal(row().reward,null);assert.match(row().description,/다시 보기/);
 kill(.9);assert.equal(row().reward,null);await talk(760);await talk(650);rejoin();
 assert.equal(g.p.coins,600);assert.equal(g.p.xp,2000);assert.equal(row().reward.coins,600);
 assert.equal(book(1).step,0);
});
test('F8 전갈과 재연은 넘겼던 본편 선택과 나중에 고른 두 번째 대답을 덮어쓰지 않는다',()=>{
 const {book,start,rejoin,g}=session();g.p.level=40;
 start('late:1:main:4');delete book(0).response;
 book(1).afterword={choice:1,step:2,deferred:true};
 start('late:1:afterword',true);rejoin();
 assert.equal(book(0).response,undefined);assert.equal(g.LeafAfterword.info(1).choice,1);assert.equal(g.LeafAfterword.info(1).step,2);
 start('late:0:main:2');start('late:0:main:4');rejoin();
 assert.equal(book(0).response,undefined);
 start('late:1:main:4');assert.equal(g.LeafAfterword.info(1).choice,1);
});
test('중앙 귀환 안내를 지나쳐 다음 마을에 먼저 가도 이전 장 보고 후 다음 의뢰를 받는다',async()=>{
 const {g,start,rejoin,f,kill,talk,book}=session();
 start('late:0:main:4');kill(.9);rejoin();assert.equal(f.guidance()[2],760);
 g.loadMap(g.Story.ids.finale_1_0);await talk(650);assert.equal(book(0).step,5);
 assert.equal(f.guidance()[2],1340);await talk(1340);assert.equal(g.p.map,g.Story.ids.finale_0_0);
 await talk(650);rejoin();assert.equal(f.guidance()[2],1340);await talk(1340);await talk(650);
 assert.equal(book(1).step,1);const q=f.log()[1];assert.equal(q.requestMap,g.Story.ids.finale_1_0);
 assert.equal(q.map,g.Story.ids.finale_1_1);assert.equal(g.p.coins,600);
});
