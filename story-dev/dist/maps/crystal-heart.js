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
  g.restore();return true;
 }
 // Draw after the world transform so camera motion cannot displace the bar.
 let tracked=null,trail=0,last=0;
 function bossBar(g,enemies,width,now){
  const m=enemies.find(e=>e.mossback&&e.alive&&e.hp>0&&e.maxHP>0);
  if(!m){tracked=null;return}
  const ratio=min(1,m.hp/m.maxHP);
  if(tracked!==m||reduced||now-last>.5)trail=ratio;
  else trail=max(ratio,trail-max(0,now-last)*.38);
  tracked=m;last=now;
  const half=min(292,round(width*.23)),x=-half,w=half*2;
  const ink='#180f22',gold='#d99a50',light='#ffe4a2';
  g.save();g.translate(round(width/2),90);
  const box=(c,l,t,b,h)=>{g.fillStyle=c;g.fillRect(l,t,b,h)};
  // Stepped bronze bezel with a dark enamel nameplate.
  box(ink,-126,-8,252,36);box(ink,-134,-2,268,30);
  box(gold,-123,-6,246,2);box('#492335',-123,-4,246,24);
  box('#291828',-119,-1,238,22);
  for(const d of [-1,1]){
   box(gold,d<0?x:130,15,half-130,2);
   for(let i=0;i<3;i++)box(i===0?light:gold,d*(134+i*9)-3,6+i*2,6,6);
  }
  g.textBaseline='middle';text(g,'Lv.10  잠식된 이끼거북',0,9,18,'#fff1c7');
  box(ink,x-9,20,w+18,32);box(gold,x-5,23,w+10,26);
  box(light,x-4,23,w+8,2);box('#713c36',x-4,47,w+8,2);
  box(ink,x-2,26,w+4,20);box('#402133',x,28,w,16);
  const fill=max(1,round(w*ratio));
  box('#ffb964',x,28,round(w*trail),16);
  box('#a51d41',x,28,fill,16);box('#e23950',x,29,fill,11);
  box('#ff6b62',x,29,fill,4);box('#ffb680',x,29,fill,1);
  box('#ffefbc',x+fill-1,28,1,16);
  for(const d of [-1,1]){
   const end=d*(half+12);
   for(let i=-5;i<=5;i++){
    const r=(6-Math.abs(i))*4;
    box(ink,end-r,34+4*i,r*2,4);
    if(r>4)box(gold,end-r+4,34+4*i,2*r-8,4);
    if(r>8)box('#53162d',end-r+8,34+4*i,2*r-16,4);
    if(r>12)box(i<0?'#ff8672':'#c72852',end-r+12,34+4*i,2*r-24,4);
   }
   box('#fff2bf',end-4,30,5,5);
  }
  g.restore();
 }
 const dawn=['#153036','#235341','#57994b','#a5e566','#ffe883','#fffad7'];
 function burst(m,at,scale=1){
  if(m.alive||!m.storyBoss||broken?.mob===m)return;
  const dir=m.crystal?.phase&&m.crystal.phase!=='rest'?m.crystal.dir:
   typeof p!=='undefined'&&p?p.x<m.x?-1:1:m.facing;
  broken={mob:m,x:m.x,y:m.y,dir:dir||1,at,scale};
 }
 // The shell breaks apart using tiles from its own atlas, never the live monster.
 function fragments(g,t){
  if(!art?.[0].naturalWidth)return;
  g.imageSmoothingEnabled=false;
  for(let j=0;j<16;j++)for(let i=0;i<16;i++){
   const seed=(i*73+j*37+i*j*11)%101/101;
   const age=max(0,t-.13*seed),life=.24+seed*.58;
   if(age>=life)continue;
   const x=(i-8)*16,y=(j-16)*16+3;
   const dx=x+age*(x*1.36+sin(84*seed)*68);
   const dy=y-age*(74+145*seed-y*.28)+age*age*510;
   if(dy>1)continue;
   const size=max(2,round(8*min(1,(life-age)*3))*2);
   g.globalAlpha=min(1,(life-age)*4);
   g.drawImage(art[0],320+i*20,320+j*20,20,20,round(dx),round(dy),size,size);
  }
  g.globalAlpha=1;
 }
 function sprout(g,x,z){
  for(let j=0;j<13;j++){
   const w=min(5,j+1,13-j),b=x+round(j*.6);
   bar(g,dawn[0],b-w,z+j,2*w+1);
   bar(g,dawn[2],b-w+1,z+j,2*w-1);
   bar(g,dawn[3],b,z+j,w);
   bar(g,dawn[4],b,z+j);
   if(j%3===1&&w>3)bar(g,dawn[3],b-2,z+j,2);
  }
 }
 function shatter(g,t){
  if(t<.58){
   const u=t/.58;
   sprite(g,t<.19?3:t<.38?1:4,round(sin(t*104)*u*4),0,1);
   for(let k=0;k<6;k++){
    const angle=k*PI/3+.35;
    for(let i=0;i<round(u*16);i++){
     const x=-1+round(i*Math.cos(angle)+sin(i*2)*1.3),z=32+round(i*sin(angle));
     bar(g,blight[2],x-1,z,3);bar(g,blight[4],x,z);
    }
   }
   flare(g,blight,-1,32,round(2+u*6));return;
  }
  const u=t-.58;
  if(u<.95)fragments(g,u);
  if(u<.46){
   g.globalAlpha=1-u/.46;
   for(let k=0;k<18;k++){
    const a=k*PI/9,r=(1-(1-u/.46)**3)*(k%2?46:64);
    for(let i=0;i<9;i++){
     const x=round((r-i)*Math.cos(a)),z=32+round((r-i)*sin(a));
     if(z>0)bar(g,blight[i<2?5:3],x,z,2,2);
    }
   }
   flare(g,blight,0,32,round(28*(1-u/.46)));
  }
  for(let i=0;i<62;i++){
   const a=i*2.4,v=(i*43%67)/67,life=.57+1.41*v;
   if(u>=life)continue;
   const x=round(Math.cos(a)*(6+(1-Math.exp(-u*3))*(24+v*42))+sin(i+u*5)*u*4);
   const z=round(32+sin(a)*u*68+u*(22+v*26)-u*u*(i%3?29:12));
   if(z<2)continue;
   g.globalAlpha=min(1,(life-u)*2.8);
   if(i%3===0)leaf(g,u>.49?dawn:blight,x,z,sin(a+u*7)>0?1:-1,3+i%4);
   else if(i%5===0)flare(g,dawn,x,z,2);
   else bar(g,i%2?'#ffdf85':'#ceff9e',x,z,1,2);
  }
  // A final green leaf lifts away from the broken dark one.
  if(u>.43){
   const v=(u-.43)/1.57;
   g.globalAlpha=min(1,v*6,(1-v)*4);
   const x=round(sin(v*7)*4),z=round(20+v*46);
   sprout(g,x,z);
   flare(g,dawn,x,z,round(2+2*sin(v*PI)));
  }
 }
 function effects(g,enemies,ground,view,width,now){
  if(!broken)return false;
  const t=max(0,now-broken.at);
  if(t>=2.58){broken=null;return false}
  if(broken.x<view-360||broken.x>view+width+360)return false;
  g.save();g.translate(round(broken.x),round(broken.y));
  g.scale(broken.scale*broken.dir,broken.scale);
  if(reduced){
   g.globalAlpha=max(0,1-t/1.18);sprite(g,4,0,0,1);
   g.globalAlpha=min(1,t*2,2.58-t);sprout(g,0,32);
  }else shatter(g,t);
  g.restore();
  return false;
 }
 // Four world pixels per texel. Keep edges hard even at fractional world positions.
 // Reuse a low-resolution raster surface for the active attack.
 let surface;
 function raster(){
  if(surface)return surface;
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  canvas.width=123;canvas.height=78;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  const pixels=ctx.createImageData(canvas.width,canvas.height),data=new Uint32Array(pixels.data.buffer);
  const colors=new Map();
  const rgba=new Uint8Array(4),packed=new Uint32Array(rgba.buffer);
  const paint={
   put(c,x,z,w,h){
    const left=max(0,x),right=min(canvas.width,x+w);
    if(left>=right)return;
    let ink=colors.get(c);
    if(ink===undefined){
     const rgb=parseInt(c.slice(1),16);
     rgba.set([rgb>>16,rgb>>8&255,rgb&255,255]);ink=packed[0];colors.set(c,ink);
    }
    for(let j=max(0,z);j<min(canvas.height,z+h);j++){
     const offset=(canvas.height-1-j)*canvas.width;
     if(right===left+1)data[offset+left]=ink;
     else data.fill(ink,offset+left,offset+right);
    }
   }
  };
  return surface={paint,draw(g,a,n,H,u){
   data.fill(0);strike(paint,a,n,H,u);ctx.putImageData(pixels,0,0);
   g.imageSmoothingEnabled=false;
   g.drawImage(canvas,0,canvas.height-H,n,H,0,-H*4,n*4,H*4);
  }};
 }
 const stone=['#21142c','#552d39','#af4931','#ff9031','#ffdd73','#fffbd8'];
 const thorn=['#140e26','#3b1749','#871e65','#df3992','#ff91ce','#fff5b9'];
 const blight=['#140c23','#3e103c','#951440','#f12955','#ff7991','#fff3bd'];
 function bar(g,c,x,z,w=1,h=1){
  if(g===surface?.paint)return g.put(c,round(x),round(z),w,h);
  g.fillStyle=c;g.fillRect(round(x)*4,-(round(z)+h)*4,w*4,h*4);
 }
 function flare(g,p,x,z,r){
  bar(g,p[3],x-r,z,2*r+1);bar(g,p[4],x,z-r,1,2*r+1);
  bar(g,p[5],x-1,z,3);bar(g,p[5],x,z-1,1,3);
 }
 // Serrated leaves with a luminous spine, also used for the hooked thorns.
 function leaf(g,p,x,z,d,n){
  for(let j=0;j<n;j++){
   const r=min(j+1,n-j-1,round(n*.24)),b=x+d*(j+round(j/3));
   bar(g,p[0],b-r,z+j,2*r+1);
   if(r>0)bar(g,p[2],b-r+1,z+j,2*r-1);
   if(r>1)bar(g,p[3],b+(d>0?0:1-r),z+j,r);
   bar(g,p[4],b,z+j);
  }
 }
 function roots(g,n,H,u){
  for(const d of [-1,1,0]){
   const h=round(H*(d ? .76 : 1)*min(1,.52+u*3,.09+3*(1-u)));
   for(let j=0;j<h;j++){
    const b=round(n/2+d*(7+j*.24)+sin(j*.24+d*2)*2);
    const r=min(h-j,round((d?3:4)*(1-j/h)+1));
    bar(g,thorn[0],b-r,j,2*r+1);
    bar(g,thorn[1],b-r+1,j,2*r-1);
    bar(g,thorn[2],b-r+1,j,r);
    bar(g,thorn[j%6===0?5:4],b-r+1,j);
    if(j%8===3&&j<h-5)leaf(g,thorn,b,j,(j%16===3?1:-1),6);
   }
  }
 }
 function rupture(g,p,n,H,u,big,dir){
  const count=big?11:7,step=n/count;
  for(let k=0;k<count;k++){
   const i=big?(k%2?count-1-(k>>1):k>>1):k;
   const pos=(i+.5)/count,d=big?2*pos-1:dir;
   const delay=big?Math.abs(d)*.13:(dir>0?pos:1-pos)*.17;
   const t=max(0,u-delay),peak=big?1-.45*Math.abs(d)-(i%2?0:.21):.53+.45*Math.abs(sin(i*17+1));
   const h=round(H*peak*min(1,.48+4*t,3*(1-u)+.06));
   const x=round(n*pos),r=round(step*.73);
   for(let j=0;j<h;j++){
    const v=j/h,b=x+round(d*v*(big?13:5))+((j+i*3)%9<2?1:0);
    const edge=big?1-v*v:1-v**4;
    const w=max(1,round(r*edge)-(j%8===4?1:0));
    bar(g,p[0],b-w,j,2*w+1);
    bar(g,p[1],b-w+1,j,2*w-1);
    bar(g,p[2],b-w+1,j,w);
    bar(g,p[3],b-w+1,j,min(2,w));
    if(big){
     bar(g,p[4],b,j);
     if(j===h-1)bar(g,p[5],b,j);
     if(j%10===4&&w>3)for(let a=1;a<w;a++)bar(g,p[3],b+a*(j%20===4?1:-1),j+a);
    }else if(j>=h-3)bar(g,p[j===h-1?5:3],b-w,j,2*w+1);
    if(j<h*.58)bar(g,p[5],b-1,j,max(1,round(4-7*v)));
   }
   if(big&&h>14)leaf(g,p,x+d*4,round(h*.42),i%2?1:-1,10);
   if(!reduced&&h>6&&k%2===0&&t<.49)flare(g,p,x+d*3,h-3,3);
  }
 }
 function strike(g,a,n,H,u){
  const big=a.kind==='burst',vine=a.kind==='vine',p=big?blight:vine?thorn:stone;
  if(vine)roots(g,n,H,u);
  else rupture(g,p,n,H,u,big,a.dir);
  bar(g,p[0],0,0,n,3);
  bar(g,p[3],0,1,n);
  for(let i=0;i<n;i+=4){
   const h=round((2+i*13%5)*(1-u));
   bar(g,p[4],i,1,3,h);bar(g,p[5],i,1,2,max(1,h-1));
  }
  if(reduced)return;
  // Deterministic shards follow short ballistic arcs; no random flicker on redraw.
  for(let i=0;i<(big?48:19);i++){
   const d=i%2?1:-1,t=(u+.1)*(1+(i%5)*.08);
   const x=round(n*(.1+(i*37%83)/103)+d*t*n*.19);
   const z=round(H*((.6+i*23%73/67)*t-.83*t*t)*(big||vine?1:1.75));
   if(z<1||x<0||x>=n)continue;
   if(big&&i%4===0)leaf(g,p,x,z,d,5);
   else if(i%3===0){bar(g,p[0],x-1,z,3,3);bar(g,p[2],x,z+1,2,2);bar(g,p[4],x,z+2)}
   else bar(g,p[i%2?4:5],x,z,1,1+i%3);
  }
 }
 // No countdown or phase-dependent decoration. The footprint alone communicates danger.
 const glyphs={
  W:[17,17,17,21,21,21,10],A:[14,17,17,31,17,17,17],R:[30,17,17,30,20,18,17],
  N:[17,25,25,21,19,19,17],I:[31,4,4,4,4,4,31],G:[14,17,16,23,17,17,14]
 };
 const letters=[];
 for(const [i,key] of [...'WARNING'].entries()){
  glyphs[key].forEach((mask,row)=>{
   for(let j=0;j<5;j++)if(mask&(16>>j))letters.push([19*i+3*j-64,3*row-10]);
  });
 }
 function warning(g,cx,cy){
  g.save();g.translate(round(cx),round(cy));
  const box=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  for(let j=-5;j<=5;j++){
   const r=112-4*Math.abs(j);
   box('#230915',-r,-2+j*4,2*r,4);
   box('#741020',-r+5,-2+j*4,2*r-10,4);
   box('#3b0917',-r+10,-2+j*4,2*r-20,4);
   for(const d of [-1,1]){
    box('#ff3542',d*(r-3)-3,-2+j*4,6,4);
    box('#fd3447',d*(r+10)-3,-2+j*4,6,4);
   }
  }
  for(const d of [-1,1]){
   box('#ff3946',-92,d*21-1,184,3);
   box('#ffb190',-68,d*21,136,1);
   box('#ff4851',d*81-3,-10,6,13);
   box('#ff9173',d*81-3,6,6,5);
  }
  for(const [x,y] of letters)box('#a30d22',x,y+2,3,3);
  for(const [x,y] of letters)box(y<0?'#fff4d7':'#ff9885',x,y,3,3);
  g.restore();
 }
 function danger(g,lo,hi,y,height){
  const w=hi-lo,top=y-height;
  g.save();g.beginPath();g.rect(lo,top,w,height);g.clip();
  g.fillStyle='#ff102b45';g.fillRect(lo,top,w,height);
  g.fillStyle='#ff243c26';
  for(let x=round(lo)-height;x<hi;x+=32)
   for(let j=0;j<height;j+=4)g.fillRect(x+j,y-j-4,8,4);
  g.fillStyle='#ff2336';
  for(const edge of [lo,hi-4])g.fillRect(edge,top,4,height);
  g.fillRect(lo,y-7,w,7);
  g.fillStyle='#ffb09a';g.fillRect(lo,y-4,w,2);
  for(const x of [lo,hi-18]){
   g.fillRect(x,top,18,4);g.fillRect(x,y-10,18,4);
  }
  g.restore();
 }
 function zone(g,a,s,y,view,width){
  if(a.phase==='rest')return;
  const w=a.hi-a.lo,mid=(a.hi+a.lo)/2;
  g.save();
  if(a.phase==='warn'){
   danger(g,a.lo,a.hi,y,s.height);
   warning(g,max(view+132,min(view+width-132,mid)),y-341);
  }else{
   if(a.hi<view||a.lo>view+width){g.restore();return}
   const u=1-a.left/s.active;
   g.beginPath();g.rect(a.lo,y-s.height,w,s.height+3);g.clip();
   g.translate(round(a.lo),round(y));
   const n=Math.ceil(w/4),H=Math.ceil(s.height/4),phase=min(1,max(0,u)),fx=raster();
   if(fx&&n<=123&&H<=78)fx.draw(g,a,n,H,phase);
   else strike(g,a,n,H,phase);
  }
  g.restore();
 }
 return Object.freeze({images,enter,draw,slime,bossBar,burst,effects,sound,zone,bodyScale:2.32,sign:WindForest.sign,
  shadow:WindForest.shadow,portalHeight:140,place:x=>[x,574]});
})();
