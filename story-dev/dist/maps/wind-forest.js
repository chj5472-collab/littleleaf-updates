'use strict';
// The forest owns world-space placement and drawing only. Story owns each
// monster's species, stats, eligibility, reinforcement count and rewards.
const WindForest=(()=>{
 const {abs,sin,cos,min,max,round,floor,PI}=Math;
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const fraction=x=>x-floor(x),tau=PI*2,ground=574;
 const platforms=[{x:631,y:457,w:285},{x:965,y:363,w:270},{x:1320,y:457,w:300},
  {x:350,y:357,w:240},{x:650,y:260,w:250},{x:960,y:165,w:269},
  {x:1310,y:263,w:290},{x:1680,y:361,w:275},{x:1670,y:162,w:270},{x:1995,y:457,w:220}];
 const homes=[[715,ground],[815,457],[1098,363],[1270,ground],[1715,ground],
  [1498,457],[1990,ground],[993,ground]];
 function place(x,others,playerX){
  // The two reinforcement hints come from opposite ends of the route.
  // Never pile an entire replacement wave on one point.
  const refill=x===640||x===2020;
  let best,score=Infinity;
  for(const spot of homes){
   const [u,v]=spot;
   if(others.some(m=>m.alive&&abs(m.home-u)<75&&v===m.base))continue;
   const rank=(abs(playerX-u)<174?3000:0)+(refill?abs(x-u):0);
   if(rank<score){score=rank;best=spot}
  }
  return best||[x,ground];
 }
 // The training yard can load the same slime without fetching the pass.
 let textures,sheet;
 function texture(key){
  const img=new Image();img.src='assets/story/wind-forest/'+key+'.webp';return img;
 }
 function slimeImage(){return sheet??=texture('windleaf')}
 function images(){return textures??=[texture('pass'),texture('boughs'),slimeImage()]}
 // A travelling gust reaches long grass and the overhead crown at different times.
 function gust(x,t){
  const s=t-x*.0027;
  return .26*sin(2.8*s)+.13*cos(4.7*s)+.94*(.5+.5*sin(1.25*s))**3;
 }
 function crown(g,x,y,w,dir,t){
  g.save();g.translate(x,y);g.scale(dir,1);
  g.rotate(.052*gust(x,t)+.014*sin(t*3.7+x));
  drawFieldAtlas(g,textures[1],628,2,69,624,152,-8,-w*.153,w,w*.244);
  g.restore();
 }
 const tufts=[[27,106],[171,61],[398,74],[515,52],[617,72],[842,58],[1180,67],
  [1246,44],[1390,78],[1540,63],[1692,55],[1817,83],[1930,104],[2103,60],[2270,94]];
 function reeds(g,x,h,t,index){
  const f=gust(x,t),y=554;
  g.save();g.translate(x,y);g.rotate(.11*f-.06);
  if(index%3!==1)drawFieldAtlas(g,textures[1],628,2,225,171,104,-.38*h,-h,h*1.65,h);
  g.restore();
  // Each narrow stalk has a rooted base, a bending stem and a heavier tip.
  for(let i=0;i<12;i++){
   const k=.66+.31*cos(4*i+x),length=h*k;
   let u=x+sin(2*i)*28,v=y;
   const bend=.12+.51*f+.19*sin(2*t+x+i);
   g.lineWidth=2;g.strokeStyle=['#184b35','#5e9629','#94bb36','#d2db50'][i%4];
   g.beginPath();g.moveTo(round(u),v);
   for(let j=0;j<5;j++){
    const a=.44*cos(i)+bend*(j+1)*.28;
    u+=sin(a)*length*.2;v-=cos(a)*length*.2;
    g.lineTo(round(u),round(v));
   }
   g.stroke();
   if(i%3)continue;
   const a=1.16+.43*bend+.19*cos(i);
   for(let j=-1;j<6;j++){
    g.fillStyle=j<2?'#d7a355':j<4?'#ffe5a0':'#fff6cf';
    g.fillRect(round(u+sin(a)*j*2),round(v-cos(a)*j*2),3,j>3?2:4);
   }
  }
  g.save();g.translate(x-26,y+2);g.rotate(.064*f);
  drawFieldAtlas(g,textures[1],628,178,225,160,104,-.54*h,-h*.53,h*.96,h*.57);g.restore();
 }
 function leaf(g,x,y,a,i){
  g.save();g.translate(round(x),round(y));g.rotate(a);
  const w=3+i%3,h=max(1,round(abs(sin(a*1.17))*3));
  g.fillStyle=i%3?'#40752d':'#b46b27';g.fillRect(-w,-h,w*2,h*2);
  g.fillStyle=['#ffe48a','#8cb535','#b8db4c'][i%3];g.fillRect(-w+2,-h-1,w*2-1,h+1);
  g.fillRect(w-1,-h-3,3,3);g.fillStyle='#f8ffb1';g.fillRect(-2,-h,3,1);g.restore();
 }
 function air(g,t,view,width){
  for(let i=0;i<72;i++){
   const u=fraction(i*.617+t*(.072+.006*(i%6)));
   const x=i*117%2540-380+u*510+46*sin(5*u+t+i);
   if(x<view-12||x>view+width+12)continue;
   const y=55+u*453+38*sin(11*u+i)+19*cos(2*t+i);
   g.globalAlpha=min(1,5*u,5-5*u);
   if(i%3)leaf(g,x,y,2*t+i+sin(15*u),i);
   else{g.fillStyle='#fffab0';g.fillRect(round(x),round(y),3,3)}
  }
  // A small spray of seed down lifts off the clumps at the path edge.
  for(let i=0;i<38;i++){
   const u=fraction(i*.46+t*(.12+i%4*.016)),x=(i*147)%2100+300*u;
   if(x<view-12||x>view+width+12)continue;
   const y=524-154*sin(u*PI)+sin(i+10*u)*20;
   g.globalAlpha=sin(u*PI)*.87;g.fillStyle='#fff5c6';
   g.fillRect(round(x),round(y),5,2);g.fillRect(round(x+4),round(y-1),2,2);
  }
  g.globalAlpha=1;
 }
 let veil;
 function light(g,t,far,width){
  // Keep the middle distance cooler than the character and the slimes.
  if(!veil){
   veil=g.createLinearGradient(0,0,0,550);
   veil.addColorStop(0,'#0826375e');veil.addColorStop(.4,'#547d9026');
   veil.addColorStop(.77,'#72aaa747');veil.addColorStop(1,'#1d465e2b');
  }
  g.fillStyle=veil;g.fillRect(0,0,width,550);
  g.save();g.translate(-far,0);
  for(let i=0;i<4;i++){
   const x=1768+i*34+sin(t*.54+i)*17;
   if(x-450>far+width)continue;
   const d=i%2?15:40;
   g.fillStyle='#fff7bb';g.globalAlpha=.065+.04*sin(t*.84+1.6*i);
   g.beginPath();g.moveTo(x,155);g.lineTo(x+d,155);
   g.lineTo(x-393+d*2,500);g.lineTo(x-448,500);g.fill();
  }
  g.restore();
 }
 function draw(g,view,width,clock,state,dy=0,area){
  if(images().some(img=>!img.naturalWidth))return false;
  const t=reduce.matches?0:clock,end=view+width;
  const far=round(view*672/(area?area.width-width:1040));
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(textures[0],far,0,width,550,0,0,width,550);
  if(area)area.trail(g,textures[0],view,width);
  else g.drawImage(textures[0],view,550,width,170,0,550,width,170);
  light(g,t,far,width);
  g.translate(-view,0);
  if(view<566)crown(g,-20,31,580,1,t);
  if(end>1720)crown(g,2340,67,615,-1,t);
  crown(g,930,-68,453,1,t+.31);
  for(let i=0;i<tufts.length;i++){
   const [x,h]=tufts[i];
   if(x+h*1.7>view&&x-h<end)reeds(g,x,h,t,i);
  }
  if(area){g.restore();area.upper(g,view,width,t);g.save();g.imageSmoothingEnabled=false;g.translate(-view,0)}
  for(const [i,{x,y,w}] of (area?.spans??platforms).entries()){
   if(area&&(y+dy<-65||y+dy>743))continue;
   if(x+w<view||x>end)continue;
   const stone=i===1;
   drawFieldAtlas(g,textures[1],628,stone?2:318,2,308,stone?63:54,x-2,y-(stone?18:13),w+4,stone?63:54);
  }
  air(g,t,view,width);drawFallen(g,clock,view,width);
  g.restore();return true;
 }
 function drawFallen(g,clock,view,width){
  const end=view+width;
  for(let i=fallen.length-1;i>=0;i--){
   const a=fallen[i],u=(clock-a.start)/.54;
   if(u>=1){fallen.splice(i,1);continue}
   if(a.x+100>view&&a.x-100<end)scatter(g,a,max(0,u));
  }
 }
 function shade(g,x,y,w,alpha){
  g.save();g.globalAlpha=alpha;g.fillStyle='#30221f';
  g.beginPath();g.ellipse(x,y,w,4,0,0,tau);g.fill();g.restore();
 }
 function shadow(g,p,base=ground,ledges=platforms){
  let y=base;
  for(const b of ledges)if(p.x>b.x-12&&p.x<b.x+b.w+12&&p.y<=b.y+.1)y=min(y,b.y);
  shade(g,p.x,y,24,.46/(1+max(0,y-p.y)/58));
 }
 function sign(g,x,playerX){
  const near=abs(playerX-x)<140;
  g.save();g.fillStyle='#132936ea';g.beginPath();
  g.roundRect(x-95,near?380:402,190,near?54:32,8);g.fill();g.restore();
 }
 // Cell origin is the center of the slime at its ground contact, not the
 // center of the bounding box (the leaves extend behind the head).
 function sprite(g,k,x,y,dir){
  g.save();g.translate(round(x),round(y));g.scale(dir,1);g.imageSmoothingEnabled=false;
  g.drawImage(sheet,k%4*128,floor(k/4)*128,128,128,-64,-114,128,128);
  g.restore();
 }
 const fallen=[];
 function enter(){fallen.length=0}
 function burst(m,clock,scale){
  if(m.alive||m.monsterId!=='grass_slime'||m.source==='debug')return;
  // The original object is removed immediately by the kill handler.
  // Only the pose and clock outlive it. No target or second drop.
  fallen.push({start:clock,x:m.x,y:m.y,dir:m.facing||-1,scale});
 }
 function scatter(g,a,u){
  g.save();g.translate(a.x,a.y);g.scale(a.scale,a.scale);
  g.globalAlpha=min(1,(1-u)*2.55);
  if(!reduce.matches&&u>.31){
   const v=(u-.31)/.69;
   for(let i=0;i<9;i++){
    const x=sin(i*7)*(19+v*68)+v*20,y=-23-v*(154+i%3*35)+v*v*209;
    if(y>0)continue;
    if(i%3===0)leaf(g,x,y,i+v*7,i+1);
    else{g.fillStyle=i%2?'#acf63f':'#e9ff9e';g.fillRect(round(x),round(y),4,4)}
   }
  }
  sprite(g,u<.16?12:u<.31?13:u<.55?14:15,0,reduce.matches?0:-15*sin(PI*u),a.dir);
  g.restore();
 }
 function slime(g,m,t,view,width){
  if(m.monsterId!=='grass_slime'||!sheet?.naturalWidth)return false;
  if(m.x+88<view||m.x-88>view+width)return true;
  if(!m.alive){
   if(m.source==='debug')scatter(g,{x:m.x,y:m.y,dir:m.facing||-1,scale:1},max(0,1-m.death/.38));
   return true;
  }
  let k,lift=0;
  if(m.hurt>0){
   const dt=.32-m.hurt;
   k=dt<.07?8:dt<.15?9:dt<.25?10:11;
  }else if(m.walking||t<m.strikeEnd){
   const strike=t<m.strikeEnd;
   const u=strike?1-(m.strikeEnd-t)/.4:fraction((t+m.seed)/.67);
   k=u<.14?4:u<.36?5:u<.65?6:u<.8?7:0;
   const flight=max(0,min(1,(u-.14)/.51));
   lift=round((strike?11:6)*4*flight*(1-flight));
  }else{
   const u=fraction((t+m.seed)/2.5);
   k=u<.27?0:u<.49?1:u<.54?2:u<.75?3:1;
  }
  shade(g,m.x,m.y,28-lift*.6,.4-lift*.017);
  g.save();
  if(k===8&&!reduce.matches)g.filter='brightness(1.65)';
  sprite(g,k,m.x,m.y-lift,m.facing||-1);
  g.restore();return true;
 }
 // Music goes through fieldTracks. Wind uses the existing effects volume.
 function makeAmbience(url,volume,seconds){
  let buffer,loading,retryAt=0,loop;
  function ambience(ac,fx,wanted){
   if(!wanted){
    if(loop){
     loop.gain.gain.setTargetAtTime(0,ac.currentTime,.045);
     loop.source.stop(ac.currentTime+.24);loop=null;
    }
    return;
   }
   if(!buffer){
    if(!loading&&ac.currentTime>=retryAt){
     loading=fetch(url)
      .then(r=>{if(!r.ok)throw Error('Missing ambience');return r.arrayBuffer()})
      .then(data=>ac.decodeAudioData(data)).then(decoded=>{buffer=decoded})
      .catch(()=>{retryAt=ac.currentTime+8}).finally(()=>{loading=null});
    }
    return;
   }
   if(loop)return;
   const source=ac.createBufferSource(),gain=ac.createGain();
   source.buffer=buffer;source.loop=true;source.loopEnd=seconds;
   gain.gain.value=0;gain.gain.setTargetAtTime(volume,ac.currentTime,.44);
   source.connect(gain);gain.connect(fx);source.onended=()=>{source.disconnect();gain.disconnect()};
   source.start();loop={source,gain};
  }
  return ambience;
 }
 const ambience=makeAmbience('assets/story/wind-forest/reeds.ogg',.19,16);
 return Object.freeze({images,enter,draw,shadow,sign,portalHeight:140,platforms,place,burst,slime,ambience,slimeImage,drawFallen,makeAmbience});
})();
