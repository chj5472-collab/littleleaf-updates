'use strict';
window.LeafFinale=(()=>{
 const {rows,lines,ending,origins}=LastLeaf;
 const atlas=new Map();
 function artFor(c,type){
  if(typeof Image==='undefined')return;
  const key=type+'-'+c;
  if(!atlas.has(key)){
   const image=new Image();image.src='assets/story/finale/'+key+'.webp';
   atlas.set(key,image);
   if(atlas.size>5)atlas.delete(atlas.keys().next().value);
  }
  return atlas.get(key);
 }
 function drawKeeper(m,c){
  const sprite=artFor(c,'boss');if(!sprite?.naturalWidth)return;
  const action=m.warn||m.strikeEnd>time;
  const row=!m.alive?3:action?0:m.walking?1:2;
  const frame=row===3?Math.max(0,Math.min(3,Math.floor((.9-m.death)*5))):row===0?m.warn?Math.min(2,Math.floor(3*(1-m.warn.t/m.warn.delay))):3:Math.floor((time+m.seed)*(row===1?7:3))%4;
  const size=[248,235,248,246,233,226][c];
  ctx.save();ctx.translate(m.x,Math.floor(m.y));ctx.scale(m.facing===1?-1:1,1);
  if(m.hurt>.17)ctx.filter='brightness(1.55)';
  ctx.drawImage(sprite,frame*288+2,row*288+2,284,284,-size/2,-size+Math.round(size*.09),size,size);
  ctx.restore();
 }
 const art=['archer/trail','archer/moss','archer/ravine','archer/heart','mage/alley','mage/canal','mage/plaza','mage/vault','fighter/bamboo','fighter/court','fighter/pass','fighter/peak','warrior/yard','warrior/armory','warrior/gate','warrior/citadel'];
 const palette=[[0,1,2,3],[4,5,6,7],[8,9,10,11],[12,13,14,15],[3,5,14,7],[2,4,10,15]];
 const relics=['명부 조각','봉인된 편지','밤나무 바퀴살','신호화로','낡은 문고리','검은 잎맥'];
 const homes={warrior:'dawnwall',mage:'vowelspring',archer:'nightpine',fighter:'openhand'};
 const home=()=>MAPS.findIndex(m=>m.journey?.key===homes[p.job]&&m.journey.i===0);
 const id=(c,s)=>'finale_'+c+'_'+s,idx=(c,s)=>Story.ids[id(c,s)];
 const now=()=>MAPS[p.map],near=x=>Math.abs(p.x-x)<=98&&Math.abs(p.y-GROUND)<20;
 const pos=[740,1590,2430],min=(c,s)=>30+c*5+[0,0,2,3,5][s],goal=(c,s)=>[0,42+c*4,0,55+c*5,1][s];
 const current=()=>p.story?.journal?.finale;
 const permitted=()=>!!(p.story&&p.job&&p.secondJob&&p.level>=30);
 const record=(s,c)=>s.books[c]??={step:0,first:0,last:0,clues:[],boss:0};
 const dest=(c,s)=>s.step===5||s.step===6?0:s.step;
 let pending=null,hover=0;
 function install(maps,ids){
  if(ids[id(0,0)]!=null)return;
  for(const r of rows)for(let stage=0;stage<5;stage++){
   const c=r.chapter,key=id(c,stage),n=stage===0?0:stage-1;
   const [job,artName]=art[palette[c][n]].split('/');
   const field={job,art:artName,size:stage===4?150:78};
   if(stage===0){
    const [townJob,townArt]=art[[1,6,9,14,0,7][c]].split('/');
    Object.assign(field,{job:townJob,art:townArt});
   }
   const width=stage===0?1780:stage===4?1710:3200+((c+stage)%3)*260;
   const platforms=[];
   if(stage&&stage<4)for(let k=0;k<4;k++){
    const lane=(width-740)/4;
    const x=375+Math.round(k*lane)+(k%2?35:-10),w=Math.min(Math.floor(lane-65),[330,570,300,500,635,410,380][(k*2+c+stage)%7]);
    platforms.push({x,y:GROUND-89-((c+k*3+stage)%4)*9,w});
    if((k+c+stage)%3!==0)platforms.push({x:x+42,y:platforms.at(-1).y-104,w:w-68});
    if(k===1&&(stage+c)%2===0)platforms.push({x:x+80,y:GROUND-295,w:Math.round(lane*1.55)});
   }
   const m={storyId:key,name:r.places[stage],mob:r.monsters[n],range:'Lv.'+min(c,stage),min:min(c,stage),width,platforms,
    music:stage===4&&c===5?'memory6':stage===4?'kingCourt':'memory'+c,finale:{chapter:c,stage,field,region:r.places[0]},skin:0,groundY:GROUND,npcs:[],localLinks:[]};
   if(!stage){
    m.npcs=[{x:400,y:GROUND,npcId:'otto',npcName:'원정 대장간'},{x:650,y:GROUND,npcId:r.speaker[0],npcName:r.speaker[1]}];
    m.spring={id:'spring_'+key,x:1040,y:GROUND,rangeX:90,rangeY:25,art:'roots',name:r.places[0]+' 생명의 샘',regionId:key,baseY:552,soundRangeX:740};
    Windhaven.data.springs[m.spring.id]=m.spring;
   }
   if(stage||c)m.localLinks.push({x:150,to:stage?id(c,stage-1):id(c-1,4),dir:-1,arrival:stage===1?1470:stage?maps[ids[id(c,stage-1)]].width-310:1400});
   if(stage<4||c<5)m.localLinks.push({x:width-150,to:stage===4?id(c+1,0):id(c,stage+1),dir:1,arrival:310});
   m.leafField=renderer(m);ids[key]=maps.push(m)-1;
  }
 }
 function renderer(m){
  const {field,stage,chapter:c}=m.finale;
  function images(){
   const parts=new Set(['floor']);
   if(stage&&stage!==4)parts.add('monster');
   for(const b of m.platforms)parts.add(fieldLedgePart(field,b.w));
   return [artFor(c,'horizon'),stage===4&&artFor(c,'boss'),...Array.from(parts,k=>trainingFieldImage(field,k)),...m.npcs.map(n=>LeafGateCast.image(n.npcId)),...(!stage?[Windhaven.springImage()]:[])].filter(Boolean);
  }
  function draw(g,view,w,t){
   const bg=artFor(c,'horizon');
   g.fillStyle='#172339';g.fillRect(0,0,w,H);
   if(bg?.naturalWidth){
    const sw=Math.min(bg.naturalWidth,bg.naturalHeight*w/600),x=Math.max(0,Math.min(1,view/(m.width-w)))*(bg.naturalWidth-sw);
    g.drawImage(bg,x,0,sw,bg.naturalHeight,0,0,w,610);
   }
   g.fillStyle=['#27678830','#45308a32','#ec933624','#6d211e3a','#13244262','#1a082c70'][c];g.fillRect(0,0,w,H);
   g.save();g.translate(-view,0);drawFieldTerrain(field);g.restore();
   g.fillStyle=['#c7ff9a','#a5f2ff','#fff2bd','#ffae69','#e0f4ff','#dfaeff'][c];
   for(let i=0;i<32;i++){
    const x=((i*157+t*(10+c*2)-view*.45)%w+w)%w,y=(i*49+Math.sin(t+i)*21)%560;
    g.globalAlpha=.46+.29*Math.sin(t*2+i);g.fillRect(Math.round(x),Math.floor(y),i%3+1,2);
   }
   g.globalAlpha=1;return true;
  }
  return {images,draw,slime:()=>false,enter(){},burst(){}};
 }
 function restore(){
  if(!permitted())return;
  const place=Story.ids[p.story.place];
  if(MAPS[place]?.finale)p.map=place;
 }
 function begin(){
  if(!started||!permitted()||menuOpen||typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit||current()||StoryEvents.active())return false;
  const journal=p.story.journal??={version:1,entries:{},pins:[],muted:[]};
  journal.finale={version:1,chapter:0,books:[],ended:false};record(journal.finale,0);
  loadMap(idx(0,0));msg('물길에 쓴 이름 · 신호수 린에게 말을 걸어 보세요.');return true;
 }
 function monster(map,x,y,k,boss=false){
  const {chapter:c,stage}=map.finale,level=map.min,l=level-30;
  const hp=Math.round((235+l*19+l*l*.68)*(boss?46+c*4:k%11===10?1.65:1));
  return {...spawn(x,y),name:map.mob,level,monsterId:map.storyId+'_mob',finale:true,finaleBoss:boss,boss,
   hp,maxHP:hp,touch:Math.round((18+l*.94)*(boss?1.5:1)),xp:Math.ceil(xpToNextLevel(level)/(58+5*c)),paid:false,
   finaleRematch:!!current()?.books[c]?.boss,cd:boss?2.5:2+k%4,cycle:k,mode:stage===4?c:(stage+c)%6};
 }
 function enter(){
  const map=now(),{stage,chapter:c}=map.finale,s=current();mobs=[];
  if(!s||!stage)return;
  const a=record(s,c);
  if(stage===4){
   if(a.step===4&&p.level>=min(c,4))mobs.push(monster(map,1120,GROUND,0,true));
   return;
  }
  for(let x=530;x<map.width-340;x+=225)mobs.push(monster(map,x,GROUND,mobs.length));
  for(const b of map.platforms)for(let i=0,n=b.w>460?3:b.w>310?2:1;i<n;i++)mobs.push(monster(map,b.x+b.w*(i+1)/(n+1),b.y,mobs.length));
 }
 function returnGate(){
  if(p.map===home())return 850;
  const m=now();if(!m.spring||m.spring.dry||m.finale||['fire','ruins'].includes(m.storyId))return null;
  const occupied=[...(m.npcs||[]),...(m.localLinks||[]),...(m.fieldLinks||[]),m.spring];
  for(const dx of [230,-230,410,-410,600,-600]){
   const x=m.spring.x+dx;
   if(x>290&&x<m.width-290&&occupied.every(o=>Math.abs(o.x-x)>150))return x;
  }
  return null;
 }
 function nextStop(map){
  if(!map?.finale||!current())return;
  if(!now().finale)return rows[current().chapter].places[0];
  if(map===now())return;
  const f=now().finale,goal=map.finale;
  if(!f.stage&&current().chapter>0&&goal.chapter===current().chapter&&f.chapter!==goal.chapter)return '기억의 길';
  const right=goal.chapter*5+goal.stage>f.chapter*5+f.stage;
  return MAPS[Story.ids[now().localLinks.find(e=>e.dir===(right?1:-1))?.to]]?.name;
 }
 function portal(){
  if(!permitted()||!current()||Story.paused||window.leafLoading||menuOpen)return false;
  if(!now().finale){
   const x=returnGate();if(x==null||!near(x))return false;
   loadMap(idx(current().chapter,0));return true;
  }
  const {chapter:c,stage}=now().finale;
  if(!c&&!stage&&near(150)){
   const back=home();if(back>=0){loadMap(back);p.x=850;cam=cameraForPlayer();save()}else msg('귀환 지점을 찾을 수 없어요.');return true;
  }
  if(c===5&&stage===4&&near(now().width-150)){
   loadMap(idx(5,0));return true;
  }
  return Story.useLocalPortal();
 }
 function stepHint(c,a){
  const r=rows[c],s=a.step;
  if(s===0)return r.speaker[1]+' 만나기';
  if(s===1||s===3)return r.monsters[s-1]+' 토벌';
  if(s===2)return relics[c]+' 조사';
  if(s===4)return p.level<min(c,4)?min(c,4)+'레벨 달성':r.monsters[3]+' 저지';
  return r.speaker[1]+'에게 보고';
 }
 function log(){
  const s=current();if(!s||!permitted())return [];
  return rows.slice(0,s.chapter+1).map((r,c)=>{
   const a=record(s,c),step=a.step,done=step===6;
   const gate=step===4&&p.level<min(c,4),d=gate?3:dest(c,a),map=idx(c,d);
   const count=gate?p.level:step===1?a.first:step===3?a.last:step===2?a.clues.length:done?1:0;
   const total=gate?min(c,4):step===2?3:goal(c,d)||1;
   const label=done?'기록 복원':stepHint(c,a);
   return {id:'lastleaf:'+c,type:'main',title:r.title,level:r.level,map,region:MAPS[map].name,npc:r.speaker[1],npcId:r.speaker[0],
    status:done?'completed':step===5?'ready':'active',claimed:done,description:label,objectives:[{kind:gate?'level':d===2?'inspect':d?'kill':'talk',label,count,total}],
    reward:{xp:reward(c),coins:600+200*c,items:[]}};
  });
 }
 const reward=c=>Math.round(xpToNextLevel(min(c,4))*.2);
 function board(){
  if(!now().finale||!current())return false;
  const q=log().at(-1),o=q?.objectives[0];
  if(!q||q.claimed){$('questPanel').hidden=true;return true}
  const panel=$('questPanel');
  if(panel.dataset.ready!==q.id){panel.open=true;panel.dataset.ready=q.id}
  panel.hidden=false;$('questTitle').textContent=q.title;
  $('questText').textContent=q.region+' · '+o.label;$('count').textContent=o.count+' / '+o.total;
  $('questProgress').max=o.total;$('questProgress').value=o.count;return true;
 }
 function next(s,c,a){
  if(a.step>=6)return;
  a.step++;save();hud();
  if(a.step<6)msg(rows[c].places[dest(c,a)]+' · '+stepHint(c,a));
 }
 function killed(m){
  if(!m.finale||m.alive||m.paid||!mobs.includes(m)||!now().finale)return;
  const {chapter:c,stage}=now().finale,s=current(),a=record(s,c);
  m.paid=true;window.LeafLife?.recordKill?.(m);window.LeafJobChapters?.masteryKill?.(m);m.t=8;m.warn=null;p.kills=(p.kills||0)+1;
  const first=window.LeafFirstJob?.roll(p,activeCharacterSlot,now(),m);
  Story.scatter(m,{coins:m.finaleBoss?220+45*c:7+c,first});
  if(m.finaleBoss){
   a.boss++;
   if(a.step===4&&c===s.chapter){gainXP(reward(c));next(s,c,a)}
   else{msg('재도전 승리 · 전리품을 확인하세요.');save()}
  }else{
   const gap=Math.max(0,p.level-m.level-3);
   gainXP(Math.max(1,Math.round(m.xp*Math.max(.1,1-gap*.15))));
   if(a.step===stage&&(stage===1||stage===3)){
    const key=stage===1?'first':'last';
    if(++a[key]===goal(c,stage)){gainXP(Math.round(xpToNextLevel(now().min)*.2));next(s,c,a)}
   }
  }
 }
 function tick(dt){
  if(!now().finale||!current())return;
  const {stage,chapter:c}=now().finale;
  if(stage&&stage<4)for(let i=0;i<mobs.length;i++){
   const m=mobs[i];if(!m.alive&&m.t<=0)mobs[i]=monster(now(),m.home,m.base,i);
  }
  if(stage===4&&!mobs.length&&current().books[c]?.step===4&&p.level>=min(c,4))enter();
 }
 function strike(m,dt){
  if(!m.alive||m.stun>0&&!m.boss)return false;
  if(!m.finaleBoss&&(p.x<365||p.x>WORLD-365)){m.warn=null;return false}
  const boss=m.finaleBoss,phase=m.hp>m.maxHP*.66?0:m.hp>m.maxHP*.33?1:2;
  if(!m.warn){
   if((m.cd-=dt)>0||Math.abs(p.x-m.x)>(boss?1120:380)||!boss&&Math.abs(p.y-m.y)>90)return false;
   const patterns=[[2,0,2,3],[4,0,3,4],[1,5,1,2],[2,1,6,0],[4,6,5,3],[3,5,6,4,1,2]];
   const order=patterns[m.mode];
   const k=boss?order[(m.cycle++ +phase)%order.length]:m.mode%3;
   const delay=boss?1.38-phase*.12:.95;
   const gap=Math.max(210,Math.min(WORLD-210,p.x+(p.x>WORLD/2?-170:170)));
   const zones=k===4?[[gap/2-70,gap/2-20],[(WORLD+gap)/2+70,(WORLD-gap)/2-20]]:k===5?[[m.x-280,160],[m.x+280,160]]:k===6?[[m.x,125],[p.x,100],[WORLD-p.x,90]]:k===0?[[p.x,boss?116:60]]:k===1?[[m.x+(p.x<m.x?-1:1)*120,140]]:k===2?[[m.x,boss?440:110]]:[[p.x,78],[p.x-220,78],[p.x+220,78]];
   m.warn={zones,delay,t:delay,k,y:m.y};if(boss){m.facing=Math.sign(p.x-m.x)||1;m.strikeFacing=m.facing}return false;
  }
  const w=m.warn;w.t-=dt;if(w.t>0)return false;
  m.warn=null;m.strikeEnd=time+.4;m.strikeFacing=m.facing=Math.sign(p.x-m.x)||1;m.cd=boss?2.8-phase*.55:4.4;
  if(w.k===1){
   const ledge=m.base===GROUND?null:platforms.find(b=>b.y===m.base&&m.home>=b.x&&m.home<=b.x+b.w);
   const x=Math.min(ledge?ledge.x+ledge.w-22:WORLD-415,Math.max(ledge?ledge.x+22:415,w.zones[0][0]));
   m.x=x;if(m.boss)m.home=x;
  }
  if(immune<=0&&Math.abs(p.y-w.y)<(w.k===2?28:74)&&w.zones.some(([x,r])=>Math.abs(x-p.x)<r)){
   leafSound.play('hit');return true
  }
  return false;
 }
 function drawEnemy(m){
  const f=now().finale;
  if(m.warn){
   ctx.save();const w=m.warn;
   for(const [x,r] of w.zones){
    ctx.fillStyle='#a9202044';ctx.fillRect(x-r,w.y-(w.k===2?28:74),r*2,w.k===2?28:74);
    ctx.fillStyle='#ffad55';ctx.fillRect(x-r,w.y-5,r*2,4);ctx.fillStyle='#ff4d35';ctx.fillRect(x-r,w.y-9,2*r*(1-w.t/w.delay),4);
   }
   ctx.restore();
  }
  if(m.boss)drawKeeper(m,f.chapter);else drawFieldMonster(f.field,m);drawFireballBurn(m);drawMobHealth(m,m.boss?192:98);
  if(!m.boss||!m.alive)return;
  ctx.save();ctx.translate(StoryCamera.left(),0);
  ctx.fillStyle='#180f24ed';ctx.fillRect(W/2-258,38,516,38);
  ctx.fillStyle='#a73150';ctx.fillRect(W/2-254,62,508*m.hp/m.maxHP,9);
  ctx.textAlign='center';ctx.font='bold 15px "Malgun Gothic",sans-serif';ctx.fillStyle='#ffefcb';
  ctx.fillText(m.name+'  '+Math.ceil(m.hp/m.maxHP*100)+'%'+(m.warn?'  ·  '+['낙인','돌파','충격파 · 점프','세 갈래 메아리','여백으로 이동','양날 · 안쪽으로','거울 낙인'][m.warn.k]:''),W/2,56);ctx.restore();
 }
 function mark(x,y,label){
  ctx.save();ctx.fillStyle='#ffdf8e';ctx.translate(x,y+Math.sin(time*3)*4);ctx.rotate(Math.PI/4);ctx.fillRect(-7,-7,14,14);
  ctx.fillStyle='#42665c';ctx.fillRect(-4,-4,8,8);ctx.restore();Story.npcName(ctx,label,x,y-25);
 }
 function draw(){
  if(!permitted()||!current())return;
  const map=now(),f=map.finale,s=current();
  if(!f){const x=returnGate();if(x!=null)drawTravelPortal(x,rows[s.chapter].places[0]);return}
  const {chapter:c,stage}=f,r=rows[c],a=s.books[c];
  for(const e of map.localLinks)drawTravelPortal(e.x,MAPS[Story.ids[e.to]].name,'이동',140,stage===3&&e.dir===1);
  if(c===0&&!stage&&home()>=0)drawTravelPortal(150,MAPS[home()].name,'귀환');
  if(stage===4&&c===5)drawTravelPortal(map.width-150,r.places[0],'귀환');
  if(!stage){
   window.LeafJobChapters?.masteryDraw?.(ctx);
   for(const n of map.npcs){
    LeafGateCast.draw(ctx,n.npcId,n.x,GROUND,time,p.x>n.x?1:-1);
    Story.npcName(ctx,n.npcName,n.x,GROUND-148,undefined,n.x===650&&a&&(a.step===0||a.step===5)?a.step?'report':'offer':null);
   }
   Windhaven.fieldSpring(ctx,StoryCamera.left(),W);LeafSprings.draw(ctx);
   if(s.chapter>0)mark(1340,GROUND-78,'기억의 길 · '+rows[c===s.chapter?0:s.chapter].places[0]);
   if(s.ended&&c===5)mark(840,GROUND-75,'에필로그 다시 보기');
  }else if(stage===2&&a?.step===2){
   pos.forEach((x,i)=>{if(!a.clues.includes(i))mark(x,GROUND-65,relics[c]+' 조사')});
  }else if(stage===4&&!mobs.some(m=>m.alive)){
   mark(760,GROUND-92,a?.step>=5?'귀환 · '+r.places[0]:a?.step===4?min(c,4)+'레벨 필요':'앞선 의뢰를 마쳐 주세요');
   if(a?.boss)mark(1010,GROUND-92,'수호자 재도전');
  }
 }
 const dialogue=text=>({type:'dialogue',lines:lines(text)});
 function credits(){
  return [{type:'fade',opacity:1,ms:1100},{type:'actor',ms:4200,update:t=>{
   const el=document.getElementById('lastleaf-credits');if(el)el.style.opacity=String(Math.min(1,t*6,(1-t)*6));
  }},{type:'fade',opacity:0,ms:900}];
 }
 async function play(steps,commit,final=false){
  if(pending)return;
  const owner=p,slot=activeCharacterSlot,map=p.map,s=current(),token={};pending=token;
  let card;
  try{
   if(final&&typeof document!=='undefined'){
    card=document.createElement('div');card.id='lastleaf-credits';
    card.style.cssText='position:absolute;inset:0;background:#071a19;color:#ffe8ac;font:bold clamp(18px,3vw,48px) Georgia,serif;display:grid;place-content:center;white-space:pre-line;line-height:1.8;text-align:center;opacity:0;pointer-events:none;z-index:30';
    card.textContent='LITTLE LEAF\n내일, 다시 햇살잎에서\n\n기획 · 제작   효진\n모험가   '+custom.name;
    document.getElementById('leaf-scene').append(card);
   }
   const result=await StoryEvents.play(steps);
   if(!['complete','skip'].includes(result)||p!==owner||activeCharacterSlot!==slot||p.map!==map||current()!==s)return;
   commit();save();hud();
  }finally{card?.remove();if(pending===token)pending=null}
 }
 function epilogue(){return [dialogue(ending[0]),{type:'wait',ms:850},dialogue(ending[1]),...credits(),dialogue(ending[2])]}
 function talk(){
  if(!now().finale||!permitted()||!current()||Story.paused||window.leafLoading||menuOpen||pending)return false;
  const {chapter:c,stage}=now().finale,s=current(),a=record(s,c),r=rows[c];
  if(stage===0){
   if(near(400)){window.LeafFirstWorkshop?.open(400);return true}
   if(near(1040))return LeafSprings.interact();
   if(near(1340)&&!near(1190)&&s.chapter>0){loadMap(idx(c===s.chapter?0:s.chapter,0));return true}
   if(near(840)&&s.ended&&c===5){void play(epilogue(),()=>{},true);return true}
   if(!near(650))return false;
   if(c>s.chapter){msg('먼저 '+rows[s.chapter].places[0]+'의 기록을 복원하세요.');return true}
   if(a.step===0){
    const intro=c===0?'나 '+origins[p.job]+'|':'';
    void play([dialogue(intro+r.begin)],()=>next(s,c,a));
   }else if(a.step===5){
    const final=c===5;
    void play([dialogue(r.report),...(final?epilogue():[])],()=>{
     if(a.step!==5)return;
     a.step=6;p.coins+=600+c*200;gainXP(reward(c));
     if(final){s.ended=true;msg('엔딩 · 내일을 고르는 사람  |  모험을 계속할 수 있습니다.')}
     else{record(s,++s.chapter);msg(rows[s.chapter].places[0]+' · 기억의 길로 이동하세요.')}
    },final);
   }else msg(a.step===6?'오늘의 이야기는 기록에 남았습니다.':stepHint(c,a));
   return true;
  }
  if(stage===2&&a.step===2&&s.chapter===c){
   const i=pos.findIndex((x,j)=>near(x)&&!a.clues.includes(j));
   if(i<0)return false;
   const claim=()=>{
    if(a.clues.includes(i))return;
    a.clues.push(i);gainXP(Math.round(xpToNextLevel(r.level+2)*.12));
    if(a.clues.length===3)next(s,c,a);else{msg(relics[c]+' '+a.clues.length+' / 3');save();hud()}
   };
   if(a.clues.length===2)void play([dialogue(r.clue)],claim);else claim();
   return true;
  }
  if(stage===4&&!mobs.some(m=>m.alive)&&a.boss){
   if(near(760)){loadMap(idx(c,0));return true}
   if(near(1010)){mobs=[monster(now(),1120,GROUND,0,true)];return true}
  }
  return false;
 }
 return {install,begin,nextStop,returnGate,restore,enter,portal,talk,draw,drawEnemy,board,log,strike,tick,killed,goal};
})();
