const {sin,cos,PI,max,min,abs,pow,exp,hypot}=Math,fs=require('fs');
let seed=45633,rand=()=>((seed=seed*16807%2147483647)/2147483647);
const bits=Array.from({length:200},()=>[rand(),rand(),rand(),rand(),rand()]);
const sat=x=>max(0,min(1,x)),G=[255,170,12],L=[255,226,56],W=[255,255,218],R=[255,84,0],D=[189,50,6];
let data,ox,oy,main;
function dot(x,y,c,a){
 x=Math.round(x)-ox;y=Math.round(y)-oy;if(x<0||x>=240||y<0||y>=160||a<=0)return;
 a*=sat(min(x,239-x,y,159-y)/5);
 let i=(y*240+x)*4; a=sat(a);let b=data[i+3]/255*(1-a),o=a+b;
 for(let k=0;k<3;k++)data[i+k]=(c[k]*a+data[i+k]*b)/o;
 data[i+3]=255*o
}
function glow(x,y,r,col,a){
 if(a<=0)return;for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)dot(i+x,j+y,col,a*pow(sat(1-(i*i+j*j)/r/r),3))
}
function spear(x,y,dx,dy,width,c,a){if(width<=0||a<=0)return;
 const len=hypot(dx,dy)||1;
 for(let j=0;j<len;j+=.65){
  const q=j/len,v=(1-q)*width;
  for(let k=-v;k<=v;k+=.75)dot(x+dx*q-dy*k/len,y+dy*q+dx*k/len,c,a)
 }
}
function star(x,y,l,w,a){
 for(let i=0;i<4;i++){let t=PI*i/2;spear(x,y,cos(t)*l,sin(t)*l*1.28,w,G,a);spear(x,y,cos(t)*l*.83,sin(t)*l*1.04,w*.53,W,a)}
}
function moon(x,y,a,r,f,t){
 let ca=cos(a),sa=sin(a);
 for(let j=-r-9;j<=r+9;j++)for(let i=-r-9;i<=r+9;i++){
 let u=(i*ca+j*sa)*47/r,v=(-i*sa+j*ca)*47/r;
 let d=47-Math.sqrt(u*u+v*v),e=Math.sqrt((u+14.73)**2+v*v)-49.13;
 let q=min(d,e),c=q<0?G:d<1?L:d<3.2?W:d<4.5?L:e<.65?D:e<1.9?R:e<3?G:d+sin(v*.35+t*11)*1.1<7?[255,207,23]:G;
 if(q>=0){dot(x+i,y+j,c,f);main.add((Math.round(y+j)-oy)*240+Math.round(x+i)-ox)}
 else if(q>-6)dot(x+i,y+j,R,f*.39*(1+q/6)**2);
 if(e< -2.4&&e> -4&&d>3&&abs(v)<35&&sin(v*.21+t*12)>-.5)dot(x+i,y+j,L,f*.94)
 }
 for(let z=0;z<3;z++){
 let b=a-1.68+z*.31;let len=[2.88,1.83,1.28][z];
 for(let h=0;h<len;h+=.01){
  let k=b+h,rr=r+(3+z*3)*r/47+.7*sin(h*6+z+t*16);
  if(z===2&&sin(h*27)<.12)continue;
  dot(x+rr*cos(k),y+rr*sin(k),z===0?W:G,f*(1-h/len)*.9);
 }
 }
 for(let i=0;i<10;i++){
 let [m,b,c,d]=bits[100+i],p=a+t*4+6.28*b,rad=r*(.18+m*.4),u=rad*cos(p),v=rad*sin(p),l=sat(sin(t*17+6*c));
 if(i<4)star(x+u,y+v,4*l,1.45*l,l*f);else dot(x+u,y+v,W,f)
 }
 let phase=a+sin(t*17)*.8;star(x+cos(phase)*(r-3),y+sin(phase)*(r-3),6,1.65,f)
}
function blast(x,y,t,power){
 if(t<0||t>.4)return;
 let f=sat(1-t/.21),z=power;
 glow(x,y,Math.round(40*z),G,.58*f);glow(x,y,19,W,.86*f);
 if(f>0){
 star(x,y,27*z*f,5*z*f,f);
 for(let i of [-1,1])spear(x,y,i*z*47*f,0,1.4*f,L,f);
 }
 for(let [a,b,c,d,e] of bits.slice(0,35)){
 let q=t/(.13+d*.24);if(q>1)continue;
 let rad=z*(4+48*b)*(1-(1-q)**3),u=cos(a*6.28),v=sin(a*6.28);
 spear(x+u*rad,y+v*rad+q*q*7,-u*10*(1-q),-v*10*(1-q),1.4*c+.4,e>.5?L:W,1-q)
 }
}
function frame(t){
 data=new Uint8ClampedArray(240*160*4);
 const speed=325,ang=-PI*4.25,at=s=>[61+speed*sat(s),137-3*sin(PI*sat(s)),ang*s-.55];
 ox=Math.round(325*sat(t))-78;oy=57;main=new Set();
 let [x,y,a]=at(t),r=46*sat((t+.14)/.14)**.6,fade=sat(1-(t-1)*9);
 if(t>-.14&&t<1.47){
 if(t<0)a-=pow(-t,2)*60;
 for(let i=0;i<155;i++){
  let [b,c,d,e,h]=bits[i],s=b*1.15-.13,q=(t-s)/(.14+.21*h);
  if(q<0||q>1)continue;
  let [xx,yy,aa]=at(s),k=aa+(e-.5)*3.14,rad=46*sat((s+.14)/.14)-3;
  let u=xx+cos(k)*rad-q*(8+27*d),v=yy+sin(k)*rad+q*(c-.5)*28+q*q*7;
  if(i%8===0)star(u,v,4*(1-q),1.45*(1-q),1-q);
  else spear(u,v,-(1-q)*(2+12*c),0,.5+d*.7,i%4===0?W:G,1-q);
 }
 if(t>-.1&&fade>0){
 for(let i=0;i<3;i++){
  let dir=i===0?1:-1,dist=i===2?38:46;
  for(let s=0;s<.18;s+=.001){
   let [cx,cy,k]=at(t-s);k+=dir*1.52;
   let u=cx+dist*cos(k),v=cy+dist*sin(k),q=1-s/.18;
   dot(u,v,i===0?L:G,q*fade*sat((t+.1-s)*12));dot(u,v+1,R,q*.5*fade);
  }
 }
 }
 if(fade>0&&r>0){glow(x,y,54,G,.13*fade);moon(x,y,a,r,fade,t)}
 blast(68,139,t+.06,.65);


 if(t>=1)for(let i=0;i<116;i++){
 let [b,c,d,e,h]=bits[i],q=(t-1)/(.19+.28*h);
 if(q>1)continue;
 let k=ang-.55+(b-.5)*3.28,rad=46-9.6*c*cos((b-.5)*PI);
 let u=x+rad*cos(k)+q*(e*84-33),v=y+rad*sin(k)+q*(d-.55)*84+22*q*q;
 if(i%9===0)star(u,v,4*(1-q),1.7*(1-q),1-q);
 else spear(u,v,-q*5,-q*3,1.8*(1-q)+.35,i%3===0?W:i%2?L:G,1-q)
 }
 }
 return Buffer.from(data.buffer)
}

const atlas=Buffer.alloc(1920*1600*4),mask=[];
for(let n=0;n<80;n++){
 const buf=frame((n-7)/50);
 for(let y=0;y<160;y++)buf.copy(atlas,((n>>3)*160*1920+(n%8)*240+y*1920)*4,y*960,(y+1)*960);
 // Horizontal solid runs only, including both sides of a vertically curved crescent.
 for(let y=0;y<160;y++)for(let i=0;i<240;i++){
  if(!main.has(y*240+i))continue;
  let j=i;while(main.has(y*240+j+1))j++;
  mask.push(i,j+1,y);i=j;
 }
 mask.push(255);
}
fs.writeFileSync('crescent.rgba',atlas);
fs.writeFileSync('rows.b64',Buffer.from(mask).toString('base64'));
const burst=Buffer.alloc(5*4*100*100*4);
for(let n=0;n<20;n++){
 ox=oy=0;data=new Uint8ClampedArray(240*160*4);blast(50,50,n/50,1);
 for(let y=0;y<100;y++)Buffer.from(data.buffer).copy(burst,((n/5|0)*100*500+n%5*100+y*500)*4,y*960,y*960+400);
}
fs.writeFileSync('burst.rgba',burst);
ox=oy=0;data=new Uint8ClampedArray(240*160*4);
for(let y=0;y<96;y++)for(let x=0;x<96;x++)dot(x,y,[19+y*.24,17+y*.17,51+y*.32],1);
glow(46,46,52,R,.35);moon(36,46,.24,40,1,.44);star(28,40,11,3,1);star(16,68,5,1.8,1);
fs.writeFileSync('moonicon.rgba',data);
