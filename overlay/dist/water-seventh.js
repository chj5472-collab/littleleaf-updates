const seventhArt={"body":[[1,1,181,173,18,29],[184,1,181,172,18,32],[367,1,181,171,18,34],[550,1,180,170,19,36],[1,184,181,181,18,13],[184,184,181,181,18,13],[367,184,181,181,18,13],[550,184,181,181,18,13],[1,367,181,181,18,13],[184,367,181,181,18,13],[367,367,181,181,18,13],[550,367,181,181,18,13]],"muzzle-ripple":[[1,1,178,150,0,0],[181,1,178,150,0,0],[361,1,178,150,0,0],[541,1,178,150,0,0],[1,153,178,150,0,0],[181,153,178,150,0,0],[361,153,178,150,0,0],[541,153,178,150,0,0],[1,305,178,150,0,0],[181,305,178,150,0,0],[361,305,178,150,0,0],[541,305,178,150,0,0]],"flying-water-blade":[[1,1,400,110,0,0],[403,1,400,110,0,0],[805,1,400,110,0,0],[1207,1,400,110,0,0],[1,113,400,110,0,0],[403,113,400,110,0,0],[805,113,400,110,0,0],[1207,113,400,110,0,0],[1,225,400,110,0,0],[403,225,400,110,0,0],[805,225,400,110,0,0],[1207,225,400,110,0,0]]};
const seventhSlopes=[0,-.14,.105,-.07,.14];
function seventhImage(layer){return portraitLayer('seventh-'+layer,'water');}
function paintSeventh(g,layer,index,x,y,dir,size,pivotX,pivotY,angle=0){
 const image=seventhImage(layer);
 if(!image.naturalWidth)return false;
 const [sx,sy,w,h,left,top]=seventhArt[layer][index];
 g.save();g.translate(x,y);g.scale(dir*size,size);g.rotate(angle);
 g.drawImage(image,sx,sy,w,h,left-pivotX,top-pivotY,2*w,2*h);g.restore();
 return true;
}
function seventhPose(g,x,y,scale,cast){
 const index=Math.min(239,Math.floor(cast.elapsed*160))%12;
 return paintSeventh(g,'body',index,x,y,cast.dir,scale/.85*.37,160,375);
}
function advanceSeventhCast(cast){
 while(cast.shots<20){
  const i=cast.shots,at=.0375+.075*i;
  if(cast.elapsed+1e-8<at)break;
  cast.shots++;
  const age=Math.min(.39,cast.elapsed-at),f={kind:'waterSeventh',x:p.x+cast.dir*64,y:p.y-61,
   dir:cast.dir,slope:seventhSlopes[i%5],amount:cast.amount,max:.39,life:.39};
  advanceSeventhBolt(f,Math.max(0,age));f.life-=Math.max(0,age);
  if(f.life>0)jobFX.push(f);
 }
}
function advanceSeventhBolt(f,dt){
 if(f.struck)return;
 const age=f.max-f.life,from=age*880,to=Math.min(f.max,age+dt)*880+77;
 let first=null,best=Infinity;
 for(const m of mobs){
  if(!m.alive)continue;
  const h=monsterHitHeight(m),half=monsterHitHalfWidth(m,h);
  const center=(m.x-f.x)*f.dir;
  let lo=Math.max(from,center-half),hi=Math.min(to,center+half);
  if(f.slope){
   const a=(m.y-h-3-f.y)/f.slope,b=(m.y+3-f.y)/f.slope;
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
  }else if(f.y<m.y-h-3||f.y>m.y+3)continue;
  if(lo<=hi&&lo<best){first=m;best=lo;}
 }
 if(first){f.struck=true;damageMob(first,f.kind,f.dir,f.amount,0,false);}
}
function drawSeventhBolt(f){
 const age=f.max-f.life,dist=age*880,x=f.x+dist*f.dir;
 if(age<.18)paintSeventh(ctx,'muzzle-ripple',Math.min(11,Math.floor(age/.18*12)),f.x,f.y,f.dir,.54,206,148);
 if(!f.struck&&x>cam-100&&x<cam+W+100)
  paintSeventh(ctx,'flying-water-blade',Math.min(11,Math.floor(age/f.max*12)),x,f.y+dist*f.slope,f.dir,.14,246,114,Math.atan(f.slope));
}
