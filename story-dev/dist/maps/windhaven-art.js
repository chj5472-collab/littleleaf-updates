'use strict';
const WindhavenArt=(()=>{
'use strict';
// Stateless painter. Coordinates are world pixels. t and age are in seconds.
// The caller supplies the state and owns all interactions and persistence.
const LifeSpringArt=(()=>{
 const {min,max,sin,cos,PI,sqrt,abs,round}=Math, TAU=PI*2;
 const frac=n=>n-Math.floor(n),sat=n=>min(1,max(0,n)),ease=n=>1-(1-sat(n))**3;
 const registrationSeconds=3.12;
 const cues=Object.freeze(['activate','heal','return','revive']);
 const style={
   idle:['#54faff','#e8ffff'],near:['#62ffff','#fff7a4'],
   activate:['#ffd356','#fffcd5'],heal:['#62ffb3','#e6ffed'],
   return:['#36caff','#e8faff'],revive:['#ffe59d','#fffde9'],dry:['#d9b88e','#f1d5b4']
 };
 function spot(c,x,y,w,h,ink,a=1){
  c.globalAlpha=sat(a);c.fillStyle=ink;c.fillRect(round(x),round(y),w,h);
 }
 function oval(c,x,y,w,h,ink,a=1){
  c.globalAlpha=sat(a);c.fillStyle=ink;c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);c.fill();
 }
 function glow(c,x,y,r,tint,a){
  if(a<=0)return;
  const grad=c.createRadialGradient(x,y,0,x,y,r);
  grad.addColorStop(0,tint);grad.addColorStop(.4,tint+'78');grad.addColorStop(1,tint+'00');
  spot(c,x-r,y-r,r*2,r*2,grad,a);
 }
 function star(c,x,y,r,ink,a=1){
  const k=round(r);
  spot(c,x-k,y-1,2*k+1,2,ink,a);spot(c,x-1,y-k*1.35,2,round(k*2.7),ink,a);
  spot(c,x-2,y-2,4,4,'#fffde1',a);
 }
 function ring(c,x,y,w,h,color,a,lw=2,spin=0,portion=1){
  if(w<=0||h<=0)return;
  c.beginPath();c.ellipse(x,y,w,h,0,spin,spin+TAU*portion);
  c.lineWidth=lw;c.strokeStyle=color;c.globalAlpha=sat(a);c.stroke();
 }
 function leaf(c,x,y,ang,s,ink,a){
  c.save();c.translate(round(x),round(y));c.rotate(ang);c.scale(s,s);
  spot(c,-7,0,11,3,'#397846',a);spot(c,-4,-3,10,5,ink,a);
  spot(c,0,-5,8,3,ink,a);spot(c,-4,0,6,1,'#ffffc1',a);
  spot(c,1,-2,4,1,'#ffffc1',a);c.restore();
 }
 // Local origin at the water surface. All jets accelerate towards the bowl.
 function falls(c,t,tint,bright){
  const g=c.createLinearGradient(0,-190,0,0);
  g.addColorStop(0,'#92fff9');g.addColorStop(.24,'#0abadd');g.addColorStop(.72,'#057acb');g.addColorStop(1,'#62ffff');
  c.globalAlpha=.96;c.fillStyle=g;c.beginPath();c.moveTo(-5,-194);
  c.quadraticCurveTo(-9,-85,-18,0);c.lineTo(18,0);
  c.quadraticCurveTo(9,-85,5,-194);c.fill();
  oval(c,0,-193,5.5,2,'#edffff');
  for(let lane=-4;lane<=4;lane++){
   for(let j=0;j<22;j++){
    const f=frac(j/22+t*(1.26+.05*cos(lane))+lane*.53);
    const u=f*(.32+.68*f),x=lane*(1.35+3.2*u)+sin(u*12+t*4+lane)*u*2;
    const y=-193+193*u;
    spot(c,x-1,y,2+(lane%2===0?1:0),round(4+14*f),abs(lane)===4?'#d6ffff':lane%2?'#7dffff':'#ecffff',(.48+.42*cos(j*2.3+lane))*(1-u*.37));
   }
  }
  for(let i=0;i<44;i++){
   const u=frac(i*.618+t*(.98+.062*(i%5)));
   const x=(i%2?-1:1)*(6+u*(11+i%7*4))+1.8*sin(13*u+i);
   spot(c,x,-180+u*u*177,2,round(1+u*7),i%4?'#a6ffff':'#ffffff',sin(u*PI)*.84);
  }
  c.save();c.globalCompositeOperation='screen';
  glow(c,0,-190,35,tint,.62);glow(c,0,-118,76,tint,.24+bright*.27);
  glow(c,0,-38,88,tint,.32+bright*.3);c.restore();
 }
 function pool(c,t,tint,bright,wide){
  const w=wide?118:90;
  c.save();
  if(wide){
   // Back rim, inset at the two uprights, and front lip under the gold leaf.
   c.beginPath();c.moveTo(-117,1);
   c.bezierCurveTo(-114,-17,110,-17,117,1);
   c.bezierCurveTo(112,17,-112,17,-117,1);c.clip();
   const g=c.createLinearGradient(0,-13,0,14);
   ['#064f79','#079aad','#31eee0','#1eafcd','#c7ffff'].forEach((v,i)=>g.addColorStop(i/4,v));
   spot(c,-120,-16,240,34,g);
   spot(c,-120,-16,240,34,tint,.25*bright);
  }else oval(c,0,0,w,5,'#28cedf',.5);
  for(let i=0;i<64;i++){
   const u=frac(i*.53+t*.64);
   spot(c,(i%2?-1:1)*u*w,cos(i*21)*u*10,2+i%12,1+i%2,i%5?'#daffff':'#007fbc',.7*sin(PI*u));
  }
  for(let i=0;i<4;i++){
   const u=frac(i/4+.79*t);
   ring(c,0,1,3+u*115,1+u*10,'#eeffff',1-u,1.5);
  }
  c.restore();
  for(const side of [-1,1]){
   const origin=wide?0:side*59;
   for(let i=0;i<(wide?38:13);i++){
    const u=frac(i*.643+t*(1.13+i%4*.19)),dx=i%2===1?1:-1;
    const x=origin+side*(wide?1:.45)*((7+i%9*6)*u+sin(i)*10)*(wide?1:dx);
    const y=1-4*u*(1-u)*(5+i*19%(wide?36:16));
    spot(c,x,y,1+i%3,2+i%4,i%3?'#b7ffff':'#ffffff',.93*(1-u**4));
   }
  }
  if(wide)for(let i=0;i<15;i++)oval(c,cos(i*13)*21,-2-abs(sin(i*32+t*6))*6,5+i%5,3+i%4,i%2?'#acffff':'#fff',.7);
  c.save();c.globalCompositeOperation='screen';glow(c,0,-3,wide?64:27,tint,.75);c.restore();
 }
 function sprout(c,t){
  // Fine moving glints follow the four streams on the native Sunleaf plate.
  for(const side of [-1,1])for(const lane of [0,1])for(let i=0;i<12;i++){
   const u=frac(i*.618+t*1.32+lane*.4+side*.17);
   const x=(lane?49:36)+(lane?9:5)*(1-(1-u)**3)+sin(i*9)*1.4;
   spot(c,side*x,-41+u*41,1,1+round(u*2),i%3?'#a5fcff':'#ffffff',.85*sin(PI*u));
  }
 }
 // The three-leaf crest grows out of the ring a leaf at a time.
 function crest(c,x,y,size,col,a){
  c.save();c.translate(x,y);
  for(const dir of [-1,0,1]){
   c.save();c.rotate(dir*.88);const h=size*(dir?.75:1);
   c.globalAlpha=a;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(-h*.49,-h*.47,0,-h);
   c.quadraticCurveTo(h*.49,-h*.47,0,0);c.fillStyle=col;c.fill();
   c.strokeStyle='#fffde6';c.lineWidth=1.6;c.stroke();
   c.beginPath();c.moveTo(0,0);c.lineTo(0,-h*.82);c.stroke();c.restore();
  }c.restore();
 }
 // A site-bound blessing: inscribed ground seal, rising water veil, then
 // a golden wave that resolves into leaf sparks. No screen flash or input lock.
 function registrationSeal(c,sec,wide,floorY){
  if(sec<=0||sec>=registrationSeconds)return;
  const smooth=(a,b)=>{const f=sat((sec-a)/(b-a));return f*f*(3-2*f)};
  const light=smooth(.06,.40)*(1-smooth(2.38,registrationSeconds));
  const radius=(wide?208:150)*(.18+.82*ease(sec/.57));
  const cyan='#67ffe7',gold='#ffce62',ivory='#fff9d4';
  c.save();c.globalCompositeOperation='screen';
  // Two independently counter-rotating engraved bands at the actual ground Y.
  ring(c,0,floorY,radius,radius*.18,cyan,.78*light,5);
  ring(c,0,floorY,radius*.96,radius*.17,gold,light,2);
  ring(c,0,floorY,radius*.75,radius*.13,ivory,.82*light,1.5);
  for(let i=0;i<12;i++){
   const theta=i*TAU/12+sec*.56;
   ring(c,0,floorY,radius*.86,radius*.155,i%2?cyan:gold,.8*light,2.8,theta+.04,.067);
   const x=cos(theta)*radius*.95,y=floorY+sin(theta)*radius*.17;
   c.save();c.translate(x,y);c.rotate(theta+PI/2);c.globalAlpha=light;
   c.beginPath();c.moveTo(0,-7);c.lineTo(6,0);c.lineTo(0,7);c.lineTo(-6,0);c.closePath();
   c.fillStyle=i%2?cyan:gold;c.fill();c.strokeStyle=ivory;c.lineWidth=1.2;c.stroke();c.restore();
  }
  // Ribbons form a tall translucent water column, with a bright gold rim.
  const lift=smooth(.18,.64)*(1-smooth(1.45,2.48)),height=(wide?354:258)*ease((sec-.1)/.65);
  if(lift>.005&&height>2){
   const base=wide?84:58;
   const veil=c.createLinearGradient(0,floorY-height,0,floorY);
   veil.addColorStop(0,'#e9fff400');veil.addColorStop(.22,'#80fff44e');
   veil.addColorStop(.65,'#12dfbf95');veil.addColorStop(1,'#a9ffef00');
   c.globalAlpha=lift*.72;c.fillStyle=veil;c.beginPath();c.moveTo(-base,floorY);
   c.bezierCurveTo(-base*1.15,floorY-height*.45,-base*.46,floorY-height*.8,0,floorY-height);
   c.bezierCurveTo(base*.46,floorY-height*.8,base*1.15,floorY-height*.45,base,floorY);c.closePath();c.fill();
   for(let k=0;k<5;k++){
    c.beginPath();
    for(let j=0;j<=28;j++){
     const u=j/28,x=sin(sec*3.7+k*TAU/5+u*5.8)*base*(1-u*.57);
     const y=floorY-height*u;
     if(j===0)c.moveTo(x,y);else c.lineTo(x,y);
    }
    c.globalAlpha=lift*(k%2?.66:.9);c.strokeStyle=k%2?gold:cyan;c.lineWidth=k%2?1.6:3.3;c.stroke();
   }
  }
  // A final expanding ground ripple and ascending golden petals mark registration.
  for(let k=0;k<3;k++){
   const f=sat((sec-1.42-k*.22)/1.30);
   if(!f||f===1)continue;
   const r=(wide?88:66)+(wide?205:145)*ease(f);
   ring(c,0,floorY,r,r*.17,k%2?cyan:gold,sin(PI*f)*.88,4-k*.85);
   ring(c,0,floorY,r-4,r*.17-1.2,ivory,sin(PI*f)*.65,1.5);
  }
  const burst=smooth(1.28,1.58)*(1-smooth(1.75,2.28));
  glow(c,0,floorY-(wide?112:82),wide?180:126,gold,burst*.48);
  for(let i=0;i<36;i++){
   const f=sat((sec-1.28-(i%9)*.036)/(1.18+i%5*.1));
   if(!f||f===1)continue;
   const angle=i*2.399+f*1.3,r=(wide?90:65)+(i%7+3)*(wide?19:13)*ease(f);
   const x=cos(angle)*r,y=floorY-(wide?245:178)*f+sin(angle)*r*.24;
   const alpha=sin(PI*f)*light;
   if(i%4===0)leaf(c,x,y,angle+f*3,.8+i%3*.24,i%2?gold:cyan,alpha);
   else star(c,x,y,2+i%4,i%2?gold:ivory,alpha);
  }
  c.restore();
 }
 // The original three-leaf crest remains the centre of the blessing.
 function awaken(c,sec,wide){
  if(sec<=0||sec>=2.48)return;
  const curve=(a,b)=>{const x=sat((sec-a)/(b-a));return x*x*(3-2*x)};
  const open=ease((sec-.22)/.49),a=curve(.04,.32)*(1-curve(1.29,2.18)),spark=curve(.42,.71)*(1-curve(1.02,1.51));
  const y=-28-123*ease(sec/.61)-10*curve(.65,1.9);
  const cyan='#7fffee',white='#ffffe4',gold='#ffda72';
  function shine(x,y,r,alpha,cl=white){
   if(alpha<.01)return;
   c.save();c.translate(x,y);glow(c,0,0,2.1*r,cl,.57*alpha);
   c.beginPath();c.moveTo(0,-1.56*r);c.quadraticCurveTo(1,-2,r,0);c.quadraticCurveTo(1,2,0,1.56*r);
   c.quadraticCurveTo(-1,2,-r,0);c.quadraticCurveTo(-1,-2,0,-1.56*r);
   c.fillStyle=white;c.globalAlpha=alpha;c.fill();c.restore();
  }
  c.save();if(!wide)c.scale(.78,.8);
  c.globalCompositeOperation='source-over';
  const depth=c.createRadialGradient(0,y,12,0,y,306);
  [[0,'#02363f'],[.35,'#032d3e'],[.65,'#01405eb8'],[1,'#07344600']].forEach(([v,t])=>depth.addColorStop(v,t));
  c.globalAlpha=.78*a;c.fillStyle=depth;c.fillRect(-310,y-310,620,620);
  c.globalCompositeOperation='screen';
  for(let i=0;i<3;i++){
   const f=sat((sec-i*.285)/1.52),d=sin(PI*f)**.8;
   if(!d)continue;
   const r=20+245*(1-(1-f)**2);
   ring(c,0,5+i*5,r,.14*r,cyan,d*.68,5);
   ring(c,0,5+i*5,r-6,.14*r-1.3,white,d,1.6);
  }
  for(const side of [-1,1]){
   for(let j=0;j<2;j++){
    c.beginPath();
    for(let i=0;i<70;i++){
     const f=sat((sec-.12*j)/.89-i/92),x=side*(51+125*sin(f*PI))*sin((1-f)*PI*.87+j*.15),z=-f*142+sin(6*f)*16;
     if(i===0){shine(x,z,11,sin(PI*f),cyan);c.moveTo(x,z)}else c.lineTo(x,z);
    }
    c.strokeStyle=j?white:cyan;c.lineWidth=j?1.5:4;c.globalAlpha=a*(1-curve(.74,1.24));c.stroke();
   }
  }
  c.save();c.translate(0,y);
  glow(c,0,0,96,'#23e9c2',a*.93);
  glow(c,0,0,72,gold,(1-curve(.21,.59))*.94);
  for(let k=0;k<32;k++){
   const rot=k*TAU/32+sin(sec*1.5)*.16;
   const ray=(k%4===0?227:k%2?145:186)*open*(1+.16*sin(12*k+sec*4.6));
   if(ray<1)continue;
   c.save();c.rotate(rot);c.beginPath();c.moveTo(-5,-24);c.lineTo(0,-ray);c.lineTo(5,-24);
   c.fillStyle=k%2?cyan:gold;c.globalAlpha=a*(.22+spark*.39);c.fill();c.restore();
  }
  for(let k=0;k<2;k++){
   const f=sat((sec-.54-k*.11)/.93);
   if(f>0&&f<1){
    const r=70+195*ease(f);
    ring(c,0,0,r,r,k?cyan:gold,.72*(1-f)**2,3.5-k);
   }
  }
  const size=.05+.95*open+.045*sin(curve(.42,.91)*PI);
  c.save();c.scale(size,size);c.globalCompositeOperation='source-over';
  ring(c,0,0,119,119,'#05434f',a*.74,9);
  ring(c,0,0,122,122,gold,a,2.5);
  ring(c,0,0,116,116,white,a*.94,1.5);
  for(let k=0;k<8;k++){
   const p=TAU*k/8+.21*sec;
   ring(c,0,0,102,102,cyan,a*.9,2,p+.035,.112);
   c.save();c.rotate(p);c.globalAlpha=a;
   c.beginPath();c.moveTo(0,-141);c.lineTo(8,-119);c.lineTo(0,-105);c.lineTo(-8,-119);c.closePath();
   c.fillStyle='#076f70';c.fill();c.strokeStyle=gold;c.lineWidth=2;c.stroke();
   shine(0,-120,k%2?5:9,a,cyan);c.restore();
  }
  for(let j=0;j<24;j++){
   const rot=j*PI/12-.32*sec;
   if(j%3===0)shine(cos(rot)*151,sin(rot)*151,6+4*sin(6*sec+j),a,gold);
   else star(c,cos(rot)*135,sin(rot)*135,3,white,.84*a);
  }
  c.restore();
  // Bevelled, two-tone vein and rim. Each blade opens around its own stem.
  const iris=curve(.21,.54)*(1-curve(1.33,1.94));
  c.globalCompositeOperation='source-over';
  for(const dir of [-1,1,0]){
   const f=ease((sec-(dir?.34:.22))/.39);
   if(f===0)continue;
   const L=(dir?93:126)*f*(1-.23*curve(1.37,1.94));
   c.save();c.translate(0,43);c.rotate(dir*(.34+f*.74+.035*sin(6*sec)));
   c.scale(L/100,L/100);c.globalAlpha=iris;
   const col=c.createLinearGradient(0,-100,0,0);
   [[0,'#fffdd2'],[.23,dir?'#bfff86':'#fff785'],[.54,dir?'#33e3a9':'#ffc441'],[1,dir?'#046e71':'#de7223']].forEach(([f,h])=>col.addColorStop(f,h));
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-37,-24,-27,-73,0,-100);c.bezierCurveTo(27,-73,37,-24,0,0);c.closePath();
   c.fillStyle=col;c.fill();c.strokeStyle='#633e27';c.lineWidth=6;c.stroke();c.strokeStyle='#ffed91';c.lineWidth=4;c.stroke();
   c.beginPath();c.moveTo(0,-98);c.bezierCurveTo(25,-70,34,-25,0,-3);c.closePath();
   c.fillStyle=dir?'#08726466':'#e16e244d';c.fill();
   c.beginPath();c.moveTo(0,0);c.lineTo(0,-93);
   for(const y0 of [-21,-43])for(const s of [-1,1]){c.moveTo(0,y0);c.quadraticCurveTo(12*s,y0-7,18*s,y0-23)}
   c.lineWidth=2;c.strokeStyle='#ffffd2';c.stroke();c.restore();
  }
  c.globalCompositeOperation='screen';
  shine(0,43,15+spark*8,iris,gold);
  shine(0,-83,5+spark*11,iris,gold);
  shine(0,0,22,curve(.06,.22)*(1-curve(.24,.55)),cyan);
  c.restore();
  for(let i=0;i<76;i++){
   const f=sat((sec-.46-(i%8)*.041)/(1.06+i%6*.12));
   if(!f||f===1)continue;
   const angle=2.4*i+.63*f,d=78+(59+i%9*21)*(1-(1-f)**2);
   const x=cos(angle)*d+29*sin(i+f*5)*f,h=-139+sin(angle)*d*.74-72*f+92*f*f;
   const opacity=sin(f*PI)**.7*sat((Math.hypot(x,h-y)-84)/36);
   if(i%3===0){
    c.save();c.globalCompositeOperation='source-over';c.translate(x,h);c.rotate(angle+f*5);
    c.scale(1+.28*sin(i+f*7),.44+.56*abs(sin(i+f*8)));
    glow(c,0,0,23,i%2?'#8affbb':gold,opacity*.5);
    c.globalAlpha=opacity;c.beginPath();c.moveTo(-11,0);c.quadraticCurveTo(0,-13,11,0);c.quadraticCurveTo(0,10,-11,0);
    c.fillStyle=i%2?'#7bff99':'#ffd94b';c.fill();c.strokeStyle='#fff7b4';c.lineWidth=1.5;c.stroke();
    c.beginPath();c.moveTo(-10,0);c.quadraticCurveTo(0,-2,8,0);c.stroke();c.restore();
   }
   else shine(x,h,(3+i%7)*(1+.37*sin(14*f+i)),opacity,i%2?gold:cyan);
  }
  c.restore();
 }
 function rite(c,k,t,age,a,b){
  const rev=k==='revive',home=k==='return',heal=k==='heal';
  const dur=rev?3.1:home?2.35:heal?2.22:2.65;
  const u=sat(age/dur),v=sat(u*7)*sat((1-u)*3.5);
  if(!v)return;
  const r=rev?178:home?143:heal?105:170;
  const height=rev?448:home?408:heal?247:338;
  const peak=Math.exp(-(((u-(home?.39:.32))/.15)**2));
  const y=79;
  if(rev||home){
   const width=(home?1-.54*ease(u*2):.35+.65*ease(u*2))*r;
   const g=c.createLinearGradient(-width,0,width,0);
   [0,.32,.50,.68,1].forEach((f,i)=>g.addColorStop(f,a+['00','73','fd','73','00'][i]));
   for(let j=0;j<42;j++)spot(c,-width,y-height+j*height/42,width*2,Math.ceil(height/42),g,v*.58*sat(j/13));
   for(let i=0;i<29;i++){
    const f=frac(i*.61+t*(.53+i%4*.12));
    const x=sin(i*75)*width*.81*(home?.9:1);
    spot(c,x,y-height*(home?1-f:f)-24,1+i%4,14+i%7*7,b,.62*v*sin(PI*f));
   }
   glow(c,0,y-67,156,b,peak*.78);
  }
  if(home){
   for(let i=0;i<3;i++){
    const theta=t*2.6+i*2.1;
    for(let j=0;j<56;j++){
     const q=j/56,h=y-316*q;
     const x=cos(theta+q*6.4)*(.31+q*.69)*134;
     const f=v*sin(q*PI);
     glow(c,x,h,18,'#25ceff',.25*f);
     spot(c,x-2,h-2,4,7,'#bcffff',f);
     if(j%13===0)star(c,x,h,8,'#fff',f);
    }
   }
  }
  if(rev){
   // Fan of six pairs of feathers, revealed from the ground up.
   const f=ease((u-.06)*2.6);
   for(const s of [-1,1])for(let i=0;i<8;i++){
    const flap=ease((u-.02*i)*3.3);
    const length=(160+74*sin(.21+i*.33))*flap,height=(6+26*i)*flap;
    c.beginPath();c.moveTo(0,4);
    c.quadraticCurveTo(s*length*.61,-height*.42,s*length,-height-33);
    c.quadraticCurveTo(s*length*.72,44-height*.24,0,7);
    c.fillStyle=i%2?'#ffe882':'#fff7c9';c.globalAlpha=v*(.52+i*.046);c.fill();
    c.strokeStyle='#ffca4a';c.lineWidth=1.7;c.stroke();
    const px=s*length,py=-height-33;
    c.beginPath();c.moveTo(s*10,5);c.quadraticCurveTo(s*length*.67,-height*.31+22,px,py);
    c.strokeStyle='#fffbe1';c.lineWidth=2;c.globalAlpha=v*.94;c.stroke();
    star(c,px,py,4+i%4,b,v);glow(c,px,py,23,'#ffd950',.68*v);
   }
   crest(c,0,4-153*f,85*f,a,v);star(c,0,-153*f,17,b,v);
  }else if(heal){
   for(let i=0;i<12;i++){
    const f=frac(i*.67+age*.56),x=sin(62*i+f)*90,h=y-240*f;
    const w=8+i%6;
    glow(c,x,h,25,'#28ff87',v*sin(f*PI)*.83);
    spot(c,x-w-1,h-4,2*w+2,8,'#0c9559',v*sin(f*PI));
    spot(c,x-4,h-w-1,8,w*2+2,'#0c9559',v*sin(f*PI));
    spot(c,x-w,h-2,w*2,5,'#95ffd6',sin(f*PI)*v);
    spot(c,x-2,h-w,5,w*2,b,v*sin(f*PI));
   }
   glow(c,0,-61,147,a,.68*v);
  }
  for(let i=0;i<3;i++){
   const q=frac(i/3+age*.67);
   const w=r*(home?1-.91*q:.08+.92*q);
   const h=home?y-308*(1-q)**2:heal?y-131*q:y-14*q;
   ring(c,0,h,w,w*.15,a,sin(PI*q)*v,4);
   ring(c,0,h-2,w,w*.15,b,sin(PI*q)*v,1.5);
  }
  for(let i=0;i<48;i++){
   const f=frac(i*.693+age*(.46+i%4*.05)),ang=i*7.3+t*(home?-4:3)+f*3;
   const x=(home?1-f*.88:.62+f*.48)*cos(ang)*(r-5);
   const z=y-height*(home?1-f:f)+sin(ang)*12;
   if(i%5===0&&!home)leaf(c,x,z,ang,.95,a,sin(f*PI)*v);
   else star(c,x,z,2+i%5,i%2?b:a,sin(f*PI)*v);
  }
 }
 // Native screen pixels, independent of the enlarged basin's transform.
 const budRows=[
  '             1111111',
  '          1115666651',
  '       111566755541',
  '     11566775544541',
  '    156776554455431',
  '   1566555446544321',
  '  1555444565443321',
  ' 1444345654433221',
  ' 143356544332221',
  ' 13365433322211',
  ' 125432222111',
  ' 124222111',
  ' 122111',
  ' 111'
 ];
 const budColors=[
  ['','#174522','#237528','#3ba127','#6ad422','#b0f429','#eaff62','#ffffec'],
  ['','#724018','#9b5917','#cf7a12','#fca414','#ffd735','#fff877','#ffffee']
 ];
 // Cache just two tiny source sprites, with a rectangle fallback for headless renderers.
 const buds=[];
 function bud(c,x,y,w,h,dir,angle,gold,alpha){
  const k=gold?1:0;
  if(!buds[k]){
   const runs=[];
   budRows.forEach((row,j)=>{
    for(let i=0;i<row.length;){
     let end=i+1;while(row[end]===row[i])end++;
     if(row[i]!==' ')runs.push([budColors[k][+row[i]],i,j,end-i]);
     i=end;
    }
   });
   const src=typeof OffscreenCanvas==='function'?new OffscreenCanvas(20,14):null;
   const draw=g=>{for(const [color,u,v,n] of runs){g.fillStyle=color;g.fillRect(u,v,n,1)}};
   if(src)draw(src.getContext('2d'));
   buds[k]=src?g=>g.drawImage(src,0,0):draw;
  }
  c.save();c.globalAlpha=sat(alpha);c.translate(round(x),round(y));c.scale(dir,1);
  c.rotate(angle);c.scale(w/20,h/14);c.translate(0,-14);buds[k](c);c.restore();
 }
 function leafBlessing(c,age,still){
  if(age<0||age>=registrationSeconds)return;
  const sec=Math.floor(age*48)/48;
  const ramp=(a,b)=>{const u=sat((sec-a)/(b-a));return u*u*(3-2*u)};
  const fade=1-ramp(2.54,registrationSeconds);
  c.save();c.imageSmoothingEnabled=false;
  function pixel(x,y,w,h,col,a){spot(c,round(x/2)*2,round(y/2)*2,w,h,col,a)}
  function glint(x,y,q,a){
   if(q<=0||a<=0)return;
   const r=2*max(1,round(q/2));
   pixel(x-r-2,y-2,2*r+4,6,'#60942b',a);
   pixel(x-2,y-r-2,6,2*r+4,'#60942b',a);
   pixel(x-r,y,2*r+2,2,'#fffa55',a);pixel(x,y-r,2,2*r+2,'#fffa55',a);
   pixel(x-2,y-2,6,6,'#ffffea',a);
  }
  for(const side of [-1,1]){
   for(let i=0;i<25;i++){
    const u=(sec-.082*i-(side===1?.045:0))/1.47;
    if(u<0||u>1)continue;
    const v=still?.14+.72*i/24:u;
    const wave=v*PI*3.6+side*.38;
    const x=side*(91+95*sin(PI*v)-51*v+(still?4:23)*sin(wave));
    const y=-12-235*v+8*cos(wave);
    const a=fade*min(1,u*7,(1-u)*6)*(1-ramp(2.26,2.91));
    const w=(i%3===1?16:23)+4*sin(wave+i);
    bud(c,x,y,w,w*.74,i%4===0?side:-side,(still?.1:.6)*cos(wave+i),i%5===2,a);
    pixel(x+side*10,y+13,4,4,'#f8ff7c',a);
    if(i%3===0)glint(x-side*16,y+17,6,a);
   }
  }
  const grow=ramp(.94,1.46),open=ramp(1.14,1.83),shine=ramp(1.45,1.85);
  const rise=still?0:6*sin(5*sec)*open-20*ramp(2.48,3.12);
  const y=-202-34*grow+rise;
  if(grow>0){
   const base=y+34*grow;
   for(const [w,col] of [[14,'#245021'],[8,'#66c522'],[4,'#e0ff50']])
    pixel(-w/2,y-3,w,round(base-y+6),col,fade);
   for(const side of [-1,1]){
    const span=grow*(36+30*open+5*sin(PI*open));
    bud(c,-side*3,y+6,span,span*.71,side,-.76*(1-open),false,fade);
   }
   glint(0,base+3,5+3*sin(sec*9),fade*grow);
  }
  if(shine>0)for(let i=0;i<13;i++){
   const a=PI*(.04+i*.92/12),q=shine*fade;
   const r=69+16*shine+4*sin(sec*7+i);
   const x=cos(a)*r,y1=y+6-sin(a)*r;
   if(i%2===0)glint(x,y1,5+3*cos(sec*9+i),q);
   else for(let j=0;j<4;j++)pixel(x+j*4*cos(a),y1-j*4*sin(a),6,6,j===3?'#fffbc1':'#c8fa38',q);
  }
  for(let i=0;i<24;i++){
   const u=(sec-1.54-i%6*.085)/1.14;if(u<0||u>1)continue;
   const dx=(i%2?1:-1)*(36+i*23%135);
   const z=still?.65:u;
   const x=dx*(.53+.58*z),py=y+14-65*z+200*z*z+sin(i*13)*37;
   if(i%3)pixel(x,py,4,4,i%2?'#fff98b':'#baff37',sin(u*PI)*fade);
   else bud(c,x,py,14,10,i%2?1:-1,still?0:i+4*u,i%4===0,sin(u*PI)*fade);
  }
  c.restore();
 }
 function paint(c,point,state,t,age,roots,view=0,width=1280,still=false){
  if(point.x+360<view||point.x-360>view+width)return false;
  if(!Object.hasOwn(style,state))throw new RangeError('Unknown spring state');
  const [a,b]=style[state],large=point.art==='roots',dry=state==='dry',near=state==='near';
  const bloom=point.id==='spring_sunleaf'&&state==='activate';
  if(still){t=0;if(!bloom)age=1.03}
  const size=point.id==='spring_sunleaf'?1.72:1;
  c.save();c.translate(point.x,point.baseY);
  if(size!==1)c.scale(size,size);
  if(large){
   oval(c,0,-4,184,11,'#472014',.26);oval(c,0,-1,143,6,'#472014',.24);
   c.globalAlpha=1;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
   c.drawImage(dry?roots.dry:roots.wet,-220,-419,440,440);
  }
  c.translate(0,large?-64:-58);
  if(dry){
   for(let i=0;i<13;i++){
    const u=frac(.139*i+t*.16);
    const x=sin(i*31)*108+u*28,y=-158+194*u;
    if(i%4===0)leaf(c,x,y,7*u+i,.72,'#b09d76',.72*sin(u*PI));
    else spot(c,x,y,2+i%3,2,'#c6aaa2',sin(u*PI)*.63);
   }
   c.restore();return true;
  }
  const energy=state==='activate'?.94*sat((registrationSeconds-age)/.88):near?.82:state==='idle'?0:.97*sat((2.8-age)/.8);
  if(large){
   glow(c,0,-107,104,'#078d9f',.49);falls(c,t,a,energy);
  }else sprout(c,t);
  pool(c,t,a,energy,large);
  const crestY=large?-288:-56;
  c.save();c.globalCompositeOperation='screen';
  glow(c,0,crestY,large?96:54,'#ffd14a',.23+energy*.31+.09*cos(3*t));
  if(near)glow(c,0,-9,164,a,.46+.18*sin(4*t));
  c.restore();
  if(near){
   for(const side of [-1,1]){
    const x=side*(large?133:82),y=large?-16:0;
    glow(c,x,y-16,48,'#ffd43c',.83);glow(c,x,y-26,28,'#fff5ad',.94);
    star(c,x,y-17,7,'#fffde0');
    for(let i=0;i<7;i++){
     const u=frac(t*.51+i/7);
     const px=x+side*11*sin(8*u+t*3),py=y-22-95*u;
     glow(c,px,py,13,'#ffdc57',sin(u*PI)*.86);
     star(c,px,py,3+i%3,'#fff5af',sin(u*PI));
    }
   }
   for(let i=0;i<2;i++){
    const r=frac(i*.5+t*.76);
    ring(c,0,(point.y-point.baseY)/size+(large?64:58)-3,37+r*95,5+11*r,a,1-r,3);
    ring(c,0,(point.y-point.baseY)/size+(large?64:58)-4,38+r*98,6+11*r,'#fff576',1-r,2);
   }
   for(let i=0;i<3;i++)star(c,(i-1)*21,crestY-(large?48:37)-9*(i%2)+3*sin(4*t),5+i%2*3,b,.97);
  }
  const count=bloom?0:near?35:18;
  for(let i=0;i<count;i++){
   const u=frac(i*.821+t*(.19+.024*(i%4)));
   const x=sin(i*17+t*.71+u*6)*(large?165:99),y=-u*(large?326:143);
   if(i%5===0)leaf(c,x,y,i+t*2.4,.92,'#d0f879',sin(u*PI));
   else star(c,x,y,i%4+2,i%3?'#ffffdb':a,sin(u*PI)**2);
  }
  if(bloom){
   c.save();c.scale(1/size,1/size);leafBlessing(c,age,still);c.restore();
  }else if(state==='activate'){registrationSeal(c,age,large,(point.y-point.baseY)/size+(large?64:58)-3);awaken(c,age,large);}
  else if(!near&&state!=='idle'){
   c.save();if(!large)c.scale(.82,.99);
   rite(c,state,t,age,a,b);c.restore();
  }
  c.restore();return true;
 }
 // Only explicit use events may start a voice. Passing a spring is silent,
 // including its idle water loop, proximity cue, and the dry approach cue.
 function sound(ac,bus,clips){
  let voice=null,lastKey=null,disposed=false;
  function stopVoice(){
   const node=voice;voice=null;
   if(node){node.onended=null;try{node.stop()}catch{}node.disconnect()}
  }
  function update(point,distance,state,eventKey,enabled=true){
   if(disposed)return;
   if(!enabled){stopVoice();return}
   if(!point||!cues.includes(state))return;
   const id=point.id+'/'+state+'/'+eventKey;
   if(lastKey===id)return;
   lastKey=id;
   if(!clips[state]||!Number.isFinite(distance)||abs(distance)>point.soundRangeX)return;
   stopVoice();
   const node=ac.createBufferSource();voice=node;node.buffer=clips[state];node.connect(bus);
   node.onended=()=>{if(voice===node)voice=null;node.disconnect()};
   node.start();
  }
  return {update,dispose(){if(disposed)return;disposed=true;stopVoice()}};
 }
 return Object.freeze({paint,sound,cues,registrationSeconds});
})();

'use strict';
const FieldDetails=(()=>{
 const {cos,sin,PI,abs,round,min,max,floor}=Math,tau=2*PI,frac=t=>t-floor(t);
 function aura(c,x,y,r,hue,a){
  if(a<=0)return;
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,hue);g.addColorStop(1,hue+'00');
  c.save();c.globalAlpha*=a;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
 }
 function oval(c,x,y,w,h,color,stroke=0){
  c.beginPath();c.ellipse(x,y,w,h,0,0,tau);
  if(stroke){c.lineWidth=stroke;c.strokeStyle=color;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 function glint(c,x,y,w,hue){
  c.fillStyle=hue;c.fillRect(round(x-w),round(y-1),round(2*w),2);c.fillRect(round(x-1),round(y-w*1.32),2,round(2.64*w));
 }
 function merchant(c,n,a,t,greet=false){
  const i=n.col??4;
  c.save();c.translate(n.x,n.y);oval(c,0,-1,i===3?37:29,6,'#2c121681');
  c.imageSmoothingQuality='high';
  const phase=t+[.25,2.13,3.62,.86,0][i],cycle=phase%[5.75,6.52,4.9,5.4,4][i];
  if(i===4){
   const k=floor(t*3)%6;c.drawImage(a.provisions,k%3*120,116+floor(k/3)*144,120,144,-60,-134,120,144);
  }else{
   if(i===2||i===3)c.scale(-1,1);
   const held=greet||cycle>3.6&&cycle<4.46,blink=phase%2.58<.14;
   const pose=held?2:blink?1:0;
   c.drawImage(a.cast,224*i,224*pose,224,224,-71,-137,142,142);
   if(held){
    const [x,y,h]=[[25,-74,'#ffda79'],[31,-88,'#ffe590'],[28,-105,'#ff664b'],[24,-118,'#fbdf94']][i];
    const f=.5+.5*cos(phase*9);aura(c,x,y,16,h,.55*f);glint(c,x,y,1+4*f,'#fffad6');
   }
  }
  c.restore();
 }
 function portal(c,p,t,locked){
  const rune=p.kind==='rune',forest=['forest','mushrooms','path'].includes(p.kind);
  const h=p.kind==='stairs'?156:forest?110:136,w=forest?72:90;
  // The standalone town art viewer does not load the game's travel renderer.
  if(!locked&&typeof SproutPortal!=='undefined')return SproutPortal.draw(c,p.x,p.y,SproutPortal.height,t);
  c.save();c.translate(p.x,p.y-29);
  if(locked){
   aura(c,0,-h*.44,127,'#130938',.95);
   for(const side of [-1,1]){
    c.save();c.translate(0,-h*.43);c.rotate(.34*side);
    for(let i=-7;i<=7;i++){
     const x=i*w/7;
     oval(c,x,0,10,i%2?3:6,'#261725',6);oval(c,x,0,10,i%2?3:6,i%2?'#aa7b54':'#efd283',3);
    }
    c.restore();
   }
   c.translate(0,-h*.43);
   oval(c,0,-9,13,18,'#39223c',12);oval(c,0,-9,13,18,'#ffe39b',6);
   c.fillStyle='#321831';c.fillRect(-24,-9,48,38);c.fillStyle='#edac40';c.fillRect(-20,-6,40,31);
   c.fillStyle='#ffeb94';c.fillRect(-19,-5,38,5);c.fillStyle='#3b1934';oval(c,0,7,5,5,'#3b1934');c.fillRect(-3,8,6,10);
  }else{
   const shade=({forest:'#8bff62',gate:'#fff176',tent:'#ff9944',rune:'#54eaff',stairs:'#ffdf62',mushrooms:'#aaff80',cavern:'#b475ff'})[p.kind]||'#66ffe1';
   c.globalCompositeOperation='screen';aura(c,0,-12,106,shade,.38+.11*cos(3*t));
   for(let k=0;k<2;k++){
    const u=frac(t*.53+k*.5);c.globalAlpha=(1-u)*.95;
    oval(c,0,-2,24+u*w,4+u*14,shade,2.7);
   }
   for(let k=0;k<20;k++){
    const u=frac(t*(.37+(k%4)*.079)+k*.559);
    c.globalAlpha=sin(u*PI);const x=sin(k*43+t*.7+u*(rune?4:1.2))*w*.85;
    glint(c,x,-u*h,k%4+1,k%3?shade:'#ffffed');
   }
  }
  c.restore();
 }
 function crystal(c,p,t,state,age=0,a){
  const done=state==='done',pulse=state==='react',k=done?2:pulse?1:0;
  c.save();c.translate(p.x,p.y);oval(c,0,0,46,6,'#120b25d4');
  if(!done){
   for(let j=0;j<13;j++){
    const u=frac(t*.55+j*.723);
    aura(c,36*sin(6*u+j*4),-u*131-8,28+u*22,'#090014',sin(u*PI)*.98);
   }
  }
  c.drawImage(a.corruption,k*192,0,192,192,-60,-115,120,120);
  const strength=pulse?.6+.33*cos(age*14):.29+.17*sin(4*t);
  c.globalCompositeOperation='screen';
  aura(c,0,done?-19:-50,done?37:94,done?'#13fff2':pulse?'#ff19b3':'#eb035e',strength);
  if(!done)for(let i=0;i<24;i++){
   const u=frac(t*(.51+i%5*.078)+.417*i);
   const x=sin(i*25+6*u)*55,y=-u*147;
   c.globalAlpha=sin(PI*u);aura(c,x,y,9,'#bf40ff',.96);glint(c,x,y,2+i%3,i%4?'#d983ff':'#fe307c');
  }
  if(pulse){
   const u=min(1,age/1.18);
   c.globalAlpha=sin(u*PI);oval(c,0,-53,10+u*115,10+u*115,'#f8a9ef',3);
   for(let i=0;i<19;i++){
    const r=17+u*(74+i%6*14),theta=i*2.4;glint(c,cos(theta)*r,sin(theta)*r-54,4,'#ffedff');
   }
   aura(c,0,-51,118,'#ff91ff',.85);
  }else if(done){glint(c,0,-19,3+sin(4*t),'#adfff9')}
  c.restore();
 }
 return {merchant,portal,crystal};
})();
'use strict';
const TownArt=(()=>{
 const {sin,cos,abs,round,PI,min,max}=Math,TAU=2*PI;
 const frac=n=>n-Math.floor(n);
 function lum(c,x,y,r,color,alpha){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color+'00');
  c.fillStyle=g;c.globalAlpha=alpha;c.fillRect(x-r,y-r,r*2,r*2);
 }
 // Ease the join at the centre of the tree trunks, leaving doors and paths in place.
 function seam(c,x,previous){
  c.save();
  for(let i=0;i<18;i++){
   c.globalAlpha=.9*(1-i/18)**2;
   c.drawImage(previous,1799-i,0,1,720,x+i,0,1,720);
  }
  c.restore();
 }
 function sky(c,x0,x1,t){
  c.save();c.globalCompositeOperation='screen';
  for(const [x,y] of [[319,389],[656,389],[825,402],[1190,402],[2368,405],[2439,393],[3006,393],[3116,405],[3693,419],[3918,431],[4057,419],[4749,409],[4833,409]]){
   if(x<x0-54||x>x1+54)continue;
   lum(c,x,y,53,'#ffbe35',.34+.12*sin(t*3.6+x));
  }
  if(x0<2220&&x1>2020){
   lum(c,2112,450,86,'#ff860c',.58+.17*sin(12*t)+.09*cos(19*t));
   for(let i=0;i<42;i++){
    const u=frac(t*(.79+i%4*.25)+i*.27);
    c.globalAlpha=sin(PI*u);c.fillStyle=i%3?'#ffcb2e':'#fff8a7';
    c.fillRect(round(2112+sin(i*8)*(45-u*16)+sin(t*8+i)*5),round(460-u*(27+i%5*7)),2,3+i%5);
   }
  }
  for(const [x,y,w,h] of [[4164,391,16,42],[4452,391,16,42],[4785,357,17,36],[5119,403,38,35]]){
   if(x<x0-w||x>x1+w)continue;
   for(let i=0;i<24;i++){
    const u=frac(t*(.9+i%5*.09)+i*.618);
    c.globalAlpha=.69*sin(PI*u);c.fillStyle='#bbffff';
    c.fillRect(x+i*13%w,round(y+h*u*u),1+i%2,round(1+4*u));
   }
  }
  c.restore();
 }
 function blossoms(c,x0,x1,t){
  c.save();
  for(const trunk of [0,1800,3600,5380]){
   if(trunk<x0-650||trunk>x1+230)continue;
   for(let i=0;i<32;i++){
    const u=frac(t/(6+i%7)+i*.618+trunk*.0318),a=i*47+u*13;
    const x=trunk+(i*101%340)-190+u*(200+i%6*55)+45*cos(a);
    if(x<x0-10||x>x1+10)continue;
    const y=44+u*514+22*sin(a*1.2);
    c.save();c.globalAlpha=min(1,u*6,(1-u)*8);c.translate(round(x),round(y));c.rotate(sin(a)*1.3+u*4);
    c.scale(.4+.6*abs(cos(t*2+i)),.7+i%3*.19);
    c.fillStyle='#ad4778';c.fillRect(-3,-1,8,5);c.fillStyle=i%4?'#ff9ac3':'#fff1ff';c.fillRect(-4,-2,8,5);
    c.fillStyle='#ffe7eb';c.fillRect(-1,-3,7,3);c.restore();
   }
  }
  c.restore();
 }
 function tag(c,x,y,label,accent='#ffe299',view=0,width=1280){
  if(x<view||x>view+width)return;
  c.save();c.font='bold 16px "Noto Sans CJK KR",sans-serif';
  const w=Math.ceil(c.measureText(label).width/2)+15;
  const center=max(view+w+5,min(view+width-w-5,x));
  const tip=max(-w+12,min(w-12,x-center));
  c.translate(round(center),round(y));
  c.fillStyle='#092428ea';c.strokeStyle=accent;c.lineWidth=1.5;
  c.beginPath();c.roundRect(-w,-17,w*2,34,10);c.fill();c.stroke();
  c.beginPath();c.moveTo(tip-6,17);c.lineTo(tip,24);c.lineTo(tip+6,17);c.fillStyle=accent;c.fill();
  c.fillStyle=accent;c.textAlign='center';c.fillText(label,0,6);c.restore();
 }
 function draw(c,layout,art,{scene='windhaven',state='idle',view=2060,t=0,age=0,marks=false,still=false,width=1280,cast=true,model=null,locked=false,focus=-1,renderSpring=true,renderLeon=true}={}){
  const town=layout.windhaven;
  const wind=scene===town.id,s=layout.springs[wind?town.springId:'spring_sunleaf'];
  const x0=round(view),x1=x0+width,time=still?0:t;
  c.save();c.translate(-x0,0);
  if(wind){
   for(const p of town.panels){
    if(x1<=p.x||x0>=p.x+p.width)continue;
    c.drawImage(art[p.asset],p.x,0);
   }
   for(const p of town.panels.slice(1)){
    if(p.x<x0-35||p.x>x1+35)continue;
    seam(c,p.x,art[town.panels[p.x/1800-1].asset]);
   }
   sky(c,x0,x1,time);
  }else c.drawImage(state==='dry'?art.ruins:art.sunleaf,0,0);
  if(renderSpring)LifeSpringArt.paint(c,s,state,time,age,art.spring,x0,width,still);
  if(wind){
   for(const r of town.portals){
    if(r.x<x0-140||r.x>x1+140)continue;
    const shut=typeof locked==='function'?!!locked(r):!!locked;
    FieldDetails.portal(c,r,time,shut);
   }
   for(const n of town.npcs){
    if(cast&&Number.isInteger(n.col)&&n.x>x0-90&&n.x<x1+90)FieldDetails.merchant(c,n,art,time,n.col===focus&&time%4.1<1.05);
   }
      blossoms(c,x0,x1,time);

  }
  c.restore();
 }
 return {draw,tag};
})();

'use strict';
// Draw-only adapter. No loading, travel, quest, shop or save calls.
// The host passes decoded textures, tick time (seconds), and portal/inspection state.
const WindhavenField=(()=>{
 const scale={heal:2.22/1.2,return:2.35/1.4,revive:3.1/1.4};
 function create({layout,art,host=window,audio=null,clock=()=>performance.now()/1000}){
  let registeredAt=-Infinity,latest=null,since=0,serial=0,disposed=false;
  const style=id=>Object.hasOwn(layout.springs,id)?layout.springs[id]:null;
  function silence(){
   if(latest)audio?.update(style(latest.id),0,latest.state,serial,false);
  }
  function change(q){
   if(latest&&(!q||latest.mapId!==q.mapId||latest.id!==q.id))silence();
   if(!q||q.id!==latest?.id||q.mapId!==latest?.mapId||!['idle','near','activate'].includes(q.state))registeredAt=-Infinity;
   if(q?.state==='activate')registeredAt=clock();
   latest=q&&style(q.id)?q:null;
   since=clock();serial++;
  }
  function transition(e){change(e.detail)}
  host.addEventListener('leaf:spring',transition);
  function current(){
   if(disposed)return null;
   const q=host.LeafSprings?.snapshot();
   if(!q||!style(q.id)){if(latest)change(null);return null}
   if(!latest||q.id!==latest.id||q.state!==latest.state||q.mapId!==latest.mapId)change(q);
   return q;
  }
  // Call once per frame, including frames outside either village.
  function update(playerX,enabled=true){
   const q=current();if(!q)return null;
   const s=style(q.id);
   audio?.update(s,playerX-(q.x??s.x),q.state,serial,enabled);
   return q;
  }
  // Camera-space canvas. On the Sunleaf street skip the old stream if this returns true.
  function spring(g,view,width=1280,still=false){
   const q=current();if(!q)return false;
   const base=style(q.id),point={...base,x:q.x??base.x,y:q.y??base.y},t=clock(),age=Math.max(0,t-since)*(scale[q.state]||1);
   g.save();g.translate(-view,0);
   const tail=(!still||q.id==='spring_sunleaf')&&t-registeredAt<LifeSpringArt.registrationSeconds&&['near','idle'].includes(q.state);
   const ok=LifeSpringArt.paint(g,point,tail?'activate':q.state,t,tail?t-registeredAt:age,art.spring,view,width,still);
   g.restore();return ok;
  }
  // Background and shopkeepers. StoryActors can provide Leon by setting renderLeon=false.
  function village(g,view,{width=1280,still=false,renderLeon=true,isOpen=()=>false}={}){
   if(disposed)return;
   TownArt.draw(g,layout,art,{view,width,still,t:clock(),locked:p=>!isOpen(p),renderSpring:false,renderLeon});
   spring(g,view,width,still);
  }
  // Draw after the host has applied the same X and Y camera transform as for enemies.
  function forest(g,{view=0,width=1280,still=false,stateOf=()=>null}={}){
   if(disposed)return;
   const t=still?0:clock();
   for(const q of layout.crystals){
    if(q.x+135<view||q.x-135>view+width)continue;
    const s=stateOf(q.objectId)||{};
    FieldDetails.crystal(g,q,t,s.state||'idle',still?.56:Math.max(0,s.age||0),art);
   }
  }
  function dispose(){
   if(disposed)return;
   host.removeEventListener('leaf:spring',transition);
   silence();latest=null;audio?.dispose();disposed=true;
  }
  // Keep the interaction prompt off the crest until registration finishes.
  function canPrompt(still){
   const state=current()?.state;
   return (state==='idle'||state==='near')&&((still&&latest?.id!=='spring_sunleaf')||clock()-registeredAt>=LifeSpringArt.registrationSeconds);
  }
  return {update,spring,village,forest,canPrompt,dispose};
 }
 return {create};
})();

return Object.freeze({WindhavenField,FieldDetails,LifeSpringArt,TownArt});
})();

