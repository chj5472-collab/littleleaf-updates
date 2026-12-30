'use strict';
// The ordinary field and the choice panel share the same props. Reuse the
// native 104 px clues; the memory frame and flight cues are drawn at game scale.
window.LeafReunionArt=(()=>{
 const source={
  stillwater:{수반:310,'뒤집힌 이름':608,노랫물결:9},
  wordfall:{'곶감 한쪽':8,봉투:305,답장:12},
  unbound:{'창문 고리':203,풀솥:205,'나무 실패':106,'창문 빗장':207},
  vowelspring:{'물가의 신발':600,징검돌:408,'작은 손':508,'물가의 등불':0},
  pinewatch:{새떼:209,솔가지:212,'뿔의 고리':203},
  reedveil:{'젖은 기록':604,'그물 매듭':210,'작은 새':204},
  saltflight:{낙찰표:115,멈춤쇠:207,'등대 덮개':311,회전축:201,'구매 명단':214},
  nightpine:{조준경:11,'흰 깃발':309,'함포 조준선':300,'검은 돛줄':312},
  emberstep:{'재 더미':406,'무간의 손목':500,'숨 자국':403},
  tidebreak:{북채:511,'흰 물결':410,'물가의 돌':412},
  cinderpit:{'종 줄':1,울림통:512,결승선:309,'앞줄 방석':514,'아이의 편지':211},
  openhand:{북가죽:512,'북채 고리':511,출석부:513,'빈 방석':514,'나란한 신발':600},
  dawnwall:{'빗장 사슬':605,'도르래 추':506,'빈 수레':409,'녹슨 열쇠':606}
 };
 const pages=new Map();
 function page(i){
  if(!pages.has(i)){
   const atlas=new Image();atlas.decoding='async';atlas.src='assets/story/ranges/clues'+i+'.webp';
   pages.set(i,atlas);
  }
  return pages.get(i);
 }
 function images(key){
  return [...new Set(Object.values(source[key]||{}).map(n=>page(Math.floor(n/100))))];
 }
 function icon(g,code,x,y,w){
  if(code==null)return;
  const a=page(Math.floor(code/100)),cell=code%100;
  if(a.naturalWidth)g.drawImage(a,cell%4*104,(cell>>2)*104,104,104,Math.round(x-w/2),Math.round(y-w/2),w,w);
 }
 function star(g,x,y,n,color){
  g.fillStyle=color;g.fillRect(x-n,y-1,n*2+1,3);g.fillRect(x-1,y-n,3,n*2+1);
 }
 function card(g,key,boss){
  if(!source[key])return;
  g.save();
  if(boss?.naturalWidth){
   g.translate(230,37);g.scale(-1,1);g.drawImage(boss,672,0,192,172,0,0,240,215);g.restore();g.save();
  }
  const icons=Object.values(source[key]);
  icon(g,icons[0],307,156,112);
  for(let i=0;i<7;i++)star(g,303+Math.round(Math.cos(i*2.7)*76),153+Math.round(Math.sin(i*2.7)*83),i%4+2,i%2?'#ffde80':'#ffffdb');
  g.restore();
 }
 // Keep the activity's passing direction visible even with the guide hidden.
 function arrow(g,x,y,d,alpha){
  g.globalAlpha=alpha;
  for(let j=0;j<2;j++)for(let i=0;i<5;i++){
   const l=x+(d==='up'?i*3-6:d*(6-Math.abs(2-i)*3)),top=y+(d==='up'?Math.abs(i-2)*3-3:i*3-6);
   g.fillStyle=j?'#fff0a1':'#442128';g.fillRect(l-3+j,top-3+j,7-j*2,7-j*2);
  }
 }
 function draw(g,f,tag){
  const burst=LeafReunion.burst(),t=time;
  if(burst){
   const age=Math.min(1,(t-burst.when)/.65);g.save();g.globalAlpha=1-age;
   for(let i=0;i<17;i++){
    const a=i*Math.PI*2/17,d=20+(30+12*(i%4))*age;
    star(g,Math.round(burst.x+d*Math.cos(a)),Math.round(burst.y+d*Math.sin(a)-age*35),i%3+2,i%2?'#fefbb1':'#a5ffda');
   }
   g.restore();
  }
  if(f.phase!=='action'){
   const guide=typeof document==='undefined'?null:document.getElementById('leaf-guide');
   if(!guide||guide.hidden)tag(g,p.x,Math.min(p.y-184,GROUND-189),Story.control('talk')+' · '+f.tip,'#ffedb3');
   return;
  }
  const x=f.cx,y=f.cy-(f.action==='jump'?38:0),passing=f.action==='cross'||f.action==='back';
  const color=f.open?'#ffe784':'#a7b3c4',code=source[f.key]?.[f.object];
  const swing=Math.round(Math.sin(t*3)*3);
  g.save();g.imageSmoothingEnabled=false;
  const light=g.createRadialGradient(x,y,0,x,y,65);
  light.addColorStop(0,f.open?'#ffce669f':'#ceccff51');light.addColorStop(1,'#4e401f00');
  g.fillStyle=light;g.fillRect(x-65,y-65,130,130);
  g.fillStyle='#120b1c90';g.beginPath();g.ellipse(x,GROUND-2,38,6,0,0,Math.PI*2);g.fill();
  g.fillStyle=color;g.fillRect(x-35,GROUND-6,70,2);
  g.globalAlpha=f.open?1:.55;icon(g,code,x,y+swing,72);
  for(let i=0;i<8;i++){
   const a=Math.PI*i/4+t*.61,dx=Math.round(Math.cos(a)*47),dy=Math.round(Math.sin(a)*46);
   star(g,x+dx,y+dy,f.open&&i%2?4:2,i%2?color:'#ffffd9');
  }
  g.globalAlpha=1;
  if(passing){
   for(let i=-3;i<=3;i++)arrow(g,x+i*26,GROUND-15,f.action==='cross'?1:-1,.65+.35*Math.cos(i+(f.action==='cross'?-1:1)*t*6));
  }else if(f.action==='jump'||f.high){
   for(let k=0;k<2;k++)arrow(g,x,y+46+18*k+swing,'up',.94);
  }else if(f.action==='strike'){
   g.fillStyle=color;
   for(const d of [-1,1])for(const e of [-1,1]){
    g.fillRect(x+d*42-1,y+e*36-7,3,15);g.fillRect(x+d*36-7,y+e*42-1,15,3);
   }
  }
  g.restore();
  const label=f.object+(f.pulse?(f.open?' · 지금!':' · 기다리기'):'');
  if(x>=cam-100&&x<=cam+W+100)tag(g,x,y-63,label,color);
 }
 function keepsake(token,code){
  return {token,image:page(Math.floor(code/100)),icon:g=>icon(g,code,52,52,104)};
 }
 return Object.freeze({images,card,draw,icon,arrow,star,keepsake});
})();
