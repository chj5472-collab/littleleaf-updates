'use strict';
// Shared all-region HUD. The entire map is projected from live world coordinates;
// only the decorative background and stationary terrain are cached.
window.LeafMinimap=(()=>{
 const finite=Number.isFinite,clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 let cached=null;
 const rect=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.max(1,Math.round(w)),Math.max(1,Math.round(h)))};
 function poly(g,pts,color,stroke=null,w=1){
  g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);g.closePath();
  g.fillStyle=color;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.lineJoin='round';g.stroke()}
 }
 function circle(g,x,y,r,color,stroke,w=1){
  g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=color;g.fill();
  if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke()}
 }
 const palettes={
  forest:['#102f26','#1a4736','#123a2d','#204936','#507238','#a1bf52','#e1d294','#553e27'],
  town:['#102d23','#235039','#15382b','#244e35','#657d3e','#bbd36a','#e7ce92','#67452a'],
  cave:['#181f32','#303c54','#202b43','#39445d','#596b88','#9dc7c9','#ceceeb','#453650'],
  fire:['#341e22','#59402e','#382720','#6b4633','#7f6a47','#dda365','#e8c580','#583828'],
  water:['#142f3b','#275663','#183b4a','#2b5560','#50796e','#a8d4a1','#dddec0','#4d533b'],
  stone:['#232e2b','#445146','#2a3a34','#455a46','#697d65','#b2c59a','#ddce9a','#575044']
 };
 function theme(map){
  const id=map.storyId||'',style=String(map.journey?.style||'');
  if(['village','windhaven','boriyeoul','caldeonCity','leafHarbor','home','homeYard','camp'].includes(id)||map.cityDistrict||map.journey?.i===0||map.room||map.capitalStage!=null&&!map.mob)return 'town';
  if(id==='fire'||id==='ruins'||/cinder|ember|ash/.test(style+id))return 'fire';
  if(id==='ag_under')return 'town';
  if(id.startsWith('ag_'))return 'stone';
  if(/cave|crystal|frost|vault/.test(id+style)||map.journey?.i===6)return 'cave';
  if(/water|tide|salt|coral|reef|stillwater/.test(id+style))return 'water';
  if(/stone|ridge|trial|wall|peak/.test(id+style))return 'stone';
  return 'forest';
 }
 function projection(d,width,height){
  const margin=width<210?9:12,top=Math.min(d.ground-260,...d.platforms.filter(b=>!b.movingTerrain&&finite(b.y)).map(b=>b.y-110),...(d.map.traversal?.movers||[]).map(b=>Math.min(b.y,b.toY??b.y)-110));
  const left=margin,right=width-margin,base=height-10,upper=height<45?8:12;
  return {x:x=>left+clamp(x/Math.max(1,d.world),0,1)*(right-left),
   y:y=>upper+clamp((y-top)/(d.ground-top),0,1)*(base-upper),base,top};
 }
 function landmarks(map){
  const id=map.storyId,items=[];
  const add=(kind,x)=>{if(finite(x))items.push({kind,x})};
  // Building locations remain visible even when an NPC temporarily leaves.
  if(id==='boriyeoul'&&map.harvest){add('bakery',380);add('house',1840);add('potion',2910)}
  else if(id==='village'){add('house',320);add('bakery',1208);add('forge',1682);add('potion',2573)}
  else if(id==='fire'||id==='ruins'){/* destroyed buildings, not functioning shops */}
  else if(id==='homeYard')add('house',map.yard?.door?.x);
  else if(id==='camp')add('tent',map.campMerchant?.counterX??map.shop?.x);
  else if(map.cityDistrict==='square'){add('shop',398);add('house',1372);add('hall',2475)}
  else if(map.cityDistrict==='hall')add('hall',535);
  else if(map.journey?.i===0){add('forge',330);}
  else if(Array.isArray(map.shops))for(const s of map.shops){
   const target=String(s.target||s.npcId||'');
   add(/general|potion|mia/.test(target)?'potion':/smith|weapon/.test(target)?'forge':'shop',s.x);
  }else if(map.shop)add('shop',map.shop.x);
  else if(map.room)add('hall',map.width/2);
  if(map.spring&&!map.spring.dry)add('spring',map.spring.x);
  return items;
 }
 // Original tiny pixel-art silhouettes, independent of the world art atlas.
 function building(g,x,y,kind,size){
  const u=size/24,xx=Math.round(x-size/2),yy=Math.round(y-size);
  g.save();g.translate(xx,yy);g.scale(u,u);
  const r=(a,b,w,h,c)=>rect(g,a,b,w,h,c),dark='#3b281c',timber='#754a2b',lit='#ffcf76';
  if(kind==='spring'){
   r(4,19,16,4,'#7b8581');r(2,16,20,4,'#b1c2b3');r(5,14,14,3,'#285f69');
   r(10,5,4,12,'#8fb5b4');r(6,10,12,3,'#72cad9');r(4,12,2,5,'#69e3ec');r(18,12,2,5,'#69e3ec');
   r(11,2,2,4,'#c1ffff');r(8,7,8,3,'#b5f3f0');g.restore();return;
  }
  if(kind==='tent'){
   poly(g,[[1,21],[12,3],[23,21]],'#825a39',dark);poly(g,[[4,20],[12,5],[19,20]],'#d7b46e');poly(g,[[9,21],[12,12],[16,21]],'#432c21');g.restore();return;
  }
  const roof=kind==='forge'?'#3b6b83':kind==='potion'?'#725b91':kind==='hall'?'#647858':'#b86b3d';
  const roofHi=kind==='forge'?'#6c9fb2':kind==='potion'?'#b28fc8':kind==='hall'?'#a3b58a':'#e7a064';
  r(2,20,20,3,'#41382c');r(4,9,16,12,dark);r(5,11,14,9,'#c29a63');r(5,11,2,9,timber);r(17,11,2,9,timber);
  r(17,3,3,7,'#676b67');r(16,2,5,2,'#9e9a83');r(8,19,9,2,'#765239');
  poly(g,[[1,11],[12,2],[23,11],[21,13],[3,13]],dark);
  for(let row=0;row<4;row++){const inset=8-row*2;r(inset,4+row*2,24-inset*2,2,row%2?roof:roofHi)}
  r(2,11,20,1,roof);r(10,14,5,7,'#5d4029');r(6,14,3,4,lit);r(16,14,3,4,lit);
  r(7,14,1,4,'#875a32');r(17,14,1,4,'#875a32');r(5,18,4,1,'#94754a');r(16,18,4,1,'#94754a');
  r(11,15,1,5,'#7b5838');r(13,17,1,1,'#f3c278');
  for(let a=5;a<20;a+=4)r(a,9,1,1,roofHi);
  if(kind==='bakery'){r(4,12,16,3,'#e7c288');for(let a=4;a<20;a+=4)r(a,12,2,3,'#a74933');r(8,0,8,3,'#f2bf70')}
  if(kind==='forge'){r(9,14,7,7,'#51291d');r(11,17,4,3,'#ff8740');r(12,18,2,2,'#fff0a6')}
  if(kind==='potion'){r(10,0,4,2,'#d2c3c1');r(9,2,6,4,'#472e53');r(10,3,4,2,'#ec86d9');r(11,3,2,1,'#ffe6fb')}
  if(kind==='shop'){r(4,12,16,2,'#b36944');r(8,14,8,4,'#ffe2aa')}
  g.restore();
 }
 function landscape(g,width,height,pal,type){
  const sky=g.createLinearGradient(0,0,0,height);
  sky.addColorStop(0,pal[0]);sky.addColorStop(1,pal[1]);g.fillStyle=sky;g.fillRect(0,0,width,height);
  // Low-contrast silhouettes, no decoration competes with map pins.
  for(let layer=0;layer<2;layer++)for(let x=-12,i=0;x<width+15;x+=18+layer*8,i++){
   const span=15+((i*17+layer*9)%13),h=Math.max(13,height*(layer?.48:.68)+((i*13+layer*7)%19)-10),bottom=height-5;
   if(type==='cave'||type==='stone'){
    poly(g,[[x-span,bottom],[x,bottom-h],[x+span*.62,bottom-h*.48],[x+span,bottom]],pal[2+layer]);
   }else{
    rect(g,x+span*.4,bottom-h/2,3,h/2,pal[2+layer]);
    rect(g,x+span*.18,bottom-h,span*.65,h*.28,pal[2+layer]);
    rect(g,x,bottom-h*.78,span,h*.44,pal[2+layer]);
    rect(g,x+3,bottom-h*.36,span-5,h*.14,pal[2+layer]);
   }
  }
  for(const [x,dir] of [[4,1],[width-4,-1]]){
   for(let i=0;i<3;i++){
    const px=x+dir*(2+i*3),py=height-4-i*3;
    poly(g,[[px,py],[px+3*dir,py-4],[px+7*dir,py-5],[px+5*dir,py-1]],i%2?'#719246':'#3d713d');
   }
  }
 }
 function ledge(g,x1,x2,y,pal,town=false){
  if(x2<=x1)return;
  rect(g,x1,y,x2-x1,4,pal[7]);
  rect(g,x1,y,x2-x1,1,town?pal[6]:pal[5]);
  rect(g,x1+1,y+1,Math.max(1,x2-x1-2),1,town?'#be9658':pal[4]);
  if(!town)for(let k=x1+3;k<x2-2;k+=7)rect(g,k,y+2,2,1,pal[4]);
 }
 function ladder(g,x,y1,y2,rope){
  if(y2<y1)[y1,y2]=[y2,y1];
  if(rope){rect(g,x-1,y1,2,y2-y1,'#c5ae73');return}
  rect(g,x-2,y1,1,y2-y1,'#c8a56a');rect(g,x+2,y1,1,y2-y1,'#d4ac6c');
  for(let y=y1+2;y<y2;y+=4)rect(g,x-2,y,5,1,'#997346');
 }
 function background(g,d,width,height,pos,pal,type){
  landscape(g,width,height,pal,type);
  const base=pos.base,town=type==='town';
  ledge(g,pos.x(0),pos.x(d.world),base,pal,town);
  for(const b of d.platforms)if(!b.movingTerrain&&finite(b.x)&&finite(b.y)&&b.w>0)ledge(g,pos.x(b.x),pos.x(b.x+b.w),pos.y(b.y),pal,town);
  for(const c of d.map.traversal?.climbs||[])if(finite(c.x)&&finite(c.top)&&finite(c.bottom))ladder(g,pos.x(c.x),pos.y(c.top),pos.y(c.bottom),c.type==='rope');
  if(d.map.streetBuildings){
   // Draw the residential skyline behind the interactive pins, in the cached layer only.
   const roofs={cottage0:'#658ac0',cottage1:'#89a65a',cottage2:'#df8150',cottage3:'#aa739b',homes:'#bd6350',guild:'#628ec1',clock:'#5a9c9b'};
   const u=clamp((width-20)/225,.54,1);
   for(const {kind,x} of d.map.streetBuildings){
    const tall=kind==='guild'||kind==='clock',h=tall?19:kind==='homes'?13:10;
    g.save();g.translate(Math.round(pos.x(x)),base);g.scale(u,u);
    const facade=(cx,level)=>{
     rect(g,cx-3,level+3,6,-level-3,'#482e2a');
     rect(g,cx-2,level+4,4,-level-5,'#bc8b5a');
     for(let j=0;j<4;j++)rect(g,cx-1-j,level+j,2+j*2,1,roofs[kind]);
     rect(g,cx-1,level+5,2,2,'#ffda83');
     rect(g,cx-1,-3,2,3,'#57372f');
    };
    if(tall){facade(-6,-11);facade(6,-11)}
    facade(0,-h);
    g.restore();
   }
  }
  if(height>=48){
   const list=landmarks(d.map).sort((a,b)=>a.x-b.x);
   for(let i=0;i<list.length;i++){
    const item=list[i],x=pos.x(item.x),gap=Math.min(i?x-pos.x(list[i-1].x):Infinity,i+1<list.length?pos.x(list[i+1].x)-x:Infinity);
    const sz=clamp(Math.min(height*.60,(width-18)/Math.max(4,list.length*1.65),gap*1.12),12,36);
    building(g,x,base,item.kind,sz);
   }
  }
 }
 // Small opaque silhouettes stay readable when the terrain is only one pixel tall.
 const colors={w:'#fffef2',b:'#c0c9ff',y:'#ffca2d',o:'#ff8420',r:'#ff3547',p:'#a61d42',g:'#94f64e',G:'#33994d',
  v:'#412455',l:'#d199ff',a:'#73f6ff',t:'#119da7',c:'#c9faff',d:'#20203c',h:'#ffaba1'};
 const patterns={
  flower:['....www....','...bwwwb...','ww..bwb..ww','wwwwwwwwwww','bwwwyyywwwb','.bbwyoywbb.','..wwyyyww..','..wwwbwww..','.wwwb.bwww.','.bww...wwb.','..bb...bb..'],
  farm:['.....g..g..','....Ggg.gg.','.....GggGGg','....yyog...','...ywyoor..','..oooooor..','..oyyooo...','.yoooor....','.oorrr.....','oor........','o..........'],
  fruit:['.....p.gggg','.....pGggG.','..rrrprr...','.rwhrrrrr..','rwwhrrrrrr.','rhrrrrrrrp.','rrrrrrrrrp.','.rrrrrrpp..','.prrrrppp..','..pppppp...'],
  ash:['.......llll','....lllvvvl','..llvvvvvvl','.lvvvdvldvl','.lvvvdldddl','lvvvlldvvvl','lvvlvddddl.','ldldddddl..','.lddllll...','l..........'],
  mushroom_cap:['...hhhh...','..rrwwrr..','.rwrrrrwr.','rrrhrrhrrr','rwrrwwrrwr','pppppppppp','...byyb...','...wwwb...','..bwwwbb..'],
  crystal_fragment:['.....c....','....cwa...','...cwwaa..','..cawaat..','.ccawaat..','.cawaatt..','.caaatt...','.caatt....','..att.....'],
  inspect:['....c....','...cwa...','..cwtwa..','.cwtttwa.','cwttwttwa','.awtttwa.','..awtwa..','...awa...','....a....'],
  scroll:['.yyyyyyyyy','ywwwwwwyoo','ywoooowy..','ywwwwwwy..','ywoooowy..','ywwwwwwy..','ywoowwwy..','ywwwwwwy..','oooooooo..'],
  gate:['...ccc...','..caaac..','.catttac.','.catttac.','cattwttac','catwattac','cataaatac','cataaatac','cataaatac','catttttac','tccccccct','bbddbddbb']
 };
 const reduceMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 const tiles=new Map(),thumbnails=new WeakMap(),sources=new Map();
 function outlined(source){
  const tile=document.createElement('canvas');tile.width=tile.height=28;
  const c=tile.getContext('2d');
  for(const [x,y] of [[0,2],[4,2],[2,0],[2,4],[1,1],[3,1],[1,3],[3,3]])c.drawImage(source,x,y);
  c.globalCompositeOperation='source-in';c.fillStyle='#070d1a';c.fillRect(0,0,28,28);
  c.globalCompositeOperation='source-over';c.drawImage(source,2,2);
  return tile;
 }
 function tileFor(kind){
  if(tiles.has(kind))return tiles.get(kind);
  const red=kind==='red',rows=red?patterns.gate:patterns[kind];
  const paint=red?{...colors,c:'#fff3ce',a:'#ff6255',t:'#c20b35',b:'#ff9580'}:colors;
  const art=document.createElement('canvas');art.width=art.height=24;
  const c=art.getContext('2d');
  rows.forEach((row,j)=>[...row].forEach((k,i)=>{
   if(k!=='.')rect(c,12-row.length+i*2,12-rows.length+j*2,2,2,paint[k]);
  }));
  const tile=outlined(art);tiles.set(kind,tile);return tile;
 }
 // New quest drops reuse their field image. Fixed targets may supply an image
 // or use gear/quest/<itemId>.webp. Render each thumbnail only once per asset.
 function miniature(id,image){
  if(!image&&Object.hasOwn(patterns,id))return tileFor(id);
  if(!image)image=window.LeafMaterials?.get(id)?.image;
  if(!image&&typeof Image!=='undefined'&&/^[\w-]+$/.test(id)){
   if(!sources.has(id)){
    const img=new Image();img.src='gear/quest/'+id+'.webp';sources.set(id,img);
   }
   image=sources.get(id);
  }
  if(image?.naturalWidth&&image.naturalHeight){
   if(!thumbnails.has(image)){
    const art=document.createElement('canvas');art.width=art.height=24;
    const c=art.getContext('2d'),k=24/Math.max(image.naturalWidth,image.naturalHeight);
    const w=Math.max(1,Math.round(image.naturalWidth*k)),h=Math.max(1,Math.round(image.naturalHeight*k));
    c.imageSmoothingQuality='high';c.drawImage(image,Math.floor((24-w)/2),Math.floor((24-h)/2),w,h);
    thumbnails.set(image,outlined(art));
   }
   return thumbnails.get(image);
  }
  return tileFor(Object.hasOwn(patterns,id)?id:/leaf/.test(id)?'ash':/mushroom/.test(id)?'mushroom_cap':'scroll');
 }
 function portal(g,x,y,s,red,pulse){
  g.save();g.shadowColor=red?'#ff2941':'#3bfff8';g.shadowBlur=3+3*pulse;
  g.drawImage(tileFor(red?'red':'gate'),Math.round(x-7*s),Math.round(y-7*s),14*s,14*s);
  g.restore();
 }
 function person(g,x,y,s,quest){
  circle(g,x,y,4.1*s,'#33291b','#ffcc60',1.05*s);
  circle(g,x,y-1.3*s,1.35*s,'#ffce6b');
  g.beginPath();g.arc(x,y+2*s,2*s,Math.PI,0);g.lineTo(x+2*s,y+2.4*s);g.lineTo(x-2*s,y+2.4*s);g.closePath();g.fillStyle='#ffc950';g.fill();
  if(quest){g.font='bold '+Math.round(8*s)+'px sans-serif';g.fillStyle='#fcf5a3';g.strokeStyle='#19251a';g.lineWidth=1.8;g.strokeText('!',x+3*s,y-3*s);g.fillText('!',x+3*s,y-3*s)}
 }
 function boss(g,x,y,s){
  circle(g,x,y-1,3.3*s,'#b89afc','#392453',1.1*s);
  rect(g,x-2*s,y+1*s,4*s,2*s,'#b89afc');rect(g,x-2*s,y-2*s,1.3*s,1.3*s,'#261b34');rect(g,x+.6*s,y-2*s,1.3*s,1.3*s,'#261b34');
 }
 function star(g,x,y,color,s){
  poly(g,[[x,y-3*s],[x+s,y-s],[x+3*s,y],[x+s,y+s],[x,y+3*s],[x-s,y+s],[x-3*s,y],[x-s,y-s]],color,'#352b1c',.9);
 }
 function player(g,x,y,s,dir,overlap){
  const radius=(overlap?7:5)*s;
  const diamond=[[x,y-radius],[x+radius,y],[x,y+radius],[x-radius,y]];
  if(overlap){
   poly(g,diamond,'transparent','#1b251d',3*s);
   poly(g,diamond,'transparent','#ffe128',1.6*s);
  }else poly(g,diamond,'#ffe128','#1b251d',1.5*s);
  // Side-facing arrow, safely above the diamond and distinctive in monochrome.
  const side=dir<0?-1:1,cy=y-8*s;
  poly(g,[[x+side*3.6*s,cy],[x-side*1.8*s,cy-2.6*s],[x-side*1.8*s,cy+2.6*s]],'#8fe96b','#1b321d',.9*s);
 }
 const hoverStates=new WeakMap();
 function hitTest(hits,x,y){
  let result=null,best=1;
  for(const h of hits){
   const distance=((x-h.x)/h.rx)**2+((y-h.y)/h.ry)**2;
   if(distance<=best){best=distance;result=h}
  }
  return result;
 }
 function updateHover(canvas,frame){
  if(!canvas.addEventListener||!canvas.getBoundingClientRect||!document.body)return;
  let state=hoverStates.get(canvas);
  if(!state){
   state={frame:null,point:null,tip:null};
   hoverStates.set(canvas,state);
   state.hide=()=>{if(state.tip)state.tip.hidden=true;canvas.style.cursor=''};
   state.refresh=()=>{
    const {point,frame}=state;
    if(!point||!frame||window.leafLoading)return state.hide();
    const rect=canvas.getBoundingClientRect();
    if(!rect.width||!rect.height||point.x<rect.left||point.x>rect.right||point.y<rect.top||point.y>rect.bottom)return state.hide();
    const hit=hitTest(frame.hits,(point.x-rect.left)*frame.width/rect.width,(point.y-rect.top)*frame.height/rect.height);
    if(!hit)return state.hide();
    if(!state.tip){
     state.tip=document.createElement('div');state.tip.className='leaf-minimap-tooltip';
     state.tip.setAttribute('role','tooltip');document.body.appendChild(state.tip);
    }
    if(state.tip.textContent!==hit.label)state.tip.textContent=hit.label;
    state.tip.hidden=false;canvas.style.cursor='help';
    const w=state.tip.offsetWidth,h=state.tip.offsetHeight;
    state.tip.style.left=clamp(point.x+12,4,Math.max(4,window.innerWidth-w-4))+'px';
    state.tip.style.top=clamp(point.y+14+h>window.innerHeight?point.y-h-10:point.y+14,4,Math.max(4,window.innerHeight-h-4))+'px';
   };
   const leave=()=>{state.point=null;state.hide()};
   canvas.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;state.point={x:e.clientX,y:e.clientY};state.refresh()});
   for(const e of ['pointerleave','pointercancel'])canvas.addEventListener(e,leave);
   window.addEventListener?.('blur',leave);
  }
  if(state.frame?.map!==frame.map){state.point=null;state.hide()}
  state.frame=frame;
  if(state.point)state.refresh();
 }
 function render(d){
  const canvas=d.canvas,g=canvas?.getContext('2d');if(!g||!d.map)return;
  const width=clamp(Math.round(canvas.clientWidth||280),120,420),height=clamp(Math.round(canvas.clientHeight||76),30,120);
  const scale=2;if(canvas.width!==width*scale||canvas.height!==height*scale){canvas.width=width*scale;canvas.height=height*scale}
  const pos=projection(d,width,height),type=theme(d.map),pal=palettes[type],s=height<48?.78:1;
  const list=d.platforms.filter(b=>!b.movingTerrain).map(b=>[b.x,b.y,b.w]).join('|');
  const key=[width,height,d.world,pos.top,type,list,d.map.spring?.x].join(':');
  if(!cached||cached.map!==d.map||cached.key!==key){
   const layer=document.createElement('canvas');layer.width=width*scale;layer.height=height*scale;
   const c=layer.getContext('2d');if(!c)return;c.setTransform(scale,0,0,scale,0,0);background(c,d,width,height,pos,pal,type);
   cached={map:d.map,key,layer};
  }
  g.save();g.setTransform(scale,0,0,scale,0,0);g.clearRect(0,0,width,height);
  g.imageSmoothingEnabled=false;g.drawImage(cached.layer,0,0,width,height);
  for(const b of d.platforms)if(b.movingTerrain)ledge(g,pos.x(b.x),pos.x(b.x+b.w),pos.y(b.y),['','','','','#397a78','#89e4df','#aeeef3','#304f50']);
  for(const m of d.mobs)if(m.alive&&finite(m.x)&&finite(m.y)){
   const x=pos.x(m.x),y=Math.max(4,pos.y(m.y)-3*s);
   if(m.roadBoss||m.storyBoss||m.king||m.boss)boss(g,x,y,s);
   else circle(g,x,y,2.05*s,'#f97879','#541f25',.8*s);
  }
  for(const plant of d.plants||[])if(finite(plant.x)&&finite(plant.y))star(g,pos.x(plant.x),pos.y(plant.y)-3,plant.state==='flower'?'#ffe16f':'#a7db64',s*.8);
  const pins=new Map(),portals=new Map(),hits=[],items=[...(d.collectibles||[])];
  const pulse=reduceMotion?.matches?0:(1+Math.sin(performance.now()*.003))*.5;
  const playerX=pos.x(d.player.x),playerY=Math.max(12*s,pos.y(d.player.y)-5*s);
  // A moving player must never displace the icons or their hover targets.
  const placed=[];
  function place(x,y){
   const top=7*s,bottom=height-top;
   y=clamp(y,top,bottom);
   for(const dy of [0,-13,13,-26,26]){
    const cy=y+dy*s;
    if(cy>=top&&cy<=bottom&&!placed.some(([a,b])=>Math.abs(x-a)<11*s&&Math.abs(cy-b)<12*s)){
     y=cy;break;
    }
   }
   placed.push([x,y]);return y;
  }
  function addPortal(entry){
   const x=typeof entry==='number'?entry:entry.x;if(!finite(x))return;
   const pin=portals.get(x)||{names:new Set(),red:false};
   if(entry.name)pin.names.add(entry.name);
   if(entry.bossGate||d.map.fieldLinks?.some(e=>e.bossGate&&e.x===x))pin.red=true;
   portals.set(x,pin);
  }
  for(const entry of d.portals)addPortal(entry);
  function npc(x,y,quest,name){if(!finite(x)||!finite(y))return;const key=Math.round(x)+':'+Math.round(y),old=pins.get(key);pins.set(key,{x,y,quest:quest||old?.quest,name:name||old?.name})}
  for(const entry of d.npcs){const x=typeof entry==='number'?entry:entry.x;npc(x,entry.y??d.ground,finite(d.questNpcX)&&Math.abs(x-d.questNpcX)<3,entry.name)}
  for(const m of d.roadMarkers||[]){
   if(!finite(m.x)||!finite(m.y))continue;
   if(m.kind==='portal')addPortal(m);
   else if(m.kind==='npc'||m.kind==='questNpc')npc(m.x,m.y,m.kind==='questNpc',m.name);
   else if(m.kind==='quest')items.push([m.x,m.y,m.itemId||'inspect',m.name||'조사 지점',m.image]);
   else if(m.kind==='spring'){if(height<48)star(g,pos.x(m.x),pos.y(m.y)-7,'#79ebd7',s)}
   else star(g,pos.x(m.x),pos.y(m.y)-5,m.color||'#fff0a2',s);
  }
  for(const [worldX,{names,red}] of portals){
   const x=pos.x(worldX),y=place(x,pos.base-7*s);portal(g,x,y,s,red,pulse);
   if(names.size)hits.push({x,y,rx:7*s,ry:8*s,label:[...names].join(' / ')});
  }
  if(d.map.spring&&!d.map.spring.dry&&height<48)star(g,pos.x(d.map.spring.x),pos.base-6,'#7cf2dd',s);
  for(const [wx,wy,id,name,image] of items){
   if(!finite(wx)||!finite(wy))continue;
   const x=pos.x(wx);
   if(!id){star(g,x,pos.y(wy)-4,'#ffe788',s);continue}
   const y=place(x,pos.y(wy)-7*s)-Math.min(1,pulse);
   g.drawImage(miniature(id,image),Math.round(x-7*s),Math.max(0,Math.round(y-7*s)),14*s,14*s);
   if(name)hits.push({x,y,rx:7*s,ry:7*s,label:name});
  }
  for(const x of d.hallStones||[])if(finite(x))star(g,pos.x(x),pos.base-5,'#ead299',s*.7);

  for(const m of pins.values()){
   const x=pos.x(m.x);let y=Math.max(5*s,pos.y(m.y)-5*s);
   // Only move pins vertically to resolve overlap; their horizontal coordinates stay exact.
   while(y>12*s&&placed.some(([a,b])=>Math.abs(x-a)<9*s&&Math.abs(y-b)<9*s))y-=10*s;
   person(g,x,y,s,m.quest);placed.push([x,y]);
   if(m.name)hits.push({x,y,rx:6*s,ry:6*s,label:m.name});
  }
  if(finite(d.player.x)&&finite(d.player.y)){
   const overlap=placed.some(([x,y])=>Math.abs(x-playerX)<9*s&&Math.abs(y-playerY)<9*s);
   player(g,playerX,playerY,s,d.player.dir,overlap);
  }
  g.restore();
  updateHover(canvas,{width,height,map:d.map,hits});
 }
 return Object.freeze({render,projection,landmarks,hitTest});
})();
