'use strict';
// World coordinates, feet on y. Visuals only, never register NPCs or objectives.
window.LeafHarvestProps=(()=>{
 const ids=Object.freeze(['guardBlue','guardRed','elder','traveler','boy','baker','farmer','flowerGirl','fiddler',
  'sack','basket','woodSword','chest','chestOpen','cargo','wheel','tracks','rope','blackLeaf']);
 let atlas;
 function image(){
  if(!atlas){
   atlas=new Image();
   atlas.decoding='async';
   atlas.src='assets/story/harvest-props/scene.webp';
  }
  return atlas;
 }
 function draw(g,id,x,y,t=0,dir=1){
  const n=ids.indexOf(id);
  if(n<0)return false;
  const src=image();
  if(!src.complete||!src.naturalWidth)return false;
  g.save();
  g.translate(Math.round(x),Math.round(y));
  if(dir<0)g.scale(-1,1);
  g.imageSmoothingEnabled=false;
  if(n===18)g.drawImage(src,400,506,96,62,-22,-28,44,28);
  else{
   const dx=n%5*128,dy=Math.floor(n/5)*144;
   // Keep seated feet, boots and skirts fixed. Only compress at the waist.
   const d=n<9?Math.round(1+Math.sin(t*(n<5?3.8:3.1)+n*1.7)):0;
   const cut=n===4?110:94;
   if(!d)g.drawImage(src,dx,dy,128,144,-64,-136,128,144);
   else{
    g.drawImage(src,dx,dy,128,cut-14,-64,-136+d,128,cut-14);
    g.drawImage(src,dx,dy+cut-14,128,14,-64,cut-150+d,128,14-d);
    g.drawImage(src,dx,dy+cut,128,144-cut,-64,cut-136,128,144-cut);
   }
  }
  g.restore();return true;
 }
 const sites={
  boriyeoul:[['chest',38,0],['chest',38,15],['chest',38,25]],
  ag_road:[['wheel',72,0],['cargo',47,0],['tracks',23,-16]],
  ag_under:[['elder',81,0],['traveler',92,0],['boy',65,0]]
 };
 function site(g,map,j,x,y,t){
  const data=sites[map]?.[j];
  if(!data)return 0;
  const [id,h,offset]=data;
  if(!draw(g,id,x+offset,y,t))return 0;
  if(map==='ag_under')draw(g,'rope',x+(j===1?-46:42),y+2);
  return h;
 }
 const guests=[['farmer',1960,1],['baker',2053,-1],['basket',2610,1],['flowerGirl',1740,1],['fiddler',2785,-1]];
 function festival(g,y,t,left,width){
  for(const [id,x,dir] of guests)if(x>=left-64&&x<=left+width+64)draw(g,id,x,y,t,dir);
 }
 return Object.freeze({ids,image,draw,site,festival});
})();
