'use strict';
// Offline segmentation. A label is an owner of the original texel, never a new colour in the art.
// The only build dependency outside Node is sharp (WebP decode). The game uses the installed sheet.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib'),crypto=require('node:crypto');
const {build,serialize}=require('./job-sheets.cjs');
const L=require('../dist/gear/job-layers.js');
const Parts=require('../dist/gear/warrior.js');
const guides=require('../../art-source/story/gear/warrior/guides.json');
const dest=path.join(__dirname,'../dist/gear/warrior');
const src=path.join(__dirname,'../../art-source/story/gear/first-jobs');
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const dist=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
const mix=(p,q,f)=>[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
const parse=v=>v&&v!=='-'?v.match(/../g).map(Number):[];
// Coordinates of guides use a 100-square fitted to the visible extent, including a 3px gutter.
function cut(data,s,k,threshold=0){
 const {sx,sy,w,h}=L.frame(s,k);
 let l=w,t=h,r=0,b=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(data[((sy+j)*s.width+sx+i)*4+3]>threshold){
  l=Math.min(i,l);t=Math.min(j,t);r=Math.max(i+1,r);b=Math.max(j+1,b);
 }
 l=Math.max(0,l-3);t=Math.max(0,t-3);r=Math.min(r+3,w);b=Math.min(b+3,h);
 const W=r-l,H=b-t,px=Buffer.alloc(W*H*4);
 for(let j=0;j<H;j++){
  const at=((sy+t+j)*s.width+sx+l)*4;
  data.copy(px,j*W*4,at,at+W*4);
 }
 return {l,t,W,H,px};
}
// Local sampling and a robust line fit keep the blade edges aligned through rotation and overlap.
function separate(s,k,{l,t,W,H,px}){
 const n=W*H,z=100/Math.max(W,H),cx=(100-W*z)/2,cy=(100-H*z)/2;
 const label=Buffer.alloc(n),steel=Buffer.alloc(n),skin=Buffer.alloc(n),visible=Buffer.alloc(n);
 const near=parse(guides[s.path].frames[k].split('/')[0]),far=parse(guides[s.path].frames[k].split('/')[1]);
 const shield=s.kit==='swordShield',dual=s.kit==='dualBlades',big=s.kit==='greatsword';
 const planted=big&&['punch','rock'].includes(s.move),sheathed=shield&&s.move==='idle';
 const at=(x,y)=>clamp(Math.floor((y-cy)/z),0,H-1)*W+clamp(Math.floor((x-cx)/z),0,W-1);
 const X=i=>cx+(i%W+.5)*z,Y=i=>cy+(Math.floor(i/W)+.5)*z;
 const local=([x,y])=>[Math.round(l+(x-cx)/z),Math.round(t+(y-cy)/z)];
 let size=clamp(s.ref*z/100,.54,1.18);
 for(let i=0;i<n;i++){
  const r=px[4*i],g=px[4*i+1],b=px[4*i+2];
  if(!(visible[i]=+(px[4*i+3]>12)))continue;
  steel[i]=+(r>57&&b>=g-5&&r-b<49&&b>46);
  skin[i]=+(r>=183&&r-b>=44&&g>=96&&g-b>=13&&g-b<75&&r-g<115);
 }
 function blade(a,part){
  if(a.length!==4)return null;
  const start=a.slice(0,2),end=a.slice(2),length=dist(start,end);
  if(!length)return null;
  const ax=(end[0]-start[0])/length,ay=(end[1]-start[1])/length;
  const walk=(u,v)=>[start[0]+ax*u-ay*v,start[1]+ay*u+ax*v];
  const radius=size*(big?5.3:3);
  let sw=0,sx=0,sy=0,sxx=0,sxy=0;
  for(let u=.05;u<.98;u+=.03){
   let w=0,sum=0;
   for(let v=-radius-2;v<radius+2;v+=.35){
    if(steel[at(...walk(u*length,v))]){sum+=v;w++}
   }
   if(w<2)continue;
   const center=sum/w;
   sw++;sx+=u;sy+=center;sxx+=u*u;sxy+=u*center;
  }
  const slope=sw>6?clamp((sw*sxy-sx*sy)/(sw*sxx-sx*sx),-5,5):0;
  const offset=sw?clamp((sy-slope*sx)/sw,-3,3):0;
  const guard=walk(0,offset),tip=walk(length,clamp(offset+slope,-3,3));
  const len=dist(guard,tip),dx=(tip[0]-guard[0])/len,dy=(tip[1]-guard[1])/len;
  const grip=mix(guard,tip,-(big?6.4:4.4)*size/len);
  const step=Math.max(z,.35),count=1+Math.ceil((len+4)/step),widths=new Float32Array(count);
  // Sample the steel width independently along the blade. The dark outside contour is retained.
  for(let j=0;j<count;j++){
   const u=j*step,r=radius*(u/len>.68?1-.62*(u/len-.68)/.32:1);
   let best=0;
   for(let v=-r;v<=r;v+=.28){
    if(steel[at(guard[0]+dx*u-dy*v,guard[1]+dy*u+dx*v)])best=Math.max(best,Math.abs(v));
   }
   widths[j]=best;
  }
  for(let i=0;i<n;i++){
   if(!visible[i])continue;
   const x=X(i)-guard[0],y=Y(i)-guard[1],u=x*dx+y*dy,v=Math.abs(y*dx-x*dy);
   if(v>radius+4||u>len+4)continue;
   const j=clamp(Math.round(u/step),0,count-1);
   const m=Math.max(widths[j],widths[Math.max(0,j-1)],widths[Math.min(count-1,j+1)]);
   const gripLength=(big?(planted?9:15):8)*size;
   const detached=big&&(planted||['idle','front','side'].includes(s.move));
   const guardWidth=big?(detached?5.6:8.4):5.35;
   if((u>0&&v<Math.max(m+1.18*size,(big?3.4:2.2)*size*(u/len>.82?.68:1))&&
      (u<len+.4||m||steel[i]))||
      (u>2*size&&steel[i]&&v<radius+1.5)||
      (Math.abs(u)<(big?3.1:1.9)*size&&v<guardWidth*size)||
      (u<0&&u>-gripLength&&v<(big?2.1:1.6)*size&&(!skin[i]||sheathed)&&
       (detached||sheathed||u<-size*5.7||u>-size*2.2))||
      (Math.abs(u+gripLength)<size*2&&v<size*2&&!skin[i]))label[i]=part;
  }
  return {guard,tip,grip,rad:Math.atan2(dy,dx),len};
 }
 const alt=dual?blade(far,7):null;
 let fist=null;
 if(shield){
  const [x,y,w,h]=far;
  let sx=0,sy=0,wt=0;
  for(let i=0;i<n;i++){
   if(!skin[i]||Math.abs(X(i)-x)>w*.68||Math.abs(Y(i)-y)>h*.38||px[i*4+2]<102)continue;
   sx+=X(i);sy+=Y(i);wt++;
  }
  if(wt*z*z>4*size*size&&s.move!=='ironGuard')fist=[sx/wt,sy/wt];
  for(let i=0;i<n;i++){
   if(!visible[i])continue;
   const outer=x>50?X(i)>x:X(i)<x;
   const u=(X(i)-x)/(w+(outer?4:s.move==='ironGuard'?1.3:0)),v=(Y(i)-y)/(h+2);
   if(u*u+v*v>1.06)continue;
   if(fist&&((X(i)-fist[0])/(3.5*size))**2+((Y(i)-fist[1])/(4.8*size))**2<1)continue;
   label[i]=7;
  }
 }
 const main=blade(near,6);
 // Keep thin dark blade and shield outlines with their owner, including between antialiased pixels.
 const grown=Buffer.from(label);
 for(let i=W;i<n-W;i++){
  if(!visible[i]||label[i]||skin[i])continue;
  const owner=label[i-1]||label[i+1]||label[i-W]||label[i+W];
  if(!owner)continue;
  if(steel[i]||px[i*4]<85||px[i*4+3]<140)grown[i]=owner;
 }
 grown.copy(label);
 // A few disconnected gold/outline flecks can survive the cut. Do not consume feet or fingertips.
 const visited=Buffer.alloc(n),queue=new Int32Array(n);
 for(let i=0;i<n;i++){
  if(!visible[i]||label[i]||visited[i])continue;
  let end=1,owner=0,light=0;queue[0]=i;visited[i]=1;
  for(let a=0;a<end;a++){
   const q=queue[a];light+=skin[q];
   for(const p of [q-1,q+1,q-W,q+W]){
    if(label[p])owner=label[p];
    if(!visited[p]&&!label[p]&&visible[p]){visited[p]=1;queue[end++]=p}
   }
  }
  if(owner&&end*z*z<(light*z*z>2?5:28)*size*size)for(let a=0;a<end;a++)label[queue[a]]=owner;
 }
 // Shape and colour measurements use only the body left after the weapon passes.
 function centroid(x,y,rx,ry,test){
  let u=0,v=0,total=0;
  const left=clamp(Math.floor((x-rx-cx)/z),0,W),top=clamp(Math.floor((y-ry-cy)/z),0,H);
  const right=clamp(Math.ceil((x+rx-cx)/z),0,W),bottom=clamp(Math.ceil((y+ry-cy)/z),0,H);
  for(let j=top;j<bottom;j++)for(let a=left;a<right;a++){
   const i=j*W+a;
   if(!visible[i]||label[i])continue;
   const dx=(X(i)-x)/rx,dy=(Y(i)-y)/ry;
   const wt=(1-dx*dx-dy*dy)*test(i);
   if(wt>0){u+=wt*X(i);v+=wt*Y(i);total+=wt}
  }
  return total?[u/total,v/total]:[x,y];
 }
 const any=()=>1,metal=i=>steel[i],flesh=i=>skin[i];
 const spine=[];
 for(let j=0;j<H;j++){
  let sum=0,amount=0;
  for(let i=j*W;i<(j+1)*W;i++)if(visible[i]&&!label[i]){sum+=X(i);amount++}
  if(amount*z>8*size)spine.push([sum/amount,Y(j*W)]);
 }
 assert(spine.length,s.path);
 const top=spine[0][1],bottom=spine.at(-1)[1],height=bottom-top;
 const band=(a,b)=>spine.filter(p=>p[1]>=a&&p[1]<=b);
 function center(y,w){
  const row=band(y-w,y+w);
  return row.length?row.reduce((t,p)=>t+p[0],0)/row.length:50;
 }
 const feminine=s.sex==='female',front=s.move==='front';
 const back=s.move==='twinMoon'&&({dualBlades:[4,9],greatsword:[4,11],swordShield:[4,9]})[s.kit]?.includes(k);
 const headY=top+Math.min(14*size,height*.21);
 const headX=center(headY,7*size);
 const face=centroid(headX+(front?0:5)*size,headY+(feminine?6:10)*size,18*size,11*size,
  i=>+(px[i*4]>214&&px[i*4+1]>132&&px[i*4+2]>78&&skin[i]));
 const brow=centroid(face[0],face[1]-2*size,6*size,5*size,flesh);
 const sy=top+Math.min((feminine?32:36)*size,height*.46);
 const torso=centroid(center(sy,6*size),sy+6*size,21*size,15*size,metal);
 const shoulder=centroid(torso[0]-4*size,sy,13*size,9*size,metal);
 if(big&&s.move==='megaSlash'&&k>=2&&k<=4){
  shoulder[0]=headX-7*size;shoulder[1]=headY+8*size;
 }
 const hy=top+Math.min(53*size,height*.66);
 const hip=centroid(center(hy,4*size),hy,19*size,6*size,any);
 const shirt=mix(torso,hip,.36);
 const hands=(main&&!sheathed&&!planted)?main.grip:near.length===2?near:
   (sheathed?[hip[0]+(k===0?-4:7),hip[1]-(k===2?15:2)]:[hip[0]-9*size,hy-9*size]);
 const grip=centroid(...hands,5*size,5*size,flesh);
 let other=alt?alt.grip:shield?fist:far.length===2?far:
   big&&main&&!planted?mix(main.guard,main.tip,-12*size/main.len):null;
 if(planted){other=centroid(main.guard[0],main.guard[1]-6*size,6*size,7*size,flesh)}
 if(other&&!shield)other=centroid(...other,5*size,5*size,flesh);
 const elbow=centroid(...mix(shoulder,grip,.52),8*size,8*size,any);
 const freeElbow=other?mix([shoulder[0]+12*size,shoulder[1]],other,.5):null;
 const bootY=bottom-(bottom-hy)*.40,kneeY=hy+(bottom-hy)*.37;
 function legs(y){
  let a=center(y,3*size)-10*size,b=a+20*size;
  for(let round=0;round<3;round++){
   const sep=(a+b)/2;
   a=centroid(a,y,22*size,5*size,i=>+(X(i)<sep))[0];
   b=centroid(b,y,22*size,5*size,i=>+(X(i)>=sep))[0];
  }
  return [[a,y],[b,y]];
 }
 const knees=legs(kneeY),boots=legs(bootY);
 const pants=mix(hip,[(knees[0][0]+knees[1][0])/2,kneeY],.62);
 const arm=(x,y,a,b)=>{
  if(!b)return false;
  const dx=b[0]-a[0],dy=b[1]-a[1],m=dx*dx+dy*dy;
  const f=clamp(((x-a[0])*dx+(y-a[1])*dy)/(m||1),.14,.77);
  return (x-a[0]-f*dx)**2+(y-a[1]-f*dy)**2<(3.7*size)**2;
 };
 for(let i=0;i<n;i++){
  if(!visible[i]||label[i])continue;
  const x=X(i),y=Y(i),r=px[i*4],g=px[i*4+1],b=px[i*4+2];
  const vy=(y-top)/size;
  const inFace=!back&&Math.abs(x-face[0])<9.4*size&&y>face[1]-5.5*size&&y<face[1]+8*size;
  const hairColor=r-g>21&&g-b<53&&b<102;
  const inHead=Math.abs(x-headX)<18*size&&y<sy-3*size;
  const longHair=feminine&&y<hy&&(back||x<torso[0]-8*size)&&hairColor;
  if(inFace&&(skin[i]||(!hairColor&&vy>17&&y>=face[1]-4*size))){label[i]=0;continue}
  if((arm(x,y,elbow,grip)||arm(x,y,freeElbow,other))&&!steel[i]&&!skin[i]){
   label[i]=5;continue;
  }
  if(inHead||longHair){
   if((inHead&&vy<(feminine?24:31)||longHair)&&!steel[i]){label[i]=1;continue}
  }
  if(y>=bootY-3*size){
   const leather=(r-g>18&&g-b<=45&&b>16);
   if(y>=bootY+3*size||leather){label[i]=4;continue}
  }
  if(y>hy+6*size||(y>hy&&g-b>25&&r-g<22)){label[i]=3;continue}
  if(skin[i]&&g-b<65&&g>125){label[i]=0;continue}
  if(y<sy-3*size&&!steel[i]&&!skin[i]&&vy<(feminine?28:32)){label[i]=1;continue}
  label[i]=2;
 }
 const rig={...L.template(s,k),brow:local(brow),cape:local([shoulder[0]-6*size,sy]),
  shoulder:local(shoulder),elbow:local(elbow),shirtCenter:local(shirt),hip:local(hip),
  pantsCenter:local(pants),gripZone:local(grip),knees:knees.map(local),bootTops:boots.map(local),
  shoulderRad:Math.atan2(shoulder[0]-hip[0],hip[1]-shoulder[1]),hatRad:Math.atan2(headX-shoulder[0],shoulder[1]-headY),
  farHandHidden:!other,freeHandZone:other?local(other):null,weaponVisible:!!main,
  guard:main?local(main.guard):null,bladeRad:main?.rad??null,bladeLength:main?main.len/z:null,
  offhand:alt?{guard:local(alt.guard),bladeRad:alt.rad,bladeLength:alt.len/z}:
   shield?{center:local(far),radii:far.slice(2).map(r=>r/z)}:null};
 for(const key in rig)if(typeof rig[key]==='number')rig[key]=+rig[key].toFixed(4);
 assert.deepEqual(L.validate(s,k,rig),[],s.path+' '+k);
 return {label,rig};
}
module.exports={separate,cut};

function verifyPixels(cell,label,s,k,data){
 const {W,H,px}=cell,{w,h,sx,sy}=L.frame(s,k);
 const merged=Buffer.alloc(px.length);
 for(const name of Parts.names){
  const layer=Parts.paint({mask:label},px,name);
  for(let p=0;p<px.length;p+=4)if(layer[p+3]){
   if(merged[p+3])throw Error('overlap '+s.path);
   merged.writeUInt32LE(layer[p]+256*layer[p+1]+65536*layer[p+2]+16777216*layer[p+3],p);
  }
 }
 let count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const raw=((sy+y)*s.width+sx+x)*4,dx=x-cell.l,dy=y-cell.t;
  if(!data[raw+3])continue;
  if(dx<0||dy<0||dx>=W||dy>=H||merged.readUInt32LE((dy*W+dx)*4)!==data.readUInt32LE(raw))
   throw Error('reconstruction '+s.path+' '+k+' '+x+' '+y);
  count++;
 }
 return count;
}

async function pack(check){
 const sharp=require('sharp');
 const index=build();
 assert.equal(serialize(index),fs.readFileSync(path.join(__dirname,'../dist/gear/job-sheets.js'),'utf8'));
 const sheets=index.sheets.filter(s=>s.job==='warrior'),packs=new Map();
 let pixels=0;
 assert.equal(Object.keys(guides).length,sheets.length);
 for(const s of sheets){
  const key=s.sex+'-'+s.kit,meta=guides[s.path];
  assert.equal(meta.sha256,s.sha256);assert.equal(meta.frames.length,s.count);
  if(!packs.has(key))packs.set(key,{sheets:[],parts:[]});
  const group=packs.get(key),frames=[];
  const raw=fs.readFileSync(path.join(src,s.path));
  assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),s.sha256);
  const data=await sharp(raw).ensureAlpha().raw().toBuffer();
  for(let k=0;k<s.count;k++){
   // Faint alpha outside the character is still part of the source. Keep it in the body layer,
   // without letting near-transparent pixels move the ruler used by the original annotations.
   const guide=cut(data,s,k,72),cell=cut(data,s,k);
   const {l,t,W,H}=cell,{label:inside,rig}=separate(s,k,guide);
   const label=Buffer.alloc(W*H);
   for(let y=0;y<guide.H;y++)
    inside.copy(label,(guide.t-t+y)*W+guide.l-l,y*guide.W,(y+1)*guide.W);
   const counts=new Array(8).fill(0);
   for(let i=0;i<label.length;i++)if(cell.px[i*4+3])counts[label[i]]++;
   assert(counts.slice(0,6).every(Boolean),s.path+' '+k);
   assert.equal(!!counts[6],rig.weaponVisible);assert.equal(!!counts[7],!!rig.offhand);
   if(check)pixels+=verifyPixels(cell,label,s,k,data);
   frames.push({l,t,W,H,span:Math.max(guide.W,guide.H),rig,counts});group.parts.push(label);
  }
  group.sheets.push({...s,frames});
 }
 if(!check)fs.mkdirSync(dest,{recursive:true});
 for(const [key,{sheets,parts}] of packs){
  const header=Buffer.from(JSON.stringify({version:1,key,sheets})+'\n');
  const bytes=Buffer.concat([header,...parts]);
  const file=path.join(dest,key+'.bin');
  if(check)assert(require('node:zlib').gunzipSync(fs.readFileSync(file)).equals(bytes),key);
  else fs.writeFileSync(file,gzipSync(bytes,{level:9}));
  console.log(key,parts.length,fs.statSync(file).size);
 }
 if(check)console.log('Reconstructed RGBA pixels',pixels);
}
if(require.main===module)pack(process.argv.includes('--check')).catch(e=>{console.error(e);process.exitCode=1});
