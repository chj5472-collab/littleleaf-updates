'use strict';
// The errand belongs to the current expedition. The visitor goes back one
// chapter, never forward into an unreported chapter or into a live fight.
window.LeafReturnRoad=(()=>{
 const story=()=>p.story?.journal?.finale;
 const map=()=>MAPS[p.map];
 const key=()=>typeof keyName==='function'&&typeof bindings!=='undefined'&&keyName(bindings.talk)||'SPACE';
 const rows=()=>LastLeaf.rows;
 function info(){
  const s=story(),c=s?.chapter;
  if(!s||s.ended||!(c>=1&&c<=5)||s.books[c]?.step!==4||s.books[c-1]?.step!==6)return null;
  const i=window.LeafAfterword?.info(c);
  return i&&i.chapter===c&&i.town===c-1?i:null;
 }
 function arriving(i=info()){
  const f=map()?.finale;
  return !!(i&&f?.stage===0&&f.chapter===i.town&&story().books[i.chapter].openedRoad);
 }
 function jump(c,stage,x){
  const target=Story.ids['finale_'+c+'_'+stage];
  if(!MAPS[target]||window.leafLoading||!started||menuOpen||Story.paused||p.hp<=0)return false;
  loadMap(target);
  if(p.map!==target)return false;
  Object.assign(p,{x,y:GROUND,vx:0,vy:0});cam=cameraForPlayer();save();hud();return true;
 }
 function leave(){
  const i=info();
  if(!arriving(i))return false;
  const field=MAPS[Story.ids['finale_'+i.chapter+'_3']];
  if(field&&jump(i.chapter,3,field.width-244)){
   const level=35+i.chapter*5;
   msg(p.level<level?level+'레벨 필요 · Q에서 남은 조사와 의뢰 확인':'오른쪽 포탈 · '+rows()[i.chapter].places[4]);
  }
  return true;
 }
 function activate(play){
  const i=info(),m=map();
  if(!i||m.finale?.stage!==3||m.finale.chapter!==i.chapter||
     Math.abs(p.x-(m.width-280))>55||Math.abs(p.y-GROUND)>20||i.done)return false;
  const go=()=>{
   const fresh=info();
   if(!fresh||fresh.chapter!==i.chapter||fresh.choice!==i.choice||fresh.done||map()!==m)return;
   const page=story().books[i.chapter];
   page.openedRoad=true;
   if(jump(i.town,0,fresh.x))msg(fresh.title+' · '+fresh.hint);
   else delete page.openedRoad;
  };
  if(story().books[i.chapter].openedRoad)go();
  else void play([{type:'dialogue',lines:LastLeaf.lines(i.request)}],go);
  return true;
 }
 function paint(mark){
  const i=info(),m=map();
  if(!i||m.finale?.stage!==3||m.finale.chapter!==i.chapter||i.done)return;
  const x=m.width-280,close=Math.abs(p.x-x)<=55&&Math.abs(p.y-GROUND)<=20;
  mark(x,GROUND-218,close?key()+' · '+rows()[i.town].places[0]+'로':i.npc+'의 전갈');
 }
 // Combat effects live on the individual keeper. Dying or retreating
 // starts a fresh encounter. Replays and deep rankings never get a gift.
 const rewards=[
  null,
  [['공격 1회 중단','hush'],['4초간 보호','shelter']],
  [['체력 30% 회복','heal'],['체력과 마나 20% 회복','rest']],
  [['공격 1회 중단','hush'],['마나 50% 회복','drink']],
  [['6초간 갑옷 약화','seal'],['4초간 보호','shelter']],
  [['4초간 보호','shelter'],['6초간 갑옷 약화','seal']]
 ];
 function gift(m){
  const f=map()?.finale,s=story();
  if(!m?.alive||m.giftUsed||m.deep||!m.finaleBoss||m.finaleRematch||f?.stage!==4||
     s?.ended||s?.chapter!==f.chapter||s.books[f.chapter]?.step!==4||m!==mobs[0])return;
  const a=window.LeafAfterword?.help(f.chapter);
  if(!a||!(a.choice===0||a.choice===1))return;
  const v=rewards[f.chapter]?.[a.choice];
  if(v)return {label:a.aid,tip:v[0],kind:v[1]};
 }
 function use(m){
  const a=gift(m);
  if(!a||p.hp<=0||menuOpen||Story.paused||window.leafLoading)return false;
  if(a.kind==='hush'&&!m.warn){msg('붉은 예고가 나타나면 '+key()+'를 누르세요.');return true}
  if(a.kind==='heal'||a.kind==='drink'||a.kind==='rest'){
   const hp=a.kind==='drink'?0:a.kind==='heal' ? .3 : .2;
   const mp=a.kind==='heal'?0:a.kind==='drink' ? .5 : .2;
   const h=Math.min(maxHP(),p.hp+Math.ceil(maxHP()*hp)),n=Math.min(maxMP(),p.mp+Math.ceil(maxMP()*mp));
   if(h===p.hp&&n===p.mp){msg('아직 회복할 필요가 없어요.');return true}
   p.hp=h;p.mp=n;
  }else if(a.kind==='hush'){m.warn=null;m.cd=4;m.strikeEnd=0}
  else if(a.kind==='shelter')immune=Math.max(immune,4);
  else if(a.kind==='seal'){m.brokenUntil=time+6;m.barrier=0}
  m.giftUsed=true;m.helpUntil=time+(a.kind==='seal'?6:a.kind==='shelter'?4:1.8);
  m.helpText=a.tip;
  if(typeof leafSound!=='undefined')leafSound.play('skill');
  msg(a.label+' · '+a.tip);hud();return true;
 }
 function guide(ctx,m){
  const a=gift(m),remaining=m.helpUntil-time;
  if(!a&&!(remaining>0))return;
  const line=a?key()+'  '+a.label+'  ·  '+a.tip:m.helpText+(remaining>1.8?'  '+Math.ceil(remaining)+'초':'');
  ctx.save();ctx.font='bold 14px "Malgun Gothic",sans-serif';ctx.textAlign='center';
  const w=ctx.measureText(line).width+22;
  ctx.fillStyle='#102e2ceb';ctx.fillRect((W-w)/2,78,w,23);
  ctx.fillStyle=a?'#f9e6ae':'#94ffc0';ctx.fillText(line,W/2,95);
  ctx.restore();
 }
 return {info,arriving,leave,paint,activate,gift,use,guide};
})();
