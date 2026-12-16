// node automation/render-upper.cjs /path/to/Breaker-Ground-Uppercut-2024.png
// Renderer uses @napi-rs/canvas. Master coordinates 650 design units, ground pivot (238,587).
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs');
const {cos,sin,min,max,PI,exp,hypot}=Math,cl=x=>min(1,max(0,x)),ease=x=>1-(1-cl(x))**3;
const N=2024,S=N/650,K=createCanvas(N,N),C=createCanvas(N,N),g=C.getContext('2d'),q=K.getContext('2d');
function polygon(c,pts){c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);c.closePath();}
function glow(x,y,w,h,color,a){
 if(a<=0)return;g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha=cl(a);
 const l=g.createRadialGradient(0,0,0,0,0,1);
 for(const [u,v] of [[0,'ff'],[.18,'b0'],[.48,'47'],[1,'00']])l.addColorStop(u,color+v);
 g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore();
}
function fill(c,a){g.fillStyle=c;g.globalAlpha=cl(a);g.fill()}
function stroke(c,w,a){g.strokeStyle=c;g.lineWidth=w;g.globalAlpha=cl(a);g.stroke()}
const gold='#ffb11d',white='#fffce0',orange='#ff5411',dir='overlay/dist/assets/breaker-upper/';
(async()=>{
 fs.mkdirSync('source',{recursive:true});fs.mkdirSync(dir,{recursive:true});
 const key=await loadImage(process.argv[2]);q.drawImage(key,0,0,N,N);
 const rocks=[];
 function extract(points,cx,cy,spin,delay,side){
  let xs=points.filter((_,i)=>!(i%2)),ys=points.filter((_,i)=>i%2);
  let x=min(...xs)-1,y=min(...ys)-1,w=max(...xs)-x+1,h=max(...ys)-y+1;
  const tile=createCanvas(Math.ceil(w*S),Math.ceil(h*S)),c=tile.getContext('2d');
  c.scale(S,S);c.translate(-x,-y);polygon(c,points);c.clip();c.drawImage(key,0,0,650,650);
  q.save();q.scale(S,S);q.globalCompositeOperation='destination-out';polygon(q,points);q.fill();q.lineWidth=1.4;q.stroke();q.restore();
  rocks.push({tile,x:x-cx,y:y-cy,w,h,cx,cy,spin,delay,side});
 }
 extract([365,444,364,405,347,363,350,342,391,328,397,330,401,308,410,294,447,274,481,259,521,234,548,234,565,253,560,283,541,322,541,343,512,369,483,389,447,413,426,409,407,436,389,448],453,339,1.06,.044,1);
 extract([410,512,415,472,442,449,470,440,488,453,475,479,447,509,421,524],448,480,-2.2,.01,1);
 extract([115,305,125,285,155,271,176,277,176,293,158,318,136,333],147,300,-2.7,.012,-1);
 extract([102,391,111,373,136,371,156,405,147,430,123,422,103,407],127,401,2.35,.065,-1);
 extract([386,289,390,263,407,252,424,257,416,281],404,272,2.4,.072,1);
 extract([467,211,476,186,491,181,503,192,488,209],486,196,-3.8,.04,1);
 extract([289,476,295,449,318,436,337,448,318,476,296,485],312,461,2.8,.076,1);
 const base=q.getImageData(0,0,N,N),d=base.data,alpha=new Uint8Array(N*N),travel=new Float32Array(N*N),dust=new Uint8Array(N*N);
 const ids=new Uint32Array(N*N);let n=0;
 for(let j=0;j<N*N;j++){
  if(d[4*j+3]<4){d[4*j+3]=0;continue;}
  ids[n++]=j;const x=j%N/S,y=Math.floor(j/N)/S;
  alpha[j]=d[4*j+3];
  const ragged=sin(.16*x+.18*y)*7+cos(.26*y-.13*x)*4+sin(.62*x+.72*y)*2;
  const b=cl((y-400)/38)*cl((y-590+Math.abs(x-237)*.61+ragged)/39);
  dust[j]=Math.round(255*b);
  const rag=.018*sin(.13*x+.08*y)+.013*cos(x*.44-y*.12)+.008*sin(x*.72+y*.24);
  travel[j]=((587-y+.62*max(0,x-287))/735)+rag;
 }
 const rects=[];
 for(let i=0;i<48;i++){
  let seed=3268;const rand=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  const t=(i+.35)/48,flash=exp(-i*.31),arc=ease(t*2.36),fade=cl((1-t)*5);
  g.clearRect(0,0,N,N);g.save();g.scale(S,S);g.globalCompositeOperation='lighter';
  glow(238,557,225,122,orange,1.4*cl((.62-t)*3));glow(238,585,200,14,white,flash);
  // Twin ground compression waves.
  for(let k=0;k<2;k++){
   const u=cl((t-.085*k)*2.4);if(!u||u>=1)continue;
   g.beginPath();g.ellipse(238+62*ease(u),587,255*ease(u),25*ease(u),0,0,PI*2);
   stroke(orange,12,.5*(1-u));stroke(gold,4,1-u);stroke(white,1.7,1-u);
  }
  // Volumetric projected ballistic chips with warm backlit faces.
  for(let j=0;j<175;j++){
   const a=rand()*PI*2,life=.38+rand()*.69,b=cl((t-rand()*.18)/life),r=ease(b)*(.15+.84*rand()),z=r*sin(a),k=1/(1-.19*z);
   const x=238+(r*264*cos(a)+76*r)*k,y=588-4*b*(1-b)*(44+rand()*365)*k+z*14;
   const w=(1+rand()**3*12)*k,rot=a+b*(j%2?6:-8),bright=rand()>.45;
   if(!b||b>=1)continue;
   const opacity=fade*cl((1-b)*8);g.save();g.translate(x,y);g.rotate(rot);
   if(bright){
    glow(0,0,2*w,1.4*w,orange,.68*opacity);
    polygon(g,[-w,0,0,w*.23,w*1.6,0,0,-w*.17]);fill(j%3?gold:white,opacity);
   }else{
    g.globalCompositeOperation='source-over';
    polygon(g,[-w,0,-w*.42,-w*.87,w*.86,-w*.4,w*.64,w*.52,-w*.13,w]);fill('#572b2e',opacity);stroke('#ff9229',1,opacity);
    polygon(g,[-w,0,-w*.42,-w*.87,w*.86,-w*.4,0,0]);fill('#cd7a3d',opacity);
   }
   g.restore();
  }
  g.globalCompositeOperation='source-over';
  // Moving fracture fronts. A faster rising leading edge is followed by a burning wake.
  for(let a=0;a<n;a++){
   const j=ids[a],u=travel[j];
   let v=cl((arc-u+.025)*9)*cl((u+.22-(t-.32)*2.95)*4.3);
   if(dust[j]){const k=dust[j]/255,dist=Math.abs((j%N)/S-238)/400;v=v*(1-k)+k*cl((ease(t*2.35)-dist+.035*sin(u*56))*7)*cl((.94-t-.075*cos(14*dist+u*7))*4.2)};
   d[j*4+3]=alpha[j]*v;
  }
  q.putImageData(base,0,0);g.globalAlpha=1;g.drawImage(K,0,0,650,650);
  for(const o of rocks){
   const u=cl((t-o.delay)/(.82+o.delay)),h=4*u*(1-u);
   if(!u||u>=1)continue;
   const x=238+(o.cx-238)*(u*2.64-u*u*1.84),y=588-(588-o.cy)*h;
   const scale=(.5+.5*ease(u*2))*cl((1-u)*6);
   g.save();g.translate(x,y);g.rotate(o.spin*(u-.5));g.scale(scale,scale);
   g.globalAlpha=cl((1-u)*8)*cl(u*8);g.drawImage(o.tile,o.x,o.y,o.w,o.h);g.restore();
  }
  g.globalCompositeOperation='lighter';
  const ax=238+358*arc**2.8,ay=587-519*(1-(1-arc)**1.6);
  glow(ax,ay,56,53,gold,cl((.44-t)*4)*.84);
  // Rippling discharge follows the leading edge and then breaks into sparks.
  for(let j=0;j<3;j++){
   const s=cl((t-.035*j)*1.86);
   if(!s||s>=1)continue;
   g.beginPath();
   for(let m=0;m<24;m++){
    const u=cl(arc*(m/23)*(.62+.07*j)),k=sin(m*PI/23)*(20+8*j),w=sin(j*9+m*1.72+t*26)*.55;
    g.lineTo(238+350*u**2.8+(j%2?1:-1)*k*(1.72+w),587-519*(1-(1-u)**1.6)+w*k*.4);
   }
   stroke(orange,5,.42*sin(s*PI));stroke(gold,2.3,.85*sin(s*PI));stroke(white,.8,sin(s*PI));
  }
  for(let j=0;j<100;j++){
   let u=cl((t-.14*rand())/(.56+rand()*.55)),offset=rand()-.5;
   let x=238+(335+offset*120)*u**2.8+offset*181*sin(PI*u),y=587-(392+rand()*134)*(1-(1-u)**1.7)+offset*66;
   if(!u||u===1)continue;
   const w=1+rand()*2.4,a=sin(u*PI)*fade;
   glow(x,y,w*3,w*3,gold,a);polygon(g,[x-w,y,x,y-w*2,x+w,y,x,y+w*2]);fill(white,a);
  }
  for(let j=0;j<65;j++){
   const a=rand()*PI*2,b=cl((t-.46-rand()*.29)*2.18),r=rand()*125+50;
   if(!b||b>=1)continue;
   const x=246+r*cos(a)*ease(b)+r*.42,y=583+16*sin(a)-sin(PI*b)*rand()*72;
   glow(x,y,12,4,gold,sin(PI*b)*fade);
   glow(x,y,4,3,white,sin(PI*b)*fade);
  }
  glow(238,585,187,42,white,flash);glow(238,578,75,91,gold,cl((.62-t)*2.25));
  g.restore();g.save();g.globalCompositeOperation='destination-in';
  for(const axis of [0,1]){
   let mask=g.createLinearGradient(0,0,axis?N:0,axis?0:N);
   for(const [v,c] of [[0,'transparent'],[.048,'black'],[axis?.951:.921,'black'],[axis?.993:.968,'transparent']])mask.addColorStop(v,c);
   g.fillStyle=mask;g.fillRect(0,0,N,N);
  }
  g.restore();
  fs.writeFileSync('source/'+i+'.png',C.toBuffer('image/png'));
  const b=createCanvas(780,752),p=b.getContext('2d');p.imageSmoothingQuality='high';p.drawImage(C,0,0,780,752);
  let px=p.getImageData(0,0,780,752).data,x0=780,x1=0,y0=752,y1=0;
  for(let y=0;y<752;y++)for(let x=0;x<780;x++){
   if(px[(780*y+x)*4+3]<2)continue;
   x0=min(x0,x);x1=max(x1,x);y0=min(y0,y);y1=max(y1,y);
  }
  if(x1<x0||y1<y0)throw Error('Empty frame '+i);
  const w=x1-x0+1,h=y1-y0+1,cell=createCanvas(w,h);cell.getContext('2d').drawImage(b,-x0,-y0);
  rects.push([x0,y0,w,h]);fs.writeFileSync(dir+i+'.webp',cell.toBuffer('image/webp',92));
 }
 fs.writeFileSync('rects.json',JSON.stringify(rects));
})();
