// Run with node + @napi-rs/canvas from repository root. Reproducible transparent 2024px masters.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs');
const {sin,cos,PI,pow,abs,min,max}=Math,clamp=x=>max(0,min(1,x)),tau=2*PI;
const dir='overlay/dist/assets/qi-ult/';
fs.mkdirSync('source',{recursive:true});fs.mkdirSync(dir,{recursive:true});
const canvas=createCanvas(2024,2024),g=canvas.getContext('2d'),small=createCanvas(1024,1024),q=small.getContext('2d');
const cyan='#25eaff',blue='#125aff',gold='#ffac21',white='#faffff';
function glow(x,y,w,h,c,a){
 if(a<=0||w<=0||h<=0)return;
 g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha=clamp(a);
 let s=g.createRadialGradient(0,0,0,0,0,1);
 for(const [k,u] of [[0,'ff'],[.23,'ba'],[.56,'51'],[1,'00']])s.addColorStop(k,c+u);
 g.fillStyle=s;g.fillRect(-1,-1,2,2);g.restore();
}
function stroke(c,w,a){g.lineWidth=w;g.strokeStyle=c;g.globalAlpha=clamp(a);g.stroke();}
function arc(x,y,w,h,start,end,width,c,a){
 g.beginPath();g.ellipse(x,y,w,h,0,start,end);stroke(c,width*4,a*.18);stroke(c,width*1.6,a*.6);stroke(white,width*.65,a);
}
function flame(x,y,bx,by,w,c,a){
 let d=Math.hypot(x,y)||1,nx=-y/d*w,ny=x/d*w;
 g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(bx+nx,by+ny,x,y);g.quadraticCurveTo(bx-nx,by-ny,0,0);g.fillStyle=c;g.globalAlpha=clamp(a);g.fill();
}
for(let i=0;i<48;i++){
 let seed=973;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const t=(i+.25)/48,u=1-pow(1-clamp(t*1.85),4),fade=1-clamp((t-.28)/.70),power=fade*fade;
 g.clearRect(0,0,2024,2024);g.save();g.translate(1012,1660);g.scale(1,-1);g.globalCompositeOperation='lighter';
 glow(0,100,970,940,blue,power);glow(0,15,990,170,cyan,power);
 // Hemispherical shock fronts, ground rings and an expanding turbulent plasma shell.
 for(let k=0;k<3;k++){
  let b=clamp((t-k*.081)*1.72),r=(1-(1-b)**3)*934;
  if(b<=0||b>=1)continue;
  arc(0,12,r,r*.18,0,tau,14*(1-b)+2,k===1?gold:cyan,1-b);
  arc(0,0,r*.94,r*1.15,0,PI,11*(1-b)+1,k===0?gold:cyan,(1-b)*.87);
 }
 for(let k=0;k<128;k++){
  let a=PI*rand(),v=.50+.43*rand(),delay=.17*rand(),s=clamp((t-delay)*1.7),r=(1-(1-s)**3)*v;
  let x=cos(a)*860*r,y=sin(a)*1280*r,w=(80+rand()*140)*sin(PI*s);
  glow(x,y,w,w*1.2,k%6?blue:gold,.21*fade);
  glow(x*.88,y*.87,w*.7,w,cyan,.24*power);
 }
 for(let k=0;k<96;k++){
  let a=.04+rand()*(PI-.08),v=.35+.63*rand(),s=clamp((t-rand()*.16)*1.54),r=(1-(1-s)**4)*v;
  let x=cos(a)*930*r,y=sin(a)*1530*r,w=(16+rand()*83)*(1-s),bend=sin(a*13+t*9)*110*r;
  if(!r||s>=1)continue;
  let c=k%7===0?gold:k%3?cyan:blue;
  flame(x,y,x*.45+bend,y*.45,w*1.8,c,.15*fade);
  flame(x,y,x*.45+bend,y*.45,w*.65,c,.64*fade);
  flame(x*.89,y*.89,x*.4+bend*.86,y*.4,w*.26,white,power*.62);
 }
 // Jagged, branching discharge paths following the expanding pressure front.
 for(let k=0;k<9;k++){
  const a=(k+.45)*PI/9,r=u*(.79+rand()*.17),x=cos(a)*957*r,y=sin(a)*1540*r;
  let px=0,py=0;g.beginPath();g.moveTo(0,0);
  for(let j=1;j<=20;j++){
   let b=j/20,shake=sin(PI*b)*r*(rand()-.5)*160*sin(11*t+j*7+k);
   let xx=x*b+sin(a)*shake,yy=y*b-cos(a)*shake;
   g.lineTo(xx,yy);if(j%4===0){g.lineTo(xx+(xx-px)*.5+shake,yy+40*r);g.moveTo(xx,yy);}
   px=xx;py=yy;
  }
  let f=power*(.75+.25*sin(t*39+k));stroke(gold,28,f*.25);stroke(gold,10,f);stroke(white,4,f);
 }
 for(let j=0;j<10;j++){
  let s=clamp((t-.02*j)*1.36),r=(1-(1-s)**3)*(700-j*21),a=t*6+j*2.4;
  if(s>0&&s<1)arc(0,s*(800+j*48),r,r*.21,a,a+3.5,9*(1-s)+1,j%3?cyan:gold,fade*.92);
 }
 glow(0,0,920,135,white,fade);glow(0,65,670*u,970*u,cyan,power*1.55);
 glow(0,65,525*u,770*u,white,power*1.12);glow(0,0,160*u,1530*u,cyan,power);
 glow(0,30,670,660,white,clamp(1-t*5));

 g.globalCompositeOperation='source-over';
 for(let k=0;k<14;k++){
  let sign=k%2?1:-1,z=clamp((t-rand()*.19)*1.23),h=(320+rand()*845)*u,w=sign*(300+rand()*550)*u;
  let a=sin(z*PI)**.65;
  g.beginPath();
  for(let j=0;j<29;j++){
   let b=j/28,theta=b*4.4+t*7+k;
   let x=w*(b+.11*sin(theta)*sin(b*PI)),y=h*b*(1-.27*b)+sin(21*b+k+6*t)*40*sin(PI*b);
   let noise=(rand()-.5)*sin(b*PI)*88;
   g.lineTo(x+noise,y-noise*.7);
  }
  let c=k%3?gold:'#009dff';stroke(c,30,a*.22);stroke(c,13,a*.82);stroke(white,4,a*.95);
 }
 g.globalCompositeOperation='lighter';
 for(let k=0;k<360;k++){
  const a=rand()*PI,b=clamp((t-rand()*.27)/(.48+rand()*.63)),v=.4+.57*rand(),s=1-(1-b)**2;
  const x=945*cos(a)*s*v,y=1510*sin(a)*s*v-180*b*b,w=2+rand()*7;
  if(b<=0||b>=1)continue;
  let c=k%2?gold:cyan,alpha=clamp((1-b)*3)*clamp((1-t)*18);
  glow(x,y,w*4,w*4,c,alpha*.78);g.beginPath();g.moveTo(x,y);g.lineTo(x-x*.08*(1-b),y-y*.08*(1-b)+b*9);stroke(c,w,alpha);stroke(white,w*.42,alpha);
  if(k%8===0){glow(x,y,w*6,w*.6,white,alpha);glow(x,y,w*.6,w*6,white,alpha);}
 }
 g.restore();
 g.save();g.globalCompositeOperation='destination-in';
 let mask=g.createLinearGradient(0,0,0,2024);
 for(let [t,c] of [[0,'transparent'],[.05,'black'],[.82,'black'],[.89,'#0008'],[.966,'transparent'],[1,'transparent']])mask.addColorStop(t,c);
 g.fillStyle=mask;g.fillRect(0,0,2024,2024);
 g.globalAlpha=clamp((48-i)/7);g.fillStyle='black';g.fillRect(0,0,2024,2024);g.restore();
 fs.writeFileSync('source/'+i+'.png',canvas.toBuffer('image/png'));
 q.clearRect(0,0,1024,1024);q.imageSmoothingQuality='high';q.drawImage(canvas,0,0,1024,1024);
 fs.writeFileSync(dir+'nova-'+i+'.webp',small.toBuffer('image/webp',91));
}
