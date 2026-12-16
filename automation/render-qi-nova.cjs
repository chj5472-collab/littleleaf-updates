// node automation/render-qi-nova.cjs then node automation/pack-qi-nova.cjs (@napi-rs/canvas).
// Coordinates in master pixels, y positive upwards. Ballistic fragments use perspective projection.
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('fs');
const {PI,sin,cos,max,min,exp,pow}=Math,limit=x=>max(0,min(1,x)),tau=2*PI;
const C=createCanvas(2024,2024),g=C.getContext('2d');
const gold='#ffb329',ice='#48edff',blue='#145eff',snow='#ffffff';
const ease=x=>1-(1-limit(x))**3;
function glow(x,y,w,h,c,a){
 if(a<=0||w<=0||h<=0)return;
 g.save();g.translate(x,y);g.scale(w,h);g.globalAlpha=limit(a);
 const l=g.createRadialGradient(0,0,0,0,0,1);
 for(const [u,v] of [[0,'ff'],[.16,'c0'],[.5,'42'],[1,'00']])l.addColorStop(u,c+v);
 g.fillStyle=l;g.fillRect(-1,-1,2,2);g.restore();
}
function stroke(c,w,a){g.strokeStyle=c;g.lineWidth=w;g.globalAlpha=limit(a);g.stroke();}
function fill(c,a){g.fillStyle=c;g.globalAlpha=limit(a);g.fill();}
function shard(x,y,theta,l,w,col,a){
 g.save();g.translate(x,y);g.rotate(theta);g.beginPath();g.moveTo(l,0);g.lineTo(0,w);g.lineTo(-l*.32,0);g.lineTo(0,-w);g.closePath();fill(col,a);g.restore();
}
(async()=>{
fs.mkdirSync('source',{recursive:true});
const art=await loadImage('automation/qi-nova-cels.webp');
const layers=Array.from({length:6},(_,k)=>{
 const tile=createCanvas(512,512),q=tile.getContext('2d');
 q.drawImage(art,-512*(k%3),-512*Math.floor(k/3));
 const im=q.getImageData(0,0,512,512),d=im.data;
 for(let i=0;i<d.length;i+=4){
  const x=i/4%512,y=i>>11,m=max(d[i],d[i+1],d[i+2]);
  let alpha=limit((m-12)/220),edge=limit(min(x,511-x,y,511-y)/26);
  if(k===3){const u=limit((y-12-34*sin(x*.031)-19*sin(x*.121)-9*sin(x*.35))/130);edge*=u*(2-u);}
  if(alpha===0){d[i+3]=0;continue;}
  for(let j=0;j<3;j++)d[i+j]=Math.round(max(0,d[i+j]-6)/alpha);
  d[i+3]=255*alpha*edge*edge*(3-2*edge);
 }
 q.putImageData(im,0,0);return tile;
});
function cel(k,x,y,w,h,a,rot=0){
 if(a<=0||w<=0||h<=0)return;
 g.save();g.translate(x,y);g.rotate(rot);g.scale(w/512,-h/512);g.globalAlpha=limit(a);
 g.drawImage(layers[k],-256,-438);g.restore();
}
for(let i=Number(process.argv[2]||0);i<48;i++){
 let seed=6282;
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const t=i===47? .986:i/47,age=(i+.6)/48,decay=limit((1.02-t)*2.7),peak=sin(PI*limit(t*1.36)),flare=exp(-i*.32);
 const pulse=.5+.5*cos(6*t*tau);
 g.clearRect(0,0,2024,2024);g.save();g.translate(1012,1660);g.scale(1,-1);
 g.globalCompositeOperation='lighter';
 glow(0,360,988,1180,blue,.9*decay*ease(age*7));glow(0,0,980,114,ice,.94*decay);
 // Moving atmospheric pressure front with uneven pointed rays.
 for(let j=0;j<78;j++){
  const angle=(j+rnd())*PI/78,b=limit((age-rnd()*.16)*1.64),u=ease(b),l=(.44+rnd()*.53)*u;
  const x=cos(angle)*975*l,y=sin(angle)*1520*l,w=4+32*rnd();
  g.beginPath();g.moveTo(0,0);g.lineTo(x*.55-w*sin(angle),y*.55+w*cos(angle));g.lineTo(x,y);g.lineTo(x*.56+w*sin(angle),y*.56-w*cos(angle));g.closePath();
  fill(j%7?ice:gold,.72*sin(PI*b)**2);
 }
 for(let j=0;j<3;j++){
  const b=limit((age-j*.15)*1.85),s=ease(b);
  if(!s||b>=1)continue;
  g.beginPath();g.ellipse(0,0,957*s,100*s,0,0,tau);
  stroke(blue,60, .5*(1-b));stroke(j===1?gold:ice,20,1-b);stroke(snow,6,1-b);
  for(let n=0;n<15;n++){
   const a=n*2.4+j*.54+b*2,r=920*s;
   shard(cos(a)*r,sin(a)*r*.105,-Math.atan2(.105*cos(a),sin(a)),(22+30*sin(n)**2)*s,6,j%2?gold:ice,1-b);
  }
 }
 // Three separate bloom waves open outwards, a narrower core punches through them.
 g.globalCompositeOperation='source-over';
 for(const sign of [-1,1]){
  g.save();g.scale(sign,1);
  const a=limit((t-.06)/.65);
  cel(2,330*ease(a*2),20,1150*ease(a*3),1210*sin(PI*a)**.6,.86*sin(a*PI)**.5,-.34*a);
  cel(4,420*ease(a*2),150*a,1060*ease(a*3),1120*ease(a*2),.93*sin(PI*a),-.24);
  g.restore();
 }
 cel(1,0,0,1940*ease(age*4.9),1580*ease(age*4.6),limit((.39-t)*6));
 let rise=ease((age-.055)*3.2);
 cel(2,0,0,1850*rise,1720*rise,limit((.54-t)*7));
 let plume=ease((age-.20)*4);
 cel(3,0,0,(1500+110*sin(26*t))*plume,1750*plume,limit((.69-t)*7));
 cel(4,0,320*limit((t-.48)*2),1900*ease(t*2),1530,limit((t-.42)*6)*limit((.86-t)*5));
 cel(5,0,620*limit((t-.58)*2.1),1960,1220,limit((t-.56)*6)*decay);
 g.globalCompositeOperation='lighter';
 cel(0,0,8,2010,1560,flare+.42*pulse*decay);
 glow(0,60,745,540,snow,flare*1.5);glow(0,0,990,38,gold,decay*(.58+.38*pulse));
 // Tangential plasma ribbons. Front arcs split into forks instead of wire rings.
 for(let j=0;j<9;j++){
  const b=limit((age-.10-j*.037)*2.22),side=j%2?1:-1;
  if(b<=0||b>=1)continue;
  for(let n=0;n<33;n++){
   const u=n/32,a=side*(1.2+b*4.2+u*2.7)+j*1.81,r=(280+485*b)*(1-.21*u);
   const x=r*cos(a),y=42+b*1220+u*188+sin(a)*r*.19;
   const next=a+side*.09;
   const theta=Math.atan2(6+(sin(next)-sin(a))*r*.19,r*(cos(next)-cos(a)));
   const w=sin(u*PI)*sin(b*PI);
   const c=j%3===0?gold:ice;
   shard(x,y,theta,89*w,12*w,c,.7*w);shard(x,y,theta,72*w,4*w,snow,w);
  }
 }
 // Radial ejecta follow ballistic trajectories, including individual depth and spin.
 for(let j=0;j<390;j++){
  const az=rnd()*tau,life=.45+rnd()*.65,b=limit((age-rnd()*.34)/life),dist=(.24+rnd()*.67)*ease(b);
  const z=dist*sin(az),k=1/(1-.17*z),x=937*dist*cos(az)*k,vy=280+rnd()*1050,y=(4*b*(1-b)*vy-78*z)*k;
  const a=limit(b*18)*limit((1-b)*6)*decay,l=(4+22*rnd())*k,theta=Math.atan2(4*vy*(1-2*b),2400*cos(az)*(1-b)**2),col=j%3?gold:ice;
  if(!a)continue;
  if(j%11===0){
   g.save();g.globalCompositeOperation='source-over';g.translate(x,y);g.rotate(b*(6+j%11));g.beginPath();
   g.moveTo(-l,-.38*l);g.lineTo(-.4*l,l);g.lineTo(.34*l,.75*l);g.lineTo(l,-l);g.closePath();fill('#152556',a);stroke(col,3,a);g.restore();
  }else{
   glow(x,y,l*1.9,l*1.9,col,.64*a);shard(x,y,theta,l*2.4,l*.32,col,a);shard(x,y,theta,l*1.47,l*.135,snow,a);
   if(j%7===0)shard(x,y,theta+PI*.5,l,l*.14,snow,a);
  }
 }
 g.restore();g.save();g.globalCompositeOperation='destination-in';
 for(const axis of [0,1]){
  const gradient=g.createLinearGradient(0,0,axis?2024:0,axis?0:2024);
  for(const [u,c] of [[0,'transparent'],[.055,'black'],[axis? .945:.842,'black'],[axis?1:.891,'transparent']])gradient.addColorStop(u,c);
  g.fillStyle=gradient;g.fillRect(0,0,2024,2024);
 }
 g.globalAlpha=limit((48-i)/6);g.fillStyle='black';g.fillRect(0,0,2024,2024);g.restore();
 fs.writeFileSync('source/'+i+'.png',C.toBuffer('image/png'));
}
})();
