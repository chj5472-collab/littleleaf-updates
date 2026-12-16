function landingSight(g,x,y,clock,shot){
 const locked=shot>=0,k=locked?Math.min(1,shot/.16):0;
 const breathe=(1+Math.cos(clock*4))*.5,span=locked?41-9*k:45+3*breathe;
 const ink=locked?'#ffbc68':'#ff4b61';
 g.save();g.translate(x,y);g.lineJoin='round';
 // The projected footprint and four inward-facing points share a ground anchor.
 g.save();g.scale(1,.31);g.shadowColor=ink;g.shadowBlur=4;g.strokeStyle=ink;
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2;
  g.beginPath();g.arc(0,0,span,a+.13,a+1.42);g.lineWidth=2.6;g.stroke();
  g.save();g.rotate(a);g.fillStyle=ink;g.beginPath();g.moveTo(span-8,0);g.lineTo(span+3,-6);g.lineTo(span+3,6);g.closePath();g.fill();g.restore();
 }
 g.shadowBlur=0;g.lineWidth=1.2;g.strokeStyle='#ffba9c';g.beginPath();g.arc(0,0,span*.72,0,Math.PI*2);g.stroke();
 g.restore();
 const lift=locked?12:18+2*breathe;
 g.fillStyle='#582336';g.strokeStyle=ink;g.lineWidth=1.8;g.beginPath();
 g.moveTo(0,-lift-12);g.lineTo(6,-lift-4);g.lineTo(0,-lift+4);g.lineTo(-6,-lift-4);g.closePath();g.fill();g.stroke();
 g.fillStyle='#fff2cb';g.fillRect(-1.3,-lift-6,2.6,4);g.strokeStyle=ink;
 g.beginPath();g.moveTo(0,-lift+5);g.lineTo(0,-3);g.stroke();
 if(locked){g.globalAlpha=(1-shot)*.85;g.strokeStyle='#ffc99c';g.lineWidth=1.4;g.beginPath();g.ellipse(0,0,span+18*(1-shot),5+10*(1-shot),0,0,Math.PI*2);g.stroke()}
 g.fillStyle='#fff1b9';g.fillRect(-2,-2,4,4);g.restore()
}
function skyImpact(g,x,y,t,art){
 const ramp=v=>Math.max(0,Math.min(1,v)),fade=(a,b,v)=>{const k=ramp((v-a)/(b-a));return k*k*(3-2*k)};
 const expand=1-Math.exp(-t*7),end=1-fade(1.12,2,t);
 function light(cx,cy,rx,ry,stops){
  if(rx<.1||ry<.1)return;
  g.save();g.translate(cx,cy);g.scale(rx,ry);
  const grad=g.createRadialGradient(0,0,0,0,0,1);
  for(const [at,c] of stops)grad.addColorStop(at,c);
  g.fillStyle=grad;g.fillRect(-1,-1,2,2);g.restore();
 }
 g.save();g.translate(x,y);g.imageSmoothingEnabled=true;
 // Thin transparent pressure front. The hot core touches the ground plane.
 const dome=(1-Math.exp(-t*6))*202;
 g.save();g.scale(1,.69);g.beginPath();g.arc(0,0,Math.max(.1,dome),Math.PI,2*Math.PI);g.closePath();g.clip();
 const shell=g.createRadialGradient(0,0,0,0,0,Math.max(.1,dome));shell.addColorStop(0,'#b4eaff00');shell.addColorStop(.86,'#9bcff806');shell.addColorStop(.964,'#ccedff25');shell.addColorStop(.992,'#e2f6ffaa');shell.addColorStop(1,'#d1edff08');
 g.globalAlpha=fade(0,.075,t)*(1-fade(.21,.68,t));g.fillStyle=shell;g.fillRect(-dome,-dome,2*dome,dome);g.restore();
 g.globalAlpha=1-fade(.08,.46,t);
 light(0,-7,16+expand*66,17+expand*62,[[0,'#fffffc'],[.39,'#fff9cf'],[.61,'#ffd171'],[.77,'#ff8c34ba'],[1,'#ff7a1900']]);
 const waveRise=fade(.015,.58,t),column=fade(.02,.83,t);
 const width=405*(.08+.92*waveRise),height=405*art.height/art.width*(.045+.955*column)*(1+.16*fade(.76,1.68,t));
 g.save();g.globalAlpha=fade(.018,.135,t)*(1-fade(.88,1.76,t));g.imageSmoothingEnabled=true;
 // Keep the impact point fixed while the upper vapor lifts and shears.
 const base=.875;
 for(let sy=0;sy<art.height;sy+=2){
  const sh=Math.min(2,art.height-sy),v=sy/art.height,upper=Math.max(0,base-v);
  const dx=upper*Math.sin(v*10-t*8)*3*fade(.2,.82,t);
  const swell=1-.07*upper*(1-waveRise);
  g.drawImage(art,0,sy,art.width,sh,dx-width*swell/2,(v-base)*height,width*swell,sh*height/art.height+.16);
 }
 g.restore();
 const blue=fade(.76,1.35,t)*end*.43;
 g.globalAlpha=blue;
 // Broad vapor lobes share a central stem and drift apart as they cool.
 const spread=fade(.11,.82,t),lift=1-Math.exp(-Math.max(0,t-.09)*2.6);
 light(0,-16-lift*122,22+spread*64,16+spread*32,[[0,"#e6fafbf2"],[.65,"#c5edf3eb"],[1,"#77c8da00"]]);
 for(let i=0;i<21;i++){
  const a=i*2.39996,dist=Math.sqrt((i+.5)/21),side=Math.cos(a)*dist;
  const cx=side*(35+53*spread)+Math.sin(t*1.6+a)*6;
  const cy=-12-lift*131+Math.sin(a)*dist*(10+22*spread)-t*8;
  const radius=(20+13*(1-dist)+7*Math.sin(i*5.12))*(.3+.85*spread);
  light(cx,cy,radius*1.65,radius*1.28,[[0,'#dcf5f8a8'],[.38,'#cdeff79b'],[.72,'#81cddd68'],[1,'#659ab900']]);
 }
 for(let i=0;i<13;i++){
  const u=i/12,cy=-8-u*(18+lift*125);
  light(Math.sin(u*6+t)*8,cy,(31-10*Math.sin(u*Math.PI))*(.5+spread),18+16*spread,[[0,'#fffef5ef'],[.46,'#d8f6ffdf'],[.76,'#8edff2a0'],[1,'#53aec600']]);
 }
 light(0,-8,32+spread*156,10+spread*11,[[0,'#e5faff'],[.65,'#d3f2f6de'],[1,'#8abcca00']]);
 for(let i=0;i<16;i++){
  const side=i%2?1:-1,u=(Math.floor(i/2)+.5)/8;
  const cx=side*u*(27+154*spread),cy=-5-(1-u)*10+Math.sin(i*4+t)*4;
  light(cx,cy,(15+25*(1-u))*(.6+spread*.65),9+14*(1-u),[[0,'#ecf8f6a3'],[.52,'#cdebf093'],[.8,'#8acedd85'],[1,'#91cbd000']]);
 }
 g.globalAlpha=fade(.08,.24,t)*(1-fade(.32,.90,t));
 const wave=40+162*expand;g.strokeStyle='#def8ff';g.lineWidth=1.5;g.beginPath();g.ellipse(0,-7-lift*47,wave,10+spread*8,0,0,Math.PI*2);g.stroke();
 g.restore();
}

function skyAimX(x,dir){
 const low=dir>0?p.x+40:p.x-W*.9,high=dir>0?p.x+W*.9:p.x-40;
 return Math.max(8,Math.min(WORLD-8,Math.max(low,Math.min(high,x))));
}
function skyFloor(x){
 return platforms.reduce((y,b)=>x>=b.x&&x<=b.x+b.w?Math.min(y,b.y):y,GROUND);
}
function releaseSkyBomb(a){
 if(a.released)return;
 a.released=true;a.duration=.48;a.elapsed=0;
 shoot('arrow',a.dir,basicPower()*heavyPercent('skyBomb',a.rank)/100,{skyBomb:true,age:0,life:3,targetX:a.targetX,
  targetY:skyFloor(a.targetX),fieldOrigin:true,x:p.x+a.dir*31,y:p.y-124,vx:0,vy:0});
 leafSound.play('heavyArrow');
}
function advanceSkyBomb(r,dt){
 const before=r.age;r.age+=dt;r.life=3-r.age;
 if(before>=1||r.age<1)return;
 const radius=W*.253,height=radius*.96;
 for(const m of mobs){
  if(!m.alive)continue;
  const h=monsterHitHeight(m);
  const dx=Math.max(0,Math.abs(m.x-r.targetX)-monsterHitHalfWidth(m,h));
  const dy=Math.max(0,r.targetY-m.y,m.y-h-r.targetY);
  if(dx*dx/(radius*radius)+dy*dy/(height*height)<=1)
   damageMob(m,'skyBomb',r.dir,r.amount+(r.bombPower||0),0,false);
 }
 leafSound.play('bombBurst');
}
function drawSkyAim(a){
 const t=Math.min(1,a.elapsed/.65),angle=(8+64*t*t*(3-2*t))*Math.PI/180;
 const ox=p.x+a.dir*9,oy=p.y-79;
 ctx.save();ctx.beginPath();ctx.moveTo(ox,oy);
 ctx.lineTo(ox+a.dir*Math.cos(angle)*W,oy-Math.sin(angle)*W);
 ctx.strokeStyle='#ff32444a';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#ff5a62';ctx.lineWidth=1.4;ctx.stroke();
 const u=Math.min(1,a.elapsed/.58);
 landingSight(ctx,a.targetX,-30+(skyFloor(a.targetX)+30)*u*u*(3-2*u),a.elapsed,-1);
 ctx.restore();
}
function drawSkyBomb(r){
 const t=r.age,asset=id=>portraitLayer('sky-bomb-'+id,'heavy-archer');
 ctx.save();ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 if(t<1){
  landingSight(ctx,r.targetX,r.targetY,t,t);
  const up=t<.36,down=t>=.54;
  if(up||down){
   const q=(t-.54)/.46;
   const x=up?r.x+r.dir*t*350:r.targetX;
   const y=up?r.y-t*1260:-70+(r.targetY-61+70)*q*q;
   const h=up?89:122,w=up?19:28;
   ctx.translate(x,y);ctx.rotate(up?r.dir*.27:Math.PI);
   const trail=ctx.createLinearGradient(0,h*.32,0,h*1.25);
   trail.addColorStop(0,'#ffe2aaff');trail.addColorStop(1,'#ff743000');
   ctx.fillStyle=trail;ctx.fillRect(-1.5,h*.32,3,h*.93);
   const arrow=asset('arrow');if(arrow.naturalWidth)ctx.drawImage(arrow,-w/2,-h/2,w,h);
  }
 }else{
  const im=asset('impact');
  if(im.naturalWidth){ctx.translate(r.targetX,r.targetY);ctx.scale(W/800,W/800);skyImpact(ctx,0,0,t-1,im);}
 }
 ctx.restore();
}
