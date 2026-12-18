'use strict';
// Field ownership stays separate from the chapter receipts and dialogue scripts.
window.LeafRoads=(()=>{
 const routes={warrior:['stonewind','ashgate','frostkeep','dawnwall'],mage:['stillwater','wordfall','unbound','vowelspring'],
  archer:['pinewatch','reedveil','saltflight','nightpine'],fighter:['emberstep','tidebreak','cinderpit','openhand']};
 const books=new Map(),ids=new Map(),sheets=new Map();
 const current=()=>MAPS[p.map],ground=()=>Math.abs(p.y-GROUND)<20,close=(x,r=110)=>ground()&&Math.abs(p.x-x)<=r;
 const actorX=()=>current().width/2;
 const siteX=(n,total)=>Math.round(520+(current().width-1040)*n/(total+1));
 const index=id=>ids.get(id);
 function near(map,id){
  if(current().storyId!==map)return false;
  const q=objective();
  if(!q||q.map!==map)return false;
  if(q.kind==='talk')return id===q.target&&close(actorX(),150);
  if(q.kind!=='inspect')return false;
  const n=Number(id.slice(id.lastIndexOf('_')+1));
  return n>=1&&n<=q.total&&id===q.target+'_'+n&&close(siteX(n,q.total),96);
 }
 let cached;
 function objective(){
  const api=LeafJobChapters.active();
  if(!api)return;
  const state=p.story?.[api.key],training=p.rewards?.[ROUTE_FIELDS[p.job]?.[0]];
  if(cached?.p===p&&cached.api===api&&cached.state===state&&cached.level===p.level&&cached.training===training&&cached.q)return cached.q;
  const q=api.current();cached={api,p,state,training,level:p.level,q};return q;
 }
 function sheet(n){
  if(!sheets.has(n)){const img=new Image();img.src='assets/story/roads30/'+n+'.webp';sheets.set(n,img)}
  return sheets.get(n);
 }
 function install(){
  if(books.size)return;
  Object.entries(routes).forEach(([job,keys],style)=>keys.forEach((key,part)=>{
   const api=window['Leaf'+key[0].toUpperCase()+key.slice(1)],plan=api.plan();
   const [room,...areas]=Object.keys(plan.places),level=10+part*5;
   const book={job,key,style,part,level,api,room,areas,plan};
   books.set(key,book);
   areas.forEach((id,i)=>{
    if(ids.has(id))throw Error('Duplicate field '+id);
    const quests=plan.rows.filter(q=>q.map===id),min=Math.min(...quests.map(q=>q.level));
    const width=i===0?2500:i===6?1980:2460+((i+part+style)%4)*180;
    const platforms=i&&i!==6?Array.from({length:3},(_,k)=>({x:450+k*(width-1100)/2,y:460-((part+k+i)%3)*32,w:260})): [];
    for(const b of platforms.slice())if(b.y<460)platforms.push({x:b.x-150,y:480,w:142});
    const journey={key,i,style,part,job},map={returnBlocked:i===6,returnLinks:[Story.ids.windhaven],journey,name:plan.places[id],storyId:id,min,range:'Lv.'+min,
     width,platforms,skin:0,hp:120+(min-10)*24,xp:0,touch:9+min,goal:0,
     music:i===6?['crystalHeart','kingCourt','expedition','crystalHeart'][part]:i?['warrior','starCrystal','archer','fighter'][style]:['branArmoury','mageStudy','rianLookout','danTemple'][style],
     leafField:{draw,slime,images:()=>[sheet(style),...(!i?[Windhaven.springImage()]:[])],enter(){},burst(){}}};
    if(!i){
     const spring=map.spring={id:'spring_'+key,regionId:id,x:530,y:574,rangeX:100,rangeY:20,baseY:552,art:'roots',soundRangeX:740};
     Windhaven.data.springs[spring.id]=spring;
    }
    ids.set(id,MAPS.push(map)-1);
   });
   if(!api.bind({index,near}))throw Error('Unbound fields '+key);
  }));
 }
 function entry(){
  return p.job&&[Story.ids.ridge,ROUTES[p.job],ROUTE_FIELDS[p.job]?.[0]].includes(p.map);
 }
 function gates(){
  const j=current().journey;
  if(!j&&!entry())return [];
  const api=LeafJobChapters.active(),book=books.get(api?.key),q=objective(),out=[];
  const gate=(x,to)=>{if(to!=null&&to!==p.map)out.push({x,to})};
  if(j)gate(126,j.i&&book?.key===j.key?index(book.key):Story.ids.ridge);
  if(!q||!book)return out;
  const to=q.map===book.room?(book.part?Story.ids.ridge:ROUTES[book.job]):index(q.map);
  if(j)gate(current().width-154,to);
  else if(to!==p.map)gate(current().leonX?854:current().room?550:792,to);
  return out;
 }
 function portal(){
  if(!current().journey&&!entry())return false;
  if(Story.paused||window.leafLoading||menuOpen||p.hp<=0)return false;
  const door=gates().find(d=>close(d.x,103));
  if(!door)return false;
  loadMap(door.to);save();hud();msg(MAPS[door.to].name);return true;
 }
 const status=()=>p.story[current().journey.key];
 const count=()=>status()?.count||0;
 function ready(){
  if(!current().journey||!ground())return false;
  const q=objective();
  return !!q&&q.map===current().storyId&&(q.kind==='talk'?near(q.map,q.target):count()===q.total);
 }
 function talk(){
  if(!started||Story.paused||menuOpen||window.leafLoading||p.hp<=0)return;
  if(current().spring&&LeafSprings.interact())return;
  const q=objective();
  if(!q||q.map!==current().storyId)return msg('빛나는 길표지를 따라 이동하세요.');
  if(!ground())return msg('바닥에 내려와 대화하세요.');
  if(!ready()&&q.kind==='inspect'){
   const n=Array.from({length:q.total},(_,i)=>i+1).find(i=>close(siteX(i,q.total),96));
   if(!n)return msg(q.label);
   const key=q.target+'_'+n;
   if(!LeafJobChapters.active().record(activeCharacterSlot,q.id,{kind:'inspect',key}))return msg('이미 조사했거나 순서가 달라요.');
   leafSound.play('portal');
   if(!ready())return msg(q.label+'  '+count()+' / '+q.total);
  }
  if(ready())return StoryTrial.chapterTalk(false,true);
  msg(q.label);
 }
 function board(){
  const j=current().journey;
  if(!j&&!entry())return false;
  const q=objective(),door=gates().at(-1);
  if(!j&&!door)return false;
  const panel=$('questPanel'),here=q?.map===current().storyId&&!!j;
  panel.hidden=false;
  const label=q?.id||'road-exit';
  if(panel.dataset.ready!==label){panel.dataset.ready=label;panel.open=true}
  $('questTitle').textContent=q?.title||current().name;
  $('count').textContent=here?count()+' / '+q.total:'직업 이야기';
  const n=here&&q.order?.[count()]?.split('_').pop();
  $('questText').textContent=here?(ready()?'대화 · '+Story.control('talk'):q.label+(n?' · '+n+'번부터':'')+(q.kind!=='kill'?'  '+Story.control('talk'):'')):
    (door?(door.x<200?'← ':'→ ')+MAPS[door.to].name+' · '+Story.control('dropThrough'):'전망대로 돌아가세요.');
  $('questProgress').max=q?.total||1;$('questProgress').value=here?count():0;return true;
 }
 let wait=0;
 function enter(){
  cached=null;wait=0;
  if(p.x<240){p.x=288;p.dir=1}
 }
 function restore(){
  const saved=ids.get(p.story?.place);
  if(saved!=null&&MAPS[saved].journey.job===p.job&&!p.secondJob)p.map=saved;
  if(MAPS[p.map]?.journey&&(p.secondJob||MAPS[p.map].journey.job!==p.job))p.map=Story.ids.ridge;
 }
 function mini(g,x,y){
  if(!current().journey&&!entry())return;
  const dot=(a,color)=>{g.fillStyle=color;g.fillRect(x(a)-2,y(GROUND)-10,4,6)};
  for(const gate of gates())dot(gate.x,'#9bfbff');
  if(!current().journey)return;
  if(current().spring)dot(current().spring.x,'#61ecac');
  const q=objective();
  if(q?.map!==current().storyId)return;
  if(q.kind==='talk')dot(actorX(),'#ffcd59');
  if(q.kind==='inspect')for(let n=1;n<=q.total;n++){
   if(!status()?.seen?.includes(q.target+'_'+n))dot(siteX(n,q.total),'#fff3a7');
  }
 }
 function tick(dt){
  if(window.leafLoading||Story.paused||menuOpen||p.hp<=0)return;
  for(let i=mobs.length-1;i>=0;i--)if(mobs[i].road&&!mobs[i].alive&&mobs[i].death<=0)mobs.splice(i,1);
  const map=current(),j=map.journey,q=objective();
  if(!q||q.map!==map.storyId||q.kind!=='kill'||(wait-=dt)>0)return;
  const book=books.get(j.key),boss=q.total===1,cap=Math.min(6,q.total-count());
  const alive=mobs.filter(m=>m.road&&m.alive);
  if(alive.length>=cap)return;
  const slot=Array.from({length:6},(_,i)=>i).find(i=>!alive.some(m=>m.lane===i));
  const ledge=!boss&&map.platforms.length&&slot%2===1?map.platforms[(slot-1)/2]:null;
  const x=boss?map.width*.64:ledge?ledge.x+ledge.w/2:580+slot*(map.width-1010)/5;
  const hp=(120+(q.level-10)*24)*(boss?13:1);
  const xp=book.part?LeafExpeditions.killXP(book.level,boss):boss?100:20;
  mobs.push(Object.assign(spawn(x,ledge?.y??GROUND),{road:true,lane:slot,storyMob:true,source:j.key,monsterId:q.target,roadBoss:boss,
   name:book.plan.enemies[q.target],level:q.level,hp,maxHP:hp,xp,touch:map.touch+(boss?12:0),pulse:2.5}));
  wait=.18;
 }
 function killed(m){
  const api=LeafJobChapters.active(),q=objective();
  if(!m.road||!q||!api.record(activeCharacterSlot,q.id,{kind:'kill',mob:m}))return;
  gainXP(m.xp);p.kills=(p.kills||0)+1;
  Story.scatter(m,{coins:m.roadBoss?10:1});
  save();hud();
  if(ready()||count()===q.total)msg('목표 달성 · '+Story.control('talk')+' 키로 대화하세요.');
 }
 function strike(m,dt){
  m.pulse-=dt;
  if(m.pulse<.95&&!m.zones){
   const {part,style}=current().journey,center=p.x;
   const patterns=[[0],[-230,0,230],[-370,-120,120,370],[-470,-235,0,235,470]];
   m.radius=75+style*8;m.zones=patterns[(style+part)%4].map(dx=>center+dx);
  }
  if(m.pulse>0)return false;
  const hit=immune<=0&&Math.abs(p.y-GROUND)<56&&m.zones.some(x=>Math.abs(x-p.x)<m.radius);
  m.last=m.zones;m.zones=null;m.pulse=3.4-current().journey.part*.24;return hit;
 }
 // Each sheet is a pair of panoramas. The camera pans inside one panel, without tiling its landmarks.
 const palette=[
  ['#332234','#784544','#c97647','#ffca74','#ffe9af'],['#131930','#21466d','#358eae','#6be5ea','#ddfcff'],
  ['#182938','#22514c','#59824a','#c6dc62','#fff4b9'],['#351b31','#792f40','#bd4838','#ff8c50','#ffdf8b']
 ];
 function draw(g,view,w,t){
  const map=current(),{style,i,part}=map.journey,a=palette[style],img=sheet(style);
  g.save();g.imageSmoothingEnabled=false;
  g.fillStyle=a[0];g.fillRect(0,0,w,720);
  const sw=Math.min(716,Math.round(w*256/596)),sx=(i===0||i===1||i===4?0:724)+4;
  const fraction=Math.min(1,Math.max(0,view/Math.max(1,map.width-w)));
  if(img.naturalWidth)g.drawImage(img,sx+Math.floor((716-sw)*fraction),2,sw,256,0,0,w,596);
  g.fillStyle=['#30133312','#12465e33','#648ab232','#52204633'][part];g.fillRect(0,0,w,574);
  if(i===6){g.fillStyle='#210e314d';g.fillRect(0,0,w,574)}
  g.translate(-view,0);
  const rect=(x,y,b,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),b,h)};
  for(let y=574;y<720;y+=32){
   for(let x=Math.floor(view/90)*90-(y%64?45:0);x<view+w;x+=90){
    rect(x,y,88,30,a[1]);rect(x,y,88,4,a[2]);rect(x+4,y+6,66,3,a[2]+'88');
    rect(x+((x+90)*y%43),y+20,19,4,a[0]+'66');
   }
  }
  const shade=g.createLinearGradient(0,574,0,720);shade.addColorStop(0,'#13102400');shade.addColorStop(1,'#0a0f22ea');
  rect(view,574,w,146,shade);rect(view,574,w,5,a[4]);
  for(const b of map.platforms){
   if(b.x>view+w||b.x+b.w<view)continue;
   rect(b.x,b.y,b.w,18,a[0]);rect(b.x,b.y,b.w,4,a[4]);rect(b.x+5,b.y+4,b.w-10,8,a[2]);
   for(const x of [b.x+15,b.x+b.w-35]){
    rect(x,b.y-3,20,27,a[1]);rect(x+4,b.y,12,18,a[3]);rect(x+7,b.y+4,6,6,a[0]);
   }
  }
  // District props share the ground datum with NPCs and monsters.
  const accent=['#ffd899','#87e5ff','#e3eefa','#ffc196'][part];
  for(let n=0;n<(i===6?2:4);n++){
   const x=i===6?(n?map.width-355:355):310+n*(map.width-620)/3;
   if(x<view-100||x>view+w+100||(!i&&Math.abs(x-530)<260))continue;
   const y=574-(94+(n+i+part)%3*16);
   rect(x-9,y,18,574-y,a[0]);rect(x-5,y,6,574-y,a[2]);
   rect(x-24,556,48,18,a[0]);rect(x-18,556,36,5,a[3]);
   if(style===0){
    rect(x-34,y,68,9,a[0]);rect(x-30,y+8,60,60,a[1]);
    for(let k=0;k<6;k++)rect(x-30+k*5,y+68+k*4,60-k*10,4,a[1]);
    rect(x-3,y+16,6,44,accent);rect(x-15,y+28,30,5,accent);
   }else if(style===1){
    const h=y+Math.sin(t*1.8+n)*6;
    rect(x-24,y,48,8,a[2]);
    for(let k=0;k<9;k++){const r=4*(5-Math.abs(4-k));rect(x-r,h-64+k*6,r*2,6,k<4?accent:a[3])}
    rect(x-4,h-52,6,26,'#fffde9');
   }else if(style===2){
    for(let k=0;k<5;k++){
     g.beginPath();g.arc(x,y+24,38-8*k,0,Math.PI*2);g.fillStyle=[a[0],a[3],a[1],accent,'#b13926'][k];g.fill();
    }
    rect(x-3,y+19,54,5,a[0]);rect(x+36,y+15,15,13,a[4]);
   }else{
    rect(x-40,y,80,8,a[0]);rect(x-24,y+8,48,58,a[2]);
    rect(x-30,y+15,60,42,a[3]);rect(x-22,y+19,44,34,accent);
    rect(x-7,y+63,14,21,a[1]);rect(x-3,y+65,6,24,a[3]);
   }
  }
  for(let n=0;n<48;n++){
   const x=(n*137+22*t+view*.53)%map.width,y=60+((n*91+Math.sin(t+n)*13+t*(10+part*5))%490);
   if(x>=view&&x<view+w){rect(x,y,8,3,a[3]+'77');rect(x+2,y-2,3,6,a[4]+'bd')}
  }
  g.restore();return true;
 }
 const bodies=[
 ['..1.......1..','..31.111.13..','..233333332..','.12444444421.','1233333333321','1231513315131','1222222222221','.12245554221.','..111222111..','..22.....22..'],
 ['1...........1','31...111...13','231.13431.132','2431333331342','1234414144321','.12233333221.','..112555211..','..1.12221.1..','.....111.....'],
 ['...1.....1...','...21...12...','.11333333311.','1234444444321','1223155513221','.12231113221.','1311222221131','2321234321232','121.12221.121','....21.12....'],
 ['..1.......1..','..31.....13..','...3111113...','1.134444431.1','2123313133212','1233155513321','.12233333221.','11.1222221.11','1..11...11..1'],
 ['......4......','.....454.....','..4.34543.4..','.34234543243.','2342344432432','1232315132321','.12232223221.','..132555231..','...1122211...','.....111.....'],
 ['.4....5....4.','.34..454..43.','.34333433343.','..123444321..','.12333333321.','1123111113211','3412155512143','2321233321232','1212344432121','1511235321151','111.13331.111','.11.12121.11.','...122.221...']
 ];
 const citizen=['....11111....','...1222221...','..123333321..','..122222221..','..121555121..','..151515151..','..115555511..','...1244421...','..133242331..','..132242231..','..152343251..','...1222221...','...121.121...','...111.111...'];
 function pixels(g,rows,x,y,u,colors){
  const x0=Math.round(x-rows[0].length*u/2),y0=Math.round(y-rows.length*u);
  rows.forEach((row,b)=>{
   for(let a=0;a<row.length;){
    let stop=a+1;while(row[stop]===row[a])stop++;
    if(row[a]!=='.'){g.fillStyle=colors[Number(row[a])-1];g.fillRect(x0+a*u,y0+b*u,(stop-a)*u,u)}
    a=stop;
   }
  });
 }
 function tag(g,x,y,label,color='#fff3bd'){
  g.save();g.textAlign='center';g.font='bold 16px system-ui';const w=g.measureText(label).width+26;
  g.fillStyle='#111728dc';g.beginPath();g.roundRect(x-w/2,y-20,w,30,9);g.fill();
  g.fillStyle=color;g.fillText(label,x,y);g.restore();
 }
 function slime(g,m,t){
  if(!m.road)return false;
  if(m.x<cam-160||m.x>cam+W+160)return true;
  const {style,part}=current().journey;
  const type=m.roadBoss?5:/새|매|박쥐|나방|벌$/.test(m.name)?1:/거미|게$|전갈|문어/.test(m.name)?3:
   /귀|망령|인형|방울|령|가면/.test(m.name)?4:/병|갑옷|목인|도깨비/.test(m.name)?2:0;
  const a=palette[(style+part+type)%4].slice(),u=m.roadBoss?9:6;
  a[0]='#130f24';if(m.hurt>.17)a[2]=a[3]='#fff4db';
  const bob=Math.round(Math.sin(t*6+m.seed)*(type===1?7:2)),y=m.y+(type===1?-12:0)+bob;
  g.save();if(!m.alive)g.globalAlpha=Math.max(0,Math.min(1,m.death/.36));
  g.fillStyle='#10091c77';g.beginPath();g.ellipse(m.x,m.y,5*u,7,0,0,Math.PI*2);g.fill();
  if(m.roadBoss){
   g.save();g.strokeStyle=a[3];g.lineWidth=4;g.translate(m.x,y-62);g.rotate(t*.5);
   for(let k=0;k<8;k++){g.rotate(Math.PI/4);g.strokeRect(-6,-94,12,18)}g.restore();
  }
  if(m.roadBoss){
   g.save();g.translate(m.x,y-63);
   for(const direction of [-1,1]){
    g.save();g.scale(direction,1);g.translate(49,Math.sin(t*3)*6);
    const styleRows=[
     ['...4...','..454..','..454..','..454..','..454..','..454..','3444443','...2...','...3...'],
     ['...4...','..454..','.44544.','4455544','.44544.','..454..','...4...'],
     ['......4','....444','..44443','444433.','44333..','433....','33.....'],
     ['.3333.','345543','345543','344443','234432','123321','.1221.']
    ];
    pixels(g,styleRows[style],18,25,7,a);g.restore();
   }
   g.restore();
  }
  pixels(g,bodies[type],m.x,y,u,a);
  if(m.alive)tag(g,m.x,m.y-(m.roadBoss?178:112),m.name,m.roadBoss?'#ffb59e':a[4]);
  g.restore();return true;
 }
 function sign(){
  if(!started||!p)return;
  const map=current(),j=map?.journey;
  if(!j&&!entry())return;
  const t=performance.now()/1000,g=ctx;
  g.save();
  for(const {x,to} of gates()){
   if(x<cam-150||x>cam+W+150)continue;
   const lit=close(x,103),c=lit?'#ffe498':'#91f6fa';
   g.fillStyle='#163047a8';g.strokeStyle=c;g.lineWidth=4;
   g.beginPath();g.ellipse(x,510,42,64,0,0,Math.PI*2);g.fill();g.stroke();
   for(let k=0;k<10;k++){g.fillStyle=c;g.fillRect(x+48*Math.sin(k*.628+t),510+71*Math.cos(k*.628+t),5,5)}
   tag(g,x,418,MAPS[to].name+'  '+Story.control('dropThrough'),c);
  }
  if(j){
   const q=objective(),book=books.get(j.key),a=palette[j.style];
   if(map.spring){
    Windhaven.foreground(g,map.storyId,cam,W,t);LeafSprings.draw(g);
    if(!close(map.spring.x))tag(g,map.spring.x,372,'생명의 샘','#a5fff4');
   }
   if(q?.map===map.storyId){
    if(q.kind==='talk'){
     const name=book.plan.people[q.target]||book.plan.people[q.who]||q.target;
     const color=palette[(j.style+Object.keys(book.plan.people).indexOf(q.target))%4]||a;
     const y=574-Math.round(Math.sin(t*3)*1.6),id=Object.keys(book.plan.people).indexOf(q.target);
     const clothes=[...color.slice(0,4),'#ffdbb6'];
     pixels(g,citizen,actorX(),y,8,clothes);
     const hats=[['....4....','...434...','..33333..','111111111'],['..22222..','.2333332.','233444332'],['...2.2...','..44344..','.4333334.'],['...1111..','..133331.','.13332221'],['...444...','..32223..','..33333..']];
     pixels(g,hats[Math.abs(id)%5],actorX(),y-90,8,clothes);
     tag(g,actorX(),438,name+'  '+Story.control('talk'));
    }else if(q.kind==='inspect'){
     for(let n=1;n<=q.total;n++){
      const x=siteX(n,q.total),key=q.target+'_'+n,done=status()?.seen?.includes(key),next=!done&&(!q.order||q.order[count()]===key);
      g.save();g.translate(x,514+Math.sin(t*2+n)*6);g.rotate(Math.PI/4);
      g.fillStyle=done?'#4c6973':next?a[4]:a[2];g.fillRect(-19,-19,38,38);g.strokeStyle=a[3];g.lineWidth=3;g.strokeRect(-25,-25,50,50);g.restore();
      tag(g,x,440,done?'✓':n+'번'+(next?'  '+Story.control('talk'):''),next?'#ffe688':'#abcfdf');
     }
    }
    if(q.kind!=='talk'&&count()===q.total)tag(g,p.x,Math.max(120,p.y-205),ground()?'대화로 마무리  '+Story.control('talk'):'바닥으로 내려오세요');
   }
   for(const m of mobs)if(m.roadBoss&&m.alive){
    const hit=m.pulse>3.2-j.part*.24;
    for(const x of (m.zones||(hit&&m.last)||[])){
     g.fillStyle=hit?'#ffdc83bc':'#ff462979';g.fillRect(x-m.radius,hit?518:560,2*m.radius,hit?56:14);
     g.fillStyle='#ffeba7';g.fillRect(x-m.radius,571,2*m.radius,3);
    }
   }
  }
  g.restore();
 }
 return Object.freeze({install,enter,restore,mini,gates,near,ready,portal,board,talk,tick,killed,strike,sign});
})();
