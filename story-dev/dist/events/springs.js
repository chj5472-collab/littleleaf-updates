'use strict';
window.LeafSprings=(()=>{
 let owner,place,state,until=0;
 const current=()=>MAPS[p.map];
 const valid=s=>s&&typeof s.id==='string'&&s.id.startsWith('spring_')&&
  Number.isFinite(s.x)&&Number.isFinite(s.y)&&s.rangeX>0&&s.rangeY>0;
 const dry=m=>!!m?.spring&&(!!m.spring.dry||m.spring.id==='spring_sunleaf'&&
  (!!p.story?.history?.alarm||p.story?.loss||['fire','ruins'].includes(m.storyId)));
 const near=s=>Math.abs(p.x-s.x)<=s.rangeX&&Math.abs(p.y-s.y)<=s.rangeY;
 const lesson=()=>p.story.id==='heal'&&p.story.status==='active'&&!p.story.count;
 const unlocked=s=>p.story.springs?.active?.[s.id]===true;
 function snapshot(){
  const m=current(),s=m?.spring;
  if(!valid(s)||!p.story)return null;
  return {id:s.id,mapId:m.storyId,x:s.x,y:s.y,state:dry(m)?'dry':owner===p&&place===m&&state||'idle',
   active:unlocked(s),near:near(s)};
 }
 function change(next,ms=0){
  if(state===next&&!ms)return;
  state=next;until=ms?performance.now()+ms:0;
  window.dispatchEvent(new CustomEvent('leaf:spring',{detail:snapshot()}));
 }
 function arrive(){
  owner=p;place=current();state=null;until=0;
  if(valid(place?.spring))tick();
 }
 function tick(){
  const m=current(),s=m?.spring;
  if(!valid(s)||!p.story)return;
  if(owner!==p||place!==m)return arrive();
  if(dry(m))return change('dry');
  if(until&&performance.now()<until)return;
  change(near(s)?'near':'idle');
 }
 function recover(){
  p.hp=maxHP();p.mp=maxMP();
  if(lesson())p.hp=Math.max(1,p.hp-1);
 }
 function interact(){
  const m=current(),s=m?.spring;
  if(!valid(s)||!p.story||!near(s)||!(p.hp>0)||dry(m)||window.leafLoading||
     Story.paused||menuOpen||typeof StoryTrial!=='undefined'&&StoryTrial.active())return false;
  if(s.id==='spring_caldeon'&&!p.story.journal?.windhaven?.cityIntro)return false;
  if(lesson()){msg('미아의 수업 중에는 물약을 직접 사용하세요.');return true}
  const first=!unlocked(s);
  if(!first&&p.hp>=maxHP()&&p.mp>=maxMP()){msg('이미 체력과 마나가 가득해요.');return true}
  const record=p.story.springs??={};
  const changed=!first&&record.last!==s.id;
  record.active??={};
  record.active[s.id]=true;record.last=s.id;
  if(s.id==='spring_windhaven')window.LeafChapter?.record('spring',s.id);
  recover();change(first?'activate':'heal',1200);
  save();hud();
  if(window.LeafChapterUI?.springNotice)window.LeafChapterUI.springNotice(first?'activate':'heal',changed);
  else msg(first?'생명의 샘을 활성화했어요. 체력과 마나를 회복했어요.':'체력과 마나를 회복했어요.');
  return true;
 }
 function land(kind){
  const m=current(),s=m?.spring;
  if(!valid(s)||dry(m)||!p.story||!['return','revive'].includes(kind))return false;
  if(kind==='revive'&&!unlocked(s))return false;
  Object.assign(p,{x:s.x,y:s.y,vx:0,vy:0});
  if(kind==='revive')recover();
  cam=cameraForPlayer();change(kind,1400);return true;
 }
 // Called after the engine restores HP. Keep its original entrance fallback.
 function finishRevive(){
  save();hud();
  if(window.LeafChapterUI?.springNotice)window.LeafChapterUI.springNotice('revive');
  else msg(current().name+' 생명의 샘에서 부활했어요.');
  return true;
 }
 function revive(){
  const a=p.story,m=current();
  if(m?.journey){
   const to=window.LeafRoads?.home(),town=MAPS[to];
   if(!town||town.reviveBlocked||m.reviveBlocked||dry(town)||!unlocked(town.spring)||
      typeof StoryTrial!=='undefined'&&StoryTrial.active())return false;
   if(to!==p.map)loadMap(to);
   if(p.map!==to||!land('revive'))return false;
   return finishRevive();
  }
  // The common chapter has already ended when the warrior arrives in the capital.
  if(m?.caldeon&&!p.job&&a?.springs?.last==='spring_caldeon'&&!m.reviveBlocked&&!a.raidEnd&&
     !(typeof StoryTrial!=='undefined'&&StoryTrial.active())){
   const city=Story.ids.caldeonCity,town=MAPS[city];
   if(!town?.spring||town.closed||town.reviveBlocked||dry(town)||!unlocked(town.spring))return false;
   if(p.map!==city)loadMap(city);
   return p.map===city&&land('revive')&&finishRevive();
  }
  if(!a?.springs?.last||!m?.storyId||p.job||a.status==='done'||m.reviveBlocked||a.raidEnd||a.huntTrip||
    ['trial','fire','ruins'].includes(m.storyId)||typeof StoryTrial!=='undefined'&&StoryTrial.active())return false;
  const to=MAPS.findIndex(v=>v?.storyId&&!v.closed&&!v.reviveBlocked&&valid(v.spring)&&
   v.spring.id===a.springs.last&&unlocked(v.spring)&&!dry(v));
  if(to<0)return false;
  if(to!==p.map){
   if(!MAPS[Story.destination()])return false;
   loadMap(to);
   if(p.map!==to)return false;
  }
  if(!land('revive'))return false;
  return finishRevive();
 }
 function draw(g){
  const s=current().spring;
  if(!valid(s)||!p.story||dry(current())||!near(s)||Story.paused)return;
  text(g,'생명의 샘 · '+(unlocked(s)?'회복':'활성화')+'  '+Story.control('talk'),s.x,s.y-(s.id==='spring_sunleaf'?318:s.id==='spring_caldeon'?234:185),16,'#b9fff7');
 }
 return Object.freeze({arrive,tick,interact,land,revive,dry,snapshot,draw});
})();
