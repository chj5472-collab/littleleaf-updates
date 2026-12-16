// node art-source/qi-vortex/build.cjs using @napi-rs/canvas and sharp
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs'),sharp=require('sharp');
const N=2024,pi=Math.PI,cl=x=>Math.min(1,Math.max(0,x)),ease=x=>1-(1-cl(x))**3;
const range=(a,b,x)=>cl((x-a)/(b-a));
const pt=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
let seed=31415;
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
const sparks=Array.from({length:175},(_,i)=>[rnd()*pi*2,rnd(),rnd(),rnd(),rnd()]);
async function main(){
 const [voidArt,blast]=await Promise.all(['void','burst'].map(name=>loadImage(__dirname+'/'+name+'.png')));
 fs.mkdirSync('v48',{recursive:true});fs.mkdirSync('overlay/dist/assets/projectiles',{recursive:true});
 const g=createCanvas(N,N).getContext('2d');g.translate(N/2,N/2);g.lineJoin='round';
 function line(points,col,w){g.beginPath();for(let p of points)g.lineTo(...p);g.strokeStyle=col;g.lineWidth=w;g.stroke()}
 function glow(r,alpha){
  if(r<=0||alpha<=0)return;
  g.save();g.globalAlpha*=alpha;
  const c=g.createRadialGradient(0,0,0,0,0,r);
  for(let [t,col] of [[0,'#ffffff'],[.17,'#ffeaff'],[.38,'#d984ffdc'],[.69,'#8d20fb77'],[1,'#5124ff00']])c.addColorStop(t,col);
  g.fillStyle=c;g.fillRect(-r,-r,r*2,r*2);g.restore();
 }
 function layer(im,r,rot,alpha,mode='source-over'){
  if(alpha<=0)return;
  g.save();g.rotate(rot);g.globalAlpha*=cl(alpha);g.globalCompositeOperation=mode;g.drawImage(im,-r,-r,2*r,2*r);g.restore();
 }
 const frames=[];
 for(let i=0;i<48;i++){
  const t=i/48,q=range(.042,1,t),out=ease(q*1.8),fade=1-range(.57,1,t),p=Math.sin(q*24.5)**4;
  g.clearRect(-1012,-1012,2024,2024);g.save();
  g.globalAlpha=fade;
  // Opening compression, counter-rotating shell, fast incandescent release.
  layer(voidArt,595-365*ease(t*10)+635*out,1.65*t,1-t*.55);
  layer(voidArt,341+543*out,-2.44*t,.47*(1-t),'lighter');
  glow(420+330*out,.65*(1-t));
  if(i>=2){
   layer(blast,(165+730*ease(q*2.7))*(1+.028*p),-.24+.38*q,1-range(.40,.91,t));
   layer(blast,100+655*ease(q*2.3),.5-.55*q,(.51+.19*p)*(1-range(.28,.8,t)),'lighter');
  }
  // Directional debris, energy filaments and independent electric forks.
  for(let j=0;j<sparks.length;j++){
   const [a,b,c,d,e]=sparks[j],u=range(.035+.24*c,.71+.34*d,t);if(u<=0||u>=1)continue;
   const th=a+.56*(1-u)**2,r=(190+(720+50*d)*ease(u))*(.48+.52*b),k=1-u;
   const [x,y]=pt(th,r);g.save();g.globalAlpha*=Math.min(1,k*4);
   if(j<14){
    const pts=[];
    for(let l=0;l<=18;l++){
     const s=l/18;pts.push(pt(th+(.071*Math.sin(l*38.3+j*3+i*.32)+.047*Math.sin(l*9+j))*Math.sin(pi*s),r*(.17+.83*s)));
    }
    line(pts,'#6a23ed75',18*k);line(pts,'#f27aff',8*k);line(pts,'#fff7ff',4*k);
   }else if(j<50){
    g.translate(x,y);g.rotate(a+u*5);g.scale(.48+e,.48+e);
    g.beginPath();g.moveTo(-13,-7);g.lineTo(1,-27);g.lineTo(17,2);g.lineTo(-6,18);g.fillStyle='#1e0e35';g.fill();
    line([[-13,-7],[1,-27],[17,2]],'#dc87ff',3);
   }else{
    const l=(20+130*e)*k;
    line([pt(th+.065*k,r-l),[x,y]],j%3?'#c967ff':'#fff3ff',2+d*5);
    g.fillStyle='#ffefff';g.fillRect(x-3,y-3,6,6);
   }
   g.restore();
  }
  glow(130+390*(1-q),cl(1-q*1.9)*(.77+.23*p));
  if(i>=2&&i<15){
   g.save();g.rotate(-.16);g.scale(1,.035+.02*q);glow(937,1-range(.07,.32,t));g.restore();
  }
  g.restore();
  // Feather the outermost wisps and open an irregular cavity after peak pressure.
  const raw=g.getImageData(0,0,N,N).data;
  const hole=980*range(.315,1,t)**1.35;
  const radii=Array.from({length:4097},(_,n)=>{
   const a=(n/2048-1)*pi;
   return hole*(1+.092*Math.sin(7*a-5*t)+.06*Math.sin(19*a+9*t)+.035*Math.cos(33*a));
  });
  for(let y=-1012,k=3;y<1012;y++)for(let x=-1012;x<1012;x++,k+=4){
   if(!raw[k])continue;
   const r=Math.sqrt(x*x+y*y);
   if(r>856)raw[k]*=1-range(856,998,r);
   if(hole&&r<hole*1.22){
    const h=radii[Math.round(Math.atan2(y,x)*2048/pi)+2048];
    raw[k]*=.09+.91*range(.48*h,h,r);
   }
  }
  const buf=await sharp(Buffer.from(raw.buffer),{raw:{width:N,height:N,channels:4}}).png({compressionLevel:2}).toBuffer();fs.writeFileSync('v48/'+String(i).padStart(2,'0')+'.png',buf);
  frames.push({input:await sharp(buf).resize(544,544).png().toBuffer(),left:2+(i%4)*548,top:2+(Math.floor(i/4)%2)*548});
  if(i%8===7){
   await sharp({create:{width:2192,height:1096,channels:4,background:'#00000000'}}).composite(frames).webp({quality:92,alphaQuality:97,effort:4}).toFile('overlay/dist/assets/projectiles/vortex-nova-'+Math.floor(i/8)+'.webp');
   frames.length=0;
  }
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
