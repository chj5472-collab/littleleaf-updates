const enbuArt={"body":[[1,1,61,184,129,51],[110,1,107,119,103,90],[1,187,104,129,104,89],[110,187,83,100,111,109],[1,373,99,108,102,108],[110,373,99,88,114,124],[1,559,99,104,113,114],[110,559,97,108,120,103],[1,1,101,85,112,113],[132,1,115,140,116,78],[1,146,104,143,116,76],[132,146,98,128,122,84],[1,291,98,128,122,84],[132,291,98,128,122,84],[1,436,118,124,118,89],[132,436,129,93,108,119],[1,1,114,117,111,120],[212,1,121,154,96,95],[1,187,121,154,96,95],[212,187,209,167,73,90],[1,373,184,162,56,71],[212,373,148,107,82,97],[1,559,148,107,82,97],[212,559,61,184,129,51]],"poses":[[0,0,-75,75,-31,-109,-31,-109],[90,-2,-49,49,4,7,49,-14],[175,-19,-80,58,5,6,46,-23],[230,-45,-146,49,11,-5,32,-43],[278,-73,-186,56,4,-11,-12,-52],[326,-102,-219,52,-6,-10,-48,-24],[374,-125,-243,58,-12,0,-47,25],[422,-147,-262,51,-8,9,-8,53],[470,-164,-271,38,3,11,39,36],[518,-177,-267,58,21,-7,70,-16],[566,-181,-256,59,18,-14,60,-39],[636,-172,-271,52,21,-27,58,-48],[701,-157,-286,52,21,-27,58,-48],[766,-144,-289,52,21,-27,58,-48],[856,-135,-286,53,32,-12,75,-12],[916,-130,-284,52,30,16,57,49],[971,-130,-285,77,5,34,-5,75],[1046,-121,-268,89,-20,45,-63,65],[1111,-91,-210,89,-20,45,-63,65],[1156,-53,-138,97,79,12,118,40],[1198,-19,-89,73,39,39,77,67],[1243,6,-44,44,30,16,66,43],[1313,10,-44,44,30,16,66,43],[1413,10,-75,75,-31,-109,-31,-109]]};
const enbuFireScale=1.5;
const enbuBodyUnit=124/184;
const enbuFx={"jump":[[1,1,1,1,0,0],[81,1,29,6,262,359],[1,46,46,19,253,346],[81,46,78,43,235,322],[1,1,104,69,215,296],[163,1,126,100,198,265],[1,159,143,129,186,236],[163,159,160,156,172,209],[1,1,176,180,159,185],[200,1,188,201,150,164],[1,239,197,221,142,144],[200,239,155,236,134,127],[1,1,161,250,127,113],[166,1,163,249,121,100],[1,253,150,195,108,90],[166,253,136,142,97,83],[1,1,122,97,91,78],[125,1,111,76,91,75],[1,100,103,45,94,70],[125,100,82,35,96,59],[1,1,85,40,98,50],[108,1,97,36,94,56],[1,43,105,30,93,59],[108,43,99,32,94,56]],"ignite":[[1,1,208,52,41,194],[213,1,210,53,39,193],[1,56,209,51,40,194],[213,56,208,51,41,194],[1,1,208,50,41,194],[211,1,208,50,41,194],[1,56,208,49,41,195],[211,56,208,53,41,191],[1,1,208,55,41,188],[211,1,208,57,41,186],[1,73,208,64,41,181],[211,73,208,70,41,177],[1,1,208,79,41,169],[211,1,208,82,41,168],[1,100,208,88,41,164],[211,100,208,97,41,158],[1,1,208,104,41,153],[291,1,208,108,41,150],[1,114,208,110,41,149],[291,114,288,111,41,148],[1,1,297,116,41,144],[314,1,304,117,41,142],[1,124,309,120,41,142],[314,124,311,121,41,142]],"finish":[[1,1,19,14,677,347],[77,1,34,33,663,347],[1,89,47,55,651,347],[77,89,74,86,624,347],[1,1,283,122,416,345],[654,1,583,167,116,339],[1,345,651,307,48,339],[654,345,651,342,48,339],[1,1,650,345,48,339],[653,1,650,345,48,339],[1,348,648,345,48,339],[653,348,635,345,48,339],[1,1,626,345,48,339],[629,1,617,345,48,339],[1,348,617,345,48,339],[629,348,617,345,48,339],[1,1,617,345,48,339],[620,1,617,345,48,339],[1,348,617,345,48,339],[620,348,617,345,48,339],[1,1,617,345,48,339],[620,1,616,347,48,337],[1,355,616,350,48,334],[620,355,616,352,48,332],[1,1,616,354,48,330],[619,1,616,357,48,327],[1,365,616,359,48,325],[619,365,616,362,48,322],[1,1,616,364,48,320],[619,1,616,367,48,317],[1,375,616,369,48,315],[619,375,616,372,48,312],[1,1,616,374,48,310],[619,1,616,377,48,307],[1,385,616,379,48,305],[619,385,616,382,48,302],[1,1,611,366,53,318],[614,1,611,367,53,317],[1,371,600,367,53,314],[614,371,602,368,52,311],[1,1,587,318,51,309],[590,1,553,318,66,306],[1,323,553,318,65,304],[590,323,502,320,116,301],[1,1,1,1,0,0],[4,1,1,1,0,0],[1,4,1,1,0,0],[4,4,1,1,0,0]]};
const enbuHitBands=[[216,339,462,351],[173,351,462,363],[162,363,552,375],[124,375,556,387],[118,387,555,399],[103,399,516,411],[94,411,526,423],[89,423,462,435],[59,435,462,447],[53,447,462,459],[52,459,462,471],[53,471,462,483],[61,483,462,495],[54,495,557,507],[50,507,557,519],[50,519,557,531],[51,531,557,543],[51,543,557,555],[51,555,548,567],[53,567,541,579],[62,579,532,591],[65,591,521,603],[78,603,508,615],[86,615,550,627],[102,627,537,639],[133,639,516,651],[143,651,486,663],[204,663,462,675],[216,675,462,686]];
const enbuSheathe=[[0, 0, 106, 150, -53, -150], [120, 0, 94, 151, -47, -151], [240, 0, 77, 162, -39, -162], [360, 0, 62, 162, -31, -162]];
const enbuTimes=[0,.07,.12,.19,.26,.34,.42,.50,.59,.68,.78,.83,.91,.99,1.22,1.54,1.90,2.49,2.53,2.59,2.65,2.85,3.07,3.43,3.56,3.70,3.85,3.95];
const enbuAt=i=>enbuTimes[i];
const enbuDuration=4.05;
const enbuPages=['enbu-body-0','enbu-body-1','enbu-body-2','enbu-sheathe'];
for(const kind of Object.keys(enbuFx)){
 for(let page=0;page<enbuFx[kind].length/4;page++)enbuPages.push('enbu-'+kind+'-'+page);
}
for(let page=0;page<12;page++)enbuPages.push('enbu-inferno-'+page);
function drawEnbuInferno(g,cast,t,field){
 // Frame 5 opens on the eighth strike. Finish the fade before the cast ends.
 const start=enbuAt(20)+.5-.10;
 if(t<start||t>=enbuDuration)return;
 const frame=Math.min(47,Math.floor((t-start)*48/(enbuDuration-start)));
 const page=portraitLayer('enbu-inferno-'+Math.floor(frame/4),'water');
 if(!page.naturalWidth)return;
 const size=820/field;
 const cx=((cast.landing-p.x)*cast.dir+145)/field;
 const floorY=(cast.groundY-p.y)/field;
 g.drawImage(page,(frame%2)*1024,((frame>>1)%2)*1024,1024,1024,cx-size/2,floorY-776*size/1024,size,size);
}
let enbuWarmIndex=0;
function warmEnbuArt(){
 if(enbuWarmIndex<enbuPages.length)portraitLayer(enbuPages[enbuWarmIndex++],'water');
}
function drawEnbuFx(g,kind,frame,x,y){
 const page=portraitLayer('enbu-'+kind+'-'+Math.floor(frame/4),'water');
 if(!page.naturalWidth)return;
 const [sx,sy,w,h,dx,dy]=enbuFx[kind][frame];
 g.drawImage(page,sx,sy,w,h,x+dx,y+dy,w,h);
}
function startEnbu(cast){
 const bound=x=>Math.max(35,Math.min(WORLD-35,x));
 const platform=platforms.find(b=>Math.abs(p.y-b.y)<1&&p.x>b.x-12&&p.x<b.x+b.w+12);
 const onFloor=x=>platform?bound(Math.max(platform.x,Math.min(platform.x+platform.w,x))):bound(x);
 const landing=onFloor(p.x+cast.dir*90);
 Object.assign(cast,{duration:enbuDuration,hit:true,originX:p.x,groundY:p.y,landing,
  endX:onFloor(landing+cast.dir*48),backX:bound(p.x-cast.dir*150),
  height:Math.min(315,Math.max(28,p.y-78)),power:basicPower()*3,cutin:true,wait:0,targets:null,pulses:0,frame:0});
 p.vy=0;
 playUltimateCutin(cast,'assets/water/enbu-cutin.mp4');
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
 for(const [i,sound] of [[2,'surfaceSplash'],[11,'wheelSplash'],[11,'enbuJumpVoice'],[13,'enbuIgnite'],[17,'greatswordSwing'],[17,'enbuDiveVoice'],[20,'enbuFlameSlash']]){
  if(previous<enbuAt(i)&&cast.elapsed>=enbuAt(i))leafSound.play(sound);
 }
 // Midpoint of the 1.202-second dive recording, measured from the air kick.
 const flameAt=enbuAt(17)+.601;
 if(previous<flameAt&&cast.elapsed>=flameAt)leafSound.play('enbuFlameClip');
 if(cast.frame<20||cast.pulses===8)return;
 if(!cast.targets)cast.targets=enbuTargets(cast);
 const elapsed=cast.elapsed-enbuAt(20);
 while(cast.pulses<8&&elapsed+1e-8>=cast.pulses*.5/7){
  const offset=(cast.pulses%4)*14;
  cast.pulses++;
  for(const m of cast.targets){
   if(m.alive)damageMob(m,cast.kind,cast.dir,cast.power,0,false,offset);
  }
 }
}
function enbuTargets(cast){
 const unitX=1.28*enbuFireScale,unitY=enbuFinishHeight(cast)*enbuFireScale;
 return mobs.filter(m=>{
  if(!m.alive)return false;
  const h=monsterHitHeight(m),half=monsterHitHalfWidth(m,h)/unitX;
  const x=462+(m.x-cast.landing)*-cast.dir/unitX,y=689+(m.y-cast.groundY)/unitY;
  return enbuHitBands.some(([l,t,r,b])=>x+half>=l&&x-half<=r&&y>=t&&y-h/unitY<=b);
 }).sort((a,b)=>Math.abs(a.x-cast.landing)-Math.abs(b.x-cast.landing)).slice(0,12);
}
function drawEnbu(g,x,y,scale,cast){
 const i=cast.frame,pose=Math.min(i,23),row=enbuArt.poses[pose],t=cast.elapsed,field=fieldArtScale.player;
 const sheathing=i>=23&&i<=26;
 const img=portraitLayer(sheathing?'enbu-sheathe':'enbu-body-'+Math.floor(pose/8),'water');
 if(!img.naturalWidth)return false;
 const size=scale/.85;
 g.save();g.translate(x,y);g.scale(cast.dir*size,size);
 if(t<enbuAt(13)){
  const frame=Math.min(23,Math.floor(t*24/enbuAt(13)));
  g.save();
  g.translate((cast.originX-p.x)*cast.dir/field,(cast.groundY-p.y)/field);
  g.scale((Math.max(1,Math.abs(cast.backX-cast.originX))/150)/(.88*field),cast.height/(315*.88*field));
  drawEnbuFx(g,'jump',frame,-276,-362);
  g.restore();
 }
 drawEnbuInferno(g,cast,t,field);
 const [sx,sy,w,h,bx,by]=sheathing?enbuSheathe[i-23]:enbuArt.body[pose];
 g.save();g.scale(enbuBodyUnit,enbuBodyUnit);if(!sheathing)g.translate(0,-row[3]);
 g.drawImage(img,sx,sy,w,h,sheathing?bx:bx-160,sheathing?by:by-160,w,h);
 if(t<enbuAt(20)){
  const [,,,,hx,hy,tx,ty]=row;
  const frame=Math.min(23,Math.max(0,Math.floor((t-enbuAt(13))*16)));
  const blade=Math.hypot(tx-hx,ty-hy)/207*(t>=enbuAt(13)?enbuFireScale:1);
  g.save();g.translate(hx,hy);g.rotate(Math.atan2(ty-hy,tx-hx));g.scale(blade,blade);
  drawEnbuFx(g,'ignite',frame,-41,-226);
  g.restore();
 }
 g.restore();
 const age=t-enbuAt(17);
 if(age>=0&&age<.96){
  const frame=Math.min(47,Math.floor(age*50));
  const u=Math.min(1,age/.16),drive=.94*u**1.7+.06*Math.max(0,Math.min(1,(age-.16)/.2));
  const [ax,ay]=enbuPosition(cast,Math.min(t,enbuAt(21)));
  g.translate((ax-p.x)*cast.dir/field,(ay-p.y)/field);
  g.scale(-1.28*enbuFireScale/field,enbuFinishHeight(cast)*enbuFireScale/field);
  drawEnbuFx(g,'finish',frame,-675+213*drive,-377-312*drive);
 }
 g.restore();return true;
}
function enbuFinishHeight(cast){
 return Math.max(.65,cast.height/312);
}
