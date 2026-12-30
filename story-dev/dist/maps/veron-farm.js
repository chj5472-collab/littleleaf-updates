'use strict';
// The farm is a renderer. Story owns the hoe, collection, combat and travel.
// Coordinates inside the three bands use the approved 1986 × 792 painting.
const VeronFarm=(()=>{
 const {sin,cos,PI,round,abs,min,max}=Math;
 const turn=2*PI,phase=x=>x-Math.floor(x);
 const breeze=t=>.71+.21*sin(1.12*t)+.13*sin(2.34*t+.75);
 const sy=574/610,west=625/820,east=673/654;
 const beds=[690,780,870,960,1050];
 let assets,ground,henBody,henHead,chick,greens,smoke,grain;
 let lastState,lastCount=0,ripples=[];
 // Village visits must not decode the farm backdrop just to draw Veron.
 let farmer;
 function farmerImage(){
  if(!farmer){farmer=new Image();farmer.src='assets/story/npcs/veron.webp'}
  return farmer;
 }
 function images(slime){
  if(!assets){
   const field=new Image();
   field.onload=()=>{if(!ground)prepare(field)};
   field.src='assets/story/veron-farm.webp';
   assets=[field,farmerImage()];
  }
  if(slime&&assets.length===2)assets.push(slime);
  return assets;
 }
 function canvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
 }
 function poly(g,points,ink){
  g.beginPath();g.moveTo(points[0],points[1]);
  for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
  g.closePath();
  if(ink){g.fillStyle=ink;g.fill()}else g.clip();
 }
 function box(g,x,y,w,h,c){
  g.fillStyle=c;g.fillRect(round(x),round(y),w,h);
 }
 function oval(g,x,y,w,h,c){
  g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,0,0,turn);g.fill();
 }
 // Slice once, keeping the artist's highlights, outlines and native scale.
 function cut(art,x,y,w,h,path){
  const sprite=canvas(w,h),g=sprite.getContext('2d');
  g.translate(-x,-y);poly(g,path);g.drawImage(art,x,y,w,h,x,y,w,h);
  return sprite;
 }
 function prepare(art){
  const base=canvas(1810,720),g=base.getContext('2d');
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  function band(x,w,to,width){
   g.drawImage(art,x,0,w,792,to,0,width,792*sy);
  }
  band(0,820,0,625);band(820,512,625,512);band(1332,654,1137,673);
  g.setTransform(west,0,0,sy,0,0);
  // Clear a channel over the chimney and restore the doorstep under the birds.
  const blue=canvas(205,109),air=blue.getContext('2d');
  air.translate(-276,-75);air.shadowColor='white';air.shadowBlur=10;
  poly(air,[298,185,294,168,308,150,301,123,372,100,394,82,451,81,455,110,366,147,318,184],'white');
  air.shadowBlur=0;air.globalCompositeOperation='source-in';
  air.drawImage(art,1007,75,15,110,276,75,206,110);
  g.drawImage(blue,276,75);
  g.save();
  poly(g,[353,543,359,540,372,551,386,551,393,541,407,543,406,566,421,567,
   444,565,451,550,463,547,473,555,501,545,504,587,496,594,357,594]);
  g.drawImage(art,401,541,48,27,355,541,107,27);
  g.drawImage(art,512,532,27,37,464,531,41,37);
  g.drawImage(art,332,595,175,28,344,567,175,28);g.restore();
  henBody=cut(art,353,542,46,40,[354,550,356,543,363,550,370,552,381,552,388,556,
   397,559,398,568,394,575,387,579,375,581,366,578,359,572,356,565]);
  henHead=cut(art,382,541,24,27,[382,556,389,549,390,543,397,542,402,545,403,550,
   406,554,403,556,404,560,401,563,397,567,386,563]);
  chick=cut(art,416,567,23,20,[416,578,419,574,421,574,424,568,432,568,437,574,438,582,
   434,586,423,586,417,582]);
  // Empty furrows are permanent, individual carrot sprites depend on the save.
  g.setTransform(1,0,0,sy,-195,0);
  for(const x of [897,1065,1245]){
   g.save();
   poly(g,[x-58,533,x-56,495,x-34,477,x+32,475,x+57,488,x+57,537,
    x+42,549,x-39,549]);
   for(let k=0;k<3;k++){
    g.save();g.translate(x-61+k*42,0);
    if(k===1){g.translate(42,0);g.scale(-1,1)}
    g.drawImage(art,956+(k*3+x)%10,474,42,61,0,474,42,61);
    g.restore();
   }
   for(let j=-2;j<=2;j++)g.drawImage(art,950+(x+j*5)%17,535,22,14,x+j*23-12,535,24,14);
   g.restore();
  }
  greens=cut(art,855,477,86,58,[856,501,864,492,872,492,874,482,881,482,884,489,891,480,
   900,478,903,487,914,479,922,483,921,491,931,489,940,502,931,518,915,520,
   909,528,899,535,891,534,885,525,870,517,864,513]);
  for(const x of [897,1065,1245]){
   for(let i=0;i<6;i++){
    const size=33+round(9*sin(x+i*4));
    g.drawImage(greens,x-60+18*i,535-size*.69,size,size*.69);
   }
  }
  g.setTransform(east,0,0,sy,1137-1332*east,0);
  restoreMill(g,art);
  ground=base;
  smoke=canvas(30,26);
  const p=smoke.getContext('2d');
  for(const [x,y,r] of [[9,15,8],[16,10,9],[22,14,7],[14,18,7]]){
   oval(p,x,y,r,r,'#ecebf6');
   oval(p,x+1,y-1,r-1,r-2,'#fffaf1');
  }
  grain=canvas(15,47);
  const stalk=grain.getContext('2d');
  box(stalk,7,10,2,37,'#cc801d');box(stalk,8,14,1,33,'#fff19a');
  for(let i=0;i<6;i++){
   const y=4+i*3;
   for(const side of [-1,1]){
    const x=7+side*(i===0?1:3);
    box(stalk,x,y,2,4,'#c5791c');box(stalk,x,y,2,3,'#ffca35');
    box(stalk,x+side,y-3,1,4,'#ffe36b');box(stalk,x,y,2,1,'#fff9b0');
   }
  }
 }
 // Reveal the sky, hill and roof behind the sails. These layers stay fixed.
 function restoreMill(g,art){
  // Feather a patch of the neighbouring ridge across the old wheel. Keep
  // the wind vane and the tapered tower, including the original stone arch.
  const layer=canvas(440,308),sky=layer.getContext('2d');
  const rim=sky.createRadialGradient(220,174,144,220,174,220);
  rim.addColorStop(0,'white');rim.addColorStop(.23,'#ffffffeb');
  rim.addColorStop(.78,'#ffffff14');rim.addColorStop(1,'#fff0');
  sky.fillStyle=rim;sky.fillRect(0,0,440,308);
  sky.globalCompositeOperation='destination-in';
  const grad=sky.createLinearGradient(0,0,0,308);
  grad.addColorStop(0,'#fff0');grad.addColorStop(.23,'white');
  grad.addColorStop(.93,'white');grad.addColorStop(1,'#fff0');
  sky.fillStyle=grad;sky.fillRect(0,0,440,308);
  sky.globalCompositeOperation='source-in';
  sky.drawImage(art,750,61,440,308,0,0,440,308);
  g.drawImage(layer,1247,74);
  // Copper rooster weather vane.
  g.save();poly(g,[1452,156,1457,152,1462,153,1467,160,1472,152,
   1477,154,1474,164,1465,171,1455,166]);
  g.drawImage(art,1452,151,27,21,1452,151,27,21);g.restore();
  box(g,1461,168,5,34,'#6b2d20');box(g,1462,170,2,30,'#f4a83c');
  box(g,1439,175,50,4,'#813219');box(g,1440,175,46,1,'#ffba42');
  poly(g,[1434,176,1449,170,1449,183],'#ac3818');
  poly(g,[1475,176,1484,170,1495,170,1489,176,1495,182,1484,182],'#d04d1c');
  oval(g,1463,176,4,4,'#7a2919');oval(g,1463,175,2,2,'#ffb743');
  g.save();poly(g,[1427,272,1499,272,1516,356,1414,356]);
  const stone=g.createLinearGradient(1422,0,1505,0);
  stone.addColorStop(0,'#886372');stone.addColorStop(.24,'#e5ad87');
  stone.addColorStop(.64,'#fff3be');stone.addColorStop(1,'#ffe6b8');
  g.fillStyle=stone;g.fillRect(1414,272,105,84);
  for(let i=0;i<5;i++){
   const dx=i%2*5;
   box(g,1421+dx,279+7*i,14,2,'#906270');box(g,1423+dx,281+7*i,11,2,'#e0a27d');
   box(g,1498-dx,280+7*i,9,2,'#d9895d');box(g,1498-dx,282+7*i,8,1,'#fffbd7');
  }
  g.restore();
  g.save();poly(g,[1450,277,1480,277,1516,321,1530,378,1405,378,1419,319]);
  g.drawImage(art,1405,269,125,109,1405,269,125,109);g.restore();
  // Keep the rooster and ridge cap. Overlapping tiles follow the conical roof.
  poly(g,[1403,275,1456,199,1470,199,1523,274,1519,279,1408,279],'#62252a');
  for(let row=7;row>=0;row--){
   const y=200+row*9,r=6+row*6.4;
   for(let j=0;j<=row+1;j++){
    const u=j/(row+2),x=1463-r+u*2*r,w=2*r/(row+2);
    const ink=u<.24?'#9c3021':u<.45?'#d54820':u<.78?'#fa7328':'#c83c20';
    poly(g,[x,y,x+w,y,x+w+4,y+9,x+w/2,y+11,x-3,y+9],ink);
    box(g,x,y+3,1,6,'#852329');box(g,x+1,y+7,max(2,round(w*.56)),2,u<.3?'#d3542e':'#ffab43');
   }
  }
 }
 function sails(g,t){
  g.save();g.translate(1467,248);
  // Integral of a positive gust curve, so velocity cannot jump or reverse.
  g.rotate(-.76+t*.57-.095*cos(1.12*t)-.029*cos(2.34*t+.75));
  for(let j=0;j<4;j++){
   g.rotate(PI/2);
   box(g,-3,-4,130,9,'#542333');box(g,0,-2,127,4,'#9b491d');box(g,6,-2,120,2,'#ffce7a');
   poly(g,[19,-13,119,-20,119,20,19,13],'#6f311f');
   poly(g,[23,-10,116,-17,116,17,23,10],'#ffcb5c');
   poly(g,[25,-9,114,-15,114,15,25,9],'#fff6e0');
   poly(g,[25,4,114,5,114,14,25,9],'#f8e2c2');
   box(g,21,-1,101,3,'#bb7035');box(g,24,-1,94,1,'#ffd997');
   for(let k=0;k<6;k++){
    const x=22+k*19,y=14+k;
    box(g,x,-y-3,3,2*y+6,'#78402a');box(g,x,-y-2,2,2*y+3,'#e6973b');
    box(g,x,-y,1,y,'#fff0b4');
   }
  }
  g.restore();
  for(const [r,c] of [[11,'#51232a'],[8.5,'#ec9434'],[6,'#ffe388'],[4,'#5c241b']])oval(g,1467,248,r,r,c);
  box(g,1465,245,3,2,'#ffd276');
 }
 function chimney(g,t){
  g.save();g.imageSmoothingEnabled=true;
  for(let k=0;k<33;k++){
   const u=phase(t*.298+k/33),birth=t-u/.298,r=3+u*(12+3*sin(5.3*birth));
   const x=309+u*((.51+.49*u)*(66+32*breeze(birth))+9*sin(5*birth)+4*cos(8*birth));
   const y=184-u*(94+4*sin(3.2*birth));
   g.globalAlpha=(1-u*u)*(.52+.08*sin(k*3));
   g.drawImage(smoke,x-r,y-1.2*r,2*r,1.9*r);
  }
  g.restore();
 }
 function chickens(g,t){
  // Turn only at rest. Independent feet, breast, head and feeding cycles.
  function bird(x,y,d,size,clock,reach){
   const a=phase(clock/9)*9;
   const walk=(a>1&&a<3)||(a>5.5&&a<7.5);
   const trip=a<1?0:a<3?(a-1)/2:a<5.5?1:a<7.5?(7.5-a)/2:0;
   const peck=walk?0:max(0,sin(clock*6.15))**3;
   const step=clock*10.7,up=walk?abs(sin(step))*2:0;
   g.save();g.translate(round(x+d*trip*reach),y);
   g.scale(size*d*(a>3.9&&a<8.5?-1:1),size);
   oval(g,0,0,21,3,'#61341b6b');
   for(const s of [-1,1]){
    const dx=s*(4+(walk?sin(step)*5:0)),dy=walk?min(0,cos(step)*s*4):0;
    box(g,dx,-11,3,11+round(dy),'#742d18');box(g,dx+1,-8,1,7+round(dy),'#ffb32a');
    box(g,dx-1,dy-2,8,2,'#8a3c12');box(g,dx+1,dy-2,5,1,'#ffb73d');
   }
   g.translate(0,-up);g.rotate(.15*peck);
   g.drawImage(henBody,-24,-46);
   g.translate(12,-22);
   g.rotate(peck*1.27);
   g.translate(peck*3,-1+sin(clock*3)*1.2+peck*10);
   g.drawImage(henHead,-7,-24);
   g.restore();
  }
  bird(331,591,1,.95,t,44);
  bird(493,588,-1,.9,t+1.7,32);
  const x=424+18*sin(t*1.4),hop=abs(sin(t*7));
  oval(g,x,595,11,2,'#6536126b');
  for(const side of [-1,1])box(g,x+side*(3+sin(t*14)),591,2,4,'#a14e12');
  g.save();g.translate(round(x),round(594-hop*3));g.scale(cos(t*1.4)>0?-1:1,1);
  g.rotate(.12*sin(t*7));g.drawImage(chick,-11,-21);g.restore();
 }
 function fieldWind(g,t,view,end){
  g.save();g.imageSmoothingEnabled=true;
  // Stalks pivot at their roots. Long waves cross the field before smaller gusts.
  for(let i=0;i<192;i++){
   const x=814+i*5.1,y=467+sin(i*.12)*8+sin(i*13.71)*9;
   if(x<view||x>end||(x>1092&&x<1226)||(x>1443&&x<1516)||x>1784)continue;
   const delay=t-x*.003;
   const lean=.13+.19*breeze(delay)*sin(3*delay)+.09*sin(x*6+t*3.1);
   g.save();g.translate(round(x),round(y+9));g.rotate(lean);
   g.globalAlpha=.55+.17*sin(i*37);
   g.drawImage(grain,-6,-29,12,32);g.restore();
  }
  g.restore();
 }
 function scarecrow(g,t){
  // Tail of the knotted kerchief, constrained at the neck.
  const air=breeze(t);
  let x=1181,y=431,h=8;
  for(let k=1;k<=13;k++){
   const u=k/13,v=sin(4.8*t-6*u),ny=431+u*(17-12*air+8*v)+sin(u*PI)*4;
   const nx=1181+u*(49+9*air)+u*2*cos(4*t-5*u),nh=k===13?.3:7-2*u;
   poly(g,[x-1,y-1,nx,ny-1,nx,ny+nh+3,x-1,y+h+3],'#78221c');
   poly(g,[x-1,y,nx,ny,nx,ny+nh+1,x-1,y+h+1],v<-.42?'#bf2b15':'#f33f19');
   box(g,x,y,4,1,'#ff8c3b');
   x=nx;y=ny;h=nh;
  }
 }
 function wheat(g,t,view,width){
  const end=view+width;
  g.save();g.translate(-view,0);
  if(view<520){
   g.save();g.scale(west,sy);
   if(view<336)chimney(g,t);
   if(view<400)chickens(g,t);
   g.restore();
  }
  g.save();g.scale(1,sy);g.translate(-195,0);
  fieldWind(g,t,view+195,1332);scarecrow(g,t);
  g.restore();
  g.save();g.translate(1137,0);g.scale(east,sy);g.translate(-1332,0);
  if(end>1348-195)sails(g,t);
  fieldWind(g,t,1344,1332+(end-1137)/east);
  g.restore();
  for(let i=0;i<30;i++){
   const u=phase(t/(6+i%7)+i*.618),x=610+(i*179)%1030+u*180;
   if(x<view||x>end)continue;
   g.globalAlpha=sin(u*PI)*.82;
   box(g,x,422+i%6*14-67*u+8*sin(u*10+i),2+i%3,2,i%4?'#fffed5':'#ffbd38');
  }
  g.restore();
 }
 // The display is derived from the quest receipt. An F8 jump to grass also
 // means the player has finished harvesting, even without a reward receipt.
 function picked(a){
  if(a?.id==='farm')return min(beds.length,max(0,a.count||0));
  return a?.history?.farm||a?.id==='grass'?beds.length:0;
 }
 function carrot(g,x,y,t,k,raised){
  g.save();g.translate(round(x),round(y));g.rotate(.035*sin(4*t+k)+k*.03-.03);
  if(raised){
   poly(g,[-13,-15,13,-15,11,2,6,18,1,26,-4,22,-11,5],'#873019');
   poly(g,[-11,-14,11,-14,9,2,4,17,1,23,-3,19,-9,4],'#d7480c');
   poly(g,[-11,-14,8,-14,5,5,0,20,-7,6],'#ff8010');
   box(g,-9,-4,6,2,'#ffce39');box(g,3,1,6,2,'#b0390e');
   box(g,-6,8,6,2,'#ffb831');box(g,1,15,4,2,'#b0390e');
  }
  // Orange shoulder and greens are separate so the root stays embedded.
  const h=raised?12:19;
  g.drawImage(assets[0],887,530,20,h,-13,-23,26,round(23*h/19));
  g.save();g.translate(0,-17);g.rotate(.08*breeze(t)*sin(4*t+k*2));
  g.drawImage(greens,-38,-49,76,51);g.restore();
  box(g,-6,-15,7,2,'#fff293');g.restore();
 }
 function vegetables(g,t,state,view,width){
  const n=picked(state);
  if(state===lastState&&state?.id==='farm'&&n===lastCount+1)ripples.push({k:n-1,start:t+.18});
  else if(state!==lastState||n<lastCount)ripples.length=0;
  lastState=state;lastCount=n;
  g.save();g.translate(-view,0);
  for(let i=0;i<beds.length;i++){
   const x=beds[i];
   if(x<view-45||x>view+width+45)continue;
   oval(g,x,514,19,4,'#602914');oval(g,x,514,14,3,'#34170f');
   if(i>=n)carrot(g,x,516,t,i,false);
  }
  for(let i=ripples.length-1;i>=0;i--){
   const {k,start}=ripples[i],u=(t-start)/.68;
   if(u>=1){ripples.splice(i,1);continue}
   const x=beds[k];
   if(u<0){carrot(g,x,516,t,k,false);continue}
   g.save();g.globalAlpha=min(1,(1-u)*3);
   g.translate(x+39*u,516-257*u+157*u*u);g.rotate(.32*sin(4*u));
   carrot(g,0,0,t,k,true);g.restore();
   for(let j=-5;j<=5;j++){
    const height=36+21*cos(j*8);
    g.globalAlpha=(1-u)**2;
    box(g,x+j*12*u,514-4*u*(1-u)*height,3+abs(j%3),3,j%2?'#643219':'#ffb851');
   }
   g.globalAlpha=1;
  }
  g.restore();
 }
 function draw(g,view,width,t,state){
  const [painting]=images();
  if(!painting.naturalWidth)return false;
  if(!ground)prepare(painting);
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(ground,view,0,width,720,0,0,width,720);
  wheat(g,t,view,width);
  vegetables(g,t,state,view,width);
  g.restore();return true;
 }
 function mark(g,x,y,t){
  g.save();g.translate(x,y-147+3*sin(t*4));
  roundLabel(g,-29,-17,58,26,'#293222ed');
  g.fillStyle='#fff0ab';g.font='bold 16px system-ui';g.textAlign='center';g.fillText('당근',0,2);
  poly(g,[-10,12,10,12,0,23],'#673610');poly(g,[-8,13,8,13,0,21],'#ffe344');
  g.restore();
 }
 function roundLabel(g,x,y,w,h,color){
  g.beginPath();g.roundRect(x,y,w,h,8);g.fillStyle=color;g.fill();
 }
 function sign(g,x,playerX){
  const near=abs(playerX-x)<140;
  g.save();
  roundLabel(g,x-66,near?399:422,132,near?53:30,'#462209e8');
  g.restore();
 }
 function shadow(g,p,y){
  g.save();g.globalAlpha=1/(1+max(0,y-p.y)/105);
  oval(g,p.x,y,24,4,'#55240f5a');oval(g,p.x,y,13,2,'#52241752');
  g.restore();
 }
 function actor(g,x,y,dir){
  const farmer=farmerImage();
  if(!farmer.naturalWidth)return false;
  g.save();g.translate(round(x),y);g.scale(dir<0?-1:1,1);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(farmer,-28,-128,56,128);g.restore();return true;
 }
 return Object.freeze({images,farmerImage,draw,actor,shadow,sign,mark,picked});
})();
