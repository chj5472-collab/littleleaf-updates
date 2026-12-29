'use strict';
// Reconstruct how the refugees reached the east gate with its only lantern.
// No timer runs while reading. A beat is charged only for a confirmed crossing.
(()=>{
 const people=['전령','정찰병','짐꾼','노인'],beats=[1,2,5,8],actors=[10,6,1,11],budget=15;
 const group=flags=>[0,1,2,3].filter(i=>flags&(1<<i));
 const bank=s=>s.side?s.safe:15^s.safe;
 const cost=bits=>Math.max(0,...group(bits).map(i=>beats[i]));
 // Exact remaining cost, also used for hints after a player takes a detour.
 function route(start){
  const queue=[{...start,cost:0,path:[]}],seen=new Set();
  while(queue.length){
   queue.sort((a,b)=>a.cost-b.cost);
   const s=queue.shift(),key=s.safe*2+s.side;
   if(seen.has(key))continue;
   seen.add(key);
   if(s.safe===15)return s;
   for(let i=1;i<16;i++)if((bank(s)&i)===i&&group(i).length<=2){
    queue.push({safe:s.safe^i,side:1-s.side,cost:s.cost+cost(i),path:[...s.path,i]});
   }
  }
 }
 function initial(){return {safe:0,side:0,pick:0,cursor:0,used:0,step:0}}
 const positions=i=>94+86*i;
 const position=(s,i)=>positions(i)+((s.safe>>i)&1)*514;
 const pass=s=>'↑  '+(s.side?'등불 돌려보내기':'동문 건너기')+(s.pick?' · '+cost(s.pick)+'박':'');
 const scene={
  title:'동문의 마지막 등불',start:'한 번에 두 명까지, 느린 쪽의 속도로 건너요. 등불 하나로 15박 안에 모두 구하세요.',goals:['길 열기','등불 돌려받기','피난민 호송','등불 회수','마지막 두 사람'],initial,
  help:(s,e)=>'← → 이동 · '+e.key+' 동행 선택 · ↑ 건너기 · ↓ 처음부터',
  hint(s){
   const best=route(s);
   if(!best.path.length)return '모두 건넜어요.';
   if(best.cost+s.used>budget)return '시간이 모자라요. ↓로 되돌린 뒤 빠른 두 사람을 먼저 보내세요.';
   const who=group(best.path[0]).map(i=>people[i]).join(' · ');
   return (s.side?'등불을 돌려보낼 차례예요. ':'이번에 건널 사람은 ')+who+' 선택 후 ↑를 누르세요.';
  },
  click(s,x,y){
   if(y>292)return x>690?'down':'up';
   const i=people.findIndex((_,i)=>Math.abs(x-position(s,i))<=41&&y>78);
   return i<0?null:'toggle'+i;
  },
  act(s,k){
   if(k==='left'||k==='right'){s.cursor=(s.cursor+(k==='left'?3:1))%4;return {}}
   if(k==='down'){Object.assign(s,initial());return {note:'모두 다시 성 밖에 모였어요.'}}
   if(k==='up'){
    if(!s.pick)return {fx:'bad',note:'등불이 있는 쪽에서 한 명이나 두 명을 선택하세요.'};
    const next={safe:s.safe^s.pick,side:1-s.side},spent=s.used+cost(s.pick);
    if(spent+route(next).cost>budget)return {fx:'bad',note:'이대로 건너면 마지막 사람이 남아요. 다른 조합을 고르거나 힌트를 보세요.'};
    Object.assign(s,next,{used:spent,pick:0,cursor:group(next.side?next.safe:15^next.safe)[0]});
    const won=s.safe===15;s.step=won?4:s.step+1;
    return {won,fx:'good',note:won?'전령이 손을 흔들었다. 빗장은 안쪽에서 열렸다.':s.side?'한 사람이 등불을 가지고 돌아가야 해요.':'등불이 돌아왔어요. 이제 누구를 보낼까요?'};
   }
   if(k?.startsWith('toggle')){s.cursor=Number(k.at(-1));k='use'}
   if(k!=='use')return {};
   const bit=1<<s.cursor;
   if(!(bank(s)&bit))return {fx:'bad',note:'등불이 있는 쪽에서만 사람을 고를 수 있어요.'};
   if(!(s.pick&bit)&&group(s.pick).length===2)return {fx:'bad',note:'다리에는 두 명까지만 올라가요. 한 명을 다시 눌러 선택을 푸세요.'};
   s.pick^=bit;
   return {note:s.pick?'느린 사람에게 걸음을 맞춰요. 이번에 '+cost(s.pick)+'박이 걸려요.':'선택을 풀었어요.'};
  },
  draw(g,s,e){
   const label=(...a)=>e.label(...a),rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
   const img=window.LeafRoads.mentorImage('warrior');
   for(const side of [0,1]){
    const l=side*514,lit=side===s.side;
    rect(l+34,21,378,267,'#111722c9');rect(l+35,22,376,2,lit?'#f8cf6d':'#8994a1');
    label(side?'동문 안':'성 밖',l+223,56,lit?'#ffe999':'#b6c8cc',21);
    if(lit){
     const x=l+153,y=53+Math.round(Math.sin(3*e.time)*2);
     for(let i=4;i>0;i--)rect(x-3*i,y-4*i,6*i,8*i,'#ffaa0027');
     rect(x-9,y-11,18,22,'#ac6036');rect(x-6,y-8,12,16,'#ffca48');rect(x-3,y-4,6,10,'#fffac8');
    }
   }
   for(let i=0;i<4;i++){
    const x=position(s,i),on=s.pick&(1<<i),t=actors[i],focus=s.cursor===i;
    rect(x-39,89,78,185,focus?'#ffeb99':on?'#65ffc3':'#586877');
    rect(x-37,91,74,181,on?'#176749':focus?'#71452b':'#1d2a34');
    if(img?.naturalWidth){
     const pose=(e.time+i*.36)%4<.22?1:0;
     g.drawImage(img,(t%4)*128,((t>>2)*2+pose)*128,128,128,x-52,100,104,104);
    }
    label(people[i],x,219,on?'#a1ffd5':'#fff0d1',17);label(beats[i]+'박',x,249,'#ffde8b',17);
    if(on||focus)label(on?'✓':'▼',x,94,on?'#81ffb7':'#ffd864',18);
   }
   for(let i=0;i<7;i++){
    const x=409+i*21,y=205+Math.round(8*Math.sin(i*Math.PI/6));
    rect(x,y,19,23,'#3a2323');rect(x,y,19,13,'#996445');rect(x,y,19,3,'#e0ac69');
   }
   if(e.prev&&e.prev.side!==s.side&&e.elapsed<.65&&e.action==='up'){
    const u=e.elapsed/.65,step=s.side?u:1-u;
    for(let i=0;i<7;i++){
     const x=410+Math.round(141*step)+(s.side?-1:1)*i*5,y=181-Math.round(28*Math.sin(Math.PI*u));
     rect(x-3,y-4,7,9,i?'#ffc85aab':'#fffaaf');
    }
   }
   label('남은 시간',480,80,'#f0eee4',17);
   label((budget-s.used)+'박',480,113,'#ffee96',27);
   label(s.side?'◀':'▶',480,165,'#8fffde',24);
   rect(34,298,634,53,'#17463df1');rect(681,298,245,53,'#532727ec');
   label(s.safe===15?'전원 무사 통과':pass(s),351,324);label(s.safe===15?'동문 개방':'↓  처음부터',803,324);
  }
 };
 window.LeafRoadCases.register('dawnwall',scene);
})();
