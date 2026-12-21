'use strict';
const LeafHarbor=(()=>{
 const id='leafHarbor',town='windhaven',width=1620;
 const officer={npcId:'miraHarbor',npcName:'미라',role:'출항 준비',x:445,y:574};
 let art,progress=0;
 const quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function images(){
  return art??=['sea','ship','pier','mira'].map(key=>{
   const i=new Image();i.decoding='async';i.src='assets/story/harbor/'+key+'.webp';return i;
  });
 }
 // The cutscene owns time. Zero restores the moored vessel, one clears the entire map.
 function setDeparture(fraction=0){progress=Number.isFinite(fraction)?Math.max(0,Math.min(1,fraction)):0}
 const start=550,hinge=834,bow=1260;
 const deck=b=>b.y+401;
 function pose(t){
  const u=Math.max(0,(progress-.22)/.78);
  return {x:510+Math.round(1150*u*u),y:85+Math.round(quiet?0:3*Math.sin(t*1.45)),w:1050,h:525};
 }
 function floorAt(x,t){
  if(x<=start||progress)return 574;
  const f=Math.min(1,(x-start)/(hinge-start));
  return 574+(deck(pose(t))-574)*f;
 }
 function walk(actor,dt){
  if(progress)return;
  // Track the same moving surface when walking down the ramp, without cancelling jumps.
  actor.x=Math.min(actor.x,bow);
  const floor=floorAt(actor.x,performance.now()*.001);
  if(actor.vy===0&&actor.y<=574&&actor.y>=floor-6-Math.abs(actor.vx*dt)*.35)actor.y=floor;
 }
 function gangway(g,b){
  if(progress>=.22)return;
  const u=progress/.22,r=u*u*(3-2*u),end=deck(b);
  g.save();g.translate(hinge,end);
  g.rotate(r*1.51);g.scale(1-r*.93,1);
  const length=hinge-start;
  g.transform(1,-(574-end)/length,0,1,-length,574-end);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  const ink='#351d21';
  // A rope handrail along the far edge leaves the player's feet visible.
  for(let j=0;j<4;j++){
   const x=4+j*69;
   for(const [c,w,y] of [[ink,6,-44],['#c0843e',4,-44],['#ffe5a2',1.5,-45]]){
    g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+35,y+17,x+69,y);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
   }
  }
  for(let j=0;j<=4;j++){
   const x=4+j*69;
   box(x-5,-54,11,56,ink);box(x-3,-52,7,52,'#965328');box(x-3,-52,2,52,'#f4aa57');
   box(x-6,-55,13,6,ink);box(x-5,-54,11,3,'#ffcc6d');
   for(let y=-47;y<=-41;y+=3)box(x-5,y,11,2,'#f1c57e');
  }
  box(-2,-7,length+4,23,ink);box(0,5,length,9,'#78401f');
  box(0,7,length,2,'#cb7834');box(0,12,length,2,'#56261b');
  for(let i=0;i<19;i++){
   const x=i*15;
   box(x,-5,14,10,['#df903d','#e8a956','#c87832'][i%3]);
   box(x,-5,14,2,'#ffdc81');box(x+1,1,13,2,'#ffbe64');
   box(x+2,-2,2,2,'#60311e');box(x+11,2,2,2,'#64361d');
   box(x,5,14,2,'#8a4726');
  }
  for(const x of [0,69,138,207,276]){
   box(x,5,9,10,ink);box(x+1,6,7,8,'#ac682d');
   box(x+2,6,5,3,'#ffdb74');box(x+3,10,3,3,'#462323');
  }
  g.restore();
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
  gangway(g,b);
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
  const leafField={images,draw,enter(){setDeparture();return images()},shadow(g,a){WindForest.shadow(g,a,floorAt(a.x,performance.now()*.001),[])},
   slime:()=>false,burst(){},sign(){},place:()=>null,portalHeight:140};
  const port={storyId:id,name:'바람잎 항구',music:'windhaven',width,height:720,groundY:574,
   harborWalk:walk,harborFloor:floorAt,platforms:[],leafField,npcs:[officer],min:10,range:'항구',skin:0,hp:1,xp:0,touch:0,goal:0};
  ids[id]=maps.push(port)-1;
  for(const [from,to,x,arrival,dir] of [[town,id,4310,300,1],[id,town,140,4150,-1]]){
   const edge={id:from+'_to_'+to,from,to,x,y:574,rangeX:62,rangeY:20,arrival:{x:arrival,y:574,dir},
    kind:'harbor',ascent:true,label:maps[ids[to]].name};
   Windhaven.data.links.push(edge);
   const m=maps[ids[from]];m.fieldLinks=Windhaven.linksFrom(from);
   if(from===town){m.portals.push(edge);if(Windhaven.data.windhaven.portals!==m.portals)Windhaven.data.windhaven.portals.push(edge)}
  }
 }
 return Object.freeze({install,draw,images,talk,setDeparture,pose,floorAt});
})();
