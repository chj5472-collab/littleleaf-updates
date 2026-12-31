'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const routes={
 warrior:{darkKnight:'대검',bladeDancer:'두 칼끝',paladin:'방패'},
 mage:{elementalMaster:'서리',druid:'물풀',scholar:'별자리',yokai:'여우'},
 archer:{shadowArcher:'그림자',heavyArcher:'장궁',mechanic:'기계팔'},
 fighter:{qigong:'기운',wildcard:'카드',breaker:'철장갑'}
};
function game(job,secondJob){
 let lines=[];
 const g=vm.createContext({started:true,activeCharacterSlot:0,menuOpen:false,GROUND:574,MAPS:[],mobs:[],
  Windhaven:{data:{springs:{}}},Story:{ids:{}},StoryEvents:{active:()=>false,play:async steps=>{
   lines=steps.flatMap(s=>s.lines||[]);return 'complete';
  }},
  p:{level:30,job,secondJob,jobSkills:{},coins:0,xp:0,hp:350,story:{journal:{}}},
  xpToNextLevel:()=>5000,gainXP(n){g.p.xp+=n},save(){},msg(){},hud(){},
  loadMap(i){g.p.map=i;g.p.story.place=g.MAPS[i].storyId;g.LeafFinale.enter()}
 });
 g.window=g;
 for(const name of ['last-leaf','finale'])vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+name+'.js','utf8'),g);
 g.LeafFinale.install(g.MAPS,g.Story.ids);assert(g.LeafFinale.begin());
 g.speak=async(x=650)=>{
  Object.assign(g.p,{x,y:574});lines=[];assert(g.LeafFinale.talk());await new Promise(r=>setImmediate(r));
  assert(lines.length&&lines.every(l=>l.npcId&&l.line&&!l.line.includes('undefined')));return lines;
 };
 return g;
}
test('첫 원정의 린에게 13개 전직별로 대답한다. 배운 기술과 단축키가 없어도 수락된다',async()=>{
 const answers=new Set();
 for(const [job,paths] of Object.entries(routes))for(const [second,sign] of Object.entries(paths)){
  const g=game(job,second),lines=await g.speak(),book=g.p.story.journal.finale.books[0];
  const at=lines.findIndex(row=>row.line.startsWith('강바닥에서 종이 울리면'));
  assert(at>0);assert.equal(lines[at].npcId,'lin');assert.equal(lines[at+1].npcId,'player');
  const answer=lines[at+1].line;assert(answer.includes(sign),second);answers.add(answer);
  assert.equal(lines[at+2].npcId,'lin');assert.match(lines[at+2].line,/세 번/);
  assert.equal(lines[at+3].npcId,'lin');assert.match(lines[at+3].line,/오른쪽 샘/);
  assert.equal(book.step,1);assert.equal(book.first,0);assert.equal(g.p.xp,0);
  if(job==='warrior'){
   assert.match(lines[0].line,/잿빛 관문.*아르덴 경의 갑옷 틈.*살아 계시/);
   assert.doesNotMatch(lines[0].line,/칼데온|마지막까지/);
  }
 }
 assert.equal(answers.size,13);
});
test('이미 등록한 종나루 샘 안내만 생략하고 종소리와 파도 경고를 유지한다',async()=>{
 const g=game('archer','shadowArcher');
 g.p.story.springs={last:g.MAPS[g.p.map].spring.id};
 const lines=await g.speak();
 assert(!lines.some(r=>r.line.includes('오른쪽 샘')));
 assert(lines.some(r=>r.npcId==='lin'&&/종이 세 번.*파도/.test(r.line)));
 assert.equal(g.p.story.journal.finale.books[0].step,1);
});
test('구버전 전직 식별자는 공통 조사 답변을 유지하고 다음 장의 말을 바꾸지 않는다',async()=>{
 const g=game('mage','chosen'),s=g.p.story.journal.finale;
 assert((await g.speak()).some(r=>r.line.includes('물이 빠진 자리')));
 s.books[0].step=6;s.chapter=1;s.books[1]={step:0,clues:[],first:0,last:0,boss:0};
 g.loadMap(g.Story.ids.finale_1_0);
 const rows=await g.speak();assert(rows.some(r=>r.line.includes('어릴 때 그린 집')));
 assert.equal(s.books[1].step,1);
});
test('청운도에서 아이를 받은 손과 다섯 번째 장의 문고리가 이어진다',async()=>{
 const g=game('fighter','qigong'),s=g.p.story.journal.finale;
 s.chapter=4;s.books[4]={step:5,boss:1};g.p.level=55;g.loadMap(g.Story.ids.finale_4_0);
 const text=(await g.speak()).map(r=>r.line).join(' ');
 assert.match(text,/손톱 자국이 넷.*아이를 받.*손이 펴졌어요.*먼저 손을 내밀게.*왼손은 잠깐만 더 잡아 주세요/);
 assert(!text.includes('주먹 쥐는 법'));assert.equal(s.chapter,5);
});
for(const [job,pattern] of Object.entries({warrior:/내년 수확제.*테오.*루시/,mage:/아르카나.*노래.*밥 식는다/,archer:/초소.*긴 피리.*짧은 피리/,fighter:/청운도 부두.*이름.*손/})){
 test(job+' · 엘리나와의 약속은 과거 선택이 없는 저장에서도 엔딩과 재감상에 동일하게 나온다',async()=>{
  const g=game(job,Object.keys(routes[job])[0]),s=g.p.story.journal.finale;
  s.chapter=5;s.books[5]={step:5,boss:1};g.p.level=60;g.loadMap(g.Story.ids.finale_5_0);
  function line(rows){
   const i=rows.findIndex(r=>r.line.includes('돌아온다고 말해 뒀니'));
   assert(i>0);assert.equal(rows[i].npcId,'elina');assert.equal(rows[i+1].npcId,'player');
   assert.equal(rows[i+2].npcId,'elina');assert.match(rows[i+1].line,pattern);
   assert.match(rows.at(-1).line,/다녀왔습니다/);return rows[i+1].line;
  }
  const first=line(await g.speak());assert(s.ended);assert.equal(s.books[5].step,6);
  const paid=JSON.stringify([s,g.p.coins,g.p.xp]);g.p=JSON.parse(JSON.stringify(g.p));g.LeafFinale.restore();
  assert.equal(line(await g.speak(265)),first);
  assert.equal(JSON.stringify([g.p.story.journal.finale,g.p.coins,g.p.xp]),paid);
 });
}
