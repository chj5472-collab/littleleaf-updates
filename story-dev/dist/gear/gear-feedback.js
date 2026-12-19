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
  const spec={max:[[523,.12],[659,.17],[784,.2],[1047,.33],[1319,.48]],success:[[523,.12],[659,.17],[784,.26]],miss:[[220,.12],[147,.22]],rare:[[620,.08],[930,.16]],heroic:[[520,.06],[820,.12],[1180,.2]],draw:[[330,.05],[460,.1]]}[kind];
  if(!spec)return false;
  const now=a.currentTime+(['success','miss','max'].includes(kind) ? .16 : 0);
  spec.forEach(([hz,duration],i)=>{
   const o=a.createOscillator(),g=a.createGain();o.type=kind==='miss'?'triangle':'sine';o.frequency.value=hz;
   g.gain.setValueAtTime(.0001,now+i*.055);g.gain.exponentialRampToValueAtTime(.06,now+i*.055+.012);
   g.gain.exponentialRampToValueAtTime(.0001,now+i*.055+duration);o.connect(g).connect(bus?.out||a.destination);
   o.start(now+i*.055);o.stop(now+i*.055+duration+.02);
  });return true;
 }
 const active=new WeakMap();
 function forge(node,result){
  if(!result||!node)return;
  active.get(node)?.();
  const ok=result.success,max=ok&&result.level===3;
  try{play(max?'max':ok?'success':'miss')}catch{}
  const center=node.querySelector('.lf-center'),target=center||node.querySelector('canvas');
  if(!target||!target.animate||window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  const color=max?'#ffcb48':ok?'#41f6bb':'#ff8053';
  const duration=max?1030:ok?670:540;
  // The existing hammer hits the centered icon at 160 ms. Keep the hearth still.
  const pulse=target.animate([
   {filter:'brightness(1)'},
   {filter:'brightness(1.6) drop-shadow(0 0 6px '+color+')',offset:.12},
   {filter:'brightness(1)'}
  ],{delay:160,duration:duration-160});
  const kick=center?null:target.animate(ok?[
   {transform:'scale(1)'},{transform:'scale(.91)',offset:.27},
   {transform:'scale(1.16)',offset:.42},{transform:'scale(1)'}
  ]:[0,-4,3,-2,1,0].map(x=>({transform:'translateX('+x+'px)'})),
  {delay:ok?0:160,duration:ok?560:260});
  // A small local surface keeps every pixel inside the scrolling panel or dialog.
  const layer=document.createElement('canvas'),g=layer.getContext('2d');
  if(!g)return;
  if(getComputedStyle(node).position==='static')node.style.position='relative';
  layer.width=96;layer.height=72;layer.setAttribute('aria-hidden','true');
  const x=target.offsetLeft+target.offsetWidth/2,y=target.offsetTop+target.offsetHeight/2;
  layer.style.cssText='position:absolute;pointer-events:none;z-index:2;image-rendering:pixelated;width:192px;height:144px;left:'+(x-96)+'px;top:'+(y-72)+'px';
  node.append(layer);
  let frame;
  const start=performance.now(),count=max?24:ok?14:10;
  const particles=Array.from({length:count},(_,i)=>{
   const a=i*2*Math.PI/count,r=(max?37:ok?31:23)*(1-i%3*.11);
   return [Math.cos(a)*r,Math.sin(a)*r*.76];
  });
  function stop(){
   cancelAnimationFrame(frame);layer.remove();pulse.cancel();kick?.cancel();active.delete(node);
  }
  active.set(node,stop);
  function tick(now){
   const ms=Math.max(0,now-start);
   if(ms>=duration||!layer.isConnected||!target.isConnected)return stop();
   g.clearRect(0,0,96,72);
   const t=(ms-160)/(duration-160);
   function dot(x,y,c,size=1){
    g.fillStyle=c;g.fillRect(Math.round(48+x),Math.round(36+y),size,size);
   }
   if(t<0){
    for(let i=0;i<8;i++){
     const a=i*Math.PI/4,r=28-ms*.105;
     dot(r*Math.cos(a),r*Math.sin(a),'#fff1be',2);
    }
   }else{
    const f=1-(1-t)**3;
    if(t<.56){
     g.globalAlpha=1-t/.56;
     for(let i=0;i<64;i++){
      const a=i*Math.PI/32,r=8+f*21;
      dot(Math.cos(a)*r,Math.sin(a)*r,i%4?color:'#fffde4',2);
     }
    }
    g.globalAlpha=Math.min(1,(1-t)*3);
    particles.forEach(([dx,dy],i)=>{
     const x=dx*f,y=dy*f+(ok?-6:17)*t*t;
     dot(x,y,i%2?color:'#fff7ce',2);
     if(ok&&i%3===0&&t<.8){
      for(const d of [-2,-1,2,3]){dot(x+d,y,color);dot(x,y+d,color)}
     }
    });
    if(max&&t>.2)for(let i=-1;i<=1;i++){
     const h=-20-4*f+Math.abs(i)*3;
     for(let d=-4;d<=4;d++)dot(i*10+d,h+Math.abs(d),color,2);
     dot(i*10,h,'#fffce3',2);
    }
   }
   g.globalAlpha=1;frame=requestAnimationFrame(tick);
  }
  frame=requestAnimationFrame(tick);
 }
 return Object.freeze({play,forge});
})();
