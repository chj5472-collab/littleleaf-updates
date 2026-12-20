'use strict';
// Run with Node, sharp and @napi-rs/canvas. Optional argv[2] exports the 36 RGBA masters.
// The square 1024 source coordinates use a constant floor, never a per-frame trim.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {createCanvas,loadImage}=require('@napi-rs/canvas');
const {PI,sin,cos,abs,pow,max,min}=Math,T=2*PI,N=36,S=1024;
const source=path.join(__dirname,'sprout.png');
const dest=path.join(__dirname,'../../story-dev/dist/assets/story/portal-dew36.webp');
const frameDir=process.argv[2];
function gradient(g,x,y,r,stops){
 const grad=g.createRadialGradient(x,y,0,x,y,r);
 for(const [at,c] of stops)grad.addColorStop(at,c);
 g.fillStyle=grad;g.fillRect(x-r,y-r,r*2,r*2);
}
function glow(g,x,y,r,c){
 gradient(g,x,y,r,[[0,c],[1,c.slice(0,7)+'00']]);
}
function star(g,x,y,r,gold=false){
 if(r<1)return;
 g.save();g.translate(x,y);
 glow(g,0,0,r*1.65,gold?'#ffd623ca':'#94ffeaee');
 for(let j=0;j<2;j++){
  g.beginPath();g.moveTo(0,-r);
  for(const [x,y] of [[.82,0],[0,1],[-.82,0],[0,-1]])g.quadraticCurveTo(0,0,r*x,r*y);
  g.closePath();g.fillStyle=j?'#fffff1':gold?'#ffc32a':'#bbfff4';g.fill();
  g.scale(.73,.79);
 }
 g.fillStyle='#fff';g.fillRect(-r*.15,-r*.15,.3*r,.3*r);
 g.restore();
}
// A tapered stream of light with a rounded head. All depths advance on a closed orbit.
function current(g,t,start,r0,r1,span,thickness,color){
 const radius=u=>r0+(r1-r0)*u+6*sin(5*u+t)*sin(u*PI);
 g.save();g.rotate(start);
 for(const [scale,alpha] of [[3,.14],[1,1]]){
  g.fillStyle=color;g.globalAlpha=alpha;g.beginPath();
  for(const dir of [1,-1])for(let j=0;j<=100;j++){
   const u=dir===1?j/100:1-j/100;
   const angle=u*span,r=radius(u)+sin(PI*u)*thickness*scale*dir*u*(1+.25*sin(12*u-2*t));
   g.lineTo(r*cos(angle),r*sin(angle));
  }
  g.closePath();g.fill();
 }
 g.restore();
}
function mist(g,t){
 g.save();g.translate(625,684);g.scale(1,1.49);
 g.beginPath();g.ellipse(0,0,290,298,0,0,T);g.clip();
 gradient(g,0,0,295,[[0,'#00585b57'],[.38,'#00977c6b'],[.64,'#00d8c384'],[.79,'#04d1c5ad'],[.94,'#0b706bd7'],[1,'#01453de6']]);
 for(let j=0;j<2;j++){
  const a=t*.5+j*PI;
  glow(g,178*cos(a),178*sin(a),137,'#aaffbbab');
  glow(g,-148*sin(a),148*cos(a),129,'#63dfff82');
  current(g,t,a,246,35,3.7,33,'#7affde56');
  current(g,t,a+.47,212,36,3.22,9,'#ffffd9a2');
  current(g,t,a+1.32,212,26,2.6,3.5,'#defff9ce');
  current(g,t,a-.52,255,166,2.32,14,'#b4ffefdc');
  current(g,t,a-.65,255,181,2.28,3,'#fcffddf6');
  current(g,t,a+.3,259,199,1.72,6,'#f0ffebba');
  for(let i=0;i<17;i++){
   const u=i/17,r=210-148*u+9*cos(2*t+3*i),phi=a+.55+3.14*u;
   g.globalAlpha=.5+.43*sin(2*t-i);
   g.fillStyle='#ecfff6';const s=2+i%5;g.fillRect(r*cos(phi),r*sin(phi),s,s*.8);
  }
  g.globalAlpha=1;
 }
 for(let i=0;i<26;i++){
  const a=2.4*i+.32*sin(t+i),r=34+(i*53)%192+18*sin(t+i);
  const x=cos(a)*r,y=sin(a)*r,s=.5+.5*cos(t*3+i*.6);
  if(i%5===0)star(g,x,y,2+17*s);
  else{g.fillStyle='#f7ffe9';g.globalAlpha=.25+.72*s;g.fillRect(x,y,3+6*s,2+5*s);g.globalAlpha=1}
 }
 g.restore();
}
function draw(g,img,t){
 g.translate(512,30);g.scale(.892,.79);g.translate(-625,0);
 g.save();g.translate(625,1183);g.scale(1,.105);
 glow(g,0,0,378,'#133735c9');g.restore();
 mist(g,t);
 // The top two leaves hinge separately at the fork, above the fixed jewel.
 g.drawImage(img,0,152,1254,1102,0,152,1254,1102);
 g.save();g.translate(626,156);g.rotate(.122*sin(t)+.02*sin(2*t+.3));g.translate(-626,-156);
 g.drawImage(img,598,111,56,49,598,111,56,49);
 for(const side of [-1,1]){
  const x=side<0?398:626;
  g.save();g.translate(626,117);
  g.rotate(side*(.063*sin(t-.85)+.024*sin(2*t+side*.81)));g.translate(-626,-117);
  g.drawImage(img,x,0,228,148,x,0,228,148);
  const dew=.5+.5*sin(2*t+side*1.4);
  star(g,625+side*(100+36*sin(t)),58+8*side,dew*14);
  g.restore();
 }
 g.restore();
 // Light travels along the glass surface independently of the inner current.
 for(let i=0;i<4;i++){
  const a=i*PI/2-t*.5;
  const x=625+308*cos(a),y=681+443*sin(a);
  g.save();g.translate(x,y);g.rotate(Math.atan2(443*cos(a),-308*sin(a)));g.scale(1,.26);
  glow(g,0,0,116,'#dcfff5c1');g.restore();
 }
 for(let i=0;i<8;i++){
  const a=PI*(.07+i*.25),l=pow(max(0,cos(2*t+i*5.3)),3);
  star(g,626+309*cos(a),680+453*sin(a),l*32);
 }
 for(let i=0;i<12;i++){
  const u=(t/T+.618034*i)%1,side=i%2?1:-1,life=sin(PI*u);
  const y=1085-936*u,r=326* Math.sqrt(max(0,1-((y-675)/526)**2));
  const x=625+side*(r+46+24*sin(4*PI*u+i));
  g.save();g.globalAlpha=life;
  star(g,x,y,life*(i%3?12:20),i%3===0);g.restore();
 }
 for(const side of [-1,1]){
  star(g,625+side*247,163+16*cos(t+side),19+8*sin(2*t+side),true);
  star(g,625+side*(142+36*cos(t)),1166+9*sin(t+side),19+10*cos(2*t+side));
 }
 star(g,626,218,12+16*pow(max(0,sin(t*2)),4),true);
}
(async()=>{
 const img=await loadImage(source),frames=[];
 if(frameDir)fs.mkdirSync(frameDir,{recursive:true});
 const w=136,h=180;
 for(let n=0;n<N;n++){
  const c=createCanvas(S,S),g=c.getContext('2d');draw(g,img,n*T/N);
  const raw=Buffer.from(g.getImageData(0,0,S,S).data.buffer);
  const full=sharp(raw,{raw:{width:S,height:S,channels:4}});
  if(frameDir)await full.clone().png().toFile(path.join(frameDir,'portal-'+String(n).padStart(2,'0')+'.png'));
  const tile=await full.extract({left:128,top:0,width:768,height:1024}).resize(w,h,{fit:'fill',kernel:'lanczos3'}).sharpen({sigma:.65,m1:1.15,m2:1.9}).raw().toBuffer();
  // Fine dark contour so the mint highlights stand out against sunlit grass and sky.
  const edged=Buffer.from(tile);
  for(let i=0;i<tile.length;i+=4){
   const a=tile[i+3];let peak=a;
   for(const d of [-w,-1,1,w])peak=max(peak,tile[i+d*4+3]||0);
   if(peak<8){edged.fill(0,i,i+4);continue}
   if(a<220&&peak>155&&peak-a>38){
    const k=.88*peak/255*(255-a),v=a+k;
    for(let ch=0;ch<3;ch++)edged[i+ch]=Math.round((tile[i+ch]*a+[6,53,42][ch]*k)/v);
    edged[i+3]=Math.round(v);
   }
  }
  frames.push({input:edged,raw:{width:w,height:h,channels:4},left:n%6*w,top:Math.floor(n/6)*h});
 }
 fs.mkdirSync(path.dirname(dest),{recursive:true});
 const result=await sharp({create:{width:w*6,height:h*6,channels:4,background:'#00000000'}})
   .composite(frames).webp({nearLossless:true,quality:84,effort:6}).toFile(dest);
 console.log(result);
})().catch(e=>{console.error(e);process.exitCode=1});
