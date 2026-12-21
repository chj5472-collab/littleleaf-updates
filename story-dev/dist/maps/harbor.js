'use strict';
const LeafHarbor=(()=>{
 const id='leafHarbor',town='windhaven',width=1620;
 const officer={npcId:'miraHarbor',npcName:'미라',role:'출항 준비',x:500,y:574};
 let art,progress=0;
 const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function images(){
  return art??=['sea','ship','pier','mira'].map(key=>{
   const i=new Image();i.decoding='async';i.src='assets/story/harbor/'+key+'.webp';return i;
  });
 }
 // The cutscene owns time. Zero restores the moored vessel, one clears the entire map.
 function setDeparture(fraction=0){progress=Number.isFinite(fraction)?Math.max(0,Math.min(1,fraction)):0}
 function pose(t){
  const u=progress;
  return {x:600+Math.round(1100*u*u),y:92+Math.round(quiet?0:3*Math.sin(t*1.45)),w:920,h:460};
 }
 function draw(g,view,span,time){
  const [sea,ship,pier,mira]=images();
  if(!art.every(i=>i.naturalWidth))return false;
  const t=quiet?0:time,b=pose(t);
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(sea,-Math.round(view*.47),-90,1780,890);
  g.translate(-view,0);
  for(let i=0;i<85;i++){
   const x=(i*367)%width,y=470+(i*37)%247;
   if(x<view||x>view+span)continue;
   g.fillStyle='rgba(238,255,254,'+(.32+.31*Math.sin(i+t*2))+')';
   g.fillRect(x+Math.round(5*Math.sin(t+i)),y,4+i%14,2);
  }
  if(b.x<view+span){
   g.save();g.translate(b.x,b.y);g.scale(b.w/980,b.h/490);
   g.fillStyle='#0055685c';g.beginPath();g.ellipse(453,477,355,13,0,0,Math.PI*2);g.fill();
   g.drawImage(ship,0,0,980,490);
   for(let j=0;j<3;j++)for(let i=0;i<46;i++){
    const x=102+i*14+Math.round(4*Math.cos(i+t));
    const y=479+j*3+Math.round(2*Math.sin(t*2+i*.53+j));
    g.fillStyle=['#88f4e9cf','#139597cc','#eaffffbd'][j];g.fillRect(x,y,8+(i*3)%10,2);
   }
   g.restore();
  }
  for(let x=-150;x<view+span;x+=640)if(x+640>view)g.drawImage(pier,x,574,641,150);
  if(officer.x>=view-90&&officer.x<=view+span+90){
   g.save();g.translate(officer.x,574);
   g.fillStyle='#46260d66';g.beginPath();g.ellipse(0,1,26,5,0,0,Math.PI*2);g.fill();
   const h=120+Math.round(Math.sin(t*2));
   g.drawImage(mira,-28,-h,56,h);g.restore();
   Story.npcName(g,'미라 · 출항 준비',officer.x,432);
  }
  g.restore();return true;
 }
 function talk(){
  if(MAPS[p.map]?.storyId!==id||Math.abs(p.x-officer.x)>125||Math.abs(p.y-574)>20||
     progress||StoryDialogue.active()||Story.paused||window.leafLoading||menuOpen)return false;
  p.dir=p.x>officer.x?-1:1;
  StoryDialogue.open({id:'harbor-preparation',npc:'미라',npcId:officer.npcId,fieldLines:[
   '저기 새싹이 그려진 돛이 보이지? 저 배가 바로 바람잎호야. 난 항해사 미라라고 해.',
   '식량은 다 실었고, 이제 돛줄만 한 번 더 살펴보면 돼. 출항할 때가 되면 내가 알려 줄게.'
  ]},'field',()=>{});
  return true;
 }
 function install(maps,ids){
  if(ids[id]!=null||ids[town]==null)return;
  const leafField={images,draw,enter(){setDeparture();return images()},shadow:WindForest.shadow,
   slime:()=>false,burst(){},sign(){},place:()=>null,portalHeight:140};
  const port={storyId:id,name:'바람잎 항구',music:'windhaven',width,height:720,groundY:574,
   platforms:[],leafField,npcs:[officer],min:10,range:'항구',skin:0,hp:1,xp:0,touch:0,goal:0};
  ids[id]=maps.push(port)-1;
  for(const [from,to,x,arrival,dir] of [[town,id,4310,300,1],[id,town,140,4150,-1]]){
   const edge={id:from+'_to_'+to,from,to,x,y:574,rangeX:62,rangeY:20,arrival:{x:arrival,y:574,dir},
    kind:'harbor',ascent:true,label:maps[ids[to]].name};
   Windhaven.data.links.push(edge);
   const m=maps[ids[from]];m.fieldLinks=Windhaven.linksFrom(from);
   if(from===town){m.portals.push(edge);if(Windhaven.data.windhaven.portals!==m.portals)Windhaven.data.windhaven.portals.push(edge)}
  }
 }
 return Object.freeze({install,draw,images,talk,setDeparture,pose});
})();
