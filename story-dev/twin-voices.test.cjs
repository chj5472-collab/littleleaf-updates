'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const ctx=vm.createContext({window:{}});
for(const name of ['last-leaf','twin-voices']){
 const filename=path.join(__dirname,'dist','events',name+'.js');
 vm.runInContext(fs.readFileSync(filename,'utf8'),ctx,{filename});
}
const {entries,lines}=ctx.window.LeafTwinVoices;
const jobs=['warrior','mage','archer','fighter'];
test('두 사람의 발자국 · 6장의 표식과 방 이름은 한눈에 구별된다',()=>{
 assert.equal(entries.length,6);
 assert.equal(new Set(entries.map(e=>e.keepsake)).size,6);
 assert.equal(new Set(entries.flatMap(e=>e.names)).size,18);
 for(const e of entries){
  assert.ok(e.title.trim()&&e.keepsake.trim());
  assert.equal(e.names.length,3);
  assert.deepEqual(Array.from(e.pairs,p=>p.length),[2,2,3]);
  assert.equal(new Set(e.pairs.flat()).size,7);
  for(const mark of e.pairs.flat())assert.match(mark,/^[가-힣]{2,5}$/u);
 }
});
for(let c=0;c<6;c++)test(entries[c].title+' · 네 직업 모두 본편의 안내자와 대화하며 각자의 경험을 회상한다',()=>{
 const guide=['lin','pio','ren','edda','gara','leon'][c],plots=new Set();
 for(const job of jobs){
  const words=[];
  for(let n=0;n<3;n++)for(const phase of ['start','end']){
   const a=lines(c,n,job,phase),b=lines(c,n,job,phase);
   assert.ok(Array.isArray(a)&&a.length>=2&&a.length<=6);
   assert.deepEqual(a,b);assert.notEqual(a,b);
   assert.ok(a.some(x=>x.npcId===guide)&&a.some(x=>x.npcId==='player'));
   for(const [i,x] of a.entries()){
    assert.notEqual(x,b[i]);
    assert.ok([guide,'player'].includes(x.npcId)&&x.speaker);
    assert.ok(x.line.length<=58&&x.line.trim()&&!/[~|]/.test(x.line),x.line);
    assert.ok(['neutral','serious','happy'].includes(x.expression));
    words.push(x);
   }
  }
  assert.ok(words.filter(x=>x.expression==='neutral').length>words.length*.8);
  plots.add(words.filter(x=>x.npcId==='player').map(x=>x.line).join('|'));
 }
 assert.equal(plots.size,4);
});

