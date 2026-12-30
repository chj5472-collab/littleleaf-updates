'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),{world,flush}=require('./second-sim.cjs');
function prepare(job){
 const c=world(job);
 for(const s of ['road-voices','witnesses','field-stories'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+s+'.js','utf8'),c);
 const key=c.LeafJobChapters.paths[job][0],p=c.p;
 p.job=job;p.level=10;
 const book=p.story.journal;book.firstOath={job,stage:7};book.pilgrimage={[key]:{step:0,count:0,seen:[]}};
 p.map=c.Story.ids[key];p.x=c.MAPS[p.map].width/2;
 return {c,key,p,book};
}
for(const [job,bridge] of [['mage',/맨 끝 글자.*다 돌아/],['archer',/길게 한 번.*짧게 한 번/],['fighter',/무사해요.*손을 펴고/]]){
 test(job+' · 전직하고 광장에 돌아오면 방금 해결한 일을 보고하고 다음 의뢰를 받는다',async()=>{
  const {c,key,p,book}=prepare(job),j=c.LeafJobChapters;
  const memory=c.LeafFirstOath.memory(p);
  const stored=JSON.stringify(memory);
  assert.equal(memory.pages.length,4);
  memory.pages[0].lines[0].line='not a quest mutation';
  assert.equal(JSON.stringify(c.LeafFirstOath.memory(p)),stored);
  assert.equal(c.xp,0);
  let transcript;
  c.StoryEvents.play=async steps=>{transcript=steps.find(x=>x.type==='dialogue').lines;return 'complete'};
  assert(j.conclude());await flush();
  assert.equal(transcript[0].speaker,memory.pages[1].lines[0].speaker);
  assert.equal(transcript[1].speaker,'모험가');assert.match(transcript[1].line,bridge);
  assert(transcript.some(x=>x.speaker==='모험가'&&x.expression==='serious'));
  assert(transcript.every(x=>x.line&&x.line.length<=65&&['neutral','serious'].includes(x.expression)));
  assert.equal(c.xp,Math.round(c.xpToNextLevel(10)*.2));
  assert.equal(book.pilgrimage[key].step,1);assert.equal(j.active().current().total,60);
  assert.equal(j.active().current().kind,'kill');
  assert.equal(JSON.stringify(c.LeafFirstOath.memory(p)),stored);
 });
 test(job+' · 최종 보고 이전에는 해결을 알리는 뒷소식이 표시되지 않는다',()=>{
  const {c,key,book}=prepare(job),j=c.LeafJobChapters;
  let count=0;
  for(const [i,event] of c.LeafWitnesses[key].entries()){
   const id='vow:'+key+':'+(2*i+2);
   for(const [pick,choice] of event.choices.entries()){
    book.witnesses={[id]:{pick,hits:3}};
    const note=step=>{
     book.pilgrimage[key].step=step;
     return j.log().find(row=>row.id===id).description;
    };
    const before=note(12),after=note(13);
    assert(before.includes(choice.echo));assert(!before.includes('다시 온 소식'));
    if(choice.homecoming){
     assert(!before.includes(choice.homecoming));assert(after.includes(choice.echo));
     assert(after.includes(choice.homecoming));assert(after.includes('다시 온 소식'));
     assert.equal(note(12),before);count++;
    }else assert.equal(before,after);
   }
  }
  assert.equal(count,job==='fighter'?4:1);assert.equal(c.xp,0);
 });
}

test('아르카나 · 회상 속 명부도 이나가 말려 주기 전까지 젖어 있다',()=>{
 const {c,p}=prepare('mage');
 const {pages}=c.LeafFirstOath.memory(p);
 assert.match(pages[0].caption,/젖은/);
 assert.match(pages[1].lines[0].line,/젖었/);
 assert.match(pages[1].caption,/젖은 명부/);
 assert.match(pages[1].caption,/그림자만/);
 assert.match(c.LeafRoadVoices.stillwater.open[0],/말려/);
});
