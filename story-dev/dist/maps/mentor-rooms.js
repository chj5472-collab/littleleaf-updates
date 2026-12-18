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
 const torches=[[50,246],[261,246],[825,248],[1347,246],[1710,248],[1868,246]];
 function armoury(g,t,left,right){
  lamps(g,t,left,right,torches);
  if(right<1430||left>1680)return;
  const pulse=.3+.045*sin(5*t)+.035*sin(9*t);
  light(g,'fire',1568,381,112,98,pulse);
  light(g,'fire',1568,565,98,12,pulse*.48);
  if(still.matches)return;
  for(let i=0;i<12;i++){
   const age=frac(t*.34+i*.382)*2.94;
   if(age>.68)continue;
   const x=1536+age*92*cos(i*4.17),y=424-age*(72+53*sin(i*7))+age*age*62;
   g.globalAlpha=1-age/.68;g.fillStyle=i%2?'#ffaf39':'#fff7a2';
   g.fillRect(round(x),round(y),2,3);
  }
 }
 let lessonPage=-1;
 function setCandle(page){lessonPage=page}
 function desk(g,t,lit){
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(round(x),round(y),w,h)};
  const oval=(x,y,w,h,color)=>{g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=color;g.fill()};
  const dark='#160e31',gold='#ce8035',hi='#ffdb82',wood='#55264a',bronze='#843c34';
  g.save();g.globalAlpha=1;
  oval(0,65,136,10,'#10042e99');
  for(const x of [-96,96]){
   rect(x-9,0,18,64,dark);rect(x-6,0,12,62,wood);rect(x-6,0,3,62,gold);
   for(const y of [15,24,54,60]){rect(x-12,y,24,5,bronze);rect(x-11,y,22,2,hi)}
  }
  rect(-109,0,218,27,dark);rect(-106,0,212,23,wood);
  for(const x of [-97,-31,35]){
   rect(x,6,62,15,bronze);rect(x+2,7,58,12,dark);rect(x+3,8,55,9,wood);
   rect(x+10,12,42,1,gold);oval(x+31,12,4,4,hi);rect(x+30,11,3,3,'#40e6ef');
  }
  rect(-122,-6,244,12,dark);rect(-120,-6,240,3,hi);rect(-119,-3,238,5,bronze);
  rect(-116,2,232,2,gold);rect(-115,-10,230,4,wood);rect(-111,-11,222,2,'#bb6651');
  for(let i=0;i<3;i++){
   const x=-106+i*3,y=-19-9*i;
   rect(x-1,y-1,42,11,dark);rect(x,y,40,9,['#3f51a3','#873155','#395886'][i]);
   rect(x+8,y+2,30,5,'#e1b287');rect(x+4,y,2,9,hi);
  }
  oval(-36,-12,20,4,dark);oval(-36,-14,18,3,gold);rect(-40,-28,8,14,gold);rect(-38,-28,3,14,hi);
  oval(-36,-28,13,4,bronze);oval(-36,-30,14,3,hi);
  rect(-43,-68,14,38,'#ae6146');rect(-42,-68,10,36,'#ffe1a0');rect(-40,-68,4,34,'#fffad7');rect(-36,-73,2,7,dark);
  oval(38,-12,28,4,bronze);oval(38,-14,24,3,hi);
  oval(38,-34,49,20,gold);oval(38,-35,46,18,'#254281');
  oval(38,-36,50,11,hi);oval(38,-36,48,9,bronze);oval(38,-36,45,8,'#3bbce0');oval(38,-36,40,7,'#1752a6');
  for(let i=0;i<5;i++)rect(7+i*14+3*cos(4*t+i),-36+4*sin(i+2*t),10,1,'#a4fcff');
  light(g,'cool',38,-36,53,43,.5);star(g,38,-21,4,.9);
  function flame(x,y,offset){
   light(g,'fire',x,y-7,42,39,.54+.06*sin(5*t));g.globalAlpha=1;
   for(let j=0;j<16;j+=2){
    const w=round(5*sin((j+2)/17*PI)),h=x+sin(t*6+j*.14+offset)*j*.26;
    rect(h-w,y-j,2*w+1,2,'#ff8f19');
    if(w>1)rect(h-w+2,y-j,2*w-2,2,j<8?'#fffdea':'#ffed69');
   }
  }
  if(lit)flame(-36,-73,0);
  flame(38,-35,1);oval(38,-33,9+sin(t*6),1,'#fff396');
  g.restore();
 }
 function lesson(parent,page){
  setCandle(page);
  if(page>2)return;
  const panel=document.createElement('canvas');
  panel.width=292;panel.height=123;
  panel.style.cssText='display:block;margin:auto;max-width:100%;height:auto;max-height:17vh;object-fit:contain';
  panel.setAttribute('role','img');
  panel.setAttribute('aria-label',page?'꺼진 초와 불빛이 남은 물그릇':'촛불과 물그릇 속 불빛');
  parent.append(panel);
  const g=panel.getContext('2d');
  function frame(now){
   if(!panel.isConnected||!parent.open||lessonPage!==page)return;
   g.clearRect(0,0,292,123);g.save();g.translate(146,112);
   desk(g,still.matches?0:now*.001,page===0);g.restore();
   if(!still.matches)requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 }
 function observatory(g,t,left,right){
  for(const x of [360,1580]){
   if(x+350<left||x-350>right)continue;
   g.save();g.beginPath();g.rect(x-350,0,700,443);g.clip();g.translate(x,90);g.rotate(t*tau/80);
   g.globalAlpha=1;g.fillStyle='#07072b27';
   for(let i=0;i<12;i++){g.rotate(tau/12);g.fillRect(-24,100,48,510)}
   g.restore();
  }
  for(let i=0;i<51;i++){
   const x=960+478*sin(18*i),y=474+29*cos(6.71*i)*cos(18*i);
   if(x<left-12||x>right+12)continue;
   const a=(.5+.5*cos(t*tau*(13+i%9)/80+i*7))**6;
   star(g,x,y,3+i%4,a);light(g,'cool',x,y,12,10,a*.43);
  }
  if(right>1480){
   g.save();g.translate(1575,352);light(g,'violet',0,0,90,90,.54);g.globalAlpha=1;
   for(let k=0;k<4;k++){
    const a=t*tau*(k+1)/80+k*1.98,r=66-10*k,h=r*(.16+.55*Math.abs(cos(a)));
    g.save();g.rotate(.4+k*1.3);g.beginPath();g.ellipse(0,0,r,h,0,0,tau);
    g.strokeStyle='#873c24';g.lineWidth=3.5;g.stroke();g.strokeStyle='#ffdb82';g.lineWidth=1.4;g.stroke();
    const x=cos(2*a)*r,y=sin(2*a)*h;
    g.fillStyle='#ffad47';g.beginPath();g.arc(x,y,5,0,tau);g.fill();star(g,x-2,y-2,3,1);g.restore();
   }
   light(g,'cool',0,0,36,36,.94);star(g,-4,-4,10,1);g.restore();
  }
  if(right>990&&left<1270){g.save();g.translate(1130,482);desk(g,t,lessonPage<=0);g.restore()}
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
  ['warrior',scene('warrior',1920,574,armoury)],['mage',scene('mage',1920,574,observatory)],
  ['archer',scene('archer',2172,571,lodge)],['fighter',scene('fighter',2172,585,dojang)]
 ]);
 return Object.freeze({width:roomWidth,lesson,setCandle,get:job=>rooms.get(job)});
})();
