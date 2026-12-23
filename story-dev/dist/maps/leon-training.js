'use strict';
// Leon's terrace shares the grass slime with the pass. Nothing on this map
// grants XP, consumes a projectile, owns a quest step or changes the save.
const LeonTraining=(()=>{
 const {sin,cos,abs,min,max,round,PI}=Math;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 const ground=574,post=311,flagX=758,flagY=457;
 const fraction=x=>x-Math.floor(x);
 // The single stone target stays on the throwing lane, including retries.
 // Story.spacedHome distributes the drill and return hunts independently.
 function place(x,others,playerX){
  return [[780,ground],[1055,ground],[1352,ground]].find(([u])=>abs(u-playerX)>=153&&
   !others.some(m=>m.alive&&m.base===ground&&abs(m.home-u)<105))||[min(1400,x),ground];
 }
 const ambience=WindForest.makeAmbience('assets/story/leon-training/stream.ogg',.125,12);
 let textures,shade,hitAt=-Infinity,direction=1,raised=false,confirmed=-Infinity;
 function images(){
  if(!textures){
   textures=['terrace','equipment'].map(id=>{
    const img=new Image();img.src='assets/story/leon-training/'+id+'.webp';return img;
   });
   textures.push(WindForest.slimeImage());
  }
  return textures;
 }
 function enter(){
  hitAt=confirmed=-Infinity;raised=false;WindForest.enter();
 }
 function note(key,end,vol,duration,delay){
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
  if(!bus||bus.ac.state!=='running'||!bus.out)return;
  const {ac,out}=bus,o=ac.createOscillator(),amp=ac.createGain(),start=ac.currentTime+delay;
  o.type='sine';o.frequency.setValueAtTime(key,start);
  o.frequency.exponentialRampToValueAtTime(end,start+duration);
  amp.gain.setValueAtTime(.0001,start);amp.gain.linearRampToValueAtTime(vol,start+.005);
  amp.gain.exponentialRampToValueAtTime(.0001,start+duration);
  o.connect(amp);amp.connect(out);o.onended=()=>{o.disconnect();amp.disconnect()};
  o.start(start);o.stop(start+duration+.02);
 }
 function strike(player,dir,reach,clock){
  const dx=post-player.x;
  if(abs(dx)>=reach||abs(ground-player.y)>=65||dir*dx<=-22||clock-hitAt<.09)return;
  direction=dir;hitAt=clock;
  note(162,61,.29,.18,0);note(574,228,.081,.081,.002);note(1140,410,.04,.047,.006);
 }
 function dummy(g,clock){
  const dt=clock-hitAt;
  const kick=dt<1&&!reduced.matches?direction*.28*sin(dt*23)*Math.exp(-dt*4.7):0;
  g.save();g.translate(post,561);g.fillStyle='#42221358';
  g.beginPath();g.ellipse(0,1,38,5,0,0,2*PI);g.fill();
  g.rotate(kick);
  if(dt<.075&&!reduced.matches)g.filter='brightness(1.52)';
  drawFieldAtlas(g,textures[1],552,2,62,152,212,-56,-156,112,156);
  g.restore();
  if(dt<.59&&!reduced.matches){
   g.save();g.globalAlpha=min(1,(.59-dt)*3.8);
   for(let i=0;i<16;i++){
    const x=post+direction*(sin(i*5)*13+dt*(66+145*cos(i*3)));
    const y=476-dt*(70+i%6*37)+dt*dt*328+cos(i*7)*19;
    g.fillStyle=['#ffef96','#fbb344','#fffbd2','#ba6429'][i%4];
    g.save();g.translate(round(x),round(y));g.rotate(i*2.4+dt*direction*(5+i%7));
    const length=4+i%6;g.fillRect(-length/2,0,length,1+i%2);
    if(i%3===0){g.fillStyle="#94602e";g.fillRect(-length/2,1,3,1)}
    g.restore();
   }
   g.restore();
  }
 }
 function waterfall(g,t){
  // Streams flare towards the bottom of the cliff. Short foam glints
  // drift over the plunge pool and disappear before reaching the pines.
  g.save();
  for(let i=0;i<40;i++){
   const u=fraction(i*.436+t*(.66+i%5*.065));
   const x=1137+(i*13%42)-u*13+sin(8*u+i)*1.7;
   g.globalAlpha=.58*sin(PI*u);
   g.fillStyle=i%3?'#ffffff':'#a4f9ff';
   g.fillRect(round(x),round(176+u*u*76),1+i%3,round(2+u*9));
  }
  for(let i=0;i<27;i++){
   const u=fraction(i*.61+t*.48),x=1118+i*17%54+u*22;
   g.globalAlpha=.65*sin(PI*u);g.fillStyle='#e3fcff';
   g.fillRect(round(x),round(253+sin(4*i)*5-9*sin(u*PI)),3+i%4,2);
  }
  g.restore();
 }
 function valley(g,t,view,width){
  if(!shade){
   shade=g.createLinearGradient(0,0,0,550);
   shade.addColorStop(0,'#18455324');shade.addColorStop(.44,'#5cb4d413');
   shade.addColorStop(.88,'#0e373e39');shade.addColorStop(1,'#3a482310');
  }
  g.fillStyle=shade;g.fillRect(view,0,width,550);
  g.save();g.scale(1576/1640,1);waterfall(g,t);
  if(view<298){
   g.save();g.fillStyle='#fff4cd';
   for(let i=0;i<9;i++){
    const u=fraction(t*.24+i/9);
    g.globalAlpha=.16*sin(PI*u);g.beginPath();
    g.ellipse(round(233+u*48+sin(u*9+t)*5),round(62-u*75),5+u*14,5+u*6,.34,0,2*PI);g.fill();
   }
   g.restore();
  }
  g.restore();g.fillStyle='#265271';
  for(let i=0;i<5;i++){
   const u=fraction(t/28),x=round(496+u*1024-(i%3)*31),y=round(131-66*sin(u*PI)+12*cos(t*.76)+i*7);
   if(x<view||x>view+width||u<.18||u>.82)continue;
   g.globalAlpha=min(1,(u-.18)*18,(.82-u)*18)*.88;
   const beat=round(3*sin(8*t+i*2));
   g.fillRect(x-2,y,5,2);
   for(const dir of [-1,1]){
    g.fillRect(x+dir*3-1,y-1+round(beat/2),3,2);g.fillRect(x+dir*5-1,y-1+beat,3,1);
   }
  }
  g.globalAlpha=1;
 }
 function flutter(g,t){
  const gust=.58+.26*sin(2.2*t)+.11*cos(t*4.8);
  // Pinned hoist. Integrate the changing tangent of 32 connected strips.
  // Compression along the wind direction makes folds cast narrow shadows.
  let y=0,x=0;
  for(let i=0;i<32;i++){
   const u=i/32,phase=8*u-6*t+.36*sin(t*2.2);
   const a=(.12+.20*u)*sin(phase)*gust+.09*(1-gust)+.054*cos(phase*2);
   const xx=x+4*cos(a)-.5*(1+sin(phase+1))*u,yy=y+4*sin(a);
   const w=round(xx)-round(x);
   drawFieldAtlas(g,textures[1],552,2+i*8,294,8,104,round(x),round(y),w,43);
   x=xx;y=yy;
  }
 }
 function banner(g,clock,t,state){
  const active=state?.id==='avoid'&&state.status==='active';
  const target=active&&!state.count;
  if(raised&&active&&state.count===1){
   confirmed=clock;
   note(740,740,.105,.32,0);note(1109,1109,.084,.48,.105);
  }
  raised=target;
  const dt=clock-confirmed;
  g.save();g.translate(flagX,flagY);
  drawFieldAtlas(g,textures[1],552,158,60,26,224,-9,-159,18,159);
  g.translate(3,target||dt<.7?-140:-119);
  if(target&&!reduced.matches){
   g.shadowColor='#ffe565';g.shadowBlur=9;
   drawFieldAtlas(g,textures[1],552,2,294,9,104,0,0,5,43);
   g.shadowBlur=0;
  }
  flutter(g,t);
  if(dt<.75&&!reduced.matches){
   g.globalAlpha=1-dt/.75;
   for(let i=0;i<21;i++){
    const r=17+dt*(65+i%4*14);
    g.fillStyle=i%2?'#fffdd4':'#ffca35';
    g.fillRect(round(45+cos(i*2.4)*r),round(22+sin(i*2.4)*r+dt*dt*64),4,4);
   }
  }
  g.restore();
 }
 function mark(g,x,y,clock){
  // Story's own arrow points to the pole. Add light only along the usable area.
  if(!textures?.[1].naturalWidth)return;
  const t=reduced.matches?0:clock;
  g.save();
  for(let i=0;i<23;i++){
   const u=fraction(i*.314+t*.82);
   g.globalAlpha=sin(PI*u);g.fillStyle=i%3?'#fffbbd':'#f7b541';
   g.fillRect(round(x+((i*29)%181)-90+sin(t+i)*4),round(y-2-u*26),3,3);
  }
  g.globalAlpha=.7+.24*cos(4*t);g.fillStyle='#fff09d';g.fillRect(x-94,y+2,188,2);g.restore();
 }
 function breeze(g,view,end,t){
  for(let i=0;i<47;i++){
   const u=fraction(.59*i+t*(.077+.007*(i%4))),x=i*239%1810-159+u*312;
   if(x<view-12||x>end+12)continue;
   const y=61+399*u+sin(u*14+i)*18;
   g.globalAlpha=min(1,u*6,6-6*u);
   if(i%3){
    g.fillStyle='#fff8bd';g.fillRect(round(x),round(y),2,2);continue;
   }
   g.save();g.translate(round(x),round(y));g.rotate(4*t+i);
   g.fillStyle=i%2?'#386830':'#ae6921';g.fillRect(-4,-1,9,4);
   g.fillStyle=i%2?'#aed642':'#ffe567';g.fillRect(-3,-2,8,3);g.fillRect(3,-4,3,3);g.restore();
  }
  g.globalAlpha=1;
 }
 function render(platforms,g,view,width,clock,state,dy=0,area){
  if(images().some(i=>!i.naturalWidth))return false;
  const t=reduced.matches?0:clock,far=round(view*360/430),end=view+width;
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(textures[0],far,0,width,550,0,0,width,550);
  g.drawImage(textures[0],view,550,width,170,0,550,width,170);
  g.save();g.translate(-far,0);valley(g,t,far,width);g.restore();
  g.translate(-view,0);
  if(end>1470)drawFieldAtlas(g,textures[1],552,310,2,240,568,1470,0,240,568);
  if(view<post+100)dummy(g,clock);
  banner(g,clock,t,state);
  if(area){
   g.restore();area.extend(g,view,width,t);area.upper(g,view,width,t);
   g.save();g.imageSmoothingEnabled=false;g.translate(-view,0);
  }
  for(const {x,w,y} of platforms){
   if(x+w<view||x>end||(area&&(y+dy<-50||y+dy>740)))continue;
   // Keep the gap over the instructor and flag clear on the upper tiers.
   const h=y<360?26:33;
   drawFieldAtlas(g,textures[1],552,4,2,300,42,x-3,y-round(h*.2),w+6,h);
  }
  breeze(g,view,end,t);WindForest.drawFallen(g,clock,view,width);
  g.restore();return true;
 }
 const {slime,burst,sign,portalHeight}=WindForest;
 function shadow(g,hero,base,ledges){
  const decks=typeof TerrainTraversal==="undefined"?ledges:TerrainTraversal.surfaces(ledges);
  WindForest.shadow(g,hero,base,decks);
 }
 function forMap(platforms){
  return Object.freeze({draw:render.bind(null,platforms),enter,images,place,shadow,slime,burst,sign,portalHeight,mark});
 }
 return Object.freeze({forMap,ambience,strike});
})();
