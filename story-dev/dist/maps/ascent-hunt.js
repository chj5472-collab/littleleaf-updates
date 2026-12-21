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
  ['blightGuard',120,9,15,.86,4,7,.46]
 ];
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let sheet,loaded;
 function image(k){
  if(loaded!==k){
   sheet=new Image();sheet.decoding='async';
   sheet.src='assets/story/ascent/'+rows[k][0]+'.webp';loaded=k;
  }
  return sheet;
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
    const n=b.y===574?5:z-a>=580?2:1;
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
  if(mobs.some(m=>m.site&&m.site.k===map.ascent))return;
  image(map.ascent);mobs=slots(map).map(create);
 }
 function respawn(){
  for(let i=0;i<mobs.length;i++){
   const m=mobs[i];
   if(!m.site||m.alive||m.t>0)continue;
   if(Math.abs(p.x-m.home)<112&&Math.abs(p.y-m.base)<90){m.t=.5;continue}
   mobs[i]=create(m.site);
  }
 }
 function defeat(m){
  if(m.alive||m.paid||!mobs.includes(m)||m.site.k!==MAPS[p.map].ascent)return;
  const [, , ,delay,chance,min,max,misc]=rows[m.site.k];
  m.paid=true;m.t=delay;m.death=fadeSeconds;m.knock=0;
  if(!p.story||m.source!=='story'||m.storyBoss)return;
  const coins=Math.random()<chance?min+Math.floor(Math.random()*(max-min+1)):0;
  const item=StoryLedger.fieldGear(p,activeCharacterSlot,MAPS[p.map].storyId);
  Story.scatter(m,{coins,item,miscChance:misc});
  window.LeafChapter.record('kill',m.monsterId,{mob:m});
  gainXP(window.LeafChapter.huntXP(MAPS[p.map].storyId));
  hud();
 }
 function strike(m,dt){
  // Advance the swing even on contact. Both hits share the engine's damage and immunity.
  if(!m.alive)return false;
  if(swingHit(m,dt))return true;
  return m.monsterId==='blightGuard'&&m.hurt<=0&&m.stun<=0&&immune<=0&&!Story.god&&
   Math.abs(m.x-p.x)<32&&Math.abs(m.y-p.y)<42;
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
  if(!art.naturalWidth||m.y+StoryCamera.lift()<-30||m.y+StoryCamera.lift()>H+150||Math.abs(m.x-StoryCamera.left()-W/2)>W/2+200)return;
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
