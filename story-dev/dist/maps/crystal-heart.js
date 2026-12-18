'use strict';
// Cave art only. StoryCrystal owns attack clocks, hit tests and the leaf scene.
const CrystalHeart=(()=>{
 const {min,max,sin,cos,round,floor,PI}=Math;
 const reduced=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):{matches:false};
 const root='assets/story/crystal-heart/';
 const ambience=WindForest.makeAmbience(root+'echoes.ogg',.22,18);
 const species='corrupted_crystal_slime';
 const bodyScale=2;
 let art,broken,cued;
 function images(){
  return art??=['boss','spells'].map(key=>{
   const sprite=new Image();sprite.src=root+key+'.webp';return sprite;
  });
 }
 function enter(){broken=cued=null}
 // One short, different interval per tell, routed to the existing effects bus.
 function sound(ac,fx,wanted,tone){
  ambience(ac,fx,wanted);
  if(!wanted||Story.paused)return;
  const a=mobs.find(m=>m.alive&&m.storyBoss)?.crystal;
  if(a?.phase!=='warn'){cued=null;return}
  if(cued===a.wave||a.left<.28)return;
  cued=a.wave;
  const notes=a.wave?[69,76,81]:[74,68,62];
  notes.forEach((note,i)=>tone(note,ac.currentTime+.08*i,.24,.06-i*.012,'sine',fx,.009));
 }
 // Body, shadows and fragments scale around the foot. Attacks use world units.
 function atFoot(g,x,y,field=1){
  g.save();g.translate(x,y);g.scale(bodyScale*field,bodyScale*field);g.translate(-x,-y);
  g.imageSmoothingEnabled=false;
 }
 function body(g,k,x,y,dir){
  g.save();g.translate(x,y);g.scale(dir,1);
  g.drawImage(art[0],k%4*224,floor(k/4)*224,224,224,-56,-104,112,112);
  g.restore();
 }
 function spark(g,k,x,y,size,angle){
  g.save();g.translate(round(x),round(y));g.rotate(angle);
  g.drawImage(art[1],k%4*144+40,328,64,64,-size/2,-size/2,size,size);
  g.restore();
 }
 function light(g,x,y,w,h,alpha,blue){
  if(alpha<=0)return;
  g.save();g.globalCompositeOperation='screen';g.globalAlpha=alpha;
  g.translate(x,y);g.scale(w,h);
  const c=g.createRadialGradient(0,0,0,0,0,1);
  c.addColorStop(0,blue?'#2beaff':'#ff266b');c.addColorStop(1,blue?'#086dff00':'#e90daa00');
  g.fillStyle=c;g.fillRect(-1,-1,2,2);g.restore();
 }
 const rest=[0,0,1,2,1,0,3,0],hop=[0,4,5,6,6,7,4,0];
 const rise=[8,9,10,11,16,17],surge=[8,20,21,22];
 const release=[23,24,25,26,27];
 const crest=[4,5,6,7,7,6,5,6];
 function slime(g,m,t,view,width){
  if(!m.storyBoss||m.monsterId!==species||!art?.[0].naturalWidth)return false;
  if(!m.alive||m.x<view-216||m.x>view+width+216)return true;
  const a=m.crystal,still=reduced.matches,dir=m.facing===1?1:-1;
  const low=m.hp<=m.maxHP/2;
  let k,lift=0,charge=0,blue=false;
  if(a?.phase==='warn'){
   const u=1-a.left/a.duration,poses=a.wave?surge:rise;
   blue=a.wave;charge=.28+.65*u;k=poses[min(poses.length-1,floor(u*poses.length))];
  }else if(a?.phase==='strike'&&a.wave&&a.r<348){
   k=release[floor(a.r/69.6)];blue=true;
  }else if(a?.phase==='strike'&&!a.wave){
   k=a.left>.15?18:19;
  }else if(m.hurt>0){
   k=12+min(3,max(0,floor((.32-m.hurt)/.08)));
  }else if(t<m.strikeEnd){
   k=m.strikeEnd-t>.25?9:10;
  }else if(m.walking){
   const u=((t+(m.seed||0))/.8)%1,v=min(1,max(0,(u-.2)/.46));
   k=hop[floor(u*hop.length)];if(!still)lift=round(44*v*(1-v));
  }else k=still?0:rest[floor((t+(m.seed||0))*(low?5.5:4))%rest.length];
  atFoot(g,m.x,m.y);
  g.fillStyle='#180828be';g.beginPath();g.ellipse(m.x,m.y,39-lift*.6,5,0,0,2*PI);g.fill();
  const y=m.y-lift;
  light(g,m.x,m.y-3,79,12,.28+charge*.6,blue);
  if(low||charge){
   light(g,m.x,y-48,93,85,.23+charge*.48,blue);
   if(!still)for(let j=0;j<(low?8:5);j++){
    const v=(j*.381+t*(.65+charge*.63))%1;
    const side=j%2?-1:1;
    spark(g,blue?10:9,m.x+side*(55-19*v+6*cos(j+t*5)),y-6-v*89,3+sin(PI*v)*10,v*3+j);
   }
  }
  body(g,k,m.x,y,dir);
  if(m.hurt>.24&&!still)light(g,m.x,y-42,62,55,.86,false);
  g.restore();return true;
 }
 function burst(m,at,scale){
  // The quest removes its boss immediately. Keep the last pose, never the mob.
  if(!m.alive&&m.storyBoss&&m.monsterId===species)
   broken={x:m.x,y:m.y,dir:m.facing===1?1:-1,scale,at};
 }
 function breakApart(g,d,u){
  atFoot(g,d.x,d.y,d.scale);
  light(g,d.x,d.y-36,98,86,.65*sin(PI*u),false);
  if(!reduced.matches&&u>.25){
   const v=(u-.25)/.75;
   for(let j=0;j<18;j++){
    const angle=j*2.4,dx=cos(angle)*(72+j*4),vy=90+sin(angle)*60;
    const y=d.y-39-vy*v+111*v*v;
    if(y>d.y)continue;
    g.globalAlpha=1-v*v;
    spark(g,j%4===0?11:8+j%2,d.x+dx*v,y,10+(j%5)*3,angle+v*6);
   }
  }
  g.globalAlpha=min(1,(1-u)*5);
  body(g,28+min(3,floor(u*4)),d.x,d.y,d.dir);
  g.restore();
 }
 // Read the same world-space origin as the original encounter. The camera
 // transform is already active here. Never advance time or apply damage.
 const boxes=[[21,97,102,31],[19,56,107,72],[18,13,109,115],[17,35,110,93],
  [30,95,83,33],[29,79,86,49],[29,65,86,63],[28,59,89,69]];
 function spell(g,k,x,y,w,h,dir){
  const [sx,sy,sw,sh]=boxes[k];
  g.save();g.translate(round(x),y);g.scale(dir,1);
  g.drawImage(art[1],k%4*144+sx,floor(k/4)*144+sy,sw,sh,-w/2,-h,w,h);
  g.restore();
 }
 function effects(g,enemies,ground,view,width,now){
  if(!art?.[1].naturalWidth)return false;
  if(broken){
   const u=max(0,(now-broken.at)/.46);
   if(u<1){breakApart(g,broken,u);return true}
   broken=null;
  }
  const a=enemies.find(m=>m.alive&&m.storyBoss&&m.monsterId===species)?.crystal;
  // Return control to the director between attacks and for the leaf scene.
  if(!a||a.phase==='rest')return false;
  const x=round(a.x),y=ground,still=reduced.matches;
  g.save();g.imageSmoothingEnabled=false;
  if(a.phase==='warn'){
   // Draw above the enlarged sprite, with the label clear of the crown and HP.
   const u=1-a.left/a.duration,r=a.wave?45:84;
   g.fillStyle='#301434ac';g.fillRect(x-r,y-10,2*r,14);
   g.fillStyle=a.wave?'#6ef1ff':'#ff667c';g.fillRect(x-r,y-7,2*r,5);
   if(a.wave){
    for(const dir of [-1,1])for(let i=0;i<3;i++){
     const tip=x+dir*(68+i*18+(still?0:floor(u*18)));
     for(let j=-4;j<=4;j++)g.fillRect(tip-dir*Math.abs(j)*2,y-24+j*2,5,3);
    }
   }else{
    g.globalAlpha=.18+.17*u;g.fillRect(x-r,y-112,2*r,112);g.globalAlpha=1;
    for(const edge of [x-r,x+r-3])g.fillRect(edge,y-112,3,112);
   }
   const label=a.wave?'충격파  ·  '+(keyName(bindings.jump)||'↑')+' 점프':'수정 가시  ·  붉은 영역 피하기';
   const cx=max(view+128,min(view+width-128,x)),top=Story.crystalWarningTop?.(cx,y-300)??y-300;
   g.fillStyle='#201732ee';g.fillRect(cx-116,top,232,36);
   g.fillStyle=a.wave?'#71edff':'#ff8091';g.fillRect(cx-116,top+33,232*u,3);
   text(g,label,cx,top+23,16,'#fff8e5');
   if(!a.wave&&u>.76){
    g.globalAlpha=.44;
    for(let j=-1;j<=1;j++)spell(g,0,x+j*54,y,60,still?12:round(5+58*(u-.76)),1);
   }
   g.restore();return true;
  }
  if(a.wave){
   // The leading contact band is exactly 52 x 42 and travels at the tick's r.
   const k=still?7:crest[floor(a.r/38)%crest.length];
   for(const dir of [-1,1]){
    const cx=x+dir*a.r;
    if(cx+72<view||cx-72>view+width)continue;
    light(g,cx,y-18,51,44,.74,true);
    spell(g,k,cx,y,52,42,dir);
    if(!still)for(let j=0;j<5;j++){
     const v=(a.r/88+.2*j)%1;
     spark(g,10,cx-dir*(24+38*v),y-3-23*sin(v*PI),12-9*v,dir*(.5+v*2));
    }
   }
  }else if(x+92>=view&&x-92<=view+width){
   const k=still?2:a.left>.27?1:a.left>.075?2:3;
   light(g,x,y-35,138,108,.68,false);
   for(const dir of [-1,1])spell(g,k,x+51*dir,y,66,82,dir);
   spell(g,k,x,y,92,112,1);
   if(!still)for(let j=0;j<10;j++){
    const u=(1-a.left/.32+j*.47)%1;
    spark(g,j%2?9:11,x-74+j*16,y-8-u*(73+29*sin(j)),13*(1-u)+3,j+u*4);
   }
  }
  g.restore();return true;
 }
 return Object.freeze({images,enter,slime,burst,effects,sound,bodyScale,sign:WindForest.sign,
  shadow:WindForest.shadow,portalHeight:140,place:x=>[x,574]});
})();
