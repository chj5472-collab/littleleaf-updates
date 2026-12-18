'use strict';
// Offline-only. All measurements are made on the decoded source before any field scaling.
const assert=require('node:assert/strict');
const {cut,pack}=require('./part-packs.cjs');
const L=require('../dist/gear/job-layers.js');
const Parts=require('../dist/gear/mage.js');
const guides=require('../../art-source/story/gear/mage/guides.json');
const clamp=(v,l,h)=>Math.min(h,Math.max(v,l));
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const mid=(a,b,f=.5)=>[a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])];
const parse=v=>v==='-'?[]:v.match(/../g).map(Number);
function separate(s,k,{px,W,H,l,t}){
 const [hint,hands]=guides[s.path].frames[k].split('/').map(parse);
 const large=s.kit==='distanceStaff',orb=s.kit==='orb',book=s.kit==='spellbook',front=s.move==='front';
 const female=s.sex==='female',swing=large&&s.move==='idle'&&k>=2&&k<=5;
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
  fabric[i]=+(b>=r-5&&b>g+4&&b>39);
  metal[i]=+(b>57&&g>r-13&&b>=r-6);
  if(swing&&(g>r+18&&b>r+25||!hint.length&&alpha(i)<180&&g>r))label[i]=10;
  if(large&&s.move==='idle'&&k===6&&Y(i)>87&&X(i)>60)label[i]=10;
 }
 const near=center(hands.slice(0,2),6*size,6*size,i=>skin[i]&&px[4*i]>194);
 const far=hands.length>2?center(hands.slice(2),6*size,6*size,i=>skin[i]&&px[4*i]>194):null;
 const palms=far?[near,far]:[near];
 const handDist=(x,y)=>Math.min((x-near[0])**2+(y-near[1])**2,far?(x-far[0])**2+(y-far[1])**2:Infinity);
 let guard,focus,bounds;
 // Use the detached outline when a floating book or orb has no connection to the hand.
 function detached(x,y,w,h){
  let start=-1,min=Infinity;
  sample([x,y],w*.5,h*.5,(i,u,v)=>{
   const d=(u-x)**2+(v-y)**2;
   if(d<min&&alpha(i)>100){min=d;start=i}
  });
  if(start<0)return false;
  const queue=[start],seen=new Set(queue);
  for(const i of queue){
   if(Math.abs(X(i)-x)>w+3||Math.abs(Y(i)-y)>h+3)return false;
   for(const j of [i-W,i+W,i%W?i-1:-1,i%W<W-1?i+1:-1]){
    if(seen.has(j)||!alpha(j)||alpha(j)<12)continue;
    seen.add(j);queue.push(j);
   }
  }
  if(queue.length*z*z<w*h*.45)return false;
  for(const i of queue)label[i]=6;
  return true;
 }
 if(orb){
  const glow=i=>px[i*4+2]>112&&px[i*4+2]>px[i*4]+9&&px[i*4+2]>px[i*4+1]+24;
  focus=center(hint,8*size,8*size,glow);
  let [x,y]=focus,r=6.9*size;
  if(!detached(x,y,r,r)){
   // The orb may pass over the hair, or have a translucent edge touching a finger.
   const radii=[];
   for(let a=0;a<Math.PI*2;a+=Math.PI/18){
    for(let d=2*size;d<=9.5*size;d+=z*.6){
     const [u,v]=local([x+d*Math.cos(a),y+d*Math.sin(a)]);
     const i=(v-t)*W+u-l;
     if(!alpha(i)||!glow(i)){radii.push(d);break}
    }
   }
   if(radii.length>15)r=clamp(radii.sort((a,b)=>a-b)[radii.length>>1]+1.6*size,5.7*size,8*size);
   sample(focus,r+2,r+2,(i,u,v)=>{
    const d=(u-x)**2+(v-y)**2;
    if(d<=r*r||d<=(r+2)**2&&glow(i))label[i]=6;
   });
  }
  guard=near;
 }else if(book&&hint.length){
  const [left,top,right,bottom]=hint,w=(right-left)*.5,h=(bottom-top)*.5,x=left+w,y=top+h;
  const onFloor=s.move==='idle'&&(k===1||k===2);
  if(!detached(x,y,w,h)){
   sample([x,y],w+1.1,h+1.1,(i,u,v)=>{
    if(u<left+1&&v>top+.5*h&&handDist(u,v)>121&&v<bottom-2&&fabric[i])return;
    if(handDist(u,v)<(5.1*size)**2&&skin[i])return;
    if(handDist(u,v)<(4*size)**2&&v>y&&s.move!=='meteor')return;
    if(s.move==='meteor'&&v<y&&u<x&&handDist(u,v)<(4.6*size)**2)return;
    if(onFloor&&u<left+w*.34&&v<top+h*.45)return;
    if(s.move==='idle'&&k>=3&&k<=6&&u<x&&v>y&&handDist(u,v)<(4.4*size)**2)return;
    label[i]=6;
   });
  }
  guard=[x,y];focus=[right,y];
  if(s.move==='idle'&&[4,6].includes(k)){
   sample([right,top-4],7,6,(i,u,v)=>{if(v<top&&u>right-6)label[i]=10});
  }
 }else if(hint.length){
  // Fit the staff along its own axis. The crystal and the shaft have different widths.
  guard=hint.slice(0,2);focus=hint.slice(2);
  const gem=i=>large?metal[i]&&px[i*4+1]>150:metal[i]&&px[i*4+2]>153&&px[i*4+2]>px[i*4+1]+20;
  focus=center(focus,large?6:4,large?6:4,gem);
  const axis=()=>{
   const len=dist(guard,focus),dx=(focus[0]-guard[0])/len,dy=(focus[1]-guard[1])/len;
   return {len,dx,dy,u:(x,y)=>(x-guard[0])*dx+(y-guard[1])*dy,v:(x,y)=>(y-guard[1])*dx-(x-guard[0])*dy};
  };
  if(large){
   const a=axis(),points=[];
   for(const i of visible){
    if(!metal[i])continue;
    const u=a.u(X(i),Y(i)),v=a.v(X(i),Y(i));
    if(u>=0&&u<a.len-15*size&&Math.abs(v)<4*size)points.push([u,v]);
   }
   let su=0,sv=0,suu=0,suv=0;
   for(const [u,v] of points){su+=u;sv+=v;suu+=u*u;suv+=u*v}
   const m=points.length;
   if(m*z*z>14*size*size){
    const slope=(m*suv-su*sv)/(m*suu-su*su||1);
    const offset=clamp((sv-slope*su)/m,-3,3);
    guard=[guard[0]-a.dy*offset,guard[1]+a.dx*offset];
   }
  }
  const a=axis();
  for(const i of visible){
   const x=X(i),y=Y(i),u=a.u(x,y)/size,v=Math.abs(a.v(x,y))/size,d=a.len/size-u;
   if(u< -4.2||d< (large?-11:-6))continue;
   const radius=large?(d<11?9.75:d<20?4.5:u<8?4.1:3.4):(d<6?5.4:s.move==='jump'?3.45:2.7);
   if(v>radius)continue;
   const hand=handDist(x,y)/size**2;
   if(hand<26&&skin[i]||hand<13&&!metal[i])continue;
   if(!large&&s.move==='jump'&&skin[i]&&px[i*4+1]>138&&hand>48)continue;
   if(large&&d>12&&u>6&&v>1.5&&fabric[i]&&!metal[i]&&px[i*4+1]+23<px[i*4])continue;
   if(large&&d<14&&!metal[i]&&px[i*4]>110&&px[i*4]-px[i*4+2]>25)continue;
   if(!large&&v>1.9&&d>6&&fabric[i]&&px[i*4+2]>px[i*4]+6)continue;
   label[i]=6;
  }
 }
 // Pick up the faint fringe of a floating object without expanding into an opaque sleeve.
 if(focus){
  // A tiny disconnected outline beside the extracted object belongs to that object.
  // Never grow across the visible fingers or pick up unrelated dust and spell particles.
  const seen=Buffer.alloc(n),queue=new Int32Array(n);
  for(const first of visible){
   if(seen[first]||label[first]||alpha(first)<45)continue;
   let end=1,border=0,contacts=0,touchesHand=false;
   seen[first]=1;queue[0]=first;
   for(let q=0;q<end;q++){
    const i=queue[q];
    if(handDist(X(i),Y(i))<49*size*size)touchesHand=true;
    for(const j of [i-W,i+W,i%W?i-1:-1,i%W<W-1?i+1:-1]){
     if(!alpha(j)||alpha(j)<45){border++;continue}
     if(label[j]===6){contacts++;continue}
     if(seen[j]||label[j])continue;
     seen[j]=1;queue[end++]=j;
    }
   }
   if(!touchesHand&&contacts&&end*z*z<100*size*size&&(contacts>border*.12||end*z*z<9)){
    for(let q=0;q<end;q++)label[queue[q]]=6;
   }
  }
  // When a book crosses its carrier's palm, keep the fingers in front of the cover.
  if(book)for(const hand of palms)sample(hand,4*size,4*size,(i,x,y)=>{
   if(label[i]===6&&skin[i]&&handDist(x,y)<14*size*size)label[i]=8;
  });
  let x0=100,y0=100,x1=0,y1=0;
  const outline=i=>label[i]===6&&alpha(i)>=68;
  for(const i of visible){
   if(!label[i]&&alpha(i)<68&&(outline(i+1)||outline(i-1)||outline(i-W)||outline(i+W)))label[i]=6;
   if(label[i]!==6)continue;
   x0=Math.min(x0,X(i));x1=Math.max(x1,X(i));y0=Math.min(y0,Y(i));y1=Math.max(y1,Y(i));
  }
  bounds=[...local([x0,y0]),...local([x1,y1])];
  if(book||orb){
   focus=book?[x1,(y0+y1)/2]:[(x0+x1)/2,(y0+y1)/2];
   if(book)guard=[(x0+x1)/2,focus[1]];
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
 const crouched=(book&&s.move==='idle'&&k===2)||(s.kit==='unarmed'&&s.move==='jump'&&[0,3].includes(k));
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
 const waistY=collar+(crouched?13:22.5)*scale;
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
  const x=X(i),y=Y(i),r=px[4*i],g=px[4*i+1],b=px[4*i+2],purple=fabric[i];
  const facePart=((x-face[0])/(front?10*scale:8*scale))**2+((y-face[1])/(7.9*scale))**2<1;
  const hand=handDist(x,y)/(scale*scale);
  const underChin=front||x<headX+8*scale;
  if(hand<30&&(skin[i]||hand<16&&!purple)&&(!facePart||hand<10)){label[i]=8;continue}
  if(facePart&&(skin[i]||b<51||r>200))continue;
  if(y<collar&&Math.abs(x-headX)<20*scale&&(!purple||y<face[1]+4*scale)){
   if(!skin[i]||x<face[0]-8*scale||y<face[1]-5*scale)label[i]=1;
   continue;
  }
  // Long hair crosses the back of the cape, even while jumping.
  if(female&&y<hip[1]+3*scale&&(x<shirt[0]-10*scale||front&&x>shirt[0]+11*scale)&&
     (r>g+13&&g<b+47&&r-b>16||r<63&&b<46)&&!purple){label[i]=1;continue}
  if(hand<45&&skin[i]){label[i]=8;continue}
  if(wrists.some(p=>(x-p[0])**2+(y-p[1])**2<(4.6*scale)**2)&&!facePart){label[i]=5;continue}
  if(y>bootY-3*scale&&!purple&&(y>bootY+2*scale||r-g>16&&g-b>10)){label[i]=4;continue}
  if(y>waistY-5*scale&&y<waistY+11*scale&&Math.abs(x-hip[0])<13*scale&&
     (r-b>31&&g>b+8||r<51&&b<46)){label[i]=9;continue}
  if(y>waistY+1*scale){label[i]=3;continue}
  if(underChin&&y>=collar-3*scale&&y<collar+10*scale&&
     Math.abs(x-shirt[0])<17*scale&&!skin[i]){label[i]=7;continue}
  if(skin[i]&&g>133&&r>209&&y<collar+2*scale)continue;
  label[i]=2;
 }
 const rot=focus?Math.atan2(focus[1]-guard[1],focus[0]-guard[0]):null;
 const rig={...L.template(s,k),brow:local(brow),cape:local(cape),shoulder:local(shoulder),
  elbow:local(elbow),shirtCenter:local(shirt),hip:local(hip),pantsCenter:local(mid(knees[0],knees[1])),
  gripZone:local(near),freeHandZone:far?local(far):null,farHandHidden:!far,
  knees:knees.map(local),bootTops:bootTops.map(local),wrists:wrists.map(local),
  shoulderRad:+Math.atan2(shoulder[0]-hip[0],hip[1]-shoulder[1]).toFixed(4),
  hatRad:+Math.atan2(headX-shirt[0],shirt[1]-face[1]).toFixed(4),
  weaponVisible:!!focus,guard:focus?local(guard):null,focus:focus?local(focus):null,bounds:bounds||null,
  bladeRad:focus?+rot.toFixed(4):null,bladeLength:focus?+(dist(guard,focus)/z).toFixed(3):null};
 assert.deepEqual(L.validate(s,k,rig),[],s.path+' '+k);
 return {label,rig};
}
function validate(counts,rig,s,k){
 assert.equal(!!counts[6],rig.weaponVisible,s.path+' '+k);
 assert(counts.every((count,i)=>i===6||i===10||count>0),s.path+' '+k+' '+counts);
}
module.exports={separate,cut};
if(require.main===module)pack(process.argv.includes('--check'),{job:'mage',guides,separate,Parts,validate})
 .catch(e=>{console.error(e);process.exitCode=1});
