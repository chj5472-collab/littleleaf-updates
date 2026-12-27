'use strict';
// Called once on the world canvas, under the DOM HUD. No background timers.
window.LeafLowHealth=(()=>{
 let veil,slot,last,beat,second=false,opacity=0,erosion=0;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 function mask(){
  const c=document.createElement('canvas');
  c.width=320;c.height=180;
  const g=c.getContext('2d');
  for(const [x,y,u,v] of [[0,0,54,0],[320,0,266,0],[0,0,0,32],[0,180,0,148]]){
   const grad=g.createLinearGradient(x,y,u,v);
   grad.addColorStop(0,'rgba(80,0,15,.96)');
   grad.addColorStop(.24,'rgba(181,5,27,.68)');
   grad.addColorStop(.58,'rgba(190,4,25,.22)');
   grad.addColorStop(1,'rgba(168,0,20,0)');
   g.fillStyle=grad;g.fillRect(0,0,c.width,c.height);
  }
  return c;
 }
 // Fixed clusters grow inward in whole pixels. Never consume gameplay RNG.
 function edge(g,length,depth,t,pulse){
  for(let i=0;i<length;i+=6){
   const wave=.5+.25*Math.sin(i*.039+t)+.25*Math.sin(i*.082-t*.73);
   const seed=(i*73+i*i*13)%101/101;
   const h=6*Math.floor((.32+wave*wave*4+seed*1.8+pulse*1.3)*depth);
   if(!h)continue;
   g.fillStyle='#490515';g.fillRect(i,0,6,h);
   g.fillStyle=seed>.54?'#de2535':'#960b22';g.fillRect(i,h-6,6,6);
   if(seed>.67&&wave>.37)g.fillRect(i,h+6*(1+Math.floor(seed*wave*5)),6,6);
  }
 }
 function draw(g,now){
  if(!started||!p?.story||p.hp<=0||menuOpen||document.hidden||window.leafLoading||
     Story.paused||StoryEvents.active()||StoryDialogue.active()||action?.cutin){
   last=beat=undefined;opacity=erosion=0;return;
  }
  const hp=p.hp/maxHP(),critical=hp<=.1,danger=hp<=.2;
  if(last===undefined||slot!==activeCharacterSlot||now-last>750){
   slot=activeCharacterSlot;last=now;beat=undefined;opacity=erosion=0;
  }
  const dt=Math.max(0,now-last);last=now;
  if(!danger)beat=undefined;
  const target=critical?.84:danger?.62:hp<=.3?.37:0;
  if(!target&&!opacity)return;
  const approach=(a,b,step)=>a<b?Math.min(b,a+step):Math.max(b,a-step);
  opacity=approach(opacity,target,dt/(target?300:590));
  erosion=approach(erosion,critical?1:danger?.65:0,dt/370);
  let pulse=0;
  if(danger){
   const period=critical?625:1000,gap=critical?138:180;
   if(beat===undefined||now-beat>=period){
    beat=now;second=false;
    leafSound.play('leafHeart',critical?1:.78);
   }
   const age=now-beat;
   if(!second&&age>=gap){
    second=true;
    if(age<gap+100)leafSound.play('leafHeartEcho',critical?1:.78);
   }
   const bump=x=>x<0||x>205?0:Math.sin(Math.PI*x/205)**2;
   if(!reduced?.matches)pulse=bump(age)+.62*bump(age-gap);
  }
  if(!opacity)return;
  g.save();
  g.imageSmoothingEnabled=true;
  g.globalAlpha=opacity*(.78+.22*pulse);
  g.drawImage(veil??=mask(),0,0,W,H);
  if(erosion>0){
   g.globalAlpha=erosion*(.62+.18*pulse);
   const t=reduced?.matches?0:now*.0016;
   for(let side=0;side<4;side++){
    const length=side%2?H:W;
    edge(g,length,erosion,t+side*1.7,pulse);
    g.translate(length,0);g.rotate(Math.PI/2);
   }
  }
  g.restore();
 }
 return {draw};
})();
