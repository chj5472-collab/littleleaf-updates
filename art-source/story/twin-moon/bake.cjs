// Node 22+ · node art-source/story/twin-moon/bake.cjs
// 24 separate 400 px cels. All marks have integer coverage, including the shadow and sparks.
// Screen anchor (200,300). Sheet rows 0..281 behind the hero, 282..399 in front.
'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const S=400,cols=6,W=S*cols,H=S*4,TAU=2*Math.PI;
const {sin,cos,round,floor,abs,min,max,pow}=Math;
const clamp=x=>min(1,max(0,x)),ease=x=>1-(1-clamp(x))**2;
const ramp=[
 '00000000',
 '23145040','311fae7c','3123a5dc','323ceb','1369ff','079ffe','15d9ff','5ff8ff','beffff','faffff',
 '67104840','9b194981','a7213ce0','df3422','ff590b','ff9011','ffbf23','ffe454','fff7a0','fffef2'
];
const frame=new Uint8Array(S*S),sheet=Buffer.alloc((W+1)*H);
let seed;
function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
function hash(i){let v=Math.imul(i^0x48c983,0x45d9f3b);v=Math.imul(v^(v>>>16),0x45d9f3b);return ((v^(v>>>16))>>>0)/4294967296}
function rect(x,y,w,h,c){
 x=round(x);y=round(y);w=round(w);h=round(h);
 if(x<0||x+w>S||y<0||y+h>S)return;
 for(let j=y;j<y+h;j++)frame.fill(c,j*S+x,j*S+x+w);
}
function dot(x,y,r,c){
 const size=r<=1.4?1:r<=2.5?2:3;
 const u=round(x/size)*size,v=round(y/size)*size;
 r=max(.62*size,round(r/size)*size);
 if(u-r<0||u+r>=S||v-r<0||v+r>=S)return;
 for(let j=-r;j<r;j+=size){
  const d=round(Math.sqrt(max(0,r*r-(j+size/2)**2))/size)*size;
  if(d>0)rect(u-d,v+j,d*2,size,c);
 }
}
function line(x,y,u,v,w,col,fall=0){
 const n=max(1,round(max(abs(u-x),abs(v-y))));
 for(let j=0;j<=n;j++){
  const t=j/n,r=w*(1-t*fall);
  if(r<.55)break;
  const d=max(1,round(r)),q=d>2?2:1;
  rect(q*round((x+(u-x)*t)/q)-floor(d/2),q*round((y+(v-y)*t)/q)-floor(d/2),d,d,col);
 }
}
function gleam(x,y,r,c,tilt=0){
 if(r<3)return;
 const dx=cos(tilt),dy=sin(tilt);
 for(const [a,b] of [[1,0],[0,.78],[-1,0],[0,-.78]]){
  const u=dx*a-dy*b,v=dy*a+dx*b;
  line(x,y,x+u*r,y+v*r,r*.32,c+6,1);
  line(x,y,x+u*r*.83,y+v*r*.83,r*.21,c+10,1);
 }
 dot(x,y,r*.17,c+10);
}
function scatter(x,y,angle,len,r,c,level){
 const u=x-cos(angle)*len,v=y-sin(angle)*len;
 line(x,y,u,v,r,c+level,1);
 if(r>=3)line(x,y,(u+x)/2,(v+y)/2,r*.55,c+min(10,level+2),1);
}
// Lay a stepped spine, then carve out creases, split ends, rim light and broken tongues.
function blade(curve,w,c,phase,energy=1){
 if(w<1.25)return;
 const pts=[],N=240;let last=curve(0),l=0;
 for(let j=1;j<=N;j++){
  const t=j/N,p=curve(t),dx=p[0]-last[0],dy=p[1]-last[1],d=Math.hypot(dx,dy);
  if(!d)continue;
  for(let h=0;h<d;h+=1.12){
   const s=(j-1+h/d)/N,a=l+h;
   const x=last[0]+dx*h/d,y=last[1]+dy*h/d;
   const taper=pow(max(0,sin(s*Math.PI)),.77)*(.58+.85*s);
   const flake=hash(floor(a/6)+phase*33)-.5;
   const fac=.92+.08*sin(a*.137+phase)+.088*sin(a*.054)+.20*flake;
   const r=max(.55,taper*w*fac),nx=-dy/d,ny=dx/d;
   pts.push({x,y,nx,ny,r,s,a,flake});
  }
  last=p;l+=d;
 }
 // Offset the light edge toward the outside of the turn. Broken, offset rim stamps
 // leave discrete patches of saturated blue or vermilion at the trailing edge.
 for(const [width,offset,level] of [[1.43,.03,1],[1.15,0,2],[.96,0,3],[.81,.06,4],[.65,.13,5],[.51,.20,6],[.37,.247,7],[.247,.266,8],[.145,.265,9],[.082,.26,10]]){
  for(const {x,y,nx,ny,r,s,flake,a} of pts){
   if(r*width<.49||level>energy*6+4)continue;
   if(level===10&&sin(a*.036+phase)<-.5)continue;
   const off=r*(offset+flake*.054);
   const radius=r*width*(1+sin(a*.21+level)*.046);
   dot(x+nx*off,y+ny*off,radius,c+level);
  }
 }
 // Slashes cut into the accent colours. Moving clusters travel with the blade.
 for(let i=0;i<pts.length-2;i+=5+floor(rand()*13)){
  const outside=rand()<.4?1:-1,dist=.38+rand()*.45,thick=rand()*.145+.05;
  const len=round(8+rand()*44),level=rand()<.3?4:rand()<.6?7:9;
  for(let j=0;j<len&&j+i<pts.length;j++){
   const {x,y,nx,ny,r}=pts[i+j];
   const f=j/len,b=r*outside*(dist+.42*f),q=r*thick*(1-f);
   if(q>.55)dot(x+b*nx,y+b*ny,q,c+level);
  }
 }
 for(let i=0;i<pts.length;i+=5+floor(rand()*9)){
  const {x,y,nx,ny,r}=pts[i];
  if(r<1.7)continue;
  const dir=rand()<.54?-1:1,len=(2+r*.84)*(1.8+rand()*2),lift=rand()*.7+.35;
  const level=rand()<.4?4:rand()<.67?6:8;
  const start=rand()>.32?.61:1.24;
  const width=rand()*.19+.08;
  for(let j=0;j<len;j++){
   const p=pts[max(0,i-j)],f=j/len,q=r*width*(1-f);
   const off=r*dir*(start+lift*(f+f*f));
   if(q>.62)dot(p.x+p.nx*off,p.y+p.ny*off,q,c+level);
  }
  if(rand()<.65){
   const off=dir*(r*1.2+rand()*17);
   scatter(x+off*nx,y+off*ny,Math.atan2(-nx,ny),rand()*13,2+rand()*2,c,level);
  }
 }
}
// A stroke spans part of a pitched, rising orbit. Near and far rims are separate
// so a crest can pass in front of the trailing arc. Both winds spin the same way.
function render(k){
 frame.fill(0);seed=781+177*k;
 const power=[.09,.19,.31,.46,.6,.72,.81,.89,.96,1,1,.96,.89,.86,.9,.97,1,1,.95,.86,.72,.54,.255,.063][k];
 const turn=[0,.3,.71,1.17,1.7,2.3,2.99,3.75,4.58,5.53,6.39,7.12,7.75,8.31,8.92,9.67,10.55,11.5,12.34,13.06,13.68,14.19,14.63,14.99][k];
 const hit1=clamp(1-abs(k-9)/3.2),hit2=clamp(1-abs(k-16)/3.2);
 const flash=max(hit1,hit2),late=clamp((k-17)/6),lift=late*late*118;
 const high=(.1+.9*ease((k-2)/7))*(1-.3*late);
 const amber=clamp((k-9)/5),wide=.23+.77*ease(k/8);
 const radius=wide*(.94+.06*flash),axis=turn*.68;
 function point(u,a,offset=0){
  const r=(43+99*pow(max(0,u),.92)+offset)*radius;
  const x=r*cos(a);
  const y=301-lift-high*u*194+r*.205*sin(a)-x*(.14+.06*sin(turn*.46));
  return [200+x+sin(7*u+axis)*8*high,y<89?89-42*Math.tanh((89-y)/42):y];
 }
 const orbit=(u0,u1,start,sweep,bias=0)=>t=>point(u0+(u1-u0)*t,start-sweep*t,bias);
 // Ground kick and two very short circular hit waves.
 for(let j=0;j<42;j++){
  const v=hash(j*27),q=(v+k*.073)%1,a=TAU*hash(231+j)+turn;
  const d=radius*(43+q*116),c=(amber&&hash(j+17)<amber*.6)?10:0;
  const x=200+cos(a)*d,y=302+sin(a)*d*.22-48*q*q-lift;
  scatter(x,y,-a+1.28,(18+v*18)*power,power*(5-3*q),c,3+floor(5*v));
 }
 for(const [age,c] of [[k-9,0],[k-16,10]]){
  if(age<0||age>4)continue;
  const r=95+70*ease(age/4);
  for(let i=0;i<26;i++){
   const a=TAU*i/26+turn*.05,u=cos(a),v=sin(a),len=(1.18-age*.2)*(9+hash(i+14)*43);
   const x=200+u*r,y=300+v*r*.25;
   scatter(x,y,Math.atan2(v*.64,u),len,(6+rand()*3)*(1-age/5),c,5+i%4);
  }
 }
 // Flecks climb helices at different rates. Dark and light fragments create the silhouette.
 for(let i=0;i<135;i++){
  const u=(hash(73*i)+k*(.028+hash(i)*.034))%1;
  const a=hash(i*11)*TAU+turn*(.72+hash(i+12)*.38);
  const [x,y]=point(u,a,8+hash(i*31)*40);
  const c=hash(i+34)<amber*.61?10:0;
  if(x<32||x>368||y<28||y>360)continue;
  const e=power*(.25+hash(i+98)*.85),len=(5+35*hash(i+64))*e;
  if(i%17===0)gleam(x,y,e*11,c,.14);
  else scatter(x,y,Math.atan2(.26*cos(a)-.28,-sin(a)),len,(1.9+4*hash(i+748))*e,c,3+i%6);
 }
 // Outer strands in shadow, through to the lit edge of the main spiral.
 for(let j=0;j<8;j++){
  const u=(j*.211+k*.043)%1,b=.12+u*.8;
  const c=amber&&j%3===0?10:0;
  blade(orbit(b-.15,b+.05,j*2.03+turn,1.7+j%3*.53,11+j%4*4),power*(2+j%3),c,k+j,.6);
 }
 // Two interwoven, tapered crescent blades. Each is split into half-turns, sorted
 // by depth. Endpoints wander with the angular clock instead of a static cone.
 const arcs=[];
 for(let j=0;j<2;j++){
  const mix=j?amber:1-amber*.24;
  if(!mix)continue;
  const top=j?(.15+.85*ease((k-10)/6)):1;
  const omega=turn+.55+j*Math.PI;
  for(let i=0;i<5;i++){
   const u=i*.214-.03,angle=omega-i*2.76;
   const width=power*(8.0+u*12)*mix*(j?1.08:1)*(1+.15*flash);
   const curve=orbit(u*top,(u+.302)*top,angle,3.91,j?5:0);
   arcs.push({d:sin(angle-1.95)*.9-u*.35,curve,width,c:j*10,phase:k+13*i+j});
  }
 }
 arcs.sort((a,b)=>a.d-b.d);
 for(const a of arcs)blade(a.curve,a.width,a.c,a.phase,a.d<-.65?.68:1);
 // The spinning crown and two edge highlights.
 if(k>=4&&k<23){
  const half=(k<11?0:10),s=turn+.38;
  for(const j of [0,1]){
   const a=s+j*Math.PI,c=j?half:0;
   const arc=orbit(.8,1.014,a,2.79,2);
   blade(arc,(14+4*flash)*power,c,k+23+j);
   const [x,y]=arc(.8);
   gleam(x,y,(12+9*flash)*power,c,-.16);
  }
 }
 // A longer moon blade cuts diagonally through the wind on each impact.
 for(const [age,dir,c] of [[k-9,1,0],[k-16,-1,10]]){
  if(age< -2||age>3)continue;
  const force=[.26,.62,1,.89,.55,.23][age+2],head=clamp(.97+age*.25);
  const tail=max(0,age*.23);
  function cut(t){
   const u=tail+t*(head-tail),a=(-.07+.987*u)*Math.PI;
   return [200+dir*(-153*cos(a)+34*sin(a)),292-224*u+31*sin(a*1.85-.32)];
  }
  blade(cut,15*force,c,k+17);
  const [x,y]=cut(.73);
  gleam(x,y,30*force,c,-.4*dir);
 }
 // Wide cutting edge at the feet; the second surge overtakes the first.
 for(let j=0;j<2;j++){
  const a=turn+.8+Math.PI*j,c=amber>.45&&j?10:0;
  const r=(66+93*ease((k-2)/7))*(1-late*.31),f=power*(.9+flash*.4);
  const curve=t=>{
   const angle=a-3.55*t,dx=r*cos(angle);
   return [200+dx,309-lift+sin(angle)*r*.19-42*t-dx*.12];
  };
  blade(curve,8.8*f,c,k*7+j);
  const [x,y]=curve(.74);
  gleam(x,y,(9+flash*14)*power,c,.12);
 }
 if(flash)for(let i=0;i<2;i++){
  const c=hit2?10:0,sign=2*i-1,x=200+sign*132*radius,y=277-sign*14;
  gleam(x,y,32*flash,c,-.34);
 }
 // The updraft breaks into clusters which drift above the player after the last spin.
 if(k>=19){
  const age=k-19;
  for(let y=0;y<S;y+=3)for(let x=0;x<S;x+=4){
   const gap=hash(floor((x+y*.75)/13)*71+floor((y+x*.4)/7)*241);
   if(gap<age*age*.084)rect(x,y,4,3,0);
  }
  for(let i=0;i<116;i++){
   const a=hash(142*i)*TAU+turn,d=54+hash(i*37)*93;
   const x=200+d*cos(a),y=66+hash(i*247)*172-12*age+sin(a)*26;
   const f=1-age*.174,c=i%2?10:0;
   if(y<39||i%4>5-age)continue;
   if(i%8===0)gleam(x,y,13*f,c,.12);
   else scatter(x,y,Math.atan2(-.36,-sin(a)),f*(9+i%29),f*(3+i%5),c,4+i%5);
  }
 }
 const x0=k%cols*S,y0=floor(k/cols)*S;
 for(let y=0;y<S;y++)sheet.set(frame.subarray(y*S,(y+1)*S),(y+y0)*(W+1)+1+x0);
}
for(let k=0;k<24;k++)render(k);
function u32(x){const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
function chunk(tag,bytes){
 const data=Buffer.concat([Buffer.from(tag),bytes]);
 return Buffer.concat([u32(bytes.length),data,u32(z.crc32(data))]);
}
const png=Buffer.concat([
 Buffer.from('89504e470d0a1a0a','hex'),
 chunk('IHDR',Buffer.concat([u32(W),u32(H),Buffer.from([8,3,0,0,0])])),
 chunk('PLTE',Buffer.from(ramp.map(x=>x.slice(0,6)).join(''),'hex')),
 chunk('tRNS',Buffer.from(ramp.map(x=>x.length===8?parseInt(x.slice(6),16):255))),
 chunk('IDAT',z.deflateSync(sheet,{level:9})),chunk('IEND',Buffer.alloc(0))
]);
fs.writeFileSync(path.join(__dirname,'../../../story-dev/dist/gear/twin-moon-vortex.png'),png);
