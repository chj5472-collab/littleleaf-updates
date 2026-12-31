'use strict';
// All permanent progress belongs to the character, including cooldowns and receipts.
// The atlas already tracks real visits, so this window never infers discovery from level.
window.LeafLife=(()=>{
 const num=n=>Number.isSafeInteger(n)&&n>0?n:0;
 const obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
 const usable=(hero,slot)=>started&&p===hero&&Number.isInteger(slot)&&slot>=0&&activeCharacterSlot===slot&&
  !!hero?.story&&hero.hp>0&&!window.leafLoading&&!Story.paused&&!window.StoryTrial?.active?.()&&
  !(typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit);
 const band=level=>Math.max(0,Math.min(9,Math.floor((level-10)/5)));
 const rank=n=>Math.min(10,Math.floor(Math.sqrt(n/3))+1);
 const stock=(hero,id)=>num(hero.story.materials?.[id]);
 const item=(part,kind)=>LeafMaterials.gatheredAt(part,kind);
 const resource=id=>LeafMaterials.get(id);
 const sound=name=>{if(typeof leafSound!=='undefined')leafSound.play(name)};
 function book(hero){
  const old=obj(hero.story.life);
  return {...old,version:1,xp:num(old.xp),counts:{...obj(old.counts)},where:{...obj(old.where)},made:{...obj(old.made)},rewards:{...obj(old.rewards)}};
 }
 function acquired(hero,id){return Math.max(stock(hero,id),num(hero.story.life?.counts?.[id]))}
 function saveChange(hero,operation,onSaveFailure){
  const old={life:hero.story.life,materials:hero.story.materials,gathering:hero.story.gathering,consumables:hero.story.consumables};
  const {coins,potions,gear,hp,mp}=hero;
  const life=book(hero),bag={...obj(old.materials)};
  let undoGear,writing=false;
  try{
   const result=operation(life,bag,()=>{
    // StoryLedger caches references to inventory and collection. Restore those arrays
    // in place on a failed write so the next successful pickup remains visible.
    const snapshot=gear&&{...gear},bagLength=gear?.inventory?.length,known=gear?.collection?.length;
    if(gear?.bestGrades)snapshot.bestGrades={...gear.bestGrades};
    undoGear=()=>{
     if(gear){
      for(const key of Object.keys(gear))if(!Object.hasOwn(snapshot,key))delete gear[key];
      Object.assign(gear,snapshot);
      if(bagLength!=null)gear.inventory.length=bagLength;
      if(known!=null)gear.collection.length=known;
     }
     hero.gear=gear;
    };
   });
   if(!result)throw Error('transaction');
   hero.story.life=life;hero.story.materials=bag;writing=true;
   if(save()!==true)throw Error('save');
  }catch{
   Object.assign(hero.story,old);hero.coins=coins;hero.potions=potions;hero.hp=hp;hero.mp=mp;undoGear?.();
   if(writing)onSaveFailure?.();
   return false;
  }
  hud();window.LeafWindows?.refresh();return true;
 }
 // Guild progress is copied before mutation so a failed save cannot wear a
 // tool, pay an instructor or advance an objective in just one of the ledgers.
 function drafts(life){
  const old=obj(life.guild);
  return life.guild={...old,jobs:{...obj(old.jobs)},wear:{...obj(old.wear)},tools:{...obj(old.tools)}};
 }
 function guildChange(operation){
  if(!usable(p,activeCharacterSlot))return false;
  return saveChange(p,life=>operation(drafts(life),life));
 }
 // Existing kitchen ingredients, not quest items or new gathering discoveries.
 const forage=[{kind:0,id:'field_barley_grain',site:'약초'},{kind:3,id:'hedgehog_burr',site:'마른 가지'}];
 function foodSource(hero,id){
  const f=forage.find(row=>row.id===id),source=resource(id).source;
  if(!f)return source;
  return (hero.job==='warrior'?source+' 또는 ':'')+'Lv.30 원정부터 '+f.site+' 채집';
 }
 function collect(a,it,until){
  const {hero,slot,map,node}=a,now=Date.now(),end=hero?.story?.gathering?.cooldowns?.[node.id];
  if(!usable(hero,slot)||MAPS[hero.map]!==map||!it?.gathered||node.itemId!==it.id||
   !LeafRoads.gatherNodes(map).includes(node)||Math.abs(hero.x-node.x)>81||Math.abs(hero.y-node.y)>20||
   !Number.isFinite(until)||until<=now||end>now&&end<=until+5000)return false;
  if(stock(hero,it.id)>=999999){msg('이 재료를 더 보관할 수 없어요.');return false}
  let detail;
  const ok=saveChange(hero,(life,bag,protect)=>{
   const oldRank=rank(life.xp);
   const add=(id,n)=>{
    const before=stock(hero,id),count=Math.min(n,999999-before);
    if(count<=0)return 0;
    life.counts[id]=Math.min(Number.MAX_SAFE_INTEGER,acquired(hero,id)+count);
    life.where[id]=map.storyId;
    bag[id]=before+count;
    return count;
   };
   const fresh=!acquired(hero,it.id);
   const team=window.LeafGuild,kind=team?.profession(node.kind),tier=kind?team.tool(kind):0;
   const bonus=tier&&kind==='gather'?tier-1:0;
   const news=tier?team.harvest(drafts(life),node,protect):'';
   if(news===false)return false;
   const earned=add(it.id,1+bonus+Number(Math.random()<(oldRank-1)*.035));
   const resin=node.kind===3&&Math.random()<.15&&add('gather_amber',1);
   // Keep the existing yield rolls, node cooldown, and XP. A full side stack
   // never blocks gathering the resource or any resin.
   const f=map.finale;
   const extra=hero.secondJob&&hero.level>=30&&hero.level>=map.min&&f?.stage>=1&&f.stage<=3&&
    forage.find(row=>row.kind===node.kind);
   const found=extra&&add(extra.id,1);
   const state=obj(hero.story.gathering);
   hero.story.gathering={...state,version:1,cooldowns:{...obj(state.cooldowns),[node.id]:until}};
   life.xp+=1;
   detail=it.name+' × '+earned+news+(found?' · '+resource(extra.id).name+' × 1':'')+(resin?' · 호박빛 수지 발견':'')+
    (rank(life.xp)>oldRank?' · 생활 Lv.'+rank(life.xp):fresh?' · 도감에 등록했어요':'');
   return true;
  });
  if(!ok){msg('저장하지 못해 재료를 남겨 두었어요.');return false}
  // The field receipt already includes the material and wear. A second
  // copy above the hotbar covered the pinned objective on narrow windows.
  sound('portal');msg(detail);return true;
 }
 // No cast or catch animation is serialized. The fish itself is granted only
 // by the successful inventory transaction, never by a render event.
 const fishId='gather_trout',pier=1410;
 let cast=null,landing=null;
 const atPier=()=>MAPS[p.map]?.storyId==='camp'&&MAPS[p.map].width>=1700&&
  Math.abs(p.x-pier)<=76&&Math.abs(p.y-GROUND)<=20&&!menuOpen&&usable(p,activeCharacterSlot);
 const angler=()=>({owner:p,slot:activeCharacterSlot,map:p.map,job:p.job,second:p.secondJob,x:p.x});
 const fishingHere=s=>s.owner===p&&s.slot===activeCharacterSlot&&s.map===p.map&&s.job===p.job&&s.second===p.secondJob&&atPier()&&
  Math.abs(p.x-s.x)<=8&&Math.abs(p.y-GROUND)<=3&&!(typeof action!=='undefined'&&action)&&
  !window.StoryDialogue?.active?.()&&!window.StoryEvents?.active?.();
 function rod(){
  if(cast&&!fishingHere(cast))cast=null;
  return cast;
 }
 // Stage one local request. No bite timer, reward roll or splash runs
 // until the visible angler can perform the whole cast. Never let an old
 // promise launch a fishing action after leaving this pier or save slot.
 function rodStatus(){
  if(!window.LeafWorkMotion?.rodStatus)return 'ready';
  return LeafWorkMotion.rodStatus(p,typeof custom==='undefined'?'male':custom.gender);
 }
 function launch(s,now){
  const status=rodStatus();
  if(status==='loading')return false;
  if(status!=='ready'){
   cast=null;
   msg('낚시 동작을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.');
   return false;
  }
  s.time=now;s.bite=now+1700+Math.floor(Math.random()*1600);s.end=s.bite+1700;
  splash('cast');msg('찌가 잠기면 '+Story.control('talk')+' 키로 낚아채세요.');
  return true;
 }
 function fishing(){
  if(!cast&&!landing)return;
  const now=Date.now();
  if(landing){
   if(now<landing.time+840&&fishingHere(landing))return {phase:'reel',ms:now-landing.time};
   landing=null;
  }
  const s=rod();
  if(!s||s.time===null||now>s.end)return;
  if(now>=s.bite)return {phase:'bite',ms:now-s.bite};
  if(now<s.time+680)return {phase:'throw',ms:now-s.time};
  return {phase:'wait',ms:now-s.time-680};
 }
 // Short line, water and float sounds follow the effects volume slider.
 function splash(kind){
  const bus=typeof leafSound!=='undefined'&&leafSound.storyBus?.();
  if(!bus?.out||!bus.ac?.createBuffer||bus.ac.state!=='running')return;
  const {ac,out}=bus,t=ac.currentTime;
  const snap=kind==='cast',bite=kind==='bite',up=kind==='reel';
  const d=snap?.21:up?.27:.13,n=Math.ceil(ac.sampleRate*d);
  const voice=ac.createBufferSource(),data=voice.buffer=ac.createBuffer(1,n,ac.sampleRate);
  const values=data.getChannelData(0);
  // Local noise avoids advancing the game's loot and encounter RNG.
  let seed=735,prev=0;
  for(let i=0;i<n;i++){
   seed=(Math.imul(1664525,seed)+1013904223)>>>0;
   const r=seed/2147483648-1,f=i/n;
   prev+=(r-prev)*(snap?.14+.36*f:.46);
   values[i]=(r-prev)*Math.sin(Math.PI*f)*(1-f)*(snap?.034:up?.075:.045);
  }
  voice.connect(out);voice.start(t);
  if(snap)return;
  for(let i=0;i<(up?5:2);i++){
   const start=t+i*(bite?.086:.036),hz=(bite?670:up?290:355)*(1+i*.39);
   const drop=ac.createOscillator(),level=ac.createGain();
   drop.frequency.setValueAtTime(hz,start);drop.frequency.exponentialRampToValueAtTime(hz*1.74,start+.065);
   level.gain.setValueAtTime(.0001,start);level.gain.linearRampToValueAtTime(bite?.083:.047,start+.006);
   level.gain.exponentialRampToValueAtTime(.0001,start+.104);
   drop.connect(level);level.connect(out);drop.start(start);drop.stop(start+.108);
  }
 }
 function fish(){
  const current=rod(),now=Date.now();
  if(!atPier()||Math.abs(p.y-GROUND)>3||typeof action!=='undefined'&&action)return false;
  if(current?.time===null)return true;
  if(!current||now>current.end){
   landing=null;
   cast={...angler(),time:null};
   if(!launch(cast,now)&&cast)msg('낚싯대를 준비하고 있어요.');
   return true;
  }
  if(now<current.bite){msg('아직 입질이 없어요.');return true}
  cast=null;
  if(stock(p,fishId)>=999999){msg('송어를 더 보관할 수 없어요.');return true}
  const ok=saveChange(p,(life,bag)=>{
   life.counts[fishId]=acquired(p,fishId)+1;
   life.where[fishId]='camp';life.xp++;
   bag[fishId]=stock(p,fishId)+1;return true;
  });
  if(ok){
   landing={...angler(),time:now};
   splash('reel');sound('questDone');msg('달빛송어 × 1 · 도감의 제작 탭에서 요리할 수 있어요.');
   window.LeafHuntLog?.push('달빛송어 × 1');
  }else msg('저장하지 못해 송어를 놓아줬어요.');
  return true;
 }
 function drawFishing(g){
  const current=rod(),now=Date.now();
  if(current&&now>current.end){cast=null;msg('송어가 달아났어요. 다시 낚싯대를 드리우세요.')}
  if(MAPS[p.map].storyId!=='camp'||MAPS[p.map].width<1700)return;
  // Warm the current outfit while walking up to the bank. Keep the actual
  // interaction radius unchanged and keep menu/paused frames side-effect free.
  if(cast?.time===null)launch(cast,now);
  else if(!cast&&!landing&&!menuOpen&&usable(p,activeCharacterSlot)&&Math.abs(p.x-pier)<=460)rodStatus();
  const here=atPier(),state=fishing(),bite=state?.phase==='bite';
  if(cast&&cast.time!==null&&!cast.landed&&now>=cast.time+680){cast.landed=true;if(!bite)splash('float')}
  if(bite&&!cast.signaled){cast.signaled=true;splash('bite')}
  const box=(ink,x,y,w,h)=>{g.fillStyle=ink;g.fillRect(x,y,w,h)};
  g.save();g.translate(pier+48,GROUND);
  if(!state){
   // The spare rod is propped on the bank only while the angler is away.
   const dark='#341c26';
   box('#21152177',-40,-3,55,6);
   for(let i=0;i<32;i++){
    const x=-24+i*3,y=-i*4+Math.max(0,i-21)*2;
    box(dark,x-4,y-6,10,8);box(i%6?'#e9af52':'#ffeed0',x-2,y-4,6,4);
   }
   box(dark,-13,-31,20,19);box('#91704d',-10,-28,14,13);box('#ffde8a',-7,-26,8,7);
   box('#e3f0eb',71,-106,1,66);
   box(dark,67,-49,10,20);box('#fe5c31',69,-47,6,7);box('#ffecb1',69,-40,6,7);
  }
  const label=!here?'송어 낚시터':cast?.time===null?'낚싯대 준비 중…':!state?Story.control('talk')+' · 낚시':
    bite?Story.control('talk')+' · 낚아채기!':state.phase==='reel'?'달빛송어를 낚았어요!':
    state.phase==='throw'?'찌를 던지는 중':'입질을 기다리는 중';
  g.font='bold 16px sans-serif';g.textAlign='center';
  const w=Math.ceil(g.measureText(label).width/2)+12;
  g.translate(-127,55);
  box(bite?'#ffe486':'#10292ce6',-w,-287,w*2,30);
  g.fillStyle=bite?'#542319':'#fff7d4';g.fillText(label,0,-266);
  g.restore();
 }
 const requirements=(hero,recipe)=>recipe.cost.map(([id,n])=>({name:resource(id).name,n,have:stock(hero,id)}));
 // Ingredients are the actual monster drops (not quest-only copies of grain).
 const kitchen=[
  ['trout','달빛송어탕',35,15,[[fishId,1]]],
  ['tea','새잎차',0,35,[['dew_jelly',2]]],
  ['stew','꼬마버섯 수프',35,0,[['spotted_mushroom',2]]],
  ['porridge','보리여울 약초죽',50,25,[['field_barley_grain',1],['gather_1_herb',1]]],
  ['cake','알밤 보리떡',45,45,[['hedgehog_burr',1],['field_barley_grain',1]]]
 ].map(([key,name,hp,mp,cost])=>({key:'food/'+key,name,hp,mp,cost,kind:'food',amount:1}));
 function serving(hero,r){
  return num(hero.story.life?.pantry?.[r.key]);
 }
 function eat(hero,slot,key){
  const r=kitchen.find(r=>r.key===key);
  if(!r||!usable(hero,slot)||!serving(hero,r))return false;
  const now=Date.now(),wait=num(hero.story.life?.mealUntil)-now;
  if(wait>0&&wait<=30000)return false;
  const gain=(max,current,pct)=>Math.min(Math.max(0,max-current),Math.ceil(max*pct/100));
  const hp=gain(maxHP(),hero.hp,r.hp),mp=gain(maxMP(),hero.mp,r.mp);
  if(!Number.isFinite(hp+mp)||!(hp+mp))return false;
  const ok=saveChange(hero,life=>{
   life.pantry={...life.pantry,[key]:serving(hero,r)-1};
   life.mealUntil=now+30000;
   hero.hp+=hp;hero.mp+=mp;
   return true;
  });
  if(ok){
   const details=[r.name,hp?'HP +'+hp:'',mp?'MP +'+mp:''].filter(Boolean).join(' · ');
   sound('questDone');msg(details);window.LeafHuntLog?.push(details);
  }
  return ok;
 }
 function dishArt(r){
  // Small pixel plates keep the food readable at the same scale as gear.
  const palettes={trout:['#357885','#d77e35','#ffda93'],tea:['#427543','#84b83e','#dce279'],stew:['#ad4924','#ed9637','#ffda7b'],
   porridge:['#b5884a','#e7bf78','#fff0c6'],cake:['#833f24','#af6537','#f8c578']};
  const art=document.createElement('canvas');art.width=art.height=20;art.className='life-dish';
  const g=art.getContext('2d'),[shade,mid,light]=palettes[r.key.slice(5)];
  const box=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  const ink='#4a281b',rim='#fffad8',base='#8f4631',tea=r.key==='food/tea',cake=r.key==='food/cake';
  for(let y=0;y<5;y++)for(const x of [6,10,13])if(!cake)box('#aa7a4866',x+(y<2?0:y<4?1:0),y,1,1);
  box('#59331c44',3,17,14,1);box(ink,6,15,8,2);
  if(tea){box(ink,14,8,6,6);box('#e1b268',14,9,5,4);box(rim,14,10,4,2)}
  for(let i=0;i<6;i++){
   const x=(tea?4:1)+(i>>1),w=(tea?12:18)-(i>>1)*2;
   box(ink,x,10+i,w,1);box(i===0?rim:i===1?'#db944b':base,x+1,10+i,w-2,1);
   if(i>=2&&i<5)box('#ffd481',x+2,10+i,2,1);
  }
  for(const [y,offset] of [[6,3],[7,1],[8,0],[9,0],[10,1],[11,3]]){
   const x=(tea?3:1)+offset,w=20-2*x;
   box(ink,x,y,w,1);box(rim,x+1,y,w-2,1);
   if(y>6&&y<11)box(y===7?shade:mid,x+2,y,w-4,1);
  }
  if(cake){
   for(const [x,y] of [[7,4],[3,7],[11,7]]){
    box(ink,x+1,y,5,6);box(ink,x,y+1,7,4);box(mid,x+1,y+1,5,4);
    box(light,x+2,y+1,3,2);box(shade,x+2,y+4,3,1);
   }
  }else{
   box(light,6,8,3,1);box(light,10,10,3,1);box('#44763a',10,7,4,2);box('#92ca43',12,6,2,2);
   if(!tea){box('#c9561f',5,9,2,1);box('#783b1e',11,9,3,1);box(light,11,8,2,1)}
  }
  return art;
 }
 // One shared choice across seven gear slots. Read actual victories, not the
 // achievement payout, so old characters and unclaimed medals work too.
 function deepCount(hero){
  const books=hero?.story?.journal?.finale?.books;
  return Array.isArray(books)?books.slice(0,6).filter(b=>Number.isFinite(b?.best)&&b.best>0).length:0;
 }
 const deepReady=hero=>!!(hero?.level>=60&&hero.secondJob&&hero.story?.journal?.finale?.ended&&
  !hero.story.life?.deepPiece&&deepCount(hero)===6);
 const expeditionCraft=(hero,part)=>part>=4&&Number.isSafeInteger(hero.level)&&hero.level>=10+5*part&&
  !!hero.job&&!!hero.secondJob&&(window.LeafFirstJob?.advanced?.(hero)??true);
 // A missing balance in an old save means zero. Never replace an invalid
 // balance with a fresh stack, or consume ingredients above the stack limit.
 function shardQuote(hero,recipe){
  const field=recipe.kind==='highShard'?'forgeHighShards':'forgeShards';
  const held=hero.gear?.[field],count=held===undefined?0:held;
  if(hero.gear?.version!==1||!Number.isSafeInteger(count)||count<0||count>999999||
   recipe.cost.some(([id])=>stock(hero,id)>999999))return {reason:'강화석과 재료 수량을 확인해 주세요.'};
  if(count+recipe.amount>999999)return {reason:'강화석 보관 한도에 도달했어요.'};
  return {field,count};
 }
 // Receipts survive selling the item, changing jobs and loading older saves.
 // Dropped or bought equipment never consumes the first-craft allowance.
 function firstPattern(hero,level){
  if(level>=60||!hero.secondJob)return false;
  return !Object.entries(obj(hero.story?.life?.made)).some(([key,n])=>{
   if(!key.startsWith('gear/')||!num(n))return false;
   const made=window.LeafFirstJob?.get?.(key.slice(5),hero);
   return made?.late&&made.level===level;
  });
 }
 // Only suggest an unowned, wearable first craft. A locked item or a piece
 // waiting for bag space still counts. The atlas also remembers sold gear,
 // so its discovery flags alone cannot tell us what is available to wear.
 function firstFit(hero,rows){
  const api=window.LeafFirstJob;
  if(!api?.advanced?.(hero)||!Array.isArray(hero.gear?.inventory)||hero.level>=60)return;
  const candidates=rows.filter(r=>r.first&&r.gear?.late&&api.usable(hero,r.gear));
  if(!candidates.length)return;
  const owned=new Map();
  for(const row of hero.gear.inventory){
   const item=api.piece(row?.itemId,hero);
   if(!item||!api.usable(hero,item))continue;
   const level=api.plan(item)?.level;
   if(level>(owned.get(item.slot)||0))owned.set(item.slot,level);
  }
  const open=candidates.filter(r=>(owned.get(r.gear.slot)||0)<r.gear.level);
  const slots=['weapon','shirt','pants','gloves','hat','boots','cape'];
  // Prefer the class weapon, then fill holes before replacing older armor.
  const priority=({gear:g})=>g.slot==='weapon'?-1:(owned.get(g.slot)||0)*10+slots.indexOf(g.slot);
  return open.sort((a,b)=>priority(a)-priority(b))[0];
 }
 function smithPlan(hero,part){
  if(!expeditionCraft(hero,part)||part>9||!Number.isInteger(part))return;
  const pinned=blueprint(hero),rows=recipes(hero,part),pick=firstFit(hero,rows);
  const tracked=pinned?.part===part&&pinned.recipe.gear?pinned.recipe:null;
  return {part,recipe:tracked||pick||rows.find(r=>r.gear),pick,tracked:!!tracked};
 }
 function recipes(hero,part){
  if(!Number.isInteger(part)||part<0||part>9)return [];
  const herb=item(part,0),ore=item(part,1),crystal=item(part,2),wood=item(part,3),resin=item(part,4);
  const n=2+Math.floor(part/2);
  const rows=[
   {key:'heal',name:'체력 물약',kind:'hp_potion',amount:n,cost:[[herb,1]]},
   {key:'mana',name:'마나 물약',kind:'mp_potion',amount:n,cost:[[crystal,1]]},
   {key:'mixed',name:'혼합 물약',kind:'mixed_potion',amount:n*2,cost:[[herb,1],[crystal,1]]},
   {key:'forge',name:'기본 강화석',kind:'shard',amount:n,cost:[[ore,1],[crystal,1]]},
   {key:'resin',name:'기본 강화석',kind:'shard',amount:n*3,cost:[[ore,1],[resin,1]]},
   {key:'scroll',name:'가까운 마을 귀환 주문서',kind:'return_nearest',amount:1,cost:[[wood,1],[herb,1]]}
  ];
  if(part===2||part===3){
   for(const it of window.LeafFirstJob?.fieldPatterns?.(hero,part)||[]){
    const level=LeafFirstJob.plan(it).level;
    const cost=it.slot==='weapon'?[[ore,4],[crystal,2],[wood,2]]:
     it.slot==='cape'?[[herb,3],[crystal,2],[wood,2]]:[[ore,2],[crystal,1],[wood,1]];
    rows.push({key:'gear/'+it.id,name:'Lv.'+level+' '+it.name,kind:'gear',gear:it,amount:1,cost});
   }
  }
  if(part>=4){
   if(expeditionCraft(hero,part))rows.push({key:'forgeHigh',name:'고급 강화석',kind:'highShard',amount:1,
    cost:[[crystal,2],[ore,1],[wood,1]]});
   const levels=part===9?[55,60]:[Math.max(31,10+5*part)];
   for(const level of levels)if(hero.level>=level){
    const first=firstPattern(hero,level);
    for(const it of window.LeafFirstJob?.craftPool?.(hero,level)||[]){
     rows.push({key:'gear/'+it.id,name:'Lv.'+level+' '+it.name,kind:'gear',gear:it,amount:1,first,
      cost:[[ore,first?1:level===60?4:2],[crystal,first?1:level===60?3:2],[wood,1]]});
    }
   }
  }
  if(part===9&&deepReady(hero)){
   const choices=rows.filter(r=>r.gear?.level===60).map(r=>({...r,deep:true,key:'deep/'+r.gear.id,name:'전설 · '+r.gear.name}));
   rows.unshift(...choices);
  }
  return rows;
 }
 // The atlas shows one region. A stack in the bag can span regions (wood
 // and resin), so include earlier patterns the character can still make.
 function materialUses(id,rows){
  const needs=r=>r.cost.some(([key])=>key===id);
  const goods=new Set(),equipment=new Set();
  for(const r of rows)if(needs(r)){
   if(r.gear)equipment.add(r.gear.name);
   else goods.add(r.name);
  }
  if(equipment.size)goods.add(equipment.size===1?[...equipment][0]:'장비');
  const dishes=kitchen.filter(needs).map(r=>r.name);
  return {goods:[...goods],dishes};
 }
 function materialInfo(hero,id){
  const it=resource(id);
  if(!it)return;
  const rows=[];
  if(it.gathered&&id!==fishId){
   if(it.part!=null)rows.push(...recipes(hero,it.part));
   else for(let i=0;i<=band(hero.level);i++)rows.push(...recipes(hero,i));
  }
  const {goods,dishes}=materialUses(id,rows);
  if(!goods.length&&!dishes.length)return;
  return {uses:[...goods,...dishes],source:foodSource(hero,id),
   help:dishes.length?(goods.length?'도감 → 제작 · 요리는 ‘요리와 식사’에서 만들어요.':'도감 → 제작 → 요리와 식사'):
    '도감 → 제작에서 필요한 재료를 확인하세요.'};
 }
 function craft(hero,slot,part,key,onSaveFailure){
  if(!usable(hero,slot)||band(hero.level)<part)return false;
  if(typeof key!=='string')return false;
  if(!key.startsWith('food/')&&(!hero.job||hero.level<10))return false;
  const recipe=(part===0?kitchen.find(r=>r.key===key):null)||recipes(hero,part).find(r=>r.key===key);
  if(!recipe||requirements(hero,recipe).some(i=>i.have<i.n))return false;
  const {amount,kind}=recipe;
  const ok=saveChange(hero,(life,bag,protect)=>{
   if(kind==='food'){
    if(serving(hero,recipe)>=99)return false;
    life.pantry={...life.pantry,[key]:serving(hero,recipe)+1};
   }else if(kind==='gear'){
    protect();
    const row=LeafFirstJob.craft(hero,slot,recipe.gear.id,!!recipe.deep);
    if(!row)return false;
    if(recipe.deep){
     if(window.LeafEquipment.gradeOf(row)!==5)return false;
     life.deepPiece=recipe.gear.id;
    }
   }else if(kind==='shard'||kind==='highShard'){
    const quote=shardQuote(hero,recipe);
    if(quote.reason)return false;
    protect();hero.gear[quote.field]=quote.count+amount;
   }else{
    const max=LeafConsumables.catalog()[kind].maxStack;
    const data=hero.story.consumables||{version:1,counts:{},until:{},visited:{}};
    const before=num(kind==='mixed_potion'?hero.potions:data.counts?.[kind]);
    if(before+amount>max)return false;
    if(kind==='mixed_potion')hero.potions=before+amount;
    else hero.story.consumables={...data,counts:{...data.counts,[kind]:before+amount}};
   }
   for(const [id,n] of recipe.cost){
    life.counts[id]=acquired(hero,id);
    bag[id]-=n;
   }
   const pin=life.blueprint;
   if(pin?.part===part&&pin.key===key||recipe.deep&&typeof pin?.key==='string'&&pin.key.startsWith('deep/'))delete life.blueprint;
   life.made[key]=num(life.made[key])+1;life.xp+=2;
   return true;
  },onSaveFailure);
  if(ok){sound('questDone');msg(recipe.name+' × '+amount+' 제작 완료')}
  return ok;
 }
 // One optional, character-owned recipe. A saved pin never grants a recipe
 // or locks a price. Recheck both equipment eligibility and quantities.
 const pinnable=r=>!!r&&(r.gear?.late||r.kind==='highShard');
 function track(hero,slot,part,key){
  if(!usable(hero,slot))return false;
  if(key===null)return saveChange(hero,life=>{delete life.blueprint;return true});
  if(!expeditionCraft(hero,part)||!pinnable(recipes(hero,part).find(r=>r.key===key)))return false;
  return saveChange(hero,life=>{life.blueprint={part,key};return true});
 }
 function blueprint(hero){
  const pin=hero?.story?.life?.blueprint;
  if(!pin||!Number.isInteger(pin.part)||!expeditionCraft(hero,pin.part))return;
  const r=recipes(hero,pin.part).find(row=>row.key===pin.key);
  if(pinnable(r))return {part:pin.part,recipe:r};
 }
 let activeNode;
 function workTarget(map){
  const x=activeNode;
  return x&&x.hero===p&&x.slot===activeCharacterSlot&&x.map===map&&
   x.pin===p.story?.life?.blueprint&&x.materials===p.story?.materials?x.node:undefined;
 }
 // Receiving a crafted piece uses a job slot. Recount queued gear as
 // delivered to exclude carried adventurer pieces and retired items.
 function gearSpaceHint(hero){
  const rows=hero.gear?.inventory,api=window.LeafEquipment;
  const limit=typeof StoryLedger==='undefined'?null:StoryLedger.capacity;
  if(!Number.isInteger(limit)||!api?.bagUsage||!Array.isArray(rows)||rows.length<limit)return '';
  const {used}=api.bagUsage(hero);
  if(used<limit)return '';
  const queued=rows.filter(r=>r?.pending).map(({itemId})=>({itemId}));
  const waiting=api.bagUsage(hero,queued).used;
  return '직업 장비 '+(used-limit+waiting+1)+'개 정리'+(waiting?' · 대기 '+waiting+'개':'');
 }
 // Match the field interaction at both the platform and horizontal boundaries.
 function nodeAction(node){
  if(LeafRoads.work?.()?.node===node)return node.kind===1||node.kind===2?'채광 중':'채집 중';
  const dx=Math.abs(node.x-p.x);
  if(dx<=67&&Math.abs(p.y-node.y)>=20)return '지상으로 내려가기';
  if(dx<230&&LeafRoads.gatheringThreat?.(node))return '주변 몬스터 먼저 처치';
  if(dx<=67)return Story.control('talk');
 }
 function planHint(){
  activeNode=undefined;
  const plan=blueprint(p);
  if(!plan||p.hp<=0)return;
  const {part,recipe}=plan,chapter=part-4,here=MAPS[p.map],f=here?.finale;
  const goals=recipe.cost.map(([id,n])=>({id,n,have:stock(p,id),mat:resource(id)}));
  const missing=goals.filter(t=>t.have<t.n);
  const count=goals.reduce((a,t)=>a+Math.min(t.have,t.n),0)+'/'+goals.reduce((a,t)=>a+t.n,0);
  const title=recipe.name,ready=!missing.length;
  const hint=line=>({line,count,title,ready,key:recipe.key,part});
  if(ready){
   const full=recipe.gear&&gearSpaceHint(p);
   return full?{...hint('가방 가득 · '+full),ready:false}:hint('재료 준비 완료 · 제작 열기');
  }
  const arc=p.story.journal?.finale;
  if(chapter>(arc?.chapter??-1)&&!arc?.ended&&f?.chapter!==chapter){
   const home=MAPS[Story.ids['finale_'+chapter+'_0']];
   return hint((home?.name||'다음 원정지')+' 도착 후 채집');
  }
  const job=t=>t.mat.kind===3?'gather':'mine';
  const usable=missing.filter(t=>!window.LeafGuild?.tool?.(job(t))||LeafGuild.condition(job(t)).left>0);
  if(!usable.length)return hint('대장간 보급품 · '+(job(missing[0])==='mine'?'곡괭이':'낫')+' 수리');
  const woodOnly=usable.length===1&&usable[0].mat.kind===3;
  const pick=LeafRoads.resourceRoute(woodOnly&&f?f.chapter:chapter,n=>usable.some(t=>t.id===n.itemId));
  if(!pick)return hint(usable[0].mat.name+' · 채집 도감 확인');
  const {node,map,wait}=pick,t=usable.find(v=>v.id===node.itemId);
  const name=t.mat.name+' '+t.have+'/'+t.n;
  if(here!==map){
   const via=window.LeafFinale?.nextStop?.(map),gate=via&&LeafFinale.nextGate?.(via);
   return hint((gate?gate.dir<0?'← ':'→ ':'')+(via||map.name)+(via&&via!==map.name?' 경유':'')+' · '+t.mat.name);
  }
  if(wait)return hint(name+' · '+wait+'초 후');
  activeNode={hero:p,slot:activeCharacterSlot,map,materials:p.story.materials,pin:p.story.life.blueprint,node};
  const dx=node.x-p.x;
  const action=nodeAction(node);if(action)return hint(name+' · '+action);
  return hint((dx<0?'← 왼쪽':'오른쪽 →')+' · '+name);
 }
 function recordKill(m){
  const map=MAPS[p.map];
  if(!map?.finale?.stage||!m?.finale||m.alive!==false||!m.paid||m.monsterId!==map.storyId+'_mob'||
    !mobs.includes(m)||!usable(p,activeCharacterSlot))return;
  const log=p.story.monsterBook??={version:1,entries:{}};
  if(log.version!==1)return;
  const entries=log.entries??={},id='finale/'+m.monsterId;
  const kills=Math.min(Number.MAX_SAFE_INTEGER,num(entries[id]?.kills)+1);
  // A band leader is still one specimen, even when it awards three hunt points.
  const leaders=Math.min(kills,num(entries[id]?.leaders)+(m.echo&&!m.finaleBoss?1:0));
  entries[id]=leaders?{seen:true,kills,leaders}:{seen:true,kills};
 }
 function visited(hero,slot){
  if(typeof LeafAtlasData==='undefined')return [];
  const atlas=LeafAtlasData.visit();
  if(atlas?.owner!==hero||atlas.slot!==slot)return [];
  return MAPS.filter((m,i)=>m&&!m.retiredFirstJob&&m.name&&atlas.maps.has(m.storyId||'field-'+i));
 }
 function tasks(hero,slot){
  const v=book(hero),collected=new Set(LeafMaterials.entries(hero).map(a=>a[0]).concat(Object.keys(v.counts)));
  const count=[...collected].filter(id=>resource(id)?.gathered&&acquired(hero,id)>0).length;
  const crafted=Object.values(v.made).filter(n=>num(n)).length;
  const places=visited(hero,slot).length;
  return [
   ['field','로제의 채집 수업','서로 다른 채집물 발견',count,3,40,'gather'],
   ['amber','숲에 갇힌 햇빛','호박빛 수지 발견',acquired(hero,'gather_amber'),1,80,'gather'],
   ['alchemist','여행자의 작은 공방','서로 다른 제작법 사용',crafted,4,120,'craft'],
   ['trout','타라의 저녁 식탁','달빛송어 낚기',acquired(hero,fishId),5,50,'gather'],
   ['cook','마르타의 야영 식단','서로 다른 요리 만들기',kitchen.filter(r=>num(v.made[r.key])).length,3,140,'kitchen'],
   ['road','낯선 길에 남긴 발자국','지역 방문',places,12,60,'explore'],
   ['seeker','대륙의 길잡이','지역 방문',places,35,180,'explore'],
   ['library','대지의 기억','서로 다른 채집물 발견',count,20,400,'gather']
  ].map(([id,name,label,n,target,coins,mode])=>({id,name,label,n,target,coins,mode,paid:!!v.rewards[id]}));
 }
 function reward(hero,slot,id){
  if(!usable(hero,slot))return false;
  const row=tasks(hero,slot).find(r=>r.id===id);
  if(!row||row.paid||row.n<row.target||!Number.isSafeInteger(hero.coins+row.coins))return false;
  const ok=saveChange(hero,life=>{life.rewards[id]=true;hero.coins+=row.coins;return true});
  if(ok){sound('questDone');msg(row.name+' · '+row.coins+' 코인 획득')}
  return ok;
 }
 function mount(root,mode,view,live,select){
  const {player:hero,slot}=view,progress=book(hero);
  const current=()=>live()&&usable(hero,slot)&&root.isConnected;
  const el=(tag,cls,text)=>{
   const node=document.createElement(tag);
   if(cls)node.className=cls;
   if(text!=null)node.textContent=text;
   return node;
  };
  function button(label,run,enabled=true){
   const b=el('button','ll-button',label);b.type='button';b.disabled=!enabled;
   b.onclick=()=>{if(current()&&!b.disabled)run()};
   return b;
  }
  const head=el('div','life-head'),title=el('strong'),controls=el('div','life-controls'),list=el('div','life-list'),notice=el('div','life-notice');
  notice.setAttribute('role','status');
  head.append(title,controls);root.append(head,notice,list);
  function stoneIcon(high){
   const img=el('img','gear-icon');
   img.alt='';img.src='assets/story/guild/'+(high?'high':'basic')+'.webp';
   return img;
  }
  function card(name,details,badge,art){
   const row=el('article','life-card'),body=el('div');
   if(art)row.append(art);
   body.append(el('strong','',name),el('small','',details));
   row.append(body);
   if(badge)row.append(typeof badge==='string'?el('span','life-value',badge):badge);
   list.append(row);return row;
  }
  function recall(m,chapters,origin,n=0){
   if(!current()||mode!=='explore'||!chapters[n])return;
   const scene=chapters[n];
   const back=button('목록으로',()=>{
    view.lifeScroll=origin.top;select('explore');
    root.querySelector?.('[data-read="'+m.storyId+'"]')?.focus({preventScroll:true});
   });
   const links=chapters.map((v,i)=>{
    const b=button((i+1)+'번째',()=>recall(m,chapters,origin,i),i!==n);
    b.setAttribute('aria-label',v.name);
    if(i===n)b.setAttribute('aria-current','page');
    return b;
   });
   title.textContent=scene.name;controls.replaceChildren(...links,back);
   notice.textContent=scene.garden?m.name+' · 눌러 둔 잎과 기억':scene.mail?m.name+' · 주민 의뢰를 마치고 받은 편지':m.finale.region+' · '+m.name+' · 복원한 장면 '+chapters.length+'/3';
   list.replaceChildren();list.classList.add('life-memories');
   scene.lines.forEach((group,i)=>{
    const box=el('article','life-memory');
    box.append(el('h4','',scene.garden?(i?'지금의 내가 쓴 한 줄':'엘리나와의 기억'):scene.mail?'모험가에게':i?'두 발자국이 이어진 뒤':'발자국을 남기기 전'));
    for(const line of group){
     const row=el('p',line.npcId==='player'?'answer':'');
     row.append(el('strong','',line.npcId==='player'&&typeof custom!=='undefined'&&custom.name||line.speaker),el('span','',line.line));
     box.append(row);
    }
    list.append(box);
   });
   list.scrollTop=0;back.focus({preventScroll:true});
  }
  function makeRecipe(part,key,success,blocked){
   let failed=false;
   const ok=craft(hero,slot,part,key,()=>{failed=true});
   if(ok&&key.startsWith('deep/'))list.scrollTop=0;
   repaint(ok?success():failed?'저장하지 못해 제작을 취소했어요. 재료는 그대로예요. 저장 공간을 확인해 주세요.':blocked);
  }
  function repaint(note){
   const top=list.scrollTop;
   view.lifeNotice=note;view.lifeScroll=top;
   select(mode);
  }
  function claimables(section=mode){
   for(const r of tasks(hero,slot).filter(r=>r.mode===section)){
    const b=r.paid?'수령 완료':r.n>=r.target?button(r.coins+' 코인 받기',()=>{
     const ok=reward(hero,slot,r.id);
     repaint(ok?r.name+' · '+r.coins+' 코인을 받았어요.':'보상 내역과 저장 공간을 확인해 주세요.');
    }):Math.min(r.n,r.target)+' / '+r.target;
    card(r.name,r.label+' · 보상 '+r.coins+' 코인',b).classList.add('life-task');
   }
  }
  function link(label,open){
   controls.append(button(label,()=>{
    if(window.LeafWindows)LeafWindows.hide('inventory');else closeMenu();
    if(usable(hero,slot))open();
   }));
  }
  if(mode==='craft')controls.append(button(view.kitchen?'제작으로':'요리와 식사',()=>{
   view.kitchen=!view.kitchen;select('craft');
  }));
  if(mode==='craft'&&view.kitchen){
   title.textContent='마르타의 야영 식단';
   notice.textContent='재료를 모아 요리한 뒤 이곳에서 먹을 수 있어요. 음식은 종류별로 99개까지 보관할 수 있고 식사 후 30초 동안 배가 불러요.';
   for(const r of kitchen){
    const n=serving(hero,r),needs=requirements(hero,r),effects=[r.hp?'HP '+r.hp+'%':'',r.mp?'MP '+r.mp+'%':''].filter(Boolean).join(' · ');
    const cost=r.cost.map(([id],i)=>needs[i].name+' '+needs[i].have+'/'+needs[i].n+' ('+foodSource(hero,id)+')').join('\n');
    const actions=el('aside','life-actions');
    actions.append(button('요리',()=>makeRecipe(0,r.key,()=>r.name+' · 요리 완료','재료와 보유 한도를 확인해 주세요.'),
      n<99&&needs.every(v=>v.have>=v.n)),
     button('먹기',()=>{
      const wait=Math.ceil((num(hero.story.life?.mealUntil)-Date.now())/1000);
      repaint(eat(hero,slot,r.key)?r.name+' · 식사를 마쳤어요.':wait>0&&wait<=30?'아직 배가 불러요. '+wait+'초 후에 먹을 수 있어요.':'회복할 수치나 저장 상태를 확인해 주세요.');
     },n>0));
    card(r.name+' · '+n+'개',effects+' 회복\n'+cost,actions,dishArt(r));
   }
   claimables('kitchen');
  }else if(mode==='gather'||mode==='craft'){
   const currentBand=band(hero.level),selected=view.lifeBand??currentBand;
   const top=el('select');
   top.setAttribute('aria-label','채집 지역 레벨');
   for(let i=0;i<10;i++){
    const option=el('option','',('Lv.'+(10+5*i)+'~'+(15+5*i))+(i===currentBand?' · 현재':''));
    option.value=String(i);top.append(option);
   }
   top.value=String(selected);
   top.onchange=()=>{if(current()){view.lifeBand=Number(top.value);select(mode)}};
   controls.append(top,button(mode==='gather'?'제작하기':'채집 도감',()=>select(mode==='gather'?'craft':'gather')));
   const r=rank(progress.xp);
   title.textContent='생활 Lv.'+r+(r===10?' · 달인':'   '+progress.xp+' / '+(3*r*r));
   const data=recipes(hero,selected);
   if(mode==='gather'){
    notice.textContent='채집물 앞에서 '+Story.control('talk')+' 키를 누르고 잠시 멈춰 서세요. 숙련도가 오르면 추가 획득 확률이 높아져요.';
    if(window.LeafGuild&&hero.level>=15){
     const guild=hero.story.life?.guild;
     notice.textContent=guild?.introduced?'채광과 채집, 길돌 조사를 마치면 내구도가 1씩 줄어요. 마을 담당자나 원정 대장간의 보급품 탭에서 수리할 수 있어요.':hero.secondJob?'원정 대장간의 보급품 탭에서 전갈을 읽고 초급 도구를 받으세요.':'직업 교관이나 마을의 광부, 채집가, 탐험가에게 전갈을 확인하세요.';
     for(const [k,job] of [['mine','광부'],['gather','채집가'],['explore','탐험가']]){
      const t=LeafGuild.tool(k),row=LeafGuild.tools(k)[t-1],health=LeafGuild.condition(k);
      if(row){
       const img=el('img','gear-icon');img.src=row.icon;
       card(row.name,row.detail+'\n'+job+'에게 '+(t===1?'무료 수리':'전체 수리 '+health.cost+'코인'),health.left?'내구도 '+health.left+'/'+health.max:'수리 필요',img);
      }
     }
     const shardTip=LeafGuild.tool('mine')?'광석과 수정에서 기본 강화석을 얻어요. 고급 강화석까지 수정 채광 '+Math.max(1,(LeafGuild.tool('mine')===3?2:3)-(guild?.crystals||0))+'회 남음.':'마을 광부에게 초급 곡괭이를 받아야 채광으로 강화석을 얻을 수 있어요.';
     card('장비 강화석',shardTip+(expeditionCraft(hero,4)?'\n같은 원정지의 수정 2개와 광석 1개에 마른 가지 1개를 더하면 고급 강화석이 돼요.':''),
      '기본 '+(hero.gear?.forgeShards??0)+' · 고급 '+(hero.gear?.forgeHighShards??0));
    }
    const maps=MAPS.filter(m=>m&&!m.retiredFirstJob&&(!m.journey||m.journey.job===hero.job));
    for(let k=0;k<5;k++){
     const id=item(selected,k),it=resource(id),n=acquired(hero,id),where=progress.where[id];
     const sites=maps.filter(m=>window.LeafRoads?.gatherNodes(m).some(node=>node.itemId===(k===4?'gather_wood':id)&&node.part===selected)).map(m=>{
      if(!m.finale)return m.name;
      const later=MAPS[hero.map]?.finale?.chapter!==m.finale.chapter&&m.finale.chapter>(hero.story?.journal?.finale?.chapter??-1)&&!hero.story?.journal?.finale?.ended;
      const flag=later?'원정 도착 후':hero.level<m.min?'Lv.'+m.min+'부터':MAPS[hero.map]===m?'현재 위치':'채집 가능';
      return m.name+' ('+flag+')';
     });
     const last=n&&typeof where==='string'&&where?MAPS.find(m=>m?.storyId===where)?.name:undefined;
     const source=(k===4?'마른 가지 채집 시 15% · ':'')+(sites.slice(0,selected>=4?3:2).join(selected>=4?'\n':', ')||it.source);
     const {goods,dishes}=materialUses(id,data),uses=[...goods,...dishes];
     const extra=selected>=4&&forage.find(row=>row.kind===k);
     if(extra)uses.push(resource(extra.id).name+'도 함께 획득');
     card(it.name,source+(last?'\n최근 발견 · '+last:'')+'\n'+uses.join(' · '),
      n?'보유 '+stock(hero,id)+'\n누적 '+n:'미발견',LeafMaterials.icon(id)).dataset.known=String(!!n);
    }
    const n=acquired(hero,fishId);
    card('달빛송어','모닥불 야영지 동쪽 · '+Story.control('talk')+' 키로 낚시\n달빛송어탕',
     n?'보유 '+stock(hero,fishId)+'\n누적 '+n:'미발견',LeafMaterials.icon(fishId)).dataset.known=String(!!n);
   }else{
    notice.textContent=hero.job?'강화에는 코인이 들어요. +5부터는 기본 강화석, +9부터는 고급 강화석도 필요해요.':'전직 후 사냥터에서 재료를 모아 제작하세요.';
    const finale=selected===9&&hero.story?.journal?.finale?.ended;
    if(finale){
     const piece=LeafFirstJob.get(progress.deepPiece);
     notice.textContent=progress.deepPiece?'심층 제작 완료 · '+(piece?.name||'전설 장비'):
      deepReady(hero)?'심층 제작 · 60레벨 전설 장비 7개 중 한 부위만 선택할 수 있어요.':
      '심층 수호자 '+deepCount(hero)+'/6 · 모두 이기면 60레벨 전설 장비 한 부위를 제작할 수 있어요.';
    }
    const pin=blueprint(hero),active=pin?.part===selected?pin.recipe.key:null;
    const introductory=data.find(r=>r.first),pick=firstFit(hero,data);
    const full=data.some(r=>r.gear)&&gearSpaceHint(hero);
    if(full){
     const detail=finale?' / '+notice.textContent:introductory?' · 첫 제작 지원 적용 중':'';
     notice.textContent='가방 가득 · '+full+' (판매 또는 분해)'+detail;
    }else if(introductory&&!finale)notice.textContent='Lv.'+introductory.gear.level+' 첫 제작 지원 · 한 부위만 광석, 수정, 마른 가지가 1개씩 들어요. 다음부터는 광석과 수정이 2개씩 필요해요.';
    function trackingButton(r){
     const on=active===r.key;
     const b=button(on?'추적 해제':'재료 추적',()=>{
      const ok=track(hero,slot,selected,on?null:r.key);
      if(ok){list.scrollTop=0;window.LeafQuestUI?.refresh(true)}
      repaint(ok?(on?'재료 추적을 해제했어요.':r.name+' · 퀘스트 창에서 재료 안내를 누르면 이 제작법이 열려요.'):'저장하지 못했어요. 다시 시도해 주세요.');
     });
     b.dataset.track=r.key;b.setAttribute('aria-pressed',String(on));
     b.title=r.name+' · '+b.textContent;return b;
    }
    let resetChoice;
    const priority=r=>r.key===active?0:r===pick?1:view.gearFirst&&r.gear?2:3;
    for(const recipe of active||pick||view.gearFirst?[...data].sort((a,b)=>priority(a)-priority(b)):data){
     const pinned=active===recipe.key;
     const mark=row=>{if(pinned)row.classList.add('life-pinned');return row};
     const needs=requirements(hero,recipe);
     let enabled=hero.job&&hero.level>=10&&selected<=currentBand&&needs.every(v=>v.have>=v.n);
     function craftButton(label,run){
      if(!recipe.gear||!full)return button(label,run,enabled);
      const b=button('가방 가득',null,false);
      b.title=full+' (판매 또는 분해)';
      return b;
     }
     if(recipe.deep){
      const costs=needs.map(r=>r.name+' '+r.have+'/'+r.n).join(' · ');
      const actions=el('span','life-deep-actions');
      const name=recipe.gear.name;
      const selectPiece=()=>{
       resetChoice?.();resetChoice=reset;
       actions.replaceChildren(button('제작 확정',()=>{
        makeRecipe(selected,recipe.key,()=>'전설 · '+name+' 제작 완료','가방 여유와 재료를 확인해 주세요. 제작 기회는 남아 있어요.');
       }),button('취소',reset));
      };
      function reset(){actions.replaceChildren(craftButton('선택',selectPiece),trackingButton(recipe))}
      reset();
      const art=LeafFirstJob.icon(recipe.gear);
      mark(card(recipe.name,costs,actions,art)).classList.add('life-deep');
      continue;
     }
     if(recipe.kind==='highShard'){
      const quote=shardQuote(hero,recipe);
      const detail=needs.map(r=>r.name+' '+r.have+'/'+r.n).join(' · ');
      const make=button('제작',()=>{
       makeRecipe(selected,recipe.key,()=>'고급 강화석 제작 완료 · 보유 '+hero.gear.forgeHighShards+'개','재료와 보유 한도를 확인해 주세요.');
      },enabled&&!quote.reason);
      const actions=el('aside','life-actions');actions.append(make,trackingButton(recipe));
      mark(card('고급 강화석 × 1',detail+'\n'+(quote.reason||'+9 강화부터 사용 · 보유 '+quote.count+'개'),actions,stoneIcon(true)));
      continue;
     }
     const b=craftButton('제작',()=>{
      makeRecipe(selected,recipe.key,()=>recipe.name+' × '+recipe.amount+' 제작 완료','재료, 가방 여유와 보유 한도를 확인해 주세요.');
     });
     const archivedWeapon=recipe.gear?.kit&&hero.secondJob&&recipe.gear.kit!==LeafFirstJob.kitFor(hero);
     const name=recipe.name+(archivedWeapon?' · 수집용 (착용 불가)':' × '+recipe.amount);
     let actions=b;
     if(pinnable(recipe)){
      actions=el('aside','life-actions');actions.append(b,trackingButton(recipe));
     }
     const labels=needs.map(r=>r.name+' '+r.have+'/'+r.n);
     const suggested=recipe===pick;
     const stat=recipe.gear?.late?window.LeafFirstJob?.plan?.(recipe.gear)?.statText:'';
     const detail=(stat?(suggested?'추천 · ':'')+stat+'\n':'')+labels.join('  ·  ');
     const row=mark(card(name,detail,actions,
      recipe.gear?LeafFirstJob.icon(recipe.gear):recipe.kind==='shard'?stoneIcon(false):LeafMaterials.icon(recipe.cost[0][0])));
     if(recipe.first)row.classList.add('life-intro');
     if(suggested)row.classList.add('life-suggestion');
    }
    if(selected===2&&hero.level<24)list.append(el('p','life-hint','Lv.24가 되면 광전사의 분노 세 부위를 제작할 수 있어요.'));
    if(selected===3&&hero.job==='warrior'&&hero.level<25)list.append(el('p','life-hint','Lv.25가 되면 붉은 사자의 맹세 무기와 방어구를 제작할 수 있어요.'));
    if(selected>=4&&!data.some(r=>r.gear))list.append(el('p','life-hint','2차 전직 후 해당 장비 레벨에 도달하면 직업별 장비를 제작할 수 있어요.'));
   }
   claimables();
  }else if(mode==='explore'){
   const maps=visited(hero,slot);
   title.textContent='탐험한 지역 '+maps.length+'곳';
   notice.textContent='직접 발걸음을 남긴 곳과 이곳에서 만날 수 있는 사람들을 기록합니다.';
   claimables();
   for(const m of maps.sort((a,b)=>Number(b===MAPS[hero.map])-Number(a===MAPS[hero.map]))){
    const expedition=m.finale&&LeafAtlasData.expeditionInfo?.(m,hero);
    const names=expedition?.npcs||[...new Set((m.npcs||[]).map(n=>n.npcName||n.name).filter(Boolean))].slice(0,4);
    const goods=window.LeafRoads?.gatherNodes(m).map(n=>resource(n.itemId)?.name).filter(Boolean)||[];
    const summary=[m.range||m.journey?.region||m.mob||'',names.join(' · '),goods.join(' · ')].filter(Boolean);
    if(m.finale){
     const {chapter,stage}=m.finale;
     if(m.finale.passage&&expedition?.monster)summary.push('우두머리 · '+expedition.monster);
     if(m.finale.grove&&window.LeafGroves)summary.push(LeafGroves.summary(hero,m));
     const trail=window.LeafGroves?.guide?.(hero,m);
     if(trail)summary.push(trail);
     const later=stage===0&&window.LeafAfterword?.pending?.(chapter+1);
     if(later)summary.push('거점 오른쪽 · '+later.title+' '+later.step+'/3 · '+later.hint);
     if(m.finale.twins&&window.LeafTwins)summary.push(LeafTwins.summary(hero,chapter));
     const entry=hero.story.journal?.finale?.books?.[chapter],story=window.LastLeaf?.rows[chapter];
     if(stage===4&&entry?.boss)summary.push(m.mob+' 처치 '+entry.boss+'회'+(entry.best?' · 심층 최고 '+entry.best.toFixed(1)+'초':''));
     if(stage===2&&entry?.response!=null){
      const scene=window.LastLeaf?.choices?.[chapter];
      if(scene?.options[entry.response])summary.push(scene.title+' · '+scene.options[entry.response]);
     }
     const activeChapter=hero.story.journal?.finale?.chapter;
     if(stage===0&&chapter>activeChapter&&window.LastLeaf?.rows[activeChapter]){
      summary.push('이야기 전 · 기억의 길로 '+LastLeaf.rows[activeChapter].places[0]+' 귀환');
     }
     if(stage===0&&entry?.step>0&&story){
      summary.push('「'+story.title+'」');
      const opening=LastLeaf.lines(story.begin)[0];
      if(opening)summary.push(opening.speaker+' · '+opening.line);
     }
    }
    const letter=m.finale?.stage===0&&window.LeafFieldLetters?.read(hero,m.finale.chapter);
    const grove=m.finale?.grove&&window.LeafGroves?.pages?.(hero,m.finale.chapter);
    const memories=letter||grove||m.finale?.twins&&window.LeafTwins?.memories?.(hero,m.finale.chapter);
    let badge=m===MAPS[hero.map]?'현재 위치':'방문 완료';
    if(memories?.length){
     const group=el('div','life-actions'),read=button(grove?'수첩 읽기':letter?'편지 읽기':'대화 읽기',()=>recall(m,memories,{top:list.scrollTop}));
     read.dataset.read=m.storyId;
     group.append(el('span','life-value',badge),read);badge=group;
    }
    card(m.name,summary.join('\n')||'탐험 기록',badge);
   }
  }else if(mode==='monster'){
   const api=window.LeafRoads;
   const rows=(api?.monsterBook()||[]).map(r=>({...r,...api.knowledge(hero,r.id)})).filter(r=>r.seen);
   title.textContent='발견 '+rows.length+'종';
   notice.textContent='상세 도감에서 서식지와 직접 발견한 전리품을 확인하세요. 발견 보상은 업적 탭에서 받을 수 있어요.';
   if(api?.openFieldBook)link('상세 도감',()=>api.openFieldBook());
   for(const row of rows.sort((a,b)=>b.kills-a.kills)){
    card((row.kind==='boss'?'보스 · ':'')+row.name,row.sources.map(s=>'Lv.'+s.level+' '+s.name).join(' · '),row.kills+'마리');
   }
  }else if(mode==='achievement'){
   const rows=window.LeafAchievements?.read(hero,slot)||[];
   title.textContent='달성한 업적 '+rows.filter(r=>r.earned).length+' / '+rows.length;
   notice.textContent='달성한 업적의 보상은 모험 업적 창에서 받을 수 있어요.';
   if(rows.length)link('보상 받기',()=>window.LeafMedals?.toggle());
   for(const r of rows)card(r.title,r.hint,r.claimed?'수령 완료':r.earned?'수령 가능':r.n+' / '+r.goal);
  }
  if(view.lifeNotice){notice.textContent=view.lifeNotice;notice.dataset.result='1';delete view.lifeNotice}
  list.scrollTop=view.lifeScroll||0;delete view.lifeScroll;
 }
 return Object.freeze({guildChange,tool:k=>LeafGuild.tool(k),tools:k=>LeafGuild.tools(k),atTool:k=>LeafGuild.atTool(k),buyTool:(k,t)=>LeafGuild.buyTool(k,t),condition:k=>LeafGuild.condition(k),repair:k=>LeafGuild.repair(k),fish,fishing,drawFishing,track,blueprint,nodeAction,planHint,workTarget,firstFit,smithPlan,stopFishing(){cast=null;landing=null},recordKill,collect,recipes,materialInfo,craft,eat,tasks,reward,mount,deepReady,deepCount});
})();
