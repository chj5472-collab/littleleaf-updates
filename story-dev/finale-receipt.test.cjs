'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function game(){
 const p={level:59,xp:8449.5,job:'warrior',secondJob:'darkKnight',coins:0,hp:500,story:{journal:{}}};
 const g=vm.createContext({p,mobs:[],MAPS:[],GROUND:574,activeCharacterSlot:0,started:true,menuOpen:null,
  Story:{ids:{},scatter(){}},Windhaven:{data:{springs:{}}},StoryEvents:{active:()=>false,play:async()=> 'complete'},
  hud(){},msg(){},save(){return true},xpToNextLevel:n=>3200+175*(n-29),
  gainXP(n){
   const actor=g.p;if(actor.level>=60)return;
   actor.xp+=n;if(actor.xp>=g.xpToNextLevel(59)){actor.level=60;actor.xp=0}
   g.save();
  },
  spawn:(x,y)=>({x,y,home:x,base:y,alive:true}),
  loadMap(index){g.p.map=index;g.p.story.place=g.MAPS[index].storyId;g.LeafFinale.enter()}});
 g.window=g;
 for(const name of ['last-leaf','finale'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+name+'.js','utf8'),g);
 const api=g.LeafFinale;api.install(g.MAPS,g.Story.ids);assert(api.begin());
 const s=p.story.journal.finale;s.chapter=5;
 s.books=Array.from({length:6},(_,c)=>({step:c===5?4:6,clues:[0,1,2],patrols:true,boss:c<5?1:0,posted:c<5,seals:[0,1,2]}));
 const go=(c,k)=>g.loadMap(g.Story.ids['finale_'+c+'_'+k]);
 const rejoin=()=>{g.p=JSON.parse(JSON.stringify(g.p));g.p.map=0;api.restore();api.enter()};
 const talk=async x=>{Object.assign(g.p,{x,y:574});assert(api.talk());await new Promise(setImmediate)};
 return {g,api,s,go,rejoin,talk};
}
test('Lv.59 주민 보고가 마지막 0.5 EXP를 채운 뒤에도 실제 지급량과 보스 입장을 재접속 후 유지한다',async()=>{
 const {g,api,go,rejoin,talk}=game();
 const post=()=>api.extras().find(r=>r.id==='lastleaf:post:5');
 go(5,4);assert.equal(g.mobs.length,0);
 go(5,0);assert.equal(post().reward.xp,.5);await talk(850);
 assert.equal(g.p.level,60);assert.equal(g.p.coins,900);assert(post().claimed);
 assert.equal(post().reward.xp,.5);
 rejoin();assert.equal(post().reward.xp,.5);await talk(850);assert.equal(g.p.coins,900);
 assert.equal(api.log().at(-1).objectives[0].kind,'kill');
 go(5,4);assert(g.mobs[0].finaleBoss);rejoin();assert(g.mobs[0].finaleBoss);
 const boss=g.mobs[0];boss.alive=false;api.killed(boss);
 rejoin();assert.equal(g.mobs.length,0);assert.equal(api.log().at(-1).status,'ready');
 await talk(760);await talk(650);rejoin();
 assert(g.p.story.journal.finale.ended);assert.equal(g.p.coins,2500);
 assert.equal(post().reward.xp,.5);assert.equal(api.log().at(-1).reward.xp,0);
});
test('Lv.59 원정 보고의 지급 상한과 60레벨 직전 수호자 처치 후 예상 보고 보상',async()=>{
 const {g,api,s,go,rejoin,talk}=game();
 s.books.length=5;s.chapter=4;go(4,0);
 const a=s.books[4];a.step=4;a.boss=0;
 assert.match(api.log().at(-1).description,/첫 수호자 처치 시 0\.5 EXP/);
 assert.equal(api.log().at(-1).reward.xp,0);
 a.step=5;a.boss=1;
 assert.equal(api.log().at(-1).reward.xp,.5);await talk(650);
 assert.equal(g.p.level,60);assert.equal(g.p.coins,1400);rejoin();
 assert.equal(api.log()[4].reward.xp,.5);assert.equal(api.log().at(-1).id,'lastleaf:5');
});
