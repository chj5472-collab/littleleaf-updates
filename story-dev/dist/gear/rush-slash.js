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
 function paint(g,a,front){
  const r=a?.rush;
  if(!r||r.map!==p.map)return;
  const t=a.elapsed,travel=progress(t),fade=unit((finish-t)/.18);
  g.save();
  try{
   g.translate(p.x,p.y-54);g.scale(a.dir,1);
   g.globalCompositeOperation='lighter';
   if(t<start){
    if(front){
     const k=t/start;
     g.globalAlpha*=k;
     g.fillStyle='#ffda76';
     g.fillRect(-39,-4,64*k,2);g.fillRect(20,-20*k,2,40*k);
    }
    return;
   }
   const span=Math.min(reach,Math.abs(p.x-r.origin)),alpha=g.globalAlpha*fade;
   if(!front){
    // Narrow wake with a dark teal rim and staggered, tapering streaks.
    const tail=-span-26;
    g.globalCompositeOperation='source-over';g.globalAlpha=alpha*.66;
    g.fillStyle='#0b536c';g.beginPath();g.moveTo(tail,28);g.lineTo(12,-28);
    g.lineTo(32,41);g.lineTo(tail+33,46);g.closePath();g.fill();
    g.globalCompositeOperation='lighter';
    for(let i=0;i<12;i++){
     const y=(i*31%92)-43,x=tail*(.45+(i*13%19)/35);
     g.fillStyle=i%3?'#60d9f2':'#ffe092';g.globalAlpha=alpha*(.4+i%4*.15);
     g.beginPath();g.moveTo(x,y+12);g.lineTo(4,y);g.lineTo(9,y+2+i%4);g.fill();
    }
   }else{
    // The leading edge spans the same distance as the forward hit test.
    const lift=28*(1-travel);
    g.translate(0,lift);
    for(let i=0;i<3;i++){
     g.globalAlpha=alpha*[.36,.86,1][i];
     g.fillStyle=['#ff7c21','#ffc44b','#fffee1'][i];
     const width=[38,20,7][i];
     g.beginPath();g.moveTo(-80,56);
     g.bezierCurveTo(25,48,blade+54,-25,81,-112);
     g.bezierCurveTo(blade+42-width,-32,24-width,37,-80,56);g.fill();
    }
    g.globalAlpha=alpha;g.fillStyle='#fff2b4';
    for(let i=0;i<14;i++){
     const x=87-(i*47%130)*(t-start)*3,y=24-(i*31%103)*travel;
     g.fillRect(Math.round(x),Math.round(y),i%3+2,2);
    }
   }
  }finally{g.restore()}
 }
 return {advance,paint};
})();
