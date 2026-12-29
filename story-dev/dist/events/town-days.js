'use strict';
// A town can be revisited before or after the main report. Its optional
// activity belongs only to that chapter, never to a boss or reward counter.
window.LeafTownDays=(()=>{
 const days=new Map(),reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 function register(c,day){
  if(!Number.isInteger(c)||c<0||c>5||days.has(c)||!day.goals?.length)throw Error('Invalid town day '+c);
  days.set(c,day);
 }
 const cast={guard:'otto',marta:'barley_marta',betty:'barley_betty'};
 function person(g,id,x,y,h,dir=-1,t=0){
  g.save();
  try{
   const z=h/(id==='elina'?128:120);
   g.translate(Math.round(x),Math.round(y));g.scale(z,z);g.imageSmoothingEnabled=false;
   if(id==='leon')return StoryMotionArt.actor(g,'레온',0,0,dir,0,0);
   if(id==='elina')return StoryField.drawElina(g,0,0,dir,t);
   return LeafGateCast.draw(g,cast[id]||id,0,0,t,dir);
  }finally{g.restore()}
 }
 function panel(g,x,y,w,h,selected=false){
  g.save();g.translate(Math.round(x),Math.round(y));
  const rect=(a,b,u,v,col)=>{g.fillStyle=col;g.fillRect(a,b,u,v)};
  rect(2,5,w-4,h-3,'#0d162585');rect(0,3,w,h-6,'#141e26');rect(3,0,w-6,h,'#141e26');
  const rim=selected?'#ffcd78':'#618d86';
  rect(2,4,w-4,h-8,rim);rect(4,2,w-8,h-4,rim);
  rect(4,4,w-8,h-8,selected?'#245147':'#163738');
  rect(6,5,w-12,2,selected?'#649980':'#285358');
  if(selected)for(const a of [3,w-7])for(const b of [3,h-7])rect(a,b,4,4,'#fff0a2');
  g.restore();
 }
 function gem(g,x,y,color='#ffe091'){
  g.save();g.translate(Math.round(x),Math.round(y));
  for(let j=-3;j<=3;j++){
   const n=3-Math.abs(j);
   g.fillStyle='#473042';g.fillRect(-n*2-2,j*2-1,4*n+6,2);
   g.fillStyle=j>0?'#af7149':color;g.fillRect(-n*2,j*2-1,4*n+2,2);
  }
  g.fillStyle='#fff8d3';g.fillRect(-2,-3,4,4);g.restore();
 }
 const prop=(g,c,x,y,size,t=0)=>window.LeafPassageProps?.draw(g,c,x,y,size,t);
 const art=Object.freeze({person,panel,gem,prop});
 const valid=(d,m)=>{
  if(!m||m.version!==1||!m.discovered||typeof m!=='object')return false;
  if(m.won!=null&&typeof m.won!=='boolean'||m.finished!=null&&typeof m.finished!=='boolean')return false;
  if(!m.state)return !m.won&&!m.finished;
  if(m.won&&m.state.step!==d.goals.length-1)return false;
  try{return (!m.finished||!!m.won)&&typeof m.state==='object'&&JSON.stringify(m.state).length<8001&&d.valid(m.state)}
  catch{return false}
 };
 const available=(c,a)=>days.has(c)&&a?.boss>=1&&(a.step===5||a.step===6);
 // The three messenger posts are in use during a later chapter. Move the
 // stand to the alcove beside the forge then, even for a finished message.
 const west=c=>c<5&&!!(window.LeafAfterword?.pending?.(c+1)||window.LeafAfterword?.help?.(c+1)||
  window.LeafAfterword?.info?.(c+1)&&p.story?.journal?.finale?.books[c+1]?.openedRoad);
 function info(c,a){
  if(!available(c,a))return;
  const d=days.get(c),m=valid(d,a.homeShift)?a.homeShift:null,finished=!!m?.finished;
  const short=finished?d.keepsake(m.state):m?.won?'일손 마무리':m?'일손 이어 하기':'마을 일손';
  return {x:west(c)?275:1800,finished,short,title:d.title};
 }
 function journal(c,a){
  const v=info(c,a);if(!v)return '';
  return v.finished?'마을에 남긴 것 · '+v.short:v.short+' · '+v.title+' ('+(v.x===275?'대장간 왼쪽':'잡화상점 오른쪽')+')';
 }
 const near=x=>Math.abs(p.x-x)<=(x===275?26:84)&&Math.abs(p.y-GROUND)<20;
 function souvenir(g,c,s,x,y,size,t=0){
  const d=days.get(c);
  if(!d.souvenir)return prop(g,c,x,y,size,t);
  g.save();
  try{
   g.translate(Math.round(x-size/2),Math.round(y-size/2));g.scale(size/96,size/96);g.imageSmoothingEnabled=false;
   d.souvenir(g,s,t);
  }finally{g.restore()}
 }
 function draw(g,t,c,a,show){
  const v=info(c,a);if(!v)return;
  const x=v.x,on=near(x),done=v.finished,preview=on&&show&&!Story.paused&&!window.leafLoading;
  if(reduced?.matches)t=0;
  g.save();g.translate(x,GROUND);
  const b=(u,y,w,h,color)=>{g.fillStyle=color;g.fillRect(u,y,w,h)};
  b(-35,-5,70,8,'#100e2244');b(-26,-6,52,8,'#100e2244');
  for(const u of [-22,10]){
   b(u,-36,12,36,'#301d26');b(u+2,-32,8,28,'#975032');b(u+2,-31,2,26,'#da9150');
   b(u,-10,12,4,'#633429');b(u+1,-9,10,2,'#ffbd69');
  }
  b(-33,-45,66,15,'#341e27');b(-31,-43,62,4,'#f2be6e');b(-31,-39,62,6,'#965132');
  b(-29,-39,58,2,'#ca743f');b(-22,-35,44,2,'#734233');
  b(-14,-44,28,26,'#432631');b(-12,-44,24,24,done?'#af492f':'#176558');
  b(-10,-42,20,17,done?'#d86c36':'#328875');b(-12,-24,24,2,'#f9cc79');
  gem(g,-1,-34,done?'#ffd45e':'#9df4de');
  // At interaction range the player and quick keys cover the stand. Lift
  // the selected object into the gap above the name without moving the HUD.
  if(preview){
   panel(g,-42,-229,84,82,done);
   souvenir(g,c,done?a.homeShift.state:null,0,-188,86,t);
  }else souvenir(g,c,done?a.homeShift.state:null,0,done?-80:-76+Math.round(Math.sin(t*3)*3),done?86:76,t);
  if(done)for(const dir of [-1,1]){
   for(let j=0;j<3;j++){
    const u=dir*(22+3*j),y=-48-j*7;
    b(u-1,y,3,6,'#4f7335');b(u-4,y,8,4,'#a4bd49');b(u-2,y-2,5,3,'#e0dd69');
   }
  }
  g.restore();
  if(show&&!Story.paused&&!window.leafLoading){
   const name=on?(Story.control?.('talk')||'SPACE')+' · '+(done?v.short+' 다시 보기':v.title):v.short;
   Story.npcName(g,name,x,GROUND-(on?248:125),undefined,done?undefined:'sideOffer');
  }
 }
 function field(c,d,a,bg){
  return {area:LastLeaf.rows[c].places[0]+' · 마을 일손',scene:d,response:a.response,
   reward:'계속을 눌러 마을에 남은 변화를 확인하세요.',
   icon:g=>souvenir(g,c,null,52,52,104),
   draw(g){
    const w=bg?.naturalWidth,h=bg?.naturalHeight;
    if(w&&h){
     const scale=Math.max(960/w,376/h);
     g.drawImage(bg,Math.floor((960-w*scale)/2),Math.floor((376-h*scale)/2),w*scale,h*scale);
    }
   }};
 }
 let busy=false;
 async function visit(c,a,d,play,bg){
  const owner=p,map=p.map,slot=activeCharacterSlot,arc=p.story.journal.finale,step=a.step,api=window.LeafEpisodes;
  let m=a.homeShift;
  const check=()=>started&&owner===p&&p.hp>0&&slot===activeCharacterSlot&&map===p.map&&
   p.story?.journal?.finale===arc&&arc.books[c]===a&&a.step===step&&a.homeShift===m&&available(c,a)&&!window.leafLoading;
  const speak=(lines,commit)=>play([api.dialogue(c,lines)],()=>{if(check())commit()});
  if(!valid(d,m)){
   const intro=await speak(d.intro,()=>{a.homeShift=m={version:1,discovered:true}});
   if(!intro||!check()||!valid(d,m))return;
  }
  if(!m.won){
   const done=await api.open(c,{episode:m},check,null,field(c,d,a,bg));
   if(!done||!check()||!m.won)return;
  }
  if(check()&&valid(d,m))await speak(d.outro(m.state),()=>{m.finished=true});
 }
 function talk(c,a,play,bg){
  const v=info(c,a);
  if(!v||!near(v.x)||!window.LeafEpisodes||!started||!(p.hp>0)||Story.paused||menuOpen||window.leafLoading||p.story?.journal?.finale?.books?.[c]!==a||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0)return false;
  if(!busy){busy=true;void visit(c,a,days.get(c),play,bg).finally(()=>{busy=false})}
  return true;
 }
 return Object.freeze({register,scene:c=>days.get(c),art,info,draw,talk,journal});
})();
