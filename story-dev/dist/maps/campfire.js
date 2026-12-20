'use strict';
// The camp owns artwork and sound. The existing counter, ledger and story
// own the interaction area, stock, purchases, travel and Leon's dialogue.
const Campfire=(()=>{
 const {sin,cos,PI,min,max,abs,floor,round}=Math,frac=x=>x-floor(x);
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const root='assets/story/campfire/';
 const ambience=WindForest.makeAmbience(root+'hearth.ogg',.28,20);
 let art,halo,shade;
 function images(){
  return art??=['lake','provisions','flame'].map(id=>{
   const img=new Image();img.src=root+id+'.webp';return img;
  });
 }
 function glow(g,x,y,rx,ry,a){
  if(!halo){
   halo=g.createRadialGradient(0,0,0,0,0,1);
   halo.addColorStop(0,'#fff2ac');halo.addColorStop(.25,'#ffad42bb');
   halo.addColorStop(.62,'#ff6a1659');halo.addColorStop(1,'#fc460000');
  }
  g.save();g.translate(x,y);g.scale(rx,ry);g.globalAlpha=a;
  g.globalCompositeOperation='screen';g.fillStyle=halo;g.fillRect(-1,-1,2,2);g.restore();
 }
 function oval(g,x,y,w,h,color){
  g.fillStyle=color;g.beginPath();g.ellipse(x,y,w,h,0,0,PI*2);g.fill();
 }
 function lake(g,t,view,width){
  const far=round(view*.68);
  g.drawImage(art[0],far,0,width,550,0,0,width,550);
  g.drawImage(art[0],view,550,width,170,0,550,width,170);
  if(!shade){
   shade=g.createLinearGradient(0,397,0,720);
   shade.addColorStop(0,'#13133f00');shade.addColorStop(.5,'#13153765');shade.addColorStop(1,'#0b07245c');
  }
  g.fillStyle=shade;g.fillRect(0,397,width,323);
  g.save();g.translate(-far,0);
  // The tent and far-shore camp lights drift with the shore, not the player.
  glow(g,266,354,73,81,.46+.1*cos(4*t));
  for(const x of [490,501,552,683,712,933,948,965,1008]){
   glow(g,x,319+sin(x)*3,12,12,.48+.23*sin(3*t+x));
  }
  for(let i=0;i<68;i++){
   const a=frac(t*(.25+.02*(i%7))+i*.41),x=round(478+i*107%489+a*13);
   const y=round(339+(i*23%54)+a*2);
   g.globalAlpha=.64*sin(PI*a);g.fillStyle=x>741&&x<825?'#ffd58e':i%3?'#ffc0ac':'#afbbfe';
   g.fillRect(x,y,2+round(sin(PI*a)*(i%10)),i%6?1:2);
  }
  for(let i=0;i<28;i++){
   const x=407+(i*197%477),y=17+i*37%147;
   g.globalAlpha=.92*(.5+.5*cos(1.9*t+i*3.7))**3;g.fillStyle='#ffface';
   g.fillRect(x-2,y,5,1);g.fillRect(x,y-2,1,5);
  }
  g.restore();
 }
 // Suspended lights sit on the sagging rope. Separate angular velocities
 // keep the lamps from moving in unison as the breeze crosses the camp.
 function cord(g,t,ax,ay,bx,by,sag,hangers){
  function height(u){return ay+(by-ay)*u+4*u*(1-u)*sag}
  g.save();g.lineWidth=3;g.strokeStyle='#2a1a22';g.beginPath();g.moveTo(ax,ay);
  g.quadraticCurveTo((ax+bx)/2,(ay+by)/2+2*sag,bx,by);g.stroke();
  for(const [i,u] of hangers.entries()){
   const x=ax+u*(bx-ax),y=height(u),len=9+12*(i%2),w=i%2?29:24;
   g.save();g.translate(x,y);g.rotate(.069*sin(1.9*t-x*.011)+.032*cos(3.41*t+i));
   g.fillStyle='#41242a';g.fillRect(-1,-2,3,len+4);
   g.drawImage(art[1],222,2,64,111,-w*.5,len-5,w,w*1.735);
   glow(g,0,len+w*.97,51,54,.63+.1*sin(t*4+i));g.restore();
  }
  g.restore();
 }
 function fire(g,t){
  const x=610,y=555,f=.48+.19*sin(t*6.1)+.11*cos(t*11.3)+.075*cos(t*18.7);
  oval(g,x,y-3,98,11,'#1c0b2599');
  glow(g,x,549,235,67,.5+f*.31);glow(g,x,465,164,165,.36+f*.45);
  g.drawImage(art[1],2,2,216,102,x-94,y-89,188,89);
  // A second, smaller plume behind the hot core lifts off the rear log.
  const k=floor(t*20)%48,back=(k+19)%48;
  g.drawImage(art[2],back%8*80,floor(back/8)*80,80,80,x-86,y-165,128,117);
  g.drawImage(art[2],k%8*80,floor(k/8)*80,80,80,x-90,y-210,180,180);
  glow(g,x,504,94,79,.25+.24*f);
  g.save();
  for(let i=0;i<32;i++){
   const u=frac(i*.68+t*(.46+i%6*.039));
   const dx=sin(i*2.4)*41+u*(29+sin(2*t+i)*21)+9*sin(7*u+i);
   const dy=40+u*(85+i%6*20);
   g.globalAlpha=min(1,u*7,3-3*u);
   g.fillStyle=u<.28?'#fff99d':u<.64?'#ffc34c':'#ff7b28';
   g.fillRect(round(x+dx),round(y-dy),2,i%3?3:5);
  }
  g.restore();
 }
 function supplies(g,t){
  oval(g,106,548,60,6,'#180f2370');
  g.drawImage(art[1],398,2,106,96,47,446,118,106);
  oval(g,386,546,46,6,'#17102882');
  g.drawImage(art[1],290,2,104,96,340,466,92,85);
  g.save();
  for(let i=0;i<12;i++){
   const u=frac(i/12+t*.53);
   g.globalAlpha=.26*sin(u*PI);
   oval(g,round(405+6*sin(7*u+t)+u*7),round(504-u*55),2+u*4,3+u*5,'#ffeacd');
  }
  g.restore();
 }
 function evening(g,t,view,width){
  g.save();
  for(let i=0;i<45;i++){
   const a=t*(.55+.07*(i%4))+i*7.7,x=round(30+i*137%1350+sin(a)*38+8*sin(a*2.4));
   if(x<view-12||x>view+width+12)continue;
   const y=round(313+i*41%219+cos(a*1.3)*15+10*sin(a*2.7));
   const v=.5+.5*cos(2.6*a);
   if(v<.14)continue;
   g.globalAlpha=v*.27;g.fillStyle='#caff48';g.fillRect(x-4,y-4,9,9);
   g.globalAlpha=v;g.fillStyle='#f5ff85';g.fillRect(x-1,y-1,3,3);
   g.fillStyle='#fffed6';g.fillRect(x,y,2,1);
  }
  // A few pink petals drift out of the portal arch.
  for(let i=0;i<13;i++){
   const u=frac(i*.57+t*(.087+.004*(i%5))),x=1222+i*107%151-106*u+27*sin(u*9+i);
   if(x>view+width+10)continue;
   g.save();g.globalAlpha=min(1,7*u,6-6*u);
   g.translate(round(x),round(236+301*u+13*cos(u*19+i)));g.rotate(t*2+i);
   g.fillStyle='#d4799d';g.fillRect(-3,-1,6,3);g.fillStyle='#ffd3d3';g.fillRect(-2,-2,4,2);g.restore();
  }
  g.restore();
 }
 function forShop(shop,player){
  const {sign,portalHeight,shadow}=WindForest;
  let greeting,inside,facing;
  function enter(){greeting=-Infinity;inside=false;facing=1}
  enter();
  function merchant(g,p,t){
   const x=shop.x-66,y=shop.y,dist=abs(shop.x-p.x);
   if(typeof StoryActors!=='undefined')StoryActors.markNpc(x,'타라');
   // Trigger before reaching the counter. Stepping around the interaction
   // boundary does not restart the greeting. Re-entry resets the latch.
   if(!inside&&dist<256){inside=true;greeting=t}
   else if(dist>330)inside=false;
   if(p.x<x-38)facing=1;
   if(p.x>x+38)facing=-1;
   const dt=t-greeting,u=frac(t/3.76);
   const idle=u<.48?0:u<.73?1:u<.76?2:0;
   const k=reduced.matches?0:dt<.14?3:dt<.31?4:dt<.49?5:dt<.65?4:dt<.84?5:dt<1.04?4:dt<1.17?3:idle;
   g.save();oval(g,x,y,24,4,'#29172694');g.translate(x,y);g.scale(facing,1);
   g.drawImage(art[1],k%3*120,116+floor(k/3)*144,120,144,-60,-134,120,144);
   g.restore();
  }
  function draw(g,view,width,clock){
   if(images().some(img=>!img.naturalWidth))return false;
   const t=reduced.matches?0:clock,p=player();
   g.save();g.imageSmoothingEnabled=false;
   lake(g,t,view,width);g.translate(-view,0);
   cord(g,t,26,61,547,47,104,[.16,.37,.58,.8]);
   cord(g,t,966,58,1392,62,91,[.14,.41,.65,.86]);
   supplies(g,t);fire(g,t);
   // The shared tent is already in StoryField.images. Draw it once, then
   // the traveller. Both remain behind the player and the travel portal.
   StoryField.drawShop(g,shop,p,view,width,t);
   merchant(g,p,t);evening(g,t,view,width);
   g.restore();return true;
  }
  // No normal encounters here. F8 practice keeps the stock slime renderer.
  return Object.freeze({images,enter,draw,shadow,sign,portalHeight,slime:()=>false,burst(){},place:()=>null});
 }
 return Object.freeze({forShop,ambience});
})();
