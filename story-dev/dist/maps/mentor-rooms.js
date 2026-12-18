'use strict';
// Four first-job interiors. StoryTrial owns conversation and job changes.
// All coordinates for the animated details are measured on the original art.
const MentorRooms=(()=>{
 const {sin,cos,round,floor,PI}=Math,tau=2*PI;
 const still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const frac=t=>t-floor(t);
 const palettes={
  fire:['#fff3a0','#ff7a16'],gold:['#fffbc2','#ffbd44'],cool:['#edffff','#48cffa'],
  violet:['#ffeaff','#b150ff'],forest:['#fffed6','#c6ff59'],shade:['#0d1124','#101127']
 };
 const lights=new Map();
 function light(g,id,x,y,rx,ry,a){
  if(a<=0)return;
  let gradient=lights.get(id);
  if(!gradient){
   gradient=g.createRadialGradient(0,0,0,0,0,1);
   const [center,rim]=palettes[id];
   gradient.addColorStop(0,center);
   gradient.addColorStop(id==='shade' ? .47 : .21,rim);
   gradient.addColorStop(1,rim+'00');
   lights.set(id,gradient);
  }
  g.save();g.translate(x,y);g.scale(rx,ry);
  if(id!=='shade')g.globalCompositeOperation='screen';
  g.globalAlpha=a;g.fillStyle=gradient;g.fillRect(-1,-1,2,2);g.restore();
 }
 function star(g,x,y,r,a){
  if(a<.07)return;
  x=round(x);y=round(y);
  g.globalAlpha=a;g.fillStyle='#ffffdb';
  g.fillRect(x-r,y,2*r+1,1);g.fillRect(x,y-r-1,1,2*r+3);
  g.fillRect(x-1,y-1,3,3);
 }
 function lamps(g,t,left,right,points){
  for(const [x,y] of points){
   if(x+70<left||x-70>right)continue;
   const wave=.32+.095*sin(t*3.7+x)+.05*sin(t*7.2-y);
   light(g,'gold',x,y,70,79,wave);
  }
 }
 const sconces=[[110,370,30],[768,370,29],[1442,370,29],[1968,445,43],[2107,371,29]];
 const candles=[[1628,124],[1687,103],[1775,97],[1864,99],[1922,126]];
 function citadel(g,t,left,right){
  lamps(g,t,left,right,candles);
  for(const [x,y,r] of sconces){
   if(x+r*3<left||x-r*3>right)continue;
   const pulse=.45+.08*sin(t*7+x)+.1*sin(11*t+y);
   light(g,'fire',x,y-23,3*r,3.7*r,pulse);
   light(g,'fire',x,513,1.6*r,16,pulse*.44);
   // Tongues rise from the coals, narrow and tip sideways as they cool.
   for(let i=0;i<9;i++){
    const u=frac(t*(1.2+i%3*.17)+i*.382+x*.03);
    const dx=r*.84*cos(4.4*i),h=r*(1.85-Math.abs(dx/r))*(.65+.3*sin(7*t+i));
    const base=x+dx+u*6*sin(6*t+i);
    for(let k=0;k<6;k++){
     const a=(k+1)/6,w=round(8-7*a);
     g.globalAlpha=(1-u*u)*.78;g.fillStyle=k<2?'#fff79b':k<4?'#ffbf28':'#ff7010';
     g.fillRect(round(base+5*sin(a*5-i+t*7)-w/2),round(y-4-u*h-a*17),w,4);
    }
    const v=frac(t*(.34+.027*i)+.63*i);
    g.globalAlpha=sin(v*PI);g.fillStyle=i%2?'#ffae39':'#ffefac';
    g.fillRect(round(x+dx+16*sin(v*8+i)),round(y-29-v*(64+9*i)),2,4);
   }
  }
  if(left<570){
   const u=frac(t*.22);
   star(g,334+61*u,307-62*u,7,sin(PI*u)**6);
   light(g,'gold',441,134,44,83,.17+.09*cos(t*1.8));
  }
 }
 const crystalLamps=[[34,286],[392,367],[460,256],[594,70],[764,36],[2104,57]];
 const orbits=[[269,272,126,30,-.36,1],[1579,224,124,38,-.47,-1]];
 function observatory(g,t,left,right){
  lamps(g,t,left,right,crystalLamps);
  for(const [x,y,rx,ry,tilt,direction] of orbits){
   if(x-rx>right||x+rx<left)continue;
   const phase=t*.87*direction;
   light(g,x<500?'cool':'violet',x,y,112,128,.31+.11*sin(2*t+x));
   g.save();g.translate(x,y);g.rotate(tilt);
   for(let j=0;j<2;j++)for(let k=0;k<13;k++){
    const a=phase+j*PI-k*.035*direction,px=cos(a)*rx,py=sin(a)*ry;
    const alpha=(.71+.29*sin(a))*(1-k/13);
    if(!k){
     light(g,'cool',px,py,20,20,alpha);
     star(g,px,py,7,alpha);
    }else{
     g.globalAlpha=alpha;g.fillStyle='#adfaff';g.fillRect(round(px),round(py),2,2);
    }
   }
   g.restore();
  }
  light(g,'violet',1578,488,40,38,.18+.09*cos(t*2));
  light(g,'cool',1070,155,116,112,.14+.07*sin(t*.96));
  for(let j=0;j<32;j++){
   const x=964+(j*197)%417;
   if(x<left||x>right)continue;
   star(g,x,80+(j*71)%154,2+j%4,(.5+.5*sin(1.9*t+7*j))**5);
  }
 }
 // A tumbling leaf changes its projected width as it turns into the wind.
 function leaf(g,x,y,a,size,red,opacity){
  g.save();g.translate(round(x),round(y));g.rotate(a);g.scale(size,size*(.26+.74*Math.abs(cos(a*1.8))));
  g.globalAlpha=opacity;g.fillStyle=red?'#a33925':'#38721e';
  g.fillRect(-7,-1,15,3);g.fillRect(-4,-3,9,6);
  g.fillStyle=red?'#f87a27':'#93cc2f';g.fillRect(-5,-2,10,3);g.fillRect(-2,-4,5,2);
  g.fillStyle=red?'#ffdb5a':'#eafd76';g.fillRect(-4,0,10,1);
  g.restore();
 }
 const lodgeLamps=[[409,117],[747,138],[1422,131],[1765,109]];
 function lodge(g,t,left,right){
  lamps(g,t,left,right,lodgeLamps);
  if(left<1260&&right>1120){
   g.fillStyle='#ddffff';
   for(let j=0;j<46;j++){
    const u=frac(t*(.72+.06*(j%6))+j*.47),near=j<27;
    const x=near?1131+j*17%57:1223+j*23%29,y=near?318:275;
    g.globalAlpha=.66*sin(PI*u);
    g.fillRect(x,round(y+u*u*(near?65:80)),2,round(3+9*u));
   }
   light(g,'cool',1155,385,53,14,.32+.16*sin(5*t));
  }
  for(let j=0;j<29;j++){
   const u=frac(t*.09+j*.394),x=192+j*357%1840+19*cos(8*u+j);
   if(x<left-15||x>right+15)continue;
   const a=(.5+.5*cos(t*2.4+j*1.9))**2;
   if(a<.12)continue;
   const y=421-(j*41%113)-36*sin(u*tau+j);
   light(g,'forest',x,y,12,12,a*.73);star(g,x,y,1,a);
  }
  for(let i=0;i<13;i++){
   const u=frac(t*(.093+.008*(i%4))+i*.324);
   const x=(i%3===0?1836:794)+(i%3===0?170:390)*frac(i*.31)+74*u+21*cos(10*u+i);
   if(x>left-12&&x<right+12)leaf(g,x,91+u*303,9*u+i,.68,false,sin(u*PI));
  }
 }
 const paperLamps=[[152,159],[255,154],[334,203]];
 function dojang(g,t,left,right){
  lamps(g,t,left,right,paperLamps);
  light(g,'gold',1293,219,144,99,.17+.05*sin(1.2*t));
  if(right>1230&&left<1375){
   for(let i=0;i<14;i++){
    const u=frac(i*.37+.22*t);
    g.globalAlpha=.45*sin(PI*u);g.fillStyle='#fff4aa';
    g.fillRect(round(1260+i*31%92+6*cos(u*tau)),511+floor(63*u),4+i%11,2);
   }
  }
  for(let j=0;j<24;j++){
   const u=frac(.081*t+j*.391),x=1507-u*919+35*sin(10*u+j);
   if(x<left-16||x>right+16)continue;
   const y=135+67*(j%5)+92*u+28*cos(u*13+j);
   leaf(g,x,y,j+9*u+.55*sin(12*u+j),.64+.16*(j%4),j%5!==0,sin(u*PI)**.5);
  }
 }
 // A room owns a single opaque full-width plate. Release the reference to
 // the previous plate on the next room visit, keeping returns to the same
 // instructor cheap. The field loader waits for this image before drawing.
 let active,images;
 function load(job){
  if(active!==job){
   const plate=new Image();
   plate.src='assets/story/mentor-rooms/'+job+'.webp';
   active=job;images=[plate];
  }
  return images;
 }
 const roomWidth=1920,exitX=roomWidth-150;
 function scene(job,width,edge,paint){
  const sx=roomWidth/width,sy=574/edge;
  function draw(g,view,w,t,mentorX,hasExit){
   const [plate]=load(job);
   if(!plate.naturalWidth)return false;
   g.save();g.imageSmoothingEnabled=true;
   // Use the whole original plate. Its animated details use the same scale.
   const src=plate.naturalWidth/roomWidth;
   g.drawImage(plate,view*src,0,w*src,720,0,0,w,720);
   g.translate(-view,0);
   g.save();g.scale(sx,sy);
   paint(g,still.matches?0:t,view/sx,(view+w)/sx);
   g.restore();
   // Contrast under the existing talk prompt, not a second set of labels.
   if(mentorX+169>view&&mentorX-169<view+w)light(g,'shade',mentorX,413,169,65,.74);
   if(view<277)light(g,'shade',90,425,187,70,.8);
   if(hasExit&&view+w>exitX-200)light(g,'shade',exitX,425,200,70,.8);
   g.restore();
   return true;
  }
  return Object.freeze({images:()=>load(job),draw});
 }
 const rooms=new Map([
  ['warrior',scene('warrior',2167,582,citadel)],['mage',scene('mage',2172,543,observatory)],
  ['archer',scene('archer',2172,571,lodge)],['fighter',scene('fighter',2172,585,dojang)]
 ]);
 return Object.freeze({width:roomWidth,get:job=>rooms.get(job)});
})();
