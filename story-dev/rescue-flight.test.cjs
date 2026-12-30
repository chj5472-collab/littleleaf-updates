'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');

function field(chapter,stage=3,report=false){
 const book={step:stage,patrols:true,first:0,last:0,clues:[],boss:0};
 if(report)book.rescue={3:{v:1,step:5,ready:false,points:0}};
 const arc={version:1,chapter,books:[],ended:false};arc.books[chapter]=book;
 const c={MAPS:[],GROUND:574,W:5000,mobs:[],started:true,activeCharacterSlot:0,immune:0,time:0,menuOpen:null,
  p:{job:'warrior',secondJob:'darkKnight',level:30+chapter*5+stage,hp:1,x:390,y:574,xp:0,mp:30,story:{journal:{finale:arc}}},
  spawn:(x,y)=>({x,y,base:y,home:x,seed:0,alive:true,stun:0}),xpToNextLevel:()=>5000,gainXP(n){c.p.xp+=n},
  Windhaven:{data:{springs:{}}},StoryCamera:{left:()=>0},leafSound:{play(){}},
  Story:{ids:{},control:()=> 'F',npcName(g,label,x,y){if(label==='★')c.star={x,y}}},
  StoryEvents:{active:()=>false,play:async()=>c.result||'complete'},
  save:()=>!c.full,msg(){},hud(){},Image:class{naturalWidth=768},
  ctx:{save(){},restore(){},scale(){},translate(x,y){c.y=y},drawImage(){}},
  drawFireballBurn(){},drawMobHealth(m,height){c.bar=height}};
 c.window=c;vm.createContext(c);
 for(const id of ['last-leaf','memory-groves','field-rescue','finale']){
  const file=__dirname+'/dist/events/'+id+'.js';
  vm.runInContext(fs.readFileSync(file,'utf8'),c,{filename:file});
 }
 const f=c.LeafFinale;f.install(c.MAPS,c.Story.ids);
 c.p.map=c.Story.ids['finale_'+chapter+'_'+stage];
 const map=c.MAPS[c.p.map];c.WORLD=map.width;c.platforms=map.platforms;c.p.story.place=map.storyId;
 if(report)c.p.x=map.width-390;
 f.enter();
 const speak=async()=>{assert(f.talk());assert(!f.talk());await new Promise(resolve=>setImmediate(resolve))};
 return {c,f,book,speak,map};
}

test('세 비행종의 체력바와 피난길 별표는 가장 높이 뜬 프레임에서도 같은 높이를 유지한다',async()=>{
 for(const [chapter,stage] of [[1,2],[2,3],[5,3]]){
  const {c,f}=field(chapter,stage);
  for(const elite of [false,true]){
   const m=c.mobs.find(m=>m.elite===elite);assert.equal(m.role,'fly');
   for(const [time,lift] of [[Math.PI/6,21],[Math.PI/2,5]]){
    c.time=time;f.drawEnemy(m);
    assert.equal(c.y,m.base-lift);assert.equal(c.bar,elite?144:119);
   }
  }
  if(stage!==3)continue;
  assert(f.talk());await new Promise(resolve=>setImmediate(resolve));
  c.LeafFieldRescue.focus(c.ctx);
  const target=c.mobs.find(m=>m.x===c.star.x&&m.base===c.LeafFieldRescue.marker(c.MAPS[c.p.map]).y);
  for(const [cardStacks,darkMarks,gap] of [[0,0,33],[1,0,59],[0,1,64]]){
   Object.assign(target,{darkMarks,cardStacks});f.drawEnemy(target);
   c.star=null;c.LeafFieldRescue.focus(c.ctx);
   assert.equal(c.star.y,target.y-c.bar-gap);
  }
 }
});

test('입구와 출구 모두 대화 중 예고된 돌진을 막고 보호가 끝나면 다시 피격된다',async()=>{
 for(const chapter of [2,5])for(const report of [false,true]){
  const {c,f,book,speak}=field(chapter,3,report);
  const m=c.mobs.find(m=>m.y===c.GROUND&&Math.abs(m.x-c.p.x)===170);
  const warn=()=>{
   m.x=m.home;m.cd=0;assert(!f.strike(m,.01));assert.equal(m.warn.k,1);
   assert(f.warningHit(m.warn,c.p.x,c.p.y));
  };
  warn();await speak();
  assert.equal(c.immune,1.2);assert.equal(book.rescue[3].points,report?30:0);
  c.immune-=.96;assert(!f.strike(m,.96));
  assert(!f.talk());assert(c.immune>0&&c.immune<.25);
  c.immune=0;warn();assert(f.strike(m,.96));
  f.enter();assert.equal(c.immune,0);assert(!f.talk());
 }
});

test('취소·사망·저장 실패에는 보호가 없고, 긴 보호는 줄이지 않으며 현장 작업으로 갱신하지 않는다',async()=>{
 for(const report of [false,true]){
  const {c,f,book,speak,map}=field(2,3,report),before=JSON.stringify(book);
  c.result='cancel';await speak();assert.equal(c.immune,0);
  c.result='complete';const interrupted=speak();c.p.hp=0;await interrupted;assert.equal(c.immune,0);
  c.p.hp=1;c.full=true;await speak();assert.equal(c.immune,0);
  assert.equal(JSON.stringify(book),before);
  c.full=false;c.immune=3;await speak();assert.equal(c.immune,3);
  if(report)continue;
  c.immune=0;
  const pin=c.LeafFieldRescue.marker(map);
  Object.assign(c.p,{x:pin.x,y:pin.y});
  assert(f.talk());assert.equal(c.immune,0);
  c.LeafFieldRescue.focus(c.ctx);
  const m=c.mobs.find(m=>m.x===c.star.x&&m.y===pin.y);
  m.alive=false;m.paid=true;c.LeafFieldRescue.hit(m);
  assert(book.rescue[3].ready);assert(f.talk());
  assert.equal(book.rescue[3].step,1);assert.equal(c.immune,0);
 }
});
