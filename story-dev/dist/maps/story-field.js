'use strict';
// Art, world coordinates and species keys only. No shop UI, input or rewards.
const StoryField=(()=>{
 const sprites=new Map();
 function image(path){
  if(!sprites.has(path)){
   const art=new Image();
   art.src='assets/story/'+path+'.webp';
   sprites.set(path,art);
  }
  return sprites.get(path);
 }
 const elina=(fallen=false)=>image(fallen?'npcs/elina-fallen':'npcs/elina');
 function images(map){
  const assets=map.highlands?[...map.highlands.images()]:[];
  // The dawn transition skips the normal loading screen.
  if(map.highlands&&map.storyId==='fire'){
   const dawn=MAPS.find(m=>m?.storyId==='ruins')?.highlands;
   if(dawn)for(const a of dawn.images())if(!assets.includes(a))assets.push(a);
  }
  if(map.shop&&!map.villageArt)assets.push(image('shops/'+map.shop.target));
  if(['village','flowers','fire'].includes(map.storyId))assets.push(elina(map.storyId==='fire'));
  // Mia can hand off to Duncan without re-entering the village.
  if(map.storyId==='village'){
   assets.push(image('npcs/duncan'));
   if(typeof VeronFarm!=='undefined'&&VeronFarm.farmerImage)assets.push(VeronFarm.farmerImage());
  }
  return assets;
 }
 function drawElina(g,x,y,dir,t){
  const art=elina();
  if(!art.naturalWidth)return false;
  // The source faces left. Mirror about the boots, not the center of the bun.
  const h=128+Math.sin(t*2)*1.1;
  g.save();
  g.translate(x,y);
  if(dir>0)g.scale(-1,1);
  g.imageSmoothingEnabled=true;
  g.imageSmoothingQuality='high';
  g.drawImage(art,-26,-h,52,h);
  g.restore();return true;
 }
 function drawDuncan(g,x,y,dir){
  const art=image('npcs/duncan');
  // Reserve the slot during decoding. Never substitute the potion vendor.
  if(!art.naturalWidth)return;
  g.save();
  g.translate(Math.round(x),y);g.scale(dir<0?-1:1,1);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  // Center the boots on the marker rather than centering the hammer.
  g.drawImage(art,-35,-128,70,128);
  g.restore();
 }

 // Locations share the middle building slot, well away from travel portals.
 function shopFor(scene,ground){
  const target=scene==='village'?'duncan':scene==='camp'?'camp':null;
  if(!target)return null;
  return Object.freeze({scene,target,x:scene==='village'?1682:922,y:ground,rangeX:80,rangeY:20,
   name:target==='duncan'?'던컨의 대장간':'야영지 잡화상점'});
 }
 function shopAt(shop,x,y){
  return shop&&Math.abs(x-shop.x)<=shop.rangeX&&Math.abs(y-shop.y)<=shop.rangeY?shop:null;
 }
 function drawShop(g,shop,player,viewX,viewWidth,t){
  const {x,y,target}=shop;
  if(x+240<viewX||x-240>viewX+viewWidth)return;
  const art=image('shops/'+target);
  if(!art.naturalWidth)return;
  const forge=target==='duncan',near=shopAt(shop,player.x,player.y);
  g.save();
  g.imageSmoothingEnabled=true;
  // The transparent margins under the forge and tent are 13 and 18 world px.
  ellipse(g,x,y-1,231,5,'#381b1a51');
  g.drawImage(art,x-240,y-(forge?346:340),480,358);
  g.globalCompositeOperation='screen';
  function light(cx,cy,r,alpha){
   const glow=g.createRadialGradient(cx,cy,0,cx,cy,r);
   glow.addColorStop(0,'#ffd46b');glow.addColorStop(1,'#ff901300');
   g.globalAlpha=alpha;g.fillStyle=glow;g.fillRect(cx-r,cy-r,r*2,r*2);
  }
  if(forge)light(x-120,y-83,58,.27+.10*Math.sin(7*t)+.06*Math.sin(19*t));
  light(x+(forge?133:-109),y-(forge?130:128),32,.38+.13*Math.sin(4*t));
  if(near)light(x,y-(forge?175:154),62,.46+.09*Math.sin(3*t));
  g.restore();
 }

 // Stable species IDs. Never derive drop keys from a map index or a translated name.
 const monsters=Object.freeze({
  grass_slime:'풀방울',mushroom_slime:'버섯방울',crystal_slime:'수정방울',
  dewOtter:'이슬꼬리 수달',mapleFawn:'단풍뿔 사슴',
  thornBoar:'가시등 멧돼지',blightGuard:'침식된 석상병',
  corrupted_crystal_slime:'잠식된 이끼거북'
 });
 // Match the bar's local coordinates and keep the status icons between bar and name.
 function drawMonsterName(g,m,height,bar){
  if(m.road||m.mossback||m.trialTarget||m.finaleBoss)return;
  const left=StoryCamera.left();
  if(m.x<left-100||m.x>left+W+100)return;
  const name=monsters[m.monsterId]||m.name||MAPS[p.map]?.mob;
  if(!name||typeof name!=='string')return;
  const offset=m.darkMarks?37:m.cardStacks?32:bar?6:-5;
  const x=Math.round(m.x),y=Math.round(m.y-height-offset);
  g.save();
  g.font='bold 14px "Malgun Gothic",system-ui,sans-serif';
  g.textAlign='center';g.textBaseline='bottom';g.lineJoin='round';
  g.lineWidth=3;g.strokeStyle='#16231df2';g.fillStyle='#fff5d4';
  const label=m.level>0?'Lv.'+m.level+' '+name:name;
  g.strokeText(label,x,y);g.fillText(label,x,y);
  g.restore();
 }
 const species=Object.freeze({
  farm:'grass_slime',hill:'grass_slime',wind:'grass_slime',training:'grass_slime',
  mushroom:'mushroom_slime',crystal:'crystal_slime'
 });
 const practice=['grass_slime','mushroom_slime','crystal_slime'];
 function monsterId(map,boss,source){
  if(boss)return 'corrupted_crystal_slime';
  // F8 can also summon an ordinary test slime in peaceful areas or the boss room.
  if(source==='debug')return practice[map.skin]??null;
  return species[map.storyId]??null;
 }
 // Farm and hill use the starter atlas. Keep the six defeat frames separate
 // from the live encounter so neither targeting nor loot sees another enemy.
 const falls=[];
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 function starter(m){
  const id=MAPS[p.map].storyId;
  return (id==='farm'||id==='hill')&&m.monsterId==='grass_slime'&&!m.storyBoss;
 }
 function contactLift(m,t){
  if(!m.alive||m.hurt>0||!(t<m.strikeEnd)||!starter(m))return null;
  const u=Math.max(0,1-(m.strikeEnd-t)/.4);
  return reduced.matches?0:Math.round(11*4*u*(1-u));
 }
 function fall(m,t){
  if(!starter(m)||m.alive||!m.storyMob||!['story','revisit'].includes(m.source))return;
  falls.push({x:m.x,y:m.y,alive:false,start:t});
 }
 function clearFalls(){falls.length=0}
 function drawFalls(t,view,width){
  for(let i=falls.length-1;i>=0;i--){
   const f=falls[i];
   f.death=.9-(t-f.start);
   if(f.death<=0||t<f.start){falls.splice(i,1);continue}
   if(f.x<view-75||f.x>view+width+75)continue;
   drawAtFieldScale(f.x,f.y,fieldArtScale.monster,()=>drawStarterSlime(f));
  }
 }
 return {drawMonsterName,starter,contactLift,fall,clearFalls,drawFalls,elina,images,drawElina,drawDuncan,shopFor,shopAt,drawShop,monsters,monsterId};
})();
