'use strict';
// node film.cjs streams RGBA frames at 48 fps. Pass times (seconds) to inspect stills.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs'),path=require('node:path');
const {once}=require('node:events');
const {random,smooth,sat}=require('./blade.cjs'),makeMesh=require('./mesh.cjs');
const {sin,cos,PI,max,min,abs,pow,exp}=Math;
const width=1280,height=720,fps=48,total=10.75;
const mix=(x,y,f)=>x+(y-x)*f,fade=(t,from,to)=>smooth((t-from)/(to-from));
function glow(g,x,y,r,color,opacity=1,ratio=1){
 if(opacity<=0)return;
 g.save();g.globalAlpha=sat(opacity);g.translate(x,y);g.scale(1,ratio);
 const d=g.createRadialGradient(0,0,0,0,0,r);
 d.addColorStop(0,color);d.addColorStop(1,color+'00');
 g.fillStyle=d;g.fillRect(-r,-r,r*2,r*2);g.restore();
}
function layer(g,c,x,y,w,h,alpha){
 if(alpha<=0)return;
 g.globalAlpha=sat(alpha);g.drawImage(c,x,y,w,h);g.globalAlpha=1;
}
function palette(base,filter){
 const c=createCanvas(base.width,base.height),g=c.getContext('2d');
 g.filter=filter;g.drawImage(base,0,0);return c;
}
async function stage(){
 const file=n=>loadImage(path.join(__dirname,'../dist/assets/story/yard/'+n+'.webp'));
 const [valley,lawn,oak,ground]=await Promise.all([file('valley'),file('lawn'),file('oak'),loadImage(path.join(__dirname,'ground.png'))]);
 const bg=createCanvas(1280,720),b=bg.getContext('2d');
 b.drawImage(valley,-80,-26,1708,632);
 glow(b,770,214,260,'#ffdf69',.26,.68);
 b.drawImage(lawn,0,429);
 glow(b,260,543,550,'#223532',.32,.124);
 b.drawImage(oak,-42,-178,1156,700);
 glow(b,670,94,252,'#ffdf69',.24,.9);glow(b,515,538,217,'#ffdc71',.18,.34);
 const bokeh=palette(bg,'blur(1.5px)'),soft=palette(bg,'blur(4px)');
 const chilled=palette(ground,'saturate(44%) brightness(54%)');
 const display=createCanvas(width,height),g=display.getContext('2d');
 const project=makeMesh(),rnd=random(31415);
 const flecks=Array.from({length:120},()=>[rnd(),rnd(),rnd(),rnd()]);
 const mask=createCanvas(width,height),m=mask.getContext('2d');
 const vig=m.createRadialGradient(640,360,165,640,360,755);
 for(let [p,c] of [[0,'#090f1900'],[.62,'#0a132238'],[1,'#050819c7']])vig.addColorStop(p,c);
 m.fillStyle=vig;m.fillRect(0,0,width,height);
 function frame(t){
  const f=sat((t-.39)/3.86),move=fade(t,.05,1.10),touch=t-4.25;
  const fall=f-.043*sin(4*PI*f)-.030*sin(2*PI*f)-.58*pow(f,5)*(1-f);
  const glide=sin(PI*f),shift=sin(3.32*PI*f-.52);
  // The blade hangs from its stem, swings in alternating shallow stalls,
  // brakes as it brushes the turf and rests before the lens pushes in.
  const wx=612-114*smooth(f)+123*glide*shift;
  const wy=233+322*fall;
  const settle=touch<=0?0:sin(touch*23)*exp(-touch*9);
  const dolly=fade(t,4.53,6.58),push=fade(t,4.72,6.42);
  const macro=fade(t,5.09,5.70),shadow=fade(t,3.48,4.23);
  const gloom=fade(t,6.32,9.47),end=fade(t,7.8,10.75);
  const p=fade(t,.32,4.50);
  const cx=mix(640-(640-550)*(1-1/1.45),498,p)+glide*shift*43;
  const cy=mix(360-(360-300)*(1-1/1.45),521,p);
  const zoom=1.45+.64*move+.43*p;
  const z=zoom*(1+3.05*dolly);
  const x=640+(wx-cx)*zoom*(1-push),y=360+(wy-cy)*zoom*(1-push)-12*settle;
  const size=70*z*(1+.028*end);
  const curl=fade(t,3.61,4.25);
  const roll=mix(.1+(1.02*sin(f*4.3*PI-.15)+.16)*move,.99,curl)*(1-.85*dolly)-.17*settle;
  const heading=mix(1.24+.03*sin(t*8),-.18+.64*glide*cos(3.32*PI*f-.53),fade(t,.34,1.4))+.09*settle-.165*dolly;
  const pitch=.33*glide*sin(PI*3*f)-.11*settle;
  const flex=.7*glide*cos(4*f*PI)+.13*settle;
  const ink=mix(-.07,1.07,sat((t-6.47)/2.94));
  const cold=fade(t,6.05,9.03);
  g.globalCompositeOperation='source-over';g.globalAlpha=1;g.fillStyle='#19180c';g.fillRect(0,0,width,height);
  if(macro<1){
   const atX=mix(cx,498,dolly),atY=mix(cy,555,dolly);
   const l=640-atX*z,top=360-atY*z;
   layer(g,bg,l,top,1280*z,720*z,1);
   layer(g,bokeh,l,top,1280*z,720*z,fade(t,.05,1.26));
   layer(g,soft,l,top,1280*z,720*z,fade(t,.75,2.5)*(1-.91*shadow)+.8*dolly);
   glow(g,985-90*p,102,690,'#fff1b2',.22+.06*sin(t*2));
   glow(g,621,430,930,'#151e1a',.24);
  }
  if(macro>0){
   const s=1+.095*(dolly-.28)+.028*end;
   const sc=Math.max(1,s),w=width*sc,h=height*sc;
   const a=(width-w)/2,b=(height-h)/2;
   layer(g,ground,a,b,w,h,macro);
   layer(g,chilled,a,b,w,h,gloom*.89);
   g.fillStyle='#221535';g.globalAlpha=.28*gloom;g.fillRect(0,0,width,height);g.globalAlpha=1;
   glow(g,823,191,645,'#ffdd85',.20*macro*(1-gloom));
   glow(g,580,405,555,'#240d46',.30*cold,.62);
  }
  const flare=sin(macro*PI);
  glow(g,665,277,720,'#ffe698',.34*flare);
  const gy=360+(555-cy)*zoom*(1-push);
  const shadeY=gy+size*.04;
  glow(g,x-8,shadeY,size*.62,'#1c1008',.59*shadow,.21+.15*dolly);
  glow(g,x-15,shadeY+size*.015,size*.49,'#211015',.42*shadow,.14+.21*dolly);
  g.globalCompositeOperation='screen';
  if(macro<1)glow(g,x,y,size*.99,'#ffea76',.32*(1-macro));
  // A single ring of airborne dust at the moment of contact.
  for(let i=0;i<flecks.length;i++){
   const [u,v,a,b]=flecks[i];
   if(i<32){
    const jump=(touch-b*.08)/(.53+.31*a);
    if(jump<0||jump>=1)continue;
    glow(g,x+size*(u-.5)*(1+jump),gy-75*sin(PI*jump)*v,2+b*3,'#fff0ae',.98*sin(PI*jump));
   }else{
    const xx=((u+t*.009+.023*sin(t*1.2+a*9))%1)*1440-60,yy=(v*955+955-t*(13+a*20))%955-48;
    const light=(.3+.6*b)*(.5+.5*sin(t*1.76+u*20))*(1-.94*cold);
    glow(g,xx,yy,1.4+3.4*a,'#fff6bc',light);
    if(b>.72)glow(g,xx,yy,11+8*a,'#ffdb85',.28*light);
   }
  }
  g.globalCompositeOperation='source-over';
  const mesh=project({width:size,heading,roll,pitch,flex,ink,time:t}),s=mesh.size;
  g.save();g.translate(x,y);
  if(shadow>.01){
   g.save();g.shadowColor='rgba(21,9,12,'+(.8*shadow)+')';
   g.shadowBlur=7+8*dolly;g.shadowOffsetX=-9*dolly;g.shadowOffsetY=5+13*dolly;
   g.drawImage(mesh.canvas,-s/2,-s/2,s,s);g.restore();
  }else{
   g.shadowColor='#162319a8';g.shadowBlur=6;g.shadowOffsetY=3;
   g.drawImage(mesh.canvas,-s/2,-s/2,s,s);g.shadowColor='transparent';
  }
  g.restore();
  g.globalCompositeOperation='screen';
  if(t<6.45)glow(g,x+.15*size,y-size*.12,.15*size,'#fff5a7',.43*max(0,cos(t*4.1))*(1-dolly));
  if(ink>0)for(let i=0;i<85;i++){
   const [u,v,a,b]=flecks[i],k=(t-(6.73+u*2.34+.35*b))/(.78+.73*a);
   if(k<0||k>=1)continue;
   const xx=x+size*((u-.5)*.81+.04*sin(6*k+i)),yy=y+size*(.18-.39*u+(v-.5)*.26)-k*(83+b*74);
   const d=sin(k*PI);
   glow(g,xx,yy,10+12*b,'#842cd3',.48*d);
   glow(g,xx,yy,2+2*a,'#e7b6ff',d);
  }
  g.globalCompositeOperation='source-over';
  layer(g,mask,0,0,width,height,.61+.39*cold);
  g.fillStyle='#070e0c';g.globalAlpha=fade(t,10.12,10.69);g.fillRect(0,0,width,height);g.globalAlpha=1;
  return display;
 }
 return frame;
}
async function main(){
 const frame=await stage();
 if(process.argv.length>2){
  for(const t of process.argv.slice(2))fs.writeFileSync('shot-'+t+'.png',frame(+t).toBuffer('image/png'));
  return;
 }
 for(let i=Number(process.env.FIRST||0);i<Number(process.env.LAST||total*fps);i++){
  const c=frame(i/fps);
  if(!process.stdout.write(Buffer.from(c.data())))await once(process.stdout,'drain');
  if(i%96===0)console.error(i+' / '+total*fps);
 }
}
main().catch(e=>{console.error(e);process.exitCode=1});
