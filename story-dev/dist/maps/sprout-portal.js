'use strict';
// Shared travel art only. Maps own the anchor, destination, controls and labels.
const SproutPortal=(()=>{
 const {sin,cos,round,abs,sqrt,PI}=Math,turn=2*PI;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const W=56,H=76,N=96,frames=[],cx=28,cy=43;
 const ink='#082e29',deep='#045852',foam='#f7ffe4';
 function plate(){
  const c=document.createElement('canvas');c.width=W;c.height=H;
  return c;
 }
 function dot(g,x,y,color,w=1,h=1){
  g.fillStyle=color;g.fillRect(round(x),round(y),w,h);
 }
 function pool(g,x,y,w,h,color){
  for(let j=-h;j<=h;j++){
   const r=round(w*sqrt(1-j*j/((h+.25)*(h+.25))));
   dot(g,x-r,y+j,color,2*r+1);
  }
 }
 // A hollow pixel rim. Hand-sized clusters scallop the outer silhouette.
 function border(g){
  pool(g,cx,72,21,2,'#053d3880');
  pool(g,cx,72,17,1,deep);
  dot(g,16,72,'#24d6a7',25);dot(g,22,73,'#97ffda',12);
  dot(g,6,71,ink,4);dot(g,7,71,'#4bf7be',2);
  dot(g,47,72,deep,3);
  for(let y=12;y<=72;y++)for(let x=2;x<=54;x++){
   const a=(x-cx)/20.5,b=(y-cy)/26.5,d=sqrt(a*a+b*b);
   const q=Math.atan2(b,a),u=sin(q*17+.7),v=cos(q*29),w=sin(q*9);
   const edge=(d-1)*22-.46*u-.31*v;
   if(edge>3.35+.55*w)continue;
   let col;
   if(edge< -3.3)col=d<.63?'#00bc9b42':d<.78?'#00be9e50':'#008e8170';
   else if(edge< -2.25||edge>1.85+.55*w)col=ink;
   else if(edge< -1.35)col=deep;
   else if(edge<-.45+.35*v)col='#39ce9f';
   else if(edge<.28+.28*w)col='#8bf7bb';
   else col=u+v<-.6?'#b1ffcc':foam;
   dot(g,x,y,col);
  }
  for(const side of [-1,1]){
   for(const [dx,dy,r] of [[9,-24,2],[15,-19,2],[20,-8,2],[21,5,2],[17,15,2],[12,22,1]]){
    const x=cx+side*dx,y=cy+dy;
    pool(g,x,y,r,r,'#a1ffca');pool(g,x,y-1,r-1,r-1,foam);
    dot(g,x-1,y,foam,2);dot(g,x+1,y+1,'#61eab0');
   }
  }
 }
 const leaf=['      ####','    ##666#','  ##66555#',' #655544# ','#5554433# ','#544233#  ','#42333#   ','#233##    ','####      '];
 const palette={'#':'#102b16',2:'#356516',3:'#65a619',4:'#98d118',5:'#c9ef24',6:'#efff77'};
 function sprout(g,t){
  const wind=sin(2*t)+.19*sin(4*t+.4),lean=round(2.2*wind);
  for(let j=0;j<10;j++){
   const x=cx+round(lean*j*j/81);
   dot(g,x-1,19-j,ink,3);dot(g,x,19-j,j<2?'#66ab10':'#9ed81c');
  }
  for(const side of [-1,1]){
   const lift=side*1.5*sin(2*t-.62)+.65*cos(4*t+side);
   for(let i=0;i<10;i++){
    const y=3+round(lift*i/9);
    for(let j=0;j<leaf.length;j++){
     const col=palette[leaf[j][i]];
     if(col)dot(g,cx+lean+side*i,y+j,col,1,2);
    }
   }
  }
 }
 function star(g,x,y,r){
  dot(g,x-1,y-r,ink,3,2*r+1);dot(g,x-r,y-1,ink,2*r+1,3);
  dot(g,x,y-r+1,'#ffce16',1,2*r-1);dot(g,x-r+1,y,'#ffce16',2*r-1);
  dot(g,x-1,y-1,'#ffe42d',3,3);dot(g,x,y-1,'#ffffde',1,3);dot(g,x-1,y,'#ffffde',3);
 }
 function swirl(g,t){
  // Trace two tapered trails inside the aperture in integer pixels.
  for(const offset of [0,PI]){
   for(let i=0;i<=32;i++){
    const u=i/32,a=t+offset+1.64*u,r=10+3*u;
    const x=round(cx+r*cos(a)),y=round(cy+1.24*r*sin(a));
    if(i<5&&i%2===0)continue;
    dot(g,x,y+1,i<12?'#69ffcd47':'#6bffc9ac',i>15?2:1);
    dot(g,x,y,i<10?'#9bffdb88':i<21?'#bdffe4ce':'#f0fff6');
    if(i>25)dot(g,x+1,y,'#c6ffe6');
   }
  }
  for(let i=0;i<7;i++){
   const a=t+i*2.4,r=6+(i*7)%10;
   const x=cx+r*cos(a),y=cy+1.23*r*sin(a),l=sin(3*t+4*i);
   if(l>-.35)dot(g,x,y,foam);
   if(l>.85){dot(g,x-1,y,'#ccffe0bf',3);dot(g,x,y-1,'#eeffec',1,3)}
  }
 }
 let base;
 function frame(n){
  if(!base){base=plate();border(base.getContext('2d'))}
  const c=plate(),g=c.getContext('2d'),t=turn*n/N;
  g.drawImage(base,0,0);swirl(g,t);sprout(g,t);
  star(g,11,13,4+round(sin(4*t)));star(g,45,13,4+round(cos(4*t)));
  dot(g,14+round(3*cos(2*t)),72,foam,4);
  dot(g,35+round(3*sin(2*t)),72,'#b9ffdb',5);
  return frames[n]=c;
 }
 function draw(g,x,ground,height,seconds){
  const n=reduced.matches?0:((Math.floor(seconds*12)%N)+N)%N;
  const c=frames[n]||frame(n),s=height/72;
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(c,round(x-cx*s),round(ground-72*s),round(W*s),round(H*s));
  g.restore();
 }
 if(typeof requestIdleCallback==='function')requestIdleCallback(()=>{if(!frames[0])frame(0)});
 return Object.freeze({draw});
})();
