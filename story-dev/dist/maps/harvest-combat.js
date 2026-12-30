'use strict';
// One simulation clock per creature. All animation poses and damage share the same cast.
window.LeafHarvestCombat=(()=>{
 const spec={};
 function define(id,name,level,index,size,height,half,move,reach,distance,apex=0){
  spec[id]={id,name,level,index,size,height,half,move,reach,distance,apex};
 }
 define('barleyMouse','보리쥐',15,0,89,55,27,'seed',59,0);
 define('plumpSparrow','통통참새',16,1,86,60,26,'fan',60,0);
 define('strawRaccoon','밀짚너구리',17,2,109,69,33,'roll',71,245);
 define('stoneGoat','돌뿔염소',18,3,124,76,40,'slam',83,154,122);
 define('chestnutHedgehog','밤송이고슴도치',19,4,99,57,32,'quills',63,0);
 define('maneBoar','숲갈기멧돼지',20,5,134,83,44,'rush',95,304);
 define('ram','쇠머리산양',20,0,128,81,40,'butt',82,233,32);
 define('beak','투구까마귀',21,1,94,70,30,'feather',66,0);
 define('rust','녹슨 창병',22,2,144,84,35,'lance',98,74);
 define('coil','톱니지네',22,3,119,58,36,'saw',73,182);
 define('hound','잿더미 사냥개',23,4,123,79,39,'pounce',76,208,90);
 define('pike','사슬기병',24,5,144,95,45,'flail',109,275);
 define('arden','문지기 아르덴',25,6,320,225,101,'gate',136,0);
 const clamp=(v,l,r)=>Math.max(l,Math.min(r,v));
 function setup(m){
  const def=spec[m.monsterId];
  m.harvest={def,cool:.75+m.seed*.16,turn:0,shots:[],cast:null};
  m.facing=-1;
 }
 function patrol(m,dt){
  const a=m.harvest,d=a.def,dx=p.x-m.x,near=Math.abs(p.y-m.base)<83&&Math.abs(dx)<430;
  if(a.cast)return;
  a.cool=Math.max(0,a.cool-dt);
  const special=(a.turn%2===1||Math.abs(dx)>d.reach+30);
  if(near&&a.cool===0&&(Math.abs(dx)<d.reach+35||special&&Math.abs(dx)<(d.distance?d.distance+d.reach:395))){
   a.cast={special,dir:Math.sign(dx)||-1,t:0,wind:special?.6:.31,span:special?.55:.24,origin:m.x};
   a.turn=special?0:1;
   return;
  }
  const ledge=m.base===574?null:MAPS[p.map].platforms.find(b=>b.y===m.base&&m.home>=b.x&&m.home<=b.x+b.w);
  const left=ledge?ledge.x+d.half+2:Math.max(360,m.home-250);
  const right=ledge?ledge.x+ledge.w-d.half-2:Math.min(MAPS[p.map].width-360,m.home+250);
  const aim=clamp(near?p.x:m.home+Math.sin(m.age*1.55+m.seed)*96,left,right);
  const speed=near?88:57;
  if(Math.abs(aim-m.x)>(near?d.half:6))m.x+=clamp(aim-m.x,-speed*dt,speed*dt);
 }
 function launch(m,a,c){
  const kind=a.def.move;
  const angles=kind==='fan'?[-.21,0,.21]:kind==='quills'?[-.46,-.23,0,.23,.46]:[0];
  const speed=kind==='feather'?455:kind==='quills'?313:360;
  for(const angle of angles)a.shots.push({x:m.x,y:m.y-41,vx:c.dir*speed*Math.cos(angle),vy:speed*Math.sin(angle),life:1.18});
 }
 function strike(m,dt){
  const a=m.harvest,d=a.def,c=a.cast;
  LeafHarvestAttacks.tick(m,dt);
  let hit=false;
  for(const shot of a.shots){
   shot.life-=dt;shot.x+=shot.vx*dt;shot.y+=shot.vy*dt;
   if(Math.abs(p.x-shot.x)<22&&p.y>shot.y-9&&p.y<shot.y+90){
    hit=true;shot.life=0;
    LeafHarvestAttacks.burst(m,shot.x,shot.y,Math.sign(shot.vx),62);
   }
  }
  if(a.shots.length)a.shots=a.shots.filter(s=>s.life>0);
  if(!c)return hit&&immune<=0;
  if(m.hurt>0||m.stun>0){
   a.cast=null;a.cool=.78;m.y=m.base;return hit&&immune<=0;
  }
  c.t+=dt;
  const u=clamp((c.t-c.wind)/c.span,0,1);
  if(c.t>=c.wind){
   if(!c.started){
    c.started=true;m.strikeFacing=c.dir;m.strikeEnd=time+c.span;
    if(c.special&&!d.distance)launch(m,a,c);
   }
   LeafHarvestAttacks.trigger(m,c,u);
   const leap=c.special?d.apex:0,travel=c.special?d.distance:Math.min(29,d.reach*.3);
   if(travel){
    const map=MAPS[p.map],b=map.platforms.find(b=>b.y===m.base&&m.home>=b.x&&m.home<=b.x+b.w);
    const l=b?b.x+d.half:300,r=b?b.x+b.w-d.half:map.width-300;
    m.x=clamp(c.origin+c.dir*travel*(1-(1-u)**2),l,r);
    m.y=m.base-Math.round(4*u*(1-u)*leap);
    const dx=(p.x-m.x)*c.dir,slam=d.move==='slam'&&c.special;
    const reach=c.special&&d.move==='lance'?145:c.special&&d.move==='flail'?151:d.reach;
    if(!c.hit&&(slam?u>.8&&Math.abs(dx)<133:dx>=-10&&dx<reach)&&p.y>=m.y-d.height&&p.y<m.y+62){
     hit=true;c.hit=true;
     LeafHarvestAttacks.burst(m,p.x,p.y-39,c.dir,c.special?89:58);
    }
   }
   if(u>=1){
    if(c.special&&d.move==='slam')for(const side of [-1,1])
     LeafHarvestAttacks.burst(m,m.x+side*64,m.base-39,side,129);
    a.cast=null;m.y=m.base;a.cool=c.special?1.62:1.02;
   }
  }
  return hit&&immune<=0;
 }
 function contact(m){
  const d=m.harvest.def;
  return m.hurt<=0&&m.stun<=0&&immune<=0&&Math.abs(m.x-p.x)<d.half+10&&p.y>m.y-d.height+6&&p.y<m.y+62;
 }
 function pose(m,t){
  if(m.ardenFX){const frame=LeafArdenFX.pose(m);if(frame!=null)return frame}
  const a=m.harvest,c=a.cast;
  if(!m.alive)return 13+clamp(Math.floor((1-m.death/m.fallTime)*3.8),0,2);
  if(m.hurt>.14)return 12;
  if(c)return (c.special?10:8)+(c.started?1:0);
  if(m.roadBoss&&m.zones)return 8;
  if(m.roadBoss&&m.duel){
   const s=m.duel,e=s.events.find(e=>e.at+e.duration+.24>=s.t&&s.t>=e.at-e.lead);
   if(e)return (s.slot===1?10:8)+(s.t>=e.at?1:0);
  }
  return (m.walking?4:0)+Math.floor(t*(m.walking?9:4)+m.seed)%4;
 }
 function chain(g,x,y,to,ty){
  const count=Math.ceil(Math.hypot(to-x,ty-y)/14);
  for(let i=0;i<count;i++){
   const px=Math.round(x+(to-x)*i/count),py=Math.round(y+(ty-y)*i/count),h=i%2?4:8;
   g.fillStyle='#1e1428';g.fillRect(px-10,py-h,20,2*h);
   g.fillStyle='#a096b2';g.fillRect(px-8,py-h+2,16,2*h-4);
   g.fillStyle='#503f5b';g.fillRect(px-5,py-2,10,5);
   g.fillStyle='#ffdda9';g.fillRect(px-7,py-h+2,7,2);
  }
 }
 function warning(g,c,e,x,l,r,progress,active){
  g.save();g.beginPath();g.rect(l,0,r-l,574);g.clip();
  if(e.kind==='wave'){
   chain(g,x-e.r,544,x+e.r,544);
  }else{
   const bottom=active?574:42+progress*135;
   for(let n=Math.floor(l/58)*58;n<=r+28;n+=58){
    g.fillStyle='#24172f';g.fillRect(n-10,0,20,bottom-21);
    g.fillStyle='#57445e';g.fillRect(n-6,0,12,bottom-23);
    g.fillStyle=active?'#ff955a':'#ac94c3';g.fillRect(n-6,0,3,bottom-23);
    for(let q=0;q<7;q++)g.fillRect(n-14+q*2,bottom-28+q*4,28-q*4,4);
   }
   g.fillStyle='#423449';g.fillRect(l,bottom-55,r-l,12);
   g.fillStyle='#bca28b';g.fillRect(l,bottom-55,r-l,3);
  }
  g.restore();
 }
 function draw(g,m,t){
  const a=m.harvest,d=a.def,c=a.cast,b=m.roadBoss,cell=b?320:144,s=d.size,im=LeafHarvestMaps.image(m.monsterId);
  if(!im.naturalWidth)return;
  g.save();g.imageSmoothingEnabled=false;
  const x=Math.round(m.x),y=Math.round(m.y),dir=m.ardenFX?.face||(c?.dir??(b?Math.sign(p.x-x)||-1:m.facing||-1));
  const f=pose(m,t),sx=(f%4)*cell,sy=Math.floor(f/4)*cell;
  if(m.ardenFX)LeafArdenFX.behind(g,m);
  if(!m.alive)g.globalAlpha=clamp(m.death/(m.fallTime*(m.ardenFX ? .16 : .29)),0,1);
  g.fillStyle='#21152972';g.beginPath();g.ellipse(x,m.base,d.half+6,6,0,0,Math.PI*2);g.fill();
  if(c&&!c.started){
   const range=c.special?d.distance||390:d.reach;
   g.fillStyle='#592d39';g.fillRect(x-3,y-d.height-26,7,17);
   g.fillStyle='#ffda62';g.fillRect(x-1,y-d.height-24,3,8);g.fillRect(x-1,y-d.height-14,3,3);
   g.fillStyle='#ffb656b9';g.fillRect(x,y-4,dir*range*c.t/c.wind,3);
  }
  if(b&&m.alive){
   const enraged=m.hp*2<=m.maxHP;
   if(!m.ardenFX)for(let k=0;k<(enraged?47:21);k++){
    const v=(t*.85+k*.117)%1;
    g.fillStyle=k%2?'#231029df':'#ac57ffbb';
    g.fillRect(x+Math.round(Math.sin(k*19+v*2)*(100+v*44)),y-12-Math.round(v*270),7,11);
   }
   if(m.duel?.slot===1){
    const e=m.duel.events.find(e=>m.duel.t>=e.at&&m.duel.t<=e.at+e.duration);
    if(e)chain(g,x,y-111,e.center+e.travel*(m.duel.t-e.at)/e.duration,544);
   }
  }
  if(c?.started&&c.special&&d.move==='flail')chain(g,x,y-63,x+dir*146,y-35);
  g.translate(x,y);g.scale(-dir,1);
  if(!b&&m.alive)g.globalAlpha*=globalThis.LeafGuild?.workAlpha?.(m,d.half)??1;
  const paint=()=>g.drawImage(im,sx,sy,cell,cell,-Math.round(s/2),-s+Math.round(3*s/cell),s,s);
  paint();
  if(f===12){g.globalCompositeOperation='lighter';g.globalAlpha=.49;paint()}
  g.restore();
  if(m.ardenFX)LeafArdenFX.front(g,m,dir);
  if(!b&&m.alive&&(c||a.shots.length||a.bursts?.length)){
   g.save();g.imageSmoothingEnabled=false;LeafHarvestAttacks.draw(g,m);g.restore();
  }
 }
 return {spec,setup,patrol,strike,contact,pose,draw,warning};
})();
