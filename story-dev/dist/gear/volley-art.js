'use strict';
window.LeafVolleyArt=(()=>{
 // Draw on the world pixel grid, including oblique shots. No path antialiasing.
 const violet=['#261558','#6739bb','#9277ff','#5ec7ff','#c5fcff','#fffaff'];
 const verdant=['#05353b','#067458','#20d584','#9affaa','#ffe574','#fffccf'];
 const tau=2*Math.PI,round=Math.round,sin=Math.sin,cos=Math.cos;
 const unit=t=>Math.max(0,Math.min(1,t));
 function dice(n){
  let v=(Math.imul((n|0)^0x53d28a45,2654435761)>>>0)||7;
  return ()=>{v^=v<<13;v^=v>>>17;v^=v<<5;return (v>>>0)/4294967296};
 }
 function dot(g,x,y,w,c){
  g.fillStyle=c;const o=w>>1;
  g.fillRect(round(x)-o,round(y)-o,w,w);
 }
 // Discrete square brush with a stroke width independent of direction.
 function line(g,x,y,u,v,w,c,size=2){
  g.fillStyle=c;
  const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))/Math.min(size,w)));
  const dx=(u-x)/n,dy=(v-y)/n,o=w>>1;
  for(let j=0;j<=n;j++)g.fillRect(round(x+j*dx)-o,round(y+j*dy)-o,w,w);
 }
 function stroke(g,a,w,c,size){
  for(let i=2;i<a.length;i+=2)line(g,a[i-2],a[i-1],a[i],a[i+1],w,c,size);
 }
 function star(g,x,y,r,p){
  const w=round(r*.68);
  line(g,x-w,y,x+w,y,2,p[4]);line(g,x,y-r,x,y+r,2,p[4]);
  dot(g,x,y,round(r*.8),p[4]);dot(g,x,y,round(r*.46),p[5]);
 }
 function arc(g,x1,y1,x2,y2,t,seed=0){
  if(t>=1)return;
  const dx=x2-x1,dy=y2-y1,d=Math.hypot(dx,dy),p=violet;
  if(d<3){star(g,x1,y1,9,p);return}
  const f=Math.floor(t*6),r=dice(seed*313+f*947),a=Math.min(27,d*.17);
  const n=Math.max(4,Math.min(34,Math.ceil(d/22))),sign=r()<.5?-1:1;
  const point=(x,y)=>[x1+(dx*x-dy*y)/d,y1+(dy*x+dx*y)/d];
  const main=[x1,y1],ghost=[x1,y1],twigs=[];
  for(let k=1;k<n;k++){
   const s=sign*(k%2?1:-1),u=(k+r()*.95-.475)*d/n;
   const v=s*(r()-.23)*a+sin(9*k/n)*a*.4;
   if(k%3===2)main.push(...point(u+d*.58/n,v*.13));
   main.push(...point(u,v));
   ghost.push(...point(u,v+a*(r()-.51)*1.2+sin(k*1.3)*a*.26));
   if(k%3===1){
    const h=a*(.62+r()*.92),j=h*(r()<.45?-.67:1);
    const b=point(u+j*.46,v+s*h*.49),end=point(u+j*1.19,v+s*h);
    twigs.push([...point(u,v),...b,...point(u+j*.19,v+s*h*.48),...point(u+j*.68,v+s*h*.74),...end]);
    if(h>18&&k%2)twigs.push([...b,...point(u+j*.34,v+s*h*.76),...point(u-j*.35,v+s*h*1.14)]);
    if(r()<.67)star(g,...end,3+round(3*r()),p);
   }
  }
  main.push(x2,y2);ghost.push(x2,y2);
  const alpha=g.globalAlpha,fade=unit((1-t)*3.6),flash=f===0||f===3;
  g.globalAlpha=alpha*fade*(flash?.24:.14);
  stroke(g,main,flash?18:14,p[1],4);stroke(g,ghost,8,p[2],4);
  g.globalAlpha=alpha*fade*.85;
  stroke(g,ghost,2,p[2]);for(const b of twigs)stroke(g,b,4,p[1]);
  stroke(g,main,flash?10:8,p[0],3);
  g.globalAlpha=alpha*fade;
  for(const b of twigs)stroke(g,b,2,p[3]);
  stroke(g,main,flash?8:6,p[2]);stroke(g,main,flash?5:4,p[3]);stroke(g,main,flash?3:2,p[5]);
  for(let k=2;k<main.length;k+=2){
   if((k/2+f)%5===1)star(g,main[k],main[k+1],flash?10:7,p);
  }
  star(g,x2,y2,flash?14:9,p);g.globalAlpha=alpha;
 }
 function arrow(g,x,y,angle=0,t=0,seed=0){
  const p=verdant,r=dice(seed*571),u=cos(angle),v=sin(angle);
  const point=(b,h)=>[x-u*b-v*h,y-v*b+u*h];
  function shaft(a,h,b,k,w,c){line(g,...point(a,h),...point(b,k),w,c)}
  const alpha=g.globalAlpha;
  g.globalAlpha=alpha*.18;shaft(12,0,76,0,16,p[1]);shaft(10,0,65,0,10,p[2]);
  g.globalAlpha=alpha;
  for(let k=0;k<11;k++){
   const a=27+((k*7+t*85+r()*5)%65),h=(k%2?1:-1)*(5+r()*8);
   shaft(a,h,Math.min(103,a+4+r()*13),h*.83,k%3?2:1,k%4?p[2]:p[4]);
  }
  for(const s of [-1,1]){
   shaft(29,s*3,57,s*5,3,p[1]);shaft(57,s*5,96,s*2,2,p[2]);
   shaft(36,s*4,62,s*6,1,p[3]);
  }
  shaft(16,0,102,0,3,p[1]);shaft(14,0,92,0,3,p[2]);
  shaft(16,0,61,0,6,p[0]);shaft(13,0,68,0,4,p[4]);shaft(14,-1,82,-1,2,p[5]);
  for(let i=0;i<3;i++)for(const s of [-1,1]){
   const b=47+i*7;
   shaft(b,s*2,b+11,s*8,4,p[0]);shaft(b,s*2,b+11,s*8,2,i===0?p[4]:p[2]);
  }
  // Notched arrowhead shaded one row at a time, with a gold cutting edge.
  for(let k=26;k>=0;k--){
   const w=round(k*.5),cut=Math.max(0,round((k-16)*1.04));
   for(let h=-w;h<=w;h++){
    const rim=w-Math.abs(h);
    if(Math.abs(h)<cut)continue;
    const c=rim===0?p[0]:rim<=2||cut&&Math.abs(h)===cut?p[4]:
     Math.abs(h)<=1?p[5]:h<0?p[3]:p[1];
    dot(g,...point(k,h),2,c);
   }
  }
  shaft(2,0,17,-6,2,p[5]);shaft(0,0,17,0,2,p[5]);
  star(g,...point(26,0),5+round(2*sin(t*14+seed)),p);
  if(t<.78)star(g,...point(39+45*t,-7),4,p);
 }
 function impact(g,x,y,t,mage,seed=0){
  if(t>=1)return;
  const p=mage?violet:verdant,r=dice(seed*433),alpha=g.globalAlpha;
  const spread=Math.sqrt(unit(t)),fade=unit(2.6*(1-t)),blink=unit(1-t*1.85);
  g.globalAlpha=alpha*fade;
  const offset=r()*tau;
  for(let i=0;i<13;i++){
   const a=offset+tau*(i+r()*.37)/13;
   const d=(28+38*r())*(.26+.74*spread),dx=cos(a),dy=sin(a);
   const point=(s,h=0)=>[x+dx*d*s-dy*h,y+dy*d*s+dx*h+16*t*t];
   const l=.32+.65*t,bend=(i%2?1:-1)*4;
   if(mage&&i%2===0&&t<.7){
    const branch=[...point(l),...point(.76,bend),...point(.65,-bend),...point(1)];
    stroke(g,branch,4,p[1]);stroke(g,branch,2,p[3]);
   }else{
    line(g,...point(l),...point(.93),4,p[1]);line(g,...point(l),...point(1),2,p[i%3?3:4]);
    if(!mage&&i%2)line(g,...point(l),...point(.84,bend),2,p[2]);
   }
   if(i%4===0)star(g,...point(1),5,p);
   else dot(g,...point(1.16,bend),i%3?2:3,p[5]);
  }
  if(blink>0){
   const reach=round(42*blink)+4;
   g.globalAlpha=alpha*blink;
   for(let i=0;i<8;i++){
    const a=i*tau/8,d=reach*(i%2?.54:1);
    for(let j=1;j<=7;j++)dot(g,x+cos(a)*d*j/7,y+sin(a)*d*j/7,16-j*2,p[j<4?5:4]);
   }
   star(g,x,y,reach,p);
  }
  g.globalAlpha=alpha;
 }
 function charge(g,x,y,t,mage,seed=0){
  if(t>=1)return;
  const p=mage?violet:verdant,r=dice(seed*131),alpha=g.globalAlpha;
  const f=unit(t),turn=f*tau*(mage?1:-1);
  g.globalAlpha=alpha*unit(.28+f*5);
  for(let i=0;i<10;i++){
   const a=turn+i*tau/10,d=(20+22*r())*(1-f*.86),u=cos(a),v=sin(a);
   const q=[x+u*d,y+v*d],b=[x+u*d*1.32+v*5,y+v*d*1.32-u*5];
   if(mage&&i%2===0){
    const lines=[...b,x+u*d*.63-v*4,y+v*d*.63+u*4,x+u*d*.66+v*3,y+v*d*.66-u*3,x+u*d*.22,y+v*d*.22];
    stroke(g,lines,3,p[1]);stroke(g,lines,1,p[3]);
   }else{
    line(g,...q,...b,3,p[1]);line(g,...q,...b,1,p[3]);
   }
   dot(g,...q,3,p[i%3?4:5]);
  }
  const R=4+round(f*10);
  for(let i=-R;i<=R;i+=2){
   const h=R-Math.abs(i)+1;
   line(g,x-h,y+i,x+h,y+i,2,p[h<3?1:3]);
  }
  star(g,x,y,R+5,p);
  g.globalAlpha=alpha;
 }
 return Object.freeze({arc,arrow,impact,charge});
})();
