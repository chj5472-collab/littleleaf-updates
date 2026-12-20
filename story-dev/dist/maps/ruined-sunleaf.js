'use strict';
// 'ruins' uses the same continuous street as SunleafVillage. StoryRaid
// retains the wind channel, screen desaturation, airborne ash and chapter end.
const RuinedSunleaf=(()=>{
 const {sin,cos,min,max,round,abs,PI,floor}=Math;
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const fraction=n=>n-floor(n);
 let plate,textures,lastQuest,lastCount,pickup,reveal;
 function images(){
  if(!textures)textures=['dawn','ashes'].map(name=>{
   const img=new Image();
   img.src=name==='dawn'?'assets/story/ruined-panorama.webp':'assets/story/ruined-village/'+name+'.webp';
   return img;
  });
  return textures;
 }
 function enter(){
  lastQuest=null;lastCount=0;pickup=null;reveal=null;
 }
 // The ruined bakery retains its carved pretzel in the gable.
 const beds=[[90,532,34],[440,536,31],[810,516,27],[1090,535,34],[1310,542,31],
  [1482,519,53],[1630,518,34],[1820,529,39],[2420,534,29],[2752,530,36],[2980,546,19]];
 function coals(g,t,x,y,w){
  const t0=t+x,glow=.54+.19*sin(t0*2.1)+.17*sin(t0*5.17)+.1*sin(t0*8.7);
  const r=w*(.8+.4*glow);
  g.globalAlpha=.17+.32*glow;
  g.drawImage(textures[1],176,196,88,88,round(x-r),round(y-r*.7),2*r,r*1.4);
  for(let j=0;j<2;j++){
   g.globalAlpha=(j?.9-glow*.63:.25+glow*.75);
   g.drawImage(textures[1],364,198+30*j,72,24,round(x-w/2),round(y-w*.16),w,round(w/3));
  }
  for(let i=0;i<6;i++){
   const u=fraction(i*.714+.17*x+t*(.145+.019*i));
   const h=w*(1.7+sin(i*17)*.72);
   const sx=round(x+w*.33*cos(12*i)+w*u*.58+u*11*sin(6*u+t*2+i));
   g.globalAlpha=(.42+.58*glow)*sin(PI*u);
   g.fillStyle=i%3?'#ff9145':'#ffe791';
   g.fillRect(sx,round(y-u*h),i%2+1,2+i%3);
  }
 }
 function smoke(g,t,x,y,w,h){
  for(let i=0;i<9;i++){
   const u=fraction(i/9+t*(.079+.003*(i%3))+x*.126);
   const size=round(w*(.33+1.52*u));
   const wind=.35+.13*sin(1.21*t-x*.002-1.85*u)+.085*sin(3.4*t-u*7);
   const sx=x+h*wind*u*u+u*w*.26*cos(3*i+u*8);
   const sy=y-u*h;
   if(sy+size*.5<0)continue;
   g.globalAlpha=(.33+.15*sin(.67*t+x))*sin(PI*u)**.7;
   g.drawImage(textures[1],128*(i%4),0,128,128,round(sx-size/2),round(sy-size*.62),size,size);
  }
 }
 function dust(g,t,view,end){
  // Thin banks collect below the distant church, then sweep along the lane.
  for(let i=0;i<23;i++){
   const far=i<9,w=far?560:356;
   const u=fraction(i*.609+t*(far?.023:.076));
   const x=(i*(far?377:256)+u*(far?330:494))%3885-572;
   if(x+w<view||x>end)continue;
   const y=(far?349:504)+(i%3)*13+6*sin(t*.92+i);
   g.globalAlpha=(far?.25:.32)*sin(PI*u);
   g.drawImage(textures[1],256*(i%2),128,256,64,round(x),round(y),w,far?94:47);
  }
  for(let i=0;i<54;i++){
   const u=fraction(.73*i+t*(.152+i%5*.007));
   const x=(i*233+u*307)%3385-305;
   if(x<view||x>end)continue;
   const y=554+i%6*6-sin(u*PI)*(22+15*sin(12*i)+10*cos(i+u*10));
   g.globalAlpha=.76*sin(u*PI);
   g.fillStyle=i%3?'#251e33':'#fff8e8';
   g.fillRect(round(x),round(y),round(3+2*sin(t*5+i)),2);
  }
 }
 function draw(g,view,now,scene,width=1280){
  if(scene!=='ruins'||images().some(img=>!img.naturalWidth))return false;
  const t=reduce.matches?0:now,end=view+width;
  g.save();g.imageSmoothingEnabled=false;
  // Native plates already include the alignment offsets. Only resample legacy art.
  if(!plate&&textures[0].naturalWidth===3075&&textures[0].naturalHeight===720)plate=textures[0];
  if(!plate){
   plate=document.createElement('canvas');plate.width=3075;plate.height=720;
   const base=plate.getContext('2d');
   base.imageSmoothingEnabled=true;base.imageSmoothingQuality='high';
   // Correct the painted offsets at roof peaks, doorsteps and eaves once.
   // Each pair is [world pixel, source offset in scaled pixels]. Adjacent
   // spans share their endpoints. The walkable lane and camera stay fixed.
   const xs=[[0,0],[76,-1],[285,-1],[400,-2],[487,-6],[740,-4],[898,-3],[960,-2],[1077,0],[1145,-4],[1230,-1],[1350,-1],[1440,0],[1518,4],[1578,0],[1690,3],[1810,3],[2237,0],[2440,1],[2558,1],[2610,2],[2750,2],[2830,-1],[2880,0],[3075,0]];
   const ys=[[0,0],[162,2],[318,2],[430,1],[490,1],[536,2],[557,2],[574,0],[720,0]];
   const image=textures[0],sx=(image.naturalWidth||2172)/3075,sy=(image.naturalHeight||724)/815;
   for(let i=1;i<xs.length;i++){
    const [x,dx]=xs[i-1],[right,dr]=xs[i],w=right-x;
    for(let j=1;j<ys.length;j++){
     const [y,dy]=ys[j-1],[bottom,db]=ys[j],h=bottom-y;
     base.drawImage(image,(x+dx)*sx,(y+dy)*sy,(w+dr-dx)*sx,(h+db-dy)*sy,x,y,w,h);
    }
   }
  }
  g.drawImage(plate,view,0,width,720,0,0,width,720);
  if(typeof SunleafVillage!=="undefined")SunleafVillage.enlargeSpring(g,plate,view,width);
  g.translate(-view,0);
  for(const [x,y,w] of beds)if(x+2*w>view&&x-w<end)coals(g,t,x,y,w);
  if(view<1590&&end>1250)smoke(g,t,1346,134,92,225);
  for(const [x,y,w] of beds)if(w>26&&x+w*4>view&&x-w<end)smoke(g,t,x,y,w,3.3*w);
  dust(g,t,view,end);
  g.restore();return true;
 }
 // Echo the two endpoint notes of the grove collection in reverse,
 // one octave lower. It plays only on a live pickup, never when loading.
 function echo(){
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus();
  if(!bus||bus.ac.state!=='running'||document.hidden)return;
  const {ac,out}=bus;
  for(const [pitch,delay,level] of [[587.33,0,.026],[293.66,.2,.043]]){
   const tone=ac.createOscillator(),gain=ac.createGain(),start=ac.currentTime+delay;
   tone.frequency.value=pitch;
   gain.gain.setValueAtTime(0,start);
   gain.gain.linearRampToValueAtTime(level,start+.025);
   gain.gain.exponentialRampToValueAtTime(.0001,start+1.24);
   tone.connect(gain);gain.connect(out);tone.start(start);tone.stop(start+1.28);
  }
 }
 const sills=[[301,556,-.18],[446,551,.45],[907,551,.26],[1122,556,-.22],[1493,555,.21],[1680,547,.49],[2085,554,.26],[2450,548,-.3],[2752,551,.21]];
 function leaf(g,x,y,angle,w,h){
  g.save();g.translate(round(x),round(y));g.rotate(angle);
  g.drawImage(textures[1],70,196,96,62,-w/2,-h/2,w,h);g.restore();
 }
 function glints(g,t,x,y,r){
  for(let j=0;j<8;j++){
   const u=fraction(.125*j+t*.41);
   const dx=round(x+sin(j*8+3*u)*r*(1-.53*u)),dy=round(y-u*57);
   g.globalAlpha=sin(u*PI);g.fillStyle=j%3?'#ffefff':'#c393ff';
   g.fillRect(dx-2,dy,5,1);g.fillRect(dx,dy-2,1,5);
  }
 }
 function clues(g,view,width,now,state,actor,ground){
  if(!textures?.[1].naturalWidth)return;
  const still=!!reduce.matches,t=still?0:now;
  const ash=state?.id==='ash',count=ash?state.count:0;
  const active=ash&&state.status==='active';
  if(!active)reveal=null;
  else if(lastQuest!==state||reveal==null)reveal=lastQuest===state?now:now-1;
  const rise=active?(still?1:min(1,max(0,(now-reveal)/.36))):0;
  const lift=27*rise*(2-rise)+4*rise*sin(t*2);
  if(lastQuest!==state||!count)pickup=null;
  else if(lastCount===0&&state.status==='active'){
   if(!still)pickup={start:now,x:actor.x,lift};
   echo();
  }
  lastQuest=state;lastCount=count;
  g.save();g.imageSmoothingEnabled=false;
  for(const [x,y,a] of sills)if(x+22>view&&x-22<view+width)leaf(g,x,y,a,32,17);
  if(ash&&!count){
   const y=ground-16-lift,light=66+sin(t*2.4)*8;
   g.globalAlpha=.79;
   g.drawImage(textures[1],268,196,88,88,690-light,y-light*.75,light*2,light*1.5);
   g.globalAlpha=1;leaf(g,690,y,.12+.05*sin(t*2),48,29);
   glints(g,t,690,y,36);
  }else if(pickup){
   const u=min(1,max(0,(now-pickup.start)/.78)),arc=sin(PI*u);
   if(u===1||still)pickup=null;
   else{
    const x=690+(pickup.x-690)*u+16*arc,y=ground-16-pickup.lift*(1-u)-82*u-64*arc;
    glints(g,t,x,y,32*(1-u));
    g.globalAlpha=min(1,3*(1-u));leaf(g,x,y,-.86*arc,48-23*u,29-14*u);
   }
  }
  g.restore();
 }
 function mark(g,x,y){
  g.save();g.fillStyle='#211b33e6';g.beginPath();
  g.roundRect(x-44,y-241,88,32,8);g.fill();
  g.font='bold 16px system-ui';g.textAlign='center';g.fillStyle='#fff4df';
  g.fillText('검은 잎',x,y-219);g.restore();
 }
 const portalHeight=140;
 function sign(g,x,playerX){
  const near=abs(playerX-x)<140;
  g.save();g.fillStyle='#1e1c31e0';g.beginPath();
  g.roundRect(x-90,near?380:402,180,near?54:32,8);g.fill();g.restore();
 }
 enter();
 return Object.freeze({images,enter,draw,clues,mark,sign,portalHeight});
})();
