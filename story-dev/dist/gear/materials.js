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
 // Hand-painted ground sprites double as material icons. Keep the old IDs,
 // prices and book receipts, including wood, amber and the camp catch.
 const bands=[["새잎 약초","청동 광석","맑은 수정"],
  ["은잎 약초","은빛 광석","별빛 수정"],
  ["달잎 약초","청강 광석","달빛 수정"],
  ["황금잎 약초","금빛 광석","여명 수정"],
  ["솔바람풀","녹휘석","바람 수정"],
  ["서리쑥","빙철 광석","서릿빛 수정"],
  ["불꽃고사리","적철 광석","화염 수정"],
  ["밤이슬풀","자철 광석","보랏빛 수정"],
  ["햇살꽃","백금 광석","해오름 수정"],
  ["첫잎 약초","성철 광석","생명 수정"]];
 function register(id,name,source,price,kind,part){
  let art;
  items.set(id,Object.freeze({id,name,source,price,kind,part,gathered:true,get image(){
   if(!art){art=new Image();art.src='assets/story/guild/'+id+'.webp'}
   return art;
  }}));
 }
 for(const [part,row] of bands.entries())for(const [kind,k] of ['herb','ore','crystal'].entries()){
  register('gather_'+part+'_'+k,row[kind],'Lv.'+(10+5*part)+'~'+(15+5*part)+' 지역 채집',part<4?1+Math.floor(part/2):part-1,kind,part);
 }
 register('gather_wood','마른 가지','채집지의 나뭇가지',2,3,null);
 register('gather_amber','호박빛 수지','나뭇가지에서 가끔 발견',14,4,null);
 register('gather_trout','달빛송어','모닥불 야영지 동쪽 낚시터',4,5,null);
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


