const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs'),sharp=require('sharp')
const N=1024,c=createCanvas(N,N),g=c.getContext('2d'),pi=Math.PI,cl=t=>Math.max(0,Math.min(1,t)),ramp=(a,b,t)=>cl((t-a)/(b-a)),ease=t=>1-(1-cl(t))**2;
let seed=4732;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
const debris=Array.from({length:137},(_,i)=>[rand(),rand(),rand(),rand(),rand(),rand()])
function poly(p,col){g.beginPath();for(let a of p)g.lineTo(...a);g.closePath();g.fillStyle=col;g.fill()}
function glow(x,y,r,s,a){
 if(a<=0)return;g.save();g.translate(x,y);g.scale(r,s);g.globalAlpha=cl(a);
 let f=g.createRadialGradient(0,0,0,0,0,1);for(let [i,col] of [[0,'#fff'],[.25,'#fffcd9'],[.48,'#ffcf43cc'],[.77,'#ff53006a'],[1,'#ff300000']])f.addColorStop(i,col);
 g.fillStyle=f;g.fillRect(-1,-1,2,2);g.restore()
}
function ring(x,y,rx,ry,a,phase,loss){
 if(a<=0)return;g.save();g.globalAlpha=cl(a)
 for(let i=0;i<16;i++){
  let start=i*pi/8+phase,end=start+pi/8*(1-loss*(.6+.4*Math.sin(i*12.37)));
  if(end<=start||loss>.5+.56*Math.sin(i*23.4))continue
  for(let [w,col] of [[17,'#ff43008c'],[9,'#ffa51a'],[4,'#fffbd3']]){
   g.strokeStyle=col;g.lineWidth=w*(.65+.35*Math.cos(start*3))*(1-.55*loss);g.beginPath();g.ellipse(x,y,rx,ry,0,start,end);g.stroke()
  }
 }g.restore()
}
async function build(){
 fs.mkdirSync('dbframes',{recursive:true});fs.mkdirSync('dbprev',{recursive:true})
 let raw=await sharp('DeadBolt-1024.png').ensureAlpha().raw().toBuffer(),layer=createCanvas(N,N),h=layer.getContext('2d'),px=h.createImageData(N,N);
 const noise=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++)noise[y*N+x]=14*Math.sin(x*.03+y*.08)+28*Math.cos(y*.037-x*.015)+5*Math.sin(x*.2-y*.18)+rand()*4
 for(let i=0;i<24;i++){
  g.clearRect(0,0,N,N)
  const front=[60,135,282,460,631,796,931,1060,1110][i]||1110
  if(i>0&&i<20){
   px.data.set(raw)
   for(let y=140;y<860;y++)for(let x=0;x<N;x++){
    let j=y*N+x,k=j*4+3;if(!raw[k])continue;
    let dy=Math.abs(y-538),n=noise[j],d=x+dy*.67+n
    const cut=(i-8)*116,keep=ramp(cut-90,cut+80,x+dy*1.05+n*2.2);
    px.data[k]*=ramp(front+64,front-44,d)*keep*(1-ramp(12,20,i))
   }
   h.putImageData(px,0,0);g.drawImage(layer,0,0)
  }
  if(i<8){
   let x=Math.min(906,front-14),s=1-ramp(5,8,i)
   glow(x,538,Math.min(x-3,110),70+i*19,.83*s);
   for(let j=-3;j<=3;j++){
    let y=538+j*(6+i*3),l=Math.max(26,x-(x-22)*(.63+.35*Math.sin(32*j+i)));
    g.save();g.globalAlpha=s;poly([[l,538],[x-28,y-5],[x+20,y],[x-28,y+5]],'#ffdc43');g.restore()
   }
   if(i>=2)ring(x-10,538,i*10,20+33*i,.88*s,i*.05,.07)
  }
  if(i<6){let a=1-ramp(1,6,i);glow(69,538,65,106,a);glow(69,538,22,166,a);glow(75+i*31,538,70+i*30,17,a)}
  if(i>=7){
   for(let j=0;j<2;j++){
    let u=cl((i-7-j*2)/12),v=ease(u);
    ring((j?670:230)+v*(j?190:346),530-v*16,(j?96:44)+v*42,(j?301:141)+v*137,Math.sin(pi*u)*.93*(1-ramp(.31,.72,u)),i*.036,u*.6)
   }
  }
  for(let j=0;j<debris.length;j++){
   let [b,d,e,f,q,z]=debris[j],start=1+b*8,end=14+10*e,t=ramp(start,end,i);if(t<=0||t>=1)continue
   let side=j%2?1:-1,x0=46+765*b,x=x0+(966-x0)*(.25+.73*f)*ease(t),y=538+side*(32+b*100+(140+212*z)*ease(t))*(.42+.58*d)+86*t*t
   let a=Math.min(1,t*7,(1-t)*4)*ramp(24,21.5,i),size=(4+q*15)*(1-.7*t)
   if(y<45||y>980)continue
   g.save();g.globalAlpha=a;g.translate(x,y);
   if(j<27){
    g.rotate(z*5+t*(e*9+3));g.scale(size,size);
    poly([[-1,-.25],[-.37,-.77],[1,.08],[.46,.76],[-.47,.52]],'#ff840d')
    poly([[-.94,-.24],[-.36,-.68],[.91,.11],[.32,.65],[-.44,.41]],'#3c1b24')
    poly([[-.92,-.2],[-.35,-.66],[.87,.11],[-.25,-.1]],'#815040')
   }else{
    g.rotate(Math.atan2(y-538-86*t*t,x-x0)*.79);let l=Math.min(x-15,(12+96*q)*(1-t)),w=1+3*f;
    poly([[-l,0],[0,-w],[5,0],[0,w]],'#ff6800');poly([[-l*.65,0],[0,-w*.5],[4,0],[0,w*.5]],'#fff8ad')
   }
   g.restore()
  }
  let file=String(i+1).padStart(2,'0')+'.png',buf=c.toBuffer('image/png');fs.writeFileSync('dbframes/'+file,buf)
  await sharp(buf).extract({left:0,top:0,width:1024,height:1024}).resize(576,576).flatten({background:'#152037'}).png().toFile('dbprev/'+file)
 }
}
build()
