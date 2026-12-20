'use strict';
// Sunleaf's peaceful street. Coordinates below are in the approved 2115×744
// painting, except for the walking lane, camera and actor contact shadows.
const SunleafVillage=(()=>{
 const {sin,cos,PI,round,abs}=Math;
 const tau=2*PI;
 const phase=x=>x-Math.floor(x);
 const wind=t=>.72+.19*sin(1.27*t)+.12*sin(2.06*t+.4);
 const left=660/780,right=900/845;
 let assets,street,expandedStreet,ember,puff;
 const west=760,breakAt=1150,gap=265,total=3075;
 function images(){
  if(!assets){
   const art=new Image();
   const yard=ElinaYard.images();
   assets=[art,yard[0],yard[1],yard[3]];
   art.onload=()=>{if(!street)prepare(art)};
   art.src='assets/story/village.webp';
  }
  return assets;
 }
 function surface(w,h){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  return c;
 }
 function shape(g,ink,points){
  g.beginPath();g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();g.fillStyle=ink;g.fill();
 }
 function dot(g,x,y,w,h,color){
  g.fillStyle=color;g.fillRect(round(x),round(y),w,h);
 }
 // Rebuild only the small areas revealed by the moving parts, once on load.
 // The untouched picture remains the source for all surrounding details.
 function prepare(art){
  const base=surface(2050,720),g=base.getContext('2d');
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';
  // Keep the full forge at 1:1. Counter x=1042 -> 922. Path y=570 -> 574.
  const band=(x,w,at,width)=>{
   g.drawImage(art,x,0,w,1,at,0,width,4);
   g.drawImage(art,x,0,w,716,at,4,width,716);
  };
  band(0,780,0,660);band(780,490,660,490);band(1270,845,1150,900);
  g.setTransform(1,0,0,1,-120,4);
  // A continuous patch of the same blue gradient under both forge plumes.
  const clearing=surface(170,106),patch=clearing.getContext('2d');
  patch.translate(-834,-67);patch.shadowColor='#fff';patch.shadowBlur=9;
  shape(patch,'#fff',[850,173,849,148,861,124,852,106,883,103,894,86,
   939,86,984,100,984,132,923,154,897,173]);
  patch.shadowBlur=0;patch.globalCompositeOperation='source-in';
  patch.drawImage(art,982,67,26,106,834,67,170,106);
  g.drawImage(clearing,834,67);
  // Bakery smoke passes in front of the oak.
  g.setTransform(left,0,0,1,0,4);
  g.save();g.beginPath();g.moveTo(216,176);g.lineTo(218,157);g.lineTo(225,153);
  g.lineTo(222,142);g.lineTo(252,129);g.lineTo(267,111);
  g.lineTo(273,125);g.lineTo(260,145);g.lineTo(244,151);g.lineTo(231,176);g.clip();
  g.drawImage(art,262,148,53,30,214,140,60,37);
  g.drawImage(art,156,102,52,33,217,111,57,34);g.restore();
  g.save();g.translate(238,144);
  for(let j=0;j<4;j++)leaf(g,-4+j*5,2*sin(j*2),.7+j*1.35,1.3,false);
  g.restore();
  g.setTransform(right,0,0,1,1150-1270*right,4);
  // Distant mountain bands behind the four sails. Preserve the base and door.
  g.save();g.translate(2009,288);
  const hills=surface(94,80),sky=hills.getContext('2d');
  // A soft edge blends the distant ridges continuously across the sail sweep.
  sky.drawImage(art,2039,238,75,74,0,0,94,77);
  sky.globalCompositeOperation='destination-in';
  const rim=sky.createRadialGradient(47,45,36,47,45,46);
  rim.addColorStop(0,'#fff');rim.addColorStop(1,'#fff0');
  sky.fillStyle=rim;sky.fillRect(0,0,94,80);
  g.save();g.beginPath();g.moveTo(-47,-45);g.lineTo(47,-45);g.lineTo(47,21);
  g.lineTo(21,30);g.lineTo(12,25);g.lineTo(10,13);
  g.lineTo(-12,13);g.lineTo(-13,25);g.lineTo(-21,30);
  g.lineTo(-47,21);g.clip();g.drawImage(hills,-47,-45);g.restore();
  shape(g,'#746689',[-13,5,10,5,10,21,5,21,5,15,-9,15,-12,22,-14,21]);
  shape(g,'#d0b9a5',[-12,7,7,7,7,20,5,20,5,15,-10,15,-11,22,-13,22]);
  shape(g,'#fff1c8',[-5,7,8,7,10,23,6,23,4,15,-8,15]);
  dot(g,-1,10,2,4,'#665782');dot(g,0,10,1,2,'#938db8');
  shape(g,'#74506c',[-22,9,-9,-8,-3,-8,12,9]);
  shape(g,'#ae5c53',[-19,7,-8,-7,-3,-7,9,7]);
  shape(g,'#ea895c',[-12,6,-7,-7,-3,-7,7,6]);
  shape(g,'#ffbb70',[-7,5,-4,-6,4,5]);g.restore();
  // Uncover the valley behind the garland without touching the gold fountain.
  g.save();g.beginPath();g.moveTo(1392,358);g.lineTo(1435,362);
  g.lineTo(1477,348);g.lineTo(1504,332);g.lineTo(1506,367);
  g.lineTo(1475,384);g.lineTo(1393,390);g.clip();
  g.drawImage(art,1366,367,19,18,1392,357,118,36);
  g.drawImage(art,1344,346,41,17,1455,332,54,27);
  g.restore();
  dot(g,1492,347,3,45,'#845645');dot(g,1493,347,1,45,'#d9b482');
  dot(g,1439,369,1,26,'#877661');
  street=base;
  ember=surface(112,112);
  const light=ember.getContext('2d'),radial=light.createRadialGradient(56,56,0,56,56,56);
  radial.addColorStop(0,'#ffeb88');radial.addColorStop(.4,'#ff983964');radial.addColorStop(1,'#ff681400');
  light.fillStyle=radial;light.fillRect(0,0,112,112);
  puff=surface(28,24);
  const cloud=puff.getContext('2d');
  for(const [x,y,r] of [[8,13,6],[14,14,8],[20,11,6],[15,8,7]]){
   for(let j=-r;j<=r;j++){
    const w=round(Math.sqrt(r*r-j*j));
    dot(cloud,x-w,y+j,2*w+1,1,'#e1e8f3');
   }
  }
  shape(cloud,'#fffdfa',[3,13,3,10,7,8,10,4,16,1,21,4,24,9,19,8,14,10,10,15,5,16]);
 }
 // Expand the walking lane without stretching the existing houses or changing
 // the original painted ground height. Reuse the actual intro cottage art.
 function expand(){
  if(expandedStreet)return expandedStreet;
  const [,valley,lawn,cottage]=images();
  if(!street||![valley,lawn,cottage].every(a=>a.naturalWidth))return null;
  const canvas=surface(total,720),g=canvas.getContext('2d');
  g.imageSmoothingEnabled=true;
  function park(x,w,offset){
   // Crop the existing yard landscape and matching lane, rather than duplicate houses.
   const v=Math.min(valley.naturalWidth,w/1.3);
   g.drawImage(valley,Math.max(0,Math.min(valley.naturalWidth-v,offset)),0,v,valley.naturalHeight,x,0,w,574);
   const l=Math.min(w,lawn.naturalWidth);
   g.drawImage(lawn,Math.min(Math.max(0,offset),lawn.naturalWidth-l),0,l,lawn.naturalHeight,x,429,w,291);
  }
  park(0,west,80);
  park(west+breakAt,gap,Math.floor(valley.naturalWidth*.58));
  g.drawImage(street,0,0,breakAt,720,west,0,breakAt,720);
  g.drawImage(street,breakAt,0,2050-breakAt,720,west+breakAt+gap,0,2050-breakAt,720);
  // Keep the cottage's original aspect and put its door on the left-hand path.
  g.drawImage(cottage,10,152,620,428);
  // Soften the joins on the inserted park strips using a narrow fade of the
  // neighbouring painted columns. No structure is scaled to fill the gap.
  function blend(edge,source,dir){
   const w=22,patch=surface(w,720),ctx=patch.getContext('2d');
   ctx.drawImage(street,source,0,1,720,0,0,w,720);
   ctx.globalCompositeOperation='destination-in';
   const grad=ctx.createLinearGradient(0,0,w,0);
   grad.addColorStop(dir>0?0:1,'#fff');grad.addColorStop(dir>0?1:0,'#fff0');
   ctx.fillStyle=grad;ctx.fillRect(0,0,w,720);
   g.drawImage(patch,dir>0?edge:edge-w,0);
  }
  blend(west,0,-1);
  blend(west+breakAt,breakAt-1,1);
  blend(west+breakAt+gap,breakAt,-1);
  expandedStreet=canvas;return canvas;
 }
 function glow(g,x,y,r,opacity){
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=opacity;
  g.drawImage(ember,x-r,y-r,r*2,r*2);g.restore();
 }
 // Curved, dispersing wakes. Each puff drifts farther with age. Vary the
 // turbulent eddies at the two flues without reversing their shared breeze.
 function plume(g,t,x,y,h,drift,density){
  g.save();g.imageSmoothingEnabled=true;
  g.globalAlpha=density;
  g.drawImage(puff,x-3,y-6,7,7);
  for(let i=0;i<31;i++){
   const age=phase(.33*t+i/31),r=3+age*(12+2.7*sin(10*age-3*t)+1.4*cos(21*age+t));
   const a=t-age*3.03;
   const dx=age*(drift*(.83+.23*wind(a))*(.5+.5*age)+11*sin(a*4.1+x)+5*sin(7.7*a)+3*cos(a*9.1+x));
   const dy=age*h+age*2.5*cos(5*a+x);
   g.globalAlpha=density*(1-age*age)*(.62+.13*sin(i*7.1));
   g.drawImage(puff,x+dx-r,y-dy-r*1.6,2.3*r,r*2);
   if(i%2===0){
    g.globalAlpha*=.52;
    const curl=sin(age*12-a*1.4+x);
    g.drawImage(puff,x+dx-r*(.8+curl),y-dy-r*1.55,r*1.48,r*1.3);
   }
  }
  g.restore();
 }
 function forge(g,t,near){
  const pulse=.45+.18*sin(t*8)+.087*sin(t*17.9)+.09*cos(t*27);
  glow(g,914,443,57,pulse);
  // Stagger the ignition of tongues behind the existing row of coals.
  for(let i=0;i<9;i++){
   const x=887+7*i,f=1-abs(4-i)*.18,y=452-9*f+sin(i*4+t*6)*1.5;
   const h=(15+9*sin((6.6+i*.22)*t+2.3*i)+4*sin(13*t+i))*f+4;
   const lean=3.4*sin(8*t+1.6*i);
   for(let j=0;j<h;j+=2){
    const u=j/h,w=round((1-u)*(6+1.8*sin(9*t+i+u*6)));
    const cx=x+lean*u+u*3*sin(11*t+u*7+i);
    dot(g,cx-w,y-j,w*2+1,2,u>.71?'#ff6812':u>.35?'#ffad09':'#ffe134');
    if(w>=2)dot(g,cx-w/2,y-j,w,2,u<.28?'#ffffb0':'#ffe950');
   }
  }
  for(let i=0;i<13;i++){
   const u=phase(t*(.8+i%4*.19)+i*.618),x=892+i*13%42+sin(7*u+i)*4;
   g.globalAlpha=sin(u*PI);
   dot(g,x,451-(28+i*9%24)*u,1+i%2,2+i%3,i%2?'#fff2a1':'#ffc01a');
  }
  g.globalAlpha=1;
  glow(g,1174,394,34,.37+.12*sin(3*t));
  if(near){
   glow(g,1045,490,48,.62+.17*sin(4*t));
   glow(g,1037,345,60,.49+.09*sin(4*t));
  }
 }
 // The sails turn as one wheel about the fixed axle. Integrating the gusts
 // keeps angular velocity continuous even when the camera leaves the mill.
 function mill(g,t){
  g.save();g.translate(2009,288);
  g.rotate(-PI/4+.67*t-.09*cos(1.27*t)-.035*cos(2.06*t+.4));
  for(let i=0;i<4;i++){
   g.rotate(PI/2);
   dot(g,0,-1,36,3,'#795e64');dot(g,3,-1,31,1,'#dab083');
   shape(g,'#766b83',[9,-2,35,-4,36,4,9,2]);
   shape(g,'#fff7db',[10,-1,34,-3,35,3,10,1]);
   dot(g,11,0,24,1,'#cfb9a5');
   for(let j=0;j<5;j++)dot(g,14+5*j,-1-Math.floor(j/2),1,3+2*Math.floor(j/2),'#b6a49c');
  }
  g.restore();
  dot(g,2006,285,6,6,'#755064');dot(g,2007,285,4,4,'#da854f');dot(g,2008,285,2,2,'#ffe09c');
 }
 const rope=[[1389,357],[1412,364],[1431,365],[1448,363],[1464,359],[1483,352],[1505,340]];
 const silks=[
  ['#be4840','#fa7065','#ffb488'],['#bc5145','#ff9276','#ffce97'],
  ['#b35242','#ec7954','#ffc085'],['#c6823a','#ffe083','#fff7c7'],
  ['#b16b3a','#edac4c','#ffe58f'],['#bf5431','#ff9551','#ffd798']
 ];
 function pennants(g,t){
  g.lineWidth=1.6;g.strokeStyle='#97572d';g.beginPath();
  for(const [x,y] of rope)g.lineTo(x,y);
  g.stroke();
  for(let i=0;i<6;i++){
   const [ax,ay]=rope[i],[bx,by]=rope[i+1],colors=silks[i];
   const wave=t*4.5-i*.92,air=wind(t-i*.065);
   let l=ax+1,r=bx-1,ly=ay,ry=by;
   // Hinged at the rope. Successive folds lag farther down the cloth.
   for(let j=1;j<=9;j++){
    const u=j/9,s=sin(wave-3.4*u),bend=u*air*(6+6*s);
    const x=(ax+bx)*.5+bend,y=(ay+by)*.5+u*(21+2*cos(wave-2*u))-bend*bend*.027;
    const w=(bx-ax-2)*.5*(1-u),v=(by-ay)*.5*(1-u);
    shape(g,colors[j===1||s>.75?2:s<-.76?0:1],[l,ly-.5,r,ry-.5,x+w,y+v,x-w,y-v]);
    shape(g,colors[0],[l,ly,l+1,ly,x-w+1,y-v,x-w,y-v]);
    l=x-w;ly=y-v;r=x+w;ry=y+v;
   }
  }
 }
 function fountain(g,t){
  g.save();
  for(const side of [-1,1]){
   const outlet=1416+side*40,basin=1416+side*56;
   g.globalCompositeOperation='source-over';
   for(let k=0;k<23;k++){
    const u=(k+.5)/23,swirl=sin(17*u-9*t+side);
    const x=outlet+side*(16*u*(1.65-.65*u)+swirl);
    g.globalAlpha=.5+.18*swirl;
    dot(g,x-1,410-6*u+78*u*u,3,2+round(6*u),swirl<0?'#1db7f9':'#9ffaff');
   }
   g.globalCompositeOperation='screen';
   // A ballistic stream from each curled leaf tip, thin at the crest,
   // stretching as it accelerates into the bowl.
   for(let lane=0;lane<4;lane++){
    for(let k=0;k<6;k++){
     const u=phase((1.2+lane*.081)*t+k/6+lane*.37+side*.14);
     const x=outlet+side*((13+lane*2)*u*(1.65-.65*u))+sin(t*7+lane+u*11);
     const y=410-6*u+78*u*u;
     g.globalAlpha=(.43+.49*sin(u*PI))*(lane%2?.92:.69);
     dot(g,x,y,1+lane%2,1+round(6*u),lane%2?'#faffff':'#69dfff');
    }
   }
   for(let i=0;i<17;i++){
    const u=phase((1.55+i%5*.29)*t+i*.726+side*.2);
    g.globalAlpha=.94*(1-u*u);
    dot(g,basin+(i%2?1:-1)*(5+i*7%20)*u,482-4*u*(1-u)*(4+i*11%15),
     1+i%2,2,i%3?'#c6f9ff':'#ffffff');
   }
   for(let i=0;i<3;i++){
    const u=phase(t*1.42+i/3+.12*side);
    g.globalAlpha=.87*(1-u);
    g.beginPath();g.ellipse(basin,483,3+u*20,1+u*3,0,0,tau);
    g.lineWidth=1.45;g.strokeStyle='#baffff';g.stroke();
   }
   for(let i=0;i<4;i++){
    const u=phase(2.1*t+i*.326+side*.23);
    g.globalAlpha=.8*(1-u);
    dot(g,basin+i*3-6,490+u*u*19,1,3+round(u*3),'#c0f7ff');
   }
  }
  for(let i=0;i<19;i++){
   const s=Math.max(0,sin(t*4.6+i*2.17))**8;
   const x=1344+i*67%145,y=478+i*37%10;
   g.globalAlpha=.96*s;
   dot(g,x,y,3+i%4,1,'#ebffff');
   if(i%4===0)dot(g,x+2,y-2,1,5,'#ffffff');
  }
  g.restore();
 }
 function leaf(g,x,y,a,z,gold){
  g.save();g.translate(round(x),round(y));g.rotate(a);
  g.scale(z,z*(.22+.78*abs(cos(2.3*a))));
  dot(g,-5,-1,10,3,gold?'#b96a0c':'#446827');
  dot(g,-3,-3,7,6,gold?'#df9919':'#86ac26');
  dot(g,-6,1,3,2,'#84902d');dot(g,3,-3,3,2,gold?'#ffcb39':'#c7d92e');
  dot(g,-3,0,5,1,gold?'#ffec6d':'#e1f455');dot(g,0,-1,4,1,'#fff39c');
  g.restore();
 }
 function breeze(g,t,view,end){
  // Trailing sprigs along the oak and the climbing ivy.
  for(const [x,y] of [[148,222],[313,125],[489,47],[521,20],[1087,347],[1508,301],[1654,279]]){
   if(x<view-20||x>end+20)continue;
   const a=sin(t*2.7+x)*wind(t);
   for(let j=0;j<5;j++){
    const side=j%2?1:-1;
    leaf(g,x+side*4+j*.98*a,y+4*j,side*.8+.22*a+.16*sin(t*4-j),1.2,false);
   }
  }
  for(let i=0;i<26;i++){
   const u=phase(t/(7+i%6)+i*.618),start=i<12?25+i*37:600+i*283%1350;
   const x=start+u*(136+i*37%188)+18*sin(t*.82+u*14+i)*wind(t);
   if(x<view-12||x>end+12)continue;
   const sy=i<12?56+i%4*25:127+i*97%165;
   const y=sy+(564-sy)*u+6*cos(u*11+i+t*.9);
   g.globalAlpha=Math.min(1,u*9,(1-u)*9)*.96;
   leaf(g,x,y,t*(1.24+i%3*.36)+2.5*sin(u*7+i),.64+i%4*.21,i%4===2);
  }
  g.globalAlpha=1;
 }
 function draw(g,view,t,scene,width=1280,near=false){
  const [plate]=images();
  if(!plate.naturalWidth)return false;
  if(scene==='fire'||scene==='ruins'){
   // The director's effects use the original full-plate roof coordinates.
   g.save();g.translate(-view,0);
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.drawImage(plate,0,0,2050,722);
   StoryRaid.village(g,view,t,scene==='ruins');
   g.restore();return true;
  }
  if(!street)prepare(plate);
  const expanded=expand();if(!expanded)return false;
  const end=view+width;
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(expanded,view,0,width,720,0,0,width,720);
  g.translate(-view,4);
  // Each animated detail remains pinned to its original building.
  g.save();g.translate(west,0);
  const v1=view-west,e1=end-west;
  if(v1<350&&e1>0){
   g.save();g.scale(left,1);
   plume(g,t+.7,223,177,68,67,.77);
   glow(g,351,435,39,.34+.11*sin(4*t));g.restore();
  }
  g.save();g.translate(-120,0);
  if(v1<879&&e1>720){
   plume(g,t,855,173,92,69,.76);
   plume(g,t+2,891,173,73,73,.59);
  }
  if(v1<1090&&e1>736)forge(g,t,near);
  g.restore();
  g.restore();
  g.save();g.translate(west+gap,0);
  const v2=view-west-gap,e2=end-west-gap;
  if(e2>1180&&v2<2050){
   g.save();g.translate(1150,0);g.scale(right,1);g.translate(-1270,0);
   glow(g,1315,404,30,.38+.14*sin(3*t+.9));
   if(e2>1200&&(typeof Windhaven==='undefined'||!window.LeafSprings?.snapshot()))fountain(g,t);
   if(e2>1270)pennants(g,t);
   if(e2>1528)glow(g,1658,433,35,.38+.12*sin(3.2*t));
   if(e2>1886)mill(g,t);
   g.restore();
  }
  g.restore();
  for(const [start,finish,offset] of [[0,breakAt,west],[breakAt,2050,west+gap]]){
   if(end<=start+offset||view>=finish+offset)continue;
   g.save();g.translate(offset,0);g.beginPath();g.rect(start,-4,finish-start,720);g.clip();
   breeze(g,t,view-offset,end-offset);g.restore();
  }
  g.restore();
  return true;
 }
 function sign(g,x,playerX){
  // Carved timber behind the two existing travel labels on bright wheat.
  const near=abs(playerX-x)<140,y=near?400:422;
  g.save();g.translate(x,0);
  shape(g,'#4a291d',[-64,y+3,-61,y,53,y,73,(y+454)/2,53,454,-61,454,-64,451]);
  shape(g,'#d79040',[-62,y+4,-60,y+2,52,y+2,70,(y+454)/2,52,452,-60,452,-62,449]);
  shape(g,'#80451e',[-60,y+5,51,y+5,65,(y+454)/2,51,450,-60,450]);
  g.save();g.clip();g.imageSmoothingEnabled=false;
  g.drawImage(assets[0],1931,435,48,15,-60,y+4,128,446-y);
  dot(g,-60,y+4,128,446-y,'#38160791');g.restore();
  for(const edge of [-57,50]){
   dot(g,edge,y+7,3,4,'#34191a');dot(g,edge,y+7,2,2,'#ffd37b');
   dot(g,edge,445,3,4,'#34191a');dot(g,edge,445,2,2,'#ffd37b');
  }
  g.restore();
 }
 // NPC feet and their shadow move together in StoryActors.sprite.
 function shadows(g,hero,_marker,ground){
  const lift=Math.max(0,ground-hero.y);
  g.save();
  g.globalAlpha=1/(1+lift/94);
  ellipse(g,hero.x,ground,25+lift*.025,4,'#62381954');
  ellipse(g,hero.x,ground,14,2,'#53261861');
  g.restore();
 }
 return {images,draw,shadows,sign};
})();
