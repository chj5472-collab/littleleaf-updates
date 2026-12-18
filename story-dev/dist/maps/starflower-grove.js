'use strict';
// The story owns the five pickups and the alarm. Derive the garden from
// that state, including when a save resumes between two flowers.
const StarflowerGrove=(()=>{
 const {sin,cos,abs,min,max,round,floor,PI}=Math;
 const fraction=v=>v-floor(v);
 const ground=574;
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 let textures,lastState,lastTime=0,lastCount=0,petals=[];
 function images(){
  if(!textures)textures=['grove','botany','boughs','canopy'].map(name=>{
   const img=new Image();
   img.src=name==='boughs'?'assets/story/wind-forest/boughs.webp':'assets/story/starflower/'+name+'.webp';
   return img;
  });
  return textures;
 }
 const alarm=a=>a?.id==='alarm'||a?.id==='farewell';
 function picked(a){
  if(a?.id==='flower')return min(5,max(0,a.count||0));
  return alarm(a)||a?.history?.flower||a?.items?.includes('별꽃')?5:0;
 }
 function dab(g,x,y,w,h,color){
  g.fillStyle=color;g.fillRect(round(x),round(y),w,h);
 }
 function gleam(g,x,y,s){
  const r=round(s);
  if(r<1)return;
  dab(g,x-r,y-1,2*r,2,'#fff8c2');dab(g,x-1,y-r,2,2*r,'#fffbd4');
  dab(g,x-2,y-2,4,4,'#ffffff');
 }
 function haze(g,x,y,r,color){
  const glow=g.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,color);glow.addColorStop(1,'rgba(255,230,110,0)');
  g.fillStyle=glow;g.fillRect(x-r,y-r,r*2,r*2);
 }
 // The two falls spill over different lips. Accelerate the streaks, scatter
 // spray on impact, then let the reflected streaks travel across the pool.
 const falls=[[782,309,27,14,45],[834,367,42,13,76],[786,381,9,10,39]];
 function stream(g,t){
  g.save();
  for(const [x,y,w,drift,h] of falls){
   for(let j=0;j<w;j+=2){
    const u=fraction(t*(1.32+j%7*.055)+j*.319);
    const px=x+j+drift*(1-(1-u)**2)+sin(11*u+j)*1.3;
    const py=y+(h-10)*u*u;
    g.globalAlpha=.32+.25*sin(7*j+t*2.6);
    dab(g,px,py,2,round(3+u*8),j%3?'#e4fcff':'#5dcff4');
    if(u<.5)dab(g,px-1,py-2,2,4,'#fffef4');
   }
   for(let j=0;j<17;j++){
    const u=fraction(t*1.8+j*.242);
    const dx=(j%2?-1:1)*(w*.31+u*(12+j%5*3));
    g.globalAlpha=(1-u)*.88;
    dab(g,x+drift+w*.5+dx,y+h-4*u*(1-u)*(6+j%7)+u*6,2,2,'#fff');
   }
  }
  for(let j=0;j<85;j++){
   const u=fraction(j*.619+t*(.24+j%4*.065));
   const y=451+(j*19)%68;
   const x=820+(j*71)%367+(u-.5)*31;
   if(y>493&&(x<888||x>1158))continue;
   g.globalAlpha=.55*sin(PI*u);
   dab(g,x,y+sin(t*2+j),4+j%15,1+j%2,x>947?'#fff8b8':'#aefbff');
  }
  for(let j=0;j<14;j++){
   g.globalAlpha=.92;
   gleam(g,852+j*23,457+(j*19)%42,5*max(0,sin(2.5*t+5*j))**9);
  }
  g.restore();
 }
 function light(g,t,view,width,quiet){
  g.save();
  if(quiet){
   g.globalCompositeOperation='screen';
   for(const [x,y] of [[907,323],[1004,231],[1148,95]]){
    g.globalAlpha=.18+.08*sin(t*1.17+x);
    haze(g,x,y,143,'#ffe580');
   }
   g.globalCompositeOperation='source-over';
   for(let j=0;j<76;j++){
    const u=fraction(.693*j+t*(.046+.009*(j%5)));
    const x=(j*331)%1920+12*sin(6*u+j)-view*.052;
    if(x<view||x>view+width)continue;
    const y=529-u*(180+(j*23)%300);
    g.globalAlpha=sin(u*PI)*(.68+.28*sin(t*2+j));
    dab(g,x-2,y-2,7,7,'#fff49d50');dab(g,x,y,j%3?2:3,3,'#fff9bd');
   }
  }
  for(let j=0;j<16;j++){
   const u=fraction(j*.734+t*(.044+.005*(j%7)));
   const x=j*131-75+u*106+sin(13*u+j)*36;
   if(x<view-15||x>view+width+15)continue;
   g.save();
   g.globalAlpha=min(1,7*u,5*(1-u));
   g.translate(round(x),round(66+u*486+cos(j+13*u)*13));
   g.rotate(.4+1.35*sin(j*5+u*18));
   g.scale(1,.23+.77*abs(cos(17*u)));
   dab(g,-6,0,12,3,'#695616');dab(g,-4,-2,10,4,j%2?'#a2c431':'#efb13c');
   dab(g,-1,-3,6,2,'#fff179');dab(g,-7,1,6,1,'#fce16b');g.restore();
  }
  g.restore();
 }
 // Each wing turns around the thorax while the body follows its own path.
 const flights=[[308,413,91,1.2],[678,371,96,.88],[1187,342,105,1.15],[1611,429,89,1]];
 function butterflies(g,t,view,width){
  for(const [x,y,r,s] of flights){
   const u=t*s+x,dx=x+r*sin(u*.77)+19*sin(u*1.78);
   if(dx<view-22||dx>view+width+22)continue;
   const dy=y+sin(u*1.36)*42+cos(u*3.4)*10;
   const flap=.17+.83*(.5+.5*sin(20*u+.85*sin(6*u)));
   g.save();g.translate(round(dx),round(dy));g.rotate(.66*cos(u*.77));
   g.scale(s,s);
   for(const side of [-1,1]){
    g.save();g.scale(side,1);g.transform(flap,-.42*(1-flap),0,1,0,0);
    g.drawImage(textures[1],54,100,44,65,1,-9,13,19);g.restore();
   }
   g.drawImage(textures[1],46,100,8,65,-1,-9,2,19);
   g.restore();
  }
 }
 function bloom(g,d){
  g.drawImage(textures[1],2,2,96,94,-d/2,-d/2,d,d);
 }
 function patch(g,i,t,cut,lit){
  const [x,y]=Story.flowerPath[i],swing=sin(t*1.8+i)*2.4+sin(t*3+i*.7);
  g.save();g.translate(x,y-4);
  g.fillStyle='#63441b70';g.beginPath();g.ellipse(0,0,31,4,0,0,PI*2);g.fill();
  const h=52+(i%3)*5;
  if(!cut){
   g.save();g.transform(1,0,-swing/h,1,0,0);
   dab(g,-3,-h,6,h,'#234926');dab(g,-1,-h,3,h,'#adce43');g.restore();
  }else{
   dab(g,-2,-18,4,17,'#38722b');dab(g,-1,-19,3,3,'#d7ec77');
  }
  const w=(cut?41:55)+i%3*3,hLeaf=round(w*(cut?.49:.6));
  g.save();g.rotate(.075*sin(i*5+t*1.6));
  g.drawImage(textures[1],104,2,112,78,-round(w/2),2-hLeaf,w,hLeaf);g.restore();
  if(!cut){
   g.translate(swing,-h);g.rotate(.12*sin(i*45)+.018*swing);
   if(lit)haze(g,0,0,53+6*sin(t*3),'#fff28ceb');
   bloom(g,(i===2?52:46)+(lit?9:0));
   if(lit)for(let j=0;j<6;j++){
    const u=j*PI/3+.54*t;
    gleam(g,34*cos(u),32*sin(u),4+3*sin(j*4+t*4));
   }
  }
  g.restore();
 }
 function garden(g,t,a,view,width,reduced){
  const n=picked(a),active=a?.id==='flower'&&a.status==='active';
  if(lastState!==a||n<lastCount||t-lastTime>1.5||t<lastTime)petals=[];
  else if(active&&n===lastCount+1){
   if(!reduced)petals.push({i:a.flowers?.[n-1]??n-1,start:t});
   chime(n);
  }
  lastState=a;lastTime=t;lastCount=n;
  const clock=reduced?0:t;
  for(let i=0;i<Story.flowerPath.length;i++){
   if(Story.flowerPath[i][0]<view-58||Story.flowerPath[i][0]>view+width+58)continue;
   const cut=a?.id==='flower'&&a.flowers?a.flowers.includes(i):i<n;
   patch(g,i,clock,cut,active&&!cut);
  }
  for(let k=petals.length-1;k>=0;k--){
   const {i,start}=petals[k],u=(t-start)/.78;
   if(u>=1||reduced){petals.splice(k,1);continue}
   g.save();g.translate(Story.flowerPath[i][0],Story.flowerPath[i][1]-56);
   g.globalAlpha=min(1,3*(1-u));
   for(let j=0;j<10;j++){
    const angle=2*PI*j/10;
    gleam(g,cos(angle)*u*65,sin(angle)*u*57-u*84,5*(1-u));
   }
   g.translate(28*sin(PI*u),-179*u+71*u*u);
   g.rotate(.42*sin(PI*u));bloom(g,48-28*u);g.restore();
  }
  if(active&&n===5&&view+width>950){
   const u=reduced||!petals.length?1:min(1,(t-petals[petals.length-1].start)/.78);
   g.save();g.translate(1000,ground-74+sin(clock*2)*3);
   g.globalAlpha=max(0,2*u-1);
   haze(g,0,0,54,'#ffef89db');
   g.drawImage(textures[1],104,100,160,89,-39,-22,78,44);
   gleam(g,29,-9,5+3*sin(clock*3));g.restore();
  }
 }
 // Follow landings, leaving room above the player for the next jump.
 let offset=0,previous=null,goal=0,edge;
 const lift=()=>round(offset);
 function enter(){previous=null;offset=goal=0;petals=[];lastState=null}
 function follow(t){
  const y=p.y;
  const dt=previous==null?0:min(.08,max(0,t-previous));
  if(!p.vy||previous==null)goal=390-y;
  else goal=max(244-y,min(518-y,goal));
  goal=max(0,min(920,goal));
  offset=previous==null?goal:offset+(goal-offset)*(1-Math.exp(-10*dt));
  offset=min(920,max(0,184-y,min(596-y,offset)));
  previous=t;
 }
 function backdrop(g,view,width,dy){
  // Only the top strip of the lower plate needs a feathered edge.
  if(!edge&&typeof document!=='undefined'){
   edge=document.createElement('canvas');edge.width=1930;edge.height=96;
   const c=edge.getContext('2d'),fade=c.createLinearGradient(0,0,0,96);
   c.drawImage(textures[0],0,0);
   fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
   c.globalCompositeOperation='destination-in';c.fillStyle=fade;c.fillRect(0,0,1930,96);
  }
  g.drawImage(textures[3],-round(view*.55)-round((1930-width)*.225),round(-735+dy*.78),1930,965);
  if(dy>=720)return;
  if(edge)g.drawImage(edge,view,0,width,96,0,dy,width,96);
  const top=edge?96:0;
  g.drawImage(textures[0],view,top,width,720-top,0,dy+top,width,720-top);
 }
 function draw(g,view,width,t,a){
  if(images().some(img=>!img.naturalWidth))return false;
  const reduced=!!reduce.matches,clock=reduced?0:t;
  g.save();g.imageSmoothingEnabled=false;
  follow(t);
  const dy=lift();
  backdrop(g,view,width,dy);
  g.translate(-view,dy);
  if(dy<430)stream(g,clock);
  g.save();g.translate(0,-round(dy*.87));light(g,clock,view,width,!alarm(a));g.restore();
  g.imageSmoothingEnabled=true;
  if(!alarm(a)&&dy<510)butterflies(g,clock,view,width);
  g.imageSmoothingEnabled=false;
  for(const {x,y,w} of MAPS[p.map].platforms)if(x+w>=view&&x<=view+width&&y+dy>-65&&y+dy<740)
   if(w>310)g.drawImage(textures[2],2,2,308,63,x-2,y-18,w+4,63);
   else g.drawImage(textures[2],318,2,308,54,x-2,y-13,w+4,54);
  g.imageSmoothingEnabled=true;
  garden(g,t,a,view,width,reduced);
  g.restore();return true;
 }
 function shadow(g,p,y,ledges){
  for(const b of ledges)if(p.x>b.x-12&&p.x<b.x+b.w+12&&p.y<=b.y+.1)y=min(y,b.y);
  g.save();g.globalAlpha=1/(1+max(0,y-p.y)/64);
  g.fillStyle='#54270978';g.beginPath();g.ellipse(p.x,y,24,4,0,0,PI*2);g.fill();g.restore();
 }
 function label(g,x,y,w,h){
  g.beginPath();g.roundRect(x-w/2,y,w,h,8);g.fillStyle='#152d30e8';g.fill();
 }
 function mark(g,x,y,t){
  g.save();g.translate(x,y-81+(reduce.matches?0:3*sin(t*3)));
  label(g,0,-17,63,28);
  g.fillStyle='#fff3b3';g.font='bold 16px system-ui';g.textAlign='center';g.fillText('별꽃',0,3);
  for(let i=0;i<5;i++)dab(g,-10+i*2,15+2*i,20-i*4,2,'#ffdc50');
  g.restore();
 }
 function sign(g,x,playerX){
  const near=abs(x-playerX)<140;
  g.save();label(g,x,near?399:422,196,near?53:30);g.restore();
 }
 // Share the client's effects bus. A delayed decode can fill the cache,
 // but only the next tick on this map is allowed to start a source.
 let brook,loading,retryAt=0,streamNode,level;
 function ambience(ac,fx,wanted,x){
  if(!wanted){
   if(streamNode){
    level.gain.setTargetAtTime(0,ac.currentTime,.028);
    streamNode.stop(ac.currentTime+.16);streamNode=null;level=null;
   }
   return;
  }
  if(!brook){
   if(!loading&&ac.currentTime>=retryAt){
    loading=fetch('assets/story/starflower/brook.ogg')
     .then(r=>{if(!r.ok)throw Error('Brook unavailable');return r.arrayBuffer()})
     .then(data=>ac.decodeAudioData(data)).then(b=>{brook=b})
     .catch(()=>{retryAt=ac.currentTime+8}).finally(()=>{loading=null});
   }
   return;
  }
  if(!streamNode){
   streamNode=ac.createBufferSource();streamNode.buffer=brook;streamNode.loop=true;
   level=ac.createGain();level.gain.value=0;
   streamNode.connect(level);level.connect(fx);streamNode.start();
  }
  level.gain.setTargetAtTime(.035+.31/(1+((x-855)/334)**2),ac.currentTime,.14);
 }
 function chime(n){
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus();
  if(!bus||document.hidden||bus.ac.state!=='running')return;
  const {ac,out}=bus,now=ac.currentTime;
  const pitch=[587.33,659.26,739.99,880,1174.66][n-1];
  for(const harmonic of [1,2.005]){
   const tone=ac.createOscillator(),v=ac.createGain();
   tone.frequency.value=pitch*harmonic;
   v.gain.setValueAtTime(0,now);
   v.gain.linearRampToValueAtTime(.04/(harmonic**2),now+.012);
   v.gain.exponentialRampToValueAtTime(.0001,now+.74/harmonic);
   tone.connect(v);v.connect(out);tone.start(now);tone.stop(now+.78);
  }
 }
 return Object.freeze({images,picked,draw,mark,shadow,sign,ambience,enter,lift});
})();
