'use strict';
// Keep the learned rank, slot bindings, equipment bonuses and cooldown key.
window.LeafRushSlash=(()=>{
 const skill=JOB_SKILLS.megaSlash,reach=260,blade=105,start=.08,end=.28,finish=.46;
 const percent=rank=>200+40*rank;
 skill.name='돌진 베기';
 skill.desc=rank=>'전방으로 돌진하며 경로와 검끝의 적을 한 번씩 벤다 · 공격력 '+percent(rank)+'%';
 const unit=t=>Math.max(0,Math.min(1,t));
 const progress=t=>1-(1-unit((t-start)/(end-start)))**2;
 function advance(a,previous,stuck){
  if(!a.rush){
   // The renderer still uses each weapon's own sheet. Only its local clock
   // advances through the old charge frames. Disable the old attack and cues.
   const pose={...a},impact=a.impactAt;
   a.rush={pose,impact,hit:new Set(),origin:p.x,map:p.map};
   a.greatswordMega=a.shieldMega=a.dualMega=false;
   a.hit=true;a.duration=finish;
  }
  const r=a.rush,t=a.elapsed;
  if(p.map!==r.map||p.hp<=0){a.duration=0;return}
  r.pose.elapsed=t<.14?r.impact*t/.14:r.impact+(r.pose.duration-r.impact)*unit((t-.14)/(finish-.14));
  if(t<start||previous>=end)return;
  if(previous<start){
   leafSound.play('greatswordSwing');
   r.damage=(a.soulPower??basicPower())*percent(p.jobSkills.megaSlash)/100;
  }
  const from=p.x,dir=a.dir;
  if(!stuck)p.x=Math.max(35,Math.min(WORLD-35,from+dir*reach*(progress(t)-progress(previous))));
  // Sweep the whole step so a long frame cannot skip an enemy.
  for(const m of mobs){
   if(!m.alive||r.hit.has(m)||Math.abs(m.y-p.y)>=120||
      (m.x-from)*dir< -18||(m.x-p.x)*dir>blade)continue;
   const first=!r.hit.size;
   r.hit.add(m);
   damageMob(m,a.kind,dir,r.damage,0,first);
   if(action!==a||p.map!==r.map)break;
  }
 }
 let atlas;
 function image(){
  if(!atlas){atlas=new Image();atlas.src='gear/rush-slash.png'}
  return atlas;
 }
 const fire=['#cf4214','#ff8313','#ffcb22','#fff17a','#fffedf'];
 function paint(g,a,front){
  const r=a?.rush;
  if(!r||r.map!==p.map)return;
  const t=a.elapsed,frame=Math.min(23,Math.floor(t*24/finish));
  g.save();
  try{
   g.translate(Math.round(p.x),Math.round(p.y)-54);g.scale(a.dir,1);
   g.imageSmoothingEnabled=false;
   if(front){
    const sheet=image();
    if(sheet.naturalWidth)g.drawImage(sheet,frame%6*256,Math.floor(frame/6)*208,256,208,-118,-138,256,208);
    return;
   }
   // Loose flame fragments stay behind the boots, clipped to actual travel.
   const span=Math.min(reach,Math.abs(p.x-r.origin)),heat=unit((finish-t)/.19);
   if(span<2)return;
   for(let i=0;i<39;i++){
    const age=((i*37+frame*4)%101)/101;
    const length=Math.round((1-age)*heat*(i%4===0?65:29));
    const x=-Math.round(span*age),y=Math.round(46-(i*23%61)*(1-age*.35)-age*age*34);
    for(let k=0;k<length&&k<span+x;k+=3){
     const h=Math.ceil((1-k/length)*(i%4===0?6:3));
     g.fillStyle=fire[Math.min(4,Math.floor(5*(1-k/length)))];
     g.fillRect(x-k,y+Math.floor(k*(i%2?.1:-.08)),3,h);
    }
   }
  }finally{g.restore()}
 }
 return {advance,paint,image};
})();
