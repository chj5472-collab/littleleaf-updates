'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function farm(){
 const plays=[],buffers=[],out={gain:{value:1}};
 const ac={state:'running',createBuffer(ch,n,hz){
  const data=new Float32Array(n);
  const b={data,hz,getChannelData:()=>data};buffers.push(b);return b;
 },createBufferSource(){return {playbackRate:{},connect(bus){this.bus=bus},start(){plays.push(this)},disconnect(){this.closed=true}}}};
 const c={started:true,menuOpen:false,GROUND:574,StoryField:{monsters:{}},MAPS:[{storyId:'farm'}],
  p:{x:690,y:574,map:0,story:{id:'farm',count:0,status:'active'}},save(){},hud(){},document:{hidden:false},
  leafSound:{storyBus:()=>({ac,out})}};
 c.window=c;
 const s=vm.runInNewContext(fs.readFileSync(__dirname+'/story.js','utf8')+'\n;Story',c);
 return {s,c,plays,buffers,out,ac};
}
test('five carrots use the effects channel and one cached sample, only at harvest',()=>{
 const {s,c,plays,buffers,out}=farm();
 s.talk();assert.equal(c.p.story.count,0);s.practice('farm');
 c.p.x=1200;s.talk();assert.equal(plays.length,0);assert.equal(buffers.length,1);
 for(let i=0;i<5;i++){
  c.p.x=690+90*i;s.talk();assert.equal(c.p.story.count,i+1);assert.equal(plays.length,i+1);
  assert.equal(plays[i].bus,out);assert.equal(plays[i].buffer,buffers[0]);
  plays[i].onended();assert.ok(plays[i].closed);
 }
 s.talk();assert.equal(plays.length,5);assert.equal(buffers.length,1);
 assert.equal(new Set(plays.map(p=>p.playbackRate.value)).size,5);
 const {data}=buffers[0],peak=Math.max(...data.map(Math.abs));
 assert.ok(peak>.1&&peak<.85);assert.equal(Math.abs(data.at(-1)),0);
});
test('silent, suspended, background and unavailable audio never block harvesting',()=>{
 for(const mode of ['mute','suspend','hidden','missing','error']){
  const {s,c,plays,out,ac}=farm();c.p.story.hoe=true;
  if(mode==='mute')out.gain.value=0;
  if(mode==='suspend')ac.state='suspended';
  if(mode==='hidden')c.document.hidden=true;
  if(mode==='missing')delete c.leafSound;
  if(mode==='error')ac.createBuffer=()=>{throw Error('audio unavailable')};
  s.talk();assert.equal(c.p.story.count,1);assert.equal(plays.length,0);
 }
});
test('other gather objectives remain silent',()=>{
 const {s,c,plays}=farm();
 c.p.story.id='fruit';c.MAPS[0].storyId=s.current().place;c.p.x=758;c.p.y=457;
 s.talk();assert.equal(c.p.story.count,1);assert.equal(plays.length,0);
});
