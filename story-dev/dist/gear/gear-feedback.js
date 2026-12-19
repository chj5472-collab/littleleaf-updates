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
  const bus=typeof leafSound!=='undefined'?leafSound.storyBus?.():null;
  const a=bus?.ac||context();if(!a)return false;
  const spec={max:[[523,.12],[659,.17],[784,.2],[1047,.33]],success:[[520,.07],[780,.14]],miss:[[180,.1],[120,.17]],rare:[[620,.08],[930,.16]],heroic:[[520,.06],[820,.12],[1180,.2]],draw:[[330,.05],[460,.1]]}[kind];
  if(!spec)return false;
  const now=a.currentTime;
  spec.forEach(([hz,duration],i)=>{
   const o=a.createOscillator(),g=a.createGain();o.type=kind==='miss'?'square':'sine';o.frequency.value=hz;
   g.gain.setValueAtTime(.0001,now+i*.055);g.gain.exponentialRampToValueAtTime(.06,now+i*.055+.012);
   g.gain.exponentialRampToValueAtTime(.0001,now+i*.055+duration);o.connect(g).connect(bus?.out||a.destination);
   o.start(now+i*.055);o.stop(now+i*.055+duration+.02);
  });return true;
 }
 function forge(node,result){
  if(!result)return;
  const max=result.success&&result.level===3;
  try{play(max?'max':result.success?'success':'miss')}catch{}
  if(!node?.animate)return;
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const glow=max?'#ffcf52':result.success?'#60ffc8':'#ff8366';
  const target=node.querySelector('canvas')||node;
  target.animate([{filter:'brightness(1)'},{offset:.52,filter:'brightness(1.35) drop-shadow(0 0 6px '+glow+')'},
   {offset:.65,filter:'brightness(2) drop-shadow(0 0 12px '+glow+')',transform:reduced?'none':result.success?'scale(1.08)':'translateX(-4px)'},
   {filter:'brightness(1)',transform:'none'}],{duration:reduced?180:max?1050:620});
  if(!reduced){
   const bar=document.createElement('div');
   bar.style.cssText='height:3px;border-radius:2px;pointer-events:none;background:'+glow+';transform-origin:left;position:absolute;left:5%;right:5%;bottom:2px';
   const parent=target.parentElement||node;
   if(getComputedStyle(parent).position==='static')parent.style.position='relative';
   parent.append(bar);
   const sweep=bar.animate([{transform:'scaleX(0)'},{transform:'scaleX(1)',offset:.65},{opacity:0}],{duration:max?1050:620});
   sweep.onfinish=sweep.oncancel=()=>bar.remove();
  }
  if(!reduced&&result.success){
   const rect=target.getBoundingClientRect(),count=max?16:8;
   for(let i=0;i<count;i++){
    const spark=document.createElement('i'),angle=2*Math.PI*i/count;
    spark.style.cssText='position:fixed;pointer-events:none;z-index:9999;width:4px;height:4px;background:'+glow+';box-shadow:0 0 5px '+glow+';left:'+(rect.left+rect.width/2)+'px;top:'+(rect.top+rect.height/2)+'px';
    (node.closest('dialog')||document.body).append(spark);
    const radius=max?76:50;
    const anim=spark.animate([{opacity:1},{opacity:0,transform:'translate('+Math.cos(angle)*radius+'px,'+Math.sin(angle)*radius+'px)'}],{delay:max?470:300,duration:max?620:360,fill:'both'});
    anim.onfinish=anim.oncancel=()=>spark.remove();
   }
  }
 }
 return Object.freeze({play,forge});
})();
