'use strict';
// Offline extraction only. The installed motion cells and hand rectangles are immutable.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto'),vm=require('node:vm');
const {pack}=require('./part-packs.cjs'),{build}=require('./job-sheets.cjs');
const L=require('../dist/gear/job-layers.js'),Parts=require('../dist/gear/fighter.js');
const guides=require('../../art-source/story/gear/fighter/guides.json');
const root=path.join(__dirname,'../../art-source/story/gear/first-jobs');
const handSource=fs.readFileSync(path.join(root,'fighter-hand-frames.js'),'utf8');
const hands=vm.runInNewContext(handSource+';fighterHandFrames');
const atlases={},portraits={};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const mid=(a,b,t=.5)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const distance=(x,y,a)=>(x-a[0])**2+(y-a[1])**2;
const length=(a,b)=>Math.sqrt(distance(...a,b));
function segment(a,b){
 const u=b[0]-a[0],v=b[1]-a[1],len=u*u+v*v||1;
 return (x,y)=>{
  const k=clamp(((x-a[0])*u+(y-a[1])*v)/len,0,1);
  return (x-a[0]-u*k)**2+(y-a[1]-v*k)**2;
 };
}
const points=s=>s.match(/\d{4}/g).map(t=>[+t.slice(0,2),+t.slice(2)]);
function separate(s,k,{l,t,W,H,px}){
 const guide=guides[s.path].frames[k];
 assert(/^\d{8}\/\d{12}\/\d{12}\/\d{4}(\d{4})?$/.test(guide));
 const [[face,waist],left,right,palms]=guide.split('/').map(points);
 const front=s.move==='front',equipped=front&&s.kit!=='unarmed';
 const {tile,w,h}=L.frame(s,k);
 const rect=front?null:hands[s.sex][s.move][tile];
 const {data:atlas,width}=atlases[s.sex],base=portraits[s.sex];
 const z=100/Math.max(W,H),cx=(100-W*z)/2,cy=(100-H*z)/2;
 const scale=clamp(s.ref*z/100,.79,1.38),unit=scale*scale;
 const local=([x,y])=>[l+clamp(Math.floor((x-cx)/z),0,W-1),t+clamp(Math.floor((y-cy)/z),0,H-1)];
 const [hand,far]=palms,legs=[left,right];
 const head=[face[0]-(front?0:7.3*scale),face[1]-3.4*scale];
 const neck=mid(head,waist,.34),chest=mid(neck,waist,.52);
 const shoulder=[neck[0]-(front?9:5)*scale,neck[1]+3*scale];
 const elbow=mid(shoulder,hand,.55);
 const wrists=palms.map((p,i)=>{
  const a=i?[neck[0]+7*scale,neck[1]+4*scale]:shoulder;
  return mid(p,a,Math.min(.65,5.3*scale/(length(p,a)||1)));
 });
 const feet=legs.map(([,a,b])=>segment(a,b));
 const thighs=legs.map(([knee])=>segment(waist,knee));
 const calves=legs.map(([knee,cuff])=>segment(knee,cuff));
 const sleeves=palms.map((p,i)=>segment(i?[neck[0]+5*scale,neck[1]+3*scale]:shoulder,wrists[i]));
 const torso=segment(neck,waist),sash=mid(left[0],right[0]);
 const tail=segment(waist,mid(waist,sash,.65));
 const ribbon=[face[0]-(front?14:17)*scale,face[1]-(front?3:1)*scale];
 const highKick=['gale','skybreaker'].includes(s.move);
 const kicking=s.move==='gale'&&k>0&&k<7||s.move==='skybreaker'&&k>=2&&k<=5;
 const label=Buffer.alloc(W*H);
 function covered(u,v){
  if(!rect)return false;
  const [sx,sy,rw,rh,dx,dy]=rect;
  const x=u-dx,y=v-dy;
  return x>=0&&x<rw&&y>=0&&y<rh&&atlas[4*((sy+y)*width+sx+x)+3]>50;
 }
 for(let i=0;i<label.length;i++){
  const p=4*i;
  if(!px[p+3])continue;
  const col=i%W,row=Math.floor(i/W),x=cx+(col+.5)*z,y=cy+(row+.5)*z;
  const r=px[p],g=px[p+1],b=px[p+2];
  const flesh=r>162&&g>86&&r-g<98&&b>53&&b>g*.52&&r-b<158;
  const cloth=r>54&&r-g>21&&g-b>9&&b<g*.65;
  const white=r>105&&g>77&&b>58&&g-b<55&&b>g*.61;
  const dark=r<95&&g<70&&b<66;
  const hd=Math.min(...palms.map(a=>distance(x,y,a)))/unit;
  const faceD=distance(x,y,face)/unit,headD=distance(x,y,head)/unit;
  const foot=Math.min(feet[0](x,y),feet[1](x,y))/unit;
  const leg=Math.min(thighs[0](x,y),thighs[1](x,y),calves[0](x,y),calves[1](x,y))/unit;
  const arm=Math.min(...sleeves.map(fn=>fn(x,y)))/unit;
  // Portraits use baked gear. Compare only the wrist region to the matching
  // unarmed portrait, ignoring small differences in the WebP encoding elsewhere.
  if(equipped&&hd<65){
   const a=((t+row)*w+l+col)*4;
   if(hd<17||Math.abs(px[p+3]-base[a+3])>14||
      Math.abs(r-base[a])+Math.abs(g-base[a+1])+Math.abs(b-base[a+2])>36){
    label[i]=6;continue;
   }
  }
  if(s.move==='field-rock'&&(k===1||k===2)&&hd<60&&r-b<25&&g-b<16){
   label[i]=10;continue;
  }
  if(!equipped&&(covered(l+col,t+row)||front&&hd<22)&&hd<65){
   label[i]=8;continue;
  }
  if(foot<44&&(white||foot<27&&!cloth||dark&&leg<35)&&foot<hd){
   label[i]=4;continue;
  }
  // A lifted shin crosses above the belt on a roundhouse or a vertical kick.
  // Use the shin and the raised knee even when the attacking foot is above the head.
  const vertical=s.move==='skybreaker'&&(k===3||k===4);
  if(vertical&&y<right[1][1]-1&&x>right[1][0]-4&&hd>30){label[i]=4;continue}
  if(vertical&&x>waist[0]+7*scale&&y>face[1]+3*scale&&y<waist[1]+6*scale){
   label[i]=3;continue;
  }
  if(vertical&&x<right[1][0]-4&&y<face[1]+2*scale){
   if(faceD>72||y<face[1]-5*scale)label[i]=1;
   continue;
  }
  const shin=calves[1](x,y)/unit,knee=distance(x,y,right[0])/unit;
  if(kicking&&hd>32&&x>neck[0]+4*scale&&
     ((shin<152||knee<149)&&arm>29||x>waist[0]+15*scale&&leg<180&&arm>16)){
   label[i]=3;continue;
  }
  if(s.move==='field-rock'&&(k===1||k===2)&&y<face[1]+16*scale&&
     x<face[0]-17*scale&&arm<80&&cloth&&b<g*.53){label[i]=2;continue}
  const orange=cloth&&r-g>50&&g-b>(r-g)*.52&&b<g*.51;
  if(orange&&((s.move==='skills'&&(k===0||k===3)&&y>waist[1]-8*scale&&leg<arm)||
     kicking&&knee<102&&y>waist[1]-5*scale&&hd>24)){label[i]=3;continue}
  if(orange&&y>face[1]+2*scale&&(arm<68||torso(x,y)<115*unit)&&
     y<waist[1]&&leg>43){label[i]=2;continue}
  if(faceD<72&&y>face[1]-6*scale&&(flesh||x>=face[0]-4*scale||front))continue;
  if(y<neck[1]+4*scale&&x<head[0]&&distance(x,y,ribbon)<320*unit&&
     (white&&!cloth||dark&&distance(x,y,ribbon)<26*unit)){label[i]=7;continue}
  if(arm<21&&hd<102&&(!cloth||dark)&&faceD>50){
   if(flesh)continue;
   label[i]=5;continue;
  }
  const raised=highKick&&right[1][1]<waist[1]+7*scale&&
   (calves[1](x,y)<82*unit||thighs[1](x,y)<80*unit&&x>waist[0]+3*scale)&&
   (arm>22||leg<arm)&&x>neck[0]+1.5*scale;
  if(!raised&&foot>30&&((y<face[1]-2*scale&&arm>24)||
    (headD<332&&y<neck[1]+1.5*scale&&(arm>20||y<face[1])))){
   if(!flesh||y<face[1]-5*scale||x<face[0]-7*scale)label[i]=1;
   continue;
  }
  const hairSide=front?Math.abs(x-head[0])>10*scale:x<Math.min(neck[0],waist[0])-7*scale;
  if(s.sex==='female'&&hairSide&&y<waist[1]+10*scale&&arm>29&&leg>29&&
     (!cloth||r-g>g-b+20)&&!flesh&&!raised){label[i]=1;continue}
  if(!raised&&y<waist[1]+7*scale&&x<neck[0]-8*scale&&arm>50&&leg>54&&
     (b>g*.43||g-b<(r-g)*.58)){label[i]=s.sex==='female'?1:7;continue}
  if(!cloth&&(dark||r-g<45)&&((Math.abs(y-waist[1])<3.9*scale&&Math.abs(x-waist[0])<13*scale)||
     tail(x,y)<24*unit&&y>waist[1])){label[i]=9;continue}
  if(flesh&&!cloth&&arm<42)continue;
  if(foot<52&&white&&leg>8){label[i]=4;continue}
  const below=y>waist[1]+1.4*scale;
  const lifted=raised||highKick&&leg<88&&leg<arm&&leg<torso(x,y)*.95/unit||
   s.move==='skills'&&k!==1&&leg<95&&y>waist[1]-4*scale&&arm>28;
  if(lifted||below&&(arm>28||leg<arm||y>waist[1]+7*scale)){
   label[i]=3;continue;
  }
  if(flesh&&!cloth&&faceD<118)continue;
  if(y<face[1]&&x>face[0]+6*scale&&arm<25&&!cloth)continue;
  label[i]=2;
 }
 const rig={...L.template(s,k),brow:local([face[0],face[1]-2.5*scale]),cape:local(ribbon),
  shoulder:local(shoulder),elbow:local(elbow),shirtCenter:local(chest),hip:local(waist),
  pantsCenter:local(mid(waist,sash,.4)),knees:legs.map(a=>local(a[0])),bootTops:legs.map(a=>local(a[1])),
  feet:legs.map(a=>local(a[2])),wrists:wrists.map(local),gripZone:local(hand),
  farHandHidden:!far,freeHandZone:far?local(far):null,
  shoulderRad:+Math.atan2(neck[0]-waist[0],waist[1]-neck[1]).toFixed(4),
  hatRad:+Math.atan2(head[0]-neck[0],neck[1]-head[1]).toFixed(4),weaponVisible:equipped,
  guard:equipped?local(hand):null,bladeRad:equipped?Math.atan2(hand[1]-wrists[0][1],hand[0]-wrists[0][0]):null,
  bladeLength:equipped?length(wrists[0],hand)/z:null};
 assert.deepEqual(L.validate(s,k,rig),[],s.path+' '+k);
 if(rect){
  const [, ,rw,rh,x,y]=rect;
  assert(x>=0&&y>=0&&x+rw<=w&&y+rh<=h,s.path+' '+tile);
 }
 return {label,rig};
}
function validate(counts,rig,s,k){
 assert.equal(!!counts[6],rig.weaponVisible);
 assert(counts[2]&&counts[3]&&counts[4]&&counts[rig.weaponVisible?6:8],s.path+' '+k+' '+counts);
}
async function buildFighter(check){
 const sharp=require('sharp'),index=build(),hash=data=>createHash('sha256').update(data).digest('hex');
 assert.equal(hash(handSource),index.handSHA);
 const sheets=index.sheets.filter(s=>s.job==='fighter');
 for(const s of sheets.filter(s=>s.move==='hands'||s.move==='front'&&s.kit==='unarmed')){
  const raw=fs.readFileSync(path.join(root,s.path));
  assert.equal(hash(raw),s.sha256);
  if(s.move==='hands'){
   for(const sheet of sheets.filter(m=>m.sex===s.sex&&m.move!=='hands'&&m.move!=='front')){
    for(let k=0;k<sheet.count;k++){
     const [x,y,w,h]=hands[s.sex][sheet.move][L.frame(sheet,k).tile];
     assert(w>0&&h>0&&x>=0&&y>=0&&x+w<=s.width&&y+h<=s.height);
    }
   }
   if(s.kit==='handWrap')atlases[s.sex]={width:s.width,data:await sharp(raw).ensureAlpha().raw().toBuffer()};
  }else portraits[s.sex]=await sharp(raw).ensureAlpha().raw().toBuffer();
 }
 await pack(check,{job:'fighter',guides,separate,Parts,validate});
}
if(require.main===module)buildFighter(process.argv.includes('--check'))
 .catch(error=>{console.error(error);process.exitCode=1});
