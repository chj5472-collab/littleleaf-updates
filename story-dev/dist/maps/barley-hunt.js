'use strict';
// Local, world-pixel coordinates, measured forward from the monster's feet.
// Attacks lock once. The visual and damage checks share the same clock and paths.
const BarleyHunt=(()=>{
 const frog=6,fox=7,bird=8,pi=Math.PI;
 const reach=[279,159,321],release=[.36,.43,.46],ends=[1.41,1.08,1.39];
 const clamp=(n,l=0,h=1)=>Math.max(l,Math.min(h,n));
 const jump=t=>Math.sin(pi*clamp((t-.18)/.69))*70;
 const grainX=(j,u)=>27+(144+78*j)*u;
 const grainY=(j,u)=>-115+(114-19*j)*u-34*u*(1-u);
 const waveX=t=>14+145*clamp((t-.43)/.26);
 function strike(m,dt){
  const {l,h,k}=m.site,i=k-frog;
  m.x=clamp(m.x,l,h);m.cool-=dt;
  if(m.hurt>0||m.stun>0||(!m.swing&&m.y<m.base)){
   m.swing=null;m.cool=Math.max(m.cool,.52);m.y=Math.min(m.base,m.y+dt*520);
   return false;
  }
  const dx=p.x-m.x,dy=p.y-m.base;
  if(!m.swing&&m.cool<=0&&Math.abs(dx)<reach[i]&&Math.abs(dy)<48){
   const dir=Math.sign(dx)||m.facing||1;
   m.swing={dir,x:m.x,t:0,target:Math.abs(dx),hit:false};
  }
  const a=m.swing,can=immune<=0&&!Story.god;
  if(!a)return can&&Math.abs(dx)<33&&Math.abs(dy)<43;
  const before=a.t;
  a.t+=dt;m.facing=a.dir;
  const t=a.t;
  m.x=a.x;
  if(k===fox){
   const retreat=clamp(t/.23)-clamp((t-.34)/.11);
   m.x=clamp(a.x-a.dir*33*retreat,l,h);
  }
  m.y=m.base-(k===bird?jump(t):0);
  if(before<release[i]&&t>=release[i])window.AscentSound?.play(m,0);
  if(t>=ends[i]){
   m.swing=null;m.y=m.base;m.cool=1.78+Math.random()*.7;
   return false;
  }
  if(!can||a.hit)return false;
  const x=(p.x-m.x)*a.dir;
  let hit=Math.abs(x)<31&&Math.abs(p.y-m.y)<41;
  if(k===frog){
   hit||=before<1.13&&t>=1&&Math.abs(x-a.target)<=61&&dy>=-35&&dy<=32;
  }else if(k===fox){
   hit||=before<.73&&t>=.43&&x>=waveX(before)-27&&x<=waveX(t)+27&&dy>=-62&&dy<=30;
  }else if(before<1.15&&t>=.46){
   // Sweep the three kernels over the time step to avoid tunnelling at low fps.
   const u0=clamp((before-.46)/.69),u1=clamp((t-.46)/.69);
   for(let j=0;j<3&&!hit;j++){
    const u=clamp((x-27)/(144+78*j),u0,u1);
    const y=grainY(j,u);
    hit=Math.abs(grainX(j,u)-x)<25&&y>=dy-76&&y<=dy+7;
   }
  }
  if(hit)a.hit=true;
  return hit;
 }
 // Small filled particles, no offscreen canvases or per-frame texture allocation.
 function oval(g,x,y,w,h,color,stroke,line=1){
  g.beginPath();g.ellipse(x,y,w,h,0,0,2*pi);g.fillStyle=color;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=line;g.stroke()}
 }
 function glint(g,x,y,r,color){
  x=Math.round(x);y=Math.round(y);r=Math.round(r);
  g.fillStyle=color;g.fillRect(x-r,y-1,2*r,2);g.fillRect(x-1,y-r,2,2*r);
  g.fillStyle='#ffffed';g.fillRect(x-1,y-1,3,3);
 }
 function petal(g,x,y,size,angle){
  g.save();g.translate(x,y);g.rotate(angle);
  oval(g,0,0,size,size*.56,'#e32347','#922044',1);
  oval(g,0,-size*.17,size*.78,size*.27,'#ff8064');g.restore();
 }
 function water(g,a){
  const x=a.target,t=a.t;
  if(t<1){
   // Reflected rings mark the locked target as soon as the frog crouches.
   const pulse=.5+.5*Math.sin(t*19);
   oval(g,x,0,61,10,'#075b9e70','#0c568e',3);
   oval(g,x,0,60,9,'#40eff769','#a8ffff',2);
   oval(g,x,0,48-34*t,7-5*t,'#78efff84','#ffffff',2);
   for(let j=0;j<4;j++)glint(g,x+(j%2?1:-1)*(42+10*(j>>1)),-3-12*pulse-(j>>1)*13,3,'#76efff');
   if(t<.36)return;
   const u=clamp((t-.36)/.64),xx=21+(x-21)*(1-(1-u)**2),y=-46+31*u-159*4*u*(1-u);
   const r=8+12*u;
   for(let j=1;j<7;j++){
    const v=Math.max(0,u-j*.027);
    oval(g,21+(x-21)*(1-(1-v)**2),-46+31*v-636*v*(1-v),9-j,12-j,'#afffffad');
   }
   oval(g,xx,y,r,r+4,'#219ee7','#083c83',2);
   oval(g,xx,y+4,r-2,r-2,'#43e4ff','#acffff',2);
   oval(g,xx-5,y-5,r*.34,r*.44,'#fff');
   glint(g,xx+r-1,y-4,5,'#e6ffff');
  }else{
   const u=clamp((t-1)/.4);
   g.globalAlpha*=1-u*u;
   oval(g,x,0,61+10*u,9,'#18c8ffa6','#d6ffff',3);
   for(let j=-5;j<=5;j++){
    const s=j/5,h=(j%2?75:45)*(1-.3*Math.abs(s)),xx=x+s*(46+33*u),y=-5-h*4*u*(1-u);
    oval(g,xx,y,5-2*u,9-3*u,'#36ccff','#edffff',1.6);
    glint(g,xx+4,y-9,4,'#84ecff');
   }
  }
 }
 function sweep(g,t){
  if(t<.43){
   for(let j=0;j<5;j++)petal(g,-20+22*Math.sin(j*1.5+t*8),-61-20*Math.cos(j*1.5+t*8),3+t*5,j+t*8);
   return;
  }
  const u=clamp((t-.43)/.26),x=waveX(t),fade=clamp((t-.69)/.35);
  g.globalAlpha*=1-fade;
  if(t<.84){
   for(let j=0;j<3;j++){
    const d=j*6,tail=x-56-53*u;
    g.beginPath();g.moveTo(tail,-82+d);
    g.quadraticCurveTo(x+58-d,-60,x-5-d,-4);
    g.quadraticCurveTo(x+26-d,-53,tail,-82+d);
    g.fillStyle=['#9f143b','#ff533e','#ffefa0'][j];g.fill();
   }
   glint(g,x+9,-32,9,'#ffdf83');
  }
  for(let j=0;j<15;j++){
   const v=(j*7%15)/15,xx=x-v*(60+50*u)+fade*(12+j*2);
   const y=-40+31*Math.sin(j*7+u*4+fade*5)-36*fade*(1-v);
   if(j%4)petal(g,xx,y,4+(j%5),u*8+fade*5+j);
   else glint(g,xx,y,5,'#ffdc79');
  }
 }
 function seeds(g,t){
  if(t<.46){
   for(let j=0;j<3;j++){
    const r=30+7*Math.sin(16*t+j);
    glint(g,-r+j*17,-jump(t)-58-j*11,3+6*t,'#ffe775');
   }
   return;
  }
  if(t>1.32)return;
  const u=clamp((t-.46)/.69),fade=clamp((t-1.15)/.17);
  g.globalAlpha*=1-fade;
  for(let j=0;j<3;j++){
   const x=grainX(j,u),y=grainY(j,u);
   for(let s=1;s<=6;s++){
    const v=Math.max(0,u-.021*s);
    oval(g,grainX(j,v),grainY(j,v),10-s,5-.55*s,s<4?'#ffac22cd':'#fff59380');
   }
   g.save();g.translate(x,y);g.rotate(Math.atan2(80-19*j+68*u,144+78*j));
   oval(g,0,0,14,6.5,'#ffad1c','#8d410d',2);
   oval(g,1,-1,11,4,'#ffe563','#fff7c5',1);
   g.fillStyle='#c77c1b';g.fillRect(-8,0,16,1);g.restore();
   glint(g,x+4,y-5,4,'#fffcaa');
   if(fade)for(let s=0;s<6;s++)glint(g,x+24*fade*Math.cos(s),y+22*fade*Math.sin(s),4,'#ffcf4f');
  }
 }
 function pose(k,t){
  if(k===frog)return t<.17?8:t<.36?9:t<.56?10:t<.81?11:0;
  if(k===fox)return t<.23?8:t<.43?9:t<.61?10:t<.84?11:0;
  return t<.18?8:t<.4?9:t<.58?10:t<.72?11:t<.87?9:0;
 }
 const idle=[0,0,1,1,3,3,0,0,1,2,1,3],tints=['#67edff','#ff825d','#ffe779'];
 function draw(g,m,time,art){
  const k=m.site.k,dead=!m.alive,a=dead?null:m.swing;
  const pad=a?375:80,sy=m.y+StoryCamera.lift();
  if(!art.naturalWidth||sy<-pad||sy>H+pad+45||Math.abs(m.x-StoryCamera.left()-W/2)>W/2+pad)return;
  const phase=time+m.seed,step=Math.floor(phase*(k===frog?8:10))%4;
  const hurt=m.hurt>0||m.stun>0,fade=clamp(1-m.death/.8);
  const f=dead?12+Math.min(3,Math.floor(fade*5)):hurt?m.hurt>.17?12:13:
   a?pose(k,a.t):m.walking?4+step:idle[Math.floor(phase*5)%idle.length];
  const hop=f===5?(k===frog?10:2):f===6&&k===frog?19:f===7&&k===fox?4:0;
  g.save();g.translate(Math.round(m.x),Math.round(m.y));
  g.scale((a?.dir||m.facing||1)/fieldArtScale.monster,1/fieldArtScale.monster);
  g.imageSmoothingEnabled=false;
  if(dead){g.translate(0,(m.base-m.y)*clamp(fade*3));g.globalAlpha*=clamp((1-fade)*3)}
  g.save();g.scale(-1,1);
  if(!dead)g.globalAlpha*=globalThis.LeafGuild?.workAlpha?.(m,38)??1;
  g.drawImage(art,f%4*112,Math.floor(f/4)*104,112,104,-56,-100-hop,112,104);
  g.restore();
  if(a){
   g.translate(0,m.base-m.y);
   if(k===frog)water(g,a);
   else if(k===fox)sweep(g,a.t);
   else seeds(g,a.t);
  }else if(dead||hurt){
   const u=dead?fade:clamp(1-m.hurt/.32);
   if(u<1)for(let j=0;j<(dead?13:5);j++){
    const x=Math.cos(j*2.39)*(17+u*61),y=-34+Math.sin(j*2.39)*(15+u*30)-u*21;
    glint(g,x,y,(1-u)*6,tints[k-frog]);
   }
  }
  g.restore();
 }
 return Object.freeze({strike,draw});
})();
