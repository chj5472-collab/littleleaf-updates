'use strict';
// Both images use object-fit: contain and bottom alignment. Keep the layout
// boxes fixed so changing slots never moves the controls or adds scrollbars.
window.alignSlotFeet = (() => {
 let canvas, board, feet, surface, observer;
 function measureFeet(c) {
  // Read only the central boot area, once per portrait draw, ignoring faint shadows.
  const w=Math.round(c.width*.36), h=Math.round(c.height*.4);
  try {
   const rgba=c.getContext('2d').getImageData((c.width-w)>>1,c.height-h,w,h).data;
   for(let y=h-1;y>=0;y--){
    let solid=0;
    for(let x=0;x<w;x++)if(rgba[(y*w+x)*4+3]>=160&&++solid>=4)return c.height-h+y+1;
   }
  } catch { /* Local-file canvases can restrict pixel reads. */ }
  return 340; // drawCharacterFront foot anchor
 }
 function measureBoard(){
  const sample=document.createElement('canvas');
  sample.width=1;sample.height=256;
  try {
   const ctx=sample.getContext('2d');
   ctx.drawImage(board,Math.floor(board.naturalWidth/2),0,1,board.naturalHeight,0,0,1,256);
   const rgba=ctx.getImageData(0,0,1,256).data;
   let top=0,bottom=255;
   while(top<bottom&&rgba[top*4+3]<170)top++;
   while(bottom>top&&rgba[bottom*4+3]<170)bottom--;
   if(bottom>top)return (top+(bottom+1-top)*.32)/256;
  } catch { /* Fall back to the top face of the unpadded pedestal. */ }
  return .32;
 }
 function place(){
  if(canvas.hidden||!board.naturalWidth||!canvas.offsetHeight)return;
  canvas.style.removeProperty('--slot-foot-offset');
  const c=canvas.getBoundingClientRect(), b=board.getBoundingClientRect();
  if(!c.height||!b.height)return;
  surface??=measureBoard();
  const boardHeight=Math.min(b.height,b.width*board.naturalHeight/board.naturalWidth);
  const floor=b.bottom-boardHeight*(1-surface);
  const scale=Math.min(c.width/canvas.width,c.height/canvas.height);
  const baseline=c.bottom-(canvas.height-feet)*scale;
  canvas.style.setProperty('--slot-foot-offset',((floor-baseline)*canvas.offsetHeight/c.height)+'px');
 }
 return c=>{
  if(canvas!==c){
   board=c.parentElement.querySelector('.slot-pedestal');
   if(!board)return;
   canvas=c;
   board.addEventListener('load',()=>{surface=undefined;place()});
   observer=new ResizeObserver(place);
   for(const el of [canvas,board,c.parentElement])observer.observe(el);
   window.addEventListener('resize',place);
  }
  feet=measureFeet(c);
  place();
 };
})();

// Slot buttons are rebuilt on return to the title. Never publish a late frame.
window.LeafSlotPreview=(()=>{
 let active;
 function cancel(){
  active?.abort();
  active=null;
 }
 async function show(canvas,save,native,visible){
  cancel();
  const owner=active=new AbortController(),signal=owner.signal;
  const current=()=>!signal.aborted&&visible();
  const g=canvas.getContext('2d');
  g.clearRect(0,0,canvas.width,canvas.height);
  if((!save.p.job&&(save.p.gear||save.p.story?.id)||save.p.job&&!save.p.secondJob&&(save.p.gear?.firstEquipped||save.p.gear?.equipped||save.p.equipment?.weapon||save.p.equipment?.armor))&&window.LeafFieldPreview?.slotPortrait){
   try{
    const frame=await window.LeafFieldPreview.slotPortrait(save,signal);
    if(!current())return;
    if(frame){
     const {surface,x,y,height}=frame,unit=124*1.8/.85/height;
     g.save();
     try{
      g.imageSmoothingEnabled=true;
      g.imageSmoothingQuality='high';
      g.drawImage(surface,180-x*unit,340-y*unit,surface.width*unit,surface.height*unit);
     }finally{g.restore()}
     window.alignSlotFeet(canvas);
     return;
    }
   }catch(error){
    if(!current())return;
    console.warn('저장된 장비 그림을 불러오지 못했어요.',error);
   }
  }
  // Existing class-specific fronts and pre-story slots retain their native renderer.
  if(!current())return;
  const art=native(save);
  await Promise.allSettled(art.map(image=>image.decode?.()));
  if(current())native(save);
 }
 return {show,cancel};
})();

// The starter atlases contain opaque parchment. Trace the outside edge of the
// wearable art, keeping the complete straw brim below its band. All positions
// are relative to the same 254-wide front view, including the headroom above it.
function drawStarterCrown(g,hat,art){
 const rim=(crop,path,ink)=>{
  const outline=new Path2D(path);
  g.save();g.clip(outline);
  g.drawImage(art,...crop,0,0,crop[2],crop[3]);
  g.restore();
  g.strokeStyle=ink;g.lineWidth=2.4;g.lineJoin='round';g.stroke(outline);
 };
 if(hat===1){
  g.translate(127,0);g.rotate(.035);g.scale(1.02,.74);g.translate(-94,-47);
  rim([254,775,188,125],
   'M1 76Q1 56 43 44C49 10 72 4 97 4Q137 3 147 44Q187 55 187 76C187 103 139 120 95 120C46 120 1 103 1 76Z','#673511');
 }else if(hat===2){
  g.translate(127,0);g.rotate(.12);g.scale(.96,.96);g.translate(-95,-79);
  rim([441,14,224,145],
   'M5 106Q9 83 43 78Q55 28 88 33L118 38Q137 15 159 16Q181 15 188 36Q178 27 169 35L143 58L151 71Q179 53 185 80Q190 122 113 122C58 153 2 139 5 106Z','#432316');
 }else{
  g.translate(43,-54);g.scale(1.32,1.04);
  // Cover the hair with the visor, leaving only its short lower lip.
  g.clip(new Path2D('M0 0H128V114Q115 119 101 111Q77 107 58 98Q32 84 6 113L0 112Z'));
  g.drawImage(art,128,0,128,128,0,0,128,128);
 }
}
window.LeafSlotFront=async function(sex,mask,signal,tool){
 if(window.LeafFrontView&&mask){
  try{return await window.LeafFrontView.draw('adventurer',sex,window.LeafFrontView.starter(mask),null,signal,tool)}
  catch(error){console.warn('정면 리소스를 불러올 수 없어 기존 그림을 사용합니다.',error)}
 }
 const tier=i=>!(mask&(1<<i))?0:mask&(1<<(14+i))?3:mask&(1<<(7+i))?2:1;
 const [blade,hat,shirt,pants,gloves,boots,cape]=[0,1,2,3,4,5,6].map(tier);
 const female=sex==='female',body=portraitLayer(sex+'-front');
 const atlas=[null,...['village','camp-atlas','hunt'].map((name,i)=>{
  if(![hat,blade].includes(i+1))return null;
  const image=new Image();image.src='gear/'+name+'.webp';return image;
 })];
 await Promise.all([body,...atlas.filter(Boolean)].map(image=>image.decode()));
 if(signal.aborted)return;
 const surface=document.createElement('canvas');surface.width=800;surface.height=960;
 const g=surface.getContext('2d');g.scale(2,2);g.translate(73,74);
 const ink='#42251f',gold='#edb854',cream='#ffe9af';
 function shape(d,fill,edge=ink,w=2){
  const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}
  if(edge){g.lineWidth=w;g.strokeStyle=edge;g.stroke(p)}
 }
 function both(fn){g.save();fn();g.translate(254,0);g.scale(-1,1);fn();g.restore()}
 function gem(x,y,r,color){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();g.lineWidth=1.6;g.strokeStyle=ink;g.stroke()}
 if(cape){
  const dark=['','#77533f','#22281c','#181c59'][cape],mid=['','#c79d73','#48522b','#3448ad'][cape],light=['','#f1d8ac','#778344','#569afa'][cape];
  const trim=cape===3?'#88ffff':gold;
  both(()=>{
   const grad=g.createLinearGradient(20,0,100,0);
   [light,mid,dark,mid,dark].forEach((v,i)=>grad.addColorStop(i/4,v));
   shape('M128 124 L81 134 Q44 207 17 310 Q30 322 54 320 Q81 341 128 333',grad,dark,3);
   shape('M20 302 Q39 316 57 312 Q80 332 128 325',null,trim,3);
   shape('M46 311 L70 227 L55 309Z',dark,null);
  });
 }
 // The stock sword is baked into the left side. Restore the bare fist from
 // the other hand so an empty slot never shows a weapon.
 g.save();g.clip(new Path2D('M0 0H254V400H0V330L66 330L69 279L78 260L69 245L40 223H0Z'));
 g.drawImage(body,0,0,254,400);g.restore();
 g.save();g.clip(new Path2D('M37 232L66 232L77 253L76 280H34Z'));
 g.translate(254,0);g.scale(-1,1);g.drawImage(body,0,0,254,400);g.restore();
 // Preserve the original linework and highlights when tinting cloth and leather.
 const pixels=g.getImageData(146,148,508,800),a=pixels.data;
 function tint(d,colors){
  if(!colors)return;
  const stencil=document.createElement('canvas');stencil.width=508;stencil.height=800;
  const s=stencil.getContext('2d');s.scale(2,2);s.fill(new Path2D(d),'evenodd');
  const m=s.getImageData(0,0,508,800).data;
  for(let i=0;i<a.length;i+=4)if(m[i+3]>100&&a[i+3]){
   const f=Math.max(0,Math.min(2,((a[i]*.3+a[i+1]*.6+a[i+2]*.1)-24)/95));
   const k=Math.min(1,Math.floor(f));
   for(let b=0;b<3;b++)a[i+b]=colors[k][b]*(1-f+k)+colors[k+1][b]*(f-k);
  }
 }
 const brown=[[38,21,21],[126,68,39],[235,161,86]],cloth=[[46,28,26],[202,165,129],[255,241,214]];
 tint('M52 186L75 141L96 136L126 159L159 136L181 143L201 186L165 197L182 247L141 264L126 226L112 264L74 247L91 197Z M86 201H168V221H86Z',
  [null,cloth,brown,[[16,31,42],[32,133,144],[160,246,206]]][shirt]);
 tint('M76 252L113 263L127 233L142 263L178 252L187 331H67Z',
  [null,[[35,20,17],[165,91,49],[242,172,96]],[[22,17,21],[86,52,40],[164,110,76]],[[23,27,20],[113,131,60],[221,231,105]]][pants]);
 tint('M48 327H205V400H48Z',[null,brown,[[25,17,20],[81,41,31],[172,105,54]],[[52,18,27],[177,45,42],[255,155,78]]][boots]);
 tint('M55 209L80 216L76 276H43Z M199 209L174 216L178 276H211Z',
  [null,cloth,[[31,19,17],[94,47,25],[174,105,55]],[[15,34,26],[41,101,68],[125,189,98]]][gloves]);
 g.save();g.resetTransform();g.putImageData(pixels,146,148);g.restore();
 both(()=>{
  if(pants===1)shape('M82 287L101 284L104 306L84 308Z','#bd8854','#703f2b');
  if(pants===2){gem(96,303,14,'#844728');gem(96,298,3,gold)}
  if(pants===3){shape('M96 279L109 298L98 316L82 301Z','#a7c637','#41401d');shape('M97 284L98 310',null,'#637321')}
  if(boots){
   shape('M72 335L111 336L110 347L72 346Z',boots===3?'#ec5340':'#613520',boots===3?cream:ink);
   shape('M74 357L109 358L108 368L73 367Z','#5d3421');
   shape('M84 356H97V369H84Z',null,gold,3);
  }
  if(gloves){
   shape('M53 211L81 217L76 231L50 225Z',['','#efd4aa','#623825','#a13a26'][gloves]);
   shape('M51 223L77 229',null,gloves===1?'#b38a6a':gold,3);
   if(gloves>1)gem(65,220,4,gold);
  }
  if(shirt>1){
   shape('M72 145L91 137L106 157L92 170L64 163Z',shirt===2?'#754127':'#f0dbad');
   shape('M67 161L92 167L104 156M81 242L109 251L123 222',null,gold,2);
   gem(88,159,3,gold);
  }
 });
 if(shirt){
  shape('M127 163V201',null,shirt===1?'#865332':gold,3);
  for(let y=172;y<198;y+=9)gem(127,y,2.6,gold);
  if(shirt===3)shape('M90 198L158 146L164 152L102 203Z','#794328',gold);
 }
 if(cape){
  both(()=>shape('M127 147Q94 113 75 138L64 154L96 146L127 164Z',['','#dfbd91','#485427','#3449ae'][cape],cape===3?'#87ecff':ink));
  gem(127,155,9,gold);gem(127,155,5,cape===3?'#54dfef':'#a44c23');
 }
 if(hat){
  g.save();
  drawStarterCrown(g,hat,atlas[hat]);
  g.restore();
 }
 if(tool||blade){
  // Route the handle behind the fingers.
  g.save();g.clip(new Path2D('M-73 -74H327V406H-73Z M52 249Q45 258 56 266L67 259L65 251Z'),'evenodd');
 }
 if(tool)tool(g,57,260,2.55,1.12);
 else if(blade){
  g.save();
  if(blade===3)g.drawImage(atlas[3],0,0,128,128,-20,241,95,95);
  else{
   g.translate(52,271);const scale=blade===2?.81:.65;g.scale(scale,scale);g.translate(-78,-71);
   g.clip(new Path2D('M27 160L39 119L80 76L69 68L78 58L93 60L119 26L129 16L144 19L152 32L148 43L116 74L125 87L119 101L106 95L74 132Z'));
   if(blade===1)g.drawImage(atlas[1],55,745,170,170,0,0,170,170);
   else g.drawImage(atlas[2],251,8,165,172,0,0,170,170);
  }g.restore();
 }
 if(tool||blade)g.restore();
 return {surface,x:400,y:948,height:800};
};

// Actual first-job gear only. A fitting, a retired ID or another slot's
// active actor must never supply a layer to either portrait.
window.LeafFrontHat=function(g,hat,stamp,paint,mirror){
 const steel='#c3c4ce',gold='#dda85d';
 if(hat){
  if(hat.starter){
   const w=[166,154,165][hat.stage],h=[136,115,143][hat.stage];
   stamp(hat,-w/2,hat.stage===1?-35:-54,w,h,hat.stage===2?'M-90 -64H90V67L40 52Q0 40 -40 52L-90 72Z':null);
  }else if(!hat.warriorBasic){
   const high=hat.set==='rabbit'||hat.set==='fairy';
   stamp(hat,-68,high?-76:-41,136,hat.set==='rabbit'?133:high?147:116);
  }else{
   switch(hat.tier){
    case 0:stamp(hat,-73,-19,146,126,'M-72 -25H72V92H49L40 47Q0 28 -40 47L-49 92H-72Z');break;
    case 1:stamp(hat,-76,-25,152,142,'M-80 -30H80V57L33 47L-26 47L-43 117H-80Z');break;
    case 2:stamp(hat,-83,-44,166,141,'M-90 -49H90V100H39L32 52L8 49L0 70L-8 49L-32 52L-39 100H-90Z');break;
    case 3:stamp(hat,-78,-24,156,148,'M-80 -30H80V64L41 47H-41L-80 64Z');break;
    case 4:
     stamp(hat,-65,-70,132,165,'M-5 -73H72V-4L48 13L-10 4Z');
     const chrome=g.createLinearGradient(-56,0,56,0);
     ['#494350','#c3b9ae','#fff5e9','#a098a2','#4e4555'].forEach((v,i)=>chrome.addColorStop(i/4,v));
     paint('M-55 46Q-52 -10 0 -10Q52 -10 55 46L0 35Z',chrome);
     paint('M-5 -9L5 -9L7 35L0 58L-7 35Z',steel);
     paint('M-54 39L0 29L54 39L53 51L0 40L-53 51Z',chrome);
     paint('M0 25L8 35L0 46L-8 35Z','#aa2c3b',gold,2);
     mirror(()=>paint('M-53 47L-41 46L-34 77L-45 89L-52 74Z',steel));
   }
  }
 }
};
window.LeafJobFront=async function(actor,sex,signal){
 const api=window.LeafFirstJob;
 if(!api?.eligible(actor))return;
 const gear=actor.gear?.version===1?api.load(actor,true).items:{};
 if(window.LeafFrontView&&(Object.keys(gear).length||actor.equipment?.weapon||actor.equipment?.armor)){
  try{return await window.LeafFrontView.draw(actor.job,sex,gear,actor.equipment,signal)}
  catch(error){console.warn('직업 정면 리소스를 불러올 수 없어 기존 그림을 사용합니다.',error)}
 }
 if(!Object.keys(gear).length)return;
 const starter=await api.starterReady?.(gear);
 const shared=window.LeafSharedArmor;
 if(actor.job!=='warrior'){
  const profile={fighter:window.LeafFighterParts,mage:window.LeafMageParts,archer:window.LeafArcherParts}[actor.job];
  // The unarmed archer pack contains movement only. Strip bow pixels
  // from its matching front view using the existing part mask.
  const bareArcher=actor.job==='archer'&&!actor.equipment?.weapon;
  const kit=bareArcher?'shortbow':actor.equipment?.weapon??'unarmed';
  const pack=await (profile.loadPack??profile.load)(sex,kit,signal);
  const sheet=[...pack.values()].find(s=>s.move==='front'&&s.kit===kit);
  if(!sheet||signal.aborted)return;
  const image=new Image();image.src=sheet.path;
  await Promise.all([image.decode(),shared.ready]);
  if(signal.aborted)return;
  // The shared field renderer has no space above the hair on a front sheet.
  // Fit inherited crowns separately, without shrinking them to the top row.
  const crown=gear.hat?.starter&&starter?.hatArt;
  const look=crown?{...gear,hat:null}:gear;
  const layer=shared.render(image,sheet,0,look),f=window.LeafJobLayers.frame(sheet,0);
  if(bareArcher){
   const {l,t,W,H,mask}=sheet.frames[0],ctx=layer.image.getContext('2d');
   const pixels=ctx.getImageData(l,t,W,H);
   for(let i=0;i<mask.length;i++)if([6,11,12,13].includes(mask[i]))pixels.data[4*i+3]=0;
   ctx.putImageData(pixels,l,t);
  }
  const height=Math.max(f.ref,f.h*.86,f.w*.75);
  if(crown){
   const head=window.LeafHatFit.job(sheet,0);
   const unit=head.width/142,anchor=head.y-head.width*.16;
   const top=Math.max(0,Math.ceil(110*unit-anchor));
   const left=Math.max(0,Math.ceil(128*unit-head.x));
   const surface=document.createElement('canvas');
   surface.width=Math.max(f.w,Math.ceil(head.x+128*unit))+left;
   surface.height=f.h+top;
   const g=surface.getContext('2d');
   g.drawImage(layer.image,left,top);
   g.translate(head.x+left,anchor+top);g.scale(unit,unit);g.translate(-127,-54);
   drawStarterCrown(g,gear.hat.stage+1,crown);
   return {surface,x:f.root[0]+left,y:f.root[1]+top,height};
  }
  return {surface:layer.image,x:f.root[0],y:f.root[1],height};
 }
 const body=portraitLayer(sex+'-unarmed','warrior');
 const [atlas]=await Promise.all([api.basicIcons(),body.decode?.(),shared.ready]);
 if(signal.aborted)return;
 const {hat,shirt,pants,boots,gloves,cape,weapon}=gear;
 const surface=document.createElement('canvas');surface.width=960;surface.height=900;
 const g=surface.getContext('2d'),female=sex==='female';
 g.scale(2,2);g.translate(240,82);
 const ink='#311e21',gold='#dda85d',steel='#c3c4ce';
 function paint(d,color,edge=ink,w=1.6){
  const path=new Path2D(d);
  if(color){g.fillStyle=color;g.fill(path)}
  if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke(path)}
 }
 function mirror(fn){g.save();fn();g.scale(-1,1);fn();g.restore()}
 function stamp(it,x,y,w,h,clip){
  g.save();if(clip)g.clip(new Path2D(clip));
  if(it.warriorBasic)g.drawImage(atlas,...it.rect,x,y,w,h);
  else shared.stamp(g,it,x,y,w,h);
  g.restore();
 }
 // Work in the 360-high unarmed frame. Keep its face, fingers, sleeves,
 // belt, folds and seams, then add fitted pieces at the joint anchors.
 const width=360*body.naturalWidth/body.naturalHeight;
 // Female hair extends to the left of the torso. Center the clothes on the spine.
 const spine=female?7:0;
 g.translate(spine,0);
 g.drawImage(body,-width/2-spine,0,width,360);
 const pixels=g.getImageData(240,82,480,720),data=pixels.data;
 const metal=[156,158,173],hide=[136,80,46],fur=[185,166,156];
 const tone=(it,palette)=>it?.rgb??palette[it?.tier];
 const colors=[
  tone(shirt,[hide,[195,126,56],[105,119,152],[61,87,65],metal])||(!actor.equipment?.armor?[104,98,52]:null),
  tone(pants,[[207,174,129],[88,60,90],[84,76,86],[65,57,55],metal]),
  tone(gloves,[hide,fur,[94,67,56],[119,92,79],metal]),
  boots?.starter&&boots.stage===2?[119,58,36]:tone(boots,[hide,[87,60,44],fur,[96,71,60],metal])
 ];
 for(let i=0;i<data.length;i+=4){
  if(!data[i+3])continue;
  const x=Math.abs((i/4%480)/2-120-spine),y=Math.floor(i/1920)/2-41;
  let part=-1;
  if(y>=284)part=3;
  else if(y>=218&&x<(y>=246?58:45)&&y>=231-x*.28)part=1;
  else if(x>44&&x<72&&y>=(female?184:191)&&y<(female?240:246))part=2;
  else if(y>=(female?106:120)&&y<=(female?220:233)&&
    (x<28&&y<176||x<39&&y>195||x>=27&&x<55&&y>=(female?109:122)&&y<=(female?132:153)))part=0;
  const rgb=colors[part];if(!rgb)continue;
  const v=(data[i]*3+data[i+1]*6+data[i+2])/10;
  if(v<27)continue;
  const t=Math.min(1,v/(part===0?161:113)),light=Math.max(0,(v-164)/104);
  for(let j=0;j<3;j++)data[i+j]=rgb[j]*t+(255-rgb[j])*light;
 }
 g.save();g.resetTransform();g.putImageData(pixels,240,82);g.restore();
 // Keep trim inside the original silhouette, before painting anything behind it.
 g.save();g.globalCompositeOperation='source-atop';
 if(shirt){
  const y=female?104:118;
  g.save();g.translate(0,y);
  // Fit the breast panel between the arms, leaving the waist unobstructed.
  stamp(shirt,-42,-2,84,82,'M-27 1L0 10L27 1L23 34L27 54L0 60L-27 54L-23 34Z');
  if(shirt.tier===2||shirt.tier===4||shirt.set&&!shirt.warriorBasic){
   mirror(()=>stamp(shirt,-57,-3,99,90,'M-56 26Q-47 -2 -28 1L-20 17L-36 33Z'));
  }
  g.restore();
 }
 if(pants?.tier===4||pants?.tier===2||pants?.set==='moon'){
  const accent=pants.tier===4?steel:pants.tier===2?'#63535b':'#8f54ba';
  mirror(()=>{
   paint('M16 264L31 256L45 265L41 280L25 285L17 277Z',accent);
   paint('M19 265L31 260L41 266L30 267L25 281Z','#fff7',null);
  });
 }
 if(boots){
  mirror(()=>{
   if(boots.warriorBasic){
    const trim=[hide,gold,'#f0e4dc',steel,steel][boots.tier];
    paint('M-52 289L-19 288L-19 299L-50 301Z',trim);
    if(boots.tier>=3){
     paint('M-49 301L-21 300L-23 328L-34 335L-47 328Z','#81787b');
     paint('M-46 304L-32 303L-36 330Z',steel,null);
    }else paint('M-45 308L-23 319M-23 308L-46 321',null,trim,2);
   }else{
    const red=boots.starter&&boots.stage===2;
    const trim=red?'#ffdda0':gold;
    if(red){
     const fold=g.createLinearGradient(-52,0,-15,0);
     ['#79212a','#e65244','#a32628','#671520'].forEach((v,i)=>fold.addColorStop(i/3,v));
     paint('M-53 285Q-34 290 -15 285L-16 301Q-24 307 -34 301Q-44 307 -52 301Z',fold,trim,1.8);
     paint('M-34 290L-30 295L-34 300L-38 295Z',trim);
    }
    paint('M-51 316L-17 314L-17 322L-51 324Z','#5f3224');
    paint('M-40 315L-31 314L-31 322L-40 323Z',null,trim,2);
   }
  });
 }
 if(gloves){
  mirror(()=>{
   g.save();g.translate(female?-56:-53,female?198:205);g.rotate(.24);
   const leaf=gloves.starter&&gloves.stage===2;
   const cuff=g.createLinearGradient(-12,0,12,0);
   const shades=leaf?['#592420','#c44a32','#752719']:gloves.warriorBasic&&gloves.tier>=3?['#43404b','#ebe6db','#625961']:['#502c21','#ab7350','#5a3126'];
   shades.forEach((v,i)=>cuff.addColorStop(i/2,v));
   paint('M-12 -8Q0 -5 12 -8L11 5Q0 10 -12 5Z',cuff);
   paint('M-11 -6Q0 -3 11 -6M-10 4Q0 8 10 4',null,gold,1.5);
   paint('M0 -4L4 0L0 5L-4 0Z',leaf?'#90c664':gold);
   g.restore();
  });
 }
 g.restore();
 if(cape){
  g.save();g.globalCompositeOperation='destination-over';
  if(cape.starter){
   const [light,mid,dark]=[['#ffdfac','#c79d73','#77533f'],['#94a061','#485427','#22281c'],['#88ceff','#3449ae','#181c59']][cape.stage];
   mirror(()=>{
    const fabric=g.createLinearGradient(-88,0,0,0);
    [light,mid,dark,mid,dark].forEach((color,i)=>fabric.addColorStop(i/4,color));
    paint('M1 136Q-38 90 -47 135L-92 284Q-59 302 1 310Z',fabric);
    paint('M-90 280Q-59 298 0 306',null,light,3);
   });
  }else stamp(cape,-112,105,224,208);
  g.restore();
 }
 if(hat?.starter&&starter?.hatArt){
  g.save();g.translate(female?3:0,female?1:17);g.scale(.88,.87);g.translate(-127,0);
  drawStarterCrown(g,hat.stage+1,starter.hatArt);g.restore();
 }else if(hat)window.LeafFrontHat(g,hat,stamp,paint,mirror);
 const kit=weapon?.kit??actor.equipment?.weapon;
 const tier=weapon?.tier??-1;
 const inlay=[steel, gold,'#91d7ff','#b1c29f','#ffc07a'][tier]??gold;
 function sword(left){
  g.save();if(!left)g.scale(-1,1);
  g.translate(female?-60:-58,female?223:230);g.rotate(.55);
  if(kit==='greatsword'&&weapon){
   g.rotate(-Math.PI/4);g.scale(1.43,1.43);
   stamp(weapon,-76,-18,96,96);
  }else{
   const big=kit==='greatsword',curve=tier===1||tier===3&&kit==='dualBlades';
   if(big)g.scale(1.55,1.22);
   const grad=g.createLinearGradient(-11,0,11,0);
   [steel,'#fffef3','#a09ca5','#544f66'].forEach((c,i)=>grad.addColorStop([0,.47,.5,1][i],c));
   paint(curve?'M-9 12Q-5 83 -36 110Q5 98 10 12Z':tier===2?'M-11 13L-7 30L-13 40L-6 94L0 111L6 94L13 40L7 30L11 13Z':'M-9 12L-6 91L0 111L6 91L9 12Z',grad);
   paint('M-4 -22H4V14H-4Z',['#74452b','#9e542a','#374570','#394529','#8e2630'][tier]||hide);
   paint('M-21 18L-17 9L0 6L17 9L21 18L0 14Z',inlay);
   if(tier===2||tier===4)paint('M-4 12L0 6L4 12L0 20Z',tier===2?'#3981af':'#a32728');
  }
  // The grip passes under the original clenched fingers.
  g.restore();
 }
 if(weapon?.starter){
  g.save();g.translate(female?-60:-58,female?223:230);g.beginPath();g.rect(-100,-30,140,130);g.moveTo(9,0);g.arc(0,0,9,0,2*Math.PI);g.clip('evenodd');
  stamp(weapon,-76,-20,98,98);g.restore();
 }
 if(['greatsword','dualBlades','swordShield'].includes(kit)){
  g.save();g.beginPath();g.rect(-240,-82,480,450);
  for(const x of (female?[-60,60]:[-58,58])){g.moveTo(x+9,female?223:230);g.ellipse(x,female?223:230,9,8,0,0,Math.PI*2)}
  g.clip('evenodd');sword(true);if(kit==='dualBlades')sword(false);g.restore();
  if(kit==='swordShield'){
   g.save();g.translate(63,female?238:245);
   if(weapon){
    const masks=['M31 60A30 32 0 1 0 91 60A30 32 0 1 0 31 60','M61 13L94 48L67 91L33 54Z','M34 16Q60 5 88 16V92H34Z','M15 27L42 20L74 28Q74 67 43 94Q13 76 15 27Z','M17 27L47 18L75 27Q75 69 47 94Q18 71 17 27Z'];
    g.scale(1.54,1.54);g.translate(tier<3?-61:-46,-54);
    if(tier===0&&weapon.warriorBasic){
     // The catalog blade crosses the upper left rim. Reflect the clean half.
     g.save();g.clip(new Path2D(masks[0]));
     g.drawImage(atlas,weapon.rect[0]+61,weapon.rect[1],31,96,61,0,31,96);
     g.translate(122,0);g.scale(-1,1);
     g.drawImage(atlas,weapon.rect[0]+61,weapon.rect[1],31,96,61,0,31,96);
     g.restore();
    }else stamp(weapon,0,0,96,96,masks[tier]);
   }else{
    paint('M-41 -37L0 -48L41 -37Q42 19 0 55Q-42 19 -41 -37Z','#6a3828',gold,5);
    paint('M-5 -32H5V-13H23V-4H5V27H-5V-4H-23V-13H-5Z',gold);
   }
   g.restore();
  }
 }
 return {surface,x:480,y:884,height:720};
};
