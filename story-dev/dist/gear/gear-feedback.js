'use strict';
// Original synthesized UI cues. Creates audio only from a direct button action.
window.LeafGearFeedback=(()=>{
 let audio=null;
 function context(){
  const C=window.AudioContext||window.webkitAudioContext;
  if(!C)return null;
  return audio??=new C();
 }
 function play(kind){
  const a=context();if(!a)return false;
  const spec={success:[[520,.07],[780,.14]],miss:[[180,.1],[120,.17]],rare:[[620,.08],[930,.16]],heroic:[[520,.06],[820,.12],[1180,.2]],draw:[[330,.05],[460,.1]]}[kind];
  if(!spec)return false;
  const now=a.currentTime;
  spec.forEach(([hz,duration],i)=>{
   const o=a.createOscillator(),g=a.createGain();o.type=kind==='miss'?'square':'sine';o.frequency.value=hz;
   g.gain.setValueAtTime(.0001,now+i*.055);g.gain.exponentialRampToValueAtTime(.06,now+i*.055+.012);
   g.gain.exponentialRampToValueAtTime(.0001,now+i*.055+duration);o.connect(g).connect(a.destination);
   o.start(now+i*.055);o.stop(now+i*.055+duration+.02);
  });return true;
 }
 return Object.freeze({play});
})();
