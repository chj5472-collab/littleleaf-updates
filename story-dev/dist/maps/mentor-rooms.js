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
 const lookoutLamps=[[337,177],[692,182],[1598,187]];
 let found=0;
 function tray(g,count){
  const dk='#371d11',och='#b66522',hi='#ffd57c';
  const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const oval=(x,y,r,h,color,a=0)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,r,h,a,0,tau);g.fill()};
  g.save();g.globalAlpha=1;oval(0,51,126,10,'#350c0066');
  for(const x of [-88,88]){
   box(x-10,0,20,52,dk);box(x-7,0,14,51,och);box(x-5,0,3,47,hi);box(x-11,42,22,6,dk);box(x-10,42,20,2,hi);
  }
  box(-118,-42,236,67,dk);box(-115,-39,230,61,och);box(-111,-36,222,48,'#623418');
  box(-108,-32,216,42,'#c98c51');box(-116,-42,232,3,hi);box(-117,13,234,3,hi);
  for(let i=0;i<130;i++)box(-107+(i*113)%213,-31+((i*139)%103)%39,i%3+1,1,i%2?'#ffde8566':'#60320e55');
  g.save();g.translate(-68,-10);g.rotate(-.41);oval(0,-7,10,11,dk);box(-9,-8,18,10,dk);box(-8,5,16,9,dk);
  for(let i=-11;i<2;i+=4)box(-8,i,16,1,och);
  g.restore();
  for(let i=0;i<6;i++){
   g.save();g.translate(-28+6*i,2-i%2*5);g.rotate(.78-i*.175);
   box(0,-30,3,30,dk);box(1,-30,1,30,'#929333');g.restore();
  }
  for(let i=0;i<2;i++)oval(61+16*i,-18+i*3,5,10,dk,.34);
  oval(59,-2,4,5,dk,.2);oval(72,1,4,5,dk,.2);
  for(let i=0;i<3;i++){
   const x=i*69-69;box(x-2,18,5,4,dk);
   if(i<count){box(x-24,13,48,3,'#fff6b1');oval(x,19,4,4,hi)}
  }
  g.restore();
 }
 function tracks(parent,count){
  found=count;
  if(!parent)return;
  const panel=document.createElement('canvas');
  panel.width=260;panel.height=77;
  panel.style.cssText='display:block;margin:auto;max-width:100%;height:auto;max-height:11vh;object-fit:contain';
  panel.setAttribute('role','img');panel.setAttribute('aria-label','흙판의 흔적 세 개 중 '+count+'개 확인');
  parent.append(panel);
  const g=panel.getContext('2d');g.translate(130,46);tray(g,count);
 }
 function lodge(g,t,left,right){
  lamps(g,t,left,right,lookoutLamps);
  const wind=sin(t*2.3)+.55*sin(t*5.7);
  g.save();g.globalAlpha=1;g.fillStyle='#42170126';
  for(let k=0;k<5;k++){
   if(k*405+190<left||k*405-190>right)continue;
   for(let j=0;j<28;j++){
    const x=k*405+65*sin(j*32.3)+wind*9+95*cos(j*5),y=522+30*sin(7.1*j)+4*wind;
    g.beginPath();g.ellipse(x,y,16,4,.25*sin(j+wind),0,tau);g.fill();
   }
  }
  if(right>1560){
   g.save();g.translate(1580,364);g.rotate(-.26);
   g.fillStyle='#371d11';g.fillRect(0,-2,117,5);g.fillStyle='#ffd57c';g.fillRect(0,-1,117,2);
   g.translate(89,0);g.rotate(.095*wind);
   for(const s of [-1,1])for(let j=0;j<12;j++){
    g.beginPath();g.moveTo(j*2,s);g.lineTo(10+j*2,s*(5+4*sin(j*.28)));
    g.lineWidth=2.2;g.strokeStyle=j%4===2?'#fee2a1':s<0?'#15bfc2':'#067b80';g.stroke();
   }
   g.restore();
  }
  if(right>1010&&left<1270){g.save();g.translate(1140,482);tray(g,found);g.restore()}
  for(let i=0;i<39;i++){
   const u=frac(t*(3+i%3)*7/480+.618*i),x=(i*337%1890)+u*320+20*sin(u*11+i);
   if(x>left-12&&x<right+12)leaf(g,x,u*620-38+30*sin(i+u*18),i+sin(t*2.7+i)*.9+u*5,1,i%3===0,sin(u*PI)**.4);
  }
  g.restore();
 }
 let steps=[];
 function drill(parent,choice){
  steps=choice.slice();
  if(!parent)return;
  const panel=document.createElement('canvas');
  panel.width=230;panel.height=36;panel.style.cssText='display:block;margin:auto;max-width:100%;height:auto';
  panel.setAttribute('aria-label','발놀림 '+steps.length+' / 4');panel.setAttribute('role','img');
  parent.append(panel);const g=panel.getContext('2d');g.translate(115,25);marks(g);
 }
 function marks(g){
  g.save();g.globalAlpha=1;
  for(let i=0;i<4;i++){
   const x=-75+i*50,n=steps[i];
   g.fillStyle=n==null?'#493132':'#ffe294';g.beginPath();g.ellipse(x,0,19,8,0,0,tau);g.fill();
   if(n==null)continue;
   g.fillStyle='#682310';
   if(n===2){g.fillRect(x-4,-4,3,8);g.fillRect(x+1,-4,3,8)}
   else for(let j=-4;j<=4;j++)g.fillRect(x-1+(n?-1:1)*(3-Math.abs(j)),j,3,1);
  }
  const x=steps.reduce((a,n)=>a+(n===0?1:n===1?-1:0),0)*150-75;
  light(g,'gold',x,-17,33,10,.7);g.globalAlpha=1;g.fillStyle='#ffecae';g.fillRect(x-10,-19,20,4);
  g.restore();
 }
 function dojang(g,t,left,right){
  lamps(g,t,left,right,[[128,166],[1797,166]]);
  const phase=t*tau*11/60,breath=sin(phase);
  light(g,'gold',1203,270,160,140,.13+.03*breath);
  light(g,'gold',1204,526,83,31,.22+.04*breath);
  g.save();g.globalAlpha=1;
  for(const x of [622,1338]){
   if(x<left-105||x>right+105)continue;
   let X=x,Y=119;
   g.fillStyle='#ffc25a';g.fillRect(x-28,Y-4,56,3);
   for(let i=0;i<95;i++){
    const u=i/94,a=(x===622?1:-1)*u*(.23+.28*sin(phase-u*2)+.074*sin(phase*2-u*6));
    X+=2*sin(a);Y+=2*cos(a);
    const w=round((20-2*sin(3*u+phase))*Math.min(1,(95-i)/10)),y=round(Y);
    g.fillStyle='#65102a';g.fillRect(round(X)-w,y,2*w,3);
    g.fillStyle='#af2534';g.fillRect(round(X)-w+2,y,Math.max(1,2*w-5),3);
    g.fillStyle='#d1433f';g.fillRect(round(X+w*.43*sin(u*5+phase)),y,Math.max(1,w>>1),3);
    g.fillStyle='#ffc770';
    if(i===3||i===7||i===76||i===80)g.fillRect(round(X)-w,y,2*w,2);
    if(i>54&&i<72){const d=8-Math.abs(63-i);g.fillRect(round(X)-d,y,2,2);g.fillRect(round(X)+d,y,2,2)}
   }
  }
  g.fillStyle='#fff4b6';
  for(let i=0;i<134;i++){
   const a=frac(t*11/960*(3+i%4)+.618*i),x=550+i*157%795+16*sin(5*a+i)+breath*9;
   if(x<left||x>right)continue;
   g.globalAlpha=(.54+.36*sin(i+breath*1.4))*sin(a*PI)**2;g.fillRect(round(x),round(533-379*a+8*sin(7*a+i)),2,2);
  }
  if(steps.length){g.translate(960,552);marks(g)}
  g.restore();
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
  ['archer',scene('archer',1920,574,lodge)],['fighter',scene('fighter',1920,574,dojang)]
 ]);
 return Object.freeze({width:roomWidth,drill,tracks,lesson,setCandle,get:job=>rooms.get(job)});
})();
