'use strict';
// Mossback death spans two 1.5 s slots. Other sounds use one slot. Only decode the current field.
window.AscentSound=(()=>{
 const ids=['dewOtter','mapleFawn','thornBoar','blightGuard','mossback'];
 const limit=[.105,.085,.096,.1,.1],voices=new Set();
 let bank;
 function prepare(b){
  if(!b||b.buffer||b.loading||performance.now()<b.retry)return;
  const bus=leafSound.storyBus?.();
  if(!bus)return;
  b.loading=fetch('assets/story/ascent/'+b.id+'.ogg').then(res=>{
   if(!res.ok)throw Error('Missing '+b.id);
   return res.arrayBuffer();
  }).then(bytes=>bank===b?bus.ac.decodeAudioData(bytes):null)
    .then(buffer=>{if(bank===b)b.buffer=buffer})
    .catch(()=>{b.retry=performance.now()+3000}).finally(()=>{b.loading=null});
 }
 function enter(map){
  for(const s of voices){s.stop();s.disconnect()}
  voices.clear();
  const id=map.storyId==='cave'?'mossback':map.prairie??map.rabbit??ids[map.ascent]??
   (map.storyId?StoryField.monsterId(map,false,'story'):null);
  if(!id){bank=null;return}
  if(id!==bank?.id)bank={id,retry:0};
  bank.last=[];prepare(bank);
 }
 function play(m,i){
  const b=bank;
  if(!b||b.id!==(m.mossback?'mossback':m.monsterId)||document.hidden)return;
  const bus=leafSound.storyBus?.();
  if(!bus||bus.ac.state!=='running'||!bus.out.gain.value)return;
  const {ac,out}=bus,t=ac.currentTime;
  const dx=m.x-p.x,d=Math.hypot(dx,m.y-p.y);
  if(d>825||t-(b.last[i]??-1)<limit[i]||voices.size>=9&&i!==2)return;
  b.last[i]=t;
  const sound=()=>{
   if(bank!==b||!b.buffer||document.hidden||ac.state!=='running'||ac.currentTime-t>.14||b.last[i]!==t)return;
   const src=ac.createBufferSource(),g=ac.createGain();
   src.buffer=b.buffer;
   const boss=b.id==='mossback';
   src.playbackRate.value=boss?1:.955+Math.random()*.09;
   g.gain.value=(boss?[.48,.22,.41,.39,.55]:[.24,.18,.245])[i]*Math.min(1,205/Math.max(1,d))/Math.sqrt(1+.32*voices.size);
   src.connect(g);
   const pan=ac.createStereoPanner?.();
   if(pan){pan.pan.value=Math.max(-.68,Math.min(.68,dx/610));g.connect(pan);pan.connect(out)}
   else g.connect(out);
   src.onended=()=>{voices.delete(src);src.disconnect();g.disconnect();pan?.disconnect()};
   const slot=boss&&i>2?i+1:i;
   voices.add(src);src.start(0,1.5*slot,boss&&i===2?2.75:1.48);
  };
  if(b.buffer)sound();
  else{prepare(b);b.loading?.then(sound)}
 }
 return {enter,play};
})();
