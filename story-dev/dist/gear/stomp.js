'use strict';
// Keep the native attack ID and slot even while borrowing the existing
// high-knee and heel-strike poses. No skybreaker leap or forward displacement.
window.LeafStomp=(()=>{
 const id='thunderStomp',reach=320,travel=.22,life=.52,cap=6;
 const pct=rank=>190+Math.round((rank-1)*160/9);
 if(!JOBS.fighter.skills.includes(id))JOBS.fighter.skills.push(id);
 JOB_SKILLS[id]={name:'진각파',icon:'story/stomp',min:22,max:10,mp:18,cd:5,type:'active',
  desc:r=>'발을 굴러 양쪽 320px까지 충격파를 보낸다. 최대 6마리, 각 1회 · 공격력 '+pct(r)+'%'};
 FIGHTER_TIMINGS[id]={duration:.62,impactAt:.26};
 installFirstRanks();
 function pose(a){
  const t=a.elapsed;
  // Same pose timeline for both sexes and all 3 second-job sprite sheets.
  const elapsed=t<.05?.01:t<.11?.06:t<.18?.15:t<.225?.25:t<.26?.38:t<.45?.60:.69;
  return {...a,kind:'skybreaker',elapsed,duration:.72};
 }
 function release(a,power){
  if(p.job!=='fighter'||p.hp<=0||p.level<22||!p.jobSkills[id])return;
  const f={kind:id,x:p.x,y:p.y,dir:a.dir,life,max:life,owner:p,map:p.map,
   elapsed:0,seen:new Set(),radius:0,amount:power*pct(p.jobSkills[id])/100};
  jobFX.push(f);
  leafSound.play('skybreakerLanding');
  fx('fighterJumpSand',p.x,p.y,a.dir,.27);
  advance(f,Math.max(0,a.elapsed-a.impactAt));
 }
 const valid=f=>p===f.owner&&p.map===f.map&&p.hp>0&&p.job==='fighter';
 function advance(f,dt){
  if(!valid(f)){f.life=0;return}
  const prev=f.radius,old=f.elapsed;
  f.elapsed+=dt;
  if(old>=travel||f.seen.size>=cap)return;
  // Sweep the whole interval even on a dropped frame. Hits cannot linger in
  // the wake. A monster standing over the center is hit by just one front.
  f.radius=Math.min(1,f.elapsed/travel)*reach;
  const targets=[];
  for(const m of mobs){
   if(!m.alive||m.dust||f.seen.has(m))continue;
   const d=Math.abs(m.x-f.x);
   if(d>f.radius||d<prev||m.y<f.y-76||m.y-monsterHitHeight(m)>f.y+6)continue;
   targets.push({m,d});
  }
  targets.sort((a,b)=>a.d-b.d);
  for(const {m} of targets){
   if(!valid(f)||f.seen.size>=cap)break;
   if(!m.alive)continue;
   const dir=Math.sign(m.x-f.x)||f.dir;
   if(!f.seen.size)leafSound.play('flashStepImpact');
   f.seen.add(m);
   fx('fighterDashContact',m.x,m.y-Math.min(48,monsterHitHeight(m)*.45),dir,.18);
   damageMob(m,id,dir,f.amount,0,false);
  }
 }
 // Render small, stepped, multi-tone crests at 2x. The leading pixel and
 // the collision front both use f.radius. Shale and sparks fall behind it.
 let layer;
 function draw(g,f){
  if(!valid(f))return;
  if(!layer){layer=document.createElement('canvas');layer.width=332;layer.height=100}
  const a=layer.getContext('2d'),t=f.elapsed,r=Math.round(f.radius/2);
  a.clearRect(0,0,332,100);
  const box=(x,y,w,h,c)=>{a.fillStyle=c;a.fillRect(Math.round(x),Math.round(y),w,h)};
  a.save();a.translate(166,85);
  for(const side of [-1,1]){
   a.save();a.scale(side,1);
   const seed=side===1?7:0;
   // A coiling pair of broken wakes, with short bright cuts at the boots.
   // Draw scan lines rather than smooth vector strokes.
   const front=Math.min(1,t/travel);
   const fade=Math.min(1,(life-t)/.2);
   for(let x=0;x<r;x++){
    const b=x+seed,age=t-x*travel/160,u=x/r,lead=1-u;
    const noise=(b*97%31)/31;
    const core=-Math.round(3+u*u*2+Math.sin(.15*b+t*18)*2);
    a.globalAlpha=Math.min(1,Math.max(0,1-age*3.5))*.84;
    const floor=Math.round(3+Math.sin(.19*b)*2);
    box(x,core-3,1,floor-core+2,'#036885');
    box(x,core-1,1,4,'#05c8bd');
    if(noise>.26)box(x,core,1,1,'#d3fff6');
    if((x+seed)%28<14)box(x,floor,1,1,'#ffb439');
    const bend=Math.sin(Math.PI*Math.pow(u,3));
    const thick=Math.round((5+3*Math.sin(15*u))*(.7+.3*noise)*bend*fade);
    const y=-Math.round(4+(bend*13+u*u*5)*front+noise*1.4);
    if(thick>0){
     a.globalAlpha=fade;
     box(x,y-thick-2,1,2*thick+5,'#065173');
     box(x,y-thick,1,2*thick+2,'#008ba8');
     box(x,y-thick,1,thick+1,'#00e5d6');
     box(x,y-thick,1,1+Math.floor(thick/3),'#f3ffe9');
    }
    if(u>.43&&u<.96){
     const k=(u-.43)/.53,h=Math.sin(Math.PI*k);
     const z=-Math.round(2+front*(18*k+11*h*h*h)+noise);
     if(h>.1){
      box(x,z,1,Math.ceil(4*h),'#008e92');
      box(x,z,1,Math.ceil(2*h),'#7ffff2');
     }
    }
    if(age<.22&&x<56){
     const z=-Math.floor((1-x/56)*(12+6*Math.cos(b*.26))*(1-age/.22));
     a.globalAlpha=(1-age/.22)*.96;
     box(x,z,1,2-z,'#ff7914');box(x,z+1,1,2-Math.ceil(z/2),'#ffe666');
     box(x,1+Math.floor(z/3),1,2,'#fffddd');
    }
   }
   for(let i=0;i<6;i++){
    const base=[8,32,63,79,110,138][i]+seed/2,age=t-base*travel/160;
    if(age<0||age>.26)continue;
    const u=age/.26,high=[23,36,18,32,43,23][i];
    a.globalAlpha=Math.min(1,3*(1-u));
    const h=Math.round(high*Math.sin(Math.PI*Math.pow(u,.65)));
    for(let y=0;y<h;y++){
     const k=y/h,x=base+(i%2?22:14)*k*k+5*k;
     if(x>=r)break;
     const width=Math.ceil((1-k)*(4+i%3)+Math.sin(k*8));
     if(width<1)continue;
     box(x-width-1,-y,width+1,1,'#0b5368');
     box(x-width,-y,width,1,'#00c0b7');
     box(x-width,-y,Math.ceil(width*.5),1,'#35f7dd');
     if(k>.35)box(x-width,-y,1,1,'#e4fff0');
    }
    const dust=fighterImage('sky-fx');
    if(i%2===1&&dust?.naturalWidth){
     const n=4+Math.min(7,Math.floor(8*u)),w=dust.naturalWidth/4,d=dust.naturalHeight/3;
     a.drawImage(dust,n%4*w,(n>>2)*d,w,d,base-21,-26,42,35);
    }
   }
   for(let i=0;i<42;i++){
    const start=(i*19+seed)%151,u=(t-start*2/reach*travel)/(.18+(i%5)*.036);
    if(u<0||u>1)continue;
    const x=Math.min(160,start+u*(8+i%20)),y=-4-4*u*(1-u)*(8+i*13%42);
    a.globalAlpha=Math.min(1,1.4-u*u);
    if(i%4===0){
     box(x-2,y,4,3,'#392e39');box(x-1,y,3,2,'#ae7558');box(x,y,2,1,'#ffe29e');
    }else{
     box(x,y,2,3,i%3?'#ffb126':'#33fff4');box(x+1,y-1,1,2,'#ffffcf');
    }
   }
   a.restore();
  }
  a.restore();
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(layer,Math.round(f.x)-332,Math.round(f.y)-170,664,200);g.restore();
 }
 return Object.freeze({pose,release,advance,draw});
})();
