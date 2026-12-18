'use strict';
// Offline-only. All measurements are made on the decoded source before any field scaling.
const assert=require('node:assert/strict');
const {cut,pack}=require('./part-packs.cjs');
const L=require('../dist/gear/job-layers.js');
const Parts=require('../dist/gear/archer.js');
const guides=require('../../art-source/story/gear/archer/guides.json');
const clamp=(v,l,h)=>Math.min(h,Math.max(v,l));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mid=(a,b,f=.5)=>[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])];
const parse=v=>v==='-'?[]:v.match(/../g).map(Number);
function separate(s,k,{px,W,H,l,t}){
 const [hint,hands,q,arrow=[]]=guides[s.path].frames[k].split('/').map(parse);
 assert.equal(hint.length,s.kit==='unarmed'?0:s.kit==='crossbow'?4:6);
 assert([2,4].includes(hands.length)&&[0,2].includes(q.length)&&[0,4].includes(arrow.length));
 const front=s.move==='front',female=s.sex==='female',cross=s.kit==='crossbow';
 const bow=hint.length===6,armed=hint.length>0;
 const z=100/Math.max(W,H),cx=(100-W*z)/2,cy=(100-H*z)/2,n=W*H;
 const size=clamp(s.ref*z/100,.56,1.34);
 const X=i=>cx+(i%W+.5)*z,Y=i=>cy+(Math.floor(i/W)+.5)*z;
 const local=p=>[l+clamp(Math.floor((p[0]-cx)/z),0,W-1),t+clamp(Math.floor((p[1]-cy)/z),0,H-1)];
 const label=Buffer.alloc(n),skin=Buffer.alloc(n),fabric=Buffer.alloc(n),metal=Buffer.alloc(n);
 const visible=[],alpha=i=>px[4*i+3];
 function sample([x,y],w,h,fn){
  for(let j=Math.max(0,Math.floor((y-h-cy)/z)),end=Math.min(H,(y+h-cy)/z);j<end;j++){
   for(let u=Math.max(0,Math.floor((x-w-cx)/z)),stop=Math.min(W,(x+w-cx)/z);u<stop;u++){
    const i=j*W+u;
    if(alpha(i)>35)fn(i,X(i),Y(i));
   }
  }
 }
 function center(p,w,h,filter){
  let x=0,y=0,total=0;
  sample(p,w,h,(i,a,b)=>{
   if(!filter(i))return;
   const m=1/(.25+((a-p[0])/w)**2+((b-p[1])/h)**2);
   x+=a*m;y+=b*m;total+=m;
  });
  return total?[x/total,y/total]:p;
 }
 for(let i=0;i<n;i++){
  if(!alpha(i))continue;
  visible.push(i);
  const r=px[4*i],g=px[4*i+1],b=px[4*i+2];
  skin[i]=+(r>162&&g>86&&r-g>14&&g-b>6&&g-b<68&&r-b<148&&r-g<94);
  fabric[i]=+(r>g+8&&g>b+3&&g<147);
  metal[i]=+(r>172&&g>130&&b>92&&r-b<80);
  if(cross&&s.move==='twinShot'&&(k===2||k===4)&&
     (b>r+17||X(i)>hint[2]+2&&b>95))label[i]=13;
 }
 const bright=i=>skin[i]&&px[4*i]>195;
 const palm=p=>center(p,5.3*size,5.3*size,bright);
 const stockOnly=cross&&hands.length===4;
 const near=palm(stockOnly?hands.slice(0,2):bow?hint.slice(4):cross?hint.slice(0,2):hands.slice(0,2));
 const far=hands.length===4?palm(hands.slice(2)):armed?palm(hands):null;
 const palms=far?[near,far]:[near];
 const handDist=(x,y)=>Math.min((x-near[0])**2+(y-near[1])**2,far?(x-far[0])**2+(y-far[1])**2:Infinity);
 // Returns along-track fraction and signed perpendicular distance, in guide coordinates.
 function axis(a,b){
  const len=dist(a,b)||1,u=(b[0]-a[0])/len,v=(b[1]-a[1])/len;
  return {len,along:(x,y)=>((x-a[0])*u+(y-a[1])*v)/len,
   across:(x,y)=>(y-a[1])*u-(x-a[0])*v,
   point:(f,d)=>[a[0]+u*f*len-d*v,a[1]+v*f*len+d*u]};
 }
 function snap(p,sign){
  let score=Infinity,result=p;
  sample(p,6,7,(i,x,y)=>{
   if(!fabric[i]||alpha(i)<112||px[4*i]<85)return;
   const weight=(x-p[0])**2*.55+(y-p[1])**2*.36+sign*(y-p[1])*2;
   if(weight<score){result=[x,y];score=weight}
  });
  return result;
 }
 let topTip,bottomTip,nock,guard,focus;
 const arrowPath=arrow.length?[arrow.slice(0,2),arrow.slice(2)]:null;
 const lines=[];
 if(bow){
  topTip=snap(hint.slice(0,2),1);bottomTip=snap(hint.slice(2,4),-1);
  guard=near;focus=topTip;
  const drawn=arrowPath&&dist(arrowPath[0],far)<10&&dist(arrowPath[0],near)>6;
  nock=drawn?arrowPath[0]:null;
  // Each limb bends out from the grip. Keep the inside of the bow open and
  // exclude the cape behind the hand on backsteps.
  for(const tip of [topTip,bottomTip]){
   const a=axis(near,tip),sign=tip===topTip?1:-1;
   const bend=Math.min(a.len*.14,(s.kit==='longbow'?4.7:3.5)*size);
   for(const i of visible){
    const x=X(i),y=Y(i),f=a.along(x,y);
    if(f<-.07||f>1+3*size/a.len)continue;
    if(s.kit==='shortbow'&&s.move==='piercingShot'&&tip===bottomTip&&
       k>=2&&k<=7&&(y>tip[1]+.9||x<tip[0]-1))continue;
    const d=sign*a.across(x,y),curve=bend*Math.sin(Math.PI*clamp(f,0,1));
    const h=handDist(x,y)/size**2;
    if(h<18&&(skin[i]||h<8))continue;
    const edge=f<.18?3.9:6.8;
    if(Math.abs(d-curve)>(f>.62?9:edge)*size||d< -(f>.62?7:3.6)*size)continue;
    if(s.move==='backstep'&&d>2*size&&px[4*i]-px[4*i+1]<19&&px[4*i]>55)continue;
    label[i]=6;
   }
  }
 }else if(cross){
  guard=stockOnly?hint.slice(0,2):near;focus=center(hint.slice(2),3.6,3.6,i=>px[4*i]>177&&px[4*i+1]>95&&px[4*i+2]<122);
  const a=axis(guard,focus);
  topTip=a.point(.64,-a.len*.245);bottomTip=a.point(.64,a.len*.245);
  nock=a.point(.15,0);
  for(const i of visible){
   if(label[i])continue;
   const x=X(i),y=Y(i),f=a.along(x,y),v=a.across(x,y),d=Math.abs(v),h=handDist(x,y)/size**2;
   if(h<18&&(skin[i]||h<8))continue;
   const stock=f>-.15&&f<1.10&&d<(f<.45?4.1:3.2)*size;
   const limb=f>.52&&f<1.02&&d<.33*a.len&&
    (Math.abs(Math.hypot(f-.66,v/a.len)-.235)<.09||px[4*i+2]>px[4*i]-42);
   if(stock||limb)label[i]=6;
  }
 }
 if(armed){
  if(nock)lines.push(axis(topTip,nock),axis(nock,bottomTip));
  else lines.push(axis(topTip,bottomTip));
  // Thin lines on the original pose may be absent or hidden by the arm.
  // Only assign existing dark strands, never draw a synthetic string.
  const shaft=arrowPath&&axis(...arrowPath);
  for(const i of visible){
   if(label[i]===13)continue;
   const x=X(i),y=Y(i),hand=handDist(x,y)/size**2;
   if(hand<18&&(skin[i]||hand<8)){label[i]=8;continue}
   if(shaft){
    const f=shaft.along(x,y);
    if(f>-.035&&f<1.05&&Math.abs(shaft.across(x,y))<(f>.76||f<.18?1.82:1.17)*size){
     label[i]=12;continue;
    }
   }
   if(label[i]===6&&bow&&hand>22&&px[4*i]<130&&
      lines.some(a=>Math.abs(a.across(x,y))<.71*size&&a.along(x,y)>.04&&a.along(x,y)<.96)){
     label[i]=11;continue;
   }
   if(label[i]||px[4*i]>164)continue;
   for(const a of lines){
    const f=a.along(x,y);
    if(f>.02&&f<.98&&Math.abs(a.across(x,y))<.82*size&&
       (px[4*i]<93||alpha(i)<190||!alpha(i-3)||!alpha(i+3))){
     label[i]=11;break;
    }
   }
  }
 }
 // Separate disconnected row runs at the concave tips and along open
 // stretches of string. A wide run touching the torso stays under the hand.
 if(armed){
  const shaft=arrowPath&&axis(...arrowPath);
  const stock=cross?axis(guard,focus):null;
  for(let row=0;row<n;row+=W){
   for(let j=row;j<row+W;){
    if(alpha(j)<25){j++;continue}
    const start=j;
    while(j<row+W&&alpha(j)>=25)j++;
    const width=(j-start)*z;
    if(width>13*size)continue;
    const x=(X(start)+X(j-1))/2,y=Y(start);
    if(handDist(x,y)<(4.5*size)**2)continue;
    let id=0;
    const thin=width<2.55*size;
    if(shaft&&shaft.along(x,y)>.1&&shaft.along(x,y)<1.14&&Math.abs(shaft.across(x,y))<3*size)id=12;
    else if(bow){
     if(y<topTip[1]-4*size||y>bottomTip[1]+4*size)continue;
     const tip=y<near[1]?topTip:bottomTip;
     const a=axis(near,tip),f=a.along(x,y);
     if(thin&&lines.some(line=>Math.abs(line.across(x,y))<4*size&&line.along(x,y)>-.03&&line.along(x,y)<1.03))id=11;
     else if(f>.07&&f<1.17&&Math.abs(a.across(x,y))<9*size&&
       (x>near[0]-7*size||Math.abs(x-tip[0])<7*size))id=6;
    }else if(stock.along(x,y)>.5&&stock.along(x,y)<1.1&&Math.abs(stock.across(x,y))<.36*stock.len)id=6;
    if(!id)continue;
    for(let i=start;i<j;i++)if(!label[i]||label[i]===6&&id!==6)label[i]=id;
   }
  }
 }
 // Finish the silhouette around recurved tips. A detached island after removal
 // can be a string, a bow limb or loose ammunition. Keep unrelated effects intact.
 if(armed){
  const seen=new Uint8Array(n),queue=new Int32Array(n);
  const part=i=>label[i]===6||label[i]===11||label[i]===12;
  for(const seed of visible){
   if(seen[seed]||part(seed)||alpha(seed)<35)continue;
   let next=0,len=1,contacts=0,protect=false;
   seen[seed]=1;queue[0]=seed;
   while(next<len){
    const i=queue[next++];
    if(label[i]||handDist(X(i),Y(i))<16*size*size)protect=true;
    for(const j of [i-1,i+1,i-W,i+W]){
     if(j<0||j>=n||alpha(j)<35)continue;
     if(part(j)){contacts++;continue}
     if(!seen[j]){seen[j]=1;queue[len++]=j}
    }
   }
   if(!protect&&contacts&&len*z*z<350*size*size)for(let j=0;j<len;j++){
    const i=queue[j],x=X(i),y=Y(i);
    label[i]=bow&&lines.some(a=>Math.abs(a.across(x,y))<1.3*size)&&px[4*i]<124?11:6;
   }
  }
  for(const i of visible)if(!label[i]&&alpha(i)<35){
   for(const j of [i-1,i+1,i-W,i+W])if(part(j)){label[i]=label[j];break}
  }
 }
 // Female quivers hang at the belt. Male feathers rise behind the shoulder.
 let quiver=null;
 if(q.length){
  const feathers=center(q,6*size,5.5*size,i=>!label[i]&&metal[i]);
  const end=[feathers[0]+(female?-3.7:7.6)*size,feathers[1]+(female?16:14)*size];
  const a=axis(feathers,end);
  quiver=[local(feathers),local(end)];
  for(const i of visible){
   if(label[i])continue;
   const x=X(i),y=Y(i),f=a.along(x,y);
   if(f>-.24&&f<1.07&&Math.abs(a.across(x,y))<(f<.15?4.5:3.8)*size&&
     (!skin[i]||handDist(x,y)>28*size**2))label[i]=10;
  }
 }
 // Locate the face from the densest warm skin patch above the collar, excluding the hands.
 const body=visible.filter(i=>!label[i]&&alpha(i)>80);
 let top=100,bottom=0;
 for(const i of body){
  if(Y(i)<top&&handDist(X(i),Y(i))>64*size**2)top=Y(i);
  bottom=Math.max(bottom,Y(i));
 }
 const height=bottom-top,scale=clamp(size,height/112,height/56);
 const crouched=s.move==='jump'&&k>0&&k<s.count-1||cross&&s.move==='piercingShot'&&k>0&&k<5;
 const faceY=top+Math.min((female?20:23)*scale,height*.4);
 const facePixels=i=>!label[i]&&skin[i]&&px[4*i]>208&&px[4*i+1]>131&&handDist(X(i),Y(i))>34*scale**2;
 const chin=center([50,faceY],45,12*scale,facePixels);
 const face=center(chin,9*scale,8*scale,facePixels);
 const brow=[face[0],face[1]-2.2*scale];
 const collar=face[1]+8.7*scale;
 const headX=face[0]-(front?0:7.7*scale);
 const cloth=i=>!label[i]&&fabric[i];
 const shirt=center([headX-(front?0:2*scale),collar+11*scale],14*scale,10*scale,cloth);
 const shoulder=center([front?shirt[0]-10*scale:shirt[0],collar+4*scale],7*scale,6*scale,cloth);
 const waistY=collar+(crouched?14:18)*scale;
 const hipY=clamp(waistY+6*scale,top+.5*height,top+.72*height);
 const hip=center([shirt[0]-(!front&&crouched?8*scale:0),hipY],16*scale,6*scale,i=>!label[i]);
 const kneeY=hip[1]+(bottom-hip[1])*.33,bootY=hip[1]+(bottom-hip[1])*.61;
 function pair(y){
  let left=hip[0]-8*scale,right=left+16*scale;
  for(let t=0;t<3;t++){
   const div=(left+right)/2;
   left=center([left,y],18*scale,5*scale,i=>!label[i]&&X(i)<div)[0];
   right=center([right,y],18*scale,5*scale,i=>!label[i]&&X(i)>=div)[0];
  }
  return [[left,y],[right,y]];
 }
 const knees=pair(kneeY),bootTops=pair(bootY);
 const elbow=center(mid(shoulder,near,.6),7*scale,6*scale,cloth);
 const cape=[shirt[0]-9*scale,collar+2*scale];
 const wrists=palms.map((p,index)=>{
  const base=index?[shirt[0]+9*scale,shoulder[1]]:shoulder;
  const dir=mid(base,p,.54);
  return mid(p,dir,Math.min(1,5.4*scale/(dist(dir,p)||1)));
 });
 for(const i of visible){
  if(label[i])continue;
  const x=X(i),y=Y(i),r=px[4*i],g=px[4*i+1],b=px[4*i+2];
  const facePart=((x-face[0])/(front?10*scale:8*scale))**2+((y-face[1])/(7.9*scale))**2<1;
  const hand=handDist(x,y)/(scale*scale);
  if(hand<23&&(skin[i]||hand<12)&&(!facePart||hand<10)){label[i]=8;continue}
  if(facePart&&(skin[i]||b<51||r>200))continue;
  if(wrists.some(p=>(x-p[0])**2+(y-p[1])**2<(4.6*scale)**2)&&!facePart){label[i]=5;continue}
  if(y<collar-1*scale&&Math.abs(x-headX)<20*scale){
   if(!skin[i]||x<face[0]-8*scale||y<face[1]-5*scale)label[i]=1;
   continue;
  }
  if(female&&y<waistY+4*scale&&(x<shirt[0]-10*scale||front&&x>shirt[0]+11*scale)&&
     (r>g+13&&g<b+47&&r-b>16||r<63&&b<46)){label[i]=1;continue}
  if(y<hip[1]+12*scale&&(x<shirt[0]-10*scale||r-g<19&&g>b+6&&y<collar+9*scale)
    &&!metal[i]&&!skin[i]){label[i]=7;continue}
  if(y>bootY-3*scale){label[i]=4;continue}
  if(y>waistY-3*scale&&y<waistY+4*scale&&Math.abs(x-hip[0])<13*scale&&!metal[i]){label[i]=9;continue}
  if(y>waistY+1*scale){label[i]=3;continue}
  if(skin[i]&&g>133&&r>209&&y<collar+2*scale)continue;
  if(x<shirt[0]-11*scale||x>shirt[0]+13*scale||y<collar-1*scale){
   if(!skin[i])label[i]=x<shirt[0]?7:5;
   continue;
  }
  label[i]=2;
 }
 const rot=focus?Math.atan2(focus[1]-guard[1],focus[0]-guard[0]):null;
 const rig={...L.template(s,k),brow:local(brow),cape:local(cape),shoulder:local(shoulder),
  elbow:local(elbow),shirtCenter:local(shirt),hip:local(hip),pantsCenter:local(mid(knees[0],knees[1])),
  gripZone:local(near),freeHandZone:far?local(far):null,farHandHidden:!far,
  knees:knees.map(local),bootTops:bootTops.map(local),wrists:wrists.map(local),
  shoulderRad:+Math.atan2(shoulder[0]-hip[0],hip[1]-shoulder[1]).toFixed(4),
  hatRad:+Math.atan2(headX-shirt[0],shirt[1]-face[1]).toFixed(4),
  weaponVisible:!!focus,guard:focus?local(guard):null,focus:focus?local(focus):null,quiver,
  bow:armed?{tips:[local(topTip),local(bottomTip)],nock:nock?local(nock):null}:null,
  arrow:arrowPath?arrowPath.map(local):null,
  bladeRad:focus?+rot.toFixed(4):null,bladeLength:focus?+(dist(guard,focus)/z).toFixed(3):null};
 assert.deepEqual(L.validate(s,k,rig),[],s.path+' '+k);
 return {label,rig};
}
function validate(counts,rig,s,k){
 assert.equal(!!counts[6],rig.weaponVisible,s.path+' '+k);
 assert.equal(!!counts[6],s.kit!=='unarmed',s.path+' '+k);
 assert(counts[2]&&counts[8]&&(!rig.arrow||counts[12]),s.path+' '+k+' '+counts);
}
module.exports={separate,cut};
if(require.main===module)pack(process.argv.includes('--check'),{job:'archer',guides,separate,Parts,validate})
 .catch(e=>{console.error(e);process.exitCode=1});
