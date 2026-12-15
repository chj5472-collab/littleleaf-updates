const enbuArt={"body":[[1,1,61,184,129,51],[110,1,107,119,103,90],[1,187,104,129,104,89],[110,187,83,100,111,109],[1,373,99,108,102,108],[110,373,99,88,114,124],[1,559,99,104,113,114],[110,559,97,108,120,103],[1,1,101,85,112,113],[132,1,115,140,116,78],[1,146,104,143,116,76],[132,146,98,128,122,84],[1,291,98,128,122,84],[132,291,98,128,122,84],[1,436,118,124,118,89],[132,436,129,93,108,119],[1,1,114,117,111,120],[212,1,121,154,96,95],[1,187,121,154,96,95],[212,187,209,167,73,90],[1,373,184,162,56,71],[212,373,148,107,82,97],[1,559,148,107,82,97],[212,559,61,184,129,51]],"poses":[[0,0,-75,75,-31,-109,-31,-109],[90,-2,-49,49,4,7,49,-14],[175,-19,-80,58,5,6,46,-23],[230,-45,-146,49,11,-5,32,-43],[278,-73,-186,56,4,-11,-12,-52],[326,-102,-219,52,-6,-10,-48,-24],[374,-125,-243,58,-12,0,-47,25],[422,-147,-262,51,-8,9,-8,53],[470,-164,-271,38,3,11,39,36],[518,-177,-267,58,21,-7,70,-16],[566,-181,-256,59,18,-14,60,-39],[636,-172,-271,52,21,-27,58,-48],[701,-157,-286,52,21,-27,58,-48],[766,-144,-289,52,21,-27,58,-48],[856,-135,-286,53,32,-12,75,-12],[916,-130,-284,52,30,16,57,49],[971,-130,-285,77,5,34,-5,75],[1046,-121,-268,89,-20,45,-63,65],[1111,-91,-210,89,-20,45,-63,65],[1156,-53,-138,97,79,12,118,40],[1198,-19,-89,73,39,39,77,67],[1243,6,-44,44,30,16,66,43],[1313,10,-44,44,30,16,66,43],[1413,10,-75,75,-31,-109,-31,-109]],"arc":[[1,1,5,93,600,275],[519,1,137,84,473,269],[1,258,251,101,360,270],[519,258,348,111,264,273],[1,515,420,136,192,276],[519,515,482,168,131,279],[1,772,514,209,100,274],[519,772,516,255,98,269],[1,1,528,318,87,264],[557,1,539,353,77,259],[1,445,545,387,71,254],[557,445,549,409,68,249],[1,889,552,421,66,244],[557,889,553,428,66,238],[1,1333,553,434,66,233],[557,1333,554,442,66,228],[1,1,555,450,66,223],[560,1,555,458,66,218],[1,515,554,466,68,213],[560,515,554,474,69,208],[1,1029,557,482,66,203],[560,1029,523,492,64,196],[1,1543,507,502,62,189],[560,1543,510,512,59,182],[1,1,512,476,57,221],[522,1,515,438,54,262],[1,479,517,318,52,385],[522,479,519,281,50,425],[1,957,460,190,109,519],[522,957,427,146,142,567]],"bands":[[-27,-384,11,-372],[-203,-372,66,-360],[-204,-360,103,-348],[-77,-348,101,-336],[-270,-336,0,-324],[-223,-324,0,-312],[-158,-312,89,-300],[-327,-300,90,-288],[-372,-288,90,-276],[-374,-276,0,-264],[-370,-264,0,-252],[-391,-252,0,-240],[-409,-240,0,-228],[-409,-228,0,-216],[-423,-216,0,-204],[-422,-204,0,-192],[-421,-192,0,-180],[-422,-180,0,-168],[-420,-168,0,-156],[-428,-156,0,-144],[-416,-144,0,-132],[-414,-132,0,-120],[-416,-120,0,-108],[-413,-108,0,-96],[-437,-96,0,-84],[-427,-84,0,-72],[-414,-72,0,-60],[-371,-60,0,-48],[-352,-48,0,-36],[-348,-36,0,-24],[-307,-24,0,-12],[-331,-12,0,0],[-240,0,54,12],[-199,12,9,24],[-172,24,37,36],[-50,36,35,48]],"duration":1.563};
const enbuBodyUnit=124/184;
const enbuArcUnit=1.45;
const enbuSheathe=[[0, 0, 106, 150, -53, -150], [120, 0, 94, 151, -47, -151], [240, 0, 77, 162, -39, -162], [360, 0, 62, 162, -31, -162]];
const enbuTimes=[0,.07,.12,.19,.26,.34,.42,.50,.59,.68,.78,.83,.91,.99,1.22,1.54,1.90,2.49,2.53,2.59,2.65,2.85,3.07,3.43,3.56,3.70,3.85,3.95];
const enbuAt=i=>enbuTimes[i];
const enbuDuration=4.05;
let enbuWarmIndex=0;
function warmEnbuArt(){
 if(enbuWarmIndex>=9)return;
 const page=enbuWarmIndex++;
 portraitLayer(page<3?'enbu-body-'+page:page<7?'enbu-crescent-'+(page-3):page===7?'ran-step':'enbu-sheathe','water');
}
function startEnbu(cast){
 const bound=x=>Math.max(35,Math.min(WORLD-35,x));
 const platform=platforms.find(b=>Math.abs(p.y-b.y)<1&&p.x>b.x-12&&p.x<b.x+b.w+12);
 const onFloor=x=>platform?bound(Math.max(platform.x,Math.min(platform.x+platform.w,x))):bound(x);
 const landing=onFloor(p.x+cast.dir*90);
 Object.assign(cast,{duration:enbuDuration,hit:true,originX:p.x,groundY:p.y,landing,
  endX:onFloor(landing+cast.dir*48),backX:bound(p.x-cast.dir*150),
  height:Math.min(315,Math.max(28,p.y-78)),power:basicPower()*18,struck:false,frame:0});
 p.vy=0;
}
function enbuPosition(c,t){
 const progress=(start,end)=>Math.max(0,Math.min(1,(t-start)/(end-start)));
 const blend=(a,b,u)=>a+(b-a)*u;
 const takeoff=enbuAt(2),apex=enbuAt(10),balance=enbuAt(13),kick=enbuAt(17),land=enbuAt(21);
 const lift=c.groundY-c.height,holdX=Math.max(35,Math.min(WORLD-35,c.backX+c.dir*14));
 if(t<apex){
  const u=progress(takeoff,apex),rise=u*(2-u);
  return [blend(c.originX,c.backX,rise),blend(c.groundY,lift,rise)];
 }
 if(t<balance){
  const u=progress(apex,balance);
  return [blend(c.backX,holdX,u),lift-9*4*u*(1-u)];
 }
 if(t<kick)return [holdX,lift];
 if(t<land){
  const strike=enbuAt(20);
  const u=progress(kick,strike),after=progress(strike,land);
  const drive=t<strike?.94*u*(.75+.25*u):.94+.06*after*(2-after);
  return [blend(holdX,c.landing,drive),blend(lift,c.groundY,drive)];
 }
 const u=progress(land,enbuAt(23));
 return [blend(c.landing,c.endX,1-(1-u)**3),c.groundY];
}
function advanceEnbu(cast,previous){
 while(cast.frame<enbuTimes.length-1&&cast.elapsed>=enbuAt(cast.frame+1))cast.frame++;
 [p.x,p.y]=enbuPosition(cast,cast.elapsed);
 p.vy=0;
 for(const [i,sound] of [[2,'surfaceSplash'],[11,'wheelSplash'],[17,'greatswordSwing'],[20,'adventurerRockHit']]){
  if(previous<enbuAt(i)&&cast.elapsed>=enbuAt(i))leafSound.play(sound);
 }
 if(cast.frame<20||cast.struck)return;
 cast.struck=true;
 const unit=fieldArtScale.player*enbuArcUnit,impactX=enbuPosition(cast,enbuAt(20))[0];
 for(const m of mobs){
  if(!m.alive)continue;
  const h=monsterHitHeight(m),half=monsterHitHalfWidth(m,h)/unit;
  const x=(m.x-impactX)*-cast.dir/unit,y=(m.y-cast.groundY)/unit;
  if(enbuArt.bands.some(([l,t,r,b])=>x+half>=l&&x-half<=r&&y>=t&&y-h/unit<=b))
   damageMob(m,cast.kind,cast.dir,cast.power,0,false);
 }
}
function drawEnbu(g,x,y,scale,cast){
 const i=cast.frame,pose=Math.min(i,23),row=enbuArt.poses[pose],t=cast.elapsed,field=fieldArtScale.player;
 const sheathing=i>=23&&i<=26;
 const img=portraitLayer(sheathing?'enbu-sheathe':'enbu-body-'+Math.floor(pose/8),'water');
 if(!img.naturalWidth)return false;
 const size=scale/.85;
 g.save();g.translate(x,y);g.scale(cast.dir*size,size);
 const splash=portraitLayer('ran-step','water');
 for(const kick of [2,11]){
  const age=t-enbuAt(kick);
  if(age<0||age>=.27||!splash.naturalWidth)continue;
  const [kickX,kickY]=enbuPosition(cast,enbuAt(kick)),frame=Math.min(11,Math.floor(age*12/.27));
  const px=(kickX-p.x)*cast.dir/field;
  const py=(kickY-p.y)/field;
  g.drawImage(splash,frame%4*80,Math.floor(frame/4)*36,80,36,px-44,py-26,88,35);
 }
 const [sx,sy,w,h,bx,by]=sheathing?enbuSheathe[i-23]:enbuArt.body[pose];
 g.save();g.scale(enbuBodyUnit,enbuBodyUnit);if(!sheathing)g.translate(0,-row[3]);
 g.drawImage(img,sx,sy,w,h,sheathing?bx:bx-160,sheathing?by:by-160,w,h);
 if(i>0&&i<23){
  const [, , , ,hx,hy,tx,ty]=row;
  const heat=Math.min(1,Math.max(0,(t-enbuAt(13))/(enbuAt(17)-enbuAt(13))));
  const phase=t<enbuAt(12)?Math.floor(24*t/enbuAt(12)):Math.floor(48*(t-enbuAt(12))/(cast.duration-enbuAt(12)));
  if(heat>0&&i<=20){
   const length=Math.hypot(tx-hx,ty-hy);
   g.save();g.translate(hx,hy);g.rotate(Math.atan2(ty-hy,tx-hx));
   const reach=length*heat*(1+.42*heat),intensity=heat*(.45+.55*heat);
   for(const [width,color] of [[1,'#e74716'],[.64,'#ff9d1c'],[.3,'#fff1a0']]){
    g.fillStyle=color;g.beginPath();g.moveTo(0,0);
    for(let j=1;j<24;j++){
     const v=j/24,envelope=Math.sin(v*Math.PI);
     const flicker=Math.sin(j*1.7-t*21)*.5+.5;
     g.lineTo(reach*v-7*intensity*envelope,-width*intensity*envelope*(10+19*flicker));
    }
    g.lineTo(reach,0);
    for(let j=12;j>0;j--){
     const v=j/13;
     g.lineTo(reach*v,width*intensity*Math.sin(v*Math.PI)*(5+3*Math.sin(j+t*18)));
    }
    g.closePath();g.fill();
   }
   g.restore();
  }
  for(const [a,b,colors] of [[0,1,['#1560ac','#46dfff','#efffff']],[0,heat,['#b32c18','#ff9121','#fff1a3']]]){
   if(a===b)continue;
   for(let j=0;j<3;j++){
    g.beginPath();g.moveTo(hx,hy);
    for(let step=1;step<=10;step++){
     const v=b*step/10,wave=(2-j*.7)*Math.sin(v*10-phase*.7)*Math.sin(v*Math.PI);
     g.lineTo(hx+(tx-hx)*v,hy+(ty-hy)*v+wave);
    }
    g.lineWidth=[7,4,1.5][j];g.strokeStyle=colors[j];g.stroke();
   }
  }
 }
 g.restore();
 if(t>=enbuAt(19)&&t<enbuAt(23)){
  const k=t<enbuAt(20)?Math.min(11,Math.floor(12*(t-enbuAt(19))/(enbuAt(20)-enbuAt(19)))):Math.min(29,12+Math.floor(18*(t-enbuAt(20))/(enbuAt(23)-enbuAt(20))));
  const arc=portraitLayer('enbu-crescent-'+Math.floor(k/8),'water');
  if(arc.naturalWidth){
   const [u,v,aw,ah,ax,ay]=enbuArt.arc[k];
   const impactX=enbuPosition(cast,enbuAt(20))[0];
   g.translate((impactX-p.x)*cast.dir/field,(cast.groundY-p.y)/field);
   g.scale(-enbuArcUnit,enbuArcUnit);
   g.drawImage(arc,u,v,aw,ah,ax-514,ay-624,aw,ah);
  }
 }
 g.restore();return true;
}
