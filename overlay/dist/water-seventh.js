const seventhArt={"body":[[1,1,181,173,18,29],[184,1,181,172,18,32],[367,1,181,171,18,34],[550,1,180,170,19,36],[1,184,181,181,18,13],[184,184,181,181,18,13],[367,184,181,181,18,13],[550,184,181,181,18,13],[1,367,181,181,18,13],[184,367,181,181,18,13],[367,367,181,181,18,13],[550,367,181,181,18,13]],"muzzle-ripple":[[1,1,16,34,153,166],[81,1,19,41,151,159],[161,1,22,47,149,153],[241,1,25,54,147,146],[321,1,27,62,146,139],[401,1,32,71,140,130],[1,189,35,79,139,122],[81,189,38,88,137,114],[161,189,41,96,135,106],[241,189,43,105,134,97],[321,189,46,113,133,89],[401,189,48,121,132,80],[1,377,51,128,131,72],[81,377,53,135,130,64],[161,377,57,141,128,57],[241,377,60,147,126,51],[321,377,62,152,125,45],[401,377,65,158,123,41],[1,565,67,164,121,36],[81,565,70,170,120,31],[161,565,73,175,118,28],[241,565,75,180,117,25],[321,565,78,186,116,20],[401,565,71,180,125,24]],"flying-water-blade":[[1,1,189,28,13,171],[192,1,189,30,13,168],[383,1,189,25,13,175],[574,1,189,26,13,178],[765,1,189,29,13,176],[956,1,189,30,13,175],[1,33,189,26,13,172],[192,33,189,27,13,169],[383,33,189,28,13,168],[574,33,189,30,13,169],[765,33,189,25,13,183],[956,33,189,28,13,178],[1,65,189,30,13,173],[192,65,189,28,13,170],[383,65,189,28,13,169],[574,65,189,29,13,170],[765,65,189,29,13,174],[956,65,189,29,13,175],[1,97,189,28,13,175],[192,97,189,29,13,171],[383,97,189,28,13,170],[574,97,189,27,13,171],[765,97,189,27,13,174],[956,97,189,26,13,175]]};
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
 if(age<.18)paintSeventh(ctx,'muzzle-ripple',Math.min(23,Math.floor(age/.18*24)),f.x,f.y,f.dir,.27,170,200);
 if(!f.struck&&x>cam-100&&x<cam+W+100)
  paintSeventh(ctx,'flying-water-blade',Math.min(23,Math.floor(age/.39*24)),x,f.y+dist*f.slope,f.dir,.20,0,200,Math.atan(f.slope));
}
