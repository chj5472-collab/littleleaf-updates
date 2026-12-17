// Little Leaf / breathing study. Offline animation bake: node render.cjs (requires Sharp).
// Character skin is mapped onto a shallow orthographic surface. A costal arch,
// a supported clavicle / upper arm, skull pivot and secondary locks are posed
// separately. Forearm support, palm, legs and the floor are stationary.
const sharp=require('sharp'), fs=require('node:fs'), assert=require('node:assert/strict');
process.chdir(__dirname);
const width=400,height=400,root=[200,380],period=3600;
const durations=[320,280,240,240,280,360,320,280,280,280,320,400];
assert.equal(durations.reduce((s,n)=>s+n,0),period);
const {PI,cos,sin,hypot,abs,min,max,sqrt,exp,atan2,round,floor}=Math;
const clip=x=>min(1,max(0,x)),s=(a,b,x)=>{const t=clip((x-a)/(b-a));return t*t*(3-2*t)};
const dome=(x,y,cx,cy,rx,ry)=>exp(-((x-cx)**2/rx**2+(y-cy)**2/ry**2));
const q=x=>Math.round(x*1000)/1000;
const plans={
 male:{brow:[102,327],hat:-.66,cape:[140,309],shoulder:[158,331],elbow:[166,364],hand:[131,371],under:[106,364],boots:[[278,361,-1.50],[277,344,-1.13]],hips:[228,349],knees:[[259,361],[253,333]],pin:[103,355],hood:[152,304],chest:[162,343],rimY:319,flank:[181,330],forelock:[89,289],hem:213},
 female:{brow:[116,323],hat:-.62,cape:[146,313],shoulder:[163,334],elbow:[171,365],hand:[137,372],under:[119,363],boots:[[280,362,-1.50],[279,345,-1.16]],hips:[231,350],knees:[[260,362],[255,334]],pin:[114,354],hood:[159,310],chest:[167,344],rimY:322,flank:[185,332],forelock:[98,307],hem:216}
};
const timing=durations.map((ms,k)=>{
 const start=durations.slice(0,k).reduce((a,b)=>a+b,0);
 return {k,ms,start,center:start+ms/2-durations[0]/2}
});
const cycle=(t,apex)=>.5-.5*cos(PI*(t<=apex?t/apex:(period-t)/(period-apex)));
function poseFor(sex,k) {
 const p=plans[sex],f=sex==='female',t=timing[k].center;
 const abdomen=cycle(t,1260),ribs=cycle(t,1390),clavicle=cycle(t,1510),cloth=cycle(t,1570),head=cycle(t,1620);
 const [cx,cy]=p.chest,[px,py]=p.pin,[hx,hy]=p.hood;
 const amplitude=f?6.10:6.4;
 // A rib supported on the far side rises along a shallow arc. Its camera-facing
 // surface rotates toward the light as it expands. Coordinates are raw pixels.
 const ribAngle=Math.asin(amplitude/47)*ribs, ribRaise=47*sin(ribAngle);
 const upperAngle=.114*clavicle,shoulderLift=38*sin(upperAngle);
 // The elbow is on the lawn. Solve the remaining depth so humerus length
 // stays constant as the shoulder rises. Orthographic camera looks along -Z.
 const [sx,sy]=p.shoulder,[ex,ey]=p.elbow;
 const a=sx-ex,b=sy-ey,c=23;
 const armLen=hypot(a,b,c), ax=a-.72*clavicle,ay=b-shoulderLift;
 const az=sqrt(armLen*armLen-ax*ax-ay*ay);
 assert(abs(hypot(ax,ay,az)-armLen)<1e-7);
 const u0=[a/armLen,b/armLen,c/armLen],u1=[ax/armLen,ay/armLen,az/armLen];
 const [wx,wy,wz]=[u0[1]*u1[2]-u0[2]*u1[1],u0[2]*u1[0]-u0[0]*u1[2],u0[0]*u1[1]-u0[1]*u1[0]];
 const v=1/(1+u0[0]*u1[0]+u0[1]*u1[1]+u0[2]*u1[2]);
 const roll=-.019*head;
 // Delayed secondary motion in the upper hair, not the supporting forearm.
 const spring=.84*cycle(t,1690)+.16*cycle(t,1910);
 function skin(x,y) {
   if(x>p.hem+3||y>=360||k===0)return [x,y,0,1];
   const support=s(360,344,y);
   const torso=s(hx-(f?28:29),hx-9,x)*s(p.hem+1,p.hem-30,x);
   const headMask=s(hx-4,hx-22,x)*s(356,337,y)*s(f?65:36,f?91:55,x);
   // Back of the skull rocks a fraction about the cheek contact point.
   let dx=((x-px)*(cos(roll)-1)-(y-py)*sin(roll))*headMask;
   let dy=((x-px)*sin(roll)+(y-py)*(cos(roll)-1)-.4*head)*headMask;
   let dz=-.75*headMask*head;
   const tail=f?dome(x,y,148,305,14,12):dome(x,y,68,275,23,12);
   const lock=f?dome(x,y,78,303,17,19):dome(x,y,105,296,42,27);
   dx+=(f?-.52:-.67)*spring*tail-.35*spring*lock;
   dy-=(f?1.05:1.38)*spring*tail+.50*spring*lock;
   const buckle=1-.90*s(13,6,abs(x-(f?201:197)))*s(13,7,abs(y-(f?348:347)));
   const w=torso*support*buckle;
   if(w<.00001)return [x+dx,y+dy,dz,1];
   const arch=s(cy+19,cy-24,y);
   const rib=s(cx+42,cx+1,x);
   const flank=s(cx+54,cx+22,x);
   const shift=1.45*abdomen+2.2*ribs;
   const dorsalY=-(rib*ribRaise+(1-rib)*shift*flank);
   const collar=dome(x,y,hx,hy,21,13);
   let tx=-.75*clavicle*rib+.28*abdomen*(1-rib)+.5*collar*cloth;
   let ty=dorsalY*(.34+.66*arch)-.72*collar*cloth;
   let tz=47*(1-cos(ribAngle))*rib+2.1*ribs*arch;
   // Rotate a cylindrical upper sleeve around the planted elbow (Rodrigues).
   const ux=x-ex,uy=y-ey;
   const armAxis=ex+a*clip((y-ey)/b);
   const reach=clip((ux*a+uy*b)/(a*a+b*b));
   const roundness=sqrt(max(0,1-((x-armAxis)/18)**2));
   const uz=c*reach+7*roundness;
   const kx=wy*uz-wz*uy,ky=wz*ux-wx*uz,kz=wx*uy-wy*ux;
   const rx=kx+(wy*kz-wz*ky)*v,ry=ky+(wz*kx-wx*kz)*v,rz=kz+(wx*ky-wy*kx)*v;
   const sleeve=s(22,9,abs(x-armAxis))*s(p.rimY-2,p.rimY+10,y)*s(360,348,y)*.90;
   dx+=w*(tx*(1-sleeve)+rx*sleeve);
   dy+=w*(ty*(1-sleeve)+ry*sleeve);
   dz+=w*(tz*(1-sleeve)+rz*sleeve);
   // Raised fabric catches a little morning light. The crease under
   // the hood deepens, and the cuff shadow retracts from the planted hand.
   const rim=dome(x,y,hx+3,hy+6,16,6),fold=dome(x,y,cx+11,cy-11,4,12);
   const fabric=(.050*ribs*arch+.036*clavicle*roundness)*sleeve
           +.035*cloth*rim-.073*cloth*fold-.032*clavicle*dome(x,y,hx-4,hy+17,5,13)
           +.022*abdomen*dome(x,y,cx+23,cy-7,7,15);
   return [x+dx,y+dy,dz,1+w*fabric]
 }
 const [actualX,actualY]=skin(sx,sy); const armDirection=atan2(actualY-ey,actualX-ex)-atan2(b,a);
 return {skin,headRoll:roll,armDirection,ribs,az,shoulderLift}
}
// Local Catmull-Rom texture reconstruction in premultiplied alpha. Integer
// texels and all completely stationary regions are copied bit for bit.
function cubic(t) {
 const u=t*t,w=t*u;
 return [-.5*t+u-.5*w,1-2.5*u+1.5*w,.5*t+2*u-1.5*w,-.5*u+.5*w]
}
function sample(src,out,o,u,v,l) {
 const x=floor(u),y=floor(v),U=cubic(u-x),V=cubic(v-y);
 let A=0,R=0,G=0,B=0;
 for(let b=0;b<4;b++)for(let a=0;a<4;a++){
   const z=((y+b-1)*400+x+a-1)*4,ww=V[b]*U[a]*src[z+3];
   A+=ww;R+=ww*src[z];G+=ww*src[z+1];B+=ww*src[z+2];
 }
 if(A<18){out.fill(0,o,o+4);return}
 const light=l/A;
 out[o]=round(max(0,min(255,R*light)));out[o+1]=round(max(0,min(255,G*light)));out[o+2]=round(max(0,min(255,B*light)));out[o+3]=min(255,round(A))
}
// Rasterize the skinned mesh onto a 400px cell. No per-frame trimming.
function render(src,pose) {
 const out=Buffer.from(src),grid=[];
 for(let y=244;y<=364;y+=2){
  let row=[];
  for(let x=12;x<=228;x+=2)row.push([...pose.skin(x,y),x,y]);
  grid.push(row)
 }
 function tri(A,B,C) {
  const dx=B[0]-A[0],dy=B[1]-A[1],ex=C[0]-A[0],ey=C[1]-A[1];
  const det=dx*ey-dy*ex;assert(det>.20,'folded triangle');
  if(A[0]===A[4]&&A[1]===A[5]&&B[0]===B[4]&&B[1]===B[5]&&C[0]===C[4]&&C[1]===C[5])return;
  const l=Math.ceil(min(A[0],B[0],C[0])-.5),r=floor(max(A[0],B[0],C[0])-.5);
  const t=Math.ceil(min(A[1],B[1],C[1])-.5),b=floor(max(A[1],B[1],C[1])-.5);
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
   const qx=x+.5-A[0],qy=y+.5-A[1],p=(qx*ey-qy*ex)/det,z=(dx*qy-dy*qx)/det,m=1-p-z;
   if(min(p,z,m)<-1e-8)continue;
   const u=m*A[4]+p*B[4]+z*C[4]-.5,v=m*A[5]+p*B[5]+z*C[5]-.5;
   const light=m*A[3]+p*B[3]+z*C[3];
   sample(src,out,(400*y+x)*4,u,v,light)
  }
 }
 for(let y=1;y<grid.length;y++)for(let x=1;x<grid[y].length;x++){
   const a=grid[y-1][x-1],b=grid[y-1][x],c=grid[y][x],d=grid[y][x-1];
   tri(a,b,c);tri(c,d,a)
 }
 return out;
}
function anchors(sex,k,pose){
 const p=plans[sex],point=P=>pose.skin(...P).slice(0,2).map(q);
 return {
  k,ms:durations[k],startMs:timing[k].start,scale:1,root,
  brow:point(p.brow),hatRad:q(p.hat+pose.headRoll),cape:point(p.cape),
  shoulder:point(p.shoulder),shoulderRad:q(atan2(p.elbow[1]-p.shoulder[1],p.elbow[0]-p.shoulder[0])-PI/2+pose.armDirection),
  gripZone:point(p.hand),freeHandZone:point(p.under),bootTops:p.boots,elbow:point(p.elbow),knees:p.knees,hip:p.hips,
  collar:point(p.hood),chest:point(p.chest),
  weaponVisible:false,guard:null,bladeRad:null,bladeLength:null,
  occlusion:'restingOnArm'
 }
}
(async()=>{
 const sleep={id:'sleep',cell:[400,400],root,sheet:[4800,400],count:12,artHeight:{male:338,female:334},
  direction:'right',loop:true,durationMs:period,frameMs:durations,
  files:{male:'male-sleep.webp',female:'female-sleep.webp'},events:[],
  phase:{exhaled:0,inhaled:5},weaponVisible:false,
  occlusionRules:{restingOnArm:{
    farHand:'partly covered by cheek, fingers tucked in',nearHand:'above far arm and lawn, in front of tunic',
    cape:'behind hair and torso',farBoot:'partly behind near boot',head:'in front of supporting arm'
  }}};
 const plan={version:1,reference:'feature/story-renewal@3e4a747b2e51acf4e82578e60844338d8e24e724',coordinates:'frame-local px, top left, right +X, down +Y, right-facing, clockwise radians, zero-based frame',
 composite:{cell:[560,520],root:[280,472]},site:{mapId:'homeYard',spawn:[456,574]},motions:{sleep}};
 for(let sex of ['male','female']){
  sleep[sex]=[];
  const src=await sharp(sex+'-sleep.png').ensureAlpha().raw().toBuffer();
  const frames=[],sheet=Buffer.alloc(4800*400*4);
  fs.mkdirSync('../frames/'+sex,{recursive:true});
  fs.mkdirSync('../game',{recursive:true});
  for(let k=0;k<12;k++){
   const pose=poseFor(sex,k),out=render(src,pose);
   sleep[sex].push(anchors(sex,k,pose));
   const f='../frames/'+sex+'/sleep-'+String(k).padStart(2,'0')+'.png';
   await sharp(out,{raw:{width,height,channels:4}}).png({compressionLevel:9}).toFile(f);
   for(let y=0;y<height;y++)out.copy(sheet,(4800*y+400*k)*4,y*1600,(y+1)*1600);
   frames.push(out);
  }
  const result=await sharp(sheet,{raw:{width:4800,height:400,channels:4}}).webp({lossless:true,effort:6}).toFile('../game/'+sleep.files[sex]);
  const dif=frames.map((im,k)=>{
   const last=frames[(k+11)%12];let d=0;
   for(let j=0;j<im.length;j+=4)d+=(abs(im[j]-last[j])+abs(im[j+1]-last[j+1])+abs(im[j+2]-last[j+2]))*im[j+3]/765+abs(im[j+3]-last[j+3]);
   return round(d/255);
  });
  console.log(sex,'sheet bytes',result.size,'delta from preceding frame',dif,'hood y',sleep[sex].map(f=>f.collar[1]));
 }
 fs.writeFileSync('../game/motion-anchors.json',JSON.stringify(plan,null,2)+'\n')
})().catch(e=>{console.error(e);process.exitCode=1});
