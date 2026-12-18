'use strict';
// Art follows the disposable character selected by StoryTrial. No saved
// character references, key handlers, damage or quest state in this layer.
const SkyTrial=(()=>{
 const {sin,cos,PI,abs,min,max,round,floor}=Math;
 const frac=x=>x-floor(x),colors=['#ff6744','#ce75ff','#1ce7b4','#ffb837','#ff88bd'];
 const jobs=['warrior','mage','archer','fighter'],stones=[144,373,918,1150];
 const root='assets/story/sky-trial/';
 const ambience=WindForest.makeAmbience(root+'wind.ogg',.22,24);
 const reduce=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const lights=[];
 let spirits,shade,portalShade,selected,changed;
 const scenes={};
 function texture(name){
  const image=new Image();image.src=root+name+'.webp';return image;
 }
 function scene(name){
  if(name==='ridge'&&!scenes.ridge&&typeof StoryMotionArt!=='undefined')StoryMotionArt.prepareActor('레온');
  return scenes[name]??=[texture(name),spirits??=texture('spirits')];
 }
 function images(){return scene('terrace')}
 function enter(){selected=-1;changed=-Infinity}
 enter();
 function glow(g,i,x,y,w,h,alpha){
  if(!lights[i]){
   const a=g.createRadialGradient(0,0,0,0,0,1);
   a.addColorStop(0,'#fffde2');a.addColorStop(.19,colors[i]);a.addColorStop(.58,colors[i]+'77');a.addColorStop(1,colors[i]+'00');
   lights[i]=a;
  }
  g.save();g.translate(x,y);g.scale(w,h);g.fillStyle=lights[i];
  g.globalCompositeOperation='screen';g.globalAlpha=alpha;g.fillRect(-1,-1,2,2);g.restore();
 }
 function wheel(g,i,x,y,width,height,angle,opacity){
  g.save();g.translate(x,y);g.scale(width/240,height/240);g.rotate(angle);
  g.globalAlpha=opacity;g.imageSmoothingEnabled=true;
  g.drawImage(spirits,240*i,256,240,240,-120,-120,240,240);g.restore();
 }
 function glint(g,x,y,r,a){
  g.globalAlpha=a;g.fillStyle='#fffbdc';g.fillRect(x-r,y,2*r+1,1);g.fillRect(x,y-r-1,1,2*r+3);
 }
 function sky(g,t,view,width,area,plates){
  const far=round(87+.53*view*(area?370/(area.width-width):1));
  g.drawImage(plates[0],far,0,width,484,0,0,width,484);
  if(area)area.trail(g,plates[0],view,width,484);
  else g.drawImage(plates[0],view,484,width,236,0,484,width,236);
  g.save();g.translate(-far,0);
  glow(g,4,268,90,111,104,.25+.06*cos(1.7*t));
  for(let j=0;j<34;j++){
   const x=95+j*313%1465,y=9+j*43%158;
   if(x<far||x>far+width)continue;
   const s=(.5+.5*sin(1.8*t+j*7))**5;
   if(s>.14)glint(g,x,y,2+j%4,s*.94);
  }
  // Water on the far island catches the light just above the clouds.
  for(let j=0;j<48;j++){
   const u=frac(j*.17+t*(.68+j%4*.13)),x=976+j*11%26+round(5*u);
   const y=378+round(u*94);
   g.globalAlpha=.56*sin(PI*u);g.fillStyle=j%2?'#fff5fa':'#b8d6ff';
   g.fillRect(x,y,2,3+j%12);
  }
  g.restore();
  if(!shade){
   shade=g.createLinearGradient(0,312,0,720);
   shade.addColorStop(0,'#271a6000');shade.addColorStop(.58,'#15153e96');shade.addColorStop(.7,'#261e5366');shade.addColorStop(1,'#17153d62');
  }
  g.fillStyle=shade;g.fillRect(0,312,width,408);
 }
 function petals(g,t,view,width,near){
  const n=near?44:68;
  g.save();
  for(let i=0;i<n;i++){
   const u=frac(i*.771+t*(near ? .116 : .065)*(1+i%4*.09));
   const a=i*2.05+u*11;
   const x=round(i*419%1900-250+u*269+cos(a)*36+sin(t*1.1+i*.04)*28-view*(near?1:.58));
   if(x<0||x>=width)continue;
   const y=round(12+i%6*31+(near?418:285)*u+16*sin(a));
   const v=cos(2*a),r=near?4:2;
   g.globalAlpha=min(1,u*6,7-7*u)*(near ? .92 : .68);
   if(near){
    g.save();g.translate(x,y);g.rotate(a);g.scale(1,.35+.65*abs(v));
    g.fillStyle='#fd74aa';g.fillRect(-5,-2,8,5);g.fillRect(-3,-4,6,2);g.fillRect(3,-2,2,3);
    g.fillStyle=v<0?'#ffadce':'#ffdfed';g.fillRect(-5,-2,6,3);g.fillRect(-3,-4,4,3);
    g.fillStyle='#fff4e0';g.fillRect(-4,-2,2,2);g.restore();continue;
   }
   g.fillStyle=v<0?'#ff76b1':'#ffceda';g.fillRect(x,y,2*r,r);
   g.fillStyle=v<0?'#ffbed1':'#fff5ea';g.fillRect(x+round(sin(a)*r),y+round(r*v),r+1,r);
  }
  g.restore();
 }
 function statues(g,t,view,width,age,stones,near=-1){
  for(let i=0;i<4;i++){
   const x=stones[i]-view;
   if(x<-155||x>width+155)continue;
   const on=selected===i||near===i,beat=.5+.5*sin(2.4*t+i),pulse=selected===i?max(0,1-age*1.35):0;
   g.save();
   g.fillStyle='#190e3caf';g.beginPath();g.ellipse(x,505,91,9,0,0,2*PI);g.fill();
   if(on){
    glow(g,i,x,342,169,206,.89);
    wheel(g,i,x,341,262+66*pulse,262+66*pulse,t*.26,.98);
    wheel(g,i,x,504,249,38,-t*.53,.9);
   }
   g.globalAlpha=on?1:selected<0 ? .96 : .75;
   g.drawImage(spirits,i*192,0,192,252,x-96,259,192,252);
   const a=on?1:selected<0 ? .68+.17*beat : .27;
   glow(g,i,x,482,on?69:28,on?46:23,a);
   glint(g,x,482,on?8:3,a);
   if(on){
    glow(g,i,x,502,114,29,.67+beat*.21);
    for(let j=0;j<22;j++){
     const u=frac(t*.39+j*.27);
     const dx=round((64+38*sin(j*8+u*4))*(j%2?-1:1));
     g.globalAlpha=sin(u*PI);g.fillStyle=j%3?colors[i]:'#fffedb';g.fillRect(x+dx,round(496-u*245),3,5);
    }
   }
   g.restore();
  }
 }
 function seal(g,t,view,width,age,stones){
  const active=selected>=0,i=active?selected:4;
  const x=(active?round(p.x):690)-view;
  if(x<-195||x>width+195)return;
  const pulse=max(0,1-age*1.42),d=(active?206:319)+pulse*104;
  glow(g,i,x,567,d*.6,34,.48+.08*sin(t*2.6));
  wheel(g,i,x,565,d,d*.183,t*.45,active ? .94 : .65);
  wheel(g,i,x,565,d*.61,d*.105,-t*.56,.71);
  if(!active||age>=1.08)return;
  // A strand of light runs from the awakened stone to the hero on change.
  g.save();
  const from=stones[i]-view;
  for(let j=0;j<42;j++){
   const u=age*1.36-j*.011;
   if(u<=0||u>=1)continue;
   const xx=round(from+(x-from)*u+8*sin(j*47)),yy=round(482+82*u-sin(PI*u)*149+cos(j*4)*9);
   g.fillStyle=j%3?colors[i]:'#fff7da';g.globalAlpha=(1-j/46)*min(1,u*8,10-10*u);
   g.fillRect(xx,yy,4,4);
  }
  g.restore();
 }
 const hallStones=Object.freeze([290,580,870,1160]);
 // Put the columns behind the exit captions in shadow. The game draws the
 // actual portal, label and current key binding in its own foreground pass.
 function shadeExit(g,x,width){
  if(x<-156||x>width+156)return;
  if(!portalShade){
   portalShade=g.createRadialGradient(0,0,0,0,0,1);
   portalShade.addColorStop(0,'#0e112bea');portalShade.addColorStop(.48,'#100e2ac9');
   portalShade.addColorStop(1,'#12143c00');
  }
  g.save();g.translate(x,426);g.scale(156,62);
  g.fillStyle=portalShade;g.fillRect(-1,-1,2,2);g.restore();
 }
 // Align each bay to the interaction point, even when the camera is moving.
 const candles=[44,169,393,488,682,770,972,1060,1260,1441];
 const stars=[[320,265],[240,238],[554,286],[617,251],[842,258],[911,229],[1113,258],[1204,232]];
 function sanctuary(g,t,view,width,focus){
  g.save();g.translate(-view,0);
  for(let i=0;i<candles.length;i++){
   const x=candles[i];
   if(x<view-54||x>view+width+54)continue;
   const f=.5+.24*sin(t*6.3+i*5)+.26*sin(t*9.5+i*3);
   glow(g,3,x,468,40,37+f*8,.19+f*.16);
   glow(g,3,x,516,13,30,.05+f*.08);
  }
  for(let i=0;i<stars.length;i++){
   const [x,y]=stars[i];
   const a=(.5+.5*sin(t*1.8+i*4))**4;
   if(a>.045)glint(g,x,y,round(2+5*a),a);
  }
  g.globalAlpha=1;
  for(let i=0;i<4;i++){
   const x=hallStones[i],on=i===focus;
   glow(g,i,x,151,74,60,on ? .54 : .09);
   if(on){
    glow(g,i,x,53,28,44,.34);
    glow(g,i,x,549,108,24,.27+.05*sin(3*t));
   }
  }
  // The gold crest sheds dust down the shafts of light.
  glow(g,3,725,64,122,107,.15+.06*cos(1.3*t));
  for(let i=0;i<64;i++){
   const u=frac(i*.391+t*(.04+i%5*.01));
   const x=round((i*379)%1500+62*u+sin(i+u*9)*17);
   if(x<view||x>view+width)continue;
   const y=round(31+i%7*21+u*342);
   glint(g,x,y,i%6?1:2,sin(u*PI)*(.46+.3*cos(i+t*2.1)));
  }
  g.restore();
 }
 // Brass rings carry two narrow silk streamers. Integrate the tangent
 // along each ribbon so the attachment stays fixed as the gust moves down.
 function ribbon(g,x,y,t,phase){
  const n=34;
  for(let j=0;j<n;j++){
   const u=j/n,bend=.33+.39*sin(1.96*t-u*4.8+phase)+.14*sin(3.5*t-u*8+phase);
   const dx=3.5*sin(bend),dy=3.5*cos(bend);
   const w=round((6+3*sin(PI*u))*(1-.29*sin(u*8-t*2+phase)));
   const left=round(x)-floor(w/2),top=round(y);
   g.fillStyle='#372044';g.fillRect(left-1,top,w+2,5);
   g.fillStyle=dx>1?'#3654aa':'#21347c';g.fillRect(left,top,w,4);
   g.fillStyle=dx>1?'#fff5a5':'#e69b48';
   g.fillRect(left+w-2,top,2,4);
   if(j===28||j===30||j===33)g.fillRect(left,top,w,3);
   x+=dx;y+=dy;
  }
 }
 const falls=[[407,293,394],[443,278,422],[1039,274,385]];
 function overlook(g,t,view){
  g.save();g.translate(-view,0);
  glow(g,3,862,230,170,127,.17+.04*sin(1.15*t));
  for(const [x,top,bottom] of falls){
   for(let j=0;j<19;j++){
    const u=frac(j*.371+t*(.48+.045*(j%5)));
    const k=round(x+j*7%11-5),y=round(top+(bottom-top)*u*u);
    g.globalAlpha=.63*sin(PI*u);g.fillStyle=j%3?'#fff5d8':'#a8eaff';
    g.fillRect(k,y,j%2+1,round(2+7*u));
   }
  }
  g.globalAlpha=1;
  for(const x of [167,1155]){
   glow(g,3,x,151,58,68,.31+.06*sin(t*3+x));
   glow(g,3,x,531,17,33,.13+.04*cos(t*3+x));
  }
  ribbon(g,125,150,t,.2);ribbon(g,1205,150,t,1.1);
  for(let i=0;i<4;i++){
   const x=669+118*i,y=round(353+9*sin(i+t)-36*sin(i*PI/3));
   g.fillStyle='#24235489';g.beginPath();g.arc(x,y,23,0,2*PI);g.fill();
   glow(g,i,x,y,51,61,.6);
   wheel(g,i,x,y,47,47,t*.26+i,.96);glint(g,x,y,5,.95);
  }
  for(let i=0;i<24;i++){
   const a=frac(.13*t+i*.367),x=round(864+55*cos(i*17)+sin(t*1.7+i)*7);
   const y=round(507+58*a);
   g.fillStyle='#fff2b0';g.globalAlpha=sin(a*PI)*(.25+.21*sin(t*3+i));
   g.fillRect(x,y,4+i%13,1+i%2);
  }
  g.restore();
 }
 function draw(g,view,width,clock,state,dy=0,area,layout='terrace'){
  const plates=scene(layout);
  if(plates.some(image=>!image.naturalWidth))return false;
  const still=reduce.matches,t=still?0:clock;
  const choice=typeof StoryTrial!=='undefined'&&StoryTrial.active()?jobs.indexOf(p.job):-1;
  if(choice!==selected){selected=choice;changed=t}
  const age=still?Infinity:t-changed;
  g.save();g.imageSmoothingEnabled=false;
  if(layout==='terrace'){
   sky(g,t,view,width,area,plates);petals(g,t,view,width,false);
   statues(g,t,view,width,age,stones);seal(g,t,view,width,age,stones);
   petals(g,t,view,width,true);
  }else{
   g.drawImage(plates[0],view,0,width,720,0,0,width,720);
   if(layout==='hall'){
    // Match both conditions used by StoryTrial.drawPaths. A trial clone
    // can stand in another bay without changing the active guardian.
    const near=choice<0&&!p.job&&abs(p.y-GROUND)<20?hallStones.findIndex(x=>abs(x-p.x)<=122):-1;
    sanctuary(g,t,view,width,choice<0?near:choice);
    statues(g,t,view,width,age,hallStones,near);
    if(choice>=0)seal(g,t,view,width,age,hallStones);
   }else{
    overlook(g,t,view);petals(g,t,view,width,true);
   }
   shadeExit(g,90-view,width);
   if(layout==='hall')shadeExit(g,1360-view,width);
  }
  g.restore();return true;
 }
 function slime(g,m,clock,view,width){
  if(!m.trialTarget||!spirits?.naturalWidth)return false;
  if(m.x<view-68||m.x>view+width+68)return true;
  const t=reduce.matches?0:clock,phase=t*3.6+m.seed;
  const idle=reduce.matches?0:frac(t*.36+m.seed)<.044?2:sin(phase)>.28?1:0;
  const k=m.hurt>.235?3:m.hurt>.112?4:m.hurt>0?5:idle;
  const x=round(m.x),y=round(m.y),bob=reduce.matches?0:round(2.6*sin(phase));
  g.save();g.imageSmoothingEnabled=false;
  g.fillStyle='#120d37a3';g.beginPath();g.ellipse(x,y-1,25,5,0,0,PI*2);g.fill();
  glow(g,2,x,y-31,52,46,.49+.1*cos(phase));
  g.translate(x,y);g.scale(m.facing===1?-1:1,1);
  g.drawImage(spirits,768+k%3*96,floor(k/3)*96,96,96,-34,-72+bob,78,78);
  if(k===3){
   glow(g,4,-2,-36,43,39,.88);
   for(let j=0;j<7;j++)glint(g,round(33*cos(j*2.68)),round(32*sin(j*2.68))-34,3,.92);
  }
  g.restore();return true;
 }
 function path(layout){
  return Object.freeze({images:()=>scene(layout),enter,slime,ambience,shadow:WindForest.shadow,burst(){},
   draw:(g,v,w,t,s)=>draw(g,v,w,t,s,0,null,layout)});
 }
 return Object.freeze({hallStones,hall:path('hall'),ridge:path('ridge'),images,draw,enter,slime,ambience,shadow:WindForest.shadow,sign:WindForest.sign,portalHeight:140,burst(){},place:()=>null});
})();
