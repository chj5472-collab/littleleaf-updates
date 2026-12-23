'use strict';
// Only the live first promotion starts this clock. No save or equipment changes.
window.LionOath=(()=>{
 const path='assets/story/caldeon/lion-oath';
 const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 let sheet,buffer,loading,active,layer;
 function prepare(){
  if(!sheet){
   sheet=new Image();sheet.decoding='async';sheet.src=path+'.webp';
   sheet.decode?.().catch(()=>{});
  }
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
  if(!bus||buffer||loading)return;
  loading=fetch(path+'.ogg').then(r=>{
   if(!r.ok)throw Error('Lion audio');
   return r.arrayBuffer();
  }).then(bytes=>bus.ac.decodeAudioData(bytes)).then(sound=>{buffer=sound})
    .catch(()=>{}).finally(()=>{loading=null});
 }
 function stop(){
  if(!active)return;
  active.voice?.stop();active=null;layer=null;
 }
 function play(event){
  if(active!==event||!buffer||document.hidden)return;
  const bus=leafSound.storyBus?.();
  if(!bus?.out||bus.ac.state!=='running')return;
  const offset=Math.max(0,(performance.now()-event.start)/1000);
  if(offset>1.18)return;
  const voice=bus.ac.createBufferSource(),gain=bus.ac.createGain();
  gain.gain.value=.65;voice.buffer=buffer;
  voice.connect(gain);gain.connect(bus.out);
  voice.onended=()=>{voice.disconnect();gain.disconnect();event.voice=null};
  event.voice=voice;voice.start(0,offset);
 }
 function draw(ctx,start,elapsed){
  if(elapsed>=3.8){stop();return}
  if(active?.start!==start){
   stop();prepare();
   layer=document.createElement('canvas');layer.width=640;layer.height=360;
   const event=active={start,frame:-1};
   if(buffer)play(event);else loading?.then(()=>play(event));
  }
  const frame=Math.floor(elapsed*30);
  if(active.frame!==frame||active.loaded!==sheet.naturalWidth){
   active.frame=frame;active.loaded=sheet.naturalWidth;
   paint(layer.getContext('2d'),frame/30);
  }
  const left=StoryCamera.left(),top=-StoryCamera.lift(),age=elapsed-1.17;
  const kick=!quiet&&age>=0?Math.exp(-age*10):0;
  const scale=Math.min(1.48,Math.max(.65,(p.y-top-40)/295));
  const x=Math.round(p.x-320*scale+kick*7*Math.sin(age*80));
  const y=Math.round(p.y-295*scale+kick*10*Math.cos(age*101));
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.fillStyle='rgba(9,13,42,'+(.56*sm(elapsed/.4)*(1-sm((elapsed-2.45)/1.28)))+')';
  ctx.fillRect(left-16,top-16,W+32,H+32);
  ctx.drawImage(layer,x,y,Math.round(640*scale),Math.round(360*scale));
  if(!quiet&&age>=0&&age<.26){
   ctx.fillStyle='rgba(255,251,205,'+.45*(1-age/.26)**2+')';
   ctx.fillRect(left-16,top-16,W+32,H+32);
  }
  ctx.restore();
 }
 const X=320,Y=295,pi=Math.PI,{sin,cos,round:R}=Math;
 const clamp=x=>Math.max(0,Math.min(1,x)),sm=x=>(x=clamp(x),x*x*(3-2*x)),fr=x=>x-Math.floor(x);
 const gold=['#ff8917','#ffbf29','#ffec7a','#fffed2'],pal=gold;
 function paint(g,t){
  g.clearRect(0,0,640,360);g.save();g.imageSmoothingEnabled=false;
  function rect(x,y,a,b,color){g.fillStyle=color;g.fillRect(R(x),R(y),R(a),R(b))}
  function ray(x,y,x1,y1,k,col){let q=Math.max(1,Math.ceil(Math.max(Math.abs(x1-x),Math.abs(y1-y))));for(let i=0;i<=q;i++)rect(x+(x1-x)*i/q-k/2,y+(y1-y)*i/q-k/2,k,k,col)}
  function glow(x,y,r,col){let q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,col);q.addColorStop(1,'transparent');rect(x-r,y-r,2*r,2*r,q)}
  function star(x,y,r,col){if(r<1)return;let a=Math.ceil(r*.3);rect(x-r,y-a/2,r*2,a,col);rect(x-a/2,y-r,a,2*r,col);rect(x-a,y-a,2*a,2*a,'#ffffef')}
  function loop(x,y,r,z,k,col,turn=0,parts=0){for(let j=0;j<r*7;j++){let a=j/(r*7)*2*pi;if(parts&&fr((a+turn)*parts/2/pi)>.78)continue;rect(x+cos(a)*r,y+sin(a)*r*z,k,k,col)}}
  function wreath(t){
   for(let d of [-1,1]){
   let prev=[X+d*20,Y-4];
   for(let j=0;j<90;j++){
   let u=j/90,f=sm((t-.27-u*.76)*6);if(!f)break;
   let x=X+d*(20+121*sin(u*1.72)),y=Y-4-132*(1-cos(u*1.54));
   ray(...prev,x,y,2,gold[2]);prev=[x,y];
   if(j%9===4)for(let v of [-1,1]){
   let a=1.55*u+.14+v*.78,dx=d*cos(a),dy=-sin(a);
   for(let m=0;m<20*f;m++){let q=Math.ceil(3.4*sin(pi*m/(20*f)));
   ray(x+m*dx+dy*q,y+m*dy-dx*q,x+m*dx-dy*q,y+m*dy+dx*q,1.7,m<7?gold[0]:gold[1]);rect(x+m*dx,y+m*dy,2,2,gold[3])}
   }
   }}
  }
  let b=t-1.17,p=sm(t/.8),fade=1-sm((t-2.29)/.65),jolt=!quiet&&b>=0?Math.exp(-b*10):0,charge=sm(t/.4)*fade;
  g.save();g.globalAlpha=charge;
  glow(X,Y-63,193,'#ff903294');glow(X,Y,97,pal[2]);
  let r=140*sm(t/.81)+9*jolt;
  if(r>1){
  loop(X,Y,r,.16,2,pal[1]);loop(X,Y,r-7,.16,2,pal[3],t,8);loop(X,Y,r*.75,.16,2,pal[2],-t*.7,5);
  for(let j=0;j<12;j++){let a=pi*j/6+t*.75,x=X+cos(a)*r,y=Y+sin(a)*r*.16;star(x,y,3+2*sin(j+t*5),pal[2])}
  }
  wreath(t);
  let a=sm((t-.32)/.57);
   {const pose=t<.82?0:t<.95?1:t<1.07?2:t<1.18?3:t<1.31?4:t<1.62?5:t<1.8?6:t<2?7:t<2.19?8:1;
   g.globalAlpha=a*fade;let y=R(14+38*(1-a)+sin(t*4)*3);
   glow(327,108,147,'#ffac209f');if(sheet.naturalWidth)g.drawImage(sheet,(pose%3)*384+2,Math.floor(pose/3)*256+2,380,252,139,y,354,235);
   if(!quiet&&b>0&&b<.68){g.globalAlpha=(1-b/.68)*.8;for(let k=0;k<3;k++){let q=b*235-28*k;if(q<0)continue;for(let l=-70;l<=70;l++){let a=l/94;rect(436+q*cos(a),86+q*sin(a),2,2,pal[2])}}}
  }
  g.globalAlpha=charge;
  for(let j=0;j<94;j++){
   let f=fr(t*(.47+.18*sin(j))+j*.619),x=X+Math.sign(sin(j*172))*((25+fr(j*.371)*182)*p)*(.84+.16*sin(t*4+j)),y=Y-f*286;
   let e=sin(f*pi);g.globalAlpha=e*charge;
   
   if(j%3===0)star(x,y,e*(5+2*sin(t*6+j)),j%2?gold[2]:pal[2]);
   else rect(x,y,3,3,pal[j%4])
  }
  if(b>=0){
   let u=clamp(b/.86);g.globalAlpha=(1-u)*fade;
   loop(X,Y,235*Math.sqrt(u),.18,3,pal[3]);loop(X,Y,266*Math.sqrt(u),.17,2,pal[1],t,12);
   for(let j=0;j<54;j++){
   let d=j%2?1:-1,V=fr(fr(sin(j*78.531)*718.231)),x=X+d*(27+Math.sqrt(u)*(54+V*198)),y=Y-((fr(sin(j*12.37)*883.17))*152+30)*4*u*(1-u)+sin(j*73)*13;
   star(x,y,(1-u)*6,pal[2])
   }
  }
  g.restore();
  let label=sm((t-2.47)/.34)*(1-sm((t-3.49)/.31));if(label>0){
   g.globalAlpha=label;let y=R(68-7*label);g.font='bold 23px "Noto Serif CJK KR"';g.textAlign='center';g.lineWidth=4;g.strokeStyle='#171b2f';g.strokeText('1차 전직 완료',X,y);g.fillStyle='#fff2c3';g.fillText('1차 전직 완료',X,y);for(let d of [-1,1]){ray(X+88*d,y-9,X+122*d,y-9,1,pal[2]);star(X+128*d,y-9,5,pal[2])}
  }
  g.restore();
 }
 return Object.freeze({prepare,draw,stop});
})();
