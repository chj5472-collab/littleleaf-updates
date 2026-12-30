'use strict';
// First job only. The native spin still owns the sword poses, sounds and both damage rolls.
window.LeafTwinMoon=(()=>{
 const skill=JOB_SKILLS.earthQuake,originalDescription=skill.desc;
 // The shared description already translates 10-rank and legacy skill
 // levels. Change only the flavor text, keeping damage and stun identical.
 skill.desc=rank=>{
  const text=originalDescription(rank);
  return p?.job==='warrior'&&!p.secondJob?
   text.replace('주변의 적을 두 번 베기','푸른 달과 금빛 달의 검기가 회오리쳐 주변을 두 번 벤다'):text;
 };
 const hits=new WeakMap();
 function active(hero,pose){
  return hero?.job==='warrior'&&!hero.secondJob&&pose?.kind==='earthQuake'&&!!pose.spinWeapon;
 }
 // Keep contact points in world space. Never retain a mob, change its state or roll damage here.
 function contact(pose,final,x,y){
  let list=hits.get(pose);
  if(!list){list=[];hits.set(pose,list)}
  const index=final?1:0;
  const pass=list[index]??={time:pose.elapsed,points:[]};
  const first=pass.points.length===0;
  if(pass.points.length<12&&!pass.points.some(pt=>Math.abs(pt.x-x)<16&&Math.abs(pt.y-y)<16))
   pass.points.push({x,y});
  return first;
 }
 // Preload once, never resample a cel, and let the two real hit clocks drive the surge.
 let atlas;
 function prepare(){
  if(!atlas&&typeof Image!=='undefined'){
   atlas=new Image();
   atlas.src='gear/twin-moon-vortex.png';
  }
  return atlas;
 }
 function frameAt(t,frames){
  const first=frames[7],last=frames[14];
  if(t<first-.54||t>=last+.48)return -1;
  if(t<first)return Math.min(8,Math.floor((t-first+.54)*9/.54+1e-7));
  if(t<last)return 9+Math.min(6,Math.floor((t-first)*7/(last-first)+1e-7));
  return 16+Math.min(7,Math.floor((t-last)*8/.48+1e-7));
 }
 // Draw short pixel sparks at the world coordinates of enemies the combat system actually hit.
 const blue=['#214bfe','#14deff','#ebffff'],gold=['#fa4a0c','#ffce25','#fffee0'];
 function flashes(g,pose){
  const list=hits.get(pose);
  if(!list)return;
  for(let pass=0;pass<2;pass++){
   const batch=list[pass];if(!batch)continue;
   const age=Math.floor((pose.elapsed-batch.time)*24);
   if(age<0||age>4)continue;
   const c=pass?gold:blue;
   for(const pt of batch.points){
    g.save();g.translate(Math.round(pt.x),Math.round(pt.y));g.scale(pose.dir,1);
    for(let axis=-1;axis<=1;axis+=2){
     for(let i=0;i<9-age;i++){
      const x=(i+age*2)*3*axis,y=(pass?x:-x);
      const d=2+Math.floor((9-i)/3);
      g.fillStyle=c[0];g.fillRect(x-d,y-d,2*d,2*d);
      g.fillStyle=c[i<6?2:1];g.fillRect(x-1,y-1,3,3);
      if(pass&&i<6){g.fillStyle=blue[1];g.fillRect(x-2,-y-2,4,4)}
     }
    }
    if(age<3){
     const r=18-5*age;
     g.fillStyle=c[1];g.fillRect(-r,-2,2*r,4);g.fillRect(-2,-r,4,2*r);
     g.fillStyle=c[2];g.fillRect(-4,-4,8,8);
    }
    g.restore();
   }
  }
 }
 function draw(g,hero,pose,back,frames,reach,left,top,w,h){
  if(hero.x<left-248||hero.x>left+w+248||hero.y<top-188||hero.y>top+h+362)return;
  const k=frameAt(pose.elapsed,frames);
  if(k<0)return;
  const sheet=prepare();
  if(sheet?.naturalWidth===2400){
   const offset=back?0:282,height=back?282:118;
   g.save();g.imageSmoothingEnabled=false;
   g.translate(Math.round(hero.x),Math.round(hero.y));
   g.scale(pose.dir*reach.side/160,(reach.up+reach.down)/320);
   g.drawImage(sheet,k%6*400,Math.floor(k/6)*400+offset,400,height,-200,-300+offset,400,height);
   g.restore();
  }
  if(!back)flashes(g,pose);
 }
 return Object.freeze({active,contact,draw,prepare,frameAt});
})();
