'use strict';
const SunleafVillage=(()=>{
 let art;
 function images(){
  if(!art){art=new Image();art.src='assets/story/village.webp'}
  return [art];
 }
 function draw(g,view,t,scene){
  const [plate]=images();
  if(!plate.naturalWidth)return false;
  g.save();g.translate(-view,0);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(plate,0,0,2050,722);
  if(scene==='fire'||scene==='ruins'){
   StoryRaid.village(g,view,t,scene==='ruins');
   g.restore();return true;
  }
  // World coordinates, independent of the player's movement.
  const {sin,cos,round}=Math;
  for(let i=0;i<16;i++){
   const u=(i/16+t*.22)%1;
   g.globalAlpha=.26*sin(Math.PI*u);
   ellipse(g,834+68*u+8*sin(3*u+t),170-109*u,7+u*15,8+u*11,'#fffdf5');
  }
  g.globalCompositeOperation='screen';
  g.globalAlpha=.35+.14*sin(t*11)+.09*sin(t*17);
  ellipse(g,885,428,38,19,'#ff6812');
  for(let i=0;i<14;i++){
   const u=(i/14+t*(.7+i%3*.1))%1;
   g.globalAlpha=sin(Math.PI*u);g.fillStyle='#ffcd57';
   g.fillRect(round(860+i*4+sin(t*4+i)*4),round(438-44*u),2,4);
  }
  for(const side of [-1,1])for(let i=0;i<30;i++){
   const u=(i/30+t*.85)%1;
   g.globalAlpha=.82*sin(Math.PI*u);g.fillStyle='#bcfaff';
   g.fillRect(round(1373+side*(15+43*u)),round(418-106*u+145*u*u),3,5);
  }
  g.globalCompositeOperation='source-over';
  for(let i=0;i<19;i++){
   const u=(i*.618+t*.085)%1;
   g.globalAlpha=.85*sin(Math.PI*u);
   ellipse(g,60+i*98+85*u+20*sin(7*u+i),55+(i%5)*53+300*u,4,1.8,i%2?'#ffcd51':'#b1cf34');
  }
  g.restore();return true;
 }
 return {images,draw};
})();
