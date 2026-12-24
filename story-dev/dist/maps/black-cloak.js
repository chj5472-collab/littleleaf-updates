'use strict';
window.LeafBlackCloak=(()=>{
 const id='black_cloak',src='assets/story/black-cloak/black_cloak.webp';
 const clips=Object.freeze({
  front:[2000,[0,32,33,32,0,34,0,0]],
  side:[2000,[2,35,36,35,2,37,2,2]],
  walk:[1280,[8,12,15,11,13,14,9,10]],
  turn:[1080,[3,3,4,5,6,7,1,1,1]],
  raise:[1200,[16,16,17,18,19,19,38,38,19,19]],
  drop:[1680,[19,20,21,22,22,23,23,16,16,16,16,16,16,16]],
  dodge:[600,[2,24,24,25,25,26,26,27,27,2]],
  vanish:[960,[2,28,28,29,29,30,30,31,31,31,31,31]]
 });
 for(const pair of Object.values(clips)){Object.freeze(pair[1]);Object.freeze(pair)}
 let atlas;
 function image(){
  if(!atlas){atlas=new Image();atlas.decoding='async';atlas.src=src}
  return atlas;
 }
 const clamp=t=>Math.min(1,Math.max(0,t)),ease=t=>t*t*(3-2*t);
 const grip={16:[-7,-49,-1.5],17:[31,-61,-.25],18:[32,-77,-.17],19:[33,-94,-.08],38:[33,-94,-.08],20:[32,-99,-.08]};
 function pose(action,ms){
  if(!Object.hasOwn(clips,action))return null;
  const [duration,seq]=clips[action],loop=action==='front'||action==='side'||action==='walk';
  const u=loop?Math.max(0,ms)%duration/duration:clamp(ms/duration);
  const n=seq[Math.min(seq.length-1,Math.floor(u*seq.length))];
  let leaf=null,dx=0,alpha=1;
  if(action==='raise'||action==='drop'){
   if(action==='drop'&&u>=2/14){
    const t=clamp((u*14-2)/11);
    leaf=[Math.round(38+11*Math.sin(3*Math.PI*t)+13*t),Math.round(-94+92*Math.pow(t,1.22)),.49+Math.sin(t*3*Math.PI)*.74];
   }else leaf=grip[n];
  }
  if(action==='dodge')dx=Math.round(124*ease(clamp((u-.22)/.46)));
  if(action==='vanish'){
   dx=Math.round(26*ease(u));
   alpha=1-ease(clamp((u-.54)/.46));
  }
  return {n,u,leaf,dx,alpha};
 }
 // Time is local to the clip. The caller supplies movement along the path for walk.
 function draw(g,x,y,action,ms,dir=1){
  const state=pose(action,ms);
  if(!state)return false;
  const img=image();
  if(!img.naturalWidth)return false;
  const {n,leaf,dx,alpha,u}=state;
  if(!alpha)return true;
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(dir<0?-1:1,1);
  g.imageSmoothingEnabled=false;
  function body(i,offset=0,lift=0){
   g.drawImage(img,i%8*160,Math.floor(i/8)*160,160,160,offset-80,-148-lift,160,160);
  }
  const opacity=g.globalAlpha;
  if(action==='dodge'&&u>.26&&u<.78){
   for(let i=2;i>0;i--){
    g.globalAlpha=opacity*(.31-.1*i);
    body(25,Math.max(0,dx-19*i));
   }
  }
  g.globalAlpha=opacity*alpha;
  body(n,dx,n===31?Math.round(35*(u-.58)):0);
  if(leaf){
   g.translate(leaf[0],leaf[1]);g.rotate(leaf[2]);
   g.drawImage(img,1120,640,96,62,-1,-15,25,16);
  }
  g.restore();return true;
 }
 // Preserve the story owner's escape spline and the original 600ms cue.
 function escape(g,x,y,t){
  const ms=clamp(t)*600;
  const moving=ms<330,action=moving?'dodge':'vanish';
  const local=moving?ms/330*600:(ms-330)/270*960;
  return draw(g,x+300*t-pose(action,local).dx,y,action,local,1);
 }
 return Object.freeze({id,src,clips,image,draw,pose,escape});
})();
