'use strict';
// Offline only. Tested with @napi-rs/canvas 0.1.100 and sharp 0.35.6.
// node bake.cjs <output-directory>
// Check contact.png and copy neighbors.webp into dist/assets/story/caldeon/avenue.
// Use meta.json for the streetFrames table in dist/maps/harbor.js when the layout changes.
const {join}=require('node:path');
const routeDir=process.argv[2];
if(!routeDir)throw Error('Usage: node bake.cjs <output-directory>');
const fs=require('node:fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),sharp=require('sharp');
const {cos,sin,PI,abs,max,min,round,pow}=Math,TAU=PI*2,clamp=x=>max(0,min(1,x)),sm=x=>(x=clamp(x),x*x*(3-2*x));
const pad=313,ww=520,hh=416;
let g,i,src,t,r,F,X;
const ink='#361e21',edge='#512c23',paper='#fceedd',nut='#a55c2d';
const m=(a,b,u)=>a+(b-a)*u;
function line(points,c,w=3){g.beginPath();for(let n=0;n<points.length;n+=2)n?g.lineTo(points[n],points[n+1]):g.moveTo(points[n],points[n+1]);g.lineWidth=w;g.strokeStyle=c;g.lineJoin=g.lineCap='round';g.stroke()}
function poly(points,c,e,w=3){g.beginPath();for(let n=0;n<points.length;n+=2)n?g.lineTo(points[n],points[n+1]):g.moveTo(points[n],points[n+1]);g.closePath();g.lineJoin='round';if(c){g.fillStyle=c;g.fill()}if(e){g.lineWidth=w;g.strokeStyle=e;g.stroke()}}
function oval(x,y,w,h,c,e,z=3){g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);if(c){g.fillStyle=c;g.fill()}if(e){g.strokeStyle=e;g.lineWidth=z;g.stroke()}}
function rect(x,y,w,h,c,e,z=3){g.fillStyle=c;g.fillRect(x,y,w,h);if(e){g.lineWidth=z;g.strokeStyle=e;g.strokeRect(x,y,w,h)}}
function part(a,b=0){if(a.length===4)g.drawImage(src,...a,a[0],a[1]+b,a[2],a[3]);else{g.save();poly(a);g.clip();g.drawImage(src,0,b);g.restore()}}
function local(x,y,rad,fn,dx=0,dy=0){g.save();g.translate(x+dx,y+dy);g.rotate(rad);g.translate(-x,-y);fn();g.restore()}
function body(top,bottom){part([0,top,313,bottom-top])}
function upper(top,bottom,ang,dx,dy){local(X,bottom,ang,()=>body(top,bottom+1),dx,dy)}
function bulb(x,y,size,c,e){oval(x,y,size,size*.91,c,e,2.7);oval(x-size*.22,y-size*.36,size*.6,size*.31,'#ffdaa3')}
function leg(x,hip,fx,foot,tilt,boot,w,hue,far,style,skin){
 const [u,v,bw,bh,px]=boot;
 const dx=fx-x,ankle=foot-bh*.58,dy=ankle-hip;
 const len=Math.hypot(dx,dy),reach=(F-bh*.58-hip+8)*.52;
 const bend=min(i<4?26:14,Math.sqrt(max(0,reach*reach-len*len/4)));
 const kx=x+dx*.51+bend*dy/len,ky=hip+dy*.51-bend*dx/len;
 const pants=far?hue[0]:hue[1],trousers=far?hue[1]:hue[2];
 // Two joints and a separate boot, with a planted sole on the contact arc.
 const lower=style==='short'?(far?skin[0]:skin[1]):pants;
 line([kx,ky,fx,ankle],ink,w*.77+6);line([kx,ky,fx,ankle],lower,w*.77);
 if(!far)line([kx+4,ky,fx+4,ankle],style==='short'?skin[2]:trousers,w*.26);
 line([x,hip,kx,ky],ink,w+6);line([x,hip,kx,ky],pants,w);
 line([x+4,hip+2,kx+6,ky-2],trousers,w*.4);
 if(i>=4){
  line([kx-9,ky-3,kx+6,ky-6],hue[0],4);line([kx-7,ky+1,kx+3,ky-1],hue[2],2);
  line([x-6,hip+4,kx-6,ky-8],hue[0],4);
 }
 if(style==='short'){
  local(kx,ky,-Math.atan2(kx-x,ky-hip),()=>{
   rect(kx-w*.57,ky-4,w*1.15,10,pants,ink,2.7);line([kx-w*.42,ky-2,kx+w*.52,ky-2],trousers,3)
  })
 }
 local(fx,ankle,tilt,()=>{g.drawImage(src,u,v,bw,bh,fx-px,foot-bh,bw,bh)});
}
const child=[
 {x:173,y:289,hip:175,w:33,arm:[130,161,135,157,149,157,156,161,155,171,162,182,161,194,158,200,137,201,131,188],a:[146,158],shirt:'#ad551a',h:['#532f20','#763e24','#985329'],skin:['#b56841','#f3ab71','#ffca91'],boot:[134,246,39,43,19]},
 {x:174,y:289,hip:181,w:27,arm:[137,164,143,164,158,170,155,180,150,194,142,200,125,195,125,185,136,177],a:[149,166],shirt:'#bd3832',h:['#33243b','#4b3446','#684256'],skin:['#cd8051','#f6b982','#ffd89c'],boot:[130,248,40,41,18]},
 {x:160,y:289,hip:174,w:35,arm:[123,160,128,156,145,159,145,178,150,183,148,196,140,201,121,197,121,180],a:[134,157],shirt:'#256864',h:['#92603c','#c39361','#f5cd8b'],skin:['#7d3b25','#a86438','#da9255'],boot:[121,246,40,43,19]},
 {x:162,y:288,hip:179,w:27,arm:[138,153,158,157,156,169,156,188,148,196,134,195,128,188,135,175],a:[147,157],shirt:'#415980',h:['#242337','#433451','#554669'],skin:['#bd6936','#eea769','#ffca91'],boot:[121,249,39,39,18]}
];
function moveLeg(far,a,bob,run=true){
 const u=(t+(far?.5:0))%1;
 const duty=run?.34:.52,s=clamp((u-duty)/(1-duty));
 const d=run?43:a.step||35;
 const ground=u<duty;
 const x=ground?d*(1-2*u/duty):-d*cos(PI*s)-d*.28*sin(TAU*s);
 const lift=ground?0:sin(PI*s)**1.36*((run?46:19)+(run?21:8)*cos(PI*s));
 const tilt=ground?0:sin(TAU*s)*(run?.43:.23)+(run?.31:.09)*sin(PI*s);
 leg(X+(far?6:-6),a.hip+bob,X+x,F-lift,tilt,a.boot,a.w,a.h,far,run&&!(i%2)?'short':'long',a.skin)
}
function childArm(a,far,amp){
 const [sx,sy]=a.a,angle=far?-amp:amp;
 const cx=far?sx+42:sx,cy=115;
 const ex=cx-Math.sin(angle)*42,ey=cy+Math.cos(angle)*42;
 const fill=far?a.h[1]:a.shirt;
 line([cx,cy,ex,ey],ink,32);line([cx,cy,ex,ey],fill,26);
 line([cx-5,cy-2,ex-4,ey-2],'#ffe09855',10);
 const q=-1.32+angle*.94-(i===1?.46:i===3?.24:0);
 local(sx,sy,q,()=>{part(a.arm)},ex-sx,ey-sy);
 local(ex,ey,angle,()=>{rect(ex-15,ey-8,30,11,'#edd59a',ink,2.8);line([ex-12,ey-5,ex+9,ey-5],paper,3)})
}
function run(){
 const a=child[i];
 // Feet pass beneath the hips, then both leave the ground at the top of each bound.
 const stride=-cos(r+1.26),bob=4+9*cos(r*2-2.12);
 moveLeg(true,a,bob);moveLeg(false,a,bob);
 local(X,172,.135+.037*sin(2*r),()=>{
  childArm(a,true,1.02*stride);
  const right=[204,205,189,196][i];
  part([0,0,313,0,313,132,right,132,right,164,X+24,173,X-24,173,X-28,158,0,156]);
  if(i%2){
   const q=i===1;
   part([X-28,147,X+26,147,X+41,201,X+20,206,X-19,204,X-40,196,X-31,173]);
   poly([X-29,157,X-22,158,X-27,195,X-43,191],q?'#912c29':'#38567c');
   line([X-40,192,X-26,196],q?'#ffbb64':'#ffe0a6',3);
  }else{
   rect(X-27,155,54,21,a.h[1]);
   part([X-13,136,right-2,136,right-2,182,X-14,182]);
   line([X-24,159,X-1,159],ink,11);line([X-24,158,X-1,158],'#89411e',6)
  }
  if(i===3)part([77,119,124,119,109,212,71,216]);
  childArm(a,false,1.02*stride);
 },0,bob)
}
function walk(){
 const a=({4:{hip:173,step:31,boot:[137,277,37,24,15],w:28,h:['#241f2b','#332938','#4a3a45']},8:{hip:184,boot:[128,255,44,45,17],w:30,h:['#231f2d','#31283b','#534058']},9:{hip:181,step:29,boot:[99,254,54,44,21],w:37,h:['#432823','#653b25','#8e5737']},10:{hip:186,step:25,boot:[109,259,41,39,18],w:33,h:['#452d22','#67412b','#8c5731']}})[i];
 const bob=3.6*sin(2*r-1.8)+3;
 if(i===4)local(165,170,.06*cos(r),()=>part([136,160,183,158,168,254,102,251]),0,bob);
 moveLeg(true,a,bob,false);moveLeg(false,a,bob,false);
 local(X,a.hip,.025*sin(r),()=>{
  if(i===4){
   part([0,0,313,0,313,208,214,208,212,171,183,172,166,224,107,212,0,199]);
  }
  if(i===8){
   local(150,120,.12*sin(r+.52),()=>part([63,153,141,126,139,224,61,212]));
   part([50,0,276,0,276,204,215,203,215,188,171,193,173,161,134,152,95,152,64,152]);
   poly([143,146,182,146,180,191,141,185],'#39502b');rect(158,155,22,12,'#794720',ink);
   local(163,115,.64*sin(r+.37),()=>part([145,97,174,104,181,125,178,170,177,192,174,207,151,207,151,174,136,170,147,113]));
  }
  if(i===9)part([0,0,313,0,313,190,203,190,202,175,118,188,93,192,0,182]);
  if(i===10){
   part([65,0,220,0,208,137,179,137,195,199,165,206,103,190,79,189]);
   local(177,146,.13*sin(r+1),()=>part([178,137,243,136,243,300,205,300,206,182,182,162]),0,-max(0,sin(r))*9-bob*.75)
  }
 },0,bob)
}
function gown(){
 const end=i===7?285:299;
 const bob=sin(r*2)*2.1;
 for(let j of [-1,1]){
  const lift=max(0,j*sin(r))*8;
  const x=X+19*j*cos(r);
  rect(x-14,F-35-lift,29,28,'#724326',ink);
  oval(x+5,F-8-lift,21,7,'#663418',ink)
 }
 local(X,end,.018*sin(r),()=>body(0,i===11?291:end),0,bob-(i===11?3:0))
}
function arm(sx,sy,ex,ey,x,y,skin='#f7b47d'){
 line([sx,sy,ex,ey],ink,36);line([sx,sy,ex,ey],'#bc845d',30);line([sx,sy-4,ex+3,ey-4],'#efc785',19);line([sx+1,sy-6,ex+6,ey-5],'#fff1c9',12);
 line([ex,ey,x,y],ink,24);line([ex,ey,x,y],skin,18);line([ex+2,ey-4,x,y-4],'#ffe3aa',6);
 const theta=-Math.atan2(ex-sx,ey-sy);
 local(ex,ey,theta,()=>{line([ex-11,ey-18,ex+4,ey-24],'#d39264',3);rect(ex-18,ey-14,36,17,'#f3cf92',edge);line([ex-15,ey-10,ex+14,ey-10],paper,4)});
 line([ex-1,ey+7,x-3,y+7],'#b46a40',5);bulb(x,y,13,skin,ink);line([x-5,y+3,x+3,y+6],'#c87946',3);line([x+2,y-5,x+7,y-3],'#ffe5b2',3)
}
function sweep(){
 const u=(t*2)%1,f=u<.47?sm(u/.47):1-sm((u-.47)/.53);
 const lift=u<.47?26*sin(u/.47*PI):0;
 const angle=-.14-.38*f;
 const j=sin(r*2),x=206+f*31;
 body(171,307);
 local(162,170,.09+.115*f,()=>{
   poly([136,100,182,95,203,136,200,172,125,177,136,142],'#505325',ink,4);
   line([154,109,145,170],'#75753b',12);line([182,110,188,163],'#b29643',4);
   rect(134,162,65,12,'#713821',ink);rect(174,161,13,12,'#f1b94c',edge);
   body(0,112);
  },0,2*j);
 const root=[x,159], tip=[x-sin(angle)*138,159+cos(angle)*138-lift];
 const top=[x+sin(angle)*72,159-cos(angle)*72];
 line([...top,...tip],ink,12);line([...top,...tip],'#995122',8);line([top[0]-2,top[1],tip[0]-2,tip[1]],'#e8ab57',3);
 const bx=tip[0],by=F-lift;
 poly([bx-16,by-56,bx+6,by-58,bx+42,by-1,bx-24,by-1],'#b46b2d',ink,4);
 for(let k=0;k<12;k++){
  const a=k/11;
  line([bx-14+a*19,by-52,bx-17+a*40,by-29,bx-22+a*62,by-2-(k%3)],['#f7ce71','#894220','#f5ab3c'][k%3],3)
 }
 line([bx-17,by-43,bx+13,by-47],ink,10);line([bx-17,by-43,bx+13,by-47],'#bf3725',6);
 arm(188,107,211+f*9,135,x+5,167);arm(143+7*f,108,158+10*f,155,x+sin(angle)*32,159-cos(angle)*32);
}
function basket(x,y){
 oval(x,y,46,11,'#46231866');
 poly([x-44,y-38,x+44,y-38,x+36,y-4,x-34,y-4],'#b76f31',ink,4);
 for(let j=0;j<4;j++)line([x-39+j*2,y-33+j*8,x+39-j*2,y-33+j*8],j%2?'#e7a75d':'#7d4223',4)
 for(let j=0;j<7;j++)line([x-38+j*13,y-35,x-32+j*11,y-6],'#784325',3);
 for(let j=0;j<4;j++)oval(x-24+j*15,y-37-(j%2)*6,17,12,['#fff6cd','#b0dbdf','#e3794c','#fdfce2'][j],edge,2);
 rect(x-45,y-38,90,8,'#f1bd63',edge)
}
function laundry(){
 // A pair of hand snaps travels down the free edge of the linen.
 const th=r*2,flap=u=>sin(th-u*2.7)+.23*sin(2*th-u*4);
 const x=194+14*cos(th-1),y=133-34*flap(0);
 body(169,305);local(X,165,.08+.055*sin(th-1.4),()=>{
   poly([125,105,184,106,196,126,187,145,205,172,114,175,134,139],'#245467',ink,3);
   line([150,108,145,156],'#49868b',17);rect(133,143,58,10,'#76351c',edge);
   poly([155,151,186,150,202,175,148,176],'#f5dfc2');
   body(0,113);
  });
 basket(75,299);
 let tip=(u,v)=>[x+v*76+(16+15*cos(th-u*2.7))*u+4*sin(v*TAU+u*3),133+111*u-34*flap(u)*(1-u*.34)+7*sin(v*PI)-v*8+sin(v*11+th)*u*3];
 const strip=(a,b)=>{let o=[];for(let k=0;k<=14;k++)o.push(...tip(k/14,a));for(let k=14;k>=0;k--)o.push(...tip(k/14,b));return o};
 arm(178,106,217,143, x+76,y-8);
 poly(strip(0,1),'#fff9e9',ink,5);
 for(let k=0;k<10;k++)poly(strip(k/10,(k+1)/10),['#c3cfdd','#efe4d5','#fffdf2','#fffdf2','#cbd6df','#f5f7ee','#fffdf2','#e1e6e4','#fffdf2','#c5dbdb'][k]);
 for(let j of [.88,.94])line(Array.from({length:14},(_,k)=>tip(j,k/13)).flat(),'#4c93ad',j>.9?5:2);
 line(Array.from({length:14},(_,k)=>tip(0,k/13)).flat(),edge,2);
 arm(142,112,154+8*sin(th),151-14*flap(.05),x,y)
}
function musician(){
 body(198,309);local(166,202,sin(r)*.042,()=>{
  body(0,206);
  oval(164,178,27,14,'#e6a857');for(let j=0;j<4;j++)line([157,191+j*3,224,150+j*3],j%2?edge:'#ffdc86',2);
  local(124,177,.25*sin(r*3),()=>part([111,160,169,159,186,169,187,185,162,191,139,193,139,201,112,207]));
  local(217,155,.06*cos(r),()=>part([215,136,235,121,246,139,243,155,227,167,212,159]),4*sin(r),-2*sin(r))
 })
}
function carpenter(){
 const hit=sm((t-.28)/.12)*(1-sm((t-.48)/.32));
 body(177,309);
 local(X,172,.16*hit-.03,()=>{
  poly([113,94,169,88,182,122,184,183,116,183,113,127],"#3a4158",ink,4);part([0,0,313,0,313,90,184,90,184,110,102,110,95,100,0,97]);line([145,134,175,134],"#695b49",5);rect(120,160,60,10,"#503023",ink);
  rect(171,114,14,52,'#3e4460');line([116,103,116,173],'#c68443',10);
 });
 const ax=185+hit*43,ay=132+hit*45;
 rect(224,204,100,99,'#985025',ink,4);
 for(let j=0;j<5;j++){
  rect(227,207+j*18,94,17,['#a96330','#c57e3b'][j%2],edge,2);
  rect(229,209+j*18,86,4,'#dc9755');
  line([240,218+j*18,284,216+j*18],'#905227',2);
 }
 for(let j of [227,309]){rect(j,204,14,98,'#b36e32',edge,3);for(let k of [211,284])oval(j+7,k,3,3,ink)}
 line([240,283,306,217],ink,16);line([240,283,306,217],'#e79543',11);
 rect(273,191+hit*11,5,13,ink);
 const ang=.33+hit*1.71;
 const hx=ax+sin(ang)*49,hy=ay-cos(ang)*49;
 line([ax-sin(ang)*29,ay+cos(ang)*29,hx,hy],ink,13);line([ax-sin(ang)*29,ay+cos(ang)*29,hx,hy],nut,7);
 local(hx,hy,ang,()=>{poly([hx-24,hy-8,hx-8,hy-11,hx+22,hy-11,hx+22,hy+11,hx+3,hy+11,hx-14,hy+4,hx-25,hy+4],'#656170',ink,3);line([hx-18,hy-5,hx+19,hy-7],'#efebdb',5)});
 arm(140,110,154+hit*35,154,ax,ay)
}
function still(){
 const lineY=[0,0,0,0,0,0,0,0,0,0,197,0,0,175,162,0][i];
 body(lineY-5,311);
 local(X,lineY,.028*sin(r),()=>{
  body(0,lineY+1)
  if(i===14){
   local(167,124,.07*sin(r),()=>part([149,87,189,85,224,91,246,78,247,120,219,159,159,155]));
   if(t<.65){
    const a=sm(t/.65),x=208-43*a;
    poly([196,108,232-70*a,94-19*sin(PI*a),217-43*a,121-13*sin(PI*a),182,139],'#f3d492','#744526',2)
   }
  }
  if(i===13){
   local(186,165,.07*cos(r),()=>part([141,119,175,68,222,44,259,73,239,138,204,169,177,171]))
  }
  if(i===10){
   if(cos(r)>.68) {line([163,63,174,63],ink,3)}
  }
 },0,2*sin(r));
}
const names='copper ribbon curls braid hat sweep linen bread mail apples elder parasol lute flowers scholar carpenter'.split(' ');
const foot=[289,289,289,288,301,301,301,301,301,299,299,302,305,305,306,307];
const center=[173,174,160,162,174,165,151,151,167,152,148,155,159,157,166,151];
const heights=[78,76,77,78,115,104,103,104,106,106,101,118,96,107,105,107];

function pose(k,n){
 const c=createCanvas(ww,hh);
 g=c.getContext('2d');g.imageSmoothingQuality='high';
 F=foot[i];X=center[i];
 g.translate(205-X,366-F);
 t=k/n;r=t*TAU;
 if(k<0)body(2,310);
 else if(i<4)run();
 else if([4,8,9].includes(i))walk();
 else if(i===5)sweep();
 else if(i===6)laundry();
 else if([7,11].includes(i))gown();
 else if(i===12)musician();
 else if(i===15)carpenter();
 else still();
 return c;
}
async function bake(){
 fs.mkdirSync(routeDir,{recursive:true});
 const sheet=await loadImage(join(__dirname,'people.png'));
 const result=[];
 const contact=createCanvas(8*152,16*128);const gc=contact.getContext('2d');gc.fillStyle='#d4c19b';gc.fillRect(0,0,contact.width,contact.height);
 for(i=0;i<16;i++){
  src=createCanvas(313,313);const cg=src.getContext('2d');
  cg.drawImage(sheet,i%4*313,(i>>2)*313,313,313,0,0,313,313);
  const n=[5,6].includes(i)?32:16,moving=i<=4||[7,8,9,11].includes(i);
  const frames=[];
  const scale=heights[i]/(foot[i]-[21,16,20,24,7,16,19,13,15,14,24,5,27,15,14,11][i]);
  const W=round(ww*scale),H=round(hh*scale),oy=round(366*scale),ox=round(205*scale);
  let left=W,right=0,top=H,bottom=0;
  for(let k=0;k<n+moving;k++){
   const c=pose(k===n?-1:k,n);
   let pixels=await sharp(Buffer.from(c.data()),{raw:{width:ww,height:hh,channels:4,premultiplied:true}}).resize(W,H,{fit:'fill',kernel:'lanczos3'}).sharpen({sigma:.51,m1:1,m2:1.7}).raw().toBuffer();
   let minX=W,maxX=0,minY=H,maxY=0;
   for(let j=0;j<W*H;j++){
    const ix=j*4,alpha=pixels[ix+3];if(alpha<62){pixels[ix+3]=0;continue}
    const x=j%W,y=Math.floor(j/W);
    minX=min(minX,x);maxX=max(maxX,x);minY=min(minY,y);maxY=max(maxY,y);
    pixels[ix+3]=min(255,alpha*1.35);
    if(alpha<147)for(let l=0;l<3;l++)pixels[ix+l]=pixels[ix+l]*.76
   }
   const delta=oy-maxY-1;
   const grounded=i>=4||k===n||k%n%(n/2)<n*.34;
   const shift=grounded?delta:max(0,delta-3);
   left=min(left,minX);right=max(right,maxX);top=min(top,minY+shift);bottom=max(bottom,maxY+shift);
   const temp=await loadImage(await sharp(pixels,{raw:{width:W,height:H,channels:4}}).png().toBuffer());
   if(k%(n/8)===0&&k<n) {
     const xx=k/(n/8)*152;gc.fillStyle='#aa8a69';gc.fillRect(xx,i*128+121,152,1);gc.drawImage(temp,xx+57-ox,i*128+121-oy+shift);
   }
   frames.push({temp,shift})
  }
  const w=right-left+3,h=bottom-top+3;
  const row=createCanvas(w*(n+moving),h),gr=row.getContext('2d');
  for(let k=0;k<frames.length;k++){gr.save();gr.beginPath();gr.rect(k*w,0,w,h);gr.clip();gr.drawImage(frames[k].temp,k*w-left+1,1-top+frames[k].shift);gr.restore()}
  result.push({name:names[i],row,w,h,ox:ox-left+1,oy:oy-top+1,n,idle:!!moving});
  if(row.width>3800||w>152)console.log(i,frames.length,w,h)
 }
 fs.writeFileSync(join(routeDir,'contact.png'),contact.toBuffer('image/png'));
 await pack(result);
}
async function pack(result){
 let height=0,width=0;
 // Split 32-frame animations into pairs of 16. Keep walkers and their rest pose together.
 const metadata=[];
 for(const d of result){
  const cols=d.row.width/d.w>24?16:d.row.width/d.w;d.cols=cols;
  width=max(width,cols*d.w);metadata.push([height,d.w,d.h,d.ox,d.oy,d.n,cols]);
  height+=d.h*Math.ceil(d.row.width/d.w/cols)
 }
 const atlas=createCanvas(width,height),ga=atlas.getContext('2d');
 for(let j=0;j<result.length;j++){
  const d=result[j],w=d.cols*d.w,y=metadata[j][0];
  for(let x=0;x<d.row.width;x+=w)ga.drawImage(d.row,x,0,w,d.h,0,y+x/w*d.h,w,d.h)
 }
 console.log(width,height,JSON.stringify(metadata));
 fs.writeFileSync(join(routeDir,'meta.json'),JSON.stringify(metadata));
 fs.writeFileSync(join(routeDir,'masters.png'),atlas.toBuffer('image/png'));
 const path=join(routeDir,'neighbors.webp');
 const info=await sharp(join(routeDir,'masters.png')).webp({quality:88,alphaQuality:90,effort:6,smartSubsample:true}).toFile(path);console.log(info)
}
bake().catch(e=>{console.error(e);process.exit(1)})
