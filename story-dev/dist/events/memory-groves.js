'use strict';
// Six quiet detours. Their records are separate from campaign steps and kill counters.
window.LeafGroves=(()=>{
 const gardens=[
  ['종소리 여울',1,'갈대 종방울','이슬 강물 구름','구름이 이슬을 내려 강물을 채웠다.','201','한 사람씩 건너갈 때마다 갈대가 울렸다. 마지막 배에도 자리가 하나 남아 있었다.','#b6ffbf'],
  ['파란 봉투의 뜰',3,'청유리 책갈피','잉크 종이 봉인','종이 위에 잉크로 쓰고 꼭 봉인해 줘.','102','한 번도 부치지 못한 답장 맨 끝에는 손톱만 한 하트가 그려져 있다.','#83e5ff'],
  ['바람이 쉬는 평상',1,'밤나무 바퀴살','고개 나루 산기슭','나루에서 산기슭을 지나 고개로 향했다.','120','마차 안에서 아이가 잠들자 마부는 고삐에 매단 방울을 천으로 감쌌다.','#ffe384'],
  ['가장 작은 봉화대',3,'불씨를 품은 돌','장작 재 불씨','장작에 불씨가 닿고, 재만 남았다.','021','보초는 적의 수 대신 무사히 빠져나간 사람의 수를 돌에 새겼다.','#ffad77'],
  ['서리꽃 온실',1,'겨울눈 한 쌍','열매 꽃 새싹','새싹이 자라 꽃을 피우고 작은 열매를 맺었다.','210','얼어붙은 가지를 부러뜨리지 말 것. 겹겹이 싸인 눈 속에 내년 봄이 있다.','#bfefff'],
  ['내일의 나무 그늘',3,'접어 둔 첫잎','어제 오늘 내일','어제가 오늘이 되고, 오늘은 내일을 기다린다.','012','종이 한쪽에 글씨가 비어 있다. 언젠가 네가 돌아와 직접 써 줄 자리다.','#ffd0ff']
 ].map(([name,stage,token,words,hint,order,note,color])=>({name,stage,token,words:words.split(' '),hint,order,note,color}));
 // Preserve the three flower indices from every existing notebook. Each
 // drawing starts with its flower shelves, followed by unmarked footholds.
 // Coords: left edge, rise above the native floor, walking width.
 const walks=[
  // Low riverbanks on both sides of a wide raised crossing.
  [2180,[[330,90,271],[670,190,615],[1355,93,275]]],
  // Across the awnings, back over the print shop, then down to the mailbox.
  [2510,[[608,198,388],[638,310,670],[1430,104,331],[295,98,254],[1056,200,335],[1820,91,162]]],
  // Two peaks with a sheltered bench in between.
  [2720,[[565,207,322],[950,100,620],[1628,203,327],[266,99,239],[2015,96,193]]],
  // Collapsed battlement. The lower bridge runs below the watch platform.
  [2450,[[322,104,453],[826,213,243],[1133,321,415],[850,100,856],[1610,211,306]]],
  // A single conservatory roof above two terraces of frost.
  [2640,[[395,92,475],[1262,305,366],[1795,112,319],[775,202,423],[1100,96,406],[1685,205,364]]],
  // Descending roots lead back below the high canopy.
  [2870,[[380,308,502],[983,205,545],[1896,94,445],[281,102,298],[443,205,485],[1088,98,662],[1593,203,281]]]
 ];
 // Keep the gathering spot clear of the walkers on the easternmost shelf.
 const treeX=c=>walks[c][0]-270;
 function guide(hero,m){
  const f=m?.finale,c=f?.chapter,r=gardens[c];
  if(!r||!book(hero)?.books?.[c]||f.passage||f.grove||f.twins)return '';
  if(f.stage!==0&&f.stage!==r.stage)return '';
  const target=typeof Story!=='undefined'?MAPS[Story.ids?.['finale_'+c+'_'+r.stage]]:undefined;
  const high=target?.finale?.trail;
  if(!high)return '';
  const region=f.stage===0?target.name+' · ':'';
  const where=high.x<target.width*.36?'왼쪽':high.x>target.width*.64?'오른쪽':'가운데';
  const key=typeof Story.control==='function'?Story.control('dropThrough'):'↓';
  const page=state(hero,c);
  return region+where+' 위층 꽃에서 '+key+' · '+(page.claimed?r.name+' ✓':page.step?'쉼터 '+page.step+'/3':'숨은 쉼터');
 }
 const textures=new Map(),key=c=>'memory_grove_'+c;
 function image(file){
  if(typeof Image==='undefined')return;
  if(!textures.has(file)){
   const img=new Image();img.src='assets/story/'+file+'.webp';textures.set(file,img);
  }
  return textures.get(file);
 }
 const tree=c=>['yard/oak','windhaven/roots','harvest/oak','caldeon/avenue/arch','windhaven/roots','yard/oak'][c];
 const book=hero=>hero.story?.journal?.finale;
 const state=(hero,c)=>book(hero)?.groves?.[c]||{step:0,claimed:false};
 const near=(x,y=GROUND,r=88)=>Math.abs(p.x-x)<r&&Math.abs(p.y-y)<18;
 const opened=(hero,c)=>state(hero,c).claimed===true;
 const leaves=hero=>gardens.filter((_,i)=>opened(hero,i)).length;
 const input=()=>started&&p.hp>0&&!menuOpen&&!Story.paused&&!window.leafLoading&&p.secondJob&&book(p)&&
  !(typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit)&&!window.StoryEvents?.active?.();
 function summary(hero,m){
  const c=m.finale.chapter,a=state(hero,c),r=gardens[c];
  return a.claimed?'기억 수첩 '+leaves(hero)+' / 6 · '+r.token+'\n'+r.note:
   '숨은 쉼터 · '+(a.step===3?'오른쪽 큰 꽃에서 기억 채집':r.hint+' ('+a.step+' / 3)');
 }
 function install(maps,ids,renderer){
  gardens.forEach((r,c)=>{
   if(ids[key(c)]!=null)return;
   const host=maps[ids['finale_'+c+'_'+r.stage]];
   if(!host)return;
   // Pick a second-tier shelf with an actual step immediately below it.
   const high=host.platforms.filter(b=>b.y<GROUND-170&&host.platforms.some(l=>l.y>b.y&&l.y-b.y<=115&&l.y>GROUND-140&&l.x<=b.x&&l.x+l.w>=b.x+b.w));
   const perch=high[c%high.length]||host.platforms[0];
   host.finale.trail={x:Math.round(perch.x+perch.w/2),y:perch.y,to:key(c)};
   const field={...host.finale.field},[width,shape]=walks[c];
   const platforms=shape.map(([x,h,w])=>({x,y:GROUND-h,w}));
   const m={storyId:key(c),name:r.name,range:'숨은 쉼터',min:host.min,width,platforms,npcs:[],skin:0,
    groundY:GROUND,music:host.music,localLinks:[{x:150,to:host.storyId,dir:-1,arrival:host.finale.trail.x}],finale:{chapter:c,field,stage:5,grove:true,host:host.storyId,region:host.finale.region}};
   const surface=renderer(m);
   m.leafField={...surface,images:()=>surface.images().concat([image(tree(c)),image('starflower/botany')].filter(Boolean))};
   ids[m.storyId]=maps.push(m)-1;
  });
 }
 function portal(){
  const f=MAPS[p.map]?.finale;
  if(!f||!input())return false;
  const back=f.grove,gate=back?{x:150,y:GROUND,to:f.host}:f.trail;
  if(!gate||!near(gate.x,gate.y))return false;
  const dest=Story.ids[gate.to],map=MAPS[dest];
  if(!map)return false;
  loadMap(dest);
  if(p.map!==dest)return false;
  const arrival=back?map.finale.trail:{x:266,y:GROUND};
  Object.assign(p,{x:arrival.x,y:arrival.y,vx:0,vy:0,dir:1});
  cam=cameraForPlayer();save();hud();
  if(!back)msg(summary(p,map));
  return true;
 }
 function write(c,a,reward){
  const journal=book(p),old=journal.groves,story=p.story,materials=story.materials,life=story.life;
  let detail='';
  if(reward){
   if(opened(p,c))return false;
   const rare=leaves(p)===5?3:1;
   const bag={...materials},counts={...life?.counts},where={...life?.where};
   for(const [id,n] of [[LeafMaterials.gatheredAt(4+c,c%3),2],['gather_amber',rare]]){
    const have=bag[id]||0;
    if(!Number.isSafeInteger(have)||have<0||have+n>999999){msg('재료 보관함에 자리를 비워 주세요.');return false}
    bag[id]=have+n;where[id]=key(c);counts[id]=Math.max(have,counts[id]||0)+n;
    detail+=' · '+LeafMaterials.get(id).name+' × '+n;
   }
   story.materials=bag;story.life={...life,version:1,counts,where,xp:(life?.xp||0)+3};
  }
  journal.groves={...old,[c]:a};
  let ok=false;
  try{ok=save()===true}catch{}
  if(!ok){
   journal.groves=old;story.materials=materials;story.life=life;
   msg('기록을 저장하지 못했어요. 다시 시도해 주세요.');return false;
  }
  if(reward){
   const text=gardens[c].token+' 수집 '+leaves(p)+' / 6'+detail;
   msg(text);window.LeafHuntLog?.push(text);
  }
  hud();return true;
 }
 function talk(){
  const m=MAPS[p.map];if(!m?.finale?.grove||!input())return false;
  const c=m.finale.chapter,r=gardens[c],a=state(p,c);
  if(near(treeX(c),GROUND,119)){
   if(a.claimed)msg(r.note);
   else if(a.step!==3)msg('꽃에 차례로 손을 대세요. '+r.hint);
   else if(write(c,{step:3,claimed:true},true))window.leafSound?.play('questDone');
   return true;
  }
  const i=m.platforms.slice(0,3).findIndex(b=>near(b.x+b.w/2,b.y,112));
  if(i<0){msg(summary(p,m));return true}
  if(a.step===3){msg(summary(p,m));return true}
  const correct=Number(r.order[a.step])===i;
  const step=correct?a.step+1:0;
  if(write(c,{step,claimed:false},false)){
   if(correct)window.leafSound?.play('portal');
   msg(step===3?'오른쪽 큰 꽃이 피었어요. 지상에서 기억을 채집하세요.':(step?'꽃이 피었어요. '+step+' / 3 · ':'처음부터 다시 · ')+r.hint);
  }
  return true;
 }
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 function label(g,x,y,text,color){
  g.save();g.font='bold 16px sans-serif';g.textAlign='center';g.textBaseline='middle';
  const half=Math.ceil(g.measureText(text).width*.5)+12;
  g.fillStyle='#15172bf2';g.fillRect(Math.round(x)-half,y-15,2*half,30);
  g.fillStyle=color;g.fillRect(Math.round(x)-half,y+14,2*half,2);g.fillText(text,Math.round(x),y);g.restore();
 }
 function bloom(g,x,y,t,color,on,size){
  const img=image('starflower/botany');
  if(!img?.naturalWidth)return;
  g.save();g.translate(Math.round(x),y);
  const h=size*.85;
  g.fillStyle='#234926';g.fillRect(-3,-h,6,h);
  g.fillStyle='#bfd448';g.fillRect(-1,-h,2,h);
  g.drawImage(img,104,2,112,78,-size*.65,-size*.68,size*1.3,size*.7);
  g.translate(0,-h);
  if(on){
   const radius=size*1.4,glow=g.createRadialGradient(0,0,0,0,0,radius);
   glow.addColorStop(0,color);glow.addColorStop(1,color+'00');
   g.fillStyle=glow;g.fillRect(-radius,-radius,2*radius,2*radius);
   for(let i=0;i<9;i++){
    const a=t+i*2.4,d=size*(.7+.3*Math.cos(i*9+t*2));
    g.fillStyle=i%2?'#fffce2':color;
    g.fillRect(Math.round(Math.cos(a)*d),Math.round(Math.sin(a)*d),3,3);
   }
  }else g.globalAlpha=.72;
  g.rotate(.09*Math.sin(t*2+x));
  const s=on?size:size*.61;
  g.drawImage(img,2,2,96,94,-s/2,-s/2,s,s);g.restore();
 }
 function draw(g,t){
  const m=MAPS[p.map],f=m?.finale;
  if(!f||!book(p))return false;
  const c=f.chapter,r=gardens[c],a=state(p,c),gate=f.trail;
  if(reduced.matches)t=0;
  if(gate){
   const dx=Math.abs(gate.x-p.x),dy=Math.abs(gate.y-p.y),close=near(gate.x,gate.y);
   if(dx>W)return false;
   g.save();
   if(close||a.claimed||dy<70&&dx<236){
    g.globalAlpha=close?1:.72;SproutPortal.draw(g,gate.x,gate.y,114);g.globalAlpha=1;
    if(close)label(g,gate.x,gate.y-144,Story.control('dropThrough')+' · '+r.name,r.color);
   }else bloom(g,gate.x,gate.y,t,r.color,true,31);
   g.restore();return false;
  }
  if(!f.grove)return false;
  g.save();
  const img=image(tree(c));
  if(img?.naturalWidth){
   const h=[433,406,498,380,465,450][c],w=h*img.naturalWidth/img.naturalHeight;
   g.save();g.translate(treeX(c)+20,GROUND+5);if(c===0||c===5)g.scale(-1,1);
   g.drawImage(img,-w/2,-h,w,h);g.restore();
  }
  SproutPortal.draw(g,150,GROUND,139);
  label(g,150,GROUND-169,Story.control('dropThrough')+' · '+MAPS[Story.ids[f.host]].name,'#fff0bf');
  m.platforms.slice(0,3).forEach((b,i)=>{
   const x=b.x+b.w/2,on=r.order.slice(0,a.step).includes(String(i)),close=near(x,b.y,112);
   bloom(g,x,b.y,t,r.color,on,49);
   label(g,close?p.x+155:x,b.y-87,(close?Story.control('talk')+' · ':'')+r.words[i]+(on?' ✓':''),on?r.color:'#fff5d9');
  });
  const pick=near(treeX(c),GROUND,119);
  if(a.step===3&&!a.claimed&&!pick){
   const left=Story.camera.left(),px=Math.max(left+174,Math.min(left+W-210,p.x));
   label(g,px,100,(p.x>treeX(c)?'← ':'')+'큰 꽃 · 지상에서 '+Story.control('talk')+(p.x<treeX(c)?' →':''),r.color);
  }
  bloom(g,treeX(c),GROUND,t,r.color,a.step===3,84);
  label(g,treeX(c),GROUND-159,(pick?Story.control('talk')+' · ':'')+(a.claimed?'기억 읽기':a.step===3?r.token+' 채집':'잠든 꽃'),r.color);
  if(a.step<3){
   label(g,Story.camera.left()+W/2,90,Story.control('talk')+' · '+r.hint+'  '+a.step+' / 3',r.color);
   const list=m.platforms.slice(0,3),left=Story.camera.left();
   const remaining=list.filter((b,i)=>!r.order.slice(0,a.step).includes(String(i)));
   for(const d of [-1,1]){
    const off=remaining.filter(b=>(b.x+b.w/2-left-W/2)*d>W/2-20);
    if(off.length)label(g,left+W/2+d*(W/2-97),GROUND-58,d<0?'← 꽃 '+off.length:'꽃 '+off.length+' →',r.color);
   }
  }
  g.restore();return true;
 }
 return Object.freeze({install,portal,talk,draw,summary,guide,treeX});
})();
