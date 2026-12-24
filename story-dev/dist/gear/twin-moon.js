'use strict';
// First job only. The native spin still owns the sword poses, sounds and both damage rolls.
window.LeafTwinMoon=(()=>{
 const skill=JOB_SKILLS.earthQuake,originalDescription=skill.desc;
 skill.desc=rank=>p?.job==='warrior'&&!p.secondJob
  ? '푸른 달과 금빛 달의 검기로 주변을 두 번 벤다 · 타격당 공격력 '+(200+50*rank)+'% · 마지막 타격 '+(1+.25*rank)+'초 기절'
  : originalDescription(rank);
 const TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-clamp(x))**3;
 const cold=['#141d68','#274ae9','#009dff','#37edff','#d4ffff','#ffffff'];
 const hot=['#721343','#df3027','#ff7d19','#ffcc39','#ffefad','#fffef2'];
 const hits=new WeakMap();
 function active(hero,pose){
  return hero?.job==='warrior'&&!hero.secondJob&&pose?.kind==='earthQuake'&&!!pose.spinWeapon;
 }
 // Keep contact points in world space. Never retain a mob, change its state or roll damage here.
 function contact(pose,final,x,y){
  let list=hits.get(pose);
  if(!list){list=[];hits.set(pose,list)}
  const index=final?1:0;
  const pass=list[index]??={time:pose.elapsed,points:[]};
  const first=pass.points.length===0;
  if(pass.points.length<12&&!pass.points.some(pt=>Math.abs(pt.x-x)<16&&Math.abs(pt.y-y)<16))
   pass.points.push({x,y});
  return first;
 }
 // Reuse the same pixel surface for both depth passes.
 let layer;
 function surface(){
  if(!layer){
   const tile=document.createElement('canvas');
   tile.width=tile.height=240;
   layer=tile.getContext('2d');
  }
  return layer;
 }
 const glows=new Map();
 function prepare(){
  if(layer||typeof document==='undefined')return;
  surface();
  for(const color of [cold[2],hot[2],'#120b4b']){
   const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
   const g=sprite.getContext('2d'),grad=g.createRadialGradient(32,32,0,32,32,32);
   grad.addColorStop(0,color);grad.addColorStop(.42,color+'84');grad.addColorStop(1,color+'00');
   g.fillStyle=grad;g.fillRect(0,0,64,64);glows.set(color,sprite);
  }
 }
 function glow(g,x,y,r,color,alpha){
  if(alpha<=0||r<=0)return;
  const before=g.globalAlpha;g.globalAlpha=before*alpha;
  g.drawImage(glows.get(color),x-r,y-r,r*2,r*2);g.globalAlpha=before;
 }
 function star(g,x,y,r,col,angle=0){
  if(r<1)return;
  g.save();g.translate(x,y);g.rotate(angle);
  g.beginPath();g.moveTo(r,0);g.lineTo(.12*r,.1*r);g.lineTo(0,.75*r);
  g.lineTo(-.1*r,.1*r);g.lineTo(-r,0);g.lineTo(-.1*r,-.1*r);
  g.lineTo(0,-.75*r);g.lineTo(.12*r,-.1*r);g.closePath();
  g.fillStyle=col;g.fill();g.restore();
 }
 function shard(g,x,y,dx,dy,width,color){
  const f=width/(Math.hypot(dx,dy)||1),u=dy*f,v=-dx*f;
  g.beginPath();g.moveTo(x-dx,y-dy);g.lineTo(x+u,y+v);g.lineTo(x+dx*.32,y+dy*.32);
  g.lineTo(x-u,y-v);g.closePath();g.fillStyle=color;g.fill();
 }
 // A narrow rotating cut follows the blade. The near edge is painted over the boots only.
 function orbit(g,age,final,back){
  if(age<-.17||age>.29)return;
  const c=final?hot:cold,q=clamp((age+.17)/.46);
  const r=(final?161:147)*(.24+.76*out(q*2.1));
  const spin=out(q*1.26)*TAU+.35;
  g.save();g.translate(0,22);g.rotate(final?.17:-.14);g.scale(1,.29);
  g.globalAlpha*=Math.min(1,q*5,clamp((1-q)*1.65));
  g.beginPath();g.rect(-194,back?-194:0,388,194);g.clip();
  for(let arm=0;arm<2;arm++){
   const end=spin+arm*Math.PI;
   for(let j=0;j<4;j++){
    const a=end-2.72+j*.68;
    g.beginPath();g.arc(0,0,r,a,a+.7);
    g.strokeStyle=c[j+1];g.lineWidth=3+3*j;g.stroke();
    g.beginPath();g.arc(0,0,r+8,a,a+.66);
    g.strokeStyle=c[j+2];g.lineWidth=2;g.stroke();
   }
  }
  g.restore();
 }
 // Tapered quadratic bands. Each band has its own leading tip and trailing edge.
 function band(g,a,b,bend,off,inner,outer,color){
  if(b<=a)return;
  const x=t=>376*t-188,y=(t,w)=>off+4*t*(1-t)*(bend+w);
  const m=(a+b)*.5,mx=x(m);
  g.beginPath();g.moveTo(x(a),y(a,inner));
  g.quadraticCurveTo(mx,2*y(m,inner)-.5*(y(a,inner)+y(b,inner)),x(b),y(b,inner));
  g.lineTo(x(b),y(b,outer));
  g.quadraticCurveTo(mx,2*y(m,outer)-.5*(y(a,outer)+y(b,outer)),x(a),y(a,outer));
  g.closePath();g.fillStyle=color;g.fill();
 }
 function slash(g,age,final,finishAge){
  if(age<-.19||age>(final?.42:.82))return;
  const c=final?hot:cold,swipe=clamp((age+.19)/.215);
  const head=swipe*(2-swipe);
  const echo=final?0:clamp(1-Math.abs(finishAge-.015)/.16);
  const fade=clamp(1-Math.max(0,age-.024)/.24);
  const power=final?fade:Math.max(fade,echo*.9,.23*clamp((.78-age)/.22));
  if(!power)return;
  const tail=out((finishAge-.112)/.238)*.97;
  const bend=42+Math.min(1,Math.max(age,0)*4)*10;
  const w=(final?36:30)*(.24+.76*power);
  g.save();
  if(final)g.scale(-1,1);
  g.rotate(-.758);
  if(final)g.scale(-1,1);
  g.globalAlpha*=power*clamp(swipe*4);
  const base=-23;
  glow(g,4,bend+base,92,c[2],.52);
  band(g,tail,head,bend,base,-w*1.35,w*.38,c[0]);
  band(g,tail,head,bend,base,-w*1.13,w*.32,c[1]);
  band(g,tail,head,bend,base,-w*.81,w*.22,c[2]);
  band(g,tail,head,bend,base,-w*.52,w*.14,c[3]);
  band(g,tail,head,bend,base,-w*.26,w*.09,c[4]);
  band(g,tail,head,bend,base,-w*.11,0,c[5]);
  for(let i=0;i<7;i++){
   const a=Math.max(tail,.028+i*.127),b=Math.min(head-.045,a+.09+(i%3)*.022);
   const k=-1.4-(i%3)*.235;
   band(g,a,b,bend,base,w*k,w*(k+.11),c[i%2+2]);
   band(g,a+.03,b+.009,bend,base,-w*.62,-w*(.52-i%3*.1),c[1]);
  }
  band(g,tail,head-.02,bend,base,w*.55,w*.61,c[3]);
  band(g,tail+.08,head-.12,bend,base,-w*2.08,-w*2.02,c[2]);
  const tip=376*head-188,h=base+4*head*(1-head)*bend;
  glow(g,tip,h,42,c[2],.92);star(g,tip,h,24,c[5],.25);
  g.restore();
 }
 function eclipse(g,t,f){
  if(t<-.55||f>.4)return;
  const join=out((t+.55)/.52),open=out(f/.24),r=18+join*61+open*48;
  g.save();g.translate(0,-6);
  g.globalAlpha*=join*clamp(1-Math.max(0,f)/.36);
  glow(g,0,0,r*1.62,'#120b4b',.8);
  g.fillStyle='#100d42a8';g.beginPath();g.arc(0,0,r,0,TAU);g.fill();
  const a=clamp((t-.09)/.31);
  // Small stars spiral into the shadow between the two crescents.
  for(let i=0;i<23;i++){
   const angle=i*2.4+t*.86,rr=(.17+(i*19%23)*.031)*r;
   const x=rr*Math.cos(angle),y=rr*Math.sin(angle);
   if(i%4) {g.fillStyle='#c1deffac';g.fillRect(x,y,1.8,1.8)}
   else star(g,x,y,3.8+Math.sin(angle+t*8)*1.8,cold[4],.2);
  }
  for(let k=0;k<2;k++){
   const c=k?hot:cold;
   g.save();g.rotate(-.8+join*.6+open*1.4+k*Math.PI);
   if(k)g.globalAlpha*=a;
   glow(g,r*.86,0,r*.72,c[2],.8);
   g.beginPath();g.arc(0,0,r,-1.51,1.52);
   g.bezierCurveTo(r*1.03,r*.52,r*.93,-r*.73,0,-r);
   g.fillStyle=c[2];g.fill();
   g.beginPath();g.arc(0,0,r,-1.51,1.52);g.strokeStyle=c[4];g.lineWidth=2;g.stroke();
   for(let j=0;j<4;j++){
    const angle=-1.44+j*.76;
    g.beginPath();g.arc(0,0,r+8,angle,angle+.59);g.strokeStyle=c[2];g.lineWidth=1.6;g.stroke();
   }
   for(let i=0;i<9;i++){
    const ang=i*.351-1.4;
    star(g,Math.cos(ang)*(r+8),Math.sin(ang)*(r+8),i===4?10:3,c[4],ang);
   }
   g.restore();
  }
  g.restore();
 }
 function fragments(g,age,final){
  if(age<0||age>.49)return;
  const q=age/.49,c=final?hot:cold,sign=final?1:-1;
  g.save();g.globalAlpha*=1-q*q;
  for(let j=0;j<(final?37:24);j++){
   const angle=j*2.39996+.44,dx=Math.cos(angle),dy=Math.sin(angle);
   const v=.42+(j*17%31)/53,d=(31+out(q*1.25)*154)*v;
   const x=dx*d,y=dy*d*.91+q*q*37;
   const len=(1-q)*(j%5===0?34:9+j%8);
   if(j%7===0)star(g,x,y,(1-q)*9,c[4],sign*q);
   else shard(g,x,y,dx*len,dy*len-q*4,(1-q)*(1.3+j%3),c[2+j%4]);
  }
  g.restore();
 }
 function paint(g,pose,back,frames){
  const t=pose.elapsed-frames[7],f=pose.elapsed-frames[14];
  if(back){
   eclipse(g,t,f);
   if(t<-.02){
    const q=clamp((t+.63)/.6);
    g.globalAlpha*=q;
    for(let j=0;j<17;j++){
     const a=TAU*j/17+q*2.3,r=(1-q)*(96+j%4*18)+23;
     const x=Math.cos(a)*r,y=Math.sin(a)*r;
     shard(g,x,y,x*.16-y*.11,y*.16+x*.11,1.6,cold[2+j%4]);
    }
    glow(g,56,24,q*48,cold[2],.86);star(g,56,24,q*21,cold[5],q*1.7);
    g.globalAlpha=1;
   }
   const burst=clamp(1-Math.abs(f-.02)/.145);
   if(burst){
    glow(g,0,4,181,hot[2],burst*.86);
    g.globalAlpha=burst;
    star(g,0,5,152,hot[3],0);star(g,0,5,112,cold[4],Math.PI/2);
    g.globalAlpha=1;
   }
   slash(g,t,false,f);slash(g,f,true,f);
   fragments(g,t,false);fragments(g,f,true);
  }
  orbit(g,t,false,back);orbit(g,f,true,back);
  if(!back&&f>=0&&f<.41){
   const q=f/.41;
   g.globalAlpha=1-q;
   for(let j=0;j<14;j++){
    const x=(j%2?1:-1)*out(q)*(53+j%7*15),y=82-q*(1-q)*(71+j%5*50);
    shard(g,x,y,Math.sign(x)*(8+14*(1-q)),(q-.5)*20,2,hot[2+j%4]);
   }
  }
 }
 function flashes(g,pose){
  const list=hits.get(pose);
  if(!list)return;
  for(let pass=0;pass<2;pass++){
   const batch=list[pass];if(!batch)continue;
   const t=(pose.elapsed-batch.time)/.28;
   if(t<0||t>=1)continue;
   const c=pass?hot:cold;
   for(const pt of batch.points){
    g.save();g.translate(Math.round(pt.x),Math.round(pt.y));
    g.globalAlpha*=1-t*t;
    const r=(pass?42:31)*(1-t*.74);
    glow(g,0,0,r*1.35,c[2],.85);
    g.scale(pose.dir,1);
    const d=r*.82,s=pass?1:-1;
    if(pass){
     shard(g,0,0,d,-d,5,cold[3]);shard(g,0,0,-d,d,5,cold[3]);
    }
    shard(g,0,0,d,s*d,5,c[3]);shard(g,0,0,-d,-s*d,5,c[3]);
    star(g,0,0,r*.48,c[5],.07);
    g.restore();
   }
  }
 }
 function draw(g,hero,pose,back,frames,reach,left,top,w,h){
  if(hero.x<left-248||hero.x>left+w+248||hero.y<top-188||hero.y>top+h+362)return;
  if(pose.elapsed<.03||pose.elapsed>frames[14]+.50)return;
  if(!back&&(pose.elapsed<frames[7]-.17||pose.elapsed>frames[14]+.41))return;
  prepare();
  const tile=layer;
  tile.setTransform(1,0,0,1,0,0);tile.clearRect(0,0,240,240);
  tile.save();tile.translate(120,120);tile.scale(.625,.625);
  paint(tile,pose,back,frames);tile.restore();
  const sx=reach.side/160,sy=(reach.up+reach.down)/320;
  g.save();g.imageSmoothingEnabled=false;
  g.translate(Math.round(hero.x),Math.round(hero.y+(reach.down-reach.up)/2));
  g.scale(pose.dir*sx,sy);g.drawImage(tile.canvas,-192,-192,384,384);g.restore();
  if(!back)flashes(g,pose);
 }
 return Object.freeze({active,contact,draw,prepare});
})();
