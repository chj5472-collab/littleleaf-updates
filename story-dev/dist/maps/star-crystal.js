'use strict';
// Art for the last open-air hunt. Story owns the nine collision spans,
// patrols, reinforcements and loot. The cave boss has its own renderer.
const StarCrystal=(()=>{
 const {cos,sin,PI,min,max,round,floor,abs}=Math,frac=x=>x-floor(x);
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const root='assets/story/star-crystal/';
 const ambience=WindForest.makeAmbience(root+'resonance.ogg',.21,24);
 const light=[],tint=['#27ccff','#8973ff','#ed46ff'];
 let art,depth;
 function images(){
  return art??=['lake','quartz','stardrop'].map(k=>{
   const img=new Image();img.src=root+k+'.webp';return img;
  });
 }
 function glow(g,x,y,w,h,i,a){
  if(!light[i]){
   const v=g.createRadialGradient(0,0,0,0,0,1);
   v.addColorStop(0,'#fcffff');v.addColorStop(.17,tint[i]);
   v.addColorStop(.55,tint[i]+'66');v.addColorStop(1,tint[i]+'00');light[i]=v;
  }
  g.save();g.translate(x,y);g.scale(w,h);g.globalCompositeOperation='screen';
  g.globalAlpha=a;g.fillStyle=light[i];g.fillRect(-1,-1,2,2);g.restore();
 }
 function star(g,x,y,r,i){
  x=round(x);y=round(y);
  g.fillStyle=tint[i];g.fillRect(x-2,y-2,5,5);
  g.fillStyle='#f6fcff';g.fillRect(x-r,y,r*2+1,1);g.fillRect(x,y-r,1,2*r+1);g.fillRect(x-1,y-1,3,3);
 }
 function shard(g,x,y,kind,angle,d){
  g.save();g.translate(round(x),round(y));g.rotate(angle);
  drawFieldAtlas(g,art[1],320,kind*48,192,48,48,-d/2,-d/2,d,d);g.restore();
 }
 // Coordinates refer to the far plate. The crystal seams line up with
 // the veins in the rock and intensify towards the empty doorway.
 const veins=[[95,99,0],[245,195,0],[278,303,0],[404,454,0],[447,181,1],
  [949,425,0],[1106,281,1],[1211,448,1],[1329,454,2],[1374,344,2],
  [1490,322,2],[1584,247,2],[1652,146,2],[1710,234,2],[1763,383,2]];
 function night(g,t,left,width){
  const right=left+width;
  g.save();g.translate(-left,0);
  glow(g,438,185,108,101,1,.24+.04*cos(1.6*t));
  for(const [x,y,i] of veins){
   if(x<left-70||x>right+70)continue;
   const v=.5+.5*sin(2.4*t-x*.021);
   glow(g,x,y,49,62,i,.16+.49*v*v);
   if(v>.65){g.save();g.globalAlpha=(v-.65)*2.8;star(g,x,y,3+round(v*4),i);g.restore()}
  }
  for(let j=0;j<60;j++){
   const x=535+j*79%471,y=round(293-x*.24+sin(1.32*j)*63);
   if(x<left||y<4)continue;
   const a=(.5+.5*cos(2.28*t+j))**5;
   if(a<.11)continue;
   g.globalAlpha=a;star(g,x,y,2+j%4,1);
  }
  const comet=frac(t/9.4)*7;
  if(comet<1){
   for(let j=0;j<24;j++){
    const u=comet-j*.007;if(u<0)break;
    const x=989-u*410,y=10+u*205;
    g.globalAlpha=(1-j/24)*sin(PI*comet);
    if(!j)star(g,x,y,6,0);
    else{g.fillStyle=j%3?'#e0faff':'#b99dff';g.fillRect(round(x),round(y),4,2)}
   }
  }
  // Waterfall, spray and pinpoint reflections in the quiet pool.
  for(let j=0;j<46;j++){
   const u=frac(t*(.75+.09*(j%4))+j*.719);
   const x=795+j*17%22-7*u,y=332+89*u*u;
   g.globalAlpha=.73*sin(PI*u);g.fillStyle=j%2?'#ddfaff':'#7bd4ff';
   g.fillRect(round(x),round(y),1+j%2,4+round(10*u));
   g.globalAlpha=.79*sin(PI*u);
   g.fillRect(round(796+sin(j*2.93)*(16+u*30)),round(435-u*(54+j%23)+70*u*u),2,2);
  }
  for(let j=0;j<58;j++){
   const u=frac(t*.49+j*.69),x=503+j*71%403+sin(u*PI)*11,y=444+j*17%75;
   if(x<left||(y>486&&(x<628||x>821)))continue;
   g.globalAlpha=.69*sin(u*PI);g.fillStyle=j%4?'#76dcff':'#f2ebff';
   g.fillRect(round(x),y,3+j%18,1+j%2);
  }
  // Dark motes rise from the corrupted crystals, out of phase with the stars.
  if(right>1430)for(let j=0;j<39;j++){
   const u=frac(t*(.14+j%5*.02)+j*.74);
   const x=1466+j*29%335-36*u+11*sin(8*u+j),y=546-193*u;
   if(x>right)continue;
   g.globalAlpha=sin(u*PI);g.fillStyle=j%3?'#4b105d':'#f077ff';g.fillRect(round(x),round(y),2+j%2,4);
  }
  g.restore();
 }
 function surface(g,b,i,t,world=1950){
  const {x,y,w}=b,kind=x>=world*.789?2:x>=world*.482?1:0;
  g.save();g.globalAlpha=.87+.055*cos(t*1.9+i);
  drawFieldAtlas(g,art[1],320,0,kind*64,320,64,x-2,y-5,w+4,64);
  g.globalAlpha=1;
  const u=frac(t*.226+i*.314),a=sin(PI*u)**4;
  if(a>.045){
   const px=x+u*w;
   glow(g,px,y+6,49,21,kind,.51*a);g.globalAlpha=.83*a;star(g,px,y+1,6,kind);
  }
  g.restore();
 }
 function floaters(g,t,view,end,world=1950){
  g.save();
  for(let i=0;i<Math.round(33*world/1950);i++){
   const a=.86*t+i*2.17,x=120+i*181%(world-165)+7*sin(a),y=89+i*43%394+14*sin(a*1.36);
   if(x<view-26||x>end+26)continue;
   g.globalAlpha=.46+.21*sin(1.58*a);
   shard(g,x,y,i%3,.58*sin(a)+.2,12+i%5*3);
  }
  g.restore();
 }
 function spray(g,x,y,u,n){
  g.save();g.globalAlpha=min(1,2.1*(1-u));
  for(let j=0;j<n;j++){
   const dx=(j%2?-1:1)*(7+(23+j*27%63)*u);
   const dy=-u*(117+(j*53%101))+133*u*u;
   if(dy>=1)continue;
   if(j%3)shard(g,x+dx,y+dy,j%3,u*(j%2?-4:4)+j,10+j%4*2);
   else star(g,x+dx,y+dy,3,j%2);
  }
  g.restore();
 }
 function sprite(g,k,x,y,dir){
  g.save();g.translate(round(x),round(y));g.scale(dir,1);g.imageSmoothingEnabled=false;
  g.drawImage(art[2],128*(k%4),128*floor(k/4),128,128,-64,-114,128,128);g.restore();
 }
 function shatter(g,d,u){
  g.save();g.translate(d.x,d.y);g.scale(d.scale,d.scale);
  const k=u<.21?12:u<.43?13:u<.7?14:15;
  const v=max(0,(u-.33)/.67);
  if(v>0&&!reduced.matches)spray(g,0,-10,v,14);
  g.globalAlpha=min(1,(1-u)*3.4);
  sprite(g,k,0,reduced.matches?0:-round(29*sin(PI*v)),d.dir);g.restore();
 }
 function slime(g,m,t,view,width){
  if(m.monsterId!=='crystal_slime'||!art?.[2].naturalWidth)return false;
  if(m.x<view-90||m.x>view+width+90)return true;
  if(!m.alive){
   if(m.source==='debug'&&m.death>0)shatter(g,{x:m.x,y:m.y,dir:m.facing||-1,scale:1},max(0,1-m.death/.38));
   return true;
  }
  let k,lift=0;
  if(m.hurt>0)k=m.hurt>.15?10:11;
  else if(t<m.strikeEnd)k=m.strikeEnd-t>.26?8:9;
  else if(m.walking){
   const u=frac((t+m.seed)/.76),v=min(1,max(0,(u-.17)/.63));
   k=u<.17?4:u<.36?5:u<.8?6:u<.94?7:2;
   if(!reduced.matches)lift=round(48*v*(1-v));
  }else{
   const u=reduced.matches?0:frac((t+m.seed)/2.8);
   k=u<.32?0:u<.49?1:u<.73?0:u<.88?2:u<.93?3:0;
  }
  g.save();g.fillStyle='#070826a8';g.beginPath();g.ellipse(m.x,m.y,28-lift*.59,4,0,0,2*PI);g.fill();
  sprite(g,k,m.x,m.y-lift,m.facing||-1);
  if(m.hurt>.24&&!reduced.matches)glow(g,m.x,m.y-32,44,45,0,.89);
  g.restore();return true;
 }
 function forMap(platforms){
  const broken=[];
  let clock,landing,airY,violet=1540;
  function enter(){clock=0;landing=airY=null;broken.length=0}
  enter();
  function shadow(g,p,ground,ledges){
   WindForest.shadow(g,p,ground,ledges);
   if(!reduced.matches&&airY!=null&&p.y>airY&&!p.vy&&p.y<ground&&
     ledges.some(b=>p.y===b.y&&p.x>=b.x-12&&p.x<=b.x+b.w+12))landing={x:p.x,y:p.y,at:clock};
   airY=p.vy?p.y:null;
   if(!landing)return;
   const u=(clock-landing.at)/.46;
   if(u>=1||reduced.matches){landing=null;return}
   glow(g,landing.x,landing.y,97,16,landing.x>violet?2:0,.82*(1-u));
   spray(g,landing.x,landing.y,u,8);
  }
  function burst(m,at,scale){
   // Story removes its kill immediately. Retain just the pose, never a mob.
   if(!m.alive&&m.source!=='debug'&&m.monsterId==='crystal_slime')
    broken.push({x:m.x,y:m.y,dir:m.facing||-1,at,scale});
  }
  function draw(g,view,width,now,state,dy=0,area){
   if(images().some(img=>!img.naturalWidth))return false;
   clock=now;violet=(area?.width??1950)*.789;
   const t=reduced.matches?0:now,end=view+width,far=round(view*520/(area?area.width-width:670));
   g.save();g.imageSmoothingEnabled=false;
   g.drawImage(art[0],far,0,width,550,0,0,width,550);
   if(area)area.trail(g,art[0],view,width);
  else g.drawImage(art[0],view,550,width,170,0,550,width,170);
   if(!depth){
    depth=g.createLinearGradient(0,0,0,720);
    depth.addColorStop(0,'#0301260f');depth.addColorStop(.65,'#0803235c');
    depth.addColorStop(.78,'#09043222');depth.addColorStop(1,'#05031a78');
   }
   g.fillStyle=depth;g.fillRect(0,0,width,720);
   night(g,t,far,width);area?.upper(g,view,width,t);g.translate(-view,0);
   if(area){g.save();g.translate(0,-dy);floaters(g,t,view,end,area.width);g.restore()}
   else floaters(g,t,view,end);
   for(const [i,b] of platforms.entries())if(b.x+b.w+2>=view&&b.x-2<=end&&
    (!area||(b.y+dy>-68&&b.y+dy<730)))surface(g,b,i,t,area?.width);
   for(let i=broken.length-1;i>=0;i--){
    const d=broken[i],u=(now-d.at)/.58;
    if(u>=1){broken.splice(i,1);continue}
    if(d.x+122>view&&d.x-122<end)shatter(g,d,max(0,u));
   }
   g.restore();return true;
  }
  return Object.freeze({draw,images,enter,shadow,slime,burst,sign:WindForest.sign,
   portalHeight:140,place:x=>[min(x,1790),574]});
 }
 return Object.freeze({forMap,ambience});
})();
