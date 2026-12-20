'use strict';
// The ① platform list is the single source for collisions, patrols and cap tops.
const SunMushroom=(()=>{
 const {sin,cos,round,floor,min,max,abs,PI}=Math;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const frac=x=>x-floor(x),root='assets/story/sun-mushroom/';
 const ambience=WindForest.makeAmbience(root+'brook.ogg',.16,16);
 const fallen=[];
 let textures,haze,light,clock,lastAir,landing;
 function images(){
  return textures??=['glade','caps','redcap'].map(name=>{
   const img=new Image();img.src=root+name+'.webp';return img;
  });
 }
 function enter(){fallen.length=0;lastAir=null;landing=null}
 function glint(g,x,y,size){
  x=round(x);y=round(y);
  g.fillStyle='#ffc44a';g.fillRect(x-2,y-2,5,5);
  g.fillStyle='#fffed7';g.fillRect(x-size,y,2*size+1,1);g.fillRect(x,y-size-1,1,2*size+3);
  g.fillRect(x-1,y-1,3,3);
 }
 function water(g,t){
  // Follow the waterfall's leftward slant, then track the water through the shallows.
  for(let i=0;i<51;i++){
   const u=frac(i*.312+t*(.71+i%4*.06));
   const x=1179+i*29%49-32*u+1.8*cos(9*u+i);
   g.globalAlpha=.59*sin(PI*u);g.fillStyle=i%4?'#e9ffff':'#7ce1ff';
   g.fillRect(round(x),round(288+u*u*123),1+i%3,round(2+u*13));
  }
  for(let i=0;i<40;i++){
   const u=frac(i*.78+t*(.38+.08*(i%3))),foam=i<17;
   const x=foam?1129+(i*19%69)+18*u:956+(i*91%191)+u*31;
   const y=foam?419-9*sin(u*PI)+3*cos(i):497+i*11%26;
   g.globalAlpha=sin(u*PI);g.fillStyle='#f0ffff';
   g.fillRect(round(x),round(y),3+i%6,2);
   if(!foam&&i%6===0)glint(g,x,y,3);
  }
  g.globalAlpha=1;
 }
 function grove(g,t,far,width){
  if(!haze){
   haze=g.createLinearGradient(0,0,0,550);
   haze.addColorStop(0,'#07313940');haze.addColorStop(.4,'#28718430');
   haze.addColorStop(.87,'#08465e51');haze.addColorStop(1,'#214a3726');
   light=g.createRadialGradient(0,0,3,0,0,84);
   light.addColorStop(0,'#fff696');light.addColorStop(.32,'#ffb83499');light.addColorStop(1,'#ff9c2000');
  }
  const end=far+width;
  g.save();g.translate(-far,0);
  if(far<1240&&end>950)water(g,t);
  g.fillStyle=haze;g.fillRect(far,0,width,550);
  if(end>1780){
   g.save();g.translate(1883,345);g.globalAlpha=.65+.08*sin(6*t)+.04*cos(11*t);
   g.fillStyle=light;g.fillRect(-84,-84,168,168);g.restore();
  }
  // Narrow shafts of light drift through the opening in the oak canopy.
  for(let i=0;i<5;i++){
   const x=481+28*i+11*sin(t*.64+i*.7),w=i%2?12:33;
   if(x+479<far)continue;
   g.fillStyle='#fff9c2';g.globalAlpha=.063+.04*cos(t*.7+i);
   g.beginPath();g.moveTo(x,60);g.lineTo(x+w,60);g.lineTo(x+380+2*w,539);g.lineTo(x+326,539);g.fill();
  }
  for(let i=0;i<84;i++){
   const u=frac(i*.461+t*(.082+.007*(i%5))),x=i*211%2000+62*u+15*sin(9*u+i);
   if(x<far-8||x>end+8)continue;
   const y=540-445*u+12*cos(12*u+i);
   g.globalAlpha=sin(PI*u)*(.69+.29*cos(4*t+i));
   if(i%6===0)glint(g,x,y,4);
   else{g.fillStyle=i%2?'#fff59d':'#fffeeb';g.fillRect(round(x),round(y),2+i%2,2+i%2)}
  }
  g.restore();
 }
 function cap(g,b,i,t){
  const {x,y,w}=b,kind=y<0?(i+Math.floor(-y/250))%3:y>=450?0:y<200?1:i%2?1:2;
  // The long flat edge starts 11 px down. Only the rolled lips extend
  // past the collision span. Neither footsteps nor glints move the surface.
  drawFieldAtlas(g,textures[1],320,0,72*kind,320,70,x-20,y-11,w+40,70);
  g.save();
  for(let j=0;j<6;j++){
   const u=frac(.197*j+.733*i+t*(.32+.025*(j%3)));
   const px=x+w*(.12+.76*frac(j*.364+i*.69))+sin(8*u+j)*9;
   const py=y+24+u*29+sin(u*6+j)*4;
   g.globalAlpha=.9*sin(PI*u);
   if(!j)glint(g,px,py,3);
   else{g.fillStyle=j%2?'#ffe881':'#fffad9';g.fillRect(round(px),round(py),3,3)}
  }
  const u=frac(i*.732+t*.21);
  g.globalAlpha=.94*sin(PI*u)**6;glint(g,x+u*w,y+2,6);
  g.restore();
 }
 function puff(g,cx,cy,u){
  g.save();g.globalAlpha=min(1,3*(1-u));
  for(let i=0;i<15;i++){
   const x=cx+(i%2?1:-1)*(12+u*(25+7*(i%7)))+sin(i*3+4*u)*6;
   const y=cy-u*(88+i%5*28)+u*u*142;
   if(y>cy+2)continue;
   if(i%4===0)glint(g,x,y,3);
   else{g.fillStyle=i%2?'#fffabe':'#ffb621';g.fillRect(round(x),round(y),3,3)}
  }
  g.restore();
 }
 function shadow(g,p,base,platforms){
  WindForest.shadow(g,p,base,platforms);
  if(!reduced.matches&&lastAir!=null&&lastAir<p.y&&p.vy===0&&p.y<base&&
   platforms.some(b=>b.y===p.y&&p.x>=b.x-12&&p.x<=b.x+b.w+12)){
   landing={x:p.x,y:p.y,at:clock};
  }
  lastAir=p.vy?p.y:null;
  if(landing){
   const u=(clock-landing.at)/.55;
   if(u>=1||reduced.matches)landing=null;
   else puff(g,landing.x,landing.y,u);
  }
 }
 function sprite(g,k,x,y,dir){
  g.save();g.translate(round(x),round(y));g.scale(dir,1);g.imageSmoothingEnabled=false;
  g.drawImage(textures[2],128*(k%4),floor(k/4)*128,128,128,-64,-114,128,128);
  g.restore();
 }
 function scatter(g,a,u){
  g.save();g.translate(a.x,a.y);g.scale(a.scale,a.scale);
  if(u>.28&&!reduced.matches)puff(g,0,-13,(u-.28)/.72);
  g.globalAlpha=min(1,(1-u)*3);
  const k=u<.21?12:u<.39?13:u<.66?14:15;
  sprite(g,k,0,reduced.matches||k<14?0:-round(26*sin((u-.39)*PI)),a.dir);
  g.restore();
 }
 function burst(m,at,scale){
  if(m.alive||m.monsterId!=='mushroom_slime'||m.source==='debug')return;
  // Only draw the final cels. Story.killed owns removal, EXP, drops and refills.
  fallen.push({x:m.x,y:m.y,dir:m.facing||-1,at,scale});
 }
 function slime(g,m,t,view,width){
  if(m.monsterId!=='mushroom_slime'||!textures?.[2].naturalWidth)return false;
  if(m.x+88<view||m.x-88>view+width)return true;
  if(!m.alive){
   if(m.source==='debug')scatter(g,{x:m.x,y:m.y,dir:m.facing||-1,scale:1},max(0,1-m.death/.38));
   return true;
  }
  let k,lift=0;
  if(m.hurt>0)k=m.hurt>.16?10:11;
  else if(t<m.strikeEnd)k=m.strikeEnd-t>.27?8:9;
  else if(m.walking){
   const u=frac((t+m.seed)/.72),v=min(1,max(0,(u-.18)/.64));
   k=u<.18?4:u<.36?5:u<.65?6:u<.82?7:u<.91?4:2;
   if(!reduced.matches)lift=round(44*v*(1-v));
  }else{
   const u=frac((t+m.seed)/2.86);
   k=u<.25?0:u<.36?1:u<.76?2:u<.82?3:2;
  }
  g.save();
  g.fillStyle='#441c2370';g.beginPath();g.ellipse(m.x,m.y,29-lift*.6,4,0,0,PI*2);g.fill();
  if(m.hurt>.25&&!reduced.matches)g.filter='brightness(1.52)';
  sprite(g,k,m.x,m.y-lift,m.facing||-1);
  g.restore();return true;
 }
 function render(platforms,g,view,width,now,state,dy=0,area){
  if(images().some(img=>!img.naturalWidth))return false;
  clock=now;
  const t=reduced.matches?0:clock,end=view+width,far=round(view*704/(area?area.width-width:1090));
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(textures[0],far,0,width,550,0,0,width,550);
  if(area)area.trail(g,textures[0],view,width);
  else g.drawImage(textures[0],view,550,width,170,0,550,width,170);
  grove(g,t,far,width);area?.upper(g,view,width,t);g.translate(-view,0);
  for(const [i,b] of platforms.entries()){
   if(area&&(b.y+dy<-90||b.y+dy>748))continue;
   if(b.x+b.w+20<view||b.x-20>end)continue;
   cap(g,b,i,t);
  }
  for(let i=fallen.length-1;i>=0;i--){
   const a=fallen[i],u=(clock-a.at)/.56;
   if(u>=1){fallen.splice(i,1);continue}
   if(a.x+116>view&&a.x-116<end)scatter(g,a,max(0,u));
  }
  g.restore();return true;
 }
 // Existing story and collection hunts use spacedHome. Keep the default
 // ground spawn for any normal single summon without a training objective.
 const place=x=>[min(2210,x),574];
 function forMap(platforms){
  const {sign,portalHeight}=WindForest;
  return Object.freeze({draw:render.bind(null,platforms),enter,images,shadow,place,burst,slime,sign,portalHeight});
 }
 return Object.freeze({forMap,ambience});
})();
