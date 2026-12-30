'use strict';
// Read the live chapter and quest data rather than duplicating map IDs or clue names.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const {world,flush}=require('./second-sim.cjs');
function setup(job){
 const c=world(job);
 c.Story.control=k=>k==='talk'?'F':'-';
 for(const file of ['reunion','voices-near','voices-far','road-voices'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/events/'+file+'.js','utf8'),c,{filename:file});
 Object.assign(c.p,{job,level:29,hp:150,y:c.GROUND,x:610});
 c.p.story.journal.pilgrimage={};
 return c;
}
for(const job of ['warrior','mage','archer','fighter']){
 test(job+' · the final hunt action names the next clue in the same field, with the current talk binding',()=>{
  const c=setup(job),j=c.LeafJobChapters,book=c.p.story.journal.pilgrimage;
  for(const key of j.paths[job]){
   const progress=book[key]={step:0,count:0,seen:[]};
   const rows=j.active().plan().rows;
   let hunts=0;
   for(const i of [1,3,5,7,9]){
    const q=rows[i],next=rows[i+1];assert.equal(q.map,next.map);
    progress.step=i;progress.count=q.total-1;c.loadMap(c.Story.ids[q.map]);
    const read=()=>j.log().find(row=>row.id===q.id);
    assert(!read().fieldAction);
    progress.count=q.total;
    const before=JSON.stringify(book),v=read();
    assert.equal(v.status,'ready');assert.equal(v.fieldAction,next.sites[0]+' 찾기');
    assert.equal(v.description,'바닥에서 F · '+v.fieldAction);
    assert.equal(v.objectives[0].count,q.total);
    assert.equal(JSON.stringify(book),before);
    if(q.kind==='kill')hunts++;
    progress.step=i+1;progress.count=0;
    assert.equal(read().status,'completed');assert(!read().fieldAction);
   }
   assert.equal(hunts,4);
   progress.step=11;progress.count=1;c.loadMap(c.Story.ids[rows[11].map]);
   const intro=c.LeafReunion.field(),row=j.log().find(r=>r.id===rows[11].id);
   assert.equal(intro.phase,'intro');assert.notEqual(intro.tip,'승리 후 주변 살피기');
   assert.equal(c.LeafReunion.guide()[1],intro.tip);assert.equal(row.fieldAction,intro.tip);
   assert.equal(j.fieldAction(rows[11]),intro.tip);
   if(job==='warrior')assert.equal(intro.tip,'방패 뒤 살피기');
   progress.step=13;progress.count=0;
  }
 });
}
test('dawnwall · the hero reads a stamped note on location, leaving the broken key for the boss scene',async()=>{
 const c=setup('warrior'),j=c.LeafJobChapters;
 c.p.story.journal.pilgrimage.dawnwall={step:6,count:1,seen:['dawnwall_seal_1']};
 const rows=j.active().plan().rows;
 c.loadMap(c.Story.ids[rows[6].map]);
 const spoken=[];c.StoryEvents.play=async steps=>{
  for(const s of steps)if(s.type==='dialogue')spoken.push(...s.lines);
  return 'complete';
 };
 assert(j.conclude());await flush();
 const b=c.p.story.journal.pilgrimage.dawnwall;
 assert.equal(b.step,7);assert.equal(b.count,0);
 assert.equal(spoken.filter(l=>l.line.startsWith('「')).length,3);
 assert(spoken.every(l=>l.speaker==='모험가'&&l.npcId==='player'));
 assert(spoken.some(l=>l.line.includes('햇살잎')));
 assert(spoken.some(l=>l.line.includes('이가 하나 빠진')));
 assert.deepEqual(Array.from(rows[7].sites),['낡은 군번줄','병영 예비 열쇠','교대 일지']);
 assert(!j.conclude());
});
