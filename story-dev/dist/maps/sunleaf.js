'use strict';
// The peaceful village is one painting. Camera positions and effect anchors
// are world pixels. The native 3075×720 plate includes the lane at y=574.
const SunleafVillage=(()=>{
 const {sin,cos,PI,round,abs}=Math;
 const phase=x=>x-Math.floor(x);
 const wind=t=>.72+.19*sin(1.27*t)+.12*sin(2.06*t+.4);
 let assets,street,ember,puff;
 // Keep the basin on the lane. Cache a soft-edged crop for each village state.
 const springLayers=new WeakMap();
 function enlargeSpring(g,plate,view,width){
  const left=1921,top=238,w=470,h=342,size=1.72;
  if(view>=left+w||view+width<=left)return;
  let layer=springLayers.get(plate);
  if(!layer){
   layer=surface(w,h);
   const c=layer.getContext('2d');
   c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   c.drawImage(plate,2237+(left-2156)/size,552+(top-552)/size,w/size,h/size,0,0,w,h);
   const mask=surface(w,h),m=mask.getContext('2d');m.translate(-left,-top);m.filter='blur(5px)';m.beginPath();
   m.moveTo(1932,565);m.lineTo(1932,417);m.lineTo(2030,400);
   m.lineTo(2050,350);m.lineTo(2125,346);m.lineTo(2130,331);
   m.lineTo(2080,309);m.lineTo(2066,257);m.lineTo(2122,267);
   m.lineTo(2156,295);m.lineTo(2190,267);m.lineTo(2246,257);
   m.lineTo(2232,309);m.lineTo(2182,331);m.lineTo(2187,344);
   m.lineTo(2263,345);m.lineTo(2305,381);m.lineTo(2317,402);
   m.lineTo(2377,410);m.lineTo(2377,565);m.closePath();m.fill();c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0);
   springLayers.set(plate,layer);
  }
  g.drawImage(layer,left-view,top);
 }
 function images(){
  if(!assets){
   const art=new Image(),legacy=new Image();
   assets=[art,legacy];
   art.src='assets/story/village-panorama.webp';
   legacy.src='assets/story/village.webp';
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
 function prepare(art){
  street=art;
  if(art.naturalWidth!==3075||art.naturalHeight!==720){
   // Older cached panoramas include extra rock below the playfield.
   street=surface(3075,720);
   const g=street.getContext('2d');
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.drawImage(art,0,0,3075,815);
  }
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
  if(near)glow(g,955,461,45,.27+.09*sin(4*t));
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
  for(const [x,y] of [[380,84],[493,139],[676,85],[773,116],[118,333],[2403,344],[2732,302]]){
   if(x<view-20||x>end+20)continue;
   const a=sin(t*2.7+x)*wind(t);
   for(let j=0;j<5;j++){
    const side=j%2?1:-1;
    leaf(g,x+side*4+j*.98*a,y+4*j,side*.8+.22*a+.16*sin(t*4-j),1.2,false);
   }
  }
  for(let i=0;i<36;i++){
   const u=phase(t/(7+i%6)+i*.618),start=i<12?306+i*35:80+i*283%2780;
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
  const [art,plate]=images();
  if(scene==='fire'||scene==='ruins'){
   if(!plate.naturalWidth)return false;
   // The director's effects use the original full-plate roof coordinates.
   g.save();g.translate(-view,0);
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   g.drawImage(plate,0,0,2050,722);
   StoryRaid.village(g,view,t,scene==='ruins');
   g.restore();return true;
  }
  if(!art.naturalWidth)return false;
  if(!street)prepare(art);
  const end=view+width;
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(street,view,0,width,720,0,0,width,720);
  enlargeSpring(g,street,view,width);
  g.translate(-view,0);
  if(view<210)plume(g,t,80,141,71,61,.44);
  if(view<1210&&end>1030)plume(g,t+.7,1077,137,79,54,.64);
  if(view<1480&&end>1320)plume(g,t,1347,128,91,53,.46);
  if(view<1600&&end>1390){
   g.save();g.translate(571,6);forge(g,t,near?.target==='duncan');g.restore();
  }
  for(const x of [905,1020,1232,1774,2525,2661]){
   if(x>view-36&&x<end+36)glow(g,x,x===1232||x===1774?380:411,32,.31+.1*sin(3*t+x));
  }
  // Distant whitewater, behind the flower-grove portal.
  if(view<2075&&end>1970){
   for(let i=0;i<31;i++){
    const u=phase(t*(.98+i%5*.13)+i*.618);
    g.globalAlpha=.5*sin(PI*u);
    dot(g,1981+(i*23%84)+2*sin(i+u*5),298+u*60,1+i%2,4+6*u,'#e6fcff');
   }
   g.globalAlpha=1;
  }
  if(view<2850&&end>2730)plume(g,t+.3,2750,131,70,44,.5);
  breeze(g,t,view,end);
  g.restore();return true;
 }
 function sign(g,x,playerX){
  // Carved timber behind the two existing travel labels on bright wheat.
  const near=abs(playerX-x)<140,y=near?400:422;
  g.save();g.translate(x,0);
  shape(g,'#4a291d',[-64,y+3,-61,y,53,y,73,(y+454)/2,53,454,-61,454,-64,451]);
  shape(g,'#d79040',[-62,y+4,-60,y+2,52,y+2,70,(y+454)/2,52,452,-60,452,-62,449]);
  shape(g,'#80451e',[-60,y+5,51,y+5,65,(y+454)/2,51,450,-60,450]);
  g.save();g.clip();g.imageSmoothingEnabled=false;
  g.drawImage(assets[1],1931,435,48,15,-60,y+4,128,446-y);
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
 return {images,draw,shadows,sign,enlargeSpring};
})();
