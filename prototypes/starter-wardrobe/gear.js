/* Little Leaf 2.0 — standard adventurer equipment. No save, job or combat changes. */
window.LeafGear = (() => {
'use strict';
const rig=window.LeafPoses;
const slots=[
 ['blade','무기','무쇠 단검',3, [55,745,170,170]],
 ['hat','투구','밀짚모자',1, [247,742,201,177]],
 ['shirt','상의','낡은 면 셔츠',1, [465,744,180,172]],
 ['pants','하의','농부의 작업 바지',1, [680,745,178,172]],
 ['gloves','장갑','면장갑',1, [883,741,186,177]],
 ['boots','신발','낡은 가죽 신발',1, [1091,742,178,176]],
 ['cape','망토','빛바랜 천 망토',2, [1297,740,196,177]]
].map(([id,label,name,level,icon],i)=>({id,label,name,level,icon,bit:1<<i}));
const motions=[
 ['idle','대기',6,0,338,334,3,0],['walk','걷기',6,6,333,330,10,0],
 ['attack','기본 공격',7,12,310,310,9,3],['punch','정권지르기',6,19,333,332,9,3],
 ['rock','돌 던지기',6,25,324,322,9,2],['jump','점프',7,31,317,307,8,3],['hit','피격',4,38,206,206,9,1]
].map(([id,label,n,offset,male,female,fps,pose])=>({id,label,n,offset,male,female,fps,pose}));
const motionMap=Object.fromEntries(motions.map(m=>[m.id,m]));
const canvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
const url=path=>window.LeafPack?.[path]??path;
async function load(path){
 const img=new Image(); img.src=url(path);await img.decode();
 if(!img.naturalWidth)throw Error('잘못된 장비 자료 '+path);return img
}
let shop,starting;
const ready=()=>starting??=(async()=>{shop=await load('shop.webp')})();
function icon(g,item){let [x,y,w,h]=item.icon,z=Math.max(w,h);g.drawImage(shop,x,y,w,h,(1-w/z)*48,(1-h/z)*48,96*w/z,96*h/z)}
// Keep two pairs of action sheets resident. Release superseded groups even during rapid scrubbing.
const sheets=new Map(),pending=new Map(),frames=new Map(),current=new Set();
function trim(){
 while(sheets.size>4){
  const evict=[...sheets.keys()].find(k=>!current.has(k));
  sheets.delete(evict)
 }
 while(frames.size>32)frames.delete(frames.keys().next().value);
}
async function prepare(sex,action){
 let key=sex+'/'+action;
 // A previously requested sheet may decode late. Never evict the latest request for each sex.
 for(const old of current)if(old.startsWith(sex+'/'))current.delete(old);
 current.add(key);
 if(sheets.has(key)){const src=sheets.get(key);sheets.delete(key);sheets.set(key,src);return src}
 if(!pending.has(key))pending.set(key,(async()=>{
  const data=await Promise.all(['.webp','-base.webp','-cloth.webp','-zones.png'].map(t=>load('../wardrobe/kit/'+key+t)));
  const w=data[0].naturalWidth/motionMap[action].n,h=data[0].naturalHeight;
  if(!Number.isInteger(w)||data.some(s=>s.naturalWidth!==w*motionMap[action].n||s.naturalHeight!==h))throw Error(key+' 시트 크기 오류');
  const rec={data,w,h,base:h===320?290:h===360?350:380};
  sheets.set(key,rec); trim();return rec;
 })().finally(()=>pending.delete(key)));
 return pending.get(key)
}
const source=canvas(400,400).getContext('2d',{willReadFrequently:true});
// Only one sprite is composited at a time. Keep the intermediate 400px surfaces reusable.
const layer=canvas(400,400),stencil=canvas(400,400),decor=canvas(400,400);
const ink='#4a291e';
function path(g,coords,color,edge='',w=1){
 g.beginPath();for(let i=0;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);g.closePath();g.fillStyle=color;g.fill();
 if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
}
function stroke(g,c,color,w=1){
 g.beginPath();for(let i=0;i<c.length;i+=2)g.lineTo(c[i],c[i+1]);g.lineWidth=w;g.strokeStyle=color;g.stroke()
}
// Sample the approved illustration for the crown and fastener. The brim is split so bangs stay visible.
const crown=new Path2D('M469 271 Q474 252 502 231 C488 178 529 144 567 133 Q601 119 623 136 L632 142 L639 154 Q694 139 703 158 L704 160 Q660 163 622 183 L583 203 L545 226 L507 250 L473 272Z');
const collar=new Path2D('M544 355 L542 340 Q547 324 576 316 Q591 312 611 317 L634 325 L645 332 L650 349 L646 352 L634 347 L593 355 Q570 363 549 387 L540 376Z');
function fabricPiece(g,shape,x,y,w,h){
 g.save();g.clip(shape);g.drawImage(shop,x,y,w,h,x,y,w,h);g.strokeStyle='#4c2818';g.lineWidth=3;g.stroke(shape);g.restore()
}
const tilts={idle:[0,0,0,0,0,0],walk:[.10,.09,.06,.10,.09,.06],attack:[.06,.14,.05,.11,.19,.1,.05],punch:[0,.12,.12,.18,.13,.06],rock:[0,.06,-.12,.24,.23,.05],jump:[.07,.13,.1,.1,.15,.08,.1],hit:[-.02,-.34,.24,.02]};
function hat(g,info,behind){
 const {hx,hy,u,m,k}=info;
 g.save();g.translate(hx-1*u,hy+6*u);g.rotate(tilts[m][k]); g.scale(.42*u,.42*u);g.translate(-605,-247);
 if(behind){
  g.save();g.translate(587,222);g.rotate(-.49);g.beginPath();g.ellipse(0,0,132,39,0,0,Math.PI*2);
  g.fillStyle='#b16a2b';g.fill();g.lineWidth=4;g.strokeStyle='#4b2418';g.stroke();g.clip();
  for(let i=-140;i<140;i+=11)stroke(g,[i,-45,i*1.45,50],'#854816',1.5);
  for(let i=-35;i<45;i+=12)stroke(g,[-140,i,0,i+6,140,i],'#96541f',2);
  g.restore()
 }else fabricPiece(g,crown,464,120,247,164);
 g.restore()
}
// Mantle in local shoulder space. Layers of cloth follow a trailing arc with a scalloped lower edge.
function cloak(g,o){
 const {ax,ay,u,m,k,phase}=o;
 const pull={idle:0,walk:.52,attack:[.18,.56,.84,.96,.72,.5,.2][k],rock:[0,.25,.4,.96,.71,.32][k],jump:[.12,.2,.64,.91,.92,.75,.21][k],punch:[.1,.35,.7,.91,.64,.24][k],hit:[.15,.42,.55,.3][k]}[m];
 const lag=Math.sin(phase-.7);
 g.save();g.translate(ax,ay);g.scale(u,u);
 const curve=(t,v)=>{
  const r=t**1.45,wind=2.6+4*pull;
  let x=6-((19+pull*30)*r+9*t)+(v-.48)*(24+28*t)+wind*r*Math.sin(phase-3*t+.4*v);
  let y=2+(75-pull*20)*t+4*(v-.5)+t*(2+pull*5)*Math.cos(phase-4.5*t+v*2)-3*r*lag*pull;
  y+=t**8*(1.1*Math.sin(v*32)+1.85*Math.sin(v*16)+1.2*Math.sin(v*85));
  return [x,y]
 };
 function panel(l,r,t,b,tone,border=0){
  let pts=[];
  for(let i=0;i<=17;i++)pts.push(...curve(t+(b-t)*i/17,l));
  for(let i=1;i<=40;i++)pts.push(...curve(b,l+(r-l)*i/40));
  for(let i=1;i<=17;i++)pts.push(...curve(b-(b-t)*i/17,r));
  for(let i=1;i<=18;i++)pts.push(...curve(t,r-(r-l)*i/18));
  path(g,pts,tone,border?ink:null,border)
 }
 panel(0,1,0,1,'#956038',2.8);
 panel(.02,.92,0,.985,'#bb804a');panel(.045,.81,.02,.965,'#d9a568');
 panel(.12,.30,.09,.938,'#e6b579');panel(.31,.4,.27,.98,'#c8945a');
 panel(.44,.62,.24,.94,'#f0c78b');panel(.68,.75,.1,.98,'#aa6c42');
 panel(.04,.96,.91,.925,'#f5d4a0');
 for(let j=0;j<12;j++)panel(.02+j*.08,.05+j*.08,.947,.958,'#734025');
 // Weave follows the material coordinates so it never crawls over the cloth.
 let seed=5337
 const roll=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let q=0;q<480;q++){
  let t=roll()*.86+.1, v=roll()*.88+.06;
  let [x,y]=curve(t,v);g.fillStyle=q%2?'#ffffdc2c':'#59311124';
  g.fillRect(Math.floor(x),Math.floor(y),1,1)
 }
 g.restore()
}
function clasp(g,o){
 const {ax,ay,u,m,k}=o;
 g.save();g.translate(ax+9*u,ay-2*u);g.rotate(tilts[m][k]*.62);
 const [dx,dy,s]=({
  'attack2':[-1,-2,.83],'attack3':[-5,-6,.78],'attack4':[-4,-4,.87],
  'rock2':[-5,0,.87],'rock3':[-2,-2,.92],'rock4':[-4,-2,.91],
  'punch1':[-4,-1,.94],'punch2':[-2,-2,.91],'punch3':[-3,-4,.9],'punch4':[-1,-3,.92],
  'jump1':[-5,-2,.92],'jump4':[-4,-2,.92],'jump5':[-5,-1,.87],
  'hit0':[-6,-2,1],'hit1':[-1,-1,.96],'hit2':[-7,-2,.95],'hit3':[-5,-2,.94]
 })[m+k]||[-2,-1,1];g.translate(dx*u,dy*u);g.scale(.413*u*s,.404*u*s);
 g.translate(-588,-311);fabricPiece(g,collar,533,308,124,86);g.restore()
}
// Short broad iron blade local to the per-frame handle. The grip belongs to the source hand.
function knife(g,o){
 let [x,y,a,L]=o.guard;
 g.save();g.translate(x/2,y/2);g.rotate(a);g.scale(L/64,L/64);
 path(g,[0,-7,24,-7,31,-5,41,0,31,5,23,7,0,7],'#b1b6bd','#361f19',2.4);
 path(g,[1,-6,24,-6,31,-4,39,0,2,0],'#fff7e4');
 path(g,[1,-4.6,24,-4.6,30,-3,38,0,1,0],'#dbe0df');
 path(g,[2,0,39,0,28,3,23,4,2,4],'#737781');
 path(g,[4,-6,8,-6,5,0,3,0],'#ffffff');path(g,[15,-6,20,-6,17,0,12,0],'#ffffff');
 path(g,[-4,-11,0,-12,3,-8,3,8,0,12,-4,11,-2,5,-2,-5],'#b66326','#4c2617',1.8);
 stroke(g,[-2,-10,1,-7,1,7,-2,10],'#ffc853',2);stroke(g,[-1,-7,0,-3],'#fff69a',1.6);
 g.restore()
}
const palettes=[
 [],[[45,24,28],[102,50,31],[147,79,43],[192,119,60],[236,167,92]],
 [[36,21,24],[62,31,27],[93,43,24],[151,75,38],[209,134,65]],
 [[118,72,40],[191,144,95],[236,203,154],[255,234,198],[255,250,232]],
 [[89,50,37],[174,117,77],[228,186,131],[252,225,188],[255,249,222]]
];
const ramps=palettes.map(p=>p.length?Array.from({length:256},(_,i)=>{
 const n=i/64,j=Math.floor(n);return p[j].map((v,c)=>Math.round(v+(n-j)*(p[j+1][c]-v)))
}):null);
// Each zone keeps the original highlights, edge alpha and occlusion by hands / blade.
// Legacy field sheets contain a crossguard even on the blade-free frame.
// Only the temporary render buffer is changed. Empty-handed story art skips this pass.
function coverLegacyGrip(rgba,w,h,o,zones) {
 const [cx,cy,rad,len]=o.guard, co=Math.cos(rad), si=Math.sin(rad);
 const {m,k,u}=o, air=(m==='attack'&&k>=1&&k<=4)||m==='hit';
 const exposed=air || (m==='jump' && [1,3,4,5,6].includes(k));
 const dst=new Uint32Array(rgba.buffer,rgba.byteOffset,w*h);
 const R=Math.ceil(len+24);
 const raw=dst.slice();
 const sx=Math.max(3,Math.floor(cx-R)),ex=Math.min(w-3,Math.ceil(cx+R));
 const sy=Math.max(3,Math.floor(cy-R)),ey=Math.min(h-3,Math.ceil(cy+R));
 for(let y=sy;y<ey;y++){
  for(let x=sx;x<ex;x++){
   const dx=x+.5-cx,dy=y+.5-cy;
   const a=(dx*co+dy*si)/u,b=(dy*co-dx*si)/u, i=y*w+x;
   if(a < -43 || Math.abs(b)>25)continue;
   if(air && a>=-5 && a<len/u+20 && Math.abs(b)<(a<9?21:17)){
    dst[i]=0;
   }else if(a>=-6 && a<7.5 && Math.abs(b)<21){
    if(exposed)dst[i]=0;
    else if(!exposed){
     const grabX=15+Math.max(0,-b)*.16;
     const tx=Math.round(x+(grabX-a)*co*u),ty=Math.round(y+(grabX-a)*si*u);
     if(tx>=0&&tx<w&&ty>=0&&ty<h)dst[i]=raw[ty*w+tx]
    }
   }
   // The edge of the hand guard sits across two fabrics in these poses.
   if(!air && a > -4 && a < 21 && Math.abs(b)<16 && rgba[i*4+3]>140 &&
      ((m==='rock' && k===4)||(m==='attack' && k===5)||m==='walk'||m==='punch')){
    const j=i*4;
    if(rgba[j+1]>113 || (rgba[j]>127&&rgba[j+2]<58)){
     rgba[j]=95;rgba[j+1]=60;rgba[j+2]=53
    }
   }
   // The original part masks stop at the old blade. Continue the trouser
   // palette under that area, including the clipping mask for the knee patch.
   const q=i*4;
   if(zones && !air && a>=-6 && a<=len+5 && Math.abs(b)<21 && rgba[q+3]>96 &&
      (!zones[q+3] || zones[q]===0 || zones[q]===1) && rgba[q]<198 && rgba[q+1]<128 && rgba[q+2]<118){
    zones[q]=1;zones[q+1]=Math.max(0,(rgba[q]-42)*1.78);zones[q+3]=255
   }
   // Hide the tiny brown end of the handle crossing the knuckles.
   if(a<-20 && a>-40 && Math.abs(b)<8 && rgba[i*4+3]>80){
    const j=i*4,r=rgba[j],g=rgba[j+1],bl=rgba[j+2];
    if(r>112&&r-g>25&&g-bl>46&&bl<112){
     if(a<-31)dst[i]=0;
     else {rgba[j]=177;rgba[j+1]=99;rgba[j+2]=68}
    }
   }
  }
 }
 // Remove isolated single-pixel specks in the old blade footprint and
 // give the edge of the revealed trousers a continuous dark outline.
 const solid=i=>(dst[i]>>>24)>110;
 for(let y=sy;y<ey;y++)for(let x=sx;x<ex;x++){
  const dx=x+.5-cx,dy=y+.5-cy,a=(dx*co+dy*si)/u,b=(dy*co-dx*si)/u;
  if(a < -6||a>len/u+18||Math.abs(b)>23)continue;
  let i=y*w+x;
  if(!dst[i])continue;
  if((dst[i]>>>24)<100&&a>3){dst[i]=0;continue}
  const count=+solid(i-w*3)+solid(i+w*3)+solid(i+3)+solid(i-3);
  if(!count||count===1&&!(solid(i-w)&&solid(i+w)||solid(i-1)&&solid(i+1)))dst[i]=0;
  else if(count<4&&solid(i)&&!air&&a>0&&(rgba[i*4]>71)){
   rgba[i*4]=66;rgba[i*4+1]=35;rgba[i*4+2]=29;
   if(zones)zones[i*4+3]=0
  }
 }
}
function closeFist(g,o,gloved){
 const [x,y,angle]=o.guard;
 g.save();g.translate(x,y);g.rotate(angle);g.scale(o.u,o.u);
 const edge='#4a271d', mid=gloved?'#eed1a0':'#f6b788',lit=gloved?'#fff2d4':'#ffd1ac';
 // Complete the outline along the former grip, following the hand, not the blade.
 g.beginPath();g.moveTo(-15,-13);g.lineTo(-8,-13);g.lineTo(-4,-11);
 g.lineTo(-2,-5);g.lineTo(-3,5);g.lineTo(-6,10);g.lineTo(-12,11);
 g.lineTo(-18,9);g.fillStyle=mid;g.fill();
 stroke(g,[-6,-12,-3,-9,-2,-4,-3,5,-6,10,-13,11,-17,9],edge,2.7);
 path(g,[-15,-12,-8,-11,-5,-7,-5,1,-9,4,-15,1],lit);
 if(o.m==='attack'&&o.k===2){
  g.beginPath();g.ellipse(-28,0,8,9,0,0,Math.PI*2);g.fillStyle=mid;g.fill();
  stroke(g,[-34,4,-29,6,-24,5,-22,2],edge,1.6);
 }
 stroke(g,[-10,8,-12,4],gloved?'#b68754':'#c47550',1.8);
 g.restore()
}
// New bare-hand sheets: draw the unmodified body at its native anchor. Each
// attachment reads the same loadout; only the weapon pass can be suppressed.
function drawStoryFrame(g,frame){
 const {image,k=0,cell=[400,400],root=[200,380],x=0,y=0,unit=1,dir=1,
   mask=0,drawBack,drawOutfit,drawWeapon}=frame;
 const [w,h]=cell,plan=window.LeafEquipment.appearance(mask,frame);
 g.save();
 try{
  g.translate(x,y);g.scale(dir*unit,unit);g.translate(-root[0],-root[1]);
  drawBack?.(g,plan);
  g.drawImage(image,k*w,0,w,h,0,0,w,h);
  drawOutfit?.(g,plan);
  if(plan.weaponVisible)drawWeapon?.(g,plan);
 }finally{g.restore()}
 return plan
}

function outfit(g,rec,o,mask,hidden=false){
 const {w,h,data}=rec,{k,boots,u}=o;
 const sample=i=>{
  source.clearRect(0,0,w,h);source.drawImage(data[i],w*k,0,w,h,0,0,w,h);
  return source.getImageData(0,0,w,h)
 };
 const pixels=sample(hidden?1:mask&1),p=pixels.data;
 const z=mask&56?sample(3).data:null,t=mask&4?sample(2).data:null;
 if(hidden)coverLegacyGrip(p,w,h,o,z);
 const parts=[null,mask&8?g.createImageData(w,h):null,mask&32?g.createImageData(w,h):null];
 for(let i=0;i<p.length;i+=4){
  if(!p[i+3])continue;
  let id=z&&z[i+3]?z[i]:0,v=z?z[i+1]:0;
  if(t&&t[i+3]){id=4;v=Math.min(255,Math.max(0,(.44*t[i]+.56*t[i+1]-39)*1.77))}
  else if(!id||id>3||!(mask&(4<<id)))continue;
  if(id===3&&z[i+2])v=Math.max(32,v-45);
  let col=ramps[id][v|0];p[i]=col[0];p[i+1]=col[1];p[i+2]=col[2];
  if(parts[id])parts[id].data[i+3]=p[i+3]
 }

 g.putImageData(pixels,0,0);
 // Stitched knee patch and tied ankle laces follow actual shins and are clipped by their respective part masks.
 for(const id of [1,2]){
  if(!parts[id])continue;
  const d=stencil.getContext('2d');d.putImageData(parts[id],0,0);d.globalCompositeOperation='source-in';
  const b=decor.getContext('2d');b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,400,400);b.scale(2,2);
  for(let f=1;f>=0;f--){
   let [tx,ty,deg]=boots.slice(f*3,f*3+3);
   b.save();b.translate(tx,ty);b.rotate(-deg*Math.PI/180);b.scale(u,u);
   if(id===1){
    b.rotate(f?.08:-.09);path(b,[-6,-14,7,-15,8,-3,-5,-2],'#d9a068','#6f3622',1.6);
    b.setLineDash([1.7,1.6]);b.strokeStyle='#794424';b.lineWidth=.9;b.strokeRect(-4.5,-13,10.5,9.2)
   }else{
    stroke(b,[-13,6,10,6],'#472620',2.5);stroke(b,[-13,4,10,4],'#b25d2f',1.9);
    for(let i=0;i<3;i++){
     let x=3+i*1.5,y=12+i*3.5;
     stroke(b,[x-4,y+1,x+4,y-1],'#542717',3.7);stroke(b,[x-4,y+1,x+4,y-1],'#f1ad54',1.75)
    }
    stroke(b,[3,12,-1,9,-2,11,4,13,10,9,10,12,4,13,2,17],'#da8e35',1.34)
   }
   b.restore()
  }
  d.drawImage(decor,0,0);g.drawImage(stencil,0,0,w,h,0,0,w,h)
 }
}
function infoFor(sex,m,k){
 const key=sex+'/'+m,[hx,hy,ax,ay,u]=rig.head[key][k],n=motionMap[m].offset+k;
 const boots=rig.boots[n].slice();if(sex==='female'&&m==='walk'){boots[0]+=6;boots[3]+=6;boots[1]--;boots[4]--}
 return {hx,hy,ax,ay,u,boots,guard:rig.guards[key][k],phase:k*2*Math.PI/motionMap[m].n,m,k}
}
function sprite(sex,m,k,mask,frame={}){
 const {weaponVisible}=window.LeafEquipment.appearance(mask,frame);
 const key=sex+'/'+m,id=key+'/'+k+'/'+(weaponVisible?mask:'hidden-'+(mask&126));
 if(frames.has(id)){let c=frames.get(id);frames.delete(id);frames.set(id,c);return c}
 const rec=sheets.get(key);if(!rec||!shop)return;
 const {w,h,base,data}=rec;
 const c=canvas(560,520),g=c.getContext('2d'),o=infoFor(sex,m,k);
 g.translate(280-w/2,472-base);
 g.lineJoin='round';g.save();g.scale(2,2);
 if(mask&64)cloak(g,o);
 if(mask&2)hat(g,o,true);
 g.restore();
 let body;
 if((mask&60)||!weaponVisible){
  body=layer;
  const ctx=body.getContext('2d');outfit(ctx,rec,o,mask,!weaponVisible);
  if(!weaponVisible)closeFist(ctx,o,!!(mask&16));
  g.drawImage(body,0,0,w,h,0,0,w,h)
 }
 else g.drawImage(data[mask&1],w*k,0,w,h,0,0,w,h);
 g.scale(2,2);
 if(mask&64)clasp(g,o);
 if(mask&2)hat(g,o,false);
 // The stone / throwing hand passes in front of the rear brim.
 if((mask&2)&&m==='rock'&&k===2){
  g.save();g.beginPath();g.ellipse(41,68,15,14,0,0,Math.PI*2);g.clip();
  if(body)g.drawImage(body,0,0,w,h,0,0,w/2,h/2);else g.drawImage(data[mask&1],w*k,0,w,h,0,0,w/2,h/2);
  g.restore()
 }
 if(weaponVisible&&(mask&1))knife(g,o);
 frames.set(id,c);trim();return c
}
function draw(g,sex,m,k,mask,x,y,height,dir=1,frame={}){
 const c=sprite(sex,m,k,mask,frame);if(!c)return false;
 const s=height/motionMap[m][sex];g.save();g.translate(x,y);g.scale(s*dir,s);
 g.drawImage(c,-280,-472);g.restore();return true
}
return Object.freeze({ready,prepare,sprite,draw,drawStoryFrame,slots,motions,icon,infoFor,url})
})();
