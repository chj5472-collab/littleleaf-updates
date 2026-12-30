'use strict';
// Field props are rendered from the story's clue atlas. Some combine a
// moving part and a base. Carried items are small markers beside the pack.
window.LeafTrekArt=(()=>{
 const art={
  stillwater:{등불:0,유리창:3,'작은 종':1,조개:109,'유리 방울':610,'물거울':4,'날개 물고기':3,'갈라진 물결':410},
  wordfall:{갈대관:14,돋보기:4,'웃는 활자':6,인쇄판:602,'붉은 별':102,'푸른 실':106,답장:305,악보대:315},
  unbound:{'고사리 획':108,밥풀:310,풀솥:205,쪽지:100,책등:214,'책등 안감':303,'종이 지붕':107,굴뚝:206,동화책:104},
  pinewatch:{약초포:303,빨랫줄:200,놋고리:203,'흰 꽃':611,꽃바구니:313,꽃주머니:307,등잔:0,등잔걸이:207,솔가지:612,반사판:101,'흰 깃 화살':304,돌계단:404},
  reedveil:{기름종이:107,낚싯줄:106,'젖은 솜털':204,그물추:506,널빤지:409,'떠 있는 판':315,발도장:6,진료표:211,'작은 둥지':209,'횃대 상자':405,'작은 횃대':114,'갈대 다발':208,창틀:315},
  saltflight:{초상화:12,망원경:11,게시판:7,차단줄:200,'짐 그물':210,하역판:409,'젖은 자루':414,'종이 꼬리':100,가림등:311,'등잔 받침':207,'소라 나팔':109,'나팔 고리':203,'말뚝의 소라':109},
  emberstep:{물그릇:310,놋대야:310,'뚜껑 찻잔':310,찻상:314,걸이줄:312,찻독:401,쪽국자:1,쇳조각:3,바위틈:412,빗물문:315,종이배:107,돌계단:404,'젖은 뱃머리':100},
  tidebreak:{발자국:110,널빤지:409,'솔의 손':508,'소라 껍데기':109,'빈 소라':109,'경사진 판':315,'매듭 표시':200,바람받이:415,물받이:310,거름망:210,비단실:106,버팀쇠:207,'앞치마 끈':200},
  cinderpit:{심판석:114,발구름판:315,판정판:10,'흰 수건':303,통풍구:206,'심판의 손':508,'소풍 바구니':313,'빈 식탁':314,'보온 천':303,'등불 고리':207,'그림자 판':10,줄감개:106,'삐걱이는 선반':315,'작은 나막신':600,'흰 굽 자국':110,'창가의 겉옷':510,외출복:510,'나란한 옷걸이':207,'소매 매듭':200},
  openhand:{'젖은 탁본':12,'얼굴 탁본':12,'가마 바람개비':201,'흙벽의 못':7,붓통:310,'붓 한 자루':14,'빈 방석':514,'낮은 책상':314}
 };
 const code=(key,item)=>art[key]?.[item]??window.LeafFirstTrails?.code(key,item);
 // The windmill and brush use the same pixel grid for field and carry sizes.
 function tool(g,name,x,y,size,t){
  const u=Math.max(1,Math.round(size/28));
  const ink='#392330',gold='#ffce62',cream='#fff0ba';
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(u,u);
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
  if(name==='가마 바람개비'){
   box(-2,0,4,14,ink);box(-1,0,2,13,'#c47642');box(-1,0,1,12,gold);
   const a=Math.floor(t*10)*Math.PI/16;
   for(let i=0;i<4;i++){
    const r=a+i*Math.PI/2,dx=Math.cos(r),dy=Math.sin(r);
    const pix=(j,k,c)=>box(Math.round(dx*j-dy*k)-1,Math.round(dy*j+dx*k)-2,2,2,c);
    for(let j=1;j<=11;j++){
     const end=11-j;
     for(let k=-1;k<=Math.min(6,2*end);k++)pix(j,k,
      k===-1||k===6||k===2*end?ink:k===0?cream:k>j?'#9a402c':i%2?'#ef5b33':'#ffaf3e');
    }
   }
   box(-3,-4,6,6,ink);box(-2,-3,4,4,gold);box(-1,-3,2,2,cream);
  }else{
   const brush=(x,y)=>{
    for(let j=0;j<20;j++){
     const k=x-Math.floor(j*.45);
     box(k-2,y+j,5,1,ink);box(k-1,y+j,3,1,j<2||j>=16?gold:'#bd5227');box(k-1,y+j,1,1,cream);
    }
    for(let j=0;j<8;j++){
     const k=x-9-Math.floor(j*.6),w=j<5?3:7-j;
     box(k-w,y+20+j,2*w+1,1,ink);
     if(j<5)box(k-w+1,y+20+j,2*w-2,1,j<3?cream:'#ac8259');
    }
   };
   if(name==='붓통'){
    brush(1,-13);brush(9,-12);
    box(-9,-2,18,5,ink);box(-8,0,16,13,ink);box(-7,1,14,11,'#854438');box(-5,1,7,11,'#c76836');
    for(const h of [-1,9]){box(-8,h,16,2,gold);box(-6,h,5,1,cream)}
    box(-2,4,4,3,ink);box(-1,3,2,5,gold);
   }else brush(6,-13);
  }
  g.restore();
 }
 function item(g,key,name,x,y,size,t){
  const {icon,star}=LeafReunionArt,k=code(key,name);
  if(k==null)return;
  if(name==='가마 바람개비'||name==='붓통'||name==='붓 한 자루'){
   tool(g,name,x,y,size,t);
  }else if(name==='날개 물고기'){
   g.save();g.translate(x,y);g.scale(1,.87);
   const u=Math.round(Math.cos(t*6)*size*.10);
   for(const d of [-1,1]){
    g.save();g.scale(d,1);icon(g,301,size*.29,-size*.2+u,size*.60);g.restore();
   }
   icon(g,3,0,0,size*.94);g.restore();
  }else{
   icon(g,k,x,y,size);
   const m=Math.round(size*.36);
   if(name==='흰 굽 자국')for(const d of [-1,1])star(g,x+d*m,y+d*m/2,3,'#fff6d8');
   if(name==='작은 나막신')icon(g,k,x+m*.64,y+m*.48,Math.round(size*.7));
   if(name==='나란한 옷걸이')for(const d of [-1,1])icon(g,510,x+d*m*.64,y+m*.69,Math.round(size*(d<0?.77:.52)));
   if(name==='젖은 탁본')for(const d of [-1,1])star(g,x+d*m*.8,y+m*(.6+.25*Math.sin(t*4+d)),3,'#8ceaff');
   if(name==='붉은 별')star(g,x,y,m,'#ff5532');
   if(name==='흰 깃 화살')icon(g,204,x-m/2,y+m/2,Math.round(size*.46));
   if(name==='꽃바구니')icon(g,611,x,y-m/2,Math.round(size*.68));
   if(name==='악보대')icon(g,12,x,y-m/2,Math.round(size*.76));
   if(name==='푸른 실')for(let i=-2;i<3;i++)star(g,x-Math.round(Math.sin(i)*m*.4),y+i*3,2,'#68d5ff');
   if(name==='갈라진 물결')icon(g,403,x+2,y-6,Math.round(size*.64));
  }
 }
 function card(g,map){
  const f=LeafTrek.field();if(!f)return;
  const route=LeafTrek.route(map,f.pick);if(!route)return;
  const list=[...new Set(route.map(a=>a.object))];
  g.save();g.imageSmoothingEnabled=false;
  item(g,f.key,list[0],293,148,138,0);
  if(list[1])item(g,f.key,list[1],344,204,88,0);
  g.restore();
 }
 function trail(g,x,y,d,t){
  for(let i=-2;i<=2;i++){
   g.save();g.translate(x,y);
   if(d==='down')g.scale(1,-1);
   const cross=typeof d==='number';
   LeafReunionArt.arrow(g,cross?i*27:0,cross?0:i*15,cross?d:'up',.72+.28*Math.sin((cross?-d:1)*i*1.2+t*6));
   g.restore();
  }
 }
 function draw(g,f,tag,actor){
  const {star}=LeafReunionArt,t=time,b=LeafTrek.burst(),x=f.x,y=f.y;
  g.save();g.imageSmoothingEnabled=false;
  if(b){
   const age=(t-b.when)/.65;g.globalAlpha=Math.max(0,1-age);
   for(let i=0;i<16;i++){
    const a=i*Math.PI/8,r=23+(32+18*(i%3))*age;
    star(g,Math.round(b.x+Math.cos(a)*r),Math.round(b.y+Math.sin(a)*r-age*39),i%3+2,i%2?'#ffecac':'#c2ffe9');
   }
   g.globalAlpha=1;
  }
  if(f.carry){
   const sx=Math.round(p.x-(p.dir||1)*53),sy=Math.round(p.y-77+Math.sin(t*4)*2);
   g.fillStyle='#131d2dd9';g.beginPath();g.arc(sx,sy,22,0,Math.PI*2);g.fill();
   g.strokeStyle='#ffdf91';g.lineWidth=2;g.stroke();
   item(g,f.key,f.carry,sx,sy,38,t);
  }
  if(f.phase!=='action'){
   if(f.phase==='intro'){
    // Decode the next props while the hero reads. No new entry barrier.
    const path=LeafTrek.route(MAPS[p.map],f.pick);
    for(const a of path||[])item(g,f.key,a.object,cam-240,0,20,0);
   }
   g.restore();
   const guide=typeof document==='undefined'?null:document.getElementById('leaf-guide');
   if(!guide||guide.hidden)tag(g,p.x,Math.max(60,p.y-192),Story.control('talk')+' · '+f.tip,'#ffdf9f');
   return;
  }
  const climb=f.climb;
  if(climb&&p.y>climb.top+22&&Math.abs(climb.x-cam-W/2)<W/2+72){
   trail(g,climb.x,Math.max(climb.top+40,Math.min(p.y-55,climb.bottom-81)),'up',t);
  }
  if(Math.abs(x-cam-W/2)>W/2+158){g.restore();return}
  const cy=y-(f.action==='jump'?154:73),pulse=Math.round(Math.sin(t*3)*3);
  const line=f.open?'#ffed95':'#a3bdcc',second=p.job==='mage'?'#9becff':p.job==='archer'?'#aeffc4':'#ff9f87';
  const glow=g.createRadialGradient(x,cy,0,x,cy,71);
  glow.addColorStop(0,line+'b0');glow.addColorStop(1,line+'00');
  g.fillStyle=glow;g.fillRect(x-73,cy-73,146,146);
  g.fillStyle='#0f162997';g.beginPath();g.ellipse(x,y-1,40,6,0,0,Math.PI*2);g.fill();
  g.fillStyle=line;g.fillRect(x-39,y-4,78,2);
  if(f.person){
   g.save();g.translate(0,y-GROUND);actor(g,f.npc,x,t);g.restore();
   item(g,f.key,f.object,x+44,cy-3,46,t);
  }else{
   g.globalAlpha=f.open?1:.54;item(g,f.key,f.object,x,cy+pulse,76,t);g.globalAlpha=1;
  }
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5+t*.6;
   star(g,x+Math.round(Math.cos(a)*50),cy+Math.round(Math.sin(a)*44),i%2&&f.open?3:2,i%2?line:second);
  }
  if(f.action==='cross'||f.action==='back')trail(g,x,y-15,f.action==='cross'?1:-1,t);
  if(f.action==='jump'||f.action==='down')trail(g,x,y-(f.action==='jump'?53:0),f.action,t);
  if(f.action==='strike')for(const a of [-1,1])for(const d of [-1,1]){
   g.fillStyle=line;g.fillRect(x+a*41-1,cy+d*34-8,3,16);g.fillRect(x+a*35-7,cy+d*40-1,15,3);
  }
  g.restore();
  const title=(f.person?f.npc+' · ':'')+f.object+(f.pulse?(f.open?' · 지금!':' · 기다리기'):'');
  const close=Math.abs(p.x-x)<90&&Math.abs(p.y-y)<64;
  const beside=close||f.action==='jump'?x+(p.x<x||p.x===x&&p.dir===1?1:-1)*(f.person?111:83):x;
  const above=f.action==='jump'?cy+6:cy-(close?(f.person?75:53):(f.person?84:65));
  tag(g,beside,Math.max(45,above),title,line);
 }
 return Object.freeze({draw,card,code});
})();
