'use strict';
window.LeafMaterials=(()=>{
 const items=new Map(),monsters=new Map();
 const rows=[
  ['grass_slime','dew_jelly','새잎 젤리','풀방울',1],
  ['mushroom_slime','spotted_mushroom','점박이 꼬마버섯','버섯방울',2],
  ['crystal_slime','azure_cluster','푸른 수정송이','수정방울',3],
  ['corrupted_crystal_slime','dark_geode','검은 수정 원석','잠식된 이끼거북',10],
  ["dewOtter","dew_fur","이슬 맺힌 솜털","이슬꼬리 수달",4],
  ["mapleFawn","maple_antler","단풍뿔 조각","단풍뿔 사슴",5],
  ["thornBoar","vine_thorn","덩굴 감긴 검은 가시","가시등 멧돼지",6],
  ["blightGuard","blighted_stone","침식된 석상 파편","침식된 석상병",7],
  ["cloverRabbit","rabbit_clover","토끼의 네잎클로버","클로버토끼",8],
  ["puffRabbit","dandelion_fluff","민들레꽃이 붙은 솜털","솜털토끼",9],
  ["dewFrog","dew_cup","이슬 맺힌 연잎","이슬방울개구리",10],
  ["poppyFox","fox_poppy","여우꼬리꽃","꽃꼬리여우",11],
  ["barleyPheasant","barley_plume","황금 보리깃","보리깃꿩",12]
 ];
 rows.forEach(([monster,id,name,source,price],i)=>{
  const image=new Image();image.src='gear/material-'+i+'.webp';
  const item=Object.freeze({id,name,source,price,image});
  items.set(id,item);monsters.set(monster,item);
 });
 // Keep legacy numeric icon paths stable. Harvest art uses permanent species IDs.
 const harvest=[
  ['barleyMouse','field_barley_grain','통통한 보리알','보리쥐',13],
  ['plumpSparrow','round_sparrow_down','줄무늬 솜깃','통통참새',14],
  ['strawRaccoon','raccoon_straw_bundle','단단히 묶은 볏짚','밀짚너구리',15],
  ['stoneGoat','moss_horn_tip','이끼 낀 돌뿔 조각','돌뿔염소',16],
  ['chestnutHedgehog','hedgehog_burr','가시 달린 알밤','밤송이고슴도치',17],
  ['maneBoar','boar_bristles','뻣뻣한 숲갈기','숲갈기멧돼지',18],
  ['ram','iron_ram_horn','쇠테 두른 산양뿔','쇠머리산양',18],
  ['beak','helmet_raven_quill','보랏빛 까마귀깃','투구까마귀',19],
  ['rust','rusty_spear_tip','부러진 녹슨 창날','녹슨 창병',20],
  ['coil','brass_centipede_shell','황동 등껍질 조각','톱니지네',20],
  ['hound','ember_hound_fang','불씨가 남은 송곳니','잿더미 사냥개',21],
  ['pike','knight_chain_link','찢긴 천이 감긴 사슬','사슬기병',22]
 ];
 for(const [monster,id,name,source,price] of harvest){
  const image=new Image();image.src='assets/story/harvest/attacks/'+monster+'.webp';
  const item=Object.freeze({id,name,source,price,image});
  items.set(id,item);monsters.set(monster,item);
 }
 // Small original pixel icons are embedded to avoid twelve separate network requests.
 const gathered=[
  ["gather_0_herb","새잎 약초","Lv.10~15 지역 채집",1,0,0,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAA40lEQVR42tWUsQ3DIBBFPxZLeAEXUeTGI+A2I2QB6oyR2gtkBFoyAk0UuWCBjOFUF2G4YJCb5CQkJOBx/PsH8Osh9gK6YVxo7p0Vci/kNB0AAEbPAABZCuhVCwB43F8rUBxNeIjG1gUEux7PyZrkNhqNpSTzy/OWB35undYbSZ+qKnfDuMRPCTMgKKed0TO8syKxTQjlwBw0hG1WmdPIOytyGksu/bhInI6h/8gZ3lkhSg3MwTgdmxyQtOlVCzL2VlGamg751h1sp+QiB4u1LerlXrUwek4+glCWKmCcTQz5r3gDPutyTjo76RcAAAAASUVORK5CYII="],
  ["gather_0_ore","청동 광석","Lv.10~15 지역 채집",1,1,0,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAA7ElEQVR42uWUsQ3DIBBFPxazOLUVIVGlSp8+W7jMFFG6DBB5hFQewJJluWeIrOBUoA8GQ+QyVBjD+3f/DoC/GyK3oT6eFzs3U5/dL3Mw1WheWvgjJiBLYOM8AAACOAAsIVTkYK/Hxa0fTjc3ZzGGylxk7+fH/btfawBA25mkTdUWzAJ4tJ3xUleN9gpX7WkR9tZCfwJydDYDC81GqBrtecXzlB1elcOeC5W3vLViZuqFTPnCFY30X1mVw/YotYIFK75G4zysDsSMT8GiN4V7KuYhW6Ma7cTsbVmlXPKiMNRMveAzxYfDyH8R3jW+tS2DqZx+qKcAAAAASUVORK5CYII="],
  ["gather_0_crystal","맑은 수정","Lv.10~15 지역 채집",1,2,0,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAAwUlEQVR42mNgGEigZuzyn6qGVb+8+Z8qhsIM+//1NEFDmagdLEyEwknN2OV/6LapKGpCt03FGZ5M2DTDFGMzDJuhyIYzEVJMaswzobuuhecTSWEWum0qigOY8CnEB1Z7ZWNVw0QorIg1DOZKDBfWfOEj2dv0TYdUMfDW2T2Mq72yUbxNKljtlc1w6+weRqJd2MLziSiLWNBtwWbzzUPtGIbB1KLHNtzAW2f3MOKyVd2OASNZwdSv9sr+P/DlISklNgCc0HHK9GoI7AAAAABJRU5ErkJggg=="],
  ["gather_1_herb","은잎 약초","Lv.15~20 지역 채집",1,0,1,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAA6klEQVR42s2UsQ2DMBBFv5EXcGOJBVLSZATSe4v0EXNE7tkivRmBhpIFkNJkBFJEh4xz2EY0/IoCP//7d2fg7BJHAZfrbabvsXdCHoXcXw8AQGssAEDmAqq6BAAM3bQChZJb1mMXEKxRGs/Pmweu7WPOcR7C2JIbpYGgHMonRwV3a6P0D+w5H7oJQzex2bXGLjGJMHz/AEGpNHLq/+PDkl3mMhp7J2IZS85+2CQuR3/+aELG3gmRO8AcjMuxiAEpm6ouQYOdakqxZ0O2tiM6NpxisDDbrF2u6hKtsX8PAbemu14bAqV2/dz6AvI/ddY36GiVAAAAAElFTkSuQmCC"],
  ["gather_1_ore","은빛 광석","Lv.15~20 지역 채집",1,1,1,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAA7UlEQVR42uWUsQ7CIBRFLw3fojMxTZic3I1f0zg0jXFy9B8c/Igubk2apnt/pk6QC4WC6SgTpXDue/c9AP5uiNSG3eE0m/k0tMn9MgUrlealmT9CAjIH1o8dAMCDA8DsQ0UK9nqe7fr+eLVzFmOoTEX2/lzsv9v9AQBo6ipqU7EGMwAeTV05qZdKO4UrtrQIe2ugPwE5OpOBgSYjLJV2vOJ5zA6nyn7P+cpr3hqxaWiFjPnCFQ30X16V/fbItYIFC75G/dgtDoSMj8GCN4V7KuQhW1MqbcXMbVmknPOiMHQaWsFnsg/7kf8ivGl8AfVqga0SqLLeAAAAAElFTkSuQmCC"],
  ["gather_1_crystal","별빛 수정","Lv.15~20 지역 채집",1,2,1,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAAwUlEQVR42mNgGEigZuzyn6qGbT72/z9VDIUZ9v/raYKGMlE7WJgIhZOascv/3sm7UdT0Tt6NMzyZsGmGKcZmGDZDkQ1nIqSY1JhnQnedj/4ZksKsd/JuFAcw4VOIDxTnumJVw0QorIg1DOZKDBduuWhCsrfpmw6pYuCts3sYi3NdUbxNKijOdWW4dXYPI9Eu9NE/Q5RFLOi2YLP55qF2DMNgatFjG27grbN7GHHZqm7HgJGsYOqLc13/D3x5SEqJDQCFG3TJzO34CwAAAABJRU5ErkJggg=="],
  ["gather_2_herb","달잎 약초","Lv.20~25 지역 채집",2,0,2,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAA5klEQVR42tVTuw2DMBS8Z7EEfURJwwh8NmAMRqBiBMZgg8SM4IbSomcMUj3JGNs4oUlOQkKyfe/dvXvAr4PuEmRFtfO/VpKSuyRjPwEAuqEFACSxBHmZAgCWeTsQ2RDmI/6uCjBZU6+ns8R1sRvaPabz5+sRJuSqI45y2J8YCFfVpl4PcsZ+wjJvWObN6V03tNBK0ik2WVHt5gMmZWncqXnHJLucsssjrSSFPCZfvlydMKGpxPRXK0kUG2BfIVu6CBGyN3mZgoN9NRTxyYb4tiMYGxdCZHZG6ZsO7UEENyUEc9L4W7wB4Dl7mPKadFoAAAAASUVORK5CYII="],
  ["gather_2_ore","청강 광석","Lv.20~25 지역 채집",2,1,2,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAA7UlEQVR42uWUMQ7CIBSGfxrOonNjSJicnHTwLI6adDLp7h08Q+PQAzRpmu69TJ0gPxQKpqNMlML3v/e/B8DfDZHasDucZjOfhja5X6ZgqtS8NPNHSEDmwPqxAwB4cACYfahIwd6vq13fH+92zmIMlanIbp+L/Xd+PAEATV1FbSrWYAbAo6krJ3VVaqdwxZYWYW8N9CcgR2cyMNBkhKrUjlc8j9nhVNnvOV95zVsjNg2tkDFfuKKB/surst8euVawYMHXqB+7xYGQ8TFY8KZwT4U8ZGtUqa2YuS2LlHNeFIZOQyv4TPZhP/JfhDeNL2QNgjluNGNuAAAAAElFTkSuQmCC"],
  ["gather_2_crystal","달빛 수정","Lv.20~25 지역 채집",2,2,2,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAAuElEQVR42mNgGEigZuzyn6qGPd76/z9VDIUZ9v/raYKGMtE9nGCuQ3YhPlcyoWve27QbbiiMjw2gq8PrZWTFpPqICd11Mg5nSAqivU27URzAhE8hPuBc54pVDROhsCLWMJgrMVz45IAJyd6maTqkjYG3zu5hdK5zRfE2qcC5zpXh1tk9jES7UMbhDFEWsaDbgs3mm4faMQyDqUWPbbiBt87uYcRlq7odA0aygql3rnP9P/DlISklNgDIiIR8aMy2bAAAAABJRU5ErkJggg=="],
  ["gather_3_herb","황금잎 약초","Lv.25~30 지역 채집",2,0,3,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAA4klEQVR42s2UIRKDMBREN0w0nhkUojKmkxPQU+A5VT2nSE/AYCoRUZ2p7wVa9SFJP0kYDKsQ8PLZvxvg7BJHAZfr7UvP82SEPAoZhwYAoDsLAJC5ANVWAIDn4+2BQsmt0WMHEKyse3xedx7oj7/CYwph7C+XdY9x8F8kf3IkuVPLuvcmGIdmgXLe6c4uNonQfPeDEMxBXVhyy5xH82REzGPJjR8uifPRzR8lZJ6MELkB5mCcj0UMSN6otgIFO7WUYk9DttrhqsjJVgwWepvVZdVW0J39uwi4mu66bQiU6vq59QO+IHUEjStg6AAAAABJRU5ErkJggg=="],
  ["gather_3_ore","금빛 광석","Lv.25~30 지역 채집",2,1,3,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAA7UlEQVR42uWUMQ6DIBSGfwxnadORNCROTt17ni4OvUHv0GM4NJ1MjHE08QYdewI7QX4QBONYJkT4/vf+9wD4uyFSGw7ny2zmU98k98sUTKuSl2b+CAnIHFg3tAAADw4Asw8VKdjzcbXrx+pm5yzGUJmK7PP62n/v+wkAUNVj1KZiDWYAPKp6dFLXqnQKV+xpEfbWQDcBOTqTgYEmI9SqdLziecwOp8p+z/nKa94asalvhIz5whUN9F9elf32yLWCBQu+Rt3QLg6EjI/BgjeFeyrkIVujVWnFzG1ZpJzzojB06hvBZ7IP+5FvEd41fiDTgu0J3hKuAAAAAElFTkSuQmCC"],
  ["gather_3_crystal","여명 수정","Lv.25~30 지역 채집",2,2,3,"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAABQAAAAUCAYAAACNiR0NAAAAx0lEQVR42mNgGEigZuzyn6qG/X+08D9VDIUZ9v/raYKGMlE7WJgIhZOascv/m+tjUdTcXB+LMzyZsGmGKcZmGDZDkQ1nwaVYPZDhPzkxz4LhNWEtBoa314gOM5gP1AMZ/t86u4eRiZBCXEA9cDFWNSyEwopYw2DBhOnCt9cg3qZWsqF6OqSKgbfO7mFUD1yM6m0SgXrgYga8sYwBiExOLOi2YI3RQ+0YhsHUosc23MBbZ/cw4vSOHQNGsoKpJzZH0bY8JKXEBgAsNnOBBep4vwAAAABJRU5ErkJggg=="]
 ];
 for(const [id,name,source,price,kind,part,src] of gathered){
  const image=new Image();image.src=src;
  items.set(id,Object.freeze({id,name,source,price,kind,part,image,gathered:true}));
 }
 // One sprite per resource. Cache decoded art lazily just as the other field materials do.
 const late=[
  ['솔바람풀','녹휘석','바람 수정','#7ec89b'],
  ['서리쑥','빙철 광석','서릿빛 수정','#77c7ec'],
  ['불꽃고사리','적철 광석','화염 수정','#e88159'],
  ['밤이슬풀','자철 광석','보랏빛 수정','#b68de1'],
  ['햇살꽃','백금 광석','해오름 수정','#f4bc5d'],
  ['첫잎 약초','성철 광석','생명 수정','#69dbc9']
 ];
 const shapes=[
  'M9 18V13H5V11H3V7H7V9H9V5H11V3H14V8H12V12H14V10H18V13H16V15H11V18Z',
  'M2 17V12H4V9H7V5H12V7H15V11H17V15H18V17Z',
  'M3 17V10H6V12H8V6H10V2H12V4H14V11H17V15H15V17Z',
  'M2 14V10H5V8H9V6H15V8H18V12H16V14H12V16H4V14Z',
  'M6 17V12H8V9H9V6H11V3H13V10H15V12H16V16H14V18H8V17Z',
  'M1 5H3V7H5V9H7V6H10V4H14V6H17V8H19V12H17V14H13V16H10V14H7V12H5V14H3V16H1Z'
 ];
 const shine=[
  'M10 6H12V8H10ZM4 8H7V10H4ZM14 11H17V12H14Z',
  'M5 10H9V7H12V9H10V12H7V14H5Z',
  'M10 6H12V12H10ZM5 13H7V15H5Z',
  'M5 10H9V8H13V10H10V12H5ZM3 12H5V14H3Z',
  'M9 11H11V14H8V12H9Z',
  'M14 7H16V9H14ZM7 11H16V13H7ZM10 7H12V9H10Z'
 ];
 function register(id,name,source,price,kind,part,tint){
  let image;
  items.set(id,Object.freeze({id,name,source,price,kind,part,gathered:true,get image(){
   if(image)return image;
   image=new Image();
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 20 20" shape-rendering="crispEdges"><path fill="'+tint+'" stroke="#402d30" stroke-width="2" paint-order="stroke fill" d="'+shapes[kind]+'"/><path fill="#fff6bf" d="'+shine[kind]+'"/></svg>';
   image.src='data:image/svg+xml,'+encodeURIComponent(svg);
   return image;
  }}));
 }
 for(const [i,row] of late.entries()){
  const part=4+i;
  for(const [kind,key] of ['herb','ore','crystal'].entries()){
   const id='gather_'+part+'_'+key;
   register(id,row[kind],'Lv.'+(10+part*5)+'~'+(15+part*5)+' 지역 채집',3+i,kind,part,row[3]);
  }
 }
 register('gather_wood','마른 가지','채집지의 나뭇가지',2,3,null,'#b87742');
 register('gather_amber','호박빛 수지','나뭇가지에서 가끔 발견',14,4,null,'#eca631');
 register('gather_trout','달빛송어','모닥불 야영지 동쪽 낚시터',4,5,null,'#37a9bb');
 function gatheredAt(part,kind){
  if(kind===3)return 'gather_wood';
  if(kind===4)return 'gather_amber';
  const id='gather_'+part+'_'+['herb','ore','crystal'][kind];
  return items.has(id)?id:undefined;
 }
 function entries(player){
  return Object.entries(player.story?.materials||{}).filter(([id,n])=>items.has(id)&&Number.isSafeInteger(n)&&n>0);
 }
 function icon(id){
  const img=items.get(id).image.cloneNode();img.className='gear-icon';img.alt='';return img;
 }
 return Object.freeze({get:id=>items.get(id),forMonster:id=>monsters.get(id),gatheredAt,entries,icon});
})();


