'use strict';
// One route and its own score per sailing. The harbor owns the modal, input lock,
// current character, timeline, cancellation and final transfer to the playable dock.
window.LeafVoyage=(()=>{
 const dir='assets/story/voyage/';
 const routes=[
{job:'warrior',label:[712,443,168],name:'수도 칼데온',len:7.5,dir:-1,tint:'#ffc460',zoom:1.79,center:[686,427],end:56,beacon:[704,270],path:[[1030,1002],[1026,903],[1000,822],[961,747],[917,676],[878,627],[828,595],[775,586]]},
{job:'mage',label:[713,186,184],name:'마법도시 아르카나',len:10,dir:1,tint:'#acf8ff',zoom:1.78,center:[873,251],end:47,beacon:[719,84],path:[[1030,1002],[1031,880],[1043,727],[1034,604],[1022,521],[1016,475],[1011,440],[996,403],[1000,385],[1012,364],[1034,345],[1060,331]]},
{job:'archer',label:[273,380,158],name:'솔바람 초소',len:12.5,dir:-1,tint:'#c0ff8b',zoom:1.85,center:[343,381],end:49,beacon:[278,290],path:[[1030,1002],[1015,931],[948,887],[830,870],[676,859],[509,845],[340,806],[209,746],[114,680],[57,581],[36,495],[40,444],[47,420]]},
{job:'fighter',label:[1413,700,154],name:'청운도',len:7.5,dir:1,tint:'#ffb059',zoom:2.03,center:[1328,646],end:61,beacon:[1411,571],path:[[1030,1002],[1039,893],[1075,828],[1133,780],[1207,747],[1286,717]]}
];
 // Resolve after both scripts have loaded, using the same destination as the ticket.
 const townName=route=>window.LeafWindhaven?.paths?.[route.job]?.town||route.name;
 const createCanvas=(w,h)=>{
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  return canvas;
 };
 async function prepare(job,signal){
  const route=routes.find(r=>r.job===job);
  if(!route)throw Error('알 수 없는 항로');
  async function picture(name){
   const img=new Image();img.decoding='async';img.src=dir+name+'.webp';
   await img.decode();signal.throwIfAborted();return img;
  }
  const [map,shore]=await Promise.all([picture('world'),picture(job)]);
  function track(src){
   if(typeof Audio==='undefined')return null;
   const a=new Audio(src);
   a.preload='auto';a.volume=0;
   signal.addEventListener('abort',()=>{
    a.pause();a.removeAttribute('src');a.load();
   },{once:true});
   return a;
  }
  return {route,map,shore,intro:track(dir+job+'.ogg'),score:track(dir+job+'.ogg')};
 }
 // Keep the field silent for the entire modal, including preparation and buffering.
 // Only the music bus is gated; footsteps, surf and the ship's bell use the FX bus.
 function silenceField(){
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
  if(!bus?.music)return;
  const gain=bus.music.gain,level=gain.value;
  const set=value=>{
   const now=bus.ac.currentTime;
   gain.cancelScheduledValues(now);
   gain.setValueAtTime(value,now);
  };
  set(0);
  return ()=>set(level);
 }
 // The chart cue is timed to each route. Use a separate playhead for boarding
 // so the variable walk to the ship never cuts the landing music short.
 function soundtrack({intro,score},signal){
  if(!intro||!score||signal.aborted||typeof leafSound==='undefined')return ()=>{};
  intro.loop=true;
  let crossing=false,blend=0,previous=0;
  const playing=new Set(),failed=new Set();
  function mix(){
   const volume=Math.max(0,Math.min(1,leafSound.sceneVolume?.()||0));
   const a=playing.has(intro),b=playing.has(score);
   const angle=(a?(b?blend:0):1)*Math.PI/2;
   intro.volume=a?volume*Math.cos(angle):0;
   score.volume=b?volume*Math.sin(angle):0;
  }
  function start(a){
   if(signal.aborted||document.hidden||failed.has(a))return;
   a.play().catch(()=>{if(!signal.aborted&&!document.hidden){failed.add(a);playing.delete(a);mix()}});
  }
  for(const a of [intro,score]){
   a.addEventListener('playing',()=>{playing.add(a);mix()},{signal});
   for(const name of ['waiting','pause','error','ended'])a.addEventListener(name,()=>{
    playing.delete(a);mix();
   },{signal});
  }
  document.addEventListener('visibilitychange',()=>{
   if(document.hidden){intro.pause();score.pause();return}
   if(blend<1)start(intro);
   if(crossing)start(score);
  },{signal});
  start(intro);
  return t=>{
   if(signal.aborted||document.hidden)return;
   if(!crossing){crossing=true;start(score)}
   // A slow frame must not rewind the music and force the decoder to buffer again.
   if(blend<1&&playing.has(score)&&score.readyState>=2){
    blend=Math.min(1,blend+Math.min(.1,t-previous));
    if(blend===1)intro.pause();
   }
   previous=t;mix();
  };
 }
 function create(g,assets,ship,pier,drawActor,quiet,signal){
  const R=assets.route,job=R.job,N=routes.indexOf(R),W=1280,H=720,mapTime=R.len,landTime=7.5;
  const TAU=2*Math.PI, {sin,cos,PI,round,floor,hypot,pow}=Math;
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(x,b)),lerp=(a,b,u)=>a+(b-a)*u;
  const ease=x=>(x=clamp(x),x*x*(3-2*x)),ss=(a,b,t)=>ease((t-a)/(b-a)),fract=x=>x-floor(x);
  const fade=(a,b,c,d,t)=>ss(a,b,t)*(1-ss(c,d,t));
  let seed=329194;function random(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}

  const plate=(w,h,fn)=>{let a=createCanvas(w,h);fn(a.getContext('2d'),a);return a}
  const sprite=(im,w)=>plate(w,round(im.height*w/im.width),a=>{a.imageSmoothingQuality='high';a.drawImage(im,0,0,w,round(im.height*w/im.width))});
  function alpha(a){g.globalAlpha=clamp(a)}
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function dot(x,y,w,h,c){rect(round(x),round(y),w,h,c)}
  function line(x,y,u,v,c,w=1){g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke()}
  function ellipse(x,y,w,h,c,stroke=0){g.beginPath();g.ellipse(x,y,w,h,0,0,TAU);if(stroke){g.strokeStyle=c;g.lineWidth=stroke;g.stroke()}else{g.fillStyle=c;g.fill()}}
  function glow(x,y,w,c,a,h=w){
   let gradient=g.createRadialGradient(x,y,0,x,y,w);gradient.addColorStop(0,c);gradient.addColorStop(.25,c+'9c');gradient.addColorStop(1,c+'00');
   g.save();g.globalCompositeOperation='screen';g.globalAlpha*=a;g.translate(0,y);g.scale(1,h/w);g.translate(0,-y);rect(x-w,y-w,w*2,w*2,gradient);g.restore()
  }
  function sparkle(x,y,r,c='#fff9da'){
   g.fillStyle=c;g.beginPath();g.moveTo(x-r,y);g.lineTo(x-.18*r,y-.19*r);g.lineTo(x,y-r*1.33);
   g.lineTo(x+.18*r,y-.19*r);g.lineTo(x+r,y);g.lineTo(x+.18*r,y+.19*r);g.lineTo(x,y+r*1.33);g.lineTo(x-.18*r,y+.19*r);g.closePath();g.fill()
  }
  function bird(x,y,s,k,sky=false){
   g.save();g.translate(x,y);g.scale(s,s);
   g.beginPath();g.moveTo(-12,-4*k);g.quadraticCurveTo(-4,-6*k,0,1);g.quadraticCurveTo(4,-6*k,12,-4*k);
   g.lineWidth=2.8;g.strokeStyle=sky?'#34466995':'#063252ad';g.stroke();g.translate(0,-1.2);
   g.lineWidth=1.8;g.strokeStyle='#fffdea';g.stroke();g.restore()
  }
  function sprout(x,y,sz,edge,fill){
   g.save();g.translate(x,y);g.scale(sz,sz);g.lineCap='round';
   line(0,1,0,-6,edge,3.2);line(0,1,0,-6,fill,1.6)
   for(let j=0;j<2;j++){g.save();g.scale(j?-1:1,j?1.14:1);
   g.beginPath();g.moveTo(.1,-4);g.bezierCurveTo(-8,-3,-8,-10,-11,-12);g.bezierCurveTo(-6,-12,-.5,-11,0,-5);g.closePath();g.strokeStyle=edge;g.lineWidth=2;g.stroke();g.fillStyle=fill;g.fill();g.restore()}g.restore()
  }
  function spline(points){
   const list=[{x:points[0][0],y:points[0][1],d:0}];
   let total=0;
   const f=(a,b,c,d,t)=>b+.5*t*((c-a)+t*((2*a-5*b+4*c-d)+t*(-a+3*b-3*c+d)));
   for(let j=0;j<points.length-1;j++){
    let p=points[Math.max(0,j-1)],a=points[j],b=points[j+1],q=points[Math.min(points.length-1,j+2)];
    for(let i=1;i<=100;i++){
     let x=f(p[0],a[0],b[0],q[0],i/100),y=f(p[1],a[1],b[1],q[1],i/100),v=list.at(-1);
     total+=hypot(x-v.x,y-v.y);list.push({x,y,d:total})
    }
   }
   function at(d){
    d=clamp(d,0,total);let lo=0,hi=list.length-1;
    while(hi-lo>1){const m=(lo+hi)>>1;if(list[m].d<d)lo=m;else hi=m}
    const a=list[lo],b=list[hi],k=(d-a.d)/Math.max(.0001,b.d-a.d);
    return {x:lerp(a.x,b.x,k),y:lerp(a.y,b.y,k)}
   }
   function point(d){let c=at(d),a=at(d-4),b=at(d+4),u=b.x-a.x,v=b.y-a.y,l=hypot(u,v)||1;return {...c,u:u/l,v:v/l}}
   return {total,at,point}
  }
  const track=spline(R.path);
  const guide=job==='mage'?spline([R.path.at(-1),[1050,251],[925,207],[836,180],[752,137]]):null;
  const {map,shore}=assets;
  const mini=sprite(ship,90),boat=sprite(ship,814);
  // The original chart has lettering painted into it. Keep the opaque plates
  // in world coordinates, wide enough to cover each old sign even for short names.
  // At peak zoom one chart pixel takes up 1.56 screen pixels. Bake at 2x once.
  const labels=routes.map(route=>{
   const [x,y,minWidth]=route.label,name=townName(route);
   const font='bold 21px "Malgun Gothic","Noto Sans CJK KR",sans-serif';
   g.save();g.font=font;
   const width=Math.max(minWidth,Math.min(236,Math.ceil(g.measureText(name).width/2)*2+48));
   g.restore();
   const image=plate(width*2,88,c=>{
    c.save();c.scale(2,2);c.translate(width/2,22);
    const rim=(inset,color)=>{
     const a=width/2-inset,b=20-inset;
     c.beginPath();
     c.moveTo(-a,0);c.lineTo(-a+12,-b);c.lineTo(a-12,-b);c.lineTo(a,0);
     c.lineTo(a-12,b);c.lineTo(-a+12,b);c.closePath();
     c.fillStyle=color;c.fill();
    };
    const gold=c.createLinearGradient(0,-19,0,19);
    gold.addColorStop(0,'#fff0a8');gold.addColorStop(.43,'#d19035');gold.addColorStop(.65,'#ffdf78');gold.addColorStop(1,'#bc782d');
    const field=c.createLinearGradient(0,-16,0,16);
    field.addColorStop(0,'#06302a');field.addColorStop(.45,'#084336');field.addColorStop(1,'#021f1e');
    rim(0,'#46291b');rim(1.5,gold);rim(3,'#492c15');rim(4,field);
    for(const side of [-1,1]){
     const edge=side*(width/2-10);
     c.beginPath();c.moveTo(edge,-4);c.lineTo(edge+3,0);c.lineTo(edge,4);c.lineTo(edge-3,0);c.closePath();
     c.fillStyle=gold;c.fill();
    }
    c.font=font;c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
    c.lineWidth=3;c.strokeStyle='#001714';c.strokeText(name,0,0,width-38);
    c.fillStyle='#fff9e2';c.fillText(name,0,0,width-38);
    c.restore();
   });
   return {image,x:x-width/2,y:y-22,width};
  });
  const stars=[],waves=[],bgwave=[];
  let land,foam;
  const mapW=1672,mapH=941;
  function makeOcean(){
   // A flowing, feathered swatch of open sea in front of the painted map's decorative ship.
   foam=plate(216,104,c=>{
    c.drawImage(map,830,664,216,104,0,0,216,104);
    c.globalCompositeOperation='destination-in';
    c.save();c.translate(108,52);c.scale(1,.48);let u=c.createRadialGradient(0,0,0,0,0,107);
    u.addColorStop(0,'#fff');u.addColorStop(.69,'#fff');u.addColorStop(1,'#fff0');c.fillStyle=u;c.fillRect(-110,-110,220,220);c.restore()
   })
   // Sample a small mask once. No canvas pixel reads during playback.
   const sample=plate(418,236,c=>c.drawImage(map,0,0,418,236));
   let surface;
   try{surface=sample.getContext('2d').getImageData(0,0,418,236).data}
   catch(err){
    // A restricted canvas may still display the map. Only omit the random glints.
    if(err.name!=='SecurityError')throw err;
   }finally{sample.width=sample.height=0}
   for(let i=0;surface&&i<3600;i++){
    const x=floor(random()*mapW),y=floor(random()*mapH),h=4*((x>>2)+floor(y*236/mapH)*418);
    if(y<230&&x<1430&&x>92)continue;
    const [r,v,b]=[surface[h],surface[h+1],surface[h+2]];
    if(b>v*1.17&&v>r+40&&b>107&&r<30){
     waves.push([x,y,random(),random(),random()]);
     if(random()<.17)stars.push([x,y,random(),random(),random()])
    }
   }
   for(let i=0;i<240;i++)bgwave.push([random()*W,random(),random(),random(),random()])
  }
  function mapWater(t,left,right,top,bottom){
   g.drawImage(foam,822+sin(t*.89)*2,545+cos(t)*1.2);
   for(const [x,y,u,v,z] of waves){
    if(x<left-16||x>right||y<top-4||y>bottom+4)continue;
    const f=fract(t*(.28+u*.28)+v),q=sin(PI*f);
    if(q<.42)continue;
    alpha(q*q*(.06+z*.18));dot(x+f*12,y+1.3*sin(t*2+z),1+floor(q*u*12),.7+z*.8,z<.32?'#02507c':'#92e6ff')
   }
   for(const [x,y,u,v,z] of stars){
    if(x<left-10||x>right+10||y<top-9||y>bottom+9)continue;
    const f=fract(t*(.28+u*.17)+v);if(f>.24)continue;
    const a=sin(PI*f/.24);alpha(a*.88);sparkle(x+f*9,y,(1.1+z*3.4)*a);dot(x-6+10*f,y,10*a,1.15,'#fff');
   }
   alpha(1);
   for(let i=0;i<42;i++){
    const x=1010+37*sin(88*i)+20*sin(.53*t+i),y=447+2.2*((i*37)%196)+5*cos(.74*t+i);
    const a=pow(.5+.5*sin(i+t*2.92),4);alpha(a*.8);dot(x,y,3+9*a,1.2,'#ffedbf');if(i%5===0)sparkle(x,y,a*5);
   }
   alpha(1)
  }
  function post(x,y,size){
   g.save();g.translate(x,y);g.scale(size,size)
   rect(-2,-13,4,17,'#593a2b');rect(-1,-12,2,16,'#c98949');rect(-3,-12,6,3,'#47272d');rect(-2,-15,4,5,'#fff5c9');rect(-3,-16,6,2,'#875033');glow(0,-13,7,'#ffd057',.81);g.restore()
  }
  function wharf(x,y,len,angle,sign){
   g.save();g.translate(x,y);g.rotate(angle);g.scale(sign,1);
   for(let j=0;j<=len;j+=11){rect(j,0,3,11,'#67382a');rect(j+1,1,1,9,'#d99754')}
   rect(0,-3,len,8,'#422a2b');rect(0,-3,len,5,'#fec675');
   for(let i=0;i<len;i+=4)rect(i,-3,3,5,i%3?'#e3a353':'#ffce78');
   post(len-2,1,.88);post(4,-3,.72);g.restore()
  }
  function beacons(t,prog){
   const [tx,ty]=R.beacon, [x,y]=R.path.at(-1),a=ss(1.08,1.75,t),c=R.tint;
   if(a===0)return;
   g.save();alpha(a);glow(tx,ty+2,40+sin(t*3)*5,c,.61);
   const h=ty-10+sin(t*3.5)*3;
   g.beginPath();g.moveTo(tx,ty+6);g.lineTo(tx-6,ty-1);g.lineTo(tx+6,ty-1);g.closePath();g.fillStyle='#ffe695';g.fill();
   ellipse(tx,h,14,14,'#412c20');ellipse(tx,h,12.3,12.3,'#ffe392');ellipse(tx,h,10.8,10.8,'#113a39');
   sprout(tx,h+5,.74,'#233521','#ffe799');
   for(let i=0;i<10;i++){const v=fract(t*.61+i*.773);alpha(a*sin(v*PI));sparkle(tx+cos(i*148+t*.45)*(15+v*18),ty-41*v,1.4+i%4*.6)}
   for(let j=0;j<2;j++){
    const u=fract(t*.76+j*.5);alpha(a*(1-u)*.95);ellipse(x,y+1,7+u*31,2+u*9,c,1.7)
   }
   if(guide&&prog>.69){
    const h=guide;
    for(let i=0;i<34;i++){const u=fract(.42*t+i*.837);const p=h.at(u*h.total);alpha(ss(.69,.96,prog)*sin(PI*u)*.95);
     sparkle(p.x+sin(i*12)*8,p.y+cos(i*7)*9,2.3+sin(i*5+t*4)*1.6,'#fff9db')
    }
   }
   alpha(1);g.restore()
  }
  function trace(t,d,vel){
   const trailLen=170*vel+3;
   g.save();g.lineCap='round';
   const a=ss(0,110,d)*(1-ss(mapTime-1.22,mapTime-.25,t));
   if(a>0){
    for(let j=81;j<d-25;j+=16){
     const p=track.point(j),q=track.point(j+6);
     alpha(a*(.6+.37*cos(j/55-t*1.6)**2));
     line(p.x,p.y,q.x,q.y,'#08385c',4.8);line(p.x,p.y,q.x,q.y,'#ffe8ad',2.25)
    }
   }
   if(vel>.001){
   for(let z=0;z<6;z++){let side=z%2?1:-1;
    let prev;
    for(let i=0;i<34;i++){
     let v=i/33,j=d-6-v*trailLen;if(j<0)break;
     let p=track.point(j),off=side*(1.7+v*(12+8*(z>>1))*vel+sin(j*.069+z+t*3)*1.2),
      x=p.x+off*p.v,y=p.y-off*p.u*.65;
     if(prev){
      alpha(vel*(1-v)**1.7*(.26+.12*sin(z+j*.21+t*5.4)));line(prev[0],prev[1],x,y,z<2?'#27e8fe':'#dbfeff',z<2?9:1.6)
     }prev=[x,y]
    }
   }
   for(let i=0;i<105;i++){
    const f=fract(.007*t+i*.712+t*(.83+.02*(i%9))),j=d-6-f*trailLen;
    if(j<0)continue;
    const p=track.point(j),off=(i%2?-1:1)*(f*(8+(i*8)%27)+sin(i*39)*4)*vel;
    alpha(vel*(1-f)*.9);dot(p.x+off*p.v,p.y-off*p.u*.65,1+(i%4),1+i%2,'#e6ffff')
   }
   }
   g.restore()
  }
  function shipMap(t,d,k,v){
   const p=track.point(d),a=ss(.47,1,k),r=R.dir;
   const w=lerp(104,R.end,job==='archer'?ss(.32,.8,k):a),h=w*.50;
   const rock=quiet?0:sin(t*3.25)*1.65;
   g.save();g.translate(p.x,p.y);g.scale(r,1);
   const z=.95-.15*a;
   ellipse(0,1,w*.44,5*z,'#02244d8b');
   glow(0,0,w*.60,'#45f9ff',.48,11);
   for(let i=0;i<9;i++){
     const u=fract(i*.781+t*1.35);alpha(.32*(1-u));
     g.drawImage(mini,0,mini.height-22,mini.width,19,-w*.5+cos(t*4+i)*3,1+u*10,w*(1+.13*u),2)
   }
   alpha(1);
   g.save();g.rotate(quiet?0:sin(t*2.68)*.028-.028*v);g.drawImage(mini,-w*.5,-h+rock+1,w,h);g.restore()
   for(let j=0;j<24;j++){
    let f=fract(j*.148+t*.75);alpha(.9*sin(f*PI));dot((j%2?1:-1)*(.32-.3*f)*w,rock+sin(j*6+t*5)*1.8-1,2+j%5,1+j%2,'#efffff')
   }
   for(let j=0;j<22;j++){const u=fract(t*1.8+j*.719);alpha(v*(1-u));dot((.31-.14*u)*w+j%6,rock-1-5*sin(PI*u)*(j%6)/4,j%3+1,1.6,'#d8ffff')}
   g.restore()
  }
  function voyage(t){
   const dur=mapTime-1.77,raw=clamp((t-.48)/dur),slow=N===1?.39:.23,drive=1/(1-slow/2);
   const prog=raw<1-slow?raw*drive:1-drive*(1-raw)**2/(2*slow),vel=clamp((1-raw)/slow);
   const d=prog*track.total;
   const zoom=quiet?0:ss(job==='archer'?.53:.38,1,prog);
   const scale=W/mapW*lerp(1,R.zoom,zoom);
   // Keep the ship and the landing in frame, including the far west edge.
   const center=(u,half,limit)=>clamp(u,half,limit-half);
   let cx=center(lerp(836,R.center[0],zoom),W/(2*scale),mapW),cy=center(lerp(470.5,R.center[1],zoom),H/(2*scale),mapH);
   const current=track.at(d);
   cx=clamp(cx,current.x-W/(2*scale)+59,current.x+W/(2*scale)-59);
   cy=Math.max(cy,Math.min(470.5,current.y-H/(2*scale)+35));
   cx=center(cx,W/(2*scale),mapW);cy=center(cy,H/(2*scale),mapH);
   g.save();g.translate(W/2,H/2);g.scale(scale,scale);g.translate(-cx,-cy);
   g.drawImage(map,0,0);mapWater(quiet?0:t,cx-W/(2*scale),cx+W/(2*scale),cy-H/(2*scale),cy+H/(2*scale));
   wharf(100,433,41,.12,-1);wharf(1035,314,22,.40,1);
   for(const label of labels)g.drawImage(label.image,label.x,label.y,label.width,44);
   beacons(t,prog);trace(t,d,vel);shipMap(t,d,prog,vel);
   if(quiet){g.restore();return}
   for(let i=0;i<5;i++){
    const x=201+46*i+52*t,y=805+29*sin(t*.66+i*.91)+i*11-11*t;
    bird(x,y,.63+.18*sin(i),.35+sin(t*4.87+i*3)*.91)
   }
   for(let i=0;i<4;i++)bird(1510+31*i-t*36,269+9*sin(i*2)+15*i+t*10,.62,.31+.92*cos(t*5+i*2));
   g.restore()
  }

  const layers=createCanvas(W,H),floorY=N<2?642:615;
  let crest,leaves=[];
  function initLanding(){
   land=plate(1408,792,c=>{
    c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';
    c.drawImage(shore,0,0,1408,792);
   })
   crest=plate(760,148,c=>{
    let prev=g;g=c;g.save();g.translate(380,70);
    const grad=g.createRadialGradient(0,0,0,0,0,318);grad.addColorStop(0,'#041933df');grad.addColorStop(.38,'#071936c2');grad.addColorStop(.72,'#0819366f');grad.addColorStop(1,'#08193600');
    g.save();g.scale(1,.215);rect(-340,-340,680,680,grad);g.restore();
    const f=41;
    g.font='bold '+f+'px "Batang","Noto Serif CJK KR","Malgun Gothic",serif';g.lineJoin='round';g.textAlign='center';g.textBaseline='middle';
    const chars=Array.from(townName(R)),cw=chars.map(x=>g.measureText(x).width+4);
    const tw=cw.reduce((a,b)=>a+b,0);
    let x=-tw/2;
    const face=g.createLinearGradient(0,-20,0,30);
    face.addColorStop(0,'#ffffff');face.addColorStop(.5,'#fff6db');face.addColorStop(1,'#ffd889');
    for(let i=0;i<chars.length;i++){
     const xx=x+cw[i]/2;
     g.shadowBlur=6;g.shadowOffsetY=3;g.shadowColor='#041225ee';g.lineWidth=4;g.strokeStyle='#172033';g.strokeText(chars[i],xx,-1);
     g.shadowBlur=0;g.shadowOffsetY=0;g.shadowColor='transparent';g.fillStyle=face;g.fillText(chars[i],xx,-1);x+=cw[i]
    }
    for(let s of [-1,1]){
     g.save();g.scale(s,1);
     const gold=g.createLinearGradient(0,0,tw/2+85,0);gold.addColorStop(0,'#ffdd9a');gold.addColorStop(.52,'#ffe8ab');gold.addColorStop(1,'#ecc17c00');
     for(let y of [-31,30]){
      let h=y<0?18:7;
      line(h,y+1.6,tw/2+71,y+1.6,'#1b2e445e',2);line(h,y,tw/2+71,y,gold,1.6);
      sparkle(h,y,3.3,'#fff5cb')
     }
     let tx=tw/2+19;
     line(tx+6,0,tx+55,0,gold,1.7);
     sparkle(tx,0,5.7,'#fff1ae');g.restore()
    }
    sprout(0,-25,1.07,'#353124','#ffe4a4');sparkle(0,30,4.3,'#fff6cb');
    g.restore();g=prev;
   })
   for(let i=0;i<45;i++)leaves.push([random(),random(),random(),random(),random()])
  }
  function landBack(t){
   const f=ss(-1,7,t),dx=round(-22-94*ss(-2,3,t)+32*ss(3,7,t)),dy=-22-19*f;
   g.drawImage(land,dx,dy);
   const waterline=[649,640,561,553][N]+dy;
   for(let y=waterline;y<H+4;y+=3){
    const u=(y-waterline)/(H-waterline),x=dx+(sin(t*2+y*.22)*4+sin(t*2.4-y*.4)*4)*(.17+u*.85);
    g.drawImage(land,0,y-dy,1408,3.1,x,y,1408,3.1)
   }
   for(const [x,k,u,v,w] of bgwave){
    const a=fract(t*(.5+.28*u)+v);if(a>.53)continue;
    const y=waterline+k*(720-waterline);
    let b=sin(a*PI/.53);
    alpha(b*.69);dot(x+t*(.6+u*2),y+cos(t*2+w)*1.6,2+b*11*w,1.5,'#fffcdc');
    if(w<.2)sparkle(x+4+t*(.6+u*2),y,.7+b*4.4)
   }
   alpha(1);
   const falls=[[[1234,434,181,12],[1212,453,162,10]],[[250,340,247,11],[281,379,193,8],[586,397,191,12],[899,365,212,7],[844,407,170,9]],[[597,89,108,12],[1179,224,279,18],[1199,241,271,9]],[]][N];
   for(let [x,y,h,w] of falls){
    x+=dx;y+=dy;
    for(let i=0;i<30;i++){
     let p=fract(i*.718+t*(1.2+(i%4)*.08));
     alpha(sin(p*PI)*.33);dot(x+w*sin(i*593),y+h*p,1+i%2,2+i%11,'#eaffff')
    }
   }
   alpha(1);
   if(N===1){
    for(let i=0;i<27;i++){let u=fract(i*.136+.26*t);
     let x=[332,237,1154][i%3]+dx+120*sin(i*77+t*.26),y=375-301*u+dy;
     alpha(.9*sin(PI*u));glow(x,y,14,'#9dfbff',.53);sparkle(x,y,2.7+.9*sin(t*3+i))
    }alpha(1)
   }
   for(let i=0;i<5;i++){
    const x=1235-i*52-t*75,y=140+sin(i*4)*14-i*13+17*cos(t*.6+i*.8);
    bird(x,y,.93-.09*i,.3+.8*sin(i*43+t*4.6),true)
   }
  }
  function gangplank(x,y,length,s){
   if(!s)return;
   g.save();g.translate(x,y);
   const hyp=hypot(length,floorY-y);
   g.rotate(-Math.atan2(floorY-y,length)+1.37*(1-s));g.scale(.04+.96*s,1);
   g.translate(-hyp,0);
   const col='#47241e',n=5,l=hyp/n;
   for(let i=0;i<n;i++)for(let [w,c] of [[5.5,col],[3,'#cf9347'],[1,'#fff3bf']]){
    g.beginPath();g.moveTo(i*l,-34);g.quadraticCurveTo(i*l+l*.5,-19,i*l+l,-34);
    g.lineWidth=w;g.strokeStyle=c;g.stroke()
   }
   for(let i=0;i<=n;i++){
    let xx=i*l;rect(xx-4,-43,8,47,col);rect(xx-2.6,-41,5.2,41,'#a56231');
    rect(xx-2,-39,1.5,36,'#edbf65');rect(xx-5,-44,10,5,col);rect(xx-4,-43,8,2,'#ffc559');
    for(let j=0;j<3;j++)rect(xx-4,-37+j*2.4,8,1.25,'#ffe0a2')
   }
   rect(-2,-5,hyp+4,20,col);rect(-1,6,hyp+2,7,'#884928');rect(-1,7,hyp+2,2,'#d9893e');
   const unit=hyp/17;
   for(let i=0;i<17;i++){
    const x=i*unit;
    rect(x,-4,unit-.92,9,['#d38945','#ffb753','#e29a43'][i%3]);rect(x,-4,unit-1,2,'#ffe097');
    rect(x+2,-1,1.7,1.7,'#52341f');rect(x+unit-4,-1,1.7,1.7,'#58341b');rect(x,3,unit-1,2,'#a5551e')
   }
   g.restore()
  }
  let lastFoot=-1;
  function landShip(t){
   // Fixed deck and pier coordinates pin the animation to the same foot contacts as the game.
   const f=clamp((t+.56)/3.2),dx=round(459-1260*(1-f)**2.15);
   const width=814,height=407,base=floorY+4+(quiet?0:2.15*sin(2.6*t)+sin(t*3.3)),top=base-height,deck=top+312;
   const float=1-f;
   ellipse(dx+377,base,309,13,'#06275675');
   for(let i=0;i<28;i++){
    alpha(.36*(1-i/30));
    g.drawImage(boat,0,396-i*3,814,4,dx+3*sin(i*.85-t*5)+sin(t*2.1+i)*5,base-6+i*3,814,3.5)
   }
   alpha(1);g.drawImage(boat,dx,top,width,height);
   for(let i=0;i<152;i++){
    const u=fract(t*1.27+i*.576),x=dx+80+((i*113)%561);
    alpha((.3+.52*sin(PI*u)));dot(x-u*24,base-8+(i%7)+sin(t*2+i)*1.4,2+(i%9),1+i%2,['#9beaea','#f3ffff','#37c6d6'][i%3])
   }
   for(let i=0;i<96;i++){
    let u=fract(i*.177+t*(1.5+i%3*.23)),p=i%3!==0;
    alpha((1-u)*clamp(float*3));
    dot((p?dx+640:dx+111)-u*(157+(i%5)*19),base-6+(i%9)-sin(PI*u)*(9+i%13)*float,3+i%6,1+i%3,'#e8ffff')
   }
   alpha(1);
   g.drawImage(pier,-62,floorY,687,160.5);
   // A lashed end post caps the pier.
   g.save();g.translate(615,floorY);
   rect(-12,5,24,111,'#3e211a');rect(-10,8,20,109,'#7b3d22');rect(-7,7,6,110,'#a2562a');
   rect(6,11,2,102,'#4c261a');rect(-6,19,1.4,76,'#d78c4d');
   for(let j=0;j<4;j++){const y=31+j*4;
    line(-13,y,13,y+5,'#3f2018',6);line(-13,y,13,y+5,'#bc793b',4);line(-12,y-1,12,y+4,'#ffd68b',1.25)
   }
   ellipse(0,6,13,6,'#442412');ellipse(0,5,11,4,'#e4994c');ellipse(0,5,8,2.5,'#713a24',1);ellipse(0,5,4,1.2,'#824329',1);
   g.restore()
   const left=457,anchor=dx+254;
   const s=ss(2.39,3.29,t);
   gangplank(anchor,deck,anchor-left,s);
   const walk=clamp((t-3.52)/2.78);
   const xx=lerp(dx+446,291,walk);
   const feet=lerp(deck,floorY,clamp((anchor-xx)/(anchor-left)));
   const flip=t<2.48?1:-1;
   g.save();g.translate(round(xx),round(feet));g.scale(flip,1);
   ellipse(0,2,19,4,'#381e2275');
   const motion=StoryEvents.travelPose(dx+446-xx,walk>0&&walk<1,(t+2)*1000);
   drawActor(g,motion);
   if(motion.foot>=0&&motion.foot!==lastFoot)
    leafSound.play('fieldMovement',{kind:'step',side:motion.foot%2?1:-1,level:.88,floor:'wood'});
   lastFoot=motion.foot;
   g.restore()
  }
  function motes(t){
   const colors=[['#ffee91','#fff6d8','#ffe26c'],['#e3aaff','#f4d8ff','#daeafe'],['#9edb58','#6fc240','#e3f870'],['#e34a19','#ffae14','#ff721a']][N];
   g.save();
   for(let i=0;i<leaves.length;i++){
    const [a,b,c,d,e]=leaves[i];let u=fract(t*(.102+.045*a)+b),x=c*1610-180+108*sin(u*4.2+e*8)-186*u,y=-80+u*876+12*sin(t*3+e*3);
    if(y>495&&x>175&&x<971)continue;
    g.save();g.translate(x,y);g.rotate(d*TAU+2.5*cos(t*1.23+d*6));alpha(.48+.47*d);
    if(N===0||N===1&&i%2){sparkle(0,0,(1.65+d*2.9)*(1+.36*sin(4*t+a*51)),colors[i%3]);}
    else{
     const w=(2+4.75*d)*(.68+sin(t*3+a*5)*.29);
     g.scale(w,w);g.beginPath();g.moveTo(-1.3,0);g.quadraticCurveTo(-.23,-1,.96,0);g.quadraticCurveTo(.12,.86,-1.3,0);g.fillStyle=colors[i%3];g.fill();line(-1,0,.5,0,'#5d2a1b72',.11)
    }g.restore()
   }
   g.restore()
  }
  function arrival(t){
   // The ship moors on the right, and the traveler walks down to the left.
   landBack(quiet?0:t);
   g.save();
   const push=quiet?0:ss(2.6,6.76,t);
   g.translate(467,546);g.scale(1+push*.148,1+push*.148);g.translate(-467+94*push,-546);
   landShip(t);g.restore();
   if(!quiet)motes(t);
   const op=fade(1.52,2.34,6.08,6.8,t);
   if(op>0){
    alpha(op);g.drawImage(crest,260,round(22-10*op));alpha(1);
    if(t<3.42){const f=ss(1.98,3.31,t);alpha(sin(PI*f));glow(450+370*f,112,23,'#ffde7c',.7);sparkle(450+370*f,112,7);alpha(1)}
   }
  }
  function landingFrame(t){const old=g;g=layers.getContext('2d');arrival(t);g=old;return layers}

  function paint(t){
   g.resetTransform();alpha(1);
   rect(0,0,W,H,'#061823');
   if(t<mapTime+.42)voyage(t);
   if(t<.65){alpha(1-ss(0,.65,t));rect(0,0,W,H,'#05141f');alpha(1)}
   if(t>=mapTime-.4){
    const blend=ss(mapTime-.38,mapTime+.32,t);
    if(blend<1){g.save();g.globalAlpha=blend;g.drawImage(landingFrame(t-mapTime),0,0);g.restore()}
    else arrival(t-mapTime);
    const white=quiet?0:fade(-.45,-.05,-.05,.5,t-mapTime);if(white){alpha(white*.72);rect(0,0,W,H,'#fff7dc');alpha(1)}
    if(t>mapTime+landTime-.65){alpha(ss(landTime-.65,landTime-.05,t-mapTime));rect(0,0,W,H,'#05141f');alpha(1)}
   }
  }

  makeOcean();
  initLanding();
  const sounds=[[.42,'surf'],[mapTime*.52,'surf'],[mapTime-.32,'surf'],[mapTime+1.67,'bell'],
   [mapTime+2.39,'winch'],[mapTime+3.29,'land']];
  const music=soundtrack(assets,signal);
  let lastFrame=-1,nextSound=0;
  return function play(t){
   music(t);
   if(t>=mapTime+landTime)return true;
   const frame=floor(t*24);
   if(frame===lastFrame)return false;
   lastFrame=frame;
   while(nextSound<sounds.length&&sounds[nextSound][0]<=t){
    const [,kind,side=1]=sounds[nextSound++];
    leafSound.play('fieldMovement',{kind,side,level:.88,floor:'wood'});
   }
   g.save();
   try{paint(t)}finally{g.restore()}
   return false;
  };
 }
 return Object.freeze({silenceField,prepare,create});
})();
