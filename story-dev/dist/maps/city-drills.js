'use strict';
// A hall exercise belongs to one visit, never to the character's quest ledger.
// Only the live target is collidable. An unlit lamp can't intercept the next bolt.
window.LeafCityDrills=(()=>{
 const ground=574,teacher=535;
 const drills={
  mage:{name:'세라',title:'네 별을 잇는 등불',objects:[882,1060,1262,1496],
   course:[1060,1496,882,1262],color:'#8bfffd',
   lesson:'저 작은 불빛이 보이니? 깨어난 수정등에 마법을 쏘면 다음 등이 자네를 부를 거야.',
   praise:'봐, 등불 사이에 별자리가 생겼어. 다음엔 어느 별이 먼저 깨어날까?',
   finish:'네 별이 하나로 이어졌어요'},
  archer:{name:'리안',title:'솔바람의 세 거리',objects:[1450],
   course:[980,1310,1145],color:'#baff8c',
   lesson:'활을 들어 보렴. 금빛 선 안에서 쏘고, 화살이 꽂힐 때까지 발을 그대로 두는 거야.',
   praise:'거리가 바뀌어도 활을 내리는 순간은 같았어. 화살 끝을 끝까지 잘 봤구나.',
   finish:'세 거리에서 모두 명중했어요'},
  fighter:{name:'단',title:'북소리와 발놀림',objects:[934,1390],
   course:[-934,934,1390,-1390],color:'#ffbd80',
   lesson:'북을 치면 발자국이 옮겨 갈 거다. 발자국을 밟고 북을 향해 한 번씩 쳐 보렴.',
   praise:'두 북이 한 가락을 내는구나. 주먹을 거둘 때 발이 먼저 길을 찾더냐?',
   finish:'두 북으로 한 가락을 완성했어요'}
 };
 const currentX=s=>s.job==='archer'?1450:Math.abs(s.spec.course[s.n]);
 const station=s=>s.job==='archer'?s.spec.course[s.n]:currentX(s)+60*Math.sign(s.spec.course[s.n]);
 const radius=s=>s.job==='archer'?52:38;
 const onMark=s=>Math.abs(p.x-station(s))<=radius(s)&&Math.abs(p.y-ground)<6;
 const nearby=()=>Math.abs(p.x-teacher)<=120&&Math.abs(p.y-ground)<15;
 const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)');
 let visit=null;
 function valid(s){
  return !!s&&visit===s&&started&&s.owner===p&&s.story===p.story&&s.slot===activeCharacterSlot&&
    s.roster===mobs&&s.map===MAPS[p.map]&&s.job===p.job&&s.map.cityDistrict==='hall'&&p.hp>0;
 }
 function retire(s){
  const m=s?.target;
  if(!m)return;
  const i=s.roster.indexOf(m);
  if(i>=0)s.roster.splice(i,1);
  m.alive=false;s.target=null;
 }
 function enter(map){
  retire(visit);visit=null;
  const j=map?.journey;
  if(map?.cityDistrict!=='hall'||j?.i!==8||!Object.hasOwn(drills,j.job)||j.job!==p.job)return;
  const announced=typeof advancementStarted==='number'?advancementStarted:null;
  visit={map,announced,owner:p,story:p.story,roster:mobs,slot:activeCharacterSlot,job:j.job,spec:drills[j.job],
   n:0,playing:false,asking:false,target:null,burst:null,praise:0,wrong:0};
 }
 function arm(s){
  const x=currentX(s);
  const m=Object.assign(spawn(x,ground),{trialTarget:true,cityTarget:true,source:'practice',
   level:p.level,home:x,base:ground,hp:1000000,maxHP:1000000,xp:0,touch:0});
  s.target=m;s.roster.push(m);
 }
 function reset(s,play){
  retire(s);
  s.n=0;s.burst=null;s.wrong=0;s.praise=0;s.playing=play;
  if(play)arm(s);
 }
 async function ask(s){
  s.asking=true;
  try{
   const {spec,playing}=s,won=s.n===spec.course.length;
   let pick;
   const result=await StoryEvents.play([{type:'choice',title:spec.name+' · '+spec.title,
    prompt:won?spec.praise:spec.lesson,
    options:playing?['이어서 연습하기','이번 연습 그만두기']:[won?'한 번 더 해 볼게요':'직접 해 볼게요','다음에 올게요'],
    landscape:()=>card(s),select:i=>{pick=i}
   }]);
   if(!valid(s)||result!=='complete'||!nearby()||window.leafLoading)return;
   if(pick===0&&!playing)reset(s,true);
   else if(pick===1&&playing)reset(s,false);
  }finally{s.asking=false}
 }
 // Keep the first conversation from turning into a second invitation
 // when the player presses Space to finish the oath.
 function celebrating(s,ms){
  return s.announced!==null&&performance.now()-s.announced<ms;
 }
 function talk(){
  const s=visit;
  if(!valid(s)||s.asking||celebrating(s,1650)||!nearby()||Story.paused||menuOpen||window.leafLoading)return false;
  void ask(s);return true;
 }
 function hit(m,kind,amount){
  const s=visit;
  if(!valid(s)||!s.playing||s.asking||s.target!==m||!m?.cityTarget||!m.trialTarget||!m.alive||
     s.burst||!(amount>0)||kind==='burn'||Story.paused||menuOpen||window.leafLoading)return false;
  // An archer holds the marked distance through impact. A fighter has to cross
  // the drum, so a combo or splash cannot count two faces from the same spot.
  const appropriate=s.job==='mage'?['bolt','basic','lightning','fireball'].includes(kind):
   s.job==='archer'?['arrow','piercing'].includes(kind):['basic','punch','fistChain'].includes(kind);
  if(!appropriate||s.job!=='mage'&&!onMark(s)){s.wrong=1.25;return false}
  s.burst={x:currentX(s),age:0};s.wrong=0;
  if(++s.n===s.spec.course.length){s.playing=false;s.praise=5}
  return true;
 }
 function tick(dt){
  const s=visit;
  if(!s)return;
  if(!valid(s)){retire(s);visit=null;return}
  if(s.asking||Story.paused||menuOpen||window.leafLoading)return;
  s.praise=Math.max(0,s.praise-dt);s.wrong=Math.max(0,s.wrong-dt);
  if(!s.burst)return;
  // Never splice mobs during damageMob's iteration. A projectile referring
  // to the previous target must not be able to hit the replacement.
  retire(s);
  s.burst.age+=dt;
  if(s.burst.age>=.32){s.burst=null;if(s.playing)arm(s)}
 }

 // Six small 96×104 pixel tiles at most, shared across visits.
 const tiles=new Map(),ink='#2d1925',gold='#ffc55d',light='#fff8c0';
 function box(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function disk(g,x,y,r,c){
  g.fillStyle=c;
  for(let j=-r;j<r;j+=2){
   const w=2*Math.round(Math.sqrt(r*r-(j+1)*(j+1))/2);
   g.fillRect(x-w,y+j,2*w,2);
  }
 }
 function gem(g,x,y,w,h,c){
  g.fillStyle=c;
  for(let j=-h;j<h;j+=2){
   const d=Math.max(2,Math.round(w*(1-Math.abs(j+1)/h)/2)*2);
   g.fillRect(x-d,y+j,2*d,2);
  }
 }
 function star(g,x,y,c){
  box(g,x-1,y-6,2,12,c);box(g,x-5,y-1,10,2,c);box(g,x-2,y-2,4,4,light);
 }
 function base(g){
  box(g,-9,-49,18,43,ink);box(g,-7,-43,14,37,'#7b3c25');box(g,-5,-38,5,29,'#bc6d36');
  for(const side of [-1,1]){
   for(let k=0;k<10;k++){
    const x=side*(10+k*2);
    box(g,x-6,-28+k*2,12,9,ink);box(g,x-4,-26+k*2,8,5,'#91472e');
    box(g,x-3,-26+k*2,6,2,'#e4954b');
   }
   box(g,side*26-8,-12,16,12,ink);box(g,side*26-6,-10,12,6,'#ae622f');
   box(g,side*26-4,-10,10,2,gold);
  }
  box(g,-12,-16,24,10,ink);box(g,-10,-14,20,5,'#b76531');box(g,-8,-14,16,2,gold);
 }
 function lantern(g,lit){
  const a=lit?'#8dffff':'#a6ade4',b=lit?'#358edb':'#5a5098';
  box(g,-26,-10,52,10,ink);box(g,-22,-14,44,12,'#463570');
  box(g,-26,-10,52,2,'#bd7e4d');box(g,-18,-6,36,2,b);
  box(g,-15,-25,30,14,ink);box(g,-9,-23,18,11,b);
  box(g,-22,-29,44,10,ink);box(g,-20,-27,40,4,gold);
  gem(g,0,-18,6,8,ink);gem(g,0,-18,4,6,a);
  for(const side of [-1,1]){
   for(let j=0;j<9;j++){
    const x=side*(14+2*j),y=-28-2*j;
    box(g,x-4,y-5,8,10,ink);box(g,x-2,y-3,4,6,'#cc7a33');
    box(g,x-2,y-3,4,2,gold);
   }
   gem(g,side*30,-48,5,10,ink);gem(g,side*30,-48,3,7,gold);
   gem(g,side*30,-48,2,4,light);
  }
  gem(g,0,-60,26,34,ink);gem(g,0,-60,24,30,b);gem(g,0,-64,20,24,a);
  gem(g,0,-58,16,22,lit?'#5ecbdd':'#7269bd');
  gem(g,0,-60,9,16,lit?light:'#b6bcea');
  gem(g,-8,-70,3,6,'#ffffff');star(g,9,-53,lit?'#ffffff':a);
  for(let i=-2;i<=2;i++)box(g,i*4-1,-34+2*Math.abs(i),2,2,a);
 }
 function bullseye(g,lit){
  base(g);
  const colors=[ink,'#9f4f29','#f2af4c','#6e381d','#efc873','#f7e6a6','#265956','#ffd278','#ae3331',lit?light:gold];
  [36,34,32,28,26,24,18,14,10,4].forEach((r,i)=>disk(g,0,-53,r,colors[i]));
  for(let i=0;i<24;i++){
   const a=i*Math.PI/12,x=Math.round(15*Math.cos(a))*2,y=Math.round(15*Math.sin(a))*2-53;
   box(g,x-2,y-2,4,4,i%3?'#ba6426':ink);box(g,x-2,y-2,2,2,i%3?gold:light);
  }
  for(const side of [-1,1]){
   const l=side*27;
   for(let k=0;k<4;k++){
    box(g,l+side*k*2-3,-79-k*2,6,5,ink);
    box(g,l+side*k*2-2,-79-k*2,4,3,'#74c856');
   }
   box(g,l-4,-78,8,4,'#194b40');box(g,l-2,-78,4,2,'#a0ef61');
  }
 }
 function drum(g,lit){
  base(g);
  for(const side of [-1,1]){
   const x=side*32;
   box(g,x-5,-56,10,35,ink);box(g,x-3,-54,6,31,'#b02138');box(g,x-3,-46,2,21,'#fb5951');
   box(g,x-3,-38,6,4,gold);box(g,x-3,-32,6,2,gold);
  }
  for(const [r,c] of [[34,ink],[32,'#881b31'],[30,'#d1432d'],[28,'#783420'],[24,'#e79b50'],[22,'#ffdc91']])disk(g,0,-48,r,c);
  for(let k=0;k<16;k++){
   const x=Math.round(13*Math.cos(k*Math.PI/8))*2,y=Math.round(13*Math.sin(k*Math.PI/8))*2-48;
   box(g,x-2,y-2,4,4,ink);box(g,x-2,y-2,3,3,light);
  }
  disk(g,0,-48,14,'#8d2824');disk(g,0,-48,12,'#dd4531');
  for(let i=0;i<6;i++){
   const x=Math.round(8*Math.cos(i*Math.PI/3)),y=Math.round(8*Math.sin(i*Math.PI/3))-48;
   disk(g,x,y,4,lit?light:gold);
  }
  disk(g,0,-48,4,'#8f2127');disk(g,0,-48,2,light);
 }
 function tile(job,lit){
  const key=job+(lit?'+':'');
  if(!tiles.has(key)){
   const canvas=document.createElement('canvas');canvas.width=96;canvas.height=104;
   const g=canvas.getContext('2d');g.translate(48,104);
   (job==='mage'?lantern:job==='archer'?bullseye:drum)(g,lit);
   tiles.set(key,canvas);
  }
  return tiles.get(key);
 }
 function card(s){
  const canvas=document.createElement('canvas');canvas.width=416;canvas.height=332;
  canvas.setAttribute('aria-label',s.spec.name+' · '+s.spec.title);
  const g=canvas.getContext('2d');
  g.imageSmoothingEnabled=false;
  box(g,0,0,416,332,'#102332');box(g,6,6,404,320,'#aa7948');box(g,8,8,400,316,'#163744');
  for(let i=0;i<15;i++)star(g,27+i*26,33+13*(i%2),i%3?s.spec.color:gold);
  box(g,10,269,396,46,'#102332');box(g,10,269,396,3,gold);
  g.save();g.translate(110,271);g.scale(1.65,1.65);g.translate(-teacher,-ground);
  LeafRoads.drawMentor(g,s.job,teacher,0);g.restore();
  g.drawImage(tile(s.job,true),209,63,192,208);
  for(let n=0;n<s.spec.course.length;n++)gem(g,208+(2*n+1-s.spec.course.length)*15,294,8,10,s.spec.color);
  return canvas;
 }
 function sprite(g,s,x,t,active,lit,hurt){
  if(x<cam-84||x>cam+W+84)return;
  g.save();g.imageSmoothingEnabled=false;g.translate(x,ground);
  box(g,-34,-1,68,4,'#271d2d70');box(g,-27,-3,54,6,'#29172191');
  if(active){
   const y=-111+Math.round(Math.sin(t*5)*3);
   for(let i=0;i<4;i++){
    box(g,-12+2*i,y+i*3,24-i*4,4,ink);
    box(g,-10+2*i,y+i*3,20-i*4,2,gold);
   }
   for(let i=0;i<3;i++){
    const a=t*2+i*2.1;
    star(g,Math.round(Math.cos(a)*40),-55+Math.round(Math.sin(a)*32),s.spec.color);
   }
  }
  g.drawImage(tile(s.job,lit||active),-48,-104);
  if(s.job==='archer')for(let i=0;i<s.n;i++){
   const x=2+4*i,y=-58+i*4;
   for(let n=0;n<10;n++)box(g,x-4*n-4,y-n,5,2,n%2?gold:light);
   box(g,x-47,y-13,12,6,'#38534f');box(g,x-47,y-13,9,2,'#a0ed6d');
  }
  if(hurt>.15)star(g,0,-54,'#ffffff');
  if(lit&&!active)star(g,0,-94+Math.round(2*Math.cos(t*4)),gold);
  g.restore();
 }
 function slime(g,m,t){
  if(!m?.cityTarget)return false;
  if(valid(visit)&&m===visit.target){
   // game.js wraps monster sprites around their feet at 1.10×. Match idle props.
   const scale=typeof fieldArtScale==='undefined'?1:fieldArtScale.monster;
   g.save();g.translate(m.x,m.y);g.scale(1/scale,1/scale);g.translate(-m.x,-m.y);
   sprite(g,visit,m.x,reduced?.matches?0:t,!visit.burst,!!visit.burst,m.hurt);
   g.restore();
  }
  return true;
 }
 function mark(g,s,t){
  const x=station(s),r=radius(s),ok=onMark(s),color=ok?s.spec.color:gold;
  if(x<cam-90||x>cam+W+90)return;
  box(g,x-r,ground-3,2*r,9,ink);box(g,x-r,ground-1,2*r,4,color);
  for(let i=-1;i<=1;i+=2){
   const edge=x+i*r;
   box(g,edge-3,ground-16,6,22,ink);box(g,edge-1,ground-14,2,16,color);
   gem(g,edge,ground-20,6,8,ink);gem(g,edge,ground-20,4,6,color);
   if(!ok)star(g,edge,ground-36+Math.round(Math.sin(t*4)*3),light);
   if(s.job==='fighter'){
    box(g,x+i*9-5,ground-16,10,14,'#633420');
    box(g,x+i*9-5,ground-21,10,10,light);box(g,x+i*9-4,ground-9,8,5,light);
   }
  }
 }
 function guide(s){
  const k=Story.control('basic'),turn=currentX(s)>=p.x?'→':'←';
  if(s.job==='mage')return turn+'  빛나는 수정등에 '+k+' 기본 공격';
  if(!onMark(s))return (p.x<station(s)?'→':'←')+(s.job==='archer'?'  금빛 선 안에 서기':'  북 옆 발자국 밟기');
  if(s.job==='archer'&&!p.equipment?.weapon)return '활을 장착하고 금빛 선에서 쏘기';
  return turn+'  '+(s.job==='archer'?k+' 발사 후 명중까지 멈추기':k+' 기본 공격으로 북 치기');
 }
 function constellation(g,s,t){
  // A line of stardust remains between lamps already lit, below the names.
  const course=s.spec.course;
  for(let j=1;j<s.n;j++){
   const a=course[j-1],b=course[j],n=Math.round(Math.abs(b-a)/11);
   for(let i=1;i<n;i++){
    const u=i/n,x=Math.round(a+(b-a)*u);
    if(x<cam||x>cam+W)continue;
    const y=ground-60+Math.round((j===2?30:-21)*Math.sin(u*Math.PI));
    if((i-Math.floor(t*10))%13===0)star(g,x,y,light);
    else box(g,x-1,y-1,3,3,i%2?'#fff8baca':'#8bfffde1');
   }
  }
 }
 function draw(g,t,canPrompt,tag){
  const s=visit;
  if(!valid(s))return;
  const {spec,n,burst}=s,won=n===spec.course.length,time=reduced?.matches?0:t;
  g.save();
  if(s.job==='mage'&&n>1)constellation(g,s,time);
  for(const x of spec.objects){
   if(x===s.target?.x)continue;
   let lit=won;
   for(let i=0;i<n&&!lit;i++)lit=(s.job==='archer'?1450:Math.abs(spec.course[i]))===x;
   sprite(g,s,x,time,false,lit,0);
  }
  if(s.playing&&!burst&&s.job!=='mage')mark(g,s,time);
  if(burst&&burst.x>=cam-90&&burst.x<=cam+W+90){
   const a=burst.age/.32;
   g.save();g.globalAlpha=1-a;
   for(let i=0;i<12;i++){
    const d=(reduced?.matches?24:16+a*(44+12*(i%2))),angle=i*Math.PI/6;
    star(g,burst.x+Math.round(Math.cos(angle)*d),ground-52+Math.round(Math.sin(angle)*d),i%2?spec.color:gold);
   }
   g.restore();
  }
  if(canPrompt){
   if(!s.playing&&!s.praise&&!celebrating(s,4000)&&Math.abs(p.x-teacher)<=245)
    tag(g,teacher,365,(nearby()?Story.control('talk')+'  ':'')+(won?'다시 연습':'선택 훈련 · '+spec.title),light);
   if(s.playing||s.praise>0){
    const x=Math.round(cam+W*.48),y=p.y<ground-56?304:367;
    const text=won?spec.finish+' · 교관과 다시 연습':(n+' / '+spec.course.length+'   '+guide(s));
    tag(g,x,y,text,s.wrong?'#ffdf98':won?light:spec.color);
   }
  }
  g.restore();
 }
 // A live target must stay visible behind the keyboard, even when the
 // player's feet are out of range of the same HUD. No global HUD changes.
 function bounds(px,py){
  const s=visit;
  if(!valid(s)||!s.playing&&!s.praise)return;
  const x=px+(s.target?.x??p.x)-p.x,y=py+ground-p.y;
  return {x,y,left:x-52,right:x+52,top:y-122,bottom:y+4};
 }
 return Object.freeze({enter,talk,draw,slime,hit,tick,bounds,active:()=>valid(visit)&&(visit.playing||visit.asking||visit.praise>0),images:()=>[]});
})();
