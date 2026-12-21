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
 function enter(){broken=cued=null;images();surface()}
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
  let k=0,angle=0,dx=0,dip=0;
  const recovering=a?.phase==='rest'&&a.kind&&a.left>a.recovery-.24;
  if(casting){
   const u=1-a.left/a.duration;
   if(a.phase==='strike'){
    k=a.kind==='vine'?0:4;
    dip=a.kind==='vine'?3:8;dx=a.kind==='slam'?8:0;
   }else if(a.kind==='slam'){
    k=u<.15?1:u<.88?2:3;
    angle=u<.88?-.08*sin(u*PI):.07;dx=-5*sin(u*PI);
   }else if(a.kind==='vine'){
    k=u<.19?0:u<.43?5:u<.88?3:1;
    angle=-.055*sin(PI*u);dx=4*sin(PI*u);
   }else{
    k=u<.14?4:u<.91?5:0;
    dip=6*sin(u*PI);dx=sin(u*94)*2;
   }
  }else if(recovering){
   k=a.left>a.recovery-.12?4:1;
   dip=max(0,6-25*(a.recovery-a.left));
  }else if(m.hurt>.15)k=4;
  else if(m.walking&&!reduced&&sin(t*4)>.45)k=1;
  g.save();g.fillStyle='#160c28ac';g.beginPath();g.ellipse(m.x,m.y,108,9,0,0,2*PI);g.fill();
  g.translate(round(m.x),round(m.y));
  if(!reduced){g.translate(round(dx)*dir,0);g.rotate(angle*dir);g.scale(1+dip/500,1-dip/220)}
  sprite(g,k,0,0,dir);
  if(casting&&a.phase==='warn'&&a.kind==='burst'&&!reduced){
   const phase=1-a.left/a.duration;
   for(let i=0;i<22;i++){
    const v=(i/22+phase*2)%1,x=sin(i*63)*127*(1-v)+dir*20,z=-16-v*176;
    star(g,x,z,2+3*sin(PI*v),i%2?pink:ice);
   }
  }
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
 const blight=['#140c23','#3e103c','#951440','#f12955','#ff7991','#fff3bd'];
 function bar(g,c,x,z,w=1,h=1){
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
 // Reuse one half-resolution surface for crisp two-pixel steps. Coordinates
 // below are world units with positive z pointing up from the floor.
 let layer;
 function surface(){
  if(layer||typeof document==='undefined')return layer;
  const c=document.createElement('canvas');c.width=246;c.height=164;
  layer=c.getContext('2d');return layer;
 }
 const pink='#ff298a',ice='#ffb7ee',white='#fff9dd',ink='#190e24',gold='#ffb22d';
 function poly(g,c,...xy){
  g.fillStyle=c;g.beginPath();g.moveTo(xy[0],xy[1]);
  for(let i=2;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
  g.closePath();g.fill();
 }
 function ray(g,c,w,x,y,u,v){
  g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
 }
 function star(g,x,y,r,c){
  poly(g,c,x-r,y,x-2,y+2,x,y+r*1.6,x+2,y+2,x+r,y,x+2,y-2,x,y-r*1.6,x-2,y-2);
 }
 function rock(g,x,z,r,t){
  g.save();g.translate(x,z);g.rotate(t);
  poly(g,ink,-r,-r*.6,-r*.75,r*.5,0,r,r*.87,r*.45,r,-r*.2,r*.35,-r);
  poly(g,'#584550',-r*.84,-r*.46,-r*.62,r*.44,0,r*.84,r*.74,r*.33,r*.85,-r*.12,0,-r*.75);
  poly(g,'#ae825e',-r*.7,r*.32,0,r*.92,r*.82,r*.37,1,0);
  poly(g,'#ffcb77',-r*.7,r*.32,0,r*.92,r*.5,r*.6,-1,r*.65);
  g.restore();
 }
 function debris(g,w,h,t,kind){
  const slam=kind==='slam',big=kind==='burst',n=big?64:slam?30:19;
  for(let i=0;i<n;i++){
   const u=t*(1+i%5*.075)-i%7*.019;
   if(u<0||u>1)continue;
   const x=w*(.05+i*43%97/108)+(slam?42:(i%2?1:-1)*w*.12)*u;
   const z=h*(.25+i*17%29/38)*4*u*(1-u);
   if(x<1||x>w-1)continue;
   const r=(1-u*.6)*(4+i*11%10);
   if(i%4===0||slam&&i%3===1)rock(g,x,z,r*(slam?1.58:1),u*(i%2?5:-6)+i);
   else if(!slam&&i%3===0){
    g.save();g.translate(x,z);g.rotate(i+u*7);
    poly(g,'#a00654',-r,0,1,r*.55,r*1.5,0,0,-r*.55);
    ray(g,pink,1.7,-r,0,r*1.5,0);g.restore();
   }else if(i%5===0)star(g,x,z,r*.66,slam?white:ice);
   else ray(g,slam?gold:i%2?pink:ice,2+i%2,x,z,x+4,z+7*(1-u));
  }
 }
 function fissure(g,w,t,big){
  const c=big?pink:gold;
  let y=0;
  for(let x=0;x<w;x+=15){
   const z=sin(x*.173)*7;
   ray(g,ink,11,x,y,x+15,z);ray(g,c,5,x,y,x+15,z);ray(g,white,2,x,y,x+15,z);
   if(x%30===0)ray(g,c,2,x,y,x+10,z-11);
   y=z;
  }
 }
 function slam(g,w,u,t){
  const x=w*.37;
  for(let i=0;i<14;i++){
   const a=i*19%47/50,b=5+22*(1-t)*(i%3+1)/3,l=w*a;
   poly(g,'#997358',l,0,l+5,b*.6,l+12,b,l+21,b*.72,l+29,0);
   poly(g,'#d8ad76',l+5,b*.6,l+12,b,l+20,b*.72,l+13,b*.68);
  }
  fissure(g,w,t,false);
  for(let i=0;i<13;i++){
   const dx=(i-4)*14,h=(22+i*37%52)*(1-.47*u);
   poly(g,i%2?gold:'#ffee82',x-8,0,x+dx,h,x+9,0);
  }
  star(g,x,9,32*(1-.45*u),white);
  ray(g,white,4,x,2,w*(.62+.35*u),6);
 }
 function vines(g,w,h,u){
  for(const j of [-1,1,0]){
   const top=(j===0?.98:j<0?.65:.78)*h*(.56+.44*min(1,u*5));
   const base=w*(.5+j*.265);
   const spikes=[];
   let x=base,y=0;
   for(let i=1;i<=23;i++){
    const v=i/23,r=(j===0?14:11)*(1-v*.91);
    const X=base+sin(v*8+j*2+u*1.7)*11+v*j*7,Y=v*top;
    ray(g,ink,2*r+5,x,y,X,Y);ray(g,'#661243',2*r,x,y,X,Y);
    ray(g,'#351538',r*.96,x-r*.24,y,X-r*.24,Y);
    ray(g,i%6<3?'#c1d339':'#d42e70',max(1.5,r*.4),x-r*.74,y,X-r*.74,Y);
    ray(g,pink,2,x+r*.84,y,X+r*.84,Y);
    if(i%3===1&&i>2)spikes.push([i,X,Y,r]);
    x=X;y=Y;
   }
   for(const [i,X,Y,r] of spikes){
     const d=i%2?1:-1,b=X+d*r*.74;
     poly(g,'#9c004f',b,Y-10,b+d*(12+r*.5),Y+10,b,Y+3);
     poly(g,'#ff3377',b,Y-8,b+d*(12+r*.5),Y+10,b,Y+1);
     ray(g,ice,2,b+d*4,Y+2,b+d*(12+r*.5),Y+10);
   }
   ray(g,ice,3,x,y,x+sin(j+1)*5,y+5);
  }
 }
 function darkLeaf(g,w,h,u){
  const x=w*.5;
  for(let i=0;i<37;i++){
   const l=i*w/36,d=l-x,z=(1-Math.abs(d)/w*1.45)*h*(.41+i*23%31/57)*(1-.28*u);
   poly(g,i%2?'#900859':'#cf219b',l-27,0,l+d*.31,z,l+15,0);
   poly(g,i%3?pink:ice,l-13,0,l+d*.29,z*.85,l+7,0);
  }
  for(let i=0;i<43;i++){
   const l=w*i/42,d=l-x,z=h*(.23+i*27%19/26)*(1-Math.abs(d)/w);
   poly(g,i%3?'#ff68ce':'#fff8ff',l,0,l+d*.35,z,l+4,0);
  }
  g.save();g.translate(x,4);g.rotate(-.12);g.scale(w/490,h/310*(.75+.25*min(1,u*6)));
  // Serrated heart-shaped black leaf, with a glowing midrib and branching veins.
  const half=[0,12,-40,22,-105,85,-81,79,-136,149,-100,132,-117,207,-75,175,-69,240,-48,218,-26,275,-17,254,0,304];
  const outline=half.slice();
  for(let i=half.length-4;i>=0;i-=2)outline.push(-half[i]*(1+.09*sin(i)),half[i+1]*.97);
  for(const [s,c] of [[1.09,'#ff6ac8'],[1.035,ice],[1,'#170a26']]){
   g.save();g.scale(s,min(s,1.015));poly(g,c,...outline);g.restore();
  }
  for(const d of [-1,1]){
   for(let j=0;j<4;j++){
    const z=36+j*51+d*6,b=d*(90-j*15);
    for(let i=0;i<7;i++){
     const l=b*(.3+.077*i);
     ray(g,i%2?'#480c36':'#32072d',3,l,z+18+i*6,l*.79,z+25+i*6);
    }
    poly(g,'#400c3b',0,z,b,z+50,b*.4,z+12);
    for(const [color,r] of [['#930053',9],[pink,5],[ice,1.8]]){
     ray(g,color,r,0,z,b*.55,z+47);ray(g,color,r*.7,b*.55,z+47,b,z+61);
     ray(g,color,r*.5,b*.55,z+47,b*.62,z+77);
     ray(g,color,r*.33,b*.77,z+56,b*.84,z+70);
     ray(g,color,r*.37,b*.31,z+27,b*.56,z+29);
    }
   }
  }
  for(const [color,r] of [['#82094d',17],[pink,9],[white,3]])ray(g,color,r,0,0,0,288);
  g.restore();
  for(let j=-10;j<=10;j++){
   const d=j*w/21,z=(40+j*j%41)*(1-.48*u);
   poly(g,j%2?ice:white,x+d*.55-18,1,x+d,z,x+d*.55+18,1);
  }
  fissure(g,w,u,true);star(g,x,12,37,white);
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
  for(const d of [-1,1]){
   const x=d*88;
   poly(g,'#16091a',x-23,16,x,-21,x+23,16);
   poly(g,'#ff1937',x-17,13,x,-15,x+17,13);
   poly(g,'#310519',x-11,10,x,-8,x+11,10);
   g.fillStyle='#fff1e2';g.fillRect(x-1,-3,3,7);g.fillRect(x-1,6,3,3);
  }
  g.fillStyle='#1c0412';
  for(const [x,y] of letters)g.fillRect(x-3,y-3,9,11);
  for(const [x,y] of letters){g.fillStyle=y<0?'#ff3545':'#ff0029';g.fillRect(x,y,3,3)}
  g.restore();
 }
 function danger(g,lo,hi,y){
  const w=hi-lo;
  g.save();g.beginPath();g.rect(lo,y-56,w,62);g.clip();
  for(let j=1;j<=8;j++){
   g.fillStyle='#ff002718';g.fillRect(lo,y-5*j,w,5*j);
  }
  g.fillStyle='#ff1835';g.fillRect(lo,y-10,w,13);
  for(let x=lo-14;x<hi;x+=24)poly(g,'#380822',x,y+2,x+11,y+2,x+22,y-9,x+11,y-9);
  for(const x of [lo+4,hi-4]){
   poly(g,'#ff0b37',x-7,y,x,y-48,x+7,y);
   ray(g,'#ffe1bb',2,x,y,x,y-29);
  }
  for(let x=lo+35;x<hi-18;x+=52){
   poly(g,'#86122a',x-5,y-10,x+2,y-21,x,y-32,x+7,y-21,x+4,y-10);
   ray(g,'#ff2041',2,x,y-11,x+4,y-21);
  }
  g.restore();
 }
 function zone(g,a,s,y,view,width){
  if(!s||a.hi<=view||a.lo>=view+width)return;
  const w=a.hi-a.lo,mid=(a.hi+a.lo)/2;
  if(a.phase==='warn'){
   danger(g,a.lo,a.hi,y);
   warning(g,max(view+112,min(view+width-112,mid)),y-86);
   return;
  }
  const tail=a.phase==='rest',elapsed=tail?s.rest-a.left:0;
  if(tail&&(reduced||elapsed>=.32))return;
  const fx=surface();if(!fx)return;
  const h=s.height,u=reduced?.45:min(1,max(0,1-a.left/s.active));
  const t=tail?(s.active+elapsed)/(s.active+.32):u*s.active/(s.active+.32);
  fx.setTransform(1,0,0,1,0,0);fx.clearRect(0,0,246,164);
  const mirror=a.kind==='slam'&&a.dir<0;
  fx.setTransform(mirror?-.5:.5,0,0,-.5,mirror?w/2:0,156);
  fx.lineCap='round';
  if(!tail){
   if(a.kind==='slam')slam(fx,w,u,t);
   else if(a.kind==='vine')vines(fx,w,h,u);
   else darkLeaf(fx,w,h,u);
  }
  if(!reduced)debris(fx,w,h,t,a.kind);
  g.save();g.imageSmoothingEnabled=false;
  if(tail)g.globalAlpha*=max(0,1-elapsed/.32);
  g.drawImage(fx.canvas,0,156-h/2,w/2,h/2+8,a.lo,y-h,w,h+16);
  g.restore();
 }
 return Object.freeze({images,enter,draw,slime,bossBar,burst,effects,sound,zone,bodyScale:2.32,sign:WindForest.sign,
  shadow:WindForest.shadow,portalHeight:140,place:x=>[x,574]});
})();
