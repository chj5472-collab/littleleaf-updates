'use strict';
// A quiet area off the main quest route. Everything here uses world coordinates.
// The story director owns initial placement in the story, narration and hints.
const ElinaYard=(()=>{
 const {sin,cos,round,PI}=Math;
 const id='homeYard',width=2172;
 const spawn=Object.freeze({x:456,y:574,dir:1});
 const tree=Object.freeze({x:330,y:546});
 const rest=Object.freeze({left:326,right:586,top:522,bottom:586});
 const door=Object.freeze({
  x:1756,y:574,rangeX:140,rangeY:20,to:'home',
  contains(hero){return Math.abs(hero.x-this.x)<this.rangeX&&Math.abs(hero.y-this.y)<=this.rangeY}
 });
 const scene=Object.freeze([id,'엘리나의 집 앞뜰',0,width]);
 let layers,halo;
 function images(){
  if(!layers){
   layers=['valley','lawn','oak','cottage'].map(key=>{
    const art=new Image();
    art.src='assets/story/yard/'+key+'.webp';
    return art;
   });
  }
  return layers;
 }
 function glow(g,x,y,w,h,opacity){
  if(!halo){
   halo=document.createElement('canvas');halo.width=halo.height=128;
   const hctx=halo.getContext('2d'),gr=hctx.createRadialGradient(64,64,0,64,64,64);
   gr.addColorStop(0,'#ffed9e');gr.addColorStop(.4,'#ffcd694a');gr.addColorStop(1,'#ffb34100');
   hctx.fillStyle=gr;hctx.fillRect(0,0,128,128);
  }
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=opacity;
  g.drawImage(halo,x-w,y-h,w*2,h*2);g.restore();
 }
 // The view position is read only. Mountain ridges and the river recede more
 // slowly than the flower fence, which is anchored to the walking surface.
 function backdrop(g,viewX,t){
  const left=round(viewX*.31),x=-80-left;
  g.save();
  g.imageSmoothingEnabled=true;
  g.drawImage(layers[0],x,-26,1708,632);
  glow(g,x+850,214,257,176,.26+.05*sin(.84*t));
  // Tiny streaks of foam on the distant waterfall.
  g.globalCompositeOperation='screen';g.fillStyle='#fffbea';
  for(let i=0;i<17;i++){
   const u=(i*.618+t*(.39+i%4*.045))%1;
   g.globalAlpha=.42*sin(PI*u);
   g.fillRect(x+round(1078+(i*19%42)+u*2),291+round(u*54),1+i%2,2+i%6);
  }
  g.restore();
  return true;
 }
 function leaf(g,x,y,a,size,gold){
  // A small, curved leaf rolls between its sunlit and shaded sides.
  g.save();g.translate(round(x),round(y));g.rotate(a);
  g.scale(size,Math.max(.21,Math.abs(cos(2*a)))*size);
  g.fillStyle=gold?'#bf851d':'#52852f';
  g.fillRect(-5,0,9,2);g.fillRect(-3,-2,8,2);g.fillRect(-2,2,4,1);
  g.fillStyle=gold?'#ffe06c':'#bbdd46';g.fillRect(-3,-1,7,2);g.fillRect(3,-2,2,1);
  g.fillStyle='#fff8ad';g.fillRect(0,-1,3,1);g.restore();
 }
 function breeze(g,t,view){
  g.save();
  if(view<1030){
   // Quiet leaves stay in the canopy palette. Story leaves are separate.
   for(let i=0;i<16;i++){
    const u=(i*.618034+t*(.073+(i%5)*.009))%1;
    const a=t*(1.55+i%3*.23)+i*19;
    const x=46+(i*167%788)+u*127+sin(a)*33+sin(5*u)*19;
    const y=126+u*444+9*cos(a*2);
    if(x<view-12||x>view+W+12)continue;
    g.globalAlpha=.90*Math.min(1,u*8,(1-u)*8);
    leaf(g,x,y,a*.69+sin(12*u),.63+.15*(i%4),i%4===0);
   }
  }
  for(let i=0;i<74;i++){
   const u=(i*.7523+t*(.054+.007*(i%5)))%1;
   const x=i*193%width+sin(i+t*.85)*11+u*49;
   if(x<view||x>view+W)continue;
   const y=535-(i*59%235)-u*114+sin(t*1.12+i)*7;
   const r=i%4===0?3:2;
   g.globalAlpha=sin(PI*u)*(.68+.3*sin(i+2*t));
   g.fillStyle=i%3?'#fffdd8':'#ffdc79';g.fillRect(round(x),round(y),r,r);
  }
  g.restore();
 }
 function cottage(g,t,hero){
  const x=door.x;
  ellipse(g,x,550,317,18,'#3f431f51');
  // Soft wisps separate at the chimney lip, trailing away in the breeze.
  g.save();
  for(let i=0;i<15;i++){
   const u=(t*.17+i/15)%1;
   const r=6+u*17;
   g.globalAlpha=.28*(1-u)*Math.min(1,u*15);
   const dx=u*49+sin(t*1.14-5*u)*u*13;
   ellipse(g,round(x+253+dx),round(123-139*u),r*1.12,r,'#fffade');
  }
  g.restore();
  g.drawImage(layers[3],x-332,122,664,458);
  glow(g,x-69,391,36,44,.44+.05*sin(4*t));
  glow(g,x-161,413,95,77,.17+.04*sin(t));
  if(door.contains(hero)){
   glow(g,x,403,39,42,.53+.11*sin(t*3));
   glow(g,x,552,101,33,.69+.11*sin(t*3));
  }
 }
 function garden(g,t,hero,view){
  const [ ,lawn,oak]=layers;
  g.save();
  g.imageSmoothingEnabled=true;
  // The level lane runs through the middle of the turf, not its cliff edge.
  g.drawImage(lawn,0,429);
  if(view<1120){
   g.save();
   for(let i=0;i<6;i++)ellipse(g,260,543,500-44*i,68-7*i,'#22353212');
   for(let i=0;i<69;i++){
    const x=16+i*73%710;
    const y=505+i*47%94;
    const a=.12+.08*sin(t*1.55+i);
    g.globalAlpha=a;
    ellipse(g,round(x+4*sin(t+i)),y,5+i%13,1+i%4,'#fff795');
   }
   g.restore();
   g.drawImage(oak,-42,-178,1156,700);
   glow(g,670,94,252,218,.24+.04*sin(t));
   glow(g,515,538,217,75,.18+.05*sin(.86*t));
  }
  if(view+W>door.x-336)cottage(g,t,hero);
  breeze(g,t,view);
  const near=Math.max(0,1-(spawn.y-hero.y)/205);
  g.globalAlpha=near;
  ellipse(g,hero.x,spawn.y,14+8*near,3.5,'#30291c7f');
  g.restore();
 }
 // Two short, antiphonal songbird calls on the existing effects bus.
 let flock,next=0,phrase=0;
 function birds(audio,effects,wanted){
  if(!wanted){
   if(flock){flock.disconnect();flock=null;next=0}
   return;
  }
  if(!flock){flock=audio.createGain();flock.connect(effects);next=audio.currentTime+.32}
  if(audio.currentTime<next)return;
  const i=phrase++%5;
  const pan=audio.createStereoPanner();
  pan.pan.value=[-.56,.39,.16,-.25,.56][i];pan.connect(flock);
  const notes=i%2?[[0,2230,2740,2080],[.17,2170,2530,1750]]:
   [[0,1870,2450,2170],[.19,2150,2800,2690],[.39,2630,2190,1570]];
  const pitch=[1,.79,.89,1.04,.93][i];
  for(const [offset,a,b,c] of notes){
   const start=audio.currentTime+.02+offset,osc=audio.createOscillator(),v=audio.createGain();
   osc.frequency.setValueAtTime(a*pitch,start);
   osc.frequency.linearRampToValueAtTime(b*pitch,start+.064);
   osc.frequency.linearRampToValueAtTime(c*pitch,start+.136);
   v.gain.setValueAtTime(0,start);v.gain.linearRampToValueAtTime(.021,start+.04);
   v.gain.exponentialRampToValueAtTime(.0001,start+.14);
   osc.connect(v);v.connect(pan);osc.start(start);osc.stop(start+.145);
  }
  next=audio.currentTime+[1.52,4.82,3.31,1.79,5.69][i];
 }
 const site=Object.freeze({mapId:id,spawn,tree,door});
 return Object.freeze({id,scene,width,spawn,tree,rest,door,site,images,backdrop,garden,birds});
})();
