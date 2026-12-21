'use strict';
const CrystalHeart=(()=>{
 const {min,max,round,sin,PI}=Math;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const ambience=WindForest.makeAmbience('assets/story/crystal-heart/echoes.ogg',.22,18);
 let art,broken,cued;
 function images(){
  if(!art)art=['mossback','seal'].map(name=>{
   const img=new Image();img.decoding='async';img.src='assets/story/crystal-heart/'+name+'.webp';return img;
  });
  return art;
 }
 function enter(){broken=cued=null;images()}
 function draw(g,view,span,t){
  const plate=images()[1],world=MAPS[p.map].width;
  g.save();g.imageSmoothingEnabled=true;
  if(plate.naturalWidth){
   // Upper wall moves more slowly than the contact plane. The grass rim stays at y=574.
   const w=round(span+(world-span)*.36),x=round(view*.36);
   g.drawImage(plate,0,0,1774,722,-x,0,w,574);
   g.drawImage(plate,0,722,1774,165,-view,574,world,146);
   if(!reduced){
    g.globalAlpha=.26+.16*sin(t*2);
    const cx=round(w*.503)-x;
    const glow=g.createRadialGradient(cx,175,2,cx,175,67);
    glow.addColorStop(0,'#ff3048');glow.addColorStop(1,'#ff142900');
    g.fillStyle=glow;g.fillRect(cx-68,107,136,136);
    for(let j=0;j<24;j++){
     const u=(j*.713+t*.073)%1;
     g.globalAlpha=.62*sin(PI*u);g.fillStyle=j%3?'#ee5553':'#ffb978';
     g.fillRect(round(j*137%world-view+sin(t+j)*14),round(557-245*u),3,3);
    }
   }
  }else{
   g.fillStyle='#0e2735';g.fillRect(0,0,span,720);
   g.fillStyle='#77895a';g.fillRect(0,574,span,6);
  }
  g.restore();return true;
 }
 function sound(ac,fx,wanted,tone){
  ambience(ac,fx,wanted);
  if(!wanted||Story.paused)return;
  const a=mobs.find(m=>m.alive&&m.storyBoss)?.crystal;
  if(a?.phase!=='warn'){cued=null;return}
  if(cued===a.kind||a.left<.28)return;
  cued=a.kind;
  const notes=a.kind==='burst'?[45,49,52,57,61,64]:a.kind==='vine'?[69,76,81]:[62,55,48];
  notes.forEach((n,i)=>tone(n,ac.currentTime+.11*i,.24,.06-i*.006,'sine',fx,.009));
 }
 function sprite(g,k,x,y,dir){
  if(!art?.[0].naturalWidth)return;
  g.save();g.translate(round(x),round(y));g.scale(dir,1);g.imageSmoothingEnabled=false;
  g.drawImage(art[0],k%3*320,Math.floor(k/3)*320,320,320,-128,-252.8,256,256);g.restore();
 }
 function slime(g,m,t,view,width){
  if(!m.storyBoss)return false;
  if(!m.alive||m.x<view-180||m.x>view+width+180)return true;
  const a=m.crystal,casting=a&&a.phase!=='rest',dir=casting?a.dir:p.x<m.x?-1:1;
  let k=0;
  if(casting){
   if(a.phase==='strike')k=a.kind==='vine'?5:4;
   else if(a.kind==='vine')k=5;
   else if(a.kind==='burst'&&a.left>1.05)k=5;
   else k=a.left<.13?3:a.duration-a.left<.25?1:2;
  }else if(m.hurt>.15)k=4;
  else if(m.walking&&!reduced&&sin(t*4)>.45)k=1;
  g.save();g.fillStyle='#160c28ac';g.beginPath();g.ellipse(m.x,m.y,108,9,0,0,2*PI);g.fill();
  sprite(g,k,m.x,m.y,dir);
  const x=round(m.x),y=round(m.y)-266;
  g.fillStyle="#160e26";g.fillRect(x-94,y-25,188,38);
  g.fillStyle="#502340";g.fillRect(x-90,y,180,9);
  g.fillStyle=m.hp<=m.maxHP/4?"#ff5074":"#e7ab47";g.fillRect(x-90,y,round(180*m.hp/m.maxHP),9);
  g.fillStyle="#fff3c1";g.fillRect(x-46,y-2,2,13);
  text(g,"Lv.10  잠식된 이끼거북",x,y-6,14,"#fff2d1");
  g.restore();return true;
 }
 function burst(m,at,scale){
  if(!m.alive&&m.storyBoss)broken={x:m.x,y:m.y,dir:m.crystal?.dir||m.facing||1,at,scale};
 }
 function effects(g,enemies,ground,view,width,now){
  if(broken){
   const u=max(0,(now-broken.at)/.58);
   if(u>=1)broken=null;
   else{
    g.save();g.translate(broken.x,broken.y);g.scale(broken.scale,broken.scale);
    g.globalAlpha=min(1,1.6*(1-u));sprite(g,4,0,0,broken.dir);
    if(!reduced)for(let i=0;i<34;i++){
     g.fillStyle=['#a7cd53','#ff62ac','#fff3ab'][i%3];
     g.fillRect(round(sin(i*23)*(40+100*u)),round(-18-(i%9)*15-u*96),5,6);
    }
    g.restore();
   }
  }
  return false;
 }
 function poly(g,c,...v){
  g.fillStyle=c;g.beginPath();for(let j=0;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);g.closePath();g.fill();
 }
 function vine(g,x,y,h,d){
  g.save();g.translate(x,y);
  for(let j=0;j<h;j+=3){
   const v=j/h,b=round(sin(j*.063)*8+d*j*.19),w=round(14-12*v);
   g.fillStyle='#160e26';g.fillRect(b-w,-j,2*w+1,4);
   g.fillStyle='#782455';g.fillRect(b-w+2,-j,w,3);
   g.fillStyle='#ff489a';g.fillRect(b-w*.44,-j,3,3);
   if(j%27===12){const side=j%54===12?1:-1;poly(g,'#351335',b,-j,b+side*19,-j-12,b+side*6,-j+8)}
  }
  g.restore();
 }
 function zone(g,a,s,y,view,width){
  if(a.phase==='rest')return;
  const big=a.kind==='burst',c=big?'#ff486c':a.kind==='vine'?'#f888e6':'#ffbd60';
  const w=a.hi-a.lo,mid=(a.hi+a.lo)/2;
  g.save();
  if(a.phase==='warn'){
   const u=1-a.left/a.duration;
   g.fillStyle=c+'35';g.fillRect(a.lo,y-s.height,w,s.height);
   g.fillStyle='#150e24';g.fillRect(a.lo,y-12,w,14);
   g.fillStyle=c;g.fillRect(a.lo,y-8,w,7);
   for(const edge of [a.lo,a.hi-4])g.fillRect(edge,y-s.height,4,s.height);
   g.fillStyle='#fff4cb';g.fillRect(a.lo,y-8,w*u,4);
   const dir=mid<view+width/2?1:-1;
   for(const d of [dir,-dir]){
    if(d<0?a.lo<75:a.hi>WORLD-75)continue;
    const x=d<0?a.lo-8:a.hi+8;
    for(let i=0;i<2;i++){const b=x+d*i*17;poly(g,'#a2ffc7',b,y-42,b+13*d,y-30,b,y-18)}
   }
   const cx=max(view+150,min(view+width-150,mid)),top=y-341;
   g.fillStyle='#170e24f5';g.fillRect(cx-147,top,294,38);
   g.fillStyle=c;g.fillRect(cx-147,top+35,294*u,3);
   text(g,s.name+'  ·  '+(big?'빨간 구역 밖으로!':'범위 밖으로 이동'),cx,top+24,17,'#fffae8');
  }else{
   const u=1-a.left/s.active;
   g.beginPath();g.rect(a.lo,y-s.height,w,s.height+3);g.clip();
   if(a.kind==='vine'){
    const h=s.height*min(1,.55+u*3,3*(1-u)+.12);
    for(const d of [-1,1,0])vine(g,mid+34*d,y,h*(d?.72:1),d);
   }else{
    const n=big?13:8,r=w/n;
    g.fillStyle=big?'#ff305952':'#ffbd6033';g.fillRect(a.lo,y-s.height,w,s.height);
    for(let i=0;i<n;i++){
     const x=a.lo+(i+.5)*r,h=s.height*(i===n>>1?1:.6+.35*Math.abs(sin(i*37)))*(1-.45*u);
     poly(g,big?'#310e33':'#cb6134',x-r,y,x-8,y-h*.57,x+8,y-h,x+r,y);
     poly(g,c,x-r*.66,y,x+6,y-h*.94,x+1,y-h*.3,x+r*.66,y);
     poly(g,'#fff4cf',x-8,y,x+4,y-h*.58,x+10,y);
    }
    if(big&&!reduced)for(let j=0;j<42;j++){
     const x=mid+sin(j*41)*w*.49,z=y-(80+j*37%240)*u;
     poly(g,'#ff9fc2',x-6,z,x+2,z-12,x+6,z,x-2,z+5);
    }
   }
  }
  g.restore();
 }
 return Object.freeze({images,enter,draw,slime,burst,effects,sound,zone,bodyScale:2.32,sign:WindForest.sign,
  shadow:WindForest.shadow,portalHeight:140,place:x=>[x,574]});
})();
