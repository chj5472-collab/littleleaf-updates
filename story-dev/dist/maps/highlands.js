'use strict';
// Scenery and elevation for the expanded story fields. Keep the actors, story
// interactions and landing surfaces in the original world coordinate system.
const Highlands=(()=>{
 const {cos,sin,round,min,max,PI,abs}=Math,frac=x=>x-Math.floor(x);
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
 // Keep the two paths on one ground line. The join follows a trunk down to
 // its roots, then crosses the soil along a broken rock face.
 function edgePath(g,x,view,width){
  g.beginPath();g.moveTo(width+1,-1);
  for(let y=0;y<=728;y+=4){
   const d=sin(y*.017)*13+cos(y*.071)*5+sin(y*.413)*3;
   g.lineTo(x-view+round(63+d+(y>570?22*sin(y*.05):0)),y);
  }
  g.lineTo(width+1,728);g.closePath();g.clip();
 }
 function wingPlate(g,art,x,w,line,view,span,dock){
  const l=max(view,x),end=min(view+span,x+w);
  if(l>=end)return;
  // Crop a native-density portion of the dock rather than squeezing the
  // entire lake into the short strip between the tree and the east end.
  const sx=dock?line/574:art.naturalWidth/w,start=dock?Math.round(art.naturalWidth*.41):0;
  g.save();edgePath(g,x,view,span);
  g.drawImage(art,start+(l-x)*sx,0,(end-l)*sx,line,l-view,0,end-l,574);
  g.drawImage(art,start+(l-x)*sx,line,(end-l)*sx,art.naturalHeight-line,l-view,574,end-l,146);
  g.restore();
 }
 function canvas(w,h){
  if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(w,h);
  if(typeof document==='undefined'||!document.createElement)return null;
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext?c:null;
 }
 const trees=new Map(),banks=new Map();
 function tree(tone,name='yard/oak'){
  const oak=image(name),key=name+tone;
  if(!tone)return oak;
  if(!trees.has(key)){
   const c=name==='yard/oak'?canvas(920,558):canvas(oak.naturalWidth,oak.naturalHeight);if(!c)return oak;
   const b=c.getContext('2d');b.drawImage(oak,0,0,c.width,c.height);
   b.globalCompositeOperation='source-atop';b.fillStyle=tone;b.fillRect(0,0,c.width,c.height);
   trees.set(key,c);
  }
  return trees.get(key);
 }
 // Periodic, world-anchored cloud banks. Sample the relief from above to
 // light the edges of each billow instead of mixing the two panoramas.
 const palettes={
  day:[ [255,253,225],[254,255,253],[206,234,255],[155,207,255],[104,177,234] ],
  dusk:[[255,208,173],[229,150,160],[145,96,168],[91,65,144],[54,45,105]],
  smoke:[[248,111,50],[147,51,38],[82,29,35],[48,19,32],[30,15,31]],
  ash:[[214,188,199],[187,152,176],[149,130,160],[114,99,131],[84,71,103]],
  night:[[239,179,255],[169,132,226],[103,85,171],[67,60,142],[42,38,100]],
  cave:[[145,111,223],[98,71,165],[72,50,122],[48,32,87],[32,19,57]]
 };
 let relief;
 function cloudRelief(){
  const data=new Float32Array(1024*128);
  let seed=371;
  for(let n=4;n<=512;n*=2){
   const step=1024/n,rows=Math.ceil(128/step)+1,weight=min(27,step**.68*2.5);
   const noise=Float32Array.from({length:n*rows},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5);
   const column=new Uint16Array(1024),mix=new Float32Array(1024);
   for(let x=0;x<1024;x++){
    const u=frac(x/step);column[x]=Math.floor(x/step);mix[x]=u*u*(3-2*u);
   }
   for(let y=0;y<128;y++){
    const j=Math.floor(y/step)*n,v=frac(y/step),fy=v*v*(3-2*v);
    for(let x=0;x<1024;x++){
     const i=column[x],fx=mix[x];
     const a=j+i,b=j+(i+1)%n;
     data[y*1024+x]+=((noise[a]*(1-fx)+noise[b]*fx)*(1-fy)+(noise[a+n]*(1-fx)+noise[b+n]*fx)*fy)*weight;
    }
   }
  }
  for(let x=0;x<1024;x++){
   const a=x*PI/512,center=60+6*sin(4*a)+3*sin(16*a);
   const bulge=14*(.5+.5*sin(7*a+sin(9*a)))+6*cos(23*a);
   for(let y=0;y<128;y++){
    const i=y*1024+x;
    const thickness=20+bulge+data[i]*.72;
    data[i]=max(6-abs(y-60),max(13+3*sin(27*a)+2*cos(45*a),thickness)-abs(y-center));
   }
  }
  return data;
 }
 function bank(kind){
  if(banks.has(kind))return banks.get(kind);
  const c=canvas(1024,128);if(!c)return null;
  const b=c.getContext('2d'),colors=palettes[kind],d=relief??=cloudRelief();
  const pixels=b.createImageData(1024,128),out=pixels.data;
  for(let i=0;i<d.length;i++){
   const y=i>>10;
   if(d[i]<-6)continue;
   const light=d[i]-d[i-3072]||0;
   const shade=min(3.999,max(0,2.1+(y-60)*.034-light*.26));
   const k=Math.floor(shade),v=shade-k;
   for(let a=0;a<3;a++)out[4*i+a]=colors[k][a]*(1-v)+colors[k+1][a]*v;
   out[4*i+3]=min(1,max(0,(d[i]+6)/10))*255;
  }
  b.putImageData(pixels,0,0);banks.set(kind,c);return c;
 }
 function ridge(g,kind,view,span){
  const strip=bank(kind);
  if(!strip)return;
  g.save();g.imageSmoothingEnabled=false;
  for(let x=-(view%2048);x<span;x+=2048)g.drawImage(strip,x,-120,2048,256);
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
 // These silhouettes depend only on the tree index. Reuse the local path
 // while the camera moves instead of rebuilding its 112 segments each frame.
 const canopyMasks=new Map();
 function clipCanopy(g,i){
  const cached=canopyMasks.get(i);
  if(cached){g.clip(cached);return}
  const path=typeof Path2D==='function'?new Path2D():g;
  if(path===g)g.beginPath();
  path.moveTo(-370,-200);path.lineTo(520,-200);
  for(let u=520;u>=-372;u-=8)path.lineTo(u,round(39+17*sin(u*.031+i)+8*sin(u*.12)));
  path.closePath();
  if(path===g)g.clip();
  else{canopyMasks.set(i,path);g.clip(path)}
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
  // Let a high jump clear the compact grove's top ledge without resizing the map.
  if(id==='flowers')map.cameraOverscan=120;
  // Camp keeps its short horizontal pier. Other single-floor scenes
  // use their native renderer, including the yard's parallax and the raid.
  if(id==='cave'&&typeof CrystalHeart!=='undefined')
   Object.assign(map,{leafField:CrystalHeart,music:'crystalHeart'});
  if(height===720&&id!=='camp')return;
  const rise=height-720;
  const wing=wings[id],sky=skies[id]||'starflower/canopy';
  const forest=['wind','mushroom','crystal'].includes(id);
  const selfDrawn=forest||id==='flowers'||id==='training';
  const native=map.farmArt||map.hillArt||map.groveArt||map.leafField;
  const stage=map.villageArt;
  const atlas=id==='cave'?'star-crystal/quartz':'walkways';
  const names=rise?Array.from(new Set([wing,sky,selfDrawn?null:atlas].filter(Boolean))):[wing];
  if(id==='camp')names.push('yard/oak');
  else if((wing&&id!=='cave')||['wind','mushroom','crystal'].includes(id))names.push('yard/oak','wind-forest/boughs');
  let ready;
  function images(){
   return ready??=names.map(name=>id==='flowers'&&name===sky?map.groveArt.images()[3]:image(name));
  }
  function floor(hero){
   let y=574;
   for(const b of spans)if(b.y<y&&hero.y<=b.y+.1&&hero.x>b.x-12&&hero.x<b.x+b.w+12)y=b.y;
   return y;
  }
  const wooded=['wind','hill','flowers','training','mushroom','crystal'].includes(id);
  const weather=({fire:'smoke',ruins:'ash',camp:'dusk',trial:'night',crystal:'night',cave:'cave'})[id]||'day';
  function upper(g,view,span,t){
   const dy=StoryCamera.lift();
   if(dy>0){
    const bg=id==='flowers'?map.groveArt.images()[3]:image(sky);
    const visible=Math.min(720,dy);
    if(wooded&&bg.naturalWidth>=span&&bg.naturalHeight>=720){
     // Keep the canopy at native resolution, just like the forest floor.
     const u=min(1,max(0,view/max(1,width-span)));
     const v=min(1,max(0,(rise-dy)/max(1,rise)));
     const sx=round((bg.naturalWidth-span)*u),sy=round((bg.naturalHeight-720)*v);
     g.drawImage(bg,sx,sy,span,visible,0,-dy,span,visible);
    }else{
     const w=round(1830+(width-1280)*.245),h=rise===360?780:max(900,w*.5);
     const daylight=!wooded&&weather==='day';
     const left=round((w-span)*view/(width-span)),sx=bg.naturalWidth/w*(daylight?.6:1);
     const sy=bg.naturalHeight/h*(daylight?.36:1);
     const scroll=round((rise-dy)*(h-720)/rise);
     g.drawImage(bg,left*sx+(daylight?bg.naturalWidth*.2:0),scroll*sy,span*sx,visible*sy,0,-dy,span,visible);
    }
   }
   if(dy>930)return;
   if(wooded){
    const tone=id==='crystal'?'#211453a8':id==='wind'?'#003d4485':null;
    const oak=tree(tone),bough=tree(tone,'wind-forest/boughs');
    for(let i=Math.floor(view/256)-2;i*256<view+span+521;i++){
     const x=i*256-view,h=round(205+42*sin(i*1.9)+24*sin(i*.64));
     g.save();g.translate(x,0);if(i%2)g.scale(-1,1);
     g.save();clipCanopy(g,i);
     g.drawImage(oak,0,0,oak.width||oak.naturalWidth,(oak.height||oak.naturalHeight)*.46,-370,-h+84,890,h);
     g.restore();
     drawFieldAtlas(g,bough,628,2,69,624,152,-248,-20,500,122);
     g.restore();
    }
   }else ridge(g,weather,view,span);
  }
  // Reflect the native walking lane at its last usable column. The
  // horizontal extension never introduces a second soil or grass line.
  function lane(g,view,span){
   const start=fixed-88;
   if(view+span<=start)return;
   const art=map.yard?map.yard.images()[1]:(stage||native).images()[0];
   const [sy,sh,ratio]=({homeYard:[127,164,1],farm:[591,174,654/673],
    hill:[596,204,549/525],village:[552,164,845/900]})[id]||[556,164,1];
   const size=700,end=view+span,src=art.naturalWidth-88*ratio;
   g.save();g.translate(-view,0);
   g.beginPath();g.moveTo(start,720);
   for(let x=start;x<end+6;x+=6)g.lineTo(x,round(560+3*sin(x*.083)+2*sin(x)));
   g.lineTo(end+6,720);g.closePath();g.clip();
   for(let x=start,i=0;x<end;x+=size,i++){
    if(x+size<=view)continue;
    g.save();g.translate(x+(i%2?0:size),0);if(!(i%2))g.scale(-1,1);
    g.drawImage(art,src-size*ratio,sy,size*ratio,sh,0,556,size,164);
    g.restore();
   }
   g.restore();
  }
  function extend(g,view,span,t){
   const x=fixed-114;
   if(id==='cave'||!wing||view+span<x-700)return;
   const edge=image(wing),w=width-x;
   wingPlate(g,edge,x,w,lines[wing],view,span,id==='camp');
   lane(g,view,span);
   if(view<x+820){
    const tone=({camp:'#22113998',fire:'#47101bd9',ruins:'#392437bc'})[id];
    const anchor=x-view+63;
    g.save();g.translate(anchor,574);
    const size=({village:980,farm:885,hill:1080,flowers:1130,training:970,camp:740})[id]||1030;
    if(['flowers','camp','hill'].includes(id))g.scale(-1,1);
    g.drawImage(tree(tone),-round(size*.36),-round(size*.595),size,round(size*.625));
    if(!tone){
     const fern=image('wind-forest/boughs');
     for(let i=0;i<6;i++){
      const size=40+i*11%31;
      drawFieldAtlas(g,fern,628,2,225,171,104,i*60-175,-size+3,size*1.65,size);
     }
    }
    g.restore();
   }
   g.save();g.translate(x-view,0);
   if(id==='camp'){
    // The lantern on the larger panorama is outside the new dock crop.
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
    drawFieldAtlas(g,art,320,0,k*64,320,64,x-view-2,y-(id==='cave'?5:3),w+4,64);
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
    if(rise){
     upper(g,view,span,t);
     if(!map.yard)steps(g,view,span);
    }
   }
   g.restore();
   if(rise)motes(g,id,view,span,dy,t);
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
