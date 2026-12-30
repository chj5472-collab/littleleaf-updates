'use strict';
// Each harbour's old hub keeps its numeric index. New links are appended
// after every legacy and expedition map has been registered.
window.LeafCapitalWards=(()=>{
 const layouts={
  stillwater:{row:0,job:'mage',market:'달유리 상점가',hall:'세라의 서재',teacher:'세라',light:'#91efff',
   names:['오르반','마레나','에던','로엔']},
  pinewatch:{row:1,job:'archer',market:'솔그늘 상점가',hall:'리안의 관측대',teacher:'리안',light:'#cdff8d',
   names:['레타','켄','세나','모리스']},
  emberstep:{row:2,job:'fighter',market:'홍등 상점가',hall:'단의 수련당',teacher:'단',light:'#ffdf90',
   names:['태겸','소하','문석','해린']}
 };
 const roles=['대장장이','무기 상인','방어구 상인','잡화 상인'];
 const types=['smith','weapon','armor','general'];
 function install(maps,ids,index,draw,images){
  for(const [key,layout] of Object.entries(layouts)){
   const hub=maps[ids[key]];
   if(!hub?.journey||hub.journey.job!==layout.job||hub.cityDistrict)continue;
   const school=key+'_hall',street=key+'_market';
   hub.cityDistrict='square';
   hub.cityDoors=[{x:398,to:street,arrival:310,dir:1},{x:2475,to:school,arrival:338,dir:1}];
   for(const [i,kind,storyId,width] of [[7,'market',street,2580],[8,'hall',school,2220]]){
    const journey={...hub.journey,i,hunt:null,story:false,district:kind};
    const m={storyId,name:layout[kind],journey,cityDistrict:kind,width,skin:0,min:10,
     range:kind==='market'?'상점가':'수련 공간',music:hub.music,xp:0,goal:0,hp:1,touch:0,
     platforms:[],returnLinks:[ids[key]],npcs:[],shops:[],
     leafField:{draw,images:()=>images(journey),slime:(g,m,t)=>!!m.cityTarget&&!!window.LeafCityDrills?.slime(g,m,t),enter(){},burst(){}}};
    if(kind==='market'){
     m.cityDoors=[{x:150,to:key,arrival:398,dir:1},{x:2430,to:school,arrival:1930,dir:-1}];
     [524,1028,1550,2062].forEach((x,n)=>{
      const kind=types[n],target=storyId+'_'+kind,role=roles[n],who=layout.names[n],name=who+' · '+role;
      const npc={x,y:574,npcId:target,npcName:name,role,name,cityMerchant:true};
      m.npcs.push(npc);
      m.shops.push({x,y:574,rangeX:82,rangeY:24,scene:storyId,kind,target,name,npc,cityMarket:true,generalStore:kind==='general'});
     });
    }else{
     m.cityDoors=[{x:150,to:key,arrival:2475,dir:-1},{x:2070,to:street,arrival:2260,dir:-1}];
     m.npcs.push({x:535,y:574,npcName:(layout.job==='fighter'?'사범 ':'교관 ')+layout.teacher,npcId:storyId+'_teacher'});
    }
    index.set(storyId,ids[storyId]=maps.push(m)-1);
   }
  }
 }
 function gates(map){
  return (map.cityDoors||[]).map(d=>({...d,to:Story.ids[d.to]})).filter(d=>Number.isInteger(d.to));
 }
 function talk(map){
  if(map.cityDistrict==='hall')return window.LeafCityDrills?.talk()||false;
  const d=Story.shopAt();
  if(!d||!map.shops?.includes(d))return false;
  return !!window.LeafFirstWorkshop?.open(d.x,d.kind,d.name);
 }
 const textures=new Map(),quiet=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 function img(name){
  if(!textures.has(name)){
   const v=new Image();v.decoding='async';v.src='assets/'+name+'.webp';textures.set(name,v);
  }
  return textures.get(name);
 }
 const root='story/capitals/',streetSheet='story/caldeon/avenue/neighbors';
 const garden=job=>({mage:'mage-fields/plaza/background',archer:'story/landings/archer',fighter:'story/landings/fighter'})[job];
 function images(j){
  if(!layouts[j.key])return [];
  if(j.district==='hall')return [img('job-rooms/'+j.job+(j.job==='archer'?'-training-path':'-ground')),img('job-rooms/'+j.job+'-background'),LeafRoads.mentorImage(j.job),...(window.LeafCityDrills?.images()||[]),...(window.LeafFirstOath?.owns(j.key)?window.LeafOathTrials?.images(j.job)||[]:[])].filter(Boolean);
  const list=[img(streetSheet),window.LeafHarvestProps?.image()];
  if(j.district==='market')list.push(img(root+'shops'),img(root+'merchants'),img(garden(j.job)));
  else list.push(img('story/landings/'+j.job+'-gate'),img(root+'civic'));
  return list.filter(Boolean);
 }
 const ready=v=>v?.naturalWidth>0;
 // Room art includes a walkable strip. Keep the back edge just above the
 // actual contact line, independent of the slow horizontal camera.
 function floor(g,m){
  if(m.cityDistrict!=='hall')return false;
  const job=m.journey.job;
  const v=img('job-rooms/'+job+(job==='archer'?'-training-path':'-ground'));
  if(!ready(v))return false;
  const arch=job==='archer',top=arch?529:570;
  g.fillStyle=job==='fighter'?'#352133':'#121628';g.fillRect(0,574,m.width,146);
  g.drawImage(v,0,top,m.width,arch?v.naturalHeight+3:720-top);
  return true;
 }
 function background(g,m,view,w,t,lift){
  const l=layouts[m.journey.key],hall=m.cityDistrict==='hall';
  if(m.cityDistrict==='square')return false;
  const v=img(hall?'job-rooms/'+l.job+'-background':garden(l.job));
  if(!ready(v))return false;
  const sw=Math.min(v.naturalWidth,[1430,1420,1530][l.row]),dx=Math.round((v.naturalWidth-sw)*Math.max(0,Math.min(1,view/Math.max(1,m.width-w))));
  const sh=hall?[725,786,675][l.row]:[812,845,840][l.row],y=Math.floor(lift*.21);
  g.drawImage(v,dx,0,sw,sh,0,y,w,628);
  const shade=g.createLinearGradient(0,190,0,582);
  shade.addColorStop(0,'#17204006');shade.addColorStop(1,hall?'#21132b2b':'#130e24a6');
  g.fillStyle=shade;g.fillRect(0,0,w,720);
  return true;
 }
 const frames=[[0,50,82,23,81,16,17],[82,54,81,28,80,16,17],[163,50,80,23,79,16,17],[243,57,81,26,80,16,17],
   [324,60,143,31,142,16,17],[467,99,123,25,122,32,16],[713,113,123,52,122,32,16],[959,78,125,31,124,16,17],
   [1084,72,128,41,127,16,17],[1212,79,124,32,123,16,17],[1336,69,126,27,125,16,16],[1462,91,145,52,144,16,17],
   [1607,93,127,42,126,16,16],[1734,75,124,35,123,16,16],[1858,74,123,40,122,16,16],[1981,97,123,24,122,32,16]];
 function shadow(g,x,y,r){
  g.fillStyle='#241b315a';g.beginPath();g.ellipse(x,y,r,4,0,0,Math.PI*2);g.fill();
 }
 function passer(g,t,id,x,to,period,phase,y){
  const s=img(streetSheet);if(!ready(s))return;
  const [sy,w,h,ax,ay,count,cols]=frames[id],time=t+phase;
  const d=time%(2*period),r=Math.min(1,(d>period?period*2-d:d)/(period-.7));
  const x1=Math.round(x+(to-x)*r),dir=x===to?phase<1?1:-1:d<period?1:-1;
  const f=to===x?Math.floor(d/period%1*count):r>=1?count:Math.floor(Math.abs(x1-x)/(id<4?74:52)%1*count);
  if(x1<cam-100||x1>cam+W+100)return;
  // The street surface starts below the raised facade. Keep each foot
  // anchor on the pavement, behind the player's walk line at y=574.
  const scale=id<4 ? .92:Math.min(1,112/h);
  const foot=565+Math.round((y-541)*.33);
  shadow(g,x1,foot,id<4?13:20);
  g.save();g.translate(x1,foot);g.scale(dir,1);
  g.drawImage(s,f%cols*w,sy+Math.floor(f/cols)*h,w,h,-Math.round(ax*scale),-Math.round(ay*scale),
   Math.round(w*scale),Math.round(h*scale));g.restore();
 }
 const squares=[
  [[14,878,878,4,0,551],[4,1588,2220,8.6,3,543],[11,1852,2220,5.4,1,551],[1,1170,2260,7.3,4,557]],
  [[13,871,871,3.8,.4,551],[12,2034,2034,3.4,2,551],[2,1194,2200,6.5,2.1,554],[0,1194,2200,6.5,1.6,551]],
  [[10,903,903,4,1,550],[5,2036,2036,2.6,1,548],[9,1610,2240,7.1,3.8,541],[3,1910,2630,5.6,4,550]]
 ];
 function street(g,map,view,w,t){
  const kind=map.cityDistrict,l=layouts[map.journey.key],row=l.row;
  if(kind==='hall')return;
  const walk=t*(quiet?.4:1);
  const prop=(name,x,y=564)=>window.LeafHarvestProps?.draw(g,name,x,y,t);
  if(kind==='square'){
   const block=img(root+'civic');
   if(ready(block)){
    const [sx,sy,sw,sh,w1,h1,ys,h2]=[[5,0,662,418,752,474,80,338],[2,434,667,402,755,454,545,289],[11,868,651,369,781,440,928,302]][row];
    // Keep the horizon visible on both sides of the central landmark.
    g.drawImage(block,681,ys,572,h2,1720,544-Math.round(h2*.92),526,Math.round(h2*.92));
    g.drawImage(block,sx,sy,sw,sh,1372-(w1>>1),555-h1,w1,h1);
   }
   const gate=img('story/landings/'+l.job+'-gate');
   if(ready(gate))g.drawImage(gate,2475-Math.round(gate.naturalWidth/2),554-gate.naturalHeight);
   for(const a of squares[row])passer(g,walk,...a);
   prop(['chest','basket','sack'][row],1222);prop(['basket','cargo','wheel'][row],2297);
   return;
  }
  const atlas=img(root+'shops');
  if(ready(atlas))for(const [n,d] of map.shops.entries()){
   const h=[439,421,407,426][n],cy=[0,361,721][row],height=[349,350,351][row],cx=n*362;
   const x=d.x+(n%2?-36:34),width=Math.round(h*356/height);
   if(x<view-width/2||x>view+w+width/2)continue;
   g.drawImage(atlas,cx+2,cy,358,height,x-(width>>1),555-h,width,h);
   if(!n){
    const a=x-27,b=555-[72,72,68][row];
    const glow=g.createRadialGradient(a,b,2,a,b,55);
    glow.addColorStop(0,'#ffef77af');glow.addColorStop(1,'#ff831400');g.fillStyle=glow;
    g.save();g.globalAlpha=.75+Math.sin(t*7)*.12;g.fillRect(a-55,b-55,110,110);g.restore();
   }
  }
  for(const [id,x] of [['cargo',339],['sack',772],['chest',1743],['basket',2246]])prop(id,x);
  passer(g,walk,[14,13,15][row],1280,1280,3.5,1.5,552);
  passer(g,walk,[8,9,7][row],1666,1880,4.1,2,545);
  passer(g,walk,[3,0,2][row],630,1390,6.7,1,551);
 }
 function front(g,m,t,canPrompt,tag){
  if(m.cityDistrict==='hall'){
   const n=m.npcs[0];
   LeafRoads.drawMentor(g,m.journey.job,n.x,t);
   const a=window.LeafFirstOath?.plan();
   Story.npcName?.(g,n.npcName,n.x,414,undefined,a?.stage===2?'offer':a?.stage===6?'report':null);
   if(a){
    if(a.stage>=2)LeafOathTrials.draw(g,a.job,a.stage-3,t,canPrompt,tag);
   }else window.LeafCityDrills?.draw(g,t,canPrompt,tag);
   return;
  }
  const row=layouts[m.journey.key].row,v=img(root+'merchants'),desk=Story.shopAt();
  for(const [n,d] of m.shops.entries()){
   if(d.x<cam-122||d.x>cam+W+122)continue;
   if(ready(v)){
    const h=[143,136,141,135][n]+Math.round(Math.sin(t*2.35+n*1.7)),w=Math.round(h*.748);
    const sx=Math.round(n*313.5),sy=[0,420,837][row],sh=[403,401,417][row];
    const off=[[20,14,-12,-17],[25,-3,-14,-11],[29,1,-10,-9]][row][n];
    shadow(g,d.x,573,32);g.save();g.translate(d.x,574);if(p.x<d.x)g.scale(-1,1);
    if(Math.abs(p.x-d.x)<34&&Math.abs(p.y-574)<76)g.globalAlpha*=.45;
    g.drawImage(v,sx,sy,313,sh,-(w>>1)-Math.round(off*w/313),-h,w,h);g.restore();
   }
   Story.npcName?.(g,d.name,d.x,407);
   if(canPrompt&&desk===d)tag(g,d.x,359,Story.control('talk')+' · '+(p.job?['장비 강화','무기 거래','방어구 거래','물약과 귀환서'][n]:'교관 안내'),'#fff1b8');
  }
 }
 return Object.freeze({install,gates,talk,images,background,street,front,floor});
})();
