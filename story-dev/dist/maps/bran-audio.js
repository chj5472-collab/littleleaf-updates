'use strict';
// The main player still owns track selection, decoding, volume and resume.
window.BranAudio=(()=>{
 const room='branArmoury',isRoom=id=>id===room||id==='mageStudy'||id==='rianLookout'||id==='danTemple';
 const ascent=new Set(['mistVale','campfire','mapleDusk','whisperWood','darkSanctum','crystalHeart']);
 let current,tail,fadeIn=false,voice,clip,loading,generation=0,inside=false,dialog=false;
 function drop(item){
  if(!item)return;
  item.src.stop();item.src.disconnect();item.bus.disconnect();
 }
 function cancel(){
  generation++;
  if(voice){voice.stop();voice.disconnect();voice=null}
 }
 function mute(silence=true){
  if(silence)cancel();drop(tail);tail=null;fadeIn=false;
 }
 function prepare(ac){
  if(clip)return Promise.resolve(clip);
  return loading??=fetch('assets/story/mentor-rooms/three-knocks.ogg')
   .then(r=>{if(!r.ok)throw Error('knocks');return r.arrayBuffer()})
   .then(bytes=>ac.decodeAudioData(bytes)).then(b=>clip=b)
   .catch(()=>null).finally(()=>{loading=null});
 }
 function strike(){
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
  if(!inside||!bus||document.hidden)return;
  cancel();
  const token=generation,{ac,out}=bus;
  prepare(ac).then(buffer=>{
   if(!buffer||token!==generation||!inside||document.hidden||ac.state!=='running')return;
   const src=voice=ac.createBufferSource();
   src.buffer=buffer;src.connect(out);
   src.onended=()=>{src.disconnect();if(voice===src)voice=null};
   src.start();
  });
 }
 function change(ac,from,to){
  mute();inside=isRoom(to);dialog=false;
  if(to===room)prepare(ac);
  fadeIn=ascent.has(to)||(ascent.has(from)&&to==='starCrystal')||inside||isRoom(from)&&['skyTrial','warrior','archer','fighter','training'].includes(to);
  if(!fadeIn||!current)return;
  const old=tail=current;current=null;
  const t=ac.currentTime,g=old.bus.gain;
  g.cancelAndHoldAtTime(t);g.linearRampToValueAtTime(0,t+1);
  old.src.onended=()=>{old.src.disconnect();old.bus.disconnect();if(tail===old)tail=null};
  old.src.stop(t+1);
 }
 function connect(ac,src,music,theme){
  inside=isRoom(theme);
  const bus=ac.createGain();
  current={src,bus};src.connect(bus);bus.connect(music);
  const target=inside&&dialog ? .501187 : 1;
  if(fadeIn){
   bus.gain.setValueAtTime(0,ac.currentTime);
   bus.gain.linearRampToValueAtTime(target,ac.currentTime+1);
  }else bus.gain.value=target;
  fadeIn=false;
 }
 function stop(src){
  if(src===tail?.src)return;
  if(current?.src===src){drop(current);current=null}
  else{src.stop();src.disconnect()}
 }
 function talk(open){
  if(!open&&dialog)cancel();
  if(!inside||dialog===open)return;
  dialog=open;
  if(!current)return;
  const g=current.bus.gain,t=current.bus.context.currentTime;
  g.cancelAndHoldAtTime(t);g.setTargetAtTime(open ? .501187 : 1,t,.055);
 }
 return Object.freeze({change,connect,stop,mute,talk,strike});
})();
