'use strict';
// Golden Cross: the two bright blades of the 8x4 sheet, in source texels.
// Dust, glints and the expanding ring are cosmetic. Keep this in world space.
window.LeafGoldenCross=(()=>{
 const cooldown=.5;
 JOB_SKILLS.doubleAttack.cd=cooldown;
 const scale=1.3,fps=50,offset=116,rise=66;
 const kits={
  greatsword:{move:'doubleAttack',first:4,ref:[295,340]},
  swordShield:{move:'double',first:2,ref:[430,416]},
  dualBlades:{move:'double',first:3,ref:[414,408]}
 };
 let sheet,trail;
 function image(){
  if(!sheet){sheet=new Image();sheet.src='gear/golden-cross.webp'}
  return sheet;
 }
 // Build scanline spans once from the same swept ribbon as the sprite generator.
 // A hit during a skipped frame must still register, never twice per swing.
 function ribbon(second,frame){
  const sign=second?1:-1,size=second?109:101,head=frame/5;
  const rows=new Map();
  for(let u=0;u<head;u+=.002){
   const z=(2*u-1)*size,width=Math.pow(Math.sin(Math.PI*u/head),.8)*Math.min(1,head*3)*(second?11:8);
   for(let k=-width;k<=width;k+=.72){
    const v=-.0027*z*z+k,x=Math.round(.76*z+.65*v),y=Math.round(sign*(.65*z-.76*v));
    const span=rows.get(y);
    if(!span)rows.set(y,[x,x]);else{span[0]=Math.min(span[0],x);span[1]=Math.max(span[1],x)}
   }
  }
  return Array.from(rows,([y,[l,r]])=>[y*scale,l*scale,(r+1)*scale]);
 }
 const cuts=[false,true].map(second=>Array.from({length:5},(_,i)=>ribbon(second,i+1)));
 function touches(m,v,rows){
  const dx=(m.x-v.x)*v.dir,base=m.y-v.y,h=monsterHitHeight(m),w=monsterHitHalfWidth(m,h);
  if(Math.abs(dx)>128*scale+w||base< -128*scale||base-h>128*scale)return false;
  for(const [y,l,r] of rows)if(y<=base&&y+scale>=base-h&&r>=dx-w&&l<=dx+w)return true;
  return false;
 }
 function tick(dt){
  if(!trail)return;
  if(trail.owner!==p||p.map!==trail.map||p.hp<=0||p.job!=='warrior'||p.secondJob||
     (trail.action!==action&&trail.action.elapsed<trail.action.duration)){trail=null;return}
  if(trail.action!==action)trail.age+=dt;
  if(trail.age>=32/fps)trail=null;
 }
 function step(a){
  if(p.job!=='warrior'||p.secondJob||a.kind!=='doubleAttack')return;
  if(!a.cross){
   const kit=p.equipment?.weapon;
   if(!kits[kit]||a.hit)return;
   image(); // Loading artwork must not switch combat back to two independent checks.
   // Fit all eight poses and both contacts inside the next cast window.
   a.duration=Math.min(a.duration,cooldown);
   const first=Math.max(.08,Math.min(a.impactAt,a.duration-.29));
   a.cross={kit,first,start:first-3/fps,last:-1,followAt:new Map()};
   a.hit=true; // Replace the old circular attack and its delayed second job event.
  }
  const c=a.cross,age=a.elapsed-c.start;
  if(age<0)return;
  if(c.last<0){
   c.amount=(a.soulPower??basicPower())*(.7+.14*(window.firstPower?.('doubleAttack')??p.jobSkills.doubleAttack));
   trail={action:a,owner:p,map:p.map,x:p.x+offset*a.dir,y:p.y-rise,dir:a.dir,age};
  }
  const v=trail;
  if(v?.action!==a||p.map!==v.map||v.owner!==p||action!==a||p.hp<=0)return;
  v.age=age;
  // Either blade starts the same two-hit combo. Keep the target registered
  // after its follow-up so crossing both blades never grants extra hits.
  const end=Math.min(17,Math.floor(age*fps+1e-7));
  while(c.last<end){
   const f=++c.last;
   if(f===0||f===9)leafSound.play(f?'heavySlash':'greatswordSwing');
   const second=f>=9,rows=second?cuts[1][f-10]:cuts[0][f-1];
   if(!rows&&f<12)continue;
   for(const m of mobs){
    if(!m.alive)continue;
    const due=c.followAt.get(m);
    if(due===undefined){
     if(!rows||!touches(m,v,rows))continue;
     c.followAt.set(m,second?f+3:12);
    }else if(due!==f)continue;
    damageMob(m,'doubleAttack',v.dir,c.amount,0,true,due!==undefined?24:0);
    if(action!==a||p!==v.owner||p.map!==v.map||p.hp<=0)return;
   }
  }
 }
 // Use the normal field context so its equipped gear layers run on each frame.
 function pose(g,x,y,unit,a){
  if(!a?.cross||a.kind!=='doubleAttack')return false;
  const {kit,first}=a.cross,profile=kits[kit],female=custom.gender==='female';
  const src=portraitLayer((female?'female':'male')+'-'+kit+'-'+profile.move,'warrior');
  if(!(src?.naturalWidth||src?.width))return false;
  const t=a.elapsed,second=first+9/fps,n=profile.first;
  const k=t<first?Math.floor(t/first*n):t<second?n+Math.min(4-n,Math.floor((t-first)/(second-first)*(5-n))):
   Math.min(7,5+Math.floor((t-second)/(a.duration-second)*3));
  const w=(src.naturalWidth||src.width)/4,h=(src.naturalHeight||src.height)/2,s=124*unit/(.85*profile.ref[+female]);
  g.save();
  try{
   g.translate(x,y);g.scale(a.dir,1);g.imageSmoothingEnabled=false;
   g.drawImage(src,(k%4)*w,(k>>2)*h,w,h,-w*.5*s,-(h-20)*s,w*s,h*s);
  }finally{g.restore()}
  return true;
 }
 function draw(g){
  if(!sheet?.complete||!sheet.naturalWidth||!trail||trail.owner!==p||trail.map!==p.map||p.hp<=0)return;
  const f=Math.floor(trail.age*fps+1e-7);
  if(f<0||f>=32)return;
  g.save();
  try{
   g.translate(trail.x,trail.y);g.scale(trail.dir*scale,scale);g.imageSmoothingEnabled=false;
   g.drawImage(sheet,(f%8)*256,(f>>3)*256,256,256,-128,-128,256,256);
  }finally{g.restore()}
 }
 return Object.freeze({image,tick,step,draw,pose});
})();
