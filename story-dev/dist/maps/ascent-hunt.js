'use strict';
const AscentHunt=(()=>{
 // Match the crystal forest shatter timing, independently of the respawn clock.
 const fadeSeconds=.58;
 // Species, HP, contact damage, respawn seconds, coin chance and range,
 // material chance. Equipment weights are shared with the codex.
 const rows=[
  ['dewOtter',76,6,12,.80,3,5,.40],
  ['mapleFawn',88,7,13,.82,3,6,.42],
  ['thornBoar',102,8,14,.84,4,6,.44],
  ['blightGuard',120,9,15,.86,4,7,.46],
  ['cloverRabbit',128,9,15,.86,4,7,.48],
  ['puffRabbit',142,10,16,.86,4,7,.50],
  ['dewFrog',158,11,16,.86,5,8,.50],
  ['poppyFox',176,12,17,.87,5,9,.50],
  ['barleyPheasant',196,13,18,.88,6,10,.50]
 ];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 const sheets=[];
 function image(k){
  if(!sheets[k]){
   const sheet=sheets[k]=new Image();sheet.decoding='async';
   sheet.src='assets/story/ascent/'+rows[k][0]+'.webp';
  }
  return sheets[k];
 }
 function slots(map){
  const out=[],ropes=map.traversal.climbs;
  // Give every patrol its own segment. Cut out both ends of each rope.
  for(const b of [{x:400,w:map.width-800,y:574},...map.platforms]){
   let spans=[[b.x+68,b.x+b.w-68]];
   for(const r of ropes)if(r.top===b.y||r.bottom===b.y)
    spans=spans.flatMap(([l,h])=>[[l,Math.min(h,r.x-92)],[Math.max(l,r.x+92),h]]);
   for(const [a,z] of spans){
    if(z-a<86)continue;
    const n=b.y===574?(map.rabbit||map.prairie?Math.max(1,Math.floor((z-a)/450)):5):z-a>=580?2:1;
    for(let i=0;i<n;i++){
     const l=a+(z-a)*i/n+(i?56:0),h=a+(z-a)*(i+1)/n-(i<n-1?56:0);
     out.push({l,h,x:(l+h)/2,y:b.y,k:map.ascent});
    }
   }
  }
  return out;
 }
 function create(site){
  const {x,y,k}=site,[monsterId,hp,touch]=rows[k];
  return Object.assign(spawn(x,y),{site,monsterId,hp,maxHP:hp,touch,xp:0,level:7+k,storyMob:true,
   source:'story',cool:1+Math.random(),facing:Math.random()<.5?-1:1});
 }
 function populate(map){
  if(mobs.some(m=>m.site?.last))return;
  if(mobs.some(m=>m.site&&m.site.k===map.ascent))return;
  image(map.ascent);mobs=slots(map).map(create);
 }
 function respawn(){
  for(let i=0;i<mobs.length;i++){
   const m=mobs[i];
   if(!m.site||m.site.last||m.alive||m.t>0)continue;
   if(Math.abs(p.x-m.home)<112&&Math.abs(p.y-m.base)<90){m.t=.5;continue}
   mobs[i]=create(m.site);
  }
 }
 function defeat(m){
  if(m.alive||m.paid||!mobs.includes(m)||(!m.site.last&&m.site.k!==MAPS[p.map].ascent))return;
  const [, , ,delay,chance,min,max,misc]=rows[m.site.k];
  m.paid=true;m.t=delay;m.death=m.site.k>=4?.8:fadeSeconds;m.knock=0;
  if(!p.story||m.source!=='story'||m.storyBoss)return;
  const coins=Math.random()<chance?min+Math.floor(Math.random()*(max-min+1)):0;
  if(m.level>10){
   const first=StoryLedger.eastRoadGear(p,activeCharacterSlot,m.monsterId);
   if(m.level===15)first.push(...(window.LeafFirstJob?.roll?.(p,activeCharacterSlot,MAPS[p.map],m)||[]));
   Story.scatter(m,{coins,first,miscChance:misc});
  }else{
   const item=StoryLedger.fieldGear(p,activeCharacterSlot,MAPS[p.map].storyId);
   Story.scatter(m,{coins,item,miscChance:misc});
  }
  window.LeafChapter.record('kill',m.monsterId,{mob:m});
  const earned=window.LeafChapter.fieldXP?.(m.level)??(m.site.k>=4?Math.max(1,Math.round(xpToNextLevel(m.level)*.45/(5*m.level+5))):window.LeafChapter.huntXP(MAPS[p.map].storyId));
  // Keep the camp, class training and same-level fractional ledger intact.
  // Apply the same five-level gap as Boriyeoul when revisiting the east road.
  const oldField=p.job&&p.level>=15&&m.site.k>=4&&!m.site.last&&p.level>m.level+4;
  gainXP(oldField?Math.max(1,Math.round(earned*.1)):earned);
  hud();
 }
 function strike(m,dt){
  // Advance the swing even on contact. Both hits share the engine's damage and immunity.
  if(!m.alive)return false;
  if(m.site.k>=6)return BarleyHunt.strike(m,dt);
  if(m.site.k>=4)return rabbitStrike(m,dt);
  if(swingHit(m,dt))return true;
  if(m.swing)return false; // One damage event per windup and swing, even in contact.
  return m.hurt<=0&&m.stun<=0&&immune<=0&&!Story.god&&
   Math.abs(m.x-p.x)<32&&Math.abs(m.y-p.y)<42;
 }
 // Rabbit motion
 // Keep the collision origin on the actual arc. Stagger breaks either attack.
 function rabbitStrike(m,dt){
  const {l,h,k}=m.site,puff=k===5;
  m.x=clamp(m.x,l,h);m.cool-=dt;
  if(m.hurt>0||m.stun>0||(!m.swing&&m.y<m.base)){
   m.swing=null;m.y=Math.min(m.base,m.y+dt*500);m.cool=Math.max(.45,m.cool);return false;
  }
  const dx=p.x-m.x,dy=Math.abs(p.y-m.base);
  if(!m.swing&&m.cool<=0&&Math.abs(dx)<(puff?225:190)&&dy<48){
   m.swing={x:m.x,to:clamp(p.x,l,h),dir:Math.sign(dx)||m.facing||1,t:0,leg:0};
  }
  const a=m.swing,canHit=immune<=0&&!Story.god;
  if(!a)return canHit&&Math.abs(dx)<32&&dy<42;
  a.t+=dt;m.facing=a.dir;m.x=a.x;
  if(a.t>=(puff?1.44:1.18)){
   m.x=a.to;m.y=m.base;m.swing=null;m.cool=2+Math.random()*.6;return false;
  }
  if(!puff){
   const u=clamp((a.t-.33)/.48,0,1);
   m.x=a.x+(a.to-a.x)*u;m.y=m.base-440*u*(1-u);
   if(u===1&&!a.leg){
    a.leg=1;window.AscentSound?.play(m,0);
    return canHit&&Math.abs(p.x-m.x)<=76&&dy<40;
   }
   return false;
  }
  // Re-aim once between bursts, never track a dodging player mid-dash.
  const leg=a.t>=.92?2:a.t>=.36?1:0;
  if(!leg)return false;
  if(a.leg!==leg){
   a.x=leg===2?a.to:a.x;
   a.dir=Math.sign(p.x-a.x)||-a.dir;
   a.to=clamp(a.x+a.dir*192,l,h);a.leg=leg;a.hit=false;
   window.AscentSound?.play(m,0);
  }
  const u=clamp((a.t-(leg===1?.36:.92))/.25,0,1);
  m.facing=a.dir;m.x=a.x+(a.to-a.x)*u;
  if(u<1&&!a.hit&&canHit&&dy<43&&Math.abs(p.x-m.x)<44){a.hit=true;return true}
  return false;
 }
 // Small pixel stamps for clover leaves and windborne seeds.
 const stamps=[
  ['011011','1221221','1232321','012221','00121','0001'],
  ['00303','030303','00333','0002','002','01'],
  ['002','003','23332','003','002']
 ];
 function mote(g,puff,i,x,y){
  const mask=stamps[i%3===0?2:puff?1:0];
  g.save();g.translate(Math.round(x),Math.round(y));if(i%2)g.scale(-1,1);
  for(let j=0;j<mask.length;j++)for(let n=0;n<mask[j].length;n++){
   const c=+mask[j][n];if(!c)continue;
   g.fillStyle=c===3?'#fffdeb':c===2?(puff?'#ffda78':'#b9ee46'):(puff?'#b26a36':'#32732f');
   g.fillRect(2*n-6,2*j-6,2,2);
  }
  g.restore();
 }
 function drawRabbit(g,m,time,art){
  const puff=m.site.k===5,a=m.swing,t=a?.t||0,dead=!m.alive;
  const fade=dead?clamp(1-m.death/.8,0,1):0,hurt=!dead&&m.hurt>0;
  const phase=(time+m.seed),dash=puff&&((t>=.36&&t<.61)||(t>=.92&&t<1.17));
  const step=Math.floor(phase*10)%4;
  const frame=dead?(fade<.16?13:fade<.4?14:15):hurt?(m.hurt>.18?12:13):
   a?(puff?(dash?10:t<.17?8:t<.36||t>=.76&&t<.92?9:11):t<.33?8:t<.57?9:t<.81?10:11):
   m.walking?4+step:[0,1,3,1,0,1,2,3][Math.floor(phase*5)%8];
  const hop=frame>=4&&frame<=7?[0,6,10,3][step]:0;
  g.save();g.translate(Math.round(m.x),Math.round(m.y));
  g.scale(-(a?.dir||m.facing||1)/fieldArtScale.monster,1/fieldArtScale.monster);
  g.imageSmoothingEnabled=false;
  if(dead)g.translate(0,Math.round((m.base-m.y)*Math.min(1,fade*3)));
  const sprite=x=>g.drawImage(art,112*(frame%4),104*Math.floor(frame/4),112,104,x-56,-100-hop,112,104);
  if(m.site.last&&!dead&&!hurt){
   const drift=4+3*Math.sin(time*3.6);
   g.save();g.globalAlpha*=.18;sprite(-drift);sprite(drift);g.restore();
  }
  if(dash&&!dead&&!hurt){
   g.save();g.globalAlpha*=.21;sprite(26);g.globalAlpha*=.5;sprite(48);g.restore();
   for(let i=0;i<7;i++)mote(g,true,i,36+(i*17+t*246)%74,-9-i*7);
  }
  g.save();g.globalAlpha*=dead?Math.min(1,(1-fade)*2.3):(globalThis.LeafGuild?.workAlpha?.(m,36)??1);
  sprite(0);g.restore();
  if(dead||hurt||(!puff&&a)){
   const slam=!dead&&!hurt&&t>=.81;
   const u=dead?fade:hurt?clamp(1-m.hurt/.32,0,1):slam?(t-.81)/.37:t/.81;
   g.globalAlpha*=Math.min(1,3*(1-u));
   for(let i=0;i<(dead?18:hurt?7:12);i++){
    const side=i%2?1:-1,s=i*7%11;
    const x=side*(slam?24+u*58+s:10+(s+4)*u*6);
    const y=slam?-5-(12+s*3)*4*u*(1-u):dead?-24-(60+s*8)*u+50*u*u:
     hurt?-39+(s-5)*9*u:-8-(s*7+16*u);
    mote(g,puff,i,x,y);
   }
  }
  g.restore();
 }
 function swingHit(m,dt){
  const {l,h,k}=m.site;
  m.x=clamp(m.x,l,h);m.cool-=dt;
  if(m.hurt>0||m.stun>0){m.swing=null;m.cool=Math.max(.45,m.cool);return false}
  const dx=p.x-m.x;
  if(!m.swing&&m.cool<=0&&Math.abs(dx)<[208,233,155,150][k]&&Math.abs(p.y-m.base)<48){
   m.swing={x:m.x,dir:Math.sign(dx)||m.facing||1,t:0,hit:false};
  }
  const a=m.swing;
  if(!a)return false;
  a.t+=dt;m.facing=a.dir;
  if(a.t>=2){m.swing=null;m.cool=1.1+.25*k+Math.random()*.6;return false}
  const f=Math.floor(a.t*24),u=clamp((f-16)/22,0,1);
  if(!a.sounded&&f>=(k<2?16:17)){a.sounded=true;window.AscentSound?.play(m,0)}
  m.x=clamp(a.x+(k<2?a.dir*[165,190][k]*u*u*(3-2*u):0),l,h);
  if(f<16||f>=38||a.hit||immune>0||Story.god)return false;
  const x=(p.x-m.x)*a.dir,y=p.y-m.y,t=(f-17)/20;
  // Sheet space is twice the packed size. Render at 0.9 world units per source pixel.
  let hit=k<2&&x>=-34&&x<=(k?78:55)&&y>=-47&&y<=49;
  if(k===2&&f>=17&&Math.abs(x-(-20+186*t)*.9)<23){
   hit=[-1,0,1].some(j=>{const v=(-86-35*Math.sin(Math.PI*t)+t*(42+j*29))*.9;return v>=y-72&&v<=y+5});
  }
  if(k===3&&f>=17)hit=x>=Math.max(-12,(51+113*t-77)*.9)&&x<=(51+113*t+27)*.9&&y>=-40&&y<=30;
  if(hit)a.hit=true;
  return hit;
 }
 function draw(g,m,time){
  const k=m.site.k,art=image(k);
  if(k>=6)return BarleyHunt.draw(g,m,time,art);
  if(!art.naturalWidth||m.y+StoryCamera.lift()<-30||m.y+StoryCamera.lift()>H+150||Math.abs(m.x-StoryCamera.left()-W/2)>W/2+200)return;
  if(k>=4)return drawRabbit(g,m,time,art);
  const fade=m.alive?0:clamp(1-m.death/fadeSeconds,0,1);
  const frame=!m.alive?108+Math.min(35,Math.floor(fade*36)):
   m.hurt>0?96+clamp(Math.floor((.32-m.hurt)*37.5),0,11):
   m.swing?48+Math.floor(m.swing.t*24):m.walking?36+Math.floor((time+m.seed)*17)%12:Math.floor((time+m.seed)*24)%36;
  g.save();
  if(!m.alive)g.globalAlpha*=Math.min(1,(1-fade)*3.4);
  g.translate(Math.round(m.x),m.y);g.scale((m.swing?.dir||m.facing||1)*1.8/fieldArtScale.monster,1.8/fieldArtScale.monster);
  g.imageSmoothingEnabled=false;g.drawImage(art,frame%10*160,Math.floor(frame/10)*96,160,96,-64,-80,160,96);g.restore();
 }
 return Object.freeze({slots,create,populate,respawn,defeat,strike,draw,image});
})();
