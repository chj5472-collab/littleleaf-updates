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
  if(!save.p.job&&(save.p.gear||save.p.story?.id)&&window.LeafFieldPreview?.slotPortrait){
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
  await Promise.allSettled(art.map(image=>image.decode()));
  if(current())native(save);
 }
 return {show,cancel};
})();

// Fronts are the original 212x333 and 210x330 portraits. Work in a shared
// 254x400 space, with room outside the silhouette for hats, tools and capes.
window.LeafSlotFront=async function(sex,mask,signal,tool){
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
  if(hat===3){
   g.translate(43,-54);g.scale(1.32,1.04);
   g.clip(new Path2D('M0 0H128V107Q100 114 57 96Q34 83 0 112Z'));
   g.drawImage(atlas[3],128,0,128,128,0,0,128,128);
  }else{
   g.translate(127,0);g.rotate(hat===1?.14:.18);g.translate(-127,0);
   if(hat===1){
    g.translate(32,-34);g.scale(1.03,.88);
    g.clip(new Path2D('M0 77Q2 56 39 45Q46 5 93 3Q142 3 149 47Q183 54 187 78Q174 97 150 99Q87 75 30 100Q4 94 0 77Z'));
    g.drawImage(atlas[1],254,775,188,125,0,0,188,125);
   }else{
    g.translate(36,-72);g.scale(.96,.96);
    g.clip(new Path2D('M5 105Q8 81 43 78Q56 32 83 32L118 38Q133 17 157 16Q181 15 188 36Q177 26 168 35L145 58L151 71Q180 54 185 80Q189 122 113 122C58 153 1 139 5 105Z'));
    g.drawImage(atlas[2],441,14,224,145,0,0,224,145);
   }
  }g.restore();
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
