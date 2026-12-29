'use strict';
// These checks keep both tellings consistent with the existing hand-in.
// reunion.test.cjs covers physical inputs, save/reload and the reward ledger.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const local=fs.existsSync(path.join(__dirname,'voices-far.js'));
const root=local?path.resolve(__dirname,'../../review-current/story-dev'):__dirname;
const events=path.join(root,'dist/events'),staged=local?__dirname:events;
const {world}=require(path.join(root,'second-sim.cjs'));
function load(dir,name,c){
 const filename=path.join(dir,name+'.js');
 vm.runInNewContext(fs.readFileSync(filename,'utf8'),c,{filename});
}
const far=new Map();
const shared={window:{LeafReunion:{register(key,script){
 assert(!far.has(key),'duplicate '+key);far.set(key,JSON.parse(JSON.stringify(script)));
}}}};
load(staged,'voices-far',shared);
load(events,'road-voices',shared);
load(events,'witnesses',shared);
// No bitmap or browser dependency. Check that the live art registry resolves
// every label to a crop on an atlas preloaded for this particular room.
const stage={window:{},time:.42,cam:0,W:1980,GROUND:574,Image:class {naturalWidth=416;naturalHeight=416},LeafReunion:{burst:()=>null}};
load(staged,'reunion-art',stage);
const art=stage.window.LeafReunionArt;
function checkIcon(key,s){
 const drawn=[],loaded=art.images(key);
 const g={save(){},restore(){},beginPath(){},ellipse(){},fill(){},fillRect(){},
  createRadialGradient:()=>({addColorStop(){}}),drawImage(...args){drawn.push(args)}};
 art.draw(g,{...s,phase:'action',key,cx:s.x,cy:574-(s.high?168:76),open:true},()=>{});
 assert(drawn.length,key+' / missing icon '+s.object);
 for(const [image,x,y,w,h] of drawn){
  assert(loaded.includes(image),'unloaded '+s.object);
  assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=image.naturalWidth&&y+h<=image.naturalHeight,s.object);
 }
}
const required={
 unbound:['mage',['창문','풀','콩','실'],/첫숨의 샘/],
 vowelspring:['mage',['손','물','꼬마','노래'],/엘리나 아주머니가 잡/],
 saltflight:['archer',['표식','불빛','명단','부두'],/서린/],
 nightpine:['archer',['함포','어깨','배','돛줄'],/유라/],
 cinderpit:['fighter',['앞줄','편지','아빠'],/아빠가 혼자 아플/],
 openhand:['fighter',['북','발','출석부','기다'],/첫 구령/],
 dawnwall:['warrior',['수레','빵 부스러기','신발','열쇠'],/세 번째 눈금|살아남은 아이/]
};
const chapters=new Map();
for(const job of new Set(Object.values(required).map(r=>r[0]))){
 const c=world(job);c.p.job=job;c.p.level=29;
 const pilgrimage=c.p.story.journal.pilgrimage={};
 for(const key of c.LeafJobChapters.paths[job]){
  const b=c.LeafJobChapters.active().plan();
  chapters.set(key,{book:b,room:c.MAPS[c.Story.ids[b.rows[11].map]],roads:c.LeafRoads});
  pilgrimage[key]={step:13,count:0,seen:[]};
 }
}
function compact(v,max){
 assert.equal(typeof v,'string');assert(v&&v.trim()===v&&v.length<=max,v);
 assert(!/[\n\r]|^@|undefined|NaN|\{.*\}/.test(v),v);
}
test('후반부 승리 장면 · 기존 7개 장과 정확히 연결',()=>{
 assert.deepEqual([...far.keys()].sort(),Object.keys(required).sort());
 assert.equal(new Set([...far.values()].map(v=>v.title)).size,far.size);
});
for(const [key,[job,terms,spoiler]] of Object.entries(required)){
 const story=far.get(key),{book,room,roads}=chapters.get(key),voices=shared.window.LeafRoadVoices[key];
 const [clue,boss,report]=book.rows.slice(10);
 const previous=new Set([clue.line,boss.line,report.line,...Object.values(voices).flat()]);
 const event=shared.window.LeafWitnesses[key]?.[4];
 if(event)for(const l of [...event.intro,...event.choices.flatMap(v=>[...v.start,...v.end])])previous.add(l.replace(/^@/,''));
 function dialogue(words,min,max){
  assert(Array.isArray(words)&&words.length>=min&&words.length<=max,key);
  return words.map(v=>{
   if(Array.isArray(v)){
    assert(roads.dialogueFace(v[0]),v[0]);assert.equal(v[2],'neutral');
   }
   const s=Array.isArray(v)?v[1]:v;compact(s,50);assert(!previous.has(s),'Repeated line '+s);return s;
  });
 }
 test(key+' · 승리 전후 대사와 보고서 연결',()=>{
  assert.equal(room.journey.job,job);assert.equal(room.journey.i,6);
  assert.equal(boss.id,'vow:'+key+':11');assert.equal(boss.total,1);assert.equal(boss.kind,'kill');
  assert.equal(report.kind,'talk');assert.equal(report.map,key);assert(book.people[report.target]);
  compact(story.title,15);compact(story.question,42);assert(story.question.endsWith('?'));
  assert.equal(story.choices.length,2);
  const [a,b]=story.choices;assert.notEqual(a.text,b.text);
  assert.notDeepEqual(a.steps.map(s=>s.action),b.steps.map(s=>s.action));
  const next=[...voices.close,report.line].join(' ');
  for(const term of terms)assert(next.includes(term),key+' / missing from report '+term);
 });
 for(const choice of story.choices)test(key+' · '+choice.text,()=>{
  compact(choice.text,16);
  const words=[...dialogue(story.intro,3,7),...dialogue(choice.start,1,3)];
  const a=choice.steps;
  assert(a.length>=2&&a.length<=3);assert(a.some(s=>s.action!=='talk'));
  for(const [i,s] of a.entries()){
   assert(Number.isInteger(s.x)&&s.x>=320&&s.x<=room.width-320,s.object);
   compact(s.object,8);compact(s.label,18);checkIcon(key,s);
   assert(['talk','jump','strike','cross','back'].includes(s.action));
   if(s.high||s.pulse)assert.equal(s.action,'strike');
   if(s.high)assert(['mage','archer'].includes(job)&&s.label.includes('점프'));
   if(s.pulse)assert(s.label.includes('빛'));
   if(i)assert(Math.abs(s.x-a[i-1].x)>=420);
   if(s.action==='cross'||s.action==='back'){
    const d=s.action==='cross'?1:-1;
    assert(i>0&&(s.x-a[i-1].x)*d>0,s.label);
    assert(s.label.includes(d>0?'오른쪽':'왼쪽'));
   }
   words.push(s.object,s.label,...dialogue(s.lines,1,4));
  }
  words.push(...dialogue(story.ending,1,4));
  const content=words.join(' ');
  for(const term of terms)assert(content.includes(term),choice.text+' / missing '+term);
  assert(!spoiler.test(content),key+' / hand-in spoiler');
  if(key==='nightpine')assert(a.some(s=>s.action==='strike'&&s.object.includes('돛줄')));
  if(key==='openhand')assert(a.every(s=>s.action!=='strike'));
 });
}
