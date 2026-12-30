'use strict';
// Two paths in the same place. Only the sequence of seals belongs to the save.
// Idle time, trajectories, camera position, and references to characters never do.
window.LeafTwins=(()=>{
 const entry=c=>window.LeafTwinVoices?.entries[c];
 const arc=()=>p.story?.journal?.finale;
 const current=()=>MAPS[p.map];
 const key=()=>Story.control?.('talk')||'SPACE';
 const coins=c=>450+c*90;
 const sound=id=>{if(typeof leafSound!=='undefined')leafSound.play(id)};
 const eligible=(c,b)=>b&&b.step>=1&&arc()?.chapter>=c&&p.secondJob&&p.level>=30;
 const count=n=>n===2?3:2;
 const close=o=>Math.abs(p.x-o.x)<=65&&Math.abs(p.y-o.y)<=14;
 const order=a=>a.n===1?[...a.blue].reverse():a.blue;
 const stage=a=>a.n===3?'done':!a.on?'ready':a.blue.length<count(a.n)?'record':'answer';
 function valid(a){
  if(!a||a.v!==1||!Number.isInteger(a.n)||a.n<0||a.n>3||typeof a.on!=='boolean'||!Array.isArray(a.blue))return false;
  const q=count(a.n);
  return a.blue.length<=q&&new Set(a.blue).size===a.blue.length&&a.blue.every(i=>Number.isInteger(i)&&i>=0&&i<q)&&
   Number.isInteger(a.gold)&&a.gold>=0&&a.gold<q&&(!a.gold||a.blue.length===q)&&(!a.blue.length||a.on)&&
   (a.n!==3||!a.on);
 }
 const fresh=n=>({v:1,n,on:false,blue:[],gold:0});
 const page=b=>b?.twins==null?fresh(0):valid(b.twins)?b.twins:null;
 const room=r=>r.plan.rooms[Math.min(2,r.a.n)];
 const stand=r=>({x:room(r).start,y:GROUND});
 const label=(r,i)=>entry(r.c).pairs[r.a.n][i];
 // Gold nodes move from the far to the near side in a different constellation
 // in each room. Never require a particular choice of the first footprint.
 const symbol=(r,i)=>(i+1+(r.a.n===2?r.c%2:0))%count(r.a.n);
 const wanted=r=>order(r.a)[r.a.gold];
 const goldPoint=r=>room(r).gold.find((v,i)=>symbol(r,i)===wanted(r));
 const same=r=>!!r&&r.owner===p&&r.slot===activeCharacterSlot&&r.map===current()&&r.arc===arc()&&
  r.book===r.arc?.books?.[r.c]&&r.receipt===r.book?.twins&&r.a&&r===run;
 const live=r=>same(r)&&started&&eligible(r.c,r.book)&&p.hp>0&&!menuOpen&&!Story.paused&&!window.leafLoading&&
  !StoryEvents.active()&&!(typeof StoryDialogue!=='undefined'&&StoryDialogue.active?.())&&
  !(typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit);
 let run=null;
 function enter(map){
  run=null;
  if(!map?.finale?.twins)return false;
  const c=map.finale.chapter,b=arc()?.books?.[c];
  run={owner:p,map,slot:activeCharacterSlot,c,book:b,arc:arc(),receipt:b?.twins,a:page(b),
   plan:LeafTwinRoads.layout(c),track:[],stops:[],cursor:0,seen:0,dt:0};
  return true;
 }
 function update(r,a,inside=false){
  if(!same(r)||!valid(a))return false;
  r.a=r.receipt=r.book.twins=a;
  if(!inside){
   if(save()===false)msg('저장 공간을 확인해 주세요. 이 방의 발자국은 남아 있어요.');
   hud();
  }
  return true;
 }
 // Route sampling is distance based. Long breaks never delay the second walk.
 // A single room has a bounded replay buffer. Old recordings can safely fall
 // back to the stored marks after a reload or a long excursion.
 function sample(r,exact=false){
  if(r.track.length>=4096){r.track=[];r.stops=[]}
  const last=r.track.at(-1),d=last?Math.hypot(p.x-last.x,p.y-last.y):0;
  if(last&&!exact&&d<6)return;
  r.track.push({x:p.x,y:p.y,dir:p.dir||1,air:p.vy||0,
   s:(last?.s||0)+d,distance:(last?.distance||0)+Math.abs(p.x-(last?.x??p.x))});
 }
 function echo(r){
  const i=wanted(r),b=room(r).blue[i];
  if(r.stops.length!==count(r.a.n)||!r.track.length)
   return {...b,dir:p.x<b.x?-1:1,distance:0,walking:false,air:false};
  const index=r.a.n===1?r.stops.length-1-r.a.gold:r.a.gold;
  const dest=r.stops[index],reverse=r.a.n===1;
  const j=Math.max(0,Math.min(r.track.length-1,r.cursor)),a=r.track[j];
  return {...a,dir:j===dest?(p.x<a.x?-1:1):reverse?-a.dir:a.dir,walking:j!==dest&&!a.air};
 }
 function follow(r,dt){
  if(!r.track.length||r.stops.length!==count(r.a.n))return;
  const reverse=r.a.n===1,sign=reverse?-1:1;
  const j=r.stops[reverse?r.stops.length-1-r.a.gold:r.a.gold];
  if(r.cursor===j)return;
  r.dt+=Math.min(.1,dt)*390;
  while(r.cursor!==j){
   const d=Math.abs(r.track[r.cursor+sign].s-r.track[r.cursor].s);
   if(d>r.dt)break;
   r.dt-=d;r.cursor+=sign;
  }
  if(r.cursor===j)r.dt=0;
 }
 function tick(dt){
  const r=run;
  if(!live(r)||!(dt>0))return;
  const m=stage(r.a);
  if(m==='record')sample(r);
  if(m==='answer')follow(r,dt);
  if(r.a.n===2)room(r).gold.forEach((g,i)=>{
   if(Math.abs(p.x-g.x)<155&&Math.abs(p.y-g.y)<58)r.seen|=1<<i;
  });
 }
 const jumpTo=r=>{
  const a=r.a;
  if(stage(a)==='answer')return goldPoint(r);
  if(stage(a)==='record')return room(r).blue.filter((_,i)=>!a.blue.includes(i)).sort((x,y)=>Math.abs(x.x-p.x)-Math.abs(y.x-p.x))[0];
  if(a.n===3)return {x:p.x<r.map.width/2?150:r.map.width-150,y:GROUND};
  return stand(r);
 };
 function direction(o){
  const x=Math.abs(o.x-p.x)<66?'':o.x<p.x?'←':'→',y=Math.abs(o.y-p.y)<36?'':o.y<p.y?'↑':'↓';
  return x+y;
 }
 function instruction(r){
  const a=r.a,m=stage(a),end=jumpTo(r),dir=direction(end);
  if(m==='done')return '기억을 되찾았어요  ·  '+dir+' 양 끝 귀환 포탈';
  if(m==='ready')return dir+' 시작 표식에서 '+key();
  if(m==='record')return '푸른 달에 발자국 남기기  '+a.blue.length+'/'+count(a.n)+'  ·  '+dir+' '+key();
  const word=label(r,wanted(r));
  if(a.n===2&&!(r.seen&(1<<room(r).gold.indexOf(end))))return '금빛 해에 다가가 ‘'+word+'’ 찾기  ·  '+key();
  return dir+' 금빛 해 ‘'+word+'’  '+a.gold+'/'+count(a.n)+'  ·  '+key();
 }
 function banner(g,r){
  if(StoryEvents.active()||menuOpen||window.leafLoading)return;
  const ok=same(r)&&eligible(r.c,r.book),e=entry(r.c),n=r.a?.n??0;
  const title=!ok?'두 사람의 발자국':n===3?e.keepsake:(n+1)+'번째   '+e.names[n];
  const line=ok?instruction(r):r.c>arc()?.chapter?'양쪽 문으로 나가 '+LastLeaf.rows[arc().chapter].places[0]+' 의뢰부터 마쳐요.':!r.a?'기록을 읽지 못했어요. 양쪽 문으로 돌아가요.':LastLeaf.rows[r.c].places[0]+'에서 첫 의뢰를 먼저 받아요.';
  // One row between the menu (y=64) and the toast (y=115). Even the
  // highest landing leaves the nameplate below this strip at native scale.
  g.save();g.translate(StoryCamera.left()+W/2,73-StoryCamera.lift());
  g.textAlign='left';g.textBaseline='middle';
  g.font='bold 15px "Malgun Gothic","Noto Sans CJK KR",sans-serif';
  const a=Math.min(202,Math.ceil(g.measureText(title).width)),b=Math.min(554-a,Math.ceil(g.measureText(line).width));
  const w=a+b+56,x=-Math.round(w/2);
  g.fillStyle='#112c28ee';g.fillRect(x,0,w,34);
  g.strokeStyle='#d2b675';g.lineWidth=1;g.strokeRect(x+.5,.5,w-1,33);
  g.fillStyle='#ffe6a6';g.fillText(title,x+15,18,a);
  g.fillStyle='#948552';g.fillRect(x+27+a,8,1,18);
  g.fillStyle=ok&&stage(r.a)==='record'?'#a0efff':'#fff5d5';g.fillText(line,x+a+41,18,b);
  g.restore();
 }
 function draw(g,t){
  const r=run;
  if(!r||current()!==r.map)return;
  if(same(r)&&eligible(r.c,r.book)){
   const a=r.a,m=stage(a),b=room(r),start=stand(r),forming=m==='record',reply=m==='answer';
   const marked=(o,name,lit,target)=>({...o,label:name,near:close(o),lit,target});
   if(m!=='done')window.LeafTwinInk?.draw(g,t,{c:r.c,n:a.n,stage:m,
    start:{...start,near:close(start),label:m==='ready'?'발자국 '+(a.n+1):'처음 자리'},
    blue:m==='ready'?[]:b.blue.map((o,i)=>marked(o,label(r,i),a.blue.includes(i),forming&&!a.blue.includes(i)||reply&&wanted(r)===i)),
    gold:m==='ready'?[]:b.gold.map((o,i)=>{
     const k=symbol(r,i),known=a.n!==2||!!(r.seen&(1<<i))||order(a).slice(0,a.gold).includes(k);
     return marked(o,known?label(r,k):'숨은 글씨',order(a).slice(0,a.gold).includes(k),reply&&known&&k===wanted(r));
    }),echo:reply?echo(r):null});
  }
  banner(g,r);
 }
 function talk(play){
  const r=run;
  if(!live(r)||Math.abs(p.vy||0)>1)return false;
  const a=r.a,n=a.n,m=stage(a),b=room(r),e=entry(r.c);
  const scene=(phase,commit)=>void play([{type:'dialogue',lines:LeafTwinVoices.lines(r.c,n,p.job,phase)}],()=>{
   if(same(r)&&a===r.a&&p.hp>0)commit();
  });
  if(m==='done'){
   if(!close(stand(r)))return false;
   msg(e.keepsake+' · 양 끝 포탈로 돌아가세요.');return true;
  }
  if(m==='ready'){
   if(!close(stand(r)))return false;
   scene('start',()=>{
    r.track=[];r.stops=[];r.cursor=0;r.dt=0;r.seen=0;
    sample(r,true);update(r,{...a,on:true},true);
    sound('gardenBloom');
    msg(['푸른 달을 밟은 순서대로 같은 이름의 금빛 해를 깨워요.',
     '거꾸로 흐르는 길이에요. 마지막에 밟은 달부터 짝을 찾아요.',
     '금빛 해에 다가가면 글씨가 보여요. 달을 밟은 순서대로 짝을 찾아요.'][n]);
   });
   return true;
  }
  const i=b.blue.findIndex(close),j=b.gold.findIndex(close);
  if(i<0&&j<0){
   if(!close(stand(r)))return false;
   msg(instruction(r));return true;
  }
  if(m==='record'){
   if(i<0||a.blue.includes(i)){msg(i<0?'먼저 푸른 달을 모두 깨워요.':'이곳에는 발자국을 남겼어요.');return true}
   sample(r,true);r.stops.push(r.track.length-1);
   const next={...a,blue:[...a.blue,i]};
   if(stage(next)==='answer')r.cursor=n===1?r.track.length-1:0;
   update(r,next);sound('paradeBell');
   if(stage(next)==='answer')msg(n===1?'방금 밟은 달부터 거슬러 올라가요.':'잔상이 기다릴 거예요. 같은 이름의 해를 찾아요.');
   else msg('푸른 달에 ‘'+label(r,i)+'’ 글씨가 떠올랐어요.');return true;
  }
  if(j<0||symbol(r,j)!==wanted(r)){
   if(j>=0)r.seen|=1<<j;
   msg('지금은 ‘'+label(r,wanted(r))+'’에 답할 차례예요.');return true;
  }
  if(a.gold+1<count(n)){
   // A fast player can answer before the shadow. Complete that segment
   // immediately, without making the player stand still or losing input.
   if(r.stops.length===count(n))r.cursor=r.stops[n===1?r.stops.length-1-a.gold:a.gold];
   r.dt=0;
   update(r,{...a,gold:a.gold+1});sound('gardenBloom');msg('두 발자국이 이어졌어요. 다음은 ‘'+label(r,wanted(r))+'’예요.');return true;
  }
  scene('end',()=>{
   if(!update(r,fresh(n+1),true))return;
   r.track=[];r.stops=[];r.seen=0;
   if(n===2){
    p.coins+=coins(r.c);
    msg(e.keepsake+' · '+coins(r.c)+'코인 · 이 지역 수호자전에서 한 번 회복해요.');
   }else msg(e.names[n]+' 완료 · 오른쪽 다음 시작 표식으로 가세요.');
   sound('questDone');
  });
  return true;
 }
 function aid(c,m){
  if(!m?.alive||m.deep||!m.finaleBoss||m.twinAid||m.paid||p.hp<=0||p.hp>maxHP()*.35||
    current()?.finale?.stage!==4||current().finale.chapter!==c||!arc()||Story.paused||window.leafLoading||menuOpen)return;
  const a=page(arc().books?.[c]);
  if(a?.n!==3)return;
  const hp=Math.ceil(maxHP()*.25);
  m.twinAid=true;p.hp=Math.min(maxHP(),p.hp+hp);sound('gardenBloom');
  msg(entry(c).keepsake+' · 체력 +'+hp);hud();
 }
 function log(){
  const s=arc();
  if(!s||!p.secondJob||p.level<30)return [];
  return LastLeaf.rows.flatMap((row,c)=>{
   const b=s.books?.[c],a=page(b),e=entry(c),map=Story.ids['twins_'+c];
   if(!a||!eligible(c,b)||!e||map==null)return [];
   const done=a.n===3,active=a.on||a.n,place=row.places[2],here=current()?.storyId==='twins_'+c;
   const entrance=!done&&!here&&window.LeafTwinRoads?.entryCue?.(c);
   const hint=done?e.keepsake:entrance?entrance+' · 두 사람의 발자국 입장':
    current()?.storyId==='finale_'+c+'_2'?'두 사람의 발자국 입장':'두 사람의 발자국 찾기';
   return [{id:'twins:'+c,type:'side',title:e.title,level:row.level+2,npc:row.speaker[1],npcId:row.speaker[0],
    status:done?'completed':active?'active':'available',claimed:done,
    map:here||done?map:Story.ids['finale_'+c+'_2'],requestMap:map,region:here||done?'두 사람의 발자국':place,
    description:place+'에서 두 사람의 발자국으로 들어가세요. 푸른 달을 밟은 뒤 내 잔상과 함께 금빛 해를 밝혀요.\n'+
     '세 장면을 복원하면 ‘'+e.keepsake+'’의 기억이 남아요. '+row.monsters[3]+' 전투에서 체력이 35% 이하가 되면 최대 체력의 25%를 한 번 회복해요. 심층에서는 발동하지 않아요.',
    objectives:[{kind:'inspect',label:done?e.keepsake:here?'기억 복원 · '+e.names[a.n]:hint,count:a.n,total:3}],
    reward:{xp:0,coins:coins(c),items:[]}}];
  });
 }
 function summary(hero,c){
  const e=entry(c),a=page(hero?.story?.journal?.finale?.books?.[c]);
  if(!e||!a)return '';
  const chapter=hero?.story?.journal?.finale?.chapter;
  if(c>chapter)return e.title+' · '+LastLeaf.rows[chapter].places[0]+'의 이야기부터 이어 가세요.';
  return LastLeaf.rows[c].places[2]+' · '+e.title+'\n'+(a.n===3?e.keepsake+' · 수호자전 회복':'기억 복원 '+a.n+'/3 · '+(a.on?'진행 중':'다음')+'  '+e.names[a.n]);
 }
 // A read-only journal page never executes a scene or its reward callback.
 function memories(hero,c){
  const e=entry(c),a=page(hero?.story?.journal?.finale?.books?.[c]);
  if(!e||!a?.n||!hero.job)return [];
  return e.names.slice(0,a.n).map((name,n)=>({name,lines:['start','end'].map(phase=>
   LeafTwinVoices.lines(c,n,hero.job,phase))}));
 }
 return Object.freeze({enter,tick,draw,talk,aid,log,summary,memories});
})();
