'use strict';
// Scenery and elevation for the expanded story fields. Keep the actors, story
// interactions and landing surfaces in the original world coordinate system.
const Highlands=(()=>{
 const {cos,sin,round,min,max,PI}=Math,frac=x=>x-Math.floor(x);
 const still=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const cache=new Map();
 const wings={
  homeYard:'well',village:'well',farm:'lookout',hill:'lookout',flowers:'lookout',
  fire:'embers',ruins:'silence',training:'lookout',camp:'jetty',cave:'heart'
 };
 const skies={mushroom:'mushroom',crystal:'aurora',camp:'aurora',trial:'aurora',
  cave:'vault',fire:'smoke',ruins:'dawn'};
 // Native source pixels at which each walkable path crosses the plate.
 const lines={well:665,embers:474,silence:476,lookout:348,jetty:350,heart:702};
 function image(name){
  if(!cache.has(name)){
   const a=new Image();
   a.src='assets/story/'+(name.includes('/')?name:'highlands/'+name)+'.webp';
   cache.set(name,a);
  }
  return cache.get(name);
 }
 // Repeat only the subterranean band, never a house, tree, boss or actor.
 function trail(g,art,view,width,top=550){
  const size=art.naturalWidth;
  for(let x=0;x<width;){
   const at=(view+x)%(2*size),flip=at>=size;
   const start=flip?2*size-at:at,count=min(width-x,flip?start:size-start);
   g.save();g.translate(flip?x+count:x,0);if(flip)g.scale(-1,1);
   g.drawImage(art,flip?start-count:start,top,count,720-top,0,top,count,720-top);
   g.restore();x+=count;
  }
 }
 function blend(g,art,x,w,line,view,span){
  // An overlap softens the edge where the old street meets its new outskirts.
  const l=max(view,x),end=min(view+span,x+w);
  if(l>=end)return;
  const sx=art.naturalWidth/w;
  g.save();g.translate(-view,0);
  for(let a=l;a<end;){
   const d=a-x,step=min(end-a,d<112?7:Infinity);
   g.globalAlpha=min(1,(d+step*.5)/112);
   g.drawImage(art,d*sx,0,step*sx,line,a,0,step,574);
   g.drawImage(art,d*sx,line,step*sx,art.naturalHeight-line,a,574,step,146);
   a+=step;
  }
  g.restore();
 }
 function pathLight(g,x,y,w,h,c,a){
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=a;
  g.translate(x,y);g.scale(w,h);
  const v=g.createRadialGradient(0,0,0,0,0,1);
  v.addColorStop(0,c);v.addColorStop(1,c+'00');
  g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore();
 }
 function sanctum(g,art,view,span,t){
  const left=round(view*(art.naturalWidth-span)/(2000-span));
  g.drawImage(art,left,0,span,702,0,0,span,574);
  g.drawImage(art,view*.887,702,span*.887,185,0,574,span,146);
  g.save();g.translate(-left,0);
  const pulse=(.5+.5*cos(t*2.8))**3;
  pathLight(g,894,232,185,160,'#ff177c',.24+pulse*.48);
  pathLight(g,895,426,170,24,'#fe56d6',.28+pulse*.37);
  for(const x of [372,1288,1510])for(let i=0;i<18;i++){
   const u=frac(t*(.58+i%3*.15)+i*.619);
   g.globalAlpha=.53*sin(PI*u);g.fillStyle=i%3?'#65caff':'#fffaff';
   g.fillRect(x+i*13%21,round((x===372?220:267)+u*u*(x===372?201:147)),2,8+u*17);
  }
  for(let i=0;i<66;i++){
   const u=frac(i*.75+t*.57);
   g.globalAlpha=.78*sin(PI*u);g.fillStyle=i%2?'#fc88ff':'#6cbcff';
   g.fillRect(round(346+i*41%1115+u*18),482+i*19%83,4+i%16,2);
  }
  g.restore();
 }
 function motes(g,id,view,width,dy,t){
  const dark=['camp','fire','ruins','crystal','cave','trial'].includes(id);
  g.save();
  const drift=id==='fire'||id==='cave'||id==='mushroom'?-1:1;
  for(let i=0;i<40;i++){
   const z=.38+i%4*.16;
   const x=round((i*319+14000+sin(t*.53+i)*24-view*z)%(width+60))-30;
   const u=frac(i*.71+drift*t*(.029+.006*(i%4))+dy*z/774),y=round(774*u-34);
   const a=(.5+.5*cos(i*2.13+t*1.7))**2;
   g.globalAlpha=(dark?.81:.67)*sin(PI*u)*a;
   g.fillStyle=id==='fire'?'#ff9b40':id==='ruins'?'#d7bfd8':dark?'#dfd7ff':'#fff9b3';
   g.fillRect(x-1,y-1,3,3);
   if(a>.68){g.fillRect(x-3,y,7,1);g.fillRect(x,y-3,1,7)}
  }
  g.restore();
 }
 function install(map){
  const id=map.storyId;
  if(!HighlandRoutes.sizes[id])return;
  const fixed=map.width,{width,height,original,spans}=HighlandRoutes.build(map);
  // forMap() captures the original spans when binding attack and landing art.
  // Append in place only to this map's own list, never to WindForest.platforms.
  if(id==='wind')map.platforms=spans;
  else map.platforms.push(...spans.slice(original));
  Object.assign(map,{width,height,cameraTop:720-height});
  if(id==='home')return;
  if(id==='cave'&&typeof CrystalHeart!=='undefined')
   Object.assign(map,{leafField:CrystalHeart,music:'crystalHeart'});
  const rise=height-720;
  const wing=wings[id],sky=skies[id]||'starflower/canopy';
  const forest=['wind','mushroom','crystal'].includes(id);
  const selfDrawn=forest||id==='flowers'||id==='training';
  const native=map.farmArt||map.hillArt||map.groveArt||map.leafField;
  const stage=map.villageArt;
  const atlas=id==='cave'?'star-crystal/quartz':'walkways';
  const names=Array.from(new Set([wing,sky,selfDrawn?null:atlas].filter(Boolean)));
  let ready;
  function images(){
   return ready??=names.map(name=>id==='flowers'&&name===sky?map.groveArt.images()[3]:image(name));
  }
  function floor(hero){
   let y=574;
   for(const b of spans)if(b.y<y&&hero.y<=b.y+.1&&hero.x>b.x-12&&hero.x<b.x+b.w+12)y=b.y;
   return y;
  }
  function upper(g,view,span,t){
   const dy=StoryCamera.lift();
   if(!dy)return;
   const bg=id==='flowers'?map.groveArt.images()[3]:image(sky);
   const sw=bg.naturalWidth;
   const sh=bg.naturalHeight;
   const w=round(1830+(width-1280)*.245),h=rise===360?780:max(900,w*.5);
   const left=round((w-span)*view/(width-span)),sx=sw/w,sy=sh/h;
   const scroll=round((rise-dy)*(h-720)/rise);
   // Draw under world-space actors. Only the thin overlap is composited.
   // The entire lower world remains in the same coordinate system as the feet.
   const stop=min(720,dy+min(96,dy));
   g.save();g.translate(0,-dy);
   for(let a=0;a<stop;){
    const n=min(stop-a,a<dy?dy:6);
    g.globalAlpha=a<dy?1:1-(a-dy+1)/(stop-dy);
    g.drawImage(bg,left*sx,(scroll+a)*sy,span*sx,n*sy,0,a,span,n);
    a+=n;
   }
   if(id==='crystal'||id==='mushroom'||id==='flowers'||id==='wind'){
    const shade=g.createLinearGradient(0,dy-86,0,dy+86);
    const ink=id==='crystal'?'#130b32':'#123d49';
    shade.addColorStop(0,ink+'31');shade.addColorStop(1,ink+'00');
    g.globalAlpha=1;g.fillStyle=shade;g.fillRect(0,0,span,stop);
   }
   g.restore();
  }
  function extend(g,view,span,t){
   const x=fixed-114;
   if(!wing||view+span<x)return;
   const edge=image(wing),w=width-x;
   blend(g,edge,x,w,lines[wing],view,span);
   g.save();g.translate(x-view,0);
   if(id==='camp'){
    pathLight(g,w*.782,220,132,123,'#ffc647',.35+.09*sin(4*t));
    for(let j=0;j<28;j++){
     g.globalAlpha=.65*(.5+.5*cos(t*2+j));
     g.fillStyle=j%2?'#fb82a7':'#ffb36b';
     g.fillRect(round(w*.2+j*73%(w*.48)+6*cos(t+j)),380+j*17%76,18,1);
    }
   }
   if(id==='fire'){
    for(const f of [.16,.698,.91])pathLight(g,w*f,187,93,128,'#ff5411',.37+.13*sin(6*t+f*9));
   }
   if(id==='ruins')pathLight(g,w*.56,126,255,94,'#f9d9d3',.18+.03*cos(t));
   g.restore();
  }
  function steps(g,view,span){
   if(selfDrawn)return;
   const art=image(atlas),dy=StoryCamera.lift();
   for(let i=original;i<spans.length;i++){
    const {x,y,w}=spans[i];
    if(x>view+span+4||x+w<view-4||y+dy<-64||y+dy>728)continue;
    const k=id==='fire'?1:id==='ruins'||id==='cave'?2:id==='trial'?3:0;
    g.drawImage(art,0,k*64,320,64,x-view-2,y-(id==='cave'?5:3),w+4,64);
   }
  }
  function draw(g,view,span,time,state,dy){
   if(images().some(a=>!a.naturalWidth))return false;
   const t=still.matches?0:time;
   g.save();g.imageSmoothingEnabled=false;g.translate(0,dy);
   let ok=true;
   if(forest||id==='training'||id==='flowers'){
    ok=native.draw(g,view,span,time,state,dy,scene);
   }else{
    if(id==='cave')sanctum(g,image('heart'),view,span,t);
    else if(id==='trial')ok=native.draw(g,view,span,time,state,dy,scene);
    else if(map.yard)ok=map.yard.backdrop(g,round(view*(fixed-span)/(width-span)),time);
    else if(view<fixed){
     const pos=min(view,fixed-span);
     g.save();g.translate(pos-view,0);
     ok=stage?stage.draw(g,pos,time,id,span,Story.shopAt()):native.draw(g,pos,span,time,state);
     g.restore();
    }
    extend(g,view,span,t);
    upper(g,view,span,t);
    if(!map.yard)steps(g,view,span);
   }
   g.restore();
   if(dy||id==='cave'||view+span>fixed-114)motes(g,id,view,span,dy,t);
   return ok;
  }
  function garden(g,view,span){
   g.save();g.translate(view,0);steps(g,view,span);g.restore();
   if(floor(p)<574)WindForest.shadow(g,p,574,spans);
  }
  const scene=Object.freeze({images,draw,upper,extend,trail,garden,floor,spans,width,height,
   patrol:HighlandRoutes.patrol(map)});
  map.highlands=scene;
 }
 return Object.freeze({install});
})();
