'use strict';
// Field artwork only. An event can interrupt any pose. Nothing is stored on the player.
const StoryMotionArt=(()=>{
 const body={
  sleep:[320,280,240,240,280,360,320,280,280,280,320,400],
  wake:[160,120,110,130,90,90,80,70,70,60,60,60,60,60,70,80,90,110,100,90,110,130,160,240],
  palm:[100,110,135,155,600,170,130,110,100,100,120,170]
 };
 const cast=new Map([
  ['엘리나',{move:'elina-walk',stride:78}],
  ['로빈',{move:'robin-run',stride:132,idle:'robin-idle',ms:[270,225,205,190,210,225,150,65,105,65,195,275]}],
  ['레온',{move:'leon-walk',stride:78,idle:'leon-idle',ms:[345,315,285,255,300,350,225,70,100,70,290,355]}],
  ['미아',{idle:'mia-idle',ms:[475,380,300,265,275,325,240,75,115,75,335,440]}]
 ]);
 const cache=new Map();
 function image(key){
  if(!cache.has(key)){
   const img=new Image();
   img.src='assets/story/motions/'+key+'.webp';
   cache.set(key,img);
  }
  return cache.get(key);
 }
 const gender=value=>value==='female'?'female':'male';
 const npcRows={
  'elina-walk':['flowers',0],'robin-idle':['flowers',1],'robin-run':['flowers',2],
  'mia-idle':['village',0],'leon-idle':['village',1],'leon-walk':['village',2]
 };
 function prepareActor(name){
  const part=cast.get(name);
  if(part)image(npcRows[part.move||part.idle][0]);
 }
 function images(map,sex,state){
  let key;
  if(map.yard&&state?.id==='dream'&&state.prologue==='wake')key=gender(sex);
  else if(['hill','flowers'].includes(map.storyId))key='flowers';
  else if(['village','wind','windhaven','leafHarbor','training','camp','trial','mushroom','crystal','cave'].includes(map.storyId))key='village';
  const nap=map.storyId==='flowers'?gender(sex):null;
  // Preload the real Elina walk atlas on treatment visits and mid-exit reloads.
  const departure=map.storyId==='village'&&(state?.id==='heal'||state?.actorCue==='elinaExit')?'flowers':null;
  for(const prev of cache.keys())if(prev!==key&&prev!==nap&&prev!==departure)cache.delete(prev);
  if(nap||departure)return [image(key),image(nap||departure)];
  return key?[image(key)]:[];
 }
 function frame(times,ms,loop=false){
  let t=Math.max(0,ms);
  if(loop)t%=times.reduce((a,b)=>a+b,0);
  for(let k=0;k<times.length;k++){
   if(t<times[k])return k;
   t-=times[k];
  }
  return times.length-1;
 }
 function draw(g,img,size,rootY,col,row,unit,x,y,dir){
  const hero=size===400;
  if(!img.complete||img.naturalWidth!==(hero?9600:3072)||img.naturalHeight!==(hero?800:768))return false;
  g.save();
  g.translate(x,y);g.scale(dir<0?-1:1,1);
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  g.drawImage(img,col*size,row*size,size,size,-size*unit/2,-rootY*unit,size*unit,size*unit);
  g.restore();
  return true;
 }
 function actor(g,name,x,y,dir,speed,travel){
  if(typeof StoryField!=='undefined'){
   if(name==='던컨'){StoryField.drawDuncan(g,x,y,dir);return true}
   if(name==='엘리나'&&!speed)return StoryField.drawElina(g,x,y,dir,performance.now()*.001);
  }
  if(name==='루미'&&typeof LittleHill!=='undefined')return LittleHill.actor(g,x,y,dir);
  if(name==='베론'&&typeof VeronFarm!=='undefined')return VeronFarm.actor(g,x,y,dir);
  const part=cast.get(name),moving=speed>0,key=moving?part?.move:part?.idle;
  if(!key)return false;
  const k=moving?Math.floor(Math.abs(travel)%part.stride*12/part.stride):frame(part.ms,performance.now(),true);
  const [sheet,row]=npcRows[key];
  return draw(g,image(sheet),256,240,k,row,(name==='로빈'?117:122)/216.32,Math.round(x),y,dir);
 }
 function pose(cue){
  const ms=cue?.ms||0;
  switch(cue?.id){
   case 'wake':return ['wake',frame(body.wake,ms)];
   case 'palm':return ['palm',Math.min(4,frame(body.palm,ms))];
   case 'rise':return ['palm',frame(body.palm,1100+ms)];
   // The visible breathing cycle restarts when the fade ends.
   default:return ['sleep',frame(body.sleep,ms,true)];
  }
 }
 function player(g,p,sex,map,cue){
  const nap=map.storyId==='flowers'&&p.story?.actorCue==='alarm'&&['sleep','wake','rise'].includes(cue?.id);
  if(!nap&&(!map.yard||p.story?.id!=='dream'||p.story.prologue!=='wake'))return false;
  const [id,k]=pose(cue);
  const unit=124*.85/(gender(sex)==='female'?334:338);
  return draw(g,image(gender(sex)),400,380,id==='palm'?k+12:k,id==='wake'?1:0,unit,p.x,p.y,p.dir);
 }
 return Object.freeze({images,prepareActor,actor,player,pose});
})();
