'use strict';
// Only complete stations are durable. Hands, ink and the whistle response are
// local to a single hall visit; the city controller alone advances firstOath.
window.LeafOathTrials=(()=>{
 const xAt=[935,1260,1580],ground=574;
 const courses={
  mage:[
   ['흩어진 두 획','물그릇 양쪽에서 지팡이로 한 획씩 건지세요.'],
   ['거울의 물결','거울 가운데에 서서 두 겹으로 비친 이름을 포개세요.'],
   ['빈 이름표','물 위에서 건진 획을 이름표에 옮기세요.']],
  archer:[
   ['둥지의 울음','둥지 옆에서 같은 울음이 몇 번 들리는지 들어 보세요.'],
   ['첫 번째 답신','긴 소리로 길을 알려 주세요. 긴 갈대는 오른쪽에 있어요.'],
   ['두 번째 답신','왼쪽의 짧은 갈대피리로 안전하다고 답하세요.']],
  fighter:[
   ['손바닥의 자국','손가락의 힘을 빼고 손바닥을 펼치세요.'],
   ['한 번의 숨','숨을 들이마신 다음 천천히 내쉬세요.'],
   ['아이의 손','왼쪽에서 아이를 받아 오른쪽 방석에 내려놓으세요.']]
 };
 const sheets={mage:0,archer:2,fighter:4},art=new Map();
 const colors={mage:'#92f7ff',archer:'#c2ff96',fighter:'#ffca87'};
 const {round,abs,sin,cos,PI}=Math;
 const quiet=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 function step(job,n){
  const q=Object.hasOwn(courses,job)&&Number.isInteger(n)&&courses[job][n];
  return q?{x:xAt[n],label:q[0],detail:q[1]}:null;
 }
 function images(job){
  if(!Object.hasOwn(sheets,job)||typeof Image==='undefined')return [];
  if(!art.has(job)){
   const a=new Image();a.decoding='async';
   a.src='assets/story/ranges/clues'+sheets[job]+'.webp';
   art.set(job,a);
  }
  const shared=job!=='mage'&&window.LeafHarvestProps?.image?.();
  return shared?[art.get(job),shared]:[art.get(job)];
 }
 let state;
 function visit(job,n){
  if(!Object.hasOwn(courses,job)||!Number.isInteger(n)||n<0||n>3)return;
  const entry=p?.story?.journal?.firstOath,room=MAPS[p.map];
  if(!entry||entry.job!==job||entry.stage!==n+3||p.job||room?.cityDistrict!=='hall'||room.journey?.job!==job)return;
  // loadMap always replaces mobs, even when re-entering the same map in the
  // same save slot. Treat that as a fresh visit without resetting whole steps.
  const roster=typeof mobs!=='undefined'?mobs:null,slot=typeof activeCharacterSlot!=='undefined'?activeCharacterSlot:null;
  if(!state||state.owner!==p||state.slot!==slot||state.roster!==roster||state.journal!==p.story.journal||
    state.room!==room||state.job!==job||n<state.n||n>state.n+1||n===state.n&&state.entry!==entry)
   state={owner:p,slot,roster,entry,journal:p.story.journal,room,job,n,held:0,echo:null};
  state.entry=entry;
  if(state.n!==n){state.held=0;state.n=n}
  return state;
 }
 const clock=()=>typeof performance==='undefined'?0:performance.now()*.001;
 const side=d=>d< -26?-1:d>26?1:0;
 function sound(from,to,length,delay=0,volume=.055){
  // Use the existing effects bus, with the same master and mute controls.
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
  if(!bus?.out||bus.ac?.state!=='running')return;
  const ac=bus.ac,o=ac.createOscillator(),v=ac.createGain(),at=ac.currentTime+delay;
  o.type='sine';o.frequency.setValueAtTime(from,at);
  o.frequency.exponentialRampToValueAtTime(to,at+length*.72);
  v.gain.setValueAtTime(.0001,at);v.gain.linearRampToValueAtTime(volume,at+.012);
  v.gain.exponentialRampToValueAtTime(.0001,at+length);
  o.connect(v);v.connect(bus.out);
  o.onended=()=>{o.disconnect();v.disconnect()};o.start(at);o.stop(at+length+.015);
 }
 function cue(s,x){
  s.echo={x,n:s.n,start:clock()};
  if(s.job==='mage'){
   sound(510,1050,.145);sound(s.n===2?1660:1420,1250,.31,.066,.033);
  }else if(s.job==='archer'){
   if(!s.n)for(let i=0;i<3;i++){
    sound(1240,2060,i===2?.074:.13,i*.245,.049);sound(1990,1320,i===2?.052:.108,i*.245+(i===2?.049:.075),.042);
   }
   else if(s.n===1)sound(750,890,.48,0,.066);
   else sound(1210,980,.145,0,.073);
  }else if(s.n===1){
   if(s.held)sound(270,150,.38);
   else sound(150,270,.33);
  }else{
   sound(260,99,.15,0,.09);sound(663,540,.09,.025,.035);
  }
 }
 function hint(text){
  if(typeof msg==='function')msg(text);
  return false;
 }
 function touch(job,n){
  const s=visit(job,n);
  if(!s||n===3||!(p.hp>0)||window.leafLoading)return false;
  const x=xAt[n],d=p.x-x,u=side(d);
  if(abs(d)>94||abs(p.y-ground)>20)return false;
  if(job==='mage'){
   if(n===0){
    if(!u||s.held===u)return hint(!s.held?'물그릇 양쪽 끝에 한 획씩 떠 있어요.':
     s.held<0?'오른쪽에 남은 획도 건져 주세요.':'왼쪽에 남은 획도 건져 주세요.');
    cue(s,x+u*60);
    if(!s.held){s.held=u;return false}
   }else{
    if(n===1&&abs(d)>35)return hint('글자가 두 겹이에요. 거울 한가운데로 조금 더 다가가세요.');
    cue(s,x);
   }
  }else if(job==='archer'){
   // The shapes of the reeds and the prompt both carry the audible signal.
   if(n>0&&u!==(n===1?1:-1))
    return hint(n===1?'같은 울음 세 번은 조난 신호예요. 먼저 오른쪽 긴 피리를 불어 보세요.':
      '길게 한 번 불었어요. 이번엔 왼쪽의 짧은 피리로 답하세요.');
   cue(s,x+(n?u*60:49));
  }else{
   if(n===2&&u!==(s.held?1:-1))
    return hint(s.held?'아이를 안고 오른쪽 방석까지 걸어가세요.':'왼쪽에 있는 아이에게 손을 내밀어 주세요.');
   cue(s,n===2?x+u*60:x);
   if(!s.held){s.held=1;return false}
  }
  s.held=0;return true;
 }

 const ink='#261d31',paper='#ffefbd',gold='#ffbe56',aqua='#80f4ff',leaf='#bdff83';
 function box(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(round(x),round(y),w,h)}
 function oval(g,x,y,w,h,c){
  g.fillStyle=c;
  const q=h>14?2:1;
  for(let j=0;j<h;j+=q){
   const r=Math.max(1,round(w*Math.sqrt(1-((j+.5)/h)**2)));
   g.fillRect(round(x)-r,round(y)+j,2*r,q);
   g.fillRect(round(x)-r,round(y)-j-q,2*r,q);
  }
 }
 const copper=['#271324','#713723','#b56a38','#e8a458','#fff0b1'];
 const walnut=['#271522','#472333','#783d33','#b46a41','#ecaa67'];
 const oak=['#291420','#4f2122','#8c3f28','#c77538','#eda75b'];
 const brass=['#301e22','#5c361c','#997033','#e4b35d','#fff1aa'];
 const pine=['#221e20','#463228','#73502f','#aa7840','#e4ad57'];
 const silk=['#22132f','#411e52','#6d356a','#a3669b','#e7aece'];
 // One native-size transparent tile per station. Keep texture out of the
 // frame loop, leaving only glints, ribbons and responsive elements live.
 const furniture=new Map();
 function still(g,key,paint){
  if(typeof document==='undefined'){paint(g);return}
  if(!furniture.has(key)){
   const tile=document.createElement('canvas');tile.width=288;tile.height=200;
   const layer=tile.getContext('2d');layer.translate(144,192);layer.imageSmoothingEnabled=false;
   paint(layer);furniture.set(key,tile);
  }
  g.drawImage(furniture.get(key),-144,-192);
 }
 function band(g,x,y,w,h,p=copper){
  box(g,x,y,w,h,p[0]);box(g,x+1,y+1,w-2,h-2,p[1]);
  box(g,x+1,y+1,w-3,h-3,p[2]);box(g,x+1,y+1,w-2,1,p[3]);box(g,x+1,y+1,1,h-3,p[3]);
  box(g,x+2,y+1,Math.max(1,round(w*.42)),1,p[4]);
  if(h>=8)box(g,x+2,y+2,Math.max(1,round(w*.22)),h-5,p[3]);
 }
 function gem(g,x,y,r,c){
  for(let j=-r;j<=r;j++){
   const w=r-abs(j);
   box(g,x-w-1,y+j,2*w+3,1,ink);
   if(w)box(g,x-w,y+j,2*w+1,1,j<0?'#ffe5a8':'#aa582c');
   if(w>1)box(g,x-w+2,y+j,w*2-3,1,c);
  }
  box(g,x-1,y-1,2,2,paper);
 }
 function moss(g,x,y,u){
  for(let j=0;j<7;j++){
   const dx=x+u*(4*j+2),dy=y+round(sin(j*.72)*3)+j*2;
   box(g,dx-3,dy-3,7,6,'#1e3424');box(g,dx-2,dy-2,5,4,'#508538');
   box(g,dx-1,dy-2,3,1,'#ced865');box(g,dx+1,dy-3,2,2,'#87ae3b');
  }
 }
 function shine(g,x,y,c=paper){
  box(g,x-1,y-6,2,12,c);box(g,x-6,y-1,12,2,c);box(g,x-2,y-2,4,4,'#ffffff');
 }
 function prop(g,job,id,x,y,size){
  const sheet=art.get(job);
  if(sheet?.naturalWidth)g.drawImage(sheet,id%4*104,(id>>2)*104,104,104,x-size/2,round(y)-size/2,size,size);
 }
 function table(g,r,color){
  const m=color===aqua,a=color===leaf,p=m?walnut:a?pine:oak,trim=a?brass:copper;
  oval(g,0,0,r+8,6,'#1d102f60');oval(g,0,-2,r+2,5,'#22132869');
  band(g,-r+14,-22,2*r-28,7,p);
  band(g,-r+12,-44,2*r-24,17,p);
  for(let i=-r+18;i<r-17;i+=11)box(g,i,-34+(i&2),7,1,p[1]);
  box(g,-r+12,-30,2*r-24,1,trim[3]);
  for(const u of [-1,1]){
   const l=u*(r-15);
   for(let j=0;j<7;j++){
    const k=l-u*(7+j*2);
    box(g,k-4,-22-2*j,9,7,p[0]);box(g,k-3,-21-2*j,7,4,p[2]);
    box(g,k-2,-18-2*j,5,1,trim[2]);
   }
   band(g,l-7,-40,15,37,p);box(g,l,-31,2,22,p[1]);box(g,l+2,-27,1,15,p[3]);
   band(g,l-10,-39,21,9,trim);band(g,l-9,-31,19,6,p);
   band(g,l-8,-12,17,6,trim);band(g,l-11,-8,23,8,p);
   box(g,l-7,-4,15,1,trim[2]);gem(g,l,-33,4,m?'#6f36b9':a?'#388757':'#b72932');
   for(let j=0;j<3;j++)box(g,l-u*(16+j*5),-37,2,2,trim[3]);
  }
  band(g,-r+2,-48,r*2-4,10,p);band(g,-r,-50,r*2,6,p);
  for(let i=-r+7;i<r-12;i+=9){
   box(g,i,-47,6,1,p[3]);box(g,i,-42+(i&1),5,1,p[1]);
  }
  if(m){
   const h=23;
   band(g,-h,-47,2*h+1,30,silk);
   for(let j=0;j<11;j++){
    const w=h-round(j*h/11);
    box(g,-w,-21+j,2*w+1,3,ink);box(g,1-w,-21+j,2*w-1,2,copper[3]);
    if(w>4)box(g,4-w,-21+j,2*w-7,1,silk[1]);
   }
   box(g,-h+4,-45,h*2-8,2,'#efbb67');
   for(const u of [-1,1]){box(g,u*(h-4),-44,1,23,gold);gem(g,14*u,-29,3,'#be71d1')}
   gem(g,0,-29,9,'#7d409c');shine(g,0,-29);
  }else if(a){
   moss(g,-r,-45,1);moss(g,r,-45,-1);
   for(let j=-2;j<=2;j++)box(g,j*4-1,-45,3,12,j%2?'#a95b29':'#e2ad58');
  }else{
   band(g,-15,-40,30,16,p);band(g,-12,-38,24,12,copper);
   box(g,-9,-36,18,7,'#225548');gem(g,0,-33,5,'#a82e2d');
  }
 }
 function candle(g,x,y){
  band(g,x-10,-54,20,6);band(g,x-6,-66,12,13,walnut);band(g,x-9,-69,18,6);
  band(g,x-5,y,10,-y-66);box(g,x-3,y+1,5,-y-69,'#ffcaa2');
  box(g,x-3,y+2,2,9,'#fff7c8');box(g,x+2,y+3,1,13,'#e38f76');
  box(g,x-1,y-3,2,3,ink);
 }
 function flame(g,x,y,t){
  const k=round(sin(t*4.7+x)+sin(t*3.3+y)),h=y-8;
  oval(g,x,h,17,20,'#f99dff12');oval(g,x,h,10,12,'#ffba5248');
  box(g,x+k-1,h-7,3,9,'#ffc044');box(g,x-3,h-2,6,6,'#ff813e');box(g,x-1,h-4,3,8,paper);
 }
 function basin(g){
  for(const [y,w,h,c] of [[-52,82,11,ink],[-53,79,10,'#714435'],[-55,81,10,'#d99856'],
   [-57,82,11,ink],[-57,80,10,'#ecad67'],[-57,77,9,'#ffdb98'],[-57,74,8,'#302759'],
   [-56,69,6,'#32488c'],[-55,61,4,'#418fc1']])oval(g,0,y,w,h,c);
  for(let i=-3;i<=3;i++)gem(g,18*i,-45-round(i*i*.35),3,'#917ee4');
 }
 function mirror(g){
  for(const u of [-1,1]){
   const x=u*71;
   band(g,x-5,-116,11,58,walnut);band(g,x-7,-85,15,8);
   band(g,x-9,-66,19,14);gem(g,x,-68,6,'#ba81ed');
  }
  // Recessed violet glass with cut corners, copper bevel and a little crown.
  for(const [w,h,c] of [[82,39,'#28142f'],[80,37,'#714137'],[79,36,'#c38254'],[78,35,'#ffe1a3'],
   [76,33,'#9a554e'],[75,32,'#341932'],[71,30,'#d88755'],[70,28,'#ffcd8b'],[68,27,'#28103e']]){
   for(let y=-h;y<h;y+=2){
    const dx=Math.max(0,abs(y)-h+16)+Math.max(0,abs(y)-h+5)*2;
    box(g,dx-w,-103+y,2*(w-dx),2,c);
   }
  }
  for(let j=0;j<22;j++){
   const dx=Math.max(0,abs(11-j)-6)*3;
   box(g,-65+dx,-125+j*2,130-dx*2,2,['#452872','#342969','#232452','#242957','#374481','#62458b'][Math.floor(j/4)]);
  }
  for(let j=0;j<20;j++){
   const k=-28+j*2;
   box(g,-32-k,-124+j*2,9,2,'#ceaeef21');box(g,-37-k,-124+j*2,3,2,'#ceaeef24');
   box(g,46-k,-124+j*2,4,2,'#ceaeef18');
  }
  for(let i=-4;i<=4;i++){box(g,11*i,-123+abs(i%2)*3,1,1,paper);box(g,11*i,-86-abs(i%2)*2,1,1,paper)}
  for(const u of [-1,1]){
   gem(g,75*u,-103,9,'#9f42d2');gem(g,68*u,-123,5,'#fbb9db');gem(g,68*u,-82,5,'#c0659c');
   for(let j=0;j<6;j++){
    const x=u*(5+j*5),y=-140+round(sin(j*.58)*4);
    box(g,x-3,y-3,6,7,ink);box(g,x-2,y-2,5,5,'#b65f49');box(g,x-2,y-2,4,2,'#ffce83');
   }
   gem(g,35*u,-140,4,'#e4986e');
  }
  gem(g,0,-143,12,'#8848c1');gem(g,0,-143,6,'#c875fa');shine(g,0,-144);
  gem(g,0,-68,5,'#8adaff');
 }
 function scroll(g){
  for(const u of [-1,1])band(g,49*u-4,-100,9,51,walnut);
  band(g,-76,-135,152,58,walnut);
  band(g,-72,-131,144,50);
  box(g,-70,-129,140,46,'#8d5434');
  for(let y=0;y<41;y++)box(g,-68,-126+y,136,1,y<3||y>36?'#d99e5b':y<7||y>32?'#f2c780':y%7?'#ffe7b6':'#ffe0a9');
  for(const u of [-1,1]){
   const x=u*72;
   band(g,x-7,-138,14,64,copper);band(g,x-5,-130,10,48,walnut);
   box(g,x-3,-130,6,48,'#cd9f67');box(g,x-2,-128,3,44,'#ffe6ad');
   for(const y of [-137,-80])gem(g,x,y,7,'#94419e');
   for(let j=0;j<5;j++)box(g,u*(60-j*2)-1,-118+j*2,2,2,'#b7763f');
   box(g,x,-74,1,14,gold);gem(g,x,-66,5,'#d55a84');
  }
  box(g,-49,-118,98,1,'#be8645');box(g,-49,-95,98,1,'#be8645');
  gem(g,0,-132,7,'#7f3ba3');
 }
 const heroName=()=>typeof custom!=='undefined'&&custom?.name||'모험가';
 function name(g,x,y,c){
  g.font='bold 16px system-ui';g.fillStyle=c;g.textAlign='center';g.fillText(heroName(),round(x),round(y),110);
 }
 function mage(g,i,s,t,done){
  const active=s.n===i;
  still(g,'mage'+i,b=>{
   table(b,111,aqua);
   if(i){
    for(const u of [-1,1]){
     const x=(i===1?71:49)*u;
     band(b,x-5,-92,11,44,walnut);band(b,x-8,-73,17,7,copper);
    }
    b.save();b.translate(0,-24);
    if(i===1)mirror(b);else scroll(b);
    b.restore();
   }
   if(i!==2)basin(b);
   candle(b,-95,-98);candle(b,95,-87);
  });
  flame(g,-95,-98,t);flame(g,95,-87,t);
  if(i!==2)for(let k=0;k<9;k++)box(g,-6+sin(4.4*k+t*1.5)*54,-60+k,11,1,k%3?aqua:paper);
  if(i===0){
   prop(g,'mage',0,0,-87,83);
   for(const u of [-1,1]){
    const held=done||active&&s.held===u,x=held?u*27:u*60;
    const y=(held?-76:-104)+sin(t*3+u)*3;
    if(!held)for(let j=0;j<3;j++)box(g,x-1,-66-j*7,2,3,active?aqua:'#8aacb4');
    for(let j=0;j<8;j++){
     const w=2+j*2;box(g,x-w/2,y-18+j*2,w,3,ink);
     if(w>=6)box(g,x-w/2+2,y-17+j*2,w-4,2,'#79d5ed');
    }
    oval(g,x,y,10,11,ink);oval(g,x,y,8,9,aqua);oval(g,x+1,y,6,7,held?'#447f8e':'#373175');
    box(g,x-5,y-5,4,5,paper);
    if(held)shine(g,x,y);
   }
  }else if(i===1){
   const d=p.x-xAt[1],gap=done?0:active?(abs(d)<=35?0:Math.min(24,round(abs(d)*.34))):20;
   if(gap){
    g.save();g.globalAlpha=.74;
    for(const u of [-1,1])name(g,u*gap,-122+u*6,u<0?'#91deff':'#ffc7f7');
    g.restore();
   }else name(g,0,-121,paper);
   const k=round(2*sin(t*2));shine(g,-46+k,-143);shine(g,41-k,-111,aqua);
  }else{
   prop(g,'mage',2,-61,-70,54);prop(g,'mage',6,61,-70,50);
   if(done){name(g,0,-125,'#27336c');shine(g,57,-131)}
   else if(active)for(let j=0;j<4;j++)oval(g,(j-1.5)*15,-128+sin(t*4+j)*2,3,3,'#444389');
  }
 }
 function reed(g,x,long){
  const y=long?-130:-92;
  band(g,x-9,y,18,-y-42,brass);box(g,x-3,y+2,3,-y-48,'#fbe197');box(g,x+4,y+4,2,-y-50,'#80521d');
  for(const k of long?[y+3,-99,-59]:[y+3,-59]){
   band(g,x-11,k,22,8,pine);box(g,x-8,k+2,16,3,'#638240');box(g,x-6,k+1,8,1,leaf);
   box(g,x-10,k+5,20,1,gold);
  }
  for(let k=y+16;k<-62;k+=12){
   if(k===-90)continue;
   oval(g,x+1,k,3,3,'#55291f');box(g,x,k+2,3,1,gold);
  }
  oval(g,x,y,10,5,ink);oval(g,x,y,8,4,gold);oval(g,x,y,5,3,'#4e332b');
  const u=long?-1:1;
  for(let j=0;j<9;j++){
   const xx=x+u*(9+j),yy=y+8+j*2;
   box(g,xx-2,yy,5,4,'#663624');box(g,xx-1,yy,3,3,'#d64b27');
  }
  gem(g,x+18*u,y+26,5,'#63d3a7');
  for(let j=-1;j<=1;j++)box(g,x+18*u+j*3-1,y+31,2,9+j,'#d35927');
 }
 // Amber leaves blow towards the nest; one familiar, dark leaf slips back
 // towards the teacher. Keep it in the lit opening above the two silhouettes.
 function headwind(g,s,t,still){
  const speaking=!still&&typeof StoryDialogue!=='undefined'&&StoryDialogue.active?.();
  if(speaking)s.windStart??=t;
  else s.windStart=null;
  const drift=speaking?Math.min(1,Math.max(0,(t-s.windStart)/6)):0;
  const x=round((still?724:788-141*drift)+sin(t*1.25)*5);
  const y=round(350-14*drift+sin(t*1.74)*7);
  for(let i=0;i<4;i++){
   const u=(t*.136+.07+i*.24)%1;
   const xx=round(597+u*295),yy=round(289+(i%2)*78+13*u+sin(t*1.8+i)*7);
   g.save();g.globalAlpha*=Math.min(1,u*8,(1-u)*8);
   for(let k=0;k<7;k++){
    const a=xx+k*2,b=yy+k,h=Math.min(3,k,6-k);
    box(g,a,b-h-2,3,2*h+4,'#483620');box(g,a,b-h-1,2,2*h+2,i%2?'#ffa037':'#a2bd3e');
    box(g,a,b-h-1,2,1,paper);box(g,a,b,2,1,'#775f28');
   }
   box(g,xx-6,yy-3,6,2,gold);box(g,xx-14,yy-4,4,1,'#fff7b9');
   g.restore();
  }
  oval(g,x,y-12,45,29,'#ffeaa71a');oval(g,x,y-12,32,22,'#fff6ce35');
  for(let j=0;j<5;j++){
   const q=(t*.68+j*.2)%1;
   const dx=x+19+round(q*44),dy=y-24+round(sin(q*4+j*13)*7+q*9);
   box(g,dx,dy,round(8-6*q),2,j%2?'#ecd4fd':'#b18cdf');
  }
  const atlas=window.LeafHarvestProps;
  if(atlas?.ids?.includes('blackLeaf'))atlas.draw(g,'blackLeaf',x,y,t,1);
 }
 function archer(g,i,s,t,done){
  still(g,'archer'+i,b=>{
   table(b,i?94:86,leaf);
   if(i){
    reed(b,-60,false);reed(b,60,true);
    for(const u of [-1,1])moss(b,u*90,-50,-u);
   }else{
    band(b,56,-69,8,21,pine);band(b,28,-69,41,7,pine);
    band(b,55,-56,11,5,brass);
   }
  });
  if(!i){
   prop(g,'archer',13,-47,-95,71);
   prop(g,'archer',9,18,-67,88);
   // Perch on the far rim so the player can listen from the centre without
   // masking the bird or the three calls with their head and nameplate.
   g.save();g.translate(49,1);
   const bob=round(sin(t*3)*2);
   oval(g,-2,-90+bob,24,18,ink);oval(g,-3,-90+bob,22,16,'#69a797');
   oval(g,-10,-87+bob,16,13,'#ebd9a0');
   oval(g,-11,-103+bob,15,15,ink);oval(g,-11,-103+bob,13,13,'#c4e8b9');
   oval(g,-11,-109+bob,12,7,'#296956');
   for(let n=0;n<5;n++){
    box(g,n*3-13,-115-n+bob,5,4,'#2e7752');box(g,n*3-13,-115-n+bob,5,1,leaf);
    box(g,n*4+6,-88-n*2+bob,12,6,'#243b43');box(g,n*4+7,-87-n*2+bob,9,2,'#54ae8d');
   }
   oval(g,7,-91+bob,13,8,'#27555e');oval(g,6,-93+bob,10,5,'#528f74');
   for(let k=0;k<4;k++){
    const xx=3+k*4,yy=-89+round(sin(k)*3)+bob;
    box(g,xx,yy,4,2,'#153d44');box(g,xx+1,yy-2,3,2,'#9cc775');
    box(g,xx-10,yy+7,4,2,'#cf9b64');
   }
   for(let k=0;k<3;k++){
    box(g,-18+k*5,-113+bob,3,1,'#acdb82');
    box(g,18+k*4,-91-k*2+bob,6,2,'#659e8a');
   }
   box(g,-18,-108+bob,5,6,ink);box(g,-17,-108+bob,2,2,paper);
   box(g,-14,-99+bob,6,2,'#c98c57');box(g,-11,-97+bob,4,1,'#f4b971');
   box(g,-33,-102+bob,10,5,ink);box(g,-31,-101+bob,8,3,gold);
   for(const x of [-11,3]){
    box(g,x,-75+bob,3,7-bob,ink);box(g,x+1,-75+bob,1,5-bob,gold);
    box(g,x-4,-70,9,4,ink);box(g,x-3,-69,7,2,'#e49c47');
   }
   const echo=s.echo?.n===0?clock()-s.echo.start:2;
   if(s.n<3)for(let k=0;k<3;k++){
    const x=(k-1)*25,y=-151+sin(t*2+k)*2,lit=done&&echo>=k*.245;
    const c=lit?leaf:'#ffc674';
    box(g,x+2,y-11,6,15,ink);box(g,x+4,y-9,2,13,c);
    box(g,x+3,y-11,12,7,ink);box(g,x+4,y-9,9,3,c);
    oval(g,x,y+5,8,6,ink);oval(g,x,y+5,6,4,c);box(g,x-3,y+3,4,2,paper);
    if(lit&&echo<k*.245+.29)shine(g,x,y-17);
   }
   g.restore();return;
  }
  prop(g,'archer',i===1?2:8,0,-74,64);
  for(const u of [-1,1]){
   const x=60*u,right=i===1?u>0:u<0;
   if(done&&right)shine(g,x,u<0?-107:-145,leaf);
   if(s.n===i&&side(p.x-xAt[i])===u&&abs(p.x-xAt[i])<=94){
    const h=u<0?-108:-144;
    for(let n=0;n<(u<0?1:3);n++)box(g,x-3+(n-(u<0?0:1))*9,h+sin(n+t*4)*2,6,6,paper);
   }
  }
 }
 function seal(g){
  // Jade and lacquer tablet. The cord slips off the hand imprint in two pulls.
  band(g,-48,-134,96,89,oak);band(g,-44,-130,88,81,copper);
  band(g,-40,-126,80,73,walnut);
  box(g,-37,-123,74,67,'#33534c');box(g,-33,-119,66,59,'#223d38');
  for(const u of [-1,1]){
   for(const y of [-118,-64])gem(g,u*33,y,5,'#92bc60');
   band(g,u*45-5,-128,10,77,oak);band(g,u*45-7,-72,14,11);
   band(g,u*45-7,-128,14,11);band(g,u*45-7,-55,14,8);
  }
  band(g,-53,-138,106,11,oak);band(g,-45,-141,90,6);
  gem(g,0,-136,8,'#39866d');
 }
 function knot(g,x,y){
  for(const u of [-1,1]){
   oval(g,x+u*7,y-2,8,6,'#591626');oval(g,x+u*7,y-2,6,4,'#ea492d');
   oval(g,x+u*7,y-2,4,2,'#843728');
   for(let j=0;j<6;j++)box(g,x+j*u-2,y+j*3,5,3,j%2?'#ef5741':'#b4192d');
  }
  gem(g,x,y,5,'#dc2527');
 }
 function cushion(g,x){
  oval(g,x,-1,49,4,'#23112460');box(g,x-44,-15,88,14,ink);
  box(g,x-42,-13,84,10,'#672037');box(g,x-38,-19,76,16,ink);
  box(g,x-36,-17,72,11,'#9f2336');box(g,x-34,-17,68,6,'#e35748');
  box(g,x-39,-10,78,1,gold);box(g,x-30,-15,60,1,'#fc8775');
  for(let j=-3;j<=3;j++)gem(g,x+10*j,-9,3,'#a7223a');
  for(const u of [-1,1]){band(g,x+u*39-4,-16,8,11);box(g,x+u*41-2,-7,4,7,'#eb6540')}
 }
 function child(g,x,y,t,dir=1){
  window.LeafHarvestProps?.draw(g,'boy',round(x),round(y),t,dir);
 }
 // A red quilt with a gold selvedge. Its shoulder tie and lower fold stay
 // connected to the adventurer, while the child's face clears the walk cycle.
 function carry(g,t){
  const u=p.dir<0?-1:1,x=round(p.x+u*47),y=round(p.y-34);
  const stitch=(a,b,w,h,c)=>box(g,u>0?x+a:x-a-w,y+b,w,h,c);
  if(abs(p.y-ground)<15)oval(g,x,ground,24,4,'#27132947');
  for(let i=0;i<23;i++){
   const a=2*i-46,b=round(-30+31*sin(i*.069));
   stitch(a,b-4,4,12,'#3e1822');stitch(a,b-3,4,8,'#a92d29');
   stitch(a,b-2,3,2,'#fba650');
  }
  for(let i=0;i<19;i++){
   const a=2*i-13,b=round(-9-i*1.32),h=round(6-.027*a*a)-b;
   stitch(a,b,5,h,'#471521');stitch(a+1,b+1,4,h-2,'#962b30');
   stitch(a+1,b+2,2,6,'#e26949');
  }
  child(g,x,y,t,-u);
  for(let i=-11;i<=11;i++){
   const a=2*i,b=round(2-.137*i*i),h=round(10-.034*i*i);
   stitch(a,b-5,3,h+4,'#461324');stitch(a,b-4,3,h+1,'#972036');
   stitch(a,b-3,3,2,'#ffd173');stitch(a,b,3,3,i%3?'#c03937':'#f26947');
   stitch(a,b+h-3,3,1,'#df9e5c');
  }
  gem(g,x+u*16,y-7,4,'#60ab8a');
 }
 function fighter(g,i,s,t,done){
  const held=s.n===i&&s.held;
  still(g,'fighter'+i,b=>{
   if(!i){table(b,64,gold);seal(b)}
   else if(i===1)table(b,59,gold);
   else{
    b.save();b.translate(-107,0);table(b,37,gold);
    band(b,-30,-56,60,8,copper);band(b,-26,-61,52,8,oak);
    box(b,-23,-59,46,5,'#942636');box(b,-21,-59,42,2,'#ee6553');
    for(let j=-2;j<=2;j++)gem(b,j*10,-54,3,'#af3732');
    b.restore();
    cushion(b,98);
   }
  });
  if(!i){
   prop(g,'fighter',2,0,-91,79);
   if(!done){
    const y=held?-71:-86;
    for(let j=-24;j<=24;j++){
     const k=y+round((held?8:2)*cos(j/12));
     box(g,2*j-1,k-3,2,7,'#570e20');box(g,2*j-1,k-2,2,4,j%2?'#ef6a41':'#d82825');
     box(g,2*j-1,k-2,2,1,'#ffbc71');
    }
    knot(g,held?31:0,y+(held?-5:2));
   }else{shine(g,-15,-76+sin(t*2)*2);shine(g,14,-105,'#ffd469')}
  }else if(i===1){
   prop(g,'fighter',1,0,-78,82);
   const f=held?1:done?.15:.38+.08*sin(t*2);
   for(let k=0;k<12;k++){
    const a=2*PI*k/12+t*.45,r=11+f*21;
    box(g,r*cos(a)-2,-111+sin(a)*r*.76,4,4,k%2?paper:gold);
   }
   for(let k=0;k<9;k++)box(g,-2+sin(t*2+k*.8)*5,-95-k*5,5,3,'#ffead882');
  }else{
   prop(g,'fighter',0,-90,-12,42);
   if(!held)child(g,done?98:-108,done?-17:-59,t,done?-1:1);
   if(done)for(const u of [-1,1])shine(g,98+27*u,-66+sin(t*3)*2,gold);
  }
 }
 function guide(job,n){
  const q=step(job,n);
  if(!q)return;
  const s=visit(job,n),held=s?.held||0;
  let dx=0,label=q.label,radius=90;
  if(job==='mage'){
   if(!n){
    dx=held?-held*60:p.x>q.x?60:-60;
    label=held?'남은 한 획 건지기':'첫 획 건지기';radius=33;
   }else if(n===1){label='거울 가운데 서기';radius=35}
   else label='이름표에 옮기기';
  }else if(job==='archer'){
   if(n){dx=n===1?60:-60;radius=33}
   label=['새소리 듣기','긴 피리 불기','짧은 피리 불기'][n];
  }else{
   if(n===2){dx=held?60:-60;radius=33}
   label=[held?'손바닥 펼치기':'손가락 힘 빼기',held?'숨 내쉬기':'숨 들이마시기',held?'방석에 앉히기':'아이 받기'][n];
  }
  return {x:q.x+dx,label,radius};
 }
 function draw(g,job,n,t,canPrompt,tag){
  const s=n===-1&&Object.hasOwn(courses,job)?{n:-1,job,held:0}:visit(job,n);
  if(!s)return;
  if(!art.has(job))images(job);
  const paint=job==='mage'?mage:job==='archer'?archer:fighter;
  const color=colors[job],still=quiet?.matches;
  const left=typeof cam==='undefined'?0:cam,right=left+(typeof W==='undefined'?2220:W);
  g.save();g.imageSmoothingEnabled=false;
  for(let i=0;i<3;i++){
   const x=xAt[i];
   if(x<left-155||x>right+155)continue;
   g.save();g.translate(x,ground);
   paint(g,i,s,still?0:t,i<n);
   g.restore();
  }
  if(job==='archer'&&n===3&&left<915&&right>565)headwind(g,s,still?0:t,still);
  if(job==='fighter'&&n===2&&s.held)carry(g,still?0:t);
  if(n>=0&&n<3){
   const a=guide(job,n),inside=abs(p.x-a.x)<=a.radius;
   const r=Math.min(45,a.radius),x=a.x;
   box(g,x-r,ground-2,r*2,6,ink);box(g,x-r,ground,r*2,2,color);
   for(const u of [-1,1]){
    box(g,x+u*r-3,ground-12,6,16,ink);
    box(g,x+u*r-1,ground-10,2,12,gold);
    shine(g,x+u*r,ground-18+(still?0:sin(t*4)*2),color);
   }
   if(canPrompt&&abs(p.x-xAt[n])<160&&abs(p.y-ground)<20){
    const clue=inside?Story.control('talk')+'  '+a.label:(p.x<a.x?'오른쪽':'왼쪽')+' 빛 위에 서기';
    tag(g,xAt[n],job==='mage'&&n?382:404,clue,inside?paper:color);
   }
  }
  const e=s.echo,age=e?clock()-e.start:Infinity;
  if(e&&age>=0&&age<.75&&!still){
   const u=age/.75;
   g.globalAlpha=1-u;
   for(let i=0;i<12;i++){
    const a=i*PI/6,r=20+u*(44+i%3*9);
    shine(g,e.x+cos(a)*r,ground-73+sin(a)*r-u*22,i%2?color:gold);
   }
  }
  g.restore();
 }
 // The mirror and the card already carry the hero's name at head height.
 function nameOnDisplay(hero,room){
  const oath=hero.story?.journal?.firstOath;
  return !hero.job&&room.cityDistrict==='hall'&&room.journey?.job==='mage'&&oath?.job==='mage'
   &&oath.stage>=3&&oath.stage<=6&&abs(hero.y-ground)<38
   &&(abs(hero.x-xAt[1])<130||abs(hero.x-xAt[2])<130);
 }
 return Object.freeze({step,touch,draw,images,guide,nameOnDisplay});
})();
