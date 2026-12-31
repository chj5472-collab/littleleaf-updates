'use strict';
// Field ownership stays separate from the chapter receipts and dialogue scripts.
window.LeafRoads=(()=>{
 const routes={warrior:['stonewind','ashgate','frostkeep','dawnwall'],mage:['stillwater','wordfall','unbound','vowelspring'],
  archer:['pinewatch','reedveil','saltflight','nightpine'],fighter:['emberstep','tidebreak','cinderpit','openhand']};
 const books=new Map(),ids=new Map(),sheets=new Map();
 // Keep the five-potion shop bundle within reach after a difficult crossing.
 // The gate and the valley share the harvest combat chapter, but have
 // different supply budgets. Keep the chapter ID and boss payout stable.
 const roadCoins=(part,boss,rematch=false,field)=>rematch?0:boss?10+5*part:window.LeafHarvestMaps?.gateFields?.includes(field)?5:3+part;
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
  return n>=1&&n<=q.total&&id===q.target+'_'+n&&(window.LeafFieldStories?.field()?LeafFieldStories.near():close(siteX(n,q.total),96));
 }
 let cached;
 function objective(){
  const api=LeafJobChapters.active();
  if(!api)return;
  const state=p.story?.journal?.pilgrimage?.[api.key]||p.story?.[api.key],training=p.rewards?.[ROUTE_FIELDS[p.job]?.[0]];
  const finale=p.story?.history?.['main:leaf-veins'];
  if(cached?.p===p&&cached.finale===finale&&cached.api===api&&cached.state===state&&cached.level===p.level&&cached.training===training&&cached.q)return cached.q;
  const goal=api.current()||window.LeafFinale?.objective?.(api);
  const q=goal?.training?{...goal,map:goal.training,kind:'level'}:goal;cached={api,p,state,training,level:p.level,q,finale};return q;
 }
 // Keep the active volume and its return trip. Never decode source PNGs here.
 function sheet(j,kind){
  const id=''+j.style+j.part;
  let pair=sheets.get(id);
  if(!pair){
   if(sheets.size===2)sheets.delete(sheets.keys().next().value);
   pair={};sheets.set(id,pair);
  }else if(sheets.size===2&&sheets.keys().next().value===id){
   sheets.delete(id);sheets.set(id,pair);
  }
  if(!pair[kind]){
   const img=new Image();img.decoding='async';
   img.src='assets/story/roads30/'+kind+'-'+id+'.webp';pair[kind]=img;
  }
  return pair[kind];
 }
 function images(j){
  const list=scenery(j).images.slice();
  if(j.district||j.i===0&&j.part===0)list.push(...(window.LeafCapitalWards?.images(j)||[]));
  if(j.hunt||j.i===6)list.push(sheet(j,'cast'));
  if(j.i===6&&window.LeafReunionArt)list.push(...LeafReunionArt.images(j.key));
  if(!j.i)list.push(Windhaven.springImage(),rangeArt[j.key]?residentImage():smithImage());
  return list;
 }
 // First column is the original scene kept for narrative actions. Each group
 // gives the eight west-to-east enemy slots, indexed by the book's enemy list.
 const districts={
  stonewind:[3,'00000000 00111122 22334444 55555555'],
  ashgate:[4,'00001111 23232323 44444444 55553322'],
  frostkeep:[3,'00211021 33333333 45545010 32323232'],
  dawnwall:[4,'00011100 22332443 55555555 00112233'],
  stillwater:[3,'00101010 22222222 33344433 55455545'],
  wordfall:[2,'00001101 22554425 33333333 55524452'],
  unbound:[2,'01010101 23323323 44455500 11113322'],
  vowelspring:[4,'01100110 32224243 55555555 00223311'],
  pinewatch:[4,'00000000 11222211 33334334 55445555'],
  reedveil:[4,'00001100 33222332 44550132 22222222'],
  saltflight:[3,'10200121 33323333 44554455 23010123'],
  nightpine:[3,'11100111 33332232 55440101 23223333'],
  emberstep:[3,'00011100 22222222 34343434 44555544'],
  tidebreak:[4,'11110000 22233222 54545450 22113311'],
  cinderpit:[2,'01300103 22222222 04405511 33332222'],
  openhand:[3,'10010010 33223233 55445544 00231231']
 };
 // Ashgate is installed separately by the harvest chapter. Keep its initial
 // lanes unchanged until that pack replaces its terrain and traversal.
 const gateProfiles=['11222211','12100121','00121100','00000000'];
 // [rise in normal jumps, start %, end %, population]. Measurements exclude
 // both portal aprons. Overlaps are deliberate take-off and landing zones.
 // Each plan leaves two of the original eight spawn slots at street level.
 const terraces=[
  [[1,0,18,1],[2,12,60,4],[3,54,76,1],[2,70,90,0],[1,84,100,0]],
  [[1,0,15,0],[2,9,28,1],[3,22,81,5],[2,75,94,0],[1,89,100,0]],
  [[1,0,23,1],[2,17,36,1],[3,30,52,0],[2,46,84,3],[1,78,100,1]],
  [[1,0,13,0],[2,7,49,3],[3,43,65,1],[2,59,75,1],[1,69,92,1],[2,87,100,0]],
  [[1,0,41,3],[2,35,56,1],[3,50,68,0],[2,62,93,2],[1,87,100,0]],
  [[2,0,19,1],[1,13,31,0],[2,25,80,5],[1,74,100,0],[3,51,68,0]],
  [[1,0,17,0],[2,11,32,1],[3,26,68,3],[2,62,79,1],[1,73,90,1],[2,84,100,0]],
  [[1,0,24,1],[2,18,41,1],[1,35,88,4],[2,82,100,0],[3,12,27,0]]
 ];
 function layeredHunt(id,min,width,seed,pattern,foes){
  const variant=(seed*5+Math.floor(seed/4)*2)%16,mirror=variant>=8;
  const inset=448+seed%5*8,span=width-2*inset;
  const point=n=>inset+Math.round(span*n/100);
  const platforms=[],slots=[{x:point(12),y:574},{x:point(88),y:574}];
  for(const [rise,from,to,population] of terraces[variant%8]){
   const x=point(mirror?100-to:from),right=point(mirror?100-from:to);
   const y=574-rise*(114+seed%5),w=right-x;
   platforms.push({x,y,w});
   for(let k=0;k<population;k++)slots.push({x:x+Math.round((k+.5)*w/population),y});
  }
  platforms.sort((a,b)=>a.x-b.x);
  slots.sort((a,b)=>a.x-b.x).forEach((s,i)=>s.monsterId=foes[Number(pattern[i])]);
  return {id,min,max:min+2,width,platforms,slots,profile:'terrace-'+variant};
 }
 // Preserve the original eight lanes and the local species mix. Fill the
 // largest empty stretches *after* picking the two safe climbing lines.
 function populate(map){
  const {slots}=map.journey.hunt,anchor=slots.slice(),climbs=map.traversal.climbs;
  const lanes=[{x:450,y:574,w:map.width-900},...map.platforms];
  const materials=gatherNodes(map);
  const target=18+Math.round((map.width-3920)/210)+map.journey.i%3;
  const groundLimit=8+Math.floor((map.width-3920)/440);
  const cells=[];
  for(const {x,y,w} of lanes){
   const pad=y===574?80:96;
   for(let at=x+pad;at<=x+w-pad;at+=21){
    if(climbs.some(c=>y>=c.top&&Math.abs(c.x-at)<125))continue;
    if(y===574&&(Math.abs(at-map.width/2)<136||materials.some(c=>Math.abs(at-c.x)<116)))continue;
    const edge=2*Math.min(at-x,x+w-at);
    cells.push({x:at,y,gap:Math.min(edge,...anchor.filter(s=>s.y===y).map(s=>Math.abs(at-s.x)))});
   }
  }
  let street=anchor.filter(s=>s.y===574).length;
  while(slots.length<target){
   let best=null,score=0;
   for(const c of cells){
    if(c.y===574&&street>=groundLimit||c.gap<214)continue;
    const value=c.gap*(c.y===574&&street<8?2:1);
    if(value>score){score=value;best=c}
   }
   if(!best)break;
   const {x,y}=best;
   if(y===574)street++;
   const nearest=anchor.reduce((a,b)=>Math.abs(a.x-x)<=Math.abs(b.x-x)?a:b);
   slots.push({x,y,monsterId:nearest.monsterId});
   for(const c of cells)if(c.y===y)c.gap=Math.min(c.gap,Math.abs(c.x-x));
  }
 }
 // The six letters in each row follow the chapter's enemy order.
 // D rush, J leap, R ranged, H hunt, F flee, G guard. Lowercase waits for damage.
 const behavior={
  stonewind:'DhRjfG',ashgate:'DrGhHD',frostkeep:'HDgrfR',dawnwall:'DjRgDH',
  stillwater:'frJHRr',wordfall:'fRjDhR',unbound:'RjgFfH',vowelspring:'fjRhDg',
  pinewatch:'JgDRrH',reedveil:'fHRJrD',saltflight:'hRDgfJ',nightpine:'gRDfrH',
  emberstep:'jgRDHr',tidebreak:'HJRdgr',cinderpit:'fRDJrh',openhand:'JgHRrD'
 };
 function ladders(map){
  const ledges=map.platforms;
  if(!ledges.length)return;
  if(map.journey.key!=='ashgate'){
   // Pick a clear vertical line on each side. Keep both feet away from
   // spawns, the central seal and the ledge ends, even on mirrored maps.
   const climbs=[];
   for(const side of [-1,1]){
    let best=null;
    for(const b of ledges)for(let x=b.x+82;x<=b.x+b.w-82;x+=24){
     if((x-map.width/2)*side<145)continue;
     if(ledges.some(other=>other.y>b.y&&x>=other.x-42&&x<=other.x+other.w+42))continue;
     const clearance=Math.min(...map.journey.hunt.slots.filter(s=>s.y>=b.y).map(s=>Math.abs(x-s.x)));
     if(clearance<125)continue;
     const score=574-b.y+Math.min(clearance,240)*.6-Math.abs(x-map.width*(side<0?.25:.75))*.09;
     if(!best||best.score<score)best={score,x,y:b.y};
    }
    if(!best)throw Error('Unreachable climb: '+map.storyId);
    const type=(side<0)===(map.journey.style%2===0)?'ladder':'rope';
    climbs.push({id:map.storyId+'-'+type,type,x:best.x,top:best.y,bottom:574});
   }
   map.traversal={climbs,movers:[]};
   return;
  }
  // Reach local high points from the ground, one ladder per continuous summit.
  const climbs=[];
  for(let k=0;k<ledges.length;k++){
   const b=ledges[k],prev=ledges[k-1],next=ledges[k+1];
   if(prev&&b.x-prev.x-prev.w<90&&prev.y<=b.y)continue;
   if(next&&next.x-b.x-b.w<90&&next.y<b.y)continue;
   const x=Math.round((k+map.journey.style)%2?b.x+74:b.x+b.w-74);
   climbs.push({id:map.storyId+'-ladder-'+k,type:'ladder',x,top:b.y,bottom:574});
  }
  if(climbs.length)map.traversal={climbs,movers:[]};
 }
 // Short leash and a single outstanding shot per monster. No independent timers.
 // These are modest multipliers around the existing chapter encounter budget.
 const roles=Object.freeze({D:[1.04,1.06,2.15],J:[.96,1.03,2.05],R:[.91,.94,2.18],H:[1,1,2.12],F:[.88,.90,1.85],G:[1.13,1.03,2.35]});
 function roleOf(j,species){return behavior[j.key][species]?.toUpperCase()||'H'}
 function fieldStats(level,j,species){
  const base=encounter(level,false,j.part),[hp,touch]=roles[roleOf(j,species)];
  return {...base,hp:Math.round(base.hp*hp),touch:Math.max(1,Math.round(base.touch*touch))};
 }
 // Harvest chapters award 20% of each recommended level on report.
 // Size the remaining combat budget by the monster's level, including free hunts.
 function harvestXP(level,boss,credit=false,hero=p){
  if(boss)return Math.round(xpToNextLevel(level)*.1);
  if(level===hero.level&&level>=15&&level<25){
   const exact=window.LeafChapter?.fieldXP?.(level,credit,hero);
   if(exact!=null)return exact;
  }
  const base=Math.round(xpToNextLevel(level)/(level<20?230:310));
  return Math.max(1,Math.round(base*(hero.level>level+4 ? .1 : 1)));
 }
 const rematchSeconds=24;
 function respawnDelay(m,j,questTarget){
  if(m.roadRematch)return rematchSeconds;
  if(m.roadBoss)return 4.8;
  if(m.harvest)return 18;
  return 2*(questTarget?1.65:roles[roleOf(j,m.species)][2]);
 }
 function patrol(m,dt){
  if(m.harvest)return LeafHarvestCombat.patrol(m,dt);
  const map=current(),j=map.journey;
  if(!m.brain){
   const code=behavior[j.key][m.species],kind=code.toUpperCase();
   m.brain={kind,passive:code!==kind,cool:.58+.12*(m.lane%4),alert:0};
  }
  const ai=m.brain,kind=ai.kind;
  const dx=p.x-m.x,d=Math.abs(dx),dir=Math.sign(dx)||1;
  const near=Math.abs(p.y-m.base)<72&&d<((kind==='R'?380:250)+j.part*15);
  const pace=1+.04*j.part+.025*m.species;
  if(near&&(!ai.passive||m.hp<m.maxHP))ai.alert=2.2;
  else ai.alert=Math.max(0,ai.alert-dt);
  ai.cool=Math.max(0,ai.cool-dt);
  const walk=(target,speed)=>{m.x+=Math.max(-speed*dt,Math.min(speed*dt,target-m.x))};
  if(!ai.bounds||ai.bounds.map!==map||ai.bounds.base!==m.base||ai.bounds.home!==m.home){
   const leash=m.base===574?295:186;
   const ledge=m.base!==GROUND&&map.platforms.find(b=>b.y===m.base&&m.home>=b.x&&m.home<=b.x+b.w);
   ai.bounds={map,base:m.base,home:m.home,left:Math.max(40,m.home-leash,ledge?ledge.x+16:0),
    right:Math.min(map.width-40,m.home+leash,ledge?ledge.x+ledge.w-16:Infinity)};
  }
  const {left,right}=ai.bounds,limit=x=>Math.min(right,Math.max(left,x));
  if(ai.wind>0){
   ai.wind=Math.max(0,ai.wind-dt);m.facing=ai.dir;
   if(ai.wind>0)return;
   ai.cool=(kind==='R'?3.4:2.5)/pace;
   ai.flash=.28;
   cue(m,0);
   if(kind==='R'){
    ai.bolt={x:m.x,y:m.base-36,v:ai.dir*258*pace,life:1.55};
   }else{
    ai.duration=kind==='J' ? .64 : .39;ai.run=ai.duration;
   }
   return;
  }
  if(ai.run>0){
   const delta=Math.min(dt,ai.run);
   ai.run-=delta;
   m.x=limit(m.x+ai.dir*(kind==='D'?445:255)*pace*delta);
   if(kind==='J'){
    const u=ai.run/ai.duration;
    m.y=m.base-4*u*(1-u)*(78+j.part*5);
   }
   return;
  }
  if(!ai.alert||Math.abs(p.y-m.base)>125){
   walk(limit(m.home+Math.sin((m.age||0)*.85+(m.seed||0))*45),40*pace);
   return;
  }
  m.facing=dir;
  if(kind==='F'){
   if(d<145)walk(limit(m.x-dir*110),129*pace);
   return;
  }
  if(kind==='R'&&d<80){walk(limit(m.x-dir*70),68);return}
  if(!ai.cool&&near&&d>48&&((kind==='R'&&!ai.bolt)||((kind==='J'||kind==='D')&&d<220))){
   ai.wind=kind==='R' ? .72 : kind==='J' ? .46 : .56;ai.dir=dir;return;
  }
  if(kind==='R'&&d<300)return;
  const target=kind==='G'?m.home+Math.max(-85,Math.min(85,p.x-m.home)):p.x;
  walk(limit(target),(kind==='H'?114:kind==='G'?62:76)*pace);
 }
 function boltHit(m,dt){
  if(m.harvest)return LeafHarvestCombat.strike(m,dt);
  const ai=m.brain,b=ai?.bolt;
  if(!b||!m.alive)return false;
  const old=b.x;
  b.x+=b.v*Math.min(b.life,dt);b.life-=dt;
  const crossed=p.x>=Math.min(old,b.x)-18&&p.x<=Math.max(old,b.x)+18;
  const hit=crossed&&Math.abs(p.y-35-b.y)<34;
  if(hit||b.life<=0||b.x<0||b.x>current().width)ai.bolt=null;
  return hit&&immune<=0;
 }
 function intent(g,m,color){
  const a=m.brain;
  if(!a||!m.alive)return;
  if(a.wind>0&&m.x>cam-90&&m.x<cam+W+90){
   const x=m.x,y=m.base-42;
   g.save();g.translate(x,y);g.scale(a.dir,1);
   g.fillStyle='#ffce73';
   for(let k=0;k<3;k++){
    const h=a.kind==='J'?-(k+1)*14:0;
    for(let l=-2;l<=2;l++)g.fillRect(43+k*13-Math.abs(l)*3,h+l*3,4,3);
   }
   if(a.kind==='R'){g.fillStyle=color;g.fillRect(35,-5,10,10)}
   g.restore();
  }
  if(a.run>0&&m.x>cam-100&&m.x<cam+W+100){
   g.save();g.translate(m.x,m.y-27);g.scale(a.dir,1);
   const fade=Math.max(0,Math.min(1,a.run/a.duration));
   for(let k=0;k<5;k++){
    g.globalAlpha=fade*(.45-k*.065);g.fillStyle=k%2?color:'#fff4d0';
    g.fillRect(-30-14*k,(a.kind==='J'?6:-2)+k*3,24-2*k,3);
   }
   g.restore();
  }
  if(a.flash>0&&a.kind==='R'&&m.x>cam-80&&m.x<cam+W+80){
   const f=a.flash/.28;
   g.save();g.translate(m.x+a.dir*18,m.base-36);g.scale(a.dir,1);
   g.globalAlpha=f*.7;g.fillStyle=color;g.fillRect(0,-5,12+10*(1-f),10);
   g.fillStyle='#fff4d0';g.fillRect(2,-2,9,4);g.restore();
  }
  const b=a.bolt;
  if(!b||b.x<cam-40||b.x>cam+W+40)return;
  g.save();g.translate(b.x,b.y);g.scale(Math.sign(b.v),1);
  const j=current().journey;
  g.fillStyle=color+'77';for(let k=0;k<4;k++)g.fillRect(-12-k*8,-2-k%2,8,4+k%2);
  g.fillStyle='#331e34';g.fillRect(-9,-8,17,16);g.fillStyle=color;
  if(j.style===0){g.fillRect(-8,-5,14,10);g.fillRect(6,-2,4,4)}
  else if(j.style===1){g.rotate(Math.PI/4);g.fillRect(-6,-6,12,12)}
  else if(j.style===2){g.fillRect(-9,-2,17,4);g.fillRect(4,-5,5,10)}
  else {g.fillRect(-6,-6,12,12);g.fillRect(-10,-2,5,4)}
  g.fillStyle='#fff8d3';g.fillRect(-2,-3,6,6);g.restore();
 }
 const climates=[
  ['dust','ash','snow','leaf'],['mist','stars','dust','stars'],
  ['leaf','mist','rain','stars'],['ash','rain','ash','leaf']
 ];
 function air(g,j,w,view,t){
  const type=climates[j.style][j.part],boss=j.i===6;
  const count=boss?5:type==='rain'?18:type==='mist'?4:12;
  const color={leaf:'#ffe096',ash:'#ffa966',dust:'#ffeab8',stars:'#c1ffe5',snow:'#e3f5ff',rain:'#c6eaff',mist:'#c3edf0'}[type];
  const rise={leaf:15,ash:-21,dust:-6,stars:-4,snow:23,rain:122,mist:0}[type];
  const wrap=(x,n)=>(x%n+n)%n;
  g.save();g.fillStyle=color;
  for(let i=0;i<count;i++){
   const phase=i*2.4+j.i+t*.75;
   const x=Math.round(wrap(i*317+73*j.i+t*(type==='rain'?-14:9)-view*.13+Math.sin(phase)*11,w+100)-50);
   const y=Math.round(60+wrap(i*109+j.part*63+t*rise+Math.cos(phase)*6,410));
   g.globalAlpha=(boss ? .09 : .19)+.05*Math.sin(phase);
   if(type==='mist'){
    const haze=g.createLinearGradient(x-118,0,x+118,0);
    haze.addColorStop(0,'#d3fafe00');haze.addColorStop(.5,'#d3fafe47');haze.addColorStop(1,'#d3fafe00');
    g.fillStyle=haze;g.fillRect(x-118,y,236,9);g.fillRect(x-88,y+9,180,4);
   }else if(type==='leaf'){
    g.fillRect(x,y,5,2);g.fillRect(x+(Math.sin(phase)>0?2:-2),y+2,4,2);
   }else if(type==='rain'){
    g.fillRect(x,y,1,5);g.fillRect(x-1,y+5,1,4);
   }else{
    const size=type==='snow'?3:2;
    if(type==='stars')g.fillRect(x-2,y-2,6,6);
    g.fillRect(x,y,size,size);
   }
  }
  g.restore();
 }
 function district(book){
  const [scene,patterns]=districts[book.key],foes=Object.keys(book.plan.enemies);
  const fields=book.areas.slice(1,6).filter(id=>id!==book.areas[scene]);
  const hunts=patterns.split(' ').map((pattern,n)=>{
   const min=book.level+n,seed=book.style*16+book.part*4+n;
   const gap=400+((seed*13)%17)*10,width=1120+7*gap,platforms=[];
   if(book.key!=='ashgate')return layeredHunt(fields[n],min,width,seed,pattern,foes);
   const profile=gateProfiles[n];
   const slots=[...pattern].map((digit,k)=>{
    const tier=Number(profile[k]),x=560+k*gap,y=574-tier*(88+seed%5*4);
    if(tier){
     const w=gap-26-(seed+k)%4*12;
     platforms.push({x:x-w/2,y,w});
    }
    return {x,y,monsterId:foes[Number(digit)]};
   });
   return {id:fields[n],min,max:min+2,width,platforms,slots,profile};
  });
  const locations={};
  for(const q of book.plan.rows){
   if(q.map===book.room)locations[q.id]=book.key;
   else if(q.kind==='kill'&&q.total>1){
    const choices=hunts.filter(h=>h.min<=q.level&&q.level<=h.max&&h.slots.some(s=>s.monsterId===q.target));
    const h=choices.find(h=>h.id===q.map)||choices.at(-1);
    if(!h)throw Error('No hunting ground for '+q.id);
    locations[q.id]=h.id;
   }else if(hunts.some(h=>h.id===q.map&&q.level<h.min))locations[q.id]=book.areas[scene];
  }
  return {scene,hunts,locations};
 }
 // Shared by the world map and spawned enemies. Armor reduces direct and periodic damage equally.
 function encounter(level,boss,part){
  const step=level-10;
  const hp=(118+18*step)*(boss?9+part:1);
  return {hp,touch:14+Math.floor(step*.8)+(boss?8+part:0),armorPct:part*3+(boss?4:0)};
 }
 // The original Lv.10 field grants 370 on report. Only the five contracted kills pay the remaining 380.
 function trainingXP(base){
  const map=current();
  if(!routes[p.job]||p.secondJob||!p.story?.history?.['windhaven:24']||p.map!==ROUTE_FIELDS[p.job]?.[0])return base;
  if(p.questAccepted?.[p.map]&&!p.rewards?.[p.map]&&p.mapKills[p.map]<=map.goal)
   return Math.max(0,Math.floor((xpToNextLevel(10)-map.reward)/map.goal));
  return p.level<=12?12:4;
 }
 function damage(m,amount,basic,interval){
  if(!m.road||amount<=0)return amount;
  const scale=basic&&interval>0?Math.pow(interval/.42,.62):1;
  const insight=m.roadBoss&&window.LeafRoadCases?.solved(m.source);
  return amount*scale*(1-(m.armorPct||0)/100)*(insight?1.15:1);
 }
 function install(){
  if(books.size)return;
  window.LeafJobChapters?.updateDescriptions?.();
  Object.entries(routes).forEach(([job,keys],style)=>keys.forEach((key,part)=>{
   const api=window['Leaf'+key[0].toUpperCase()+key.slice(1)],plan=api.plan();
   const [room,...areas]=Object.keys(plan.places),level=10+part*5;
   const book={job,key,style,part,level,api,room,areas,plan};
   const {scene,hunts,locations}=district(book);
   book.hunts=hunts;
   books.set(key,book);
   areas.forEach((id,i)=>{
    if(ids.has(id))throw Error('Duplicate field '+id);
    const hunt=hunts.find(h=>h.id===id),story=i===scene;
    const min=hunt?.min??(i===6?level+4:level);
    const width=hunt?.width??(i===0?2880:i===6?1980:1920),platforms=hunt?.platforms||[];
    const range=hunt?'Lv.'+min+'~'+hunt.max:story?'스토리 전용':i===6?'Lv.'+min+' · 보스':'Lv.'+level+'~'+(level+5);
    const journey={key,i,style,part,job,hunt,story,region:plan.places[key]},map={returnBlocked:i===6,returnLinks:[Story.ids.windhaven],journey,name:plan.places[id],storyId:id,min,range,
     width,platforms,skin:0,...encounter(min,i===6,part),xp:0,goal:0,
     music:'road_'+key+'_'+i,
     leafField:{draw,slime,images:()=>images(journey),enter(){},burst(){}}};
    if(!i){
     // New roadside floors start at the foot line. Legacy towns retain their inset plinths.
     const spring=map.spring={id:'spring_'+key,regionId:id,x:690,y:574,rangeX:100,rangeY:20,baseY:rangeArt[key]?574:552,art:'roots',soundRangeX:740};
     Windhaven.data.springs[spring.id]=spring;
    }
    if(hunt){
     ladders(map);
     if(rangeArt[key]){
      populate(map);
      // The equipment table uses a recommended band. Show only levels that
      // actually spawn here on portals, the world map and the travel log.
      const foes=Object.keys(plan.enemies);
      for(const slot of hunt.slots)slot.level??=min+foes.indexOf(slot.monsterId)%3;
      const levels=hunt.slots.map(slot=>slot.level),lo=Math.min(...levels),hi=Math.max(...levels);
      map.range='Lv.'+lo+(lo===hi?'':'~'+hi);
     }
     if(platforms.length)map.leafField.jumpRoom=230;
    }
    ids.set(id,MAPS.push(map)-1);
   });
   if(!api.bind({book,scene,index,near,locations,intro:part?null:introReward}))throw Error('Unbound fields '+key);
   book.plan=api.plan();
   if(book.plan.rows.length)for(const id of areas)Story.ids[id]=index(id);
  }));
 }
 function installCities(){
  window.LeafCapitalWards?.install(MAPS,Story.ids,ids,draw,images);
 }
 function impact(g,m){
  if(!m.alive||m.dust||m.trialTarget||!(m.hurt>.115)||m.x<cam-145||m.x>cam+W+145)return;
  const heavy=m.roadBoss||m.storyBoss;
  const u=Math.max(0,Math.min(1,(.32-m.hurt)/.205));
  const dir=m.hitDir||Math.sign(m.knock)||1;
  g.save();g.translate(m.x,m.y-(m.harvest?m.harvest.def.height/2:heavy?73:39));g.scale(dir,1);
  g.globalAlpha*=1-u*u;g.fillStyle=m.hitColor||'#fff4cc';
  const n=m.heavyHit?10:6;
  for(let i=0;i<n;i++){
   const a=(i/(n-1)-.5)*3.8;
   const r=9+u*(heavy?84:m.heavyHit?64:42)*(1-i%3*.1);
   g.fillRect(Math.cos(a)*r,Math.sin(a)*r+20*u*u,9-i%4,3+i%2);
  }
  if(u<.46){
   g.rotate(-.66);g.fillStyle='#fffef1';g.fillRect(-23,-2,46,4);g.fillRect(-2,-11,4,22);
  }
  g.restore();
 }
 function react(m,dir,strong,critical){
  m.hitDir=Math.sign(dir)||1;m.heavyHit=strong||critical;
  m.hitColor=critical?'#ffbe4a':strong?'#9bfaff':'#fff5dc';
  if(!m.road||m.roadBoss||m.hp<=0)return;
  // Preserve longer skill stuns. The existing hurt window is .32 seconds.
  if(m.heavyHit){
   m.stun=Math.max(m.stun||0,.36);
   m.knock=m.hitDir*Math.max(320,Math.abs(m.knock)*1.08);
  }
 }
 // Audio clock runs every 150 ms, including during map switches. One soft bed per context.
 const soundscapes=[
  'cave','wind','wind','bird','falls','chime','cave','bird',
  'bird','falls','surf','surf','cave','surf','ember','wind'
 ];
 const filters={
  wind:[430,.037,.15],cave:[225,.029,.09],falls:[1520,.029,.28],
  surf:[790,.037,.46],bird:[640,.021,.18],chime:[550,.021,.12],ember:[1050,.022,.34]
 };
 const noises=new WeakMap();
 let bed;
 function ambience(ac,bus,theme,on){
  const j=on&&theme?.startsWith('road_')&&typeof p!=='undefined'&&p&&MAPS[p.map]?.journey;
  const id=j?j.style*4+j.part:0;
  const type=j&&soundscapes[id];
  if(bed&&(bed.ac!==ac||bed.j!==j||bed.bus!==bus)){
   const old=bed,now=old.ac.currentTime;
   old.vol.gain.setTargetAtTime(0,now,.055);old.src.stop(now+.32);
   bed=null;
  }
  if(!type||!ac?.createBufferSource)return;
  const t=ac.currentTime,[hz,gain,rate]=filters[type];
  if(!bed){
   let noise=noises.get(ac);
   if(!noise){
    noise=ac.createBuffer(1,48000,16000);
    const data=noise.getChannelData(0);
    for(let k=0;k<data.length;k++)data[k]=Math.random()*2-1;
    noises.set(ac,noise);
   }
   const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),vol=ac.createGain();
   src.buffer=noise;src.loop=true;filter.type='lowpass';filter.Q.value=.45;
   filter.frequency.value=hz;vol.gain.value=0;
   src.connect(filter);filter.connect(vol);vol.connect(bus);src.start(t);
   bed={ac,bus,j,src,filter,vol,next:t+1.5};
  }
  const wave=.5+.5*Math.sin(t*rate*2*Math.PI+j.i);
  bed.vol.gain.setTargetAtTime(gain*(.48+.44*wave)*(j.i===6 ? .42 : 1),t,.24);
  bed.filter.frequency.setTargetAtTime(hz*(.65+.45*wave+j.i*.025),t,.32);
  if(t<bed.next||j.i===6)return;
  bed.next=t+4+Math.random()*5;
  if(type==='wind'||type==='surf')return;
  const bird=type==='bird',drip=type==='falls'||type==='cave';
  const root=(bird?1580:drip?660:type==='chime'?990:152)*(1+Math.random()*.25);
  const target=bed.vol;
  for(const delay of bird?[0,.15]:drip?[0,.21,.42]:[0]){
   const o=ac.createOscillator(),v=ac.createGain(),start=t+delay,dur=bird ? .12 : drip ? .23 : .48;
   o.type=type==='ember'?'triangle':'sine';
   o.frequency.setValueAtTime(root*(bird?1+delay:1),start);
   o.frequency.exponentialRampToValueAtTime(root*(bird?1.42:drip?1.66:.995),start+dur*.65);
   v.gain.setValueAtTime(.0001,start);
   v.gain.linearRampToValueAtTime(.34*Math.exp(-5*delay),start+.014);
   v.gain.exponentialRampToValueAtTime(.0001,start+dur);
   o.connect(v);v.connect(target);o.start(start);o.stop(start+dur+.01);
  }
 }
 // The old field's payout bit is shared by both routes. A saved partial hunt
 // already earned XP for each of its first five kills.
 function introReward(){
  const field=ROUTE_FIELDS[p.job][0];
  const total=xpToNextLevel(10),paid=!!p.rewards?.[field];
  if(paid&&(!p.story?.legacyRoadMigration||p.level>=11))return;
  // Credit existing XP, not legacy kill counts: old builds used different XP per kill.
  const xp=p.level>=11?0:Math.max(0,total-Math.max(0,Math.min(total,Number(p.xp)||0)));
  return {xp,potions:paid||p.level>=11?0:5};
 }
 // A completed pre-renewal gate is equivalent to a finished first chapter.
 // Never replay its rewards, reset XP, or invent completion for an unfinished save.
 function migrateLegacy(){
  const a=p?.story;
  if(!a||!routes[p.job]||p.secondJob||p.level<10)return false;
  const rows=window.LeafWindhaven?.list(true);
  if(!rows?.length)return false;
  if(rows.at(-1).id!=='windhaven:24'){
   // Retired trainer saves have no boat ticket. Settle the passage without issuing XP,
   // replaying Leon's report or overwriting a character already on the current route.
   const old=a.history?.['windhaven:24']||a.id==='gate'&&a.status==='done';
   if(!old||a.journal?.windhaven?.arrivedJob||a.journal?.windhaven?.destinationJob)return false;
   const j=a.journal??={version:1,entries:{},pins:[],muted:[]};
   const w=j.windhaven??={items:{},version:1,pace:2};
   Object.assign(w,{index:rows.length,history:rows.map(q=>q.id),destinationJob:p.job,arrivedJob:p.job,
    passageJob:p.job,farewellJob:p.job,active:null});
   if(p.job==='warrior'){
    Object.assign(w,{palaceStep:17,gatePermit:true,cityIntro:true});
    const springs=a.springs??={};(springs.active??={}).spring_caldeon=true;
    springs.last??='spring_caldeon';
   }
   a.chapter=1;a.legacyRoadMigration=true;
   return true;
  }
  const journal=a.journal?.windhaven,ids=rows.map(q=>q.id);
  const history=journal?.history?.filter?.(id=>id!=='windhaven:09'&&id!=='windhaven:11');
  const completed=journal?.index===24&&history?.length===ids.length&&
   ids.every((id,i)=>history[i]===id);
  const legacy=a.id==='gate'&&a.status==='done'&&(!a.chapter||!journal);
  const receipt=a.history?.['windhaven:24'];
  if(a.chapter&&completed&&receipt)return false;
  if(!completed&&!legacy&&!receipt)return false;
  a.chapter=1;a.id='gate';a.status='done';a.count=0;
  if(!completed){
   const j=a.journal??={version:1,entries:{},pins:[],muted:[]};
   j.windhaven={version:1,pace:2,index:24,history:ids,items:{},active:null};
  }
  (a.history??={})['windhaven:24']??={xp:0,coins:0,legacy:true};
  a.legacyRoadMigration=true;
  return true;
 }
 function firstTown(){
  if(!p?.story?.chapter||p.secondJob||!routes[p.job]||!(p.level>=10))return;
  if(p.job==='warrior'&&p.story.journal?.windhaven?.palaceStep>=17&&Story.ids.caldeonCity!=null)return Story.ids.caldeonCity;
  return index(routes[p.job][0]);
 }
 // Follow the saved quest chain rather than the hero's level. No awards on migration.
 function resumeTown(){
  if(p?.job&&p.story?.chapter&&LeafJobChapters.paths?.[p.job]){
   const route=LeafJobChapters.paths[p.job];
   const town=route.findLast(k=>LeafJobChapters.eligible(k));
   if(town)return index(town);
   if(p.job==='warrior'&&p.story.journal?.windhaven?.palaceStep>=17&&Story.ids.caldeonCity!=null)return Story.ids.caldeonCity;
  }
  const first=firstTown();
  if(first==null||!p.story.history?.['windhaven:24']||p.story.status!=='done')return;
  if(!p.rewards?.[ROUTE_FIELDS[p.job]?.[0]])return first;
  const old=routes[p.job].findLast(k=>p.story[k]?.index>0);
  if(old)return index(old);
  const key=routes[p.job].findLast(k=>books.get(k).api.canEnter());
  return index(key)??first;
 }
 function legacyField(map){
  return !!map?.job&&Object.hasOwn(routes,map.job)&&!map.room&&map.stage!=null;
 }
 function redirect(to){
  const map=MAPS[to];
  if(map?.retiredFirstJob)return Story.retiredDestination();
  if(!legacyField(map))return to;
  migrateLegacy();
  const town=resumeTown();
  if(town!=null)return town;
  // Development story characters cannot fall through to the retired job fields.
  if(legacyField(map)&&routes[p.job]&&!p.secondJob&&p.story)return Story.ids.windhaven??to;
  return to;
 }
 function beginJob(){
  if(!started||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0||window.leafLoading||menuOpen||Story.paused||p.hp<=0||StoryTrial.active())return false;
  const migrated=migrateLegacy();
  const town=firstTown();
  if(town==null||!started||!Number.isInteger(activeCharacterSlot)||activeCharacterSlot<0||
     window.leafLoading||menuOpen||Story.paused||!(p.hp>0)||StoryTrial.active())return false;
  const key=routes[p.job][0],field=ROUTE_FIELDS[p.job][0],s=p.story[key];
  const legacy=legacyField(current());
  if(!legacy&&p.map!==town&&!migrated)return false;
  const id='windhaven:24';
  if(!p.story.history?.[id]&&p.story.journal?.windhaven?.arrivedJob!==p.job){
   if(!window.LeafChapter?.on()||LeafChapter.current()?.id!==id)return false;
   if(!LeafWindhaven.report(activeCharacterSlot,id,'leon'))return false;
  }
  if((p.story.status!=='done'||!p.story.history?.[id])&&p.story.journal?.windhaven?.arrivedJob!==p.job)return false;
  let paid=false;
  if(s?.index===1&&(!p.rewards[field]||p.story.legacyRoadMigration&&p.level===10)){
   if(!books.get(key).api.log()[0]?.claimed&&!s.receipts?.[key+':01'])return false;
   const remaining=introReward();
   p.rewards[field]=true;
   p.potions=(p.potions||0)+remaining.potions;
   if(remaining.xp)gainXP(remaining.xp);
   paid=true;
  }
  if(p.map===town){
   if(paid){save();hud()}
   return false;
  }
  const to=resumeTown();
  if(to==null)return false;
  loadMap(to);save();hud();return true;
 }
 function entry(){
  return p.job&&[ROUTE_FIELDS[p.job]?.[0]].includes(p.map);
 }
 const smithX=330,rematchX=2225,smithName='대장장이 · 보급품';
 function unfinishedVisit(book){
  const state=p.story?.journal?.pilgrimage?.[book.key];
  return book.job===p.job&&!p.secondJob&&state?.step===11&&state.count===1&&book.api===LeafJobChapters.active();
 }
 function rematch(book){
  // Arden belongs to the harvest journal. The retired ashgate chapter has
  // no rows, so its completed() is never the receipt for this fight.
  if(book?.key==='ashgate'&&window.LeafHarvestMaps)return p.job==='warrior'&&p.level>=25&&
   [20,21,22].includes(p.story?.journal?.harvest?.i);
  return book?.job===p.job&&book.api.completed()&&p.level>=book.level+4;
 }
 function approach(){
  if(!LeafJobChapters.intro?.())return;
  const a=window.LeafFirstOath?.plan();
  if(a)return LeafFirstOath.doors(a)[0];
  return p.job==='warrior'?{x:1200,to:index('dawnwall'),arrival:1600,dir:-1}:
   p.job?{x:126,to:index(routes[p.job][0]),arrival:1600,dir:-1}:null;
 }
 function roadGates(j,q){
  const book=books.get(j.key),list=LeafJobChapters.paths[p.job],i=list.indexOf(j.key),out=[];
  const link=(x,to,arrival,dir)=>{if(to!=null)out.push({x,to,arrival,dir})};
  const far=current().width-150;
  if(current().cityDistrict){
   const side=LeafCapitalWards.gates(current());
   if(j.district){
    // The last entry is the default story guidance. Always return to
    // the square unless the player explicitly picked another district.
    const selected=side.find(d=>MAPS[d.to]?.storyId===q?.map)||side.find(d=>MAPS[d.to]?.storyId===j.key);
    if(selected)side.push(...side.splice(side.indexOf(selected),1));
    return side;
   }
   out.push(...side);
  }
  if(j.i){
   const prev=index(book.areas[j.i-1]);
   link(far,prev,300,1);
   if(j.i<6){
    const dest=index(book.areas[j.i+1]);link(150,dest,MAPS[dest].width-320,-1);
   }else link(150,index(j.key),1680,-1);
  }else{
   if(i)link(far,index(list[i-1]),1780,1);
   else link(far,Story.ids[p.job==='warrior'?'caldeonAcademy':'landing_'+p.job],p.job==='warrior'?1040:420,1);
   const dest=index(book.areas[1]);
   link(150,dest,MAPS[dest].width-320,-1);
   if(i+1<list.length&&book.api.completed())link(2040,index(list[i+1]),1660,-1);
   if(unfinishedVisit(book)||rematch(book))link(rematchX,index(book.areas[6]),310,1);
  }
  if(q){
   const target=MAPS[index(q.map)]?.journey;
   const forward=target?.key===j.key?target?.i>j.i:target?.part>j.part;
   // Take the short exit through an empty keep, never route a traveller
   // into a guardian fight. From inside the keep one step leads home.
   const homeward=target&&(!target.i||target.district||target.key!==j.key);
   const quietExit=j.i===6||j.i>=4&&book.api.completed()&&!rematch(book);
   const desired=j.i?(homeward?(quietExit?150:far):forward?150:far):target?.key===j.key?150:forward?2040:far;
   const n=out.findIndex(d=>d.x===desired);
   if(n>=0)out.push(...out.splice(n,1));
  }
  return out;
 }
 function routeGate(goal){
  const a=window.LeafFirstOath?.plan();
  if(a)return goal&&LeafFirstOath.route(a,goal.storyId);
  const map=current(),j=map?.journey;
  if(!goal?.journey||goal===map||(p.secondJob&&!j)||goal.journey.job!==p.job)return;
  if(!j)return approach();
  if(!LeafJobChapters.eligible?.(j.key))return;
  const doors=roadGates(j,{map:goal.storyId});
  return doors.find(d=>MAPS[d.to]===goal)||doors.at(-1);
 }
 function gateEnemies(dest){
  const names=books.get(dest.journey.key).plan.enemies;
  return [...new Set(dest.journey.hunt.slots.map(s=>s.name||names[s.monsterId]))];
 }
 // The shared town row runs from the smith through the spring and archive to the quest giver.
 // Reserve the space above the 56px marker at y=343. Ease back down past either end.
 function townGuideY(){
  const map=current();
  if(map?.cityDistrict==='hall'&&window.LeafFirstOath?.plan())return 318;
  if(map?.journey?.i!==0||map.harvest||!rangeArt[map.journey.key])return;
  // Keep the ascent between the left portal's text and the smith's name.
  const gap=Math.max(0,smithX-52-p.x,p.x-actorX()-106);
  if(gap<40)return 304+gap*2.5;
 }
 function guidance(){
  const m=current();
  if((!m?.journey&&!m?.landingJob&&!m?.caldeon)||p.secondJob||m.harvest||p.hp<=0)return;
  const oath=window.LeafFirstOath?.plan();
  if(oath)return LeafFirstOath.guidance(oath);
  const q=objective();
  if(m.journey?.district){
   if(!q?.id?.startsWith('vow:')||menuOpen||Story.paused||window.leafLoading)return [];
   if(m.cityDistrict==='hall'&&window.LeafCityDrills?.active?.())return [];
   if(m.cityDistrict==='market'&&m.shops?.includes(Story.shopAt?.()))return [];
  }
  if(!q||!q.id.startsWith('vow:'))return;
  const exercise=window.LeafWayboard?.spot();
  if(q.training&&exercise&&close(exercise.x,113))return [];
  const tip=q.training&&LeafJobChapters.trainingAdvice?.();
  const target=tip?MAPS[tip.map]:MAPS[index(q.map)];
  if(tip&&target===m){
   if(!Number.isFinite(tip.x))return [];
   const here=close(tip.x,tip.radius??112);
   // Above the field label and the blue !, including at interaction distance.
   return [here?'talk':tip.x<p.x?'left':'right',tip.label,tip.x,m.journey.i?GROUND-266:GROUND-294,'',!!m.journey.i||!here];
  }
  if(target!==m){
   const d=routeGate(target);
   if(!d)return;
   const command=gateCue(d),near=command==='dropThrough';
   const dest=MAPS[d.to],hunt=dest.journey?.hunt;
   const rows=hunt?1+(near?Math.ceil(gateEnemies(dest).length/2):0):0;
   const top=GROUND-(typeof SproutPortal==='undefined'?168:SproutPortal.height)-28-34*rows;
   return [command,dest.name+' 이동',d.x,top-52,'',true];
  }
  if(q.training)return [];
  if(q.kind==='talk')return q.promotion&&p.level<30?[]:['talk',q.label,actorX(),GROUND-212];
  const meeting=window.LeafFieldStories?.field();
  if(meeting)return LeafFieldStories.guide(meeting);
  if(window.LeafTrek?.field())return LeafTrek.guide();
  if(window.LeafReunion?.field())return LeafReunion.guide();
  if(count()>=q.total)return [];
  if(q.kind==='inspect'){
   const seen=LeafJobChapters.seen(m.journey.key);
   for(let n=1;n<=q.total;n++)if(!seen.includes(q.target+'_'+n)){
    const x=siteX(n,q.total);
    return [close(x,96)?'talk':x<p.x?'left':'right',q.sites[n-1]+' 조사',x,GROUND-230];
   }
  }
  return [];
 }
 // Keep input, the label and the quest arrow on the same portal. The road
 // to the next town and the rematch gate overlap by 21 px at ground level.
 function nearestGate(doors){
  let best,range=Infinity;
  for(const d of doors)if(close(d.x,103)){
   const distance=Math.abs(d.x-p.x);
   if(distance<range){best=d;range=distance}
  }
  return best;
 }
 function gateCue(d){
  if(close(d.x,103)){
   const used=nearestGate(gates());
   if(used?.x===d.x&&used.to===d.to)return 'dropThrough';
  }
  return d.x<p.x?'left':'right';
 }
 function gates(){
  const a=window.LeafFirstOath?.plan();
  if(a)return LeafFirstOath.doors(a);
  const edge=approach();if(edge)return [edge];
  if(current().journey&&LeafJobChapters.eligible?.(current().journey.key)){
   const raw=objective(),advice=raw?.training&&LeafJobChapters.trainingAdvice?.();
   return roadGates(current().journey,advice?{map:MAPS[advice.map].storyId}:raw);
  }
  if(current().journey&&current().harvest)return current().harvest.links.map(d=>({...d,to:Story.ids[d.to]}));
  const j=current().journey;
  if(!j&&!entry())return [];
  const api=LeafJobChapters.active(),book=books.get(api?.key),q=objective(),out=[];
  const gate=(x,to)=>{if(to!=null&&to!==p.map)out.push({x,to})};
  // Older map packs also use adjacent stops only, including the return trip.
  if(j?.key==='ashgate'&&window.LeafHarvest&&Story.ids.brookwoodTrail!=null){
   const route=books.get(j.key).areas,i=route.indexOf(current().storyId);
   if(i>=0){
    const prev=i?index(route[i-1]):Story.ids.brookwoodTrail;
    out.push({x:current().width-150,to:prev,arrival:320,dir:1});
    if(i+1<route.length){
     const next=index(route[i+1]);
     out.push({x:150,to:next,arrival:MAPS[next].width-320,dir:-1});
    }
    return out;
   }
  }
  if(j?.i)gate(126,index(j.key));
  if(j&&!j.i&&j.part>0)gate(126,index(routes[j.job][j.part-1]));
  const unlocked=b=>b&&b.job===p.job&&!p.secondJob&&p.story?.[b.key]?.index>=1&&p.rewards?.[ROUTE_FIELDS[p.job]?.[0]];
  if(j&&!j.i&&unlocked(books.get(j.key))){
   for(const [n,h] of books.get(j.key).hunts.entries()){
    if(p.level>=h.min&&h.id!==q?.map)gate([812,1090,1780,2080][n],index(h.id));
   }
   if(rematch(books.get(j.key)))gate(rematchX,index(books.get(j.key).areas[6]));
   if(book?.job===j.job&&book.part>j.part)
    gate(current().width-154,index(routes[j.job][j.part+1]));
  }
  if(!j&&book&&p.story?.history?.['windhaven:24']){
   gate(792,index(book.key));
   return out;
  }
  if(!j||!q||!book||book.key!==j.key)return out;
  const to=index(q.map);
  if(to!=null){
   const existing=out.findIndex(d=>d.to===to);
   if(existing>=0)out.push(...out.splice(existing,1));
   else gate(current().width-154,to);
  }
  return out;
 }
 function portal(){
  if(Story.paused||window.leafLoading||menuOpen||p.hp<=0)return false;
  const map=current();
  if(legacyField(map)&&routes[p.job]&&!p.secondJob&&p.story&&ground()){
   if(beginJob())return true;
   if(Story.ids.windhaven!=null){loadMap(Story.ids.windhaven);save();hud();return true}
  }
  if(!map?.journey&&!entry()&&!approach())return false;
  const door=nearestGate(gates());
  if(!door)return false;
  loadMap(door.to,door.dir<0);
  if(door.arrival!=null&&p.map===door.to){
   Object.assign(p,{x:door.arrival,y:GROUND,dir:door.dir,vx:0,vy:0});
   cam=cameraForPlayer();
  }
  save();hud();msg(MAPS[door.to].name);return true;
 }
 const status=()=>p.story[current().journey.key];
 const count=()=>LeafJobChapters.eligible?.(current().journey?.key)?LeafJobChapters.tally(current().journey.key):status()?.count||0;
 function ready(){
  if(!current().journey||!ground())return false;
  const q=objective();
  return !!q&&q.map===current().storyId&&(q.kind==='talk'?near(q.map,q.target):count()===q.total);
 }
 function atSmith(){
  // LeafConsumables also checks this predicate while the counter is open.
  if(started&&current()?.harvest?.forge)return !!window.LeafHarvestMaps?.atForge?.();
  return started&&p.hp>0&&!window.leafLoading&&!menuOpen&&current()?.journey?.i===0&&
   !current().cityDistrict&&home()===p.map&&close(smithX,82);
 }
 // Field gathering and monster records are character-owned, not global map state.
 const gatherDuration=[1.35,1.8,1.6,1.5], gatherRespawn=[35,50,45,40],gatherNodesCache=new WeakMap();
 let gathering=null;
 const object=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
 const extraField=map=>!!(map?.rabbit||map?.prairie||map?.finale?.stage>=1&&map.finale.stage<=3);
 function fieldEligible(map=current()){
  if(!p?.story||!map||p.hp<=0||window.leafLoading)return false;
  if(map.finale)return !!(p.secondJob&&extraField(map)&&p.level>=map.min);
  if(map.rabbit||map.prairie)return p.job==='warrior'&&p.level>=10;
  const j=map.journey;
  if(!j?.hunt||j.job!==p.job)return false;
  if(!map.harvest&&LeafJobChapters.eligible?.(j.key))return true;
  if(p.level<map.min)return false;
  // The new warrior path records village progress in the harvest journal, not ashgate.index.
  if(map.harvest)return !!window.LeafHarvest?.unlocked();
  return !p.secondJob&&p.story[j.key]?.index>=1&&p.rewards?.[ROUTE_FIELDS[p.job]?.[0]];
 }
 function gatherNodes(map){
  if(!map?.journey?.hunt&&!extraField(map))return [];
  let nodes=gatherNodesCache.get(map);if(nodes)return nodes;
  const j=map.journey,part=map.finale?4+map.finale.chapter:
   map.harvest?(map.storyId.startsWith('ag_')?2:1):(j?.part??0);
  const order=((j?.style||0)+part+(j?.i??map.finale?.stage??map.ascent??0))%3;
  const fresh=extraField(map)||map.harvest;
  const used=[];
  // The first three node IDs and their placement are also old-save cooldown keys.
  // Fill a gap on the path before placing the remaining monsters around it.
  nodes=Object.freeze(Array.from({length:4},(_,i)=>{
   const kind=i===3?3:(order+i)%3;
   const fraction=fresh?[.17,.38,.60,.83][i]:i===3?(order===1?.36:.64):.22+i*.28;
   const ideal=Math.round(map.width*fraction);
   // Do not intercept a quest interaction, ladder or portal with a material.
   const blocked=x=>x<330||x>map.width-330||used.some(v=>Math.abs(x-v)<150)||
    map.traversal?.climbs?.some(v=>Math.abs(x-v.x)<85)||
    !fresh&&i===3&&j?.hunt?.slots?.some(v=>v.y===GROUND&&Math.abs(x-v.x)<116)||
    map.harvest?.objects?.some(v=>Math.abs(x-v.x)<185)||
    map.finale?.stage===2&&[740,1590,2430].some(site=>Math.abs(x-site)<190)||
    map.npcs?.some(v=>Math.abs(x-v.x)<192);
   let x;
   for(let delta=0;delta<map.width;delta+=35){
    if(!blocked(ideal+delta)){x=ideal+delta;break}
    if(!blocked(ideal-delta)){x=ideal-delta;break}
   }
   if(x==null)return;
   used.push(x);
   return Object.freeze({id:map.storyId+':g'+i,mapId:map.storyId,x,y:GROUND,kind,part,
    itemId:kind===3?'gather_wood':'gather_'+part+'_'+['herb','ore','crystal'][kind],
    seconds:gatherDuration[kind]});
  }).filter(Boolean));
  gatherNodesCache.set(map,nodes);return nodes;
 }
 function remaining(node,hero=p,now=Date.now()){
  const t=hero?.story?.gathering?.cooldowns?.[node.id];
  // Ignore invalid or impossible timestamps in old/corrupt saves.
  return Number.isFinite(t)&&t>now&&t<=now+(gatherRespawn[node.kind]+5)*1000?Math.min(gatherRespawn[node.kind],(t-now)/1000):0;
 }
 // Both the gathering lessons and pinned recipes use the same real nodes.
 // Prefer a fresh source on this map, then another unlocked field of the
 // same expedition. A spent node is only a fallback when none are ready.
 function resourceRoute(chapter,want){
  if(!Number.isInteger(chapter)||chapter<0||chapter>5||!p.secondJob)return;
  const here=current(),now=Date.now(),sites=[];
  for(let i=1;i<=3;i++){
   const map=MAPS[Story.ids['finale_'+chapter+'_'+i]];
   if(!map||map.finale?.chapter!==chapter||map.finale.stage!==i||!fieldEligible(map))continue;
   for(const node of gatherNodes(map)){
    if(!want(node))continue;
    const wait=Math.ceil(remaining(node,p,now));
    const distance=here===map?Math.abs(p.x-node.x):100000+Math.abs(i-(here?.finale?.chapter===chapter?here.finale.stage:0))*10000+node.x;
    sites.push({map,node,wait,distance});
   }
  }
  return sites.sort((a,b)=>a.wait-b.wait||a.distance-b.distance)[0];
 }
 function gatheringThreat(node){
  return !!node&&typeof mobs!=='undefined'&&mobs.some(m=>m.alive&&m.finale&&
   Math.abs(m.y-node.y)<80&&Math.abs(m.x-node.x)<100);
 }
 function nearestNode(map=current()){
  if(!fieldEligible(map)||!ground())return;
  let nearest,distance=68;
  for(const node of gatherNodes(map)){const d=Math.abs(p.x-node.x);if(d<=67&&d<distance){nearest=node;distance=d}}
  return nearest;
 }
 function questPriority(q,map){
  if(q?.map!==map.storyId)return false;
  if(window.LeafFieldStories?.field())return LeafFieldStories.near();
  if(ready())return true;
  if(q.kind==='inspect')for(let n=1;n<=q.total;n++)if(close(siteX(n,q.total),96))return true;
  return false;
 }
 function beginGather(q){
  if(!started||Story.paused||menuOpen||window.leafLoading||p.hp<=0||window.StoryEvents?.active?.()||window.StoryDialogue?.active?.())return false;
  const map=current(),node=nearestNode(map);
  if(!node||questPriority(q,map))return false;
  if(gathering)return true;
  const item=window.LeafMaterials?.get(node.itemId);
  if(!item)return false;
  const left=remaining(node);
  if(left>0){msg('채집물이 다시 자라는 중 · '+Math.ceil(left)+'초');return true}
  if(typeof action!=='undefined'&&action){msg('전투 동작이 끝나면 채집할 수 있어요.');return true}
  const guild=window.LeafGuild,kind=guild?.profession(node.kind);
  if(guild&&!guild.canUse(kind))return true;
  gathering={hero:p,slot:activeCharacterSlot,map,node,x:p.x,hp:p.hp,elapsed:0,dir:node.x===p.x?p.dir||1:node.x>p.x?1:-1,
    seconds:node.seconds/(guild?.speed(node)||1)};
  const tip=guild?.tool&&!guild.tool(kind)?' · '+(p.level<15?'Lv.15부터 ':'')+
   (kind==='mine'?'광부에게 곡괭이를 받으면 강화석도 나와요.':'채집가에게 낫을 받으면 더 빨리 모을 수 있어요.'):'';
  msg(item.name+(kind==='mine'?' 채광':' 채집')+(tip||' · 이동하면 취소돼요.'));return true;
 }
 function cancelGather(notice=false){
  if(!gathering)return;
  gathering=null;if(notice)msg('채집이 중단됐어요.');
 }
 function gatheringValid(a){
  return a.hero===p&&a.slot===activeCharacterSlot&&a.map===current()&&fieldEligible(a.map)&&
   !Story.paused&&!menuOpen&&!window.leafLoading&&Math.abs(p.x-a.x)<=14&&ground()&&p.hp>=a.hp&&
   !(typeof action!=='undefined'&&action)&&!(typeof keys!=='undefined'&&typeof bindings!=='undefined'&&
   [bindings.left,bindings.right,bindings.jump,bindings.basic,...Object.keys(bindings).filter(k=>/^job\d+$/.test(k)).map(k=>bindings[k])].some(k=>k&&keys.has(k)));
 }
 function stepGather(dt){
  const a=gathering;if(!a)return;
  if(!gatheringValid(a)){cancelGather(a.hero===p&&a.map===current());return}
  const kind=window.LeafGuild?.profession(a.node.kind);
  const status=kind&&window.LeafWorkMotion?.fieldStatus?.(a,p,kind,LeafGuild.tool(kind)||1);
  if(status==='loading')return;
  if(status==='failed'){
   cancelGather();msg('도구를 준비하지 못했어요. 잠시 후 다시 시도해 주세요.');return;
  }
  const before=a.elapsed/a.seconds;
  a.elapsed+=Math.max(0,Math.min(.25,dt));
  // Use the two contact frames of the pick and the closing stroke of the
  // sickle. Elapsed time also covers fast tools and skipped render frames.
  if(typeof leafSound!=='undefined'){
   const after=a.elapsed/a.seconds;
   if(a.node.kind===1||a.node.kind===2){
    if(before<.309&&after>=.309)leafSound.play('mechanicBoltClack');
    if(before<.742&&after>=.742)leafSound.play('wrenchBounce');
   }else if(a.node.kind===3){
    if(before<.302&&after>=.302)leafSound.play('crowPin');
    if(before<.686&&after>=.686)leafSound.play('crowWing');
   }else if(before<.49&&after>=.49){
    leafSound.play('crowWing');leafSound.play('crowPin');
   }
  }
  if(a.elapsed<a.seconds)return;
  gathering=null;const {node}=a,item=window.LeafMaterials?.get(node.itemId),now=Date.now();
  if(!item||remaining(node,p,now)>0)return;
  if(window.LeafLife)return window.LeafLife.collect(a,item,now+1000*gatherRespawn[node.kind]);
  if(!object(p.story.gathering)||p.story.gathering.version!==1)p.story.gathering={version:1,cooldowns:{}};
  const state=p.story.gathering;if(!object(state.cooldowns))state.cooldowns={};
  if(!object(p.story.materials))p.story.materials={};
  const bag=p.story.materials,n=bag[item.id],count=Number.isSafeInteger(n)&&n>0?n:0;
  if(count>=999999){msg('이 재료를 더 보관할 수 없어요.');return}
  bag[item.id]=count+1;
  state.cooldowns[node.id]=now+1000*gatherRespawn[node.kind];
  save();hud();msg(item.name+' × 1 획득');
  if(typeof leafSound!=='undefined')leafSound.play('portal');
 }
 let pendingGatherTag;
 // Draw the interaction above nearby enemies, including those on the ledge
 // immediately above the player. Never reuse a previous map's camera.
 function fieldPrompt(node,text,color,progress){
  pendingGatherTag={map:current(),x:node.x,y:node.y-220,text,color,progress};
 }
 function gatherHint(){
  const label=pendingGatherTag;
  pendingGatherTag=null;
  if(!label||label.map!==current()||Story.paused||menuOpen||window.leafLoading||p.hp<=0)return;
  const left=Story.camera?.left?.()??Math.floor(cam/2)*2;
  const lift=Story.camera?.lift?.()??0;
  const x=Math.max(180,Math.min(W-180,label.x-left)),y=label.y+lift;
  const w=tag(ctx,x,y,label.text,label.color);
  if(Number.isFinite(label.progress)){
   const bar=Math.max(68,Math.round(w)-22),start=Math.round(x-bar/2);
   ctx.save();ctx.fillStyle='#14252e';ctx.fillRect(start-2,y+8,bar+4,7);
   ctx.fillStyle='#a1eeae';ctx.fillRect(start,y+10,Math.round(bar*label.progress),3);ctx.restore();
  }
 }
 function drawGather(g,map,t){
  if(!fieldEligible(map))return;
  const mark=window.LeafLife?.workTarget?.(map);
  const nearby=nearestNode(map),near=nearby&&!questPriority(map.journey?objective():null,map)?nearby:null,now=Date.now(),a=gathering;
  for(const node of gatherNodes(map)){
   if(node.x<cam-75||node.x>cam+W+75)continue;
   const item=window.LeafMaterials?.get(node.itemId);if(!item)continue;
   const left=remaining(node,p,now),active=a?.node===node&&a.hero===p;
   g.save();g.translate(node.x,node.y);
   g.fillStyle='#171c2770';g.beginPath();g.ellipse(0,-1,23,5,0,0,Math.PI*2);g.fill();
   if(left>0){
    g.fillStyle='#52605e';g.fillRect(-13,-4,26,4);g.fillRect(-6,-8,12,4);
   }else{
    g.imageSmoothingEnabled=false;
    if(item.image?.naturalWidth){
     const w=[69,80,74,82][node.kind],h=Math.round(w*(item.image.naturalHeight||item.image.naturalWidth)/item.image.naturalWidth);
     if(active){
      // Keep the foot of each node planted. Only the sprite recoils,
      // never its collision point, yield, or respawn timer.
      const f=a.elapsed/a.seconds,dir=a.dir;
      const recoil=(at,len)=>{
       const q=(f-at)/len;
       return q<0||q>1?0:Math.sin(q*2*Math.PI)*(1-q)**2;
      };
      if(node.kind===0){
       const bend=Math.max(0,Math.min(1,(f-.32)/.18,(.69-f)/.19));
       g.rotate(dir*(-.18*bend+.12*recoil(.59,.29)));
      }else if(node.kind===3){
       g.rotate(dir*(.081*recoil(.302,.15)+.13*recoil(.686,.2)));
       g.translate(-dir*4*Math.max(0,Math.min(1,(f-.686)/.1,(.96-f)/.12)),0);
      }else{
       const bump=recoil(.309,.14)+recoil(.742,.14);
       g.translate(Math.round(3*dir*bump),Math.round(bump*2));
      }
     }
     g.drawImage(item.image,-Math.floor(w/2),2-h,w,h);
    }
    // Warm the pose sheet and the correct tool during the approach.
    // The interaction itself keeps its original 67-pixel range.
    if(Math.abs(node.x-p.x)<=245&&Math.abs(node.y-p.y)<=62&&window.LeafGuild&&window.LeafWorkMotion){
     const kind=LeafGuild.profession(node.kind);LeafWorkMotion.prepare?.(p,custom.gender,kind,LeafGuild.tool(kind)||1);
    }
    g.fillStyle='#fff2ae';const glow=Math.sin(t*2+node.x)*4;
    g.globalAlpha=.45;g.fillRect(14,-39+glow,3,3);g.globalAlpha=1;
   }
   g.restore();
   if(node===mark&&!left&&node!==near&&!active){
    // A small stepped gold pointer, separate from blue quest markers.
    const y=node.y-96+Math.round(2*Math.sin(t*3));
    g.save();g.translate(node.x,y);
    for(let i=0;i<4;i++){
     const half=12-i*3;
     g.fillStyle='#392415';g.fillRect(-half-2,i*3-2,2*half+4,7);
    }
    for(let i=0;i<4;i++){
     const half=12-i*3;
     g.fillStyle=i===0?'#fff6c5':'#ffc34b';g.fillRect(-half,i*3,2*half,3);
    }
    g.restore();
   }
   if(node===near&&!active){
    const mine=node.kind===1||node.kind===2,kind=mine?'mine':'gather',team=window.LeafGuild;
    const status=team?.tool?.(kind)?team.condition?.(kind):null;
    const label=!status?(mine?' · 원재료만':' · 기본 속도'):' · '+(mine?'곡괭이':'낫')+' '+status.left+'/'+status.max;
    const blocked=!!status&&!status.left,unsafe=mark===node&&gatheringThreat(node);
    fieldPrompt(node,left>0?item.name+' · '+Math.ceil(left)+'초':blocked?(mine?'곡괭이':'채집낫')+' 수리 필요':unsafe?item.name+' · 주변 몬스터 먼저 처치':item.name+' · '+Story.control('talk')+(mine?' 채광':' 채집')+label,
     left>0?'#a8b6b4':blocked||unsafe?'#ffc493':'#d0f7a5');
   }
   if(active){
    const f=Math.min(1,a.elapsed/a.seconds);
    const verb=node.kind===1||node.kind===2?'채광':'채집';
    const label=a.waitSince!=null&&!a.elapsed?verb+' 준비 중…':verb+' '+Math.floor(f*100)+'%';
    fieldPrompt(node,item.name+' · '+label,'#d0f7a5',f);
    if(node.kind===2){
     const flash=Math.min(Math.abs(f-.309),Math.abs(f-.742));
     if(flash<.061){
      g.fillStyle='#edfdff';const n=Math.ceil(10*(1-flash/.061));
      g.fillRect(node.x-a.dir*14-n,node.y-33,2*n,2);
      g.fillRect(node.x-a.dir*14-1,node.y-33-n,2,2*n);
     }
    }
   }
  }
 }

 // Main catalog remains unchanged (gear drop distribution depends on its 80 entries).
 let fieldBookRows,fieldBookIndex,fieldDrops,bookMapCount;
 // The old map pack and catalog() still supply saved locations and art.
 // Only monsters on a playable route count towards the current field guide.
 const opening=[
  ['grass_slime','풀방울','wind-forest/windleaf','농장에서는 당근을 노려요. 숲에서는 나뭇잎을 흔들며 뛰어와요.',[['farm',1],['hill',2],['wind',5]]],
  ['mushroom_slime','버섯방울','sun-mushroom/redcap','빨간 갓에 빗물을 모아요. 몸을 낮추면 뛰어오를 준비가 끝난 거예요.',[['mushroom',5]]],
  ['crystal_slime','수정방울','star-crystal/stardrop','뛰어다닐 때마다 등에 난 푸른 수정이 서로 부딪혀 맑은 소리를 내요.',[['crystal',6]]],
  ['dewOtter','이슬꼬리 수달','ascent/dewOtter','꼬리에 물방울을 달고 몸을 둥글게 말아요. 구르기 시작하면 앞을 비켜 주세요.',[['mistVale',7]]],
  ['mapleFawn','단풍뿔 사슴','ascent/mapleFawn','발굽으로 땅을 긁은 뒤 뿔을 낮춰 빠르게 달려들어요.',[['mapleDusk',8]]],
  ['thornBoar','가시등 멧돼지','ascent/thornBoar','등에 얽힌 가시를 부채처럼 흩뿌려요. 날아오는 높이를 살펴보세요.',[['whisperWood',9]]],
  ['blightGuard','침식된 석상병','ascent/blightGuard','잎맥처럼 번진 검은 틈에서 힘이 새어 나와요. 팔이 닿는 거리보다 멀리 물러나세요.',[['darkSanctum',10]]],
  ['corrupted_crystal_slime','잠식된 이끼거북','crystal-heart/mossback','한때 숲을 지키던 거북이에요. 등껍질에 뿌리를 내린 잎이 땅을 뒤흔들어요.',[['cave',10]]]
 ];
 const east=[
  ['cloverRabbit','세 잎 사이에 숨었다가 귀를 바짝 세우고 뛰어들어요.',3],
  ['puffRabbit','바람만큼 가벼워요. 첫 번째 도약을 피했어도 바로 다시 달려들 수 있어요.',3],
  ['dewFrog','연잎에 고인 이슬을 등에 지고 풀숲을 오가요.',4],
  ['poppyFox','양귀비 사이로 꼬리를 흔들어요. 꽃이 바람과 반대로 움직이면 조심하세요.',4.5],
  ['barleyPheasant','보리 이삭을 닮은 깃털을 펼쳐 무르익은 들녘에 몸을 숨겨요.',5]
 ];
 function firstFields(out){
  for(const [species,[monsterId,name,art,description,places]] of opening.entries()){
   const sources=places.flatMap(([id,level])=>{
    const m=MAPS[Story.ids[id]];
    return m?.storyId===id?[{id,level,name:m.name}]:[];
   });
   if(!sources.length)continue;
   out.push(Object.freeze({id:'opening/'+monsterId,key:'opening',monsterId,name,job:null,species,
    kind:monsterId==='corrupted_crystal_slime'?'boss':'field',description,sprite:'assets/story/'+art+'.webp',
    sources:Object.freeze(sources)}));
  }
  for(const map of MAPS){
   const mob=map?.rabbit||map?.prairie;
   if(!mob)continue;
   const species=east.findIndex(v=>v[0]===mob);
   if(species<0)continue;
   const [monsterId,description,rate]=east[species];
   out.push(Object.freeze({id:'east/'+mob,key:'east',monsterId,job:'warrior',name:map.mob,kind:'field',species,
    rate,description,sprite:'assets/story/ascent/'+mob+'.webp',sources:Object.freeze([{id:map.storyId,name:map.name,level:map.min}])}));
  }
 }
 const seenRolls=new WeakSet();
 // Spoils are what actually hit the ground. Picking them up still belongs to
 // the inventory ledger. Separate storage survives later changes to kill counts.
 function noteSpoils(m,pickups,firstDrop){
  if(!started||!p?.story||m?.alive!==false||!m.monsterId||seenRolls.has(m)||!Number.isInteger(activeCharacterSlot)||
    activeCharacterSlot<0||typeof StoryTrial!=='undefined'&&StoryTrial.active()||typeof secondJobTestVisit!=='undefined'&&secondJobTestVisit||m.source==='debug')return;
  const map=current();
  if(!map)return;
  const key=m.finale?'finale':m.road?m.source:map.rabbit||map.prairie?'east':'opening';
  if(m.finale||m.road){
   if(!m.paid||!mobs.includes(m)||m.road&&(m.roadSlot!==activeCharacterSlot||m.roadMap!==map.storyId))return;
  }else if(!m.storyMob||!['story','revisit'].includes(m.source)&&
    !(m.source==='echo'&&m.paid&&m.storyBoss&&mobs.includes(m)&&window.LeafPerfect?.home()!=null))return;
  const id=key+'/'+m.monsterId;
  monsterBook();const row=fieldBookIndex?.get(id);
  // The final five rabbits share a field before the warrior's first promotion.
  const caravan=key==='east'&&row?.species<2&&map.rabbit&&m.site?.last;
  if(!row||!caravan&&!row.sources.some(s=>s.id===map.storyId)||row.job&&row.job!==p.job&&
     !(key==='east'&&row.species<2&&!p.job&&p.story.journal?.windhaven?.palaceStep===11))return;
  const log=p.story.monsterBook??={version:1,entries:{}};
  if(log.version!==1||!object(log.entries))return;
  seenRolls.add(m);
  if(key==='east'||key==='opening'){
   const n=knowledge(p,id).kills;
   log.entries[id]={...log.entries[id],seen:true,kills:Math.min(n+1,Number.MAX_SAFE_INTEGER)};
  }
  for(let i=firstDrop;i<pickups.length;i++){
   const d=pickups[i];
   if(d.slot!==activeCharacterSlot||d.map!==p.map)continue;
   const item=d.type==='gear'?d.value?.itemId:d.type==='misc'||d.type==='quest'?d.value:null;
   if(typeof item!=='string'||!item||item.length>96)continue;
   const all=log.drops??={};if(!object(all))return;
   const known=all[id]??=[];
   if(Array.isArray(known)&&known.length<64&&!known.includes(item))known.push(item);
  }
 }
 function lootNotes(hero,row){
  const recorded=hero.story?.monsterBook?.drops?.[row.id];
  if(!Array.isArray(recorded))return [];
  return recorded.filter(id=>typeof id==='string').map(id=>window.LeafFirstJob?.piece?.(id)?.name||
   window.LeafMaterials?.get?.(id)?.name||window.LeafQuestItems?.nameOf?.(id)).filter(Boolean);
 }
 function trackList(hero){
  return monsterBook().filter(r=>r.key==='opening'||hero?.job&&(r.key==='finale'||r.job===hero.job));
 }
 function monsterBook(){
  if(fieldBookRows&&bookMapCount===MAPS.length)return fieldBookRows;
  if(!books.size&&!MAPS.some(m=>m?.finale))return [];
  const out=[];
  for(const book of books.values()){
   if(window.LeafHarvestMaps&&Story.ids.ag_roost!=null&&['stonewind','frostkeep'].includes(book.key))continue;
   const names=Object.entries(book.plan.enemies),maps=book.key==='ashgate'&&window.LeafHarvestMaps&&Story.ids.ag_roost!=null?
    LeafHarvestMaps.gateFields.map(id=>MAPS[Story.ids[id]]):book.hunts.map(h=>MAPS[index(h.id)]),
    bossMap=MAPS[index(book.areas[6])];
   for(const [species,[monsterId,name]] of names.entries()){
    const sources=species===names.length-1?[{id:bossMap.storyId,name:bossMap.name,level:bossMap.min,boss:true}]:
     maps.filter(m=>m.journey.hunt.slots.some(s=>s.monsterId===monsterId)).map(m=>({id:m.storyId,name:m.name,level:m.journey.hunt.slots.find(s=>s.monsterId===monsterId)?.level??m.min+species%3}));
    if(sources.length)out.push(Object.freeze({id:book.key+'/'+monsterId,monsterId,name,job:book.job,key:book.key,style:book.style,part:book.part,species,
     kind:species===names.length-1?'boss':'field',sources:Object.freeze(sources)}));
   }
  }
  // Append field discoveries separately. The 80-row equipment distribution stays independent.
  for(const m of MAPS){
   if(!m.harvest||!m.journey?.hunt||LeafHarvestMaps.gateFields.includes(m.storyId))continue;
   for(const slot of m.journey.hunt.slots.slice(0,1)){
    const {monsterId,name,level,species}=slot;
    out.push(Object.freeze({id:'ashgate/'+monsterId,monsterId,name,job:'warrior',key:'ashgate',style:0,part:1,species,
     kind:'field',sources:Object.freeze([{id:m.storyId,name:m.name,level}])}));
   }
  }
  firstFields(out);
  // Expedition encounters are shared by all four classes. Reuse the save keys
  // written by LeafLife so existing kills and character switches need no migration.
  for(const m of MAPS){
   const f=m?.finale;
   if(!f||![1,2,3,4].includes(f.stage)||!m.mob)continue;
   const {chapter,stage}=f,boss=stage===4,monsterId=m.storyId+'_mob';
   const sprite=(boss?'boss-'+chapter:'foe-'+(chapter*3+stage-1))+'.webp';
   out.push(Object.freeze({id:'finale/'+monsterId,monsterId,key:'finale',job:null,chapter,stage,
    name:m.mob,kind:boss?'boss':'field',sprite:'assets/story/finale/'+sprite,
    coins:boss?220+45*chapter:7+chapter,sources:Object.freeze([{id:m.storyId,name:m.name,level:m.min,boss}])}));
  }
  bookMapCount=MAPS.length;
  fieldBookRows=Object.freeze(out);fieldBookIndex=new Map(out.map(row=>[row.id,row]));return fieldBookRows;
 }
 function knowledge(hero,id){
  const story=hero?.story,row=story?.monsterBook?.entries?.[id];
  const kills=Number.isSafeInteger(row?.kills)&&row.kills>0?row.kills:0;
  let seen=row?.seen===true||kills>0;
  // Completed, species-specific hunts prove a discovery in pre-guide saves.
  // Their receipts cannot tell us the lifetime kill count, so leave it alone.
  const field=fieldBookIndex?.get(id);
  if(!seen&&story&&field?.key==='opening'){
   const receipt=['windhaven:03','windhaven:training-05','windhaven:training-06','windhaven:training-07',
    'windhaven:training-13','windhaven:training-14','windhaven:training-15','windhaven:sealed-guardian'][field.species];
   seen=!!story.history?.[receipt]||story.journal?.windhaven?.history?.includes?.(receipt)===true||
    field.kind==='boss'&&!!story.mossbackCleared;
  }
  return {seen,kills};
 }
 function noteMonster(m,kill=false){
  const map=current(),j=map?.journey;
  if(!p?.story||!j||j.job!==p.job||!m?.road||m.source!==j.key||!mobs.includes(m)||kill&&(!m.paid||m.alive!==false))return false;
  const id=j.key+'/'+m.monsterId,before=knowledge(p,id);if(before.seen&&!kill)return false;
  monsterBook();const row=fieldBookIndex?.get(id);
  if(!row||!row.sources.some(s=>s.id===map.storyId))return false;
  if(!object(p.story.monsterBook)||p.story.monsterBook.version!==1)p.story.monsterBook={version:1,entries:{}};
  const book=p.story.monsterBook;if(!object(book.entries))book.entries={};
  book.entries[id]={seen:true,kills:Math.min(Number.MAX_SAFE_INTEGER,before.kills+(kill?1:0))};
  return true;
 }
 function discoverNearby(){
  let dirty=false;
  for(const m of mobs)if(m.alive&&m.road&&Math.abs(m.x-p.x)<=410&&Math.abs(m.y-p.y)<=170)
   if(noteMonster(m))dirty=true;
  if(dirty)save();
 }
 function getFieldDrops(row){
  // The equipment pool depends on the active character's second job, never cache it by map.
  if(row.key==='finale')return (window.LeafFirstJob?.expeditionPool?.(p,row.chapter,row.stage)||[]).map(({id,name})=>({id,name}));
  if(row.key==='opening'||row.key==='east'){
   const first=window.LeafFirstJob,items=[];
   if(row.key==='opening')for(const id of window.LeafEquipment?.allIds||[]){
    const it=first?.piece?.(id);if(it)items.push({id,name:it.name});
   }
   if(row.key==='east'&&first){
    for(const it of first.stock)if(it.level===10||row.monsterId==='barleyPheasant'&&it.level===15)items.push({id:it.id,name:it.name});
    const extras=row.species<2?['shared_rabbit_hat','shared_rabbit_boots']:row.species===4?window.LeafFirstJobDrops.gateArmor:[];
    for(const id of extras)items.push({id,name:first.get(id).name});
   }
   const material=window.LeafMaterials?.forMonster(row.monsterId);
   if(material)items.push({id:material.id,name:material.name});
   return items;
  }
  if(!fieldDrops){
   const armor=window.LeafSharedArmor,weapon=window.LeafFirstWeapons,api=window.LeafFirstJobDrops;
   if(!armor||!weapon||!api)return [];
   fieldDrops=new Map();
   const desert=window.LeafFirstJob?.harvestStock||[];
   for(const item of [...armor.items,...armor.exclusive,...weapon.list(),...(window.LeafFirstJob?.trophies||[]),...desert])
    for(const s of api.get(item,catalog())?.sources||[]){
     const key=s.mapId+'/'+s.monsterId;
     if(!fieldDrops.has(key))fieldDrops.set(key,new Map());
     fieldDrops.get(key).set(item.id,item.name);
    }
  }
  const items=new Map();
  for(const source of row.sources)for(const [id,name] of fieldDrops.get(source.id+'/'+row.monsterId)||[])items.set(id,name);
  // The live chapter pool is rolled once per defeat, irrespective of the
  // monster's level within that chapter. It is not in the legacy drop plan.
  // Use the selected row's job even when browsing another class's chapter.
  const first=window.LeafFirstJob;
  if(first&&(row.job!=='warrior'||row.key==='dawnwall')){
   const level=10+5*(row.part+Number(row.kind==='boss'));
   const pool=row.job==='warrior'?first.stock:first.roadStock;
   for(const it of pool||[])if(it.job===row.job&&it.level===level)items.set(it.id,it.name);
  }
  const material=window.LeafMaterials?.forMonster(row.monsterId);
  if(material)items.set(material.id,material.name);
  return [...items].map(([id,name])=>({id,name}));
 }
 function dropGuide(row,items){
  const boss=row.kind==='boss',expedition=row.key==='finale';
  const first=window.LeafFirstJob,api=window.LeafFirstJobDrops;
  if(row.key==='opening'){
   const rates=row.sources.map(s=>window.LeafEquipment?.fieldLoot?.[s.id==='cave'?'darkSanctum':s.id]).filter(Number.isFinite);
   const lines= rates.length?['모험가 장비 21종 중 1개 · 지역별 '+[...new Set(rates.map(n=>Math.round(n*100)+'%'))].join(' / ')]:[];
   if(boss)lines.push('첫 처치 시 자수정 송곳니 · 15~25코인');
   return lines;
  }
  if(row.key==='east'){
   const lines=['Lv.10 민병대 장비 9종 중 1개 · 총 '+row.rate+'%'];
   if(row.species===4)lines.push('Lv.15 사막 용병 장비 9종 중 1개 · 별도 6%');
   return lines;
  }
  const coins=row.coins??roadCoins(row.part,boss,false,row.sources[0]?.id);
  const lines=[coins+'코인'+(boss&&!expedition?' · 첫 승리 시 지급':'')];
  const ordinary=items.map(d=>first?.get?.(d.id)).filter(it=>it?.late||it?.roadBasic||it?.warriorBasic);
  if(ordinary.length){
   const level=ordinary[0].level;
   const pool='Lv.'+level+' 장비 '+ordinary.length+'종 중 1개';
   if(boss&&(expedition||row.key!=='ashgate')){
    lines.push(pool+' · 첫 승리 확정, 재도전 '+(expedition?'35%':'25%'));
    lines.push((expedition?'영웅 이상 · ':'')+'미등록 장비 우선');
   }else{
    const chance=expedition ? .018 : row.key==='ashgate'?api.chanceFor(level):[.03,.025,.02,.018][row.part];
    lines.push(pool+' · 총 '+Number((chance*100).toFixed(2))+'%'+(boss?' (첫 승리만)':''));
   }
  }
  return lines;
 }
 function dropLabel(row,item){
  const api=window.LeafFirstJobDrops;
  if(item.id===window.LeafMaterials?.forMonster(row.monsterId)?.id){
   const chance=row.key==='east'?(row.species?50:48):row.key==='opening'?([40,40,40,40,42,44,46,40][row.species]):40;
   return item.name+' · '+chance+'%';
  }
  if(row.key==='east'&&!item.id.startsWith('warrior_basic_'))return item.name+' · 별도 0.5%';
  const definition=window.LeafFirstJob?.get?.(item.id);
  if(definition?.chapter||api?.gateArmor?.includes(item.id)){
   const source=api.get(definition,catalog())?.sources.find(s=>s.monsterId===row.monsterId&&row.sources.some(m=>m.id===s.mapId));
   if(source)return item.name+' · 별도 '+Number((source.chance*100).toFixed(2))+'%'+(definition.chapter==='ashgate'?' (재도전 포함)':'');
  }
  return item.name;
 }
 const harvestNotes={
  seed:'보리 이삭을 입에 문 채 달아나요. 멈춰 서면 낟알을 쏠 참이에요.',
  fan:'먹이를 빼앗길 것 같으면 몸을 부풀려 부채꼴로 공격해요.',
  roll:'둥글게 몸을 말고 밀짚 더미처럼 굴러와요. 뛰어넘은 뒤 빈틈을 노리세요.',
  slam:'높이 솟구쳐 뿔로 바닥을 찍어요. 착지 지점을 피해 옆으로 빠지세요.',
  quills:'겁을 먹으면 몸을 웅크리고 밤송이 같은 가시를 세워요.',
  rush:'갈기를 세운 뒤 앞발로 흙을 파헤쳐요. 보리밭을 가로지르는 돌진에 주의하세요.',
  butt:'굽은 뿔을 낮추고 성벽 쪽으로 달려들어요. 뿔 끝이 닿기 전에 점프하세요.',
  feather:'폐허에서 주운 투구를 쓰고 있어요. 날갯짓과 함께 날카로운 깃털을 날려요.',
  lance:'녹슨 창을 앞으로 길게 내질러요. 한 걸음 물러났다가 반격하세요.',
  saw:'권양기에서 떨어진 톱니를 등판에 꿰고 돌아다녀요. 바닥을 빠르게 훑어요.',
  pounce:'재 속에서 사냥감을 기다려요. 낮게 웅크리면 덮칠 준비가 끝난 거예요.',
  flail:'끊어진 고삐 대신 긴 사슬을 휘둘러요. 멀리 있어도 방심하지 마세요.',
  gate:'관문을 지키던 기사의 맹세가 사슬이 되었어요. 임무를 보고한 뒤 성채로 돌아오면 다시 도전할 수 있어요.'
 };
 const fieldNotes={
  D:'몸을 낮춘 다음 한 방향으로 돌진해요. 뛰어넘은 뒤 뒤를 노리세요.',
  J:'뛰어올라 길을 막아요. 몸을 웅크리는 동안 착지 지점에서 벗어나세요.',
  R:'멀리서도 사냥감을 발견해요. 발사체를 피한 다음 거리를 좁히세요.',
  F:'가까이 다가가면 뒤로 물러나요. 도망갈 길을 막거나 멀리서 공격하세요.',
  H:'발소리를 듣고 빠르게 따라와요. 발판 끝에 몰리지 않도록 조심하세요.',
  G:'단단한 몸으로 길목을 지켜요. 좁은 발판에서는 한 마리씩 상대하세요.'
 };
 const expeditionNotes=[
  '바라보는 쪽으로 달려들어요. 방향이 정해지면 등 뒤로 돌아가세요.',
  '잠시 공격을 멈추고 방어막을 펼쳐요. 방어막이 꺼지는 순간을 노리세요.',
  '사냥감이 가까이 다가올 때까지 기다렸다가 발밑을 노려요.',
  '먹물을 뒤집어쓰면 MP가 6 줄어요. 발밑이 물들기 전에 빠져나오세요.',
  '공중에 떠서 정면을 노려요. 날개 아래쪽도 안전하지 않아요.',
  '가까이 있는 동료의 상처를 치료해요. 무리에서 가장 먼저 찾아보세요.',
  '사냥감이 서 있는 자리를 겨눠요. 표식이 생기면 바로 이동하세요.',
  '몸을 단단히 감싸고 있다가 주변을 휩쓸어요. 공격이 끝난 뒤 접근하세요.',
  '발판 위를 낮게 날면서 앞쪽을 덮쳐요. 등 뒤가 안전해요.',
  '거리를 좁힐 때까지 기다렸다가 주변을 한꺼번에 공격해요.',
  '정면을 향해 쇄도해요. 바라보는 방향이 바뀌면 움직일 준비를 하세요.',
  '발밑에 표적을 새겨요. 표적 밖으로 빠져나와 반격하세요.',
  '시야에 들어와도 바로 공격하지 않아요. 다가가면 발밑을 조심하세요.',
  '같은 발판에서 다친 동료를 찾아 체력을 회복시켜요.',
  '두꺼운 방어막으로 길을 막아요. 빛이 사라진 뒤 공격하세요.',
  '가까이 다가가면 양옆을 동시에 공격해요. 한발 물러났다가 파고드세요.',
  '기억의 먹물을 흩뿌려요. 한 번 맞을 때마다 MP가 6 줄어요.',
  '공중에서 사냥감이 있는 쪽을 덮쳐요. 정면을 벗어나세요.'
 ];
 function fieldDescription(row){
  if(row.description)return row.description;
  if(row.key==='finale')return row.kind==='boss'?
   '이곳의 기억을 지키는 수호자예요. 체력이 3분의 2와 3분의 1 아래로 떨어질 때마다 공격 준비 시간이 짧아져요.':
   expeditionNotes[row.chapter*3+row.stage-1];
  const note=row.key==='ashgate'&&harvestNotes[window.LeafHarvestCombat?.spec?.[row.monsterId]?.move];
  if(note)return note;
  return row.kind==='boss'?'이 지역의 수문장이에요. 「'+powers[row.style*4+row.part]+'」의 예고를 보고 안전한 곳으로 이동하세요.':
   fieldNotes[roleOf(row,row.species)];
 }
 // Use the native idle strip for each atlas, never the impact or death frames.
 function portraitSheet(row){
  const boss=row.kind==='boss',harvest=row.key==='ashgate'&&window.LeafHarvestCombat?.spec?.[row.monsterId];
  const cell=row.key==='finale'?(boss?288:192):(boss?320:144);
  // width, height, columns, first pose, idle count, frames per second
  const [w,h,cols,start,n,fps]=row.key==='opening'?
   (boss?[320,320,3,0,2,2]:row.species<3?[128,128,4,0,4,4]:[160,96,10,0,36,24]):
   row.key==='east'?[112,104,4,0,4,4]:row.key==='finale'?[cell,cell,4,8,4,3]:
   harvest?[cell,cell,4,0,4,4]:[boss?192:112,boss?172:100,0,0,1,8];
  const src=row.sprite||(harvest?'assets/story/harvest/'+row.monsterId+'.webp':'assets/story/roads30/cast-'+row.style+row.part+'.webp');
  return {src,w,h,cols,start,n,fps,boss};
 }
 function fieldDetails(hero,row){
  const items=getFieldDrops(row);
  return {notes:fieldDescription(row),found:lootNotes(hero,row),guide:dropGuide(row,items),items:items.map(item=>dropLabel(row,item))};
 }
 function showPortrait(row,portrait,serial,hero){
  const {src,w,h,cols,start,n,fps,boss}=portraitSheet(row);
  const image=new Image(),scale=Math.min(132/w,116/h),dw=Math.round(w*scale),dh=Math.round(h*scale);
  image.onload=()=>{
   const g=portrait.getContext('2d');if(!g)return;
   const animate=typeof requestAnimationFrame==='function'&&!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
   let last=-1;
   function draw(t){
    if(serial!==bookSerial||bookOwner?.hero!==hero||hero!==p||bookOwner.slot!==activeCharacterSlot)return;
    const tick=Math.floor(t*fps/1000);
    if(last!==tick){
     last=tick;const f=start+tick%n;
     const sx=cols?w*(f%cols):boss?672:112*row.species,sy=cols?h*Math.floor(f/cols):boss?0:72;
     const y=120-dh+(cols?0:Math.round(1.5*Math.sin(t*.003)));
     g.imageSmoothingEnabled=false;g.clearRect?.(0,0,142,126);
     g.drawImage(image,sx,sy,w,h,Math.round((142-dw)/2),y,dw,dh);
    }
    if(animate)requestAnimationFrame(draw);
   }
   draw(0);
  };
  image.src=src;
 }
 let bookButton=null,bookDialog=null,bookOwner=null,bookSerial=0;
 const jobLabels={warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'};
 const kindLabels={field:'일반',boss:'보스'};
 function syncFieldBook(){
  if(typeof document==='undefined'||!document.querySelector||!document.createElement)return;
  if(bookOwner&&(bookOwner.hero!==p||bookOwner.slot!==activeCharacterSlot))closeFieldBook();
  if(!bookButton){
   const nav=document.querySelector('.topnav');if(!nav)return;
   bookButton=document.createElement('button');bookButton.type='button';bookButton.className='navbutton';
   bookButton.textContent='몬스터 도감';bookButton.title='몬스터 발견, 처치 수, 서식지, 획득 아이템';
   bookButton.onclick=openFieldBook;nav.append(bookButton);
  }
  const hide=!(started&&p?.story?.chapter&&routes[p.job]),disable=!!(menuOpen||Story.paused&&!bookOwner);
  if(bookButton.hidden!==hide)bookButton.hidden=hide;if(bookButton.disabled!==disable)bookButton.disabled=disable;
 }
 function closeFieldBook(){
  if(!bookOwner)return;
  const owner=bookOwner;bookOwner=null;bookSerial++;owner.dispose?.();
  if(bookDialog?.open)bookDialog.close();
  if(!window.LeafWindows&&owner.hero===p&&owner.slot===activeCharacterSlot){Story.paused=false;if(typeof clearHeldInputs==='function')clearHeldInputs()}
 }
 function openFieldBook(){
  if(bookOwner||!started||!p?.story||menuOpen||Story.paused||window.leafLoading||!routes[p.job]&&!monsterBook().some(r=>r.key==='opening'))return false;
  if(typeof document==='undefined'||!document.createElement)return false;
  const element=(tag,text,css)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(css)n.style.cssText=css;return n};
  const makeButton=(text,onclick)=>{const b=element('button',text,'cursor:pointer;background:#203943;color:#ecf4e6;border:1px solid #59766e;border-radius:7px;padding:8px 12px;font:inherit');b.type='button';b.onclick=onclick;return b};
  if(!bookDialog){
   bookDialog=element('dialog',null,'box-sizing:border-box;width:min(880px,94vw);max-height:90vh;overflow:auto;background:#14252d;color:#e4f0e8;border:2px solid #6b8677;border-radius:12px;padding:20px;box-shadow:0 16px 70px #080e14bb;font:14px system-ui');
   bookDialog.setAttribute('aria-label','몬스터 도감');
   bookDialog.addEventListener('cancel',e=>{e.preventDefault();closeFieldBook()});
   bookDialog.addEventListener('close',()=>{if(bookOwner&&!bookDialog.open)closeFieldBook()});
   document.body.append(bookDialog);
  }
  const hero=p,slot=activeCharacterSlot;bookOwner={hero,slot};cancelGather();if(!window.LeafWindows)Story.paused=true;
  if(typeof clearHeldInputs==='function')clearHeldInputs();
  const all=monsterBook();
  const title=element('header',null,'display:flex;justify-content:space-between;align-items:center;gap:14px;margin-bottom:12px');
  title.append(element('h2','몬스터 도감','font-size:23px;margin:0;color:#dfebbf'),makeButton('닫기',closeFieldBook));
  if(window.LeafMonsterCodex){
   const body=element('div'),owner=bookOwner;
   bookDialog.className='mc-window';
   bookDialog.style.cssText=title.style.cssText=title.firstChild.style.cssText=title.lastChild.style.cssText='';
   bookDialog.replaceChildren(title,body);
   try{
    owner.dispose=LeafMonsterCodex.mount(body,hero,()=>bookOwner===owner&&p===hero&&slot===activeCharacterSlot);
    if(window.LeafWindows)LeafWindows.show(bookDialog,closeFieldBook);
    else bookDialog.showModal();
   }catch(e){closeFieldBook();throw e}
   return true;
  }
  const filter=element('div',null,'display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px');
  const select=(choices,value)=>{const s=element('select',null,'width:auto;font:inherit;background:#203943;color:#e6efe9;border:1px solid #6a8178;border-radius:6px;padding:7px');
   for(const [v,label] of choices){const o=element('option',label);o.value=v;s.append(o)}s.value=value;return s};
  const job=select([['all','모든 직업'],['opening','모험가'],...Object.entries(jobLabels)],routes[p.job]?p.job:'opening'),kind=select([['all','모든 종류'],...Object.entries(kindLabels)],'all'),
   status=select([['all','전체'],['seen','발견'],['unknown','미발견']],'all');
  job.setAttribute('aria-label','직업');kind.setAttribute('aria-label','몬스터 종류');status.setAttribute('aria-label','발견 상태');
  const search=element('input',null,'flex:1;min-width:120px;background:#0e2028;color:#fff;border:1px solid #59766e;border-radius:6px;padding:7px;font:inherit');
  search.placeholder='몬스터 / 서식지 검색';search.setAttribute('aria-label','몬스터 검색');filter.append(job,kind,status,search);
  const summary=element('p',null,'color:#acc4b6;margin:6px 0 12px');
  const body=element('div',null,'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(270px,100%),1fr));gap:12px;align-items:start');
  const list=element('div',null,'display:flex;flex-direction:column;gap:5px;max-height:52vh;min-height:220px;overflow:auto;padding-right:5px');
  const detail=element('section',null,'min-height:220px;max-height:60vh;overflow:auto;background:#1d333d;border:1px solid #45645f;border-radius:8px;padding:14px');
  body.append(list,detail);bookDialog.replaceChildren(title,filter,summary,body);
  let selected='',buttons=new Map();
  function paint(row){
   selected=row.id;for(const [id,b] of buttons){b.style.borderColor=id===selected?'#d7d99b':'#45645f';b.setAttribute('aria-pressed',String(id===selected))}
   const serial=++bookSerial,k=knowledge(hero,row.id),portrait=element('canvas',null,'width:min(38%,142px);height:auto;display:block;background:#11222a;border-radius:7px;image-rendering:pixelated');
   portrait.width=142;portrait.height=126;portrait.setAttribute('aria-label',row.name+' 외형');
   showPortrait(row,portrait,serial,hero);
   const levels=row.sources.map(v=>v.level),lo=Math.min(...levels),hi=Math.max(...levels);
   const name=element('h3',row.name,'margin:0 0 6px;text-align:center;color:#f1e6bc;font-size:19px');
   const facts=element('p',(row.key==='opening'?'모험가':jobLabels[row.job]||'원정 공통')+' · '+kindLabels[row.kind]+' · Lv.'+lo+(hi===lo?'':'~'+hi)+' · '+(k.seen?'발견 완료':'미발견'),'text-align:center;color:#adc7be;margin:0 0 12px');
   const tally=element('strong','누적 처치 '+k.kills.toLocaleString('ko')+'마리','display:block;text-align:center;color:#9be1b1;margin-bottom:12px');
   const heading=element('div',null,'display:flex;align-items:center;gap:12px');
   const stats=element('div',null,'flex:1;word-break:keep-all');
   stats.append(name,facts,tally);heading.append(portrait,stats);
   const notes=element('p',fieldDescription(row),'color:#dceada;line-height:1.55;word-break:keep-all;margin:10px 0');
   const where=element('div',null,'margin-top:10px;color:#cfdfd9;word-break:keep-all');
   where.append(element('strong','서식지　','color:#dce6bd'),element('span',row.sources.map(s=>s.name+' Lv.'+s.level).join(' · ')));
   const drops=element('div',null,'margin-top:13px;border-top:1px solid #45645f;padding-top:10px');
   drops.append(element('strong','획득 가능 아이템','color:#dce6bd'));
   const items=getFieldDrops(row);if(!items.length)drops.append(element('p',row.key==='finale'?'2차 전직 후 직업별 장비 목록이 표시돼요.':'등록된 장비·재료 드롭 없음','color:#aac1ba;margin:6px 0'));
   for(const line of dropGuide(row,items))drops.append(element('p',line,'color:#e9cf8b;margin:4px 0'));
   const goods=element('div',null,'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(154px,100%),1fr));gap:5px 10px;margin-top:8px;color:#d8e9e1;word-break:keep-all');
   for(const item of items)goods.append(element('div',dropLabel(row,item)));
   drops.append(goods);
   const found=lootNotes(hero,row);
   const ledger=element('p','발견한 전리품 · '+(found.join(', ')||'아직 기록된 전리품이 없어요.'),'color:#a7e1c1;line-height:1.5;word-break:keep-all');
   detail.replaceChildren(heading,notes,where,ledger,drops);detail.scrollTop=0;
  }
  function render(){
   const base=all.filter(r=>(job.value==='all'||r.key==='opening'||job.value!=='opening'&&(r.key==='finale'||r.job===job.value))&&(kind.value==='all'||r.kind===kind.value));
   const seen=base.filter(r=>knowledge(hero,r.id).seen).length;
   summary.textContent='발견 '+seen+' / '+base.length+'종 · 처치 '+base.reduce((n,r)=>n+knowledge(hero,r.id).kills,0).toLocaleString('ko')+'마리';
   const q=search.value.trim().toLocaleLowerCase('ko');
   const rows=base.filter(r=>(status.value==='all'||knowledge(hero,r.id).seen===(status.value==='seen'))&&
    (!q||[r.name,...r.sources.map(s=>s.name)].some(s=>s.toLocaleLowerCase('ko').includes(q))));
   buttons=new Map();list.replaceChildren();
   for(const row of rows){
    const k=knowledge(hero,row.id),button=makeButton('',()=>paint(row));button.style.cssText+=';text-align:left;padding:9px 10px;border-color:#45645f';
    button.append(element('strong',row.name,'display:block'),element('small',kindLabels[row.kind]+' · '+(k.seen?'발견':'미발견')+' · '+k.kills.toLocaleString('ko')+'마리','color:#a9c5b9'));
    buttons.set(row.id,button);list.append(button);
   }
   if(rows.length)paint(rows.find(r=>r.id===selected)||rows[0]);
   else {bookSerial++;detail.replaceChildren(element('p','검색 결과가 없어요.','color:#aac1ba'));selected=''}
  }
  job.onchange=kind.onchange=status.onchange=search.oninput=render;
  try{render();if(window.LeafWindows)window.LeafWindows.show(bookDialog,closeFieldBook);else bookDialog.showModal()}catch(e){closeFieldBook();return false}
  return true;
 }
 function talk(){
  if(!started||Story.paused||menuOpen||window.leafLoading||p.hp<=0)return;
  if(window.LeafFirstOath?.plan()){
   if(current().spring&&LeafSprings.interact())return true;
   return LeafJobChapters.speak?.()||false;
  }
  if(current().journey?.district)return LeafCapitalWards.talk(current());
  if(window.LeafHearth?.talk()||window.LeafWayboard?.talk()||window.LeafDispatch?.talk()||LeafJobChapters.speak?.()||window.LeafRoadCases?.talk())return true;
  if(current().harvest&&LeafHarvestMaps.inspect())return true;
  if(atSmith()&&window.LeafFirstWorkshop)return window.LeafFirstWorkshop.open(current().harvest?.forge?.x??smithX);
  if(current().spring&&LeafSprings.interact())return;
  const q=objective();
  if(beginGather(q))return true;
  if((q?.id==='main:leaf-veins'||!q&&window.LeafFinale?.replayHere?.())&&current().journey.i===0&&close(actorX(),150)&&window.LeafFinale?.open?.())return true;
  if(LeafJobChapters.visit?.())return true;
  if(!q||q.map!==current().storyId)return msg('빛나는 길표지를 따라 이동하세요.');
  if(window.LeafTrek?.field())return LeafJobChapters.conclude();
  if(!ground())return msg('바닥에 내려와 대화하세요.');
  if(!ready()&&q.kind==='inspect'){
   const n=Array.from({length:q.total},(_,i)=>i+1).find(i=>window.LeafFieldStories?.field()?LeafFieldStories.near():close(siteX(i,q.total),96));
   if(!n)return msg(q.label);
   const key=q.target+'_'+n;
   const api=LeafJobChapters.active(),entry=p.story?.journal?.pilgrimage?.[api.key];
   const page=q.id?.startsWith('vow:')&&entry;
   if(!api.record(activeCharacterSlot,q.id,{kind:'inspect',key}))return msg('이미 조사했거나 순서가 달라요.');
   if(page){
    let stored=false;
    try{stored=save()!==false}catch{}
    if(!stored){
     page.seen.pop();page.count--;hud();msg('조사를 저장하지 못했어요. 같은 자리에서 다시 시도해 주세요.');return true;
    }
   }else save();
   leafSound.play('portal');
   hud();if(!ready())return msg(q.label+'  '+count()+' / '+q.total);
  }
  if(ready())return LeafJobChapters.eligible?.(current().journey?.key)?LeafJobChapters.conclude():StoryTrial.chapterTalk(false,true);
  msg(q.label);
 }
 function board(){
  if(current().harvest&&window.LeafHarvest?.board?.())return true;
  const j=current().journey;
  if(!j&&!entry()&&!LeafJobChapters.intro?.())return false;
  const q=objective(),doors=gates();
  const tip=q?.training&&LeafJobChapters.trainingAdvice?.();
  const door=!q?(j?.i===0?null:doors[0]):doors.at(-1);
  if(!j&&(!door||!q))return false;
  const panel=$('questPanel'),here=q?.map===current().storyId&&!!j;
  panel.hidden=false;
  const label=q?.id||'road-exit';
  if(panel.dataset.ready!==label){panel.dataset.ready=label;panel.open=true}
  $('questTitle').textContent=q?.title||current().name;
  $('count').textContent=here?count()+' / '+q.total:'직업 이야기';
  const n=here&&q.order?.[count()]?.split('_').pop();
  $('questText').textContent=here?(ready()?'대화 · '+Story.control('talk'):q.label+(n?' · '+n+'번부터':'')+(q.kind!=='kill'?'  '+Story.control('talk'):'')):
    (door?(door.x<200?'← ':'→ ')+MAPS[door.to].name+' · '+Story.control('dropThrough'):'직업 이야기 완료');
  $('questProgress').max=q?.total||1;$('questProgress').value=here?count():0;
  if(q?.training){
   $('count').textContent=p.level+' / 30';
   $('questProgress').max=30;$('questProgress').value=p.level;
   if(tip?.map===p.map)$('questText').textContent=tip.label;
   else if(here&&!tip)$('questText').textContent=q.label;
  }
  const field=window.LeafFieldStories?.field();
  if(field&&!field.choice&&count()){
   $('questText').textContent=field.event.npc+' 만나기 · '+Story.control('talk');
   $('count').textContent='대화';$('questProgress').value=0;
  }
  if(field?.choice){
   const t=LeafFieldStories.target(field);
   $('questTitle').textContent=field.event.title;
   $('count').textContent=t?t.k+' / '+t.n:'보고';
   $('questText').textContent=t?field.choice.target+' · '+LeafFieldStories.tip(t):field.event.npc+'에게 보고';
   $('questProgress').max=t?.n||1;$('questProgress').value=t?.k??1;
  }
  return true;
 }
 let wait=0,ardenCleared=false;
 function enter(){
  ardenCleared=false;
  cancelGather();
  victory=null;
  cached=null;wait=0;cooldown.fill(0);
  const map=current(),j=map?.journey;
  const capacity=j?.hunt?.slots.length||1;
  if(capacity>cooldown.length){
   cooldown=new Float64Array(capacity);occupied=new Uint8Array(capacity);
  }
  if(j?.i===6)cooldown[0]=respawnLeft(map.storyId,rematchSeconds);
  if(map.harvest){
   const owner=p;
   queueMicrotask(()=>{if(current()===map&&p===owner)LeafHarvestMaps.entered(map)});
   return;
  }
  if(p.x<240){p.x=288;p.dir=1}
  if(j?.district==='hall')window.LeafCityDrills?.enter(map);
  if(j&&!j.i&&!window.LeafFirstOath?.owns(map.storyId)&&!LeafJobChapters.eligible?.(j.key)&&(p.story[j.key]?.index??0)<2){
   p.x=actorX()-110;p.dir=1;
   if(typeof cameraForPlayer==='function')cam=cameraForPlayer();
  }
 }
 // Resolve the local town by chapter key, never by map offset or a different character's last visit.
 function home(){
  const oath=window.LeafFirstOath?.plan();
  if(oath&&oath.place!==oath.dock)return index(oath.town);
  const j=current()?.journey,book=books.get(j?.key);
  if(j&&LeafJobChapters.eligible?.(j.key))return index(j.key);
  if(j?.key==='ashgate'&&window.LeafHarvest?.unlocked())return index(j.key);
  if(current()?.harvest&&j&&p.job===j.job)return index(j.key);
  if(!book||p.secondJob||j.job!==p.job||p.level<book.level||!p.story?.history?.['windhaven:24'])return;
  if(!j.i&&!p.story[j.key]?.index){
   if(!book.api.canEnter()||book.part&&!p.rewards?.[ROUTE_FIELDS[p.job]?.[0]])return;
  }else if(!p.story[j.key]?.index||!p.rewards?.[ROUTE_FIELDS[p.job]?.[0]])return;
  const to=index(j.key),town=MAPS[to];
  if(town?.spring&&!town.closed&&!town.returnBlocked)return to;
 }
 function restore(migrated=false){
  // Removed side areas used to precede ascent and harbor maps in the numeric map array.
  const a=p.story;
  if(a){
   for(const key of books.keys()){
    const id=key+'_hollow';
    if(a.roadRespawns)delete a.roadRespawns[id];
    if(a.monsterBook?.entries)delete a.monsterBook.entries[key+'/'+id+'_rare'];
    if(a.gathering?.cooldowns)for(let i=0;i<3;i++)delete a.gathering.cooldowns[id+':g'+i];
    if(a.place===id){
     const owner=books.get(key);
     p.map=owner?.job===p.job&&a[key]?.index>=1?index(key):resumeTown()??Story.ids.windhaven;
     a.place=MAPS[p.map].storyId;
     p.x=288;p.y=GROUND;p.vx=p.vy=0;
    }
   }
   const region=Story.ids[a.place];
   if(MAPS[region]?.harvest&&p.job==='warrior'){p.map=region;return}
   if(Number.isInteger(region)&&MAPS[region]?.storyId===a.place&&p.map===region+16)p.map=region;
  }
  if(migrated&&!current()?.journey){p.map=resumeTown()??p.map;return}
  const saved=ids.get(p.story?.place);
  if(saved!=null&&window.LeafFirstOath?.owns(p.story.place)){p.map=saved;return}
  if(saved!=null&&MAPS[saved].journey.job===p.job&&(!p.secondJob||LeafJobChapters.eligible?.(MAPS[saved].journey.key)))p.map=saved;
  p.map=redirect(p.map);
  if(!MAPS[p.map])p.map=resumeTown()??Story.ids.windhaven;
  const map=MAPS[p.map],j=map?.journey;
  if(j){
   if(home()==null)p.map=resumeTown()??Story.ids.windhaven;
   else if(!map.harvest&&!LeafJobChapters.eligible?.(j.key)&&p.level<map.min)p.map=p.level>=books.get(j.key).level?index(j.key):Story.ids.windhaven;
  }
 }
 // Shared semantic markers feed the HUD, rather than drawing anonymous rectangles.
 function miniMarkers(){
  const counter=current()?.harvest?.forge;
  if(counter)return [{x:counter.x,y:counter.y,kind:'npc',color:'#ffc372',name:counter.npcName}];
  if(!current().journey&&!entry()&&!LeafJobChapters.intro?.())return [];
  const markers=[],add=(x,kind,color,y=GROUND,name)=>markers.push({x,y,kind,color,name});
  for(const gate of gates()){
   const dest=MAPS[gate.to];
   markers.push({x:gate.x,y:GROUND,kind:'portal',color:'#9bfbff',name:dest?.name,bossGate:dest?.journey?.i===6});
  }
  const oath=window.LeafFirstOath?.plan();
  if(oath&&oath.stage===0&&LeafJobChapters.landing?.())add(350,'questNpc','#ffcd59',GROUND,LeafJobChapters.teachers[current().landingJob]);
  if(!current().journey)return markers;
  const archive=LeafJobChapters.archive?.();
  if(archive)add(archive.x,archive.rows?(archive.mark?'questNpc':'npc'):'quest',archive.mark?'#6fcaff':'#ffe7bf',GROUND,archive.name);
  const exercise=window.LeafWayboard?.spot();
  if(exercise)add(exercise.x,'quest','#6fcaff',GROUND,exercise.name);
  const request=window.LeafDispatch?.spot();
  if(request)add(request.x,request.field?'quest':request.mark?'questNpc':'npc',request.mark?'#6fcaff':'#ffe7bf',GROUND,request.name);
  const keepsake=window.LeafHearth?.spot();
  if(keepsake?.done)add(keepsake.x,'quest',keepsake.ready?'#ffdb89':'#b3f6ff',GROUND,keepsake.name);
  if(current().cityDistrict){
   if(oath&&oath.place===oath.town)add(actorX(),oath.stage===1?'questNpc':'npc','#ffcf8f',GROUND,oath.resident);
   if(oath?.trial&&oath.map===oath.place)add(oath.x,'quest','#ffe7bf',GROUND,oath.label);
   for(const npc of current().npcs||[])add(npc.x,oath&&oath.place===oath.map&&!oath.trial&&npc.x===oath.x?'questNpc':'npc','#ffcf8f',npc.y,npc.npcName);
   if(current().journey.district)return markers;
  }else if(current().journey.i===0)add(smithX,'npc','#ffc372',GROUND,smithName);
  for(const n of current().harvest?.people||[])add(n.x,'npc','#ffe7bf',n.y,n.npcName);
  for(const obj of current().harvest?.objects||[])add(obj.x,'quest','#ffcf86',obj.y,obj.label);
  if(current().spring)add(current().spring.x,'spring','#61ecac');
  if(fieldEligible(current()))for(const node of gatherNodes(current()))if(!remaining(node))add(node.x,'gather',['#8fe19d','#c4d2df','#acb7ff','#e7ac6e'][node.kind],node.y,window.LeafMaterials?.get(node.itemId)?.name);
  const q=objective();
  if(!q&&window.LeafFinale?.replayHere?.())add(actorX(),'npc','#abbcec',GROUND,'레온');
  if(q?.training&&current().journey.i===0&&current().journey.key===LeafJobChapters.trainingTown?.())
   add(actorX(),'npc','#ffe7bf',GROUND,LeafJobChapters.teachers[p.job]);
  const resident=LeafJobChapters.resident?.();
  if(resident)add(actorX(),'npc','#ffe7bf',GROUND,resident.name);
  if(q?.map!==current().storyId)return markers;
  const reunion=window.LeafReunion?.field();
  if(reunion?.phase==='action')add(reunion.x,'quest','#ffde78',reunion.cy,reunion.object);
  const trek=window.LeafTrek?.field();
  if(trek?.phase==='action'){
   add(trek.x,trek.person?'questNpc':'quest','#ffe178',trek.cy,trek.object);
   const b=trek.climb;
   if(b&&p.y>b.top+24)add(b.x,'quest','#85f4e8',b.bottom-34,b.type==='rope'?'밧줄':'사다리');
  }
  const event=window.LeafFieldStories?.field();
  if(event){
   const t=LeafFieldStories.target(event);
   add(LeafFieldStories.speakerX(),'questNpc','#ffcd59',GROUND,event.event.npc);
   if(t)add(t.x,'quest','#64ffd4',t.y,event.choice.target);
   return markers;
  }
  if(q.kind==='talk'){const book=books.get(current().journey.key);add(actorX(),'questNpc','#ffcd59',GROUND,book?.plan.people[q.target]||book?.plan.people[q.who]||q.target)}
  if(q.kind==='inspect')for(let n=1;n<=q.total;n++){
   if(!(LeafJobChapters.eligible?.(current().journey?.key)?LeafJobChapters.seen(current().journey.key):status()?.seen)?.includes(q.target+'_'+n))add(siteX(n,q.total),'quest','#fff3a7',GROUND,q.title+' · '+n+'번');
  }
  return markers;
 }
 function mini(g,x,y){
  for(const m of miniMarkers()){
   g.fillStyle=m.color;g.fillRect(x(m.x)-2,y(m.y)-10,4,6);
  }
 }
 let sourceCatalog;
 function catalog(){
  if(sourceCatalog)return sourceCatalog;
  if(!books.size)return Object.freeze([]);
  const rows=[];
  for(const book of books.values()){
   const names=book.plan.enemies;
   for(const hunt of book.hunts){
    const monsters=[...new Set(hunt.slots.map(s=>s.monsterId))].map(id=>Object.freeze({id,name:names[id]}));
    rows.push(Object.freeze({kind:'field',job:book.job,key:book.key,part:book.part,
     level:hunt.min,min:hunt.min,max:hunt.max,mapId:hunt.id,mapName:book.plan.places[hunt.id],monsters:Object.freeze(monsters)}));
   }
   const bossId=Object.keys(names).at(-1),mapId=book.areas[6];
   rows.push(Object.freeze({kind:'boss',job:book.job,key:book.key,part:book.part,
    level:book.level+4,min:book.level+4,max:book.level+5,mapId,mapName:book.plan.places[mapId],
    monsters:Object.freeze([Object.freeze({id:bossId,name:names[bossId]})])}));
  }
  sourceCatalog=Object.freeze(rows);return sourceCatalog;
 }
 let cooldown=new Float64Array(8),occupied=new Uint8Array(8);
 // Completed-boss cooldowns belong to the saved character, not to the map session.
 function respawnLeft(id,seconds,now=Date.now()){
  const deadline=p.story?.roadRespawns?.[id];
  return Number.isFinite(deadline)&&deadline>now&&deadline<=now+(seconds+5)*1000?
   Math.min(seconds,(deadline-now)/1000):0;
 }
 function rememberRespawn(id,seconds){
  if(!object(p.story.roadRespawns))p.story.roadRespawns={};
  p.story.roadRespawns[id]=Date.now()+seconds*1000;
 }
 // Each chapter keeps a recognizable eight-bar motif across its seven arrangements.
 function score(){
  const motifs=[
   '0245.42754.2021.','04.356420.312.10','740.312.04.76542','004.567.86454210',
   '2.476.42.13547.4','65.2467.531.302.','0.234.62.531.20.','42.075.482.34574',
   '024.754.9.757421','5.2457.432.1420.','7.624.527.30124.','4.17542.67.43520',
   '00.342.064.3102.','3.032.750.24532.','04.047.586.45421','02.542.704.57420'
  ],out={};
  Object.values(routes).flat().forEach((key,n)=>{
   const root=[58,55,57,60,62,60,59,62,60,62,58,57,57,55,58,60][n];
   const chords=[[0,-5,-4,-7],[0,-3,-5,-7],[0,-7,-5,-2],[0,-2,-5,-7]][n%4];
   for(let i=0;i<7;i++){
    const boss=i===6,scale=boss||[1,2].includes(n%4)?[0,2,3,5,7,8,10]:[0,2,4,5,7,9,11];
    const melody=Array.from({length:64},(_,k)=>{
     const bar=k>>4,step=k%16,token=motifs[n][(step+[0,2,4,6,8,12,0][i])%16];
     if(step===15&&bar===3)return null;
     if(step===14&&bar===3)return root;
     if(token==='.')return boss?root-5:null;
     if(!i&&k%4===3)return null;
     const degree=Number(token)+[0,2,1,0][bar]+[0,1,3,0,2,4,0][i];
     return root+scale[degree%7]+12*Math.floor(degree/7)-(boss&&k%4===0?12:0);
    });
    out['road_'+key+'_'+i]=[melody,chords.map(c=>root-12+c),[.37,.29,.26,.31,.245,.225,.174][i]-(n%4)*.008];
   }
  });
  return out;
 }
 const castNames=["리아|경비대장 하겐|의무관 노라|기관사 오토|광부 핀|기록관 마렌|토마스|성문대장 에다|마부 렌|종이장이 피오|신호수 린|퇴역병 가람|수리공 몰|서기 이든|신병 로하|기록사 이나|등지기 솔|종지기 도란|유리공 윤|오리|뱃사공 매화|우편배달부 노엘|조판사 나림|과수지기 다래|조율사 소이|인쇄공 모건|천문학자 예울|낭독가 이음|제본사 루|식자공 잉","초소장 자작|수습 정찰병 보미|약초꾼 단비|나루지기 마로|다리목수 길|봉화지기 연|전령 해솔|뱃사공 누리|새잡이 온|수의사 나리|정찰병 유라|염부 소금이|검은 망토 서린|피난민 이솔|도공 봄이|아루|가마지기 목진|약손 개울|수문지기 산들|종장이 달솔|파발꾼 한빛|권사 무간|수련생 솔|주물공 유담|북잡이 범|의무관 연두|심판 하루|권사 강철|견습생 묵|정원사 여울|인형사 토리|브란|세라|리안|단"].map(row=>row.split('|')),portraits=[];
 const speakers=["기록사 이나","조판사 나림","제본사 루","세라","초소장 자작","수의사 나리","정찰병 유라","검은 망토 서린","도공 봄이","권사 무간","의무관 연두","단","브란","기록관 마렌","리안","대장장이"];
 function dialogueBust(name){
  const n=speakers.indexOf(name.replace(/^(교관|사범) /,''));
  return n<0?null:{url:'assets/story/ranges/speakers'+(n>>2)+'.webp',cell:n%4};
 }
 function face(name){
  const alias={'수습생 오리':'오리','수련생 아루':'아루','칼데온의 오토':'기관사 오토','무간':'권사 무간','해솔':'전령 해솔','핀':'광부 핀','에다와 교대조':'성문대장 에다'};
  const key=name.replace(/^(교관|사범) |의 (기억|목소리|쪽지)$/g,'');
  for(const [page,list] of castNames.entries()){
   const i=list.indexOf(alias[key]||key);
   if(i>=0)return {page,x:i%5*136,y:Math.floor(i/5)*160,url:'assets/story/roads30/people-'+page+'.webp'};
  }
 }
 function portrait(parent,who,key){
  let f=face(who);
  const book=books.get(key);
  if(!f&&book){
   const name=({'네레':'기억을 엮는 네레','파수병':'고장 난 파수병'})[who]||who;
   const n=Object.values(book.plan.enemies).indexOf(name);
   if(n>=0)f={url:'assets/story/roads30/cast-'+book.style+book.part+'.webp',
    x:n===6?700:112*n-12,y:n===6?10:72};
  }
  if(!f)return;
  const node=document.createElement('div');
  if(!node.style)return;
  node.style.cssText='float:left;width:92px;height:92px;border-radius:14px;margin:0 16px 8px 0;background:#182c38 url("'+f.url+'") -'+(f.x+22)+'px -'+(f.y+4)+'px no-repeat;box-shadow:inset 0 0 0 2px #dabe76';
  parent.append(node);
 }
 // Keep dialogue crops on people-*. Full figures share the adult field rig.
 let smith;
 function smithImage(){
  if(!smith){smith=new Image();smith.src='assets/story/caldeon/actors.webp'}
  return smith;
 }
 function fieldPage(page){
  let img=portraits[page];
  if(!img){
   img=portraits[page]=new Image();
   img.src='assets/story/roads30/field-'+page+'.webp';
  }
  return img;
 }
 const instructors=Object.freeze({warrior:'브란',mage:'세라',archer:'리안',fighter:'단'});
 let citizens;
 function residentImage(){
  if(!citizens){citizens=new Image();citizens.src='assets/story/ranges/residents.webp'}
  return citizens;
 }
 function mentorImage(id){
  if(Object.hasOwn(instructors,id))return residentImage();
 }
 function drawMentor(g,id,x,t){
  return Object.hasOwn(instructors,id)&&actor(g,instructors[id],x,t);
 }
 function actor(g,name,x,t){
  const n=speakers.indexOf(name.replace(/^(교관|사범) /,''));
  if(n!==-1){
   const page=residentImage();
   if(!page.naturalWidth)return false;
   const cycle=(t+n*1.39)%(4.9+(n%4)*.36),pose=cycle<.22?1:0;
   const flip=p.x<x;
   if(flip){g.save();g.translate(x,0);g.scale(-1,1)}
   g.drawImage(page,(n%4)*128,((n>>2)*2+pose)*128,128,128,(flip?0:x)-64,446,128,128);
   if(flip)g.restore();
   return true;
  }
  const cast=window.LeafGateCast,id=cast?.byName(name);
  if(id&&cast.draw(g,id,x,574,t,p.x<x?-1:1))return true;
  const f=face(name);
  if(!f)return false;
  const img=fieldPage(f.page);
  if(!img.naturalWidth)return false;
  const h=144+Math.round(Math.sin(t*2.7+f.x+f.y));
  g.drawImage(img,f.x/136*120,f.y/160*144,120,144,x-60,574-h,120,h);
  return true;
 }
 // Read-only chapter definitions are constant. Never cache a hero's visit flags.
 const guide=new WeakMap();
 function info(map){
  if(map.harvest){
   const mobs=map.journey.hunt?.slots.map(s=>s.name)||(map.storyId==='ag_keep'?['문지기 아르덴']:[]);
   const npcs=(map.npcs||[]).map(n=>n.npcName||n.name).filter(Boolean);
   if(map.journey.i===0&&!map.cityDistrict&&!npcs.includes(smithName))npcs.push(smithName);
   return {monster:[...new Set(mobs)].join(' · '),level:map.range.replace('Lv.',''),npcs};
  }
  if(!guide.has(map))guide.set(map,describe(map));
  const row=guide.get(map),npcs=row.npcs.slice(),j=map.journey;
  // A quest can open the atlas on another town. Query that town's ledger,
  // never the current map's actor, and keep display labels out of the cast.
  if(j.i===0&&rangeArt[j.key]&&typeof p!=='undefined'&&p?.story&&p.job===j.job){
   const jobs=window.LeafJobChapters,active=jobs?.active?.();
   if(active?.key===j.key&&active.current()?.promotion){
    // The raw quest stays in town even while its training pin is in field 5.
    const teacher=jobs.teachers[j.job],resident=npcs.indexOf(jobs.townSpeaker(j.key));
    if(teacher&&resident>=0){
     const names=Object.values(active.plan().people);
     npcs[resident]=names.find(n=>n==='교관 '+teacher||n==='사범 '+teacher)||teacher;
    }
   }
   for(const client of [window.LeafDispatch?.client?.(j.key),window.LeafWayboard?.client(j.key)]){
    if(client)npcs.push((client.mark==='report'?'[보고] ':client.mark==='sideOffer'?'[수락] ':'')+client.name);
   }
   const mark=jobs?.archiveMark?.(j.key),i=npcs.indexOf('기록관 마렌');
   if(i>=0&&(mark==='report'||mark==='sideOffer'))npcs[i]=(mark==='report'?'[보고] ':'[수락] ')+npcs[i];
  }
  return {...row,npcs};
 }
 function describe(map){
  if(map.journey.district)return {monster:'',level:null,npcs:map.npcs.map(n=>n.npcName)};
  const row=catalog().find(v=>v.mapId===map.storyId),book=books.get(map.journey.key);
  const npcs=book.plan.rows.filter(q=>q.kind==='talk'&&q.map===map.storyId)
   .map(q=>book.plan.people[q.target]||book.plan.people[q.who]).filter(Boolean);
  if(map.journey.i===0){
   if(rangeArt[map.journey.key])npcs.push('기록관 마렌');
   if(!map.cityDistrict)npcs.push(smithName);
  }
  const level=row?.kind==='boss'?String(map.min):row?map.range.replace('Lv.',''):null;
  return {monster:row?.monsters.map(v=>v.name).join(' · ')||'',level,npcs:[...new Set(npcs)]};
 }
 // Per-channel debounce keeps simultaneous area damage from stacking audio peaks.
 const lastCue=new WeakMap();
 function cue(m,type){
  if(typeof leafSound==='undefined'||!m.roadBoss&&(m.x<cam-100||m.x>cam+W+100))return;
  const bus=leafSound.storyBus?.();
  if(!bus?.out)return;
  const {ac,out}=bus,now=ac.currentTime;
  let last=lastCue.get(ac);if(!last){last=new Map();lastCue.set(ac,last)}
  if(now-(last.get(type)??-1)<.075)return;
  last.set(type,now);
  const j=current().journey,pitch=(1+j.style*.11+j.part*.04+m.species*.072)*(m.roadBoss ? .52 : 1);
  const accent=m.duel&&type>=4?[1,1.25,1.5][m.duel.slot]:1;
  const role=m.roadBoss?'G':roleOf(j,m.species);
  const profiles={D:[180,48,.18,'sawtooth'],J:[270,140,.14,'triangle'],R:[520,210,.22,'sine'],H:[240,65,.13,'triangle'],F:[385,175,.12,'sine'],G:[135,38,.20,'triangle']};
  const [start,end,duration,wave]=type===0?profiles[role]:[[190,45,.15,'triangle'],[380,78,.09,'triangle'],[310,34,.35,'sine'],[80,360,.7,'triangle'],[150,640,.58,'sine'],[120,24,.32,'triangle']][type];
  for(const ratio of [1,1.51]){
   const o=ac.createOscillator(),v=ac.createGain();
   o.type=ratio===1?wave:'sine';
   o.frequency.setValueAtTime(start*pitch*ratio*accent,now);
   o.frequency.exponentialRampToValueAtTime(end*pitch*ratio*accent,now+duration);
   v.gain.setValueAtTime(.0001,now);v.gain.linearRampToValueAtTime((m.roadBoss ? .094 : wave==='sawtooth'?.027:.046)/ratio,now+.009);
   v.gain.exponentialRampToValueAtTime(.0001,now+duration);
   o.connect(v);v.connect(out);o.start(now);o.stop(now+duration+.01);
  }
 }
 function animate(m,dt){
  if(!m.alive){if(!m.faded&&!m.ardenFX)cue(m,2);m.faded=true;return}
  if(m.brain?.flash)m.brain.flash=Math.max(0,m.brain.flash-dt);
  if(m.roadBoss){
   if(!m.age&&!m.ardenFX)cue(m,3);
   const ratio=m.maxHP?m.hp/m.maxHP:1;
   m.trailHP=Math.max(ratio,(m.trailHP??1)-dt*.52);
   if(m.duel?.late&&!m.phaseShown){
    m.phaseShown=true;m.phaseGlow=1;if(!m.ardenFX)cue(m,3);
   }
   if(m.phaseGlow)m.phaseGlow=Math.max(0,m.phaseGlow-dt*.74);
  }else if(m.brain&&(m.stun>0||m.hurt>0)){
   const ai=m.brain;
   if(ai.wind||ai.run){ai.wind=ai.run=0;ai.cool=.75}
   if(ai.kind==='J'&&m.y<m.base)m.y=Math.min(m.base,m.y+dt*620);
  }else if(m.brain?.kind==='J'&&!m.brain.run&&m.y<m.base){
   m.y=Math.min(m.base,m.y+dt*620);
  }
  m.age=(m.age||0)+dt;
  if(m.hurt>(m.oldHurt||0))cue(m,1);
  if((!m.harvest||m.roadBoss)&&m.strikeEnd>(m.oldStrike||0))cue(m,0);
  m.oldStrike=m.strikeEnd;m.oldHurt=m.hurt;
 }
 const powers=[
  '광맥 파열','쇄도하는 성문','빙결 명령','철벽 진군',
  '거울 파문','먹빛 낙인','제본의 바늘','침묵의 화음',
  '뿔의 울림','물그물','유리 깃털','달그림자 포격',
  '잔향권','밀물 장단','불꽃 난타','태산 붕권'
 ];
 function flourish(g,m,j,t,phase,lunging,dir,flying){
  const v=j.style*4+j.part,n=m.species,base=palette[j.style],big=m.roadBoss;
  const dead=!m.alive,progress=dead?1-Math.min(1,m.death/.38):big&&m.age<1.2?m.age/1.2:0;
  g.save();g.translate(m.x,m.y);g.fillStyle=base[3];g.strokeStyle=base[4];
  if(dead){
   // Uneven fragments fall with gravity and taper off with the body.
   const count=big?28:11,size=big?2:1;
   for(let k=0;k<count;k++){
    const u=Math.min(1,progress*(1+.06*(k%5)));
    const dx=((k*37%61)-30)*(.4+u),dy=-31-(k*19%22)-(k*11%54)*u+77*u*u;
    g.globalAlpha=(1-u*u)*.83;
    g.fillStyle=base[2+k%3];
    g.fillRect(Math.round(dx*size),Math.min(-6,Math.round(dy*size)),4+k%4,4+k%4);
   }
  }else if(progress){
   const count=big?28:11;
   for(let k=0;k<count;k++){
    const a=k*6.283/count+progress*(1+v%4),r=(big?160:69)*(1-progress);
    g.fillStyle=base[2+k%3];g.fillRect(Math.sin(a)*r,-(big?80:38)+Math.cos(a)*r*.65-progress*10,4+k%4,4+k%4);
   }
  }
  if(flying&&!dead&&/새|까마귀|매|박쥐|나방|벌|솔개|날개/.test(m.name)){
   for(const side of [-1,1]){
    g.save();g.translate(side*14,-46);g.scale(side,1);g.rotate(Math.sin(phase*2.4)*.63);
    g.globalAlpha=.58;
    for(let k=0;k<5;k++){
     g.fillStyle=base[4-k%3];g.fillRect(5*k,-6*k,20-k*2,7);
    }
    g.restore();
   }
  }
  if(!dead&&lunging){
   const u=Math.min(1,(m.strikeEnd-t)/.4);
   g.scale(dir,1);g.translate(0,big?-75:-36);
   for(let k=0;k<2+(n+v)%3;k++){
    g.strokeStyle=base[4-k%3];g.lineWidth=2+4*u;
    g.beginPath();g.arc(0,0,(big?90:39)+k*6,(1-u)*1.9-1.7+k*.09,(1-u)*1.9-.06+k*.09);g.stroke();
   }
  }else if(!dead&&m.walking&&!flying){
   for(let k=0;k<4;k++){
    const f=(phase/6.28+k*.25)%1;
    g.globalAlpha=1-f;g.fillRect(-dir*(16+f*34),-3-f*14,5,4);
   }
  }else if(!dead){
   for(let k=0;k<(big?9:3);k++){
    const a=t*(1+n*.08)+k*2.4;
    g.fillRect(Math.cos(a)*(big?90:34),-(big?80:32)+Math.sin(a)*(big?66:25),3,3);
   }
  }
  g.restore();
 }
 // Forecast one circuit at a time with the real spawn mix. Never write
 // routeCarry from a preview. Skip whole circuits only below the next level.
 function roadAmount(level,hero){
  const n=Math.min(29,level,hero);
  const goal=150+80*Math.max(0,Math.floor((n-10)/5));
  return xpToNextLevel(n)/goal*(hero>level+4?.1:1);
 }
 // Replay the real payout on a private copy of the fractional ledger, never on the slot.
 // Called only when opening the details of a warrior's level objective.
 function academyHunt(field,target,bonus=0){
  const m=MAPS[field],slot=m?.journey?.hunt?.slots?.[0];
  const level=slot?.level??m?.min,mob=m?.mob||window.LeafHarvestCombat?.spec?.[slot?.monsterId]?.name;
  if(!mob||!Number.isInteger(level)||!Number.isFinite(bonus)||bonus<0||p.job!=='warrior'||
     ![13,15,20,25].includes(target)||p.level>=target||p.level<10||!p.story)return;
  const hero={job:p.job,level:p.level,story:{...p.story}};
  let xp=(p.xp||0)+bonus,kills=0;
  while(hero.level<target){
   const cap=xpToNextLevel(hero.level);
   if(xp>=cap){xp-=cap;hero.level++;continue}
   const amount=m.harvest?harvestXP(level,false,true,hero):window.LeafChapter?.fieldXP?.(level,true,hero);
   if(!(amount>0)||++kills>10000)return;
   xp+=amount;
  }
  return {mob,kills};
 }
 function trainingKills(field,bonus=0){
  const map=MAPS[field],j=map?.journey,slots=j?.hunt?.slots,book=books.get(j?.key);
  if(!slots?.length||!book||!Number.isFinite(bonus))return null;
  const names=Object.keys(book.plan.enemies);
  const levels=slots.map(s=>s.level??map.min+(s.species??names.indexOf(s.monsterId))%3);
  let xp=(p.xp||0)+bonus,carry=p.story?.journal?.routeCarry||0,total=0;
  for(let hero=p.level;hero<30;hero++){
   const limit=xpToNextLevel(hero);
   if(xp<limit){
    const drops=levels.map(level=>roadAmount(level,hero)),sum=drops.reduce((a,b)=>a+b,0);
    if(!(sum>0))return null;
    const rounds=Math.max(0,Math.ceil((Math.ceil(limit-xp)-carry-1e-8)/sum)-1);
    total+=rounds*drops.length;
    carry+=rounds*sum;
    do{
     carry+=drops[total%drops.length];total++;
     const amount=Math.floor(carry+1e-8);
     xp+=amount;carry=Math.max(0,carry-amount);
    }while(xp<limit);
   }
   xp-=limit;
  }
  return total;
 }
 function roadXP(level,boss,credit=true){
  if(boss)return Math.round(xpToNextLevel(level)*.1);
  const amount=roadAmount(level,p.level);
  if(!credit)return Math.round(amount);
  const ledger=p.story.journal,paid=amount+(ledger.routeCarry||0);
  const value=Math.floor(paid+1e-8);
  ledger.routeCarry=Math.max(0,paid-value);
  return value;
 }
 function killXP(book,boss,level,target){
  const full=book.part?LeafExpeditions.killXP(book.level,boss):boss?100:20;
  return target?full:Math.ceil(full*(p.level>level+4 ? .1 : .35));
 }
 // Older saves could finish a whole level's contracts with mixed-pack XP.
 // Only reconcile a locked next level when the recorded contracts prove the full budget.
 function recoverHuntXP(){
  if(!started||window.leafLoading||menuOpen||Story.paused||p.secondJob||!routes[p.job]||
     !p.rewards?.[ROUTE_FIELDS[p.job]?.[0]]||!Number.isInteger(p.level)||p.level<11||p.level>=30||
     !Number.isSafeInteger(p.xp)||p.xp<0)return;
  const api=LeafJobChapters.active(),book=books.get(api?.key),s=p.story?.[api?.key];
  if(!book||!s||s.count!==0||book.plan.rows[s.index]?.level!==p.level+1||api.current())return;
  const log=new Map(api.log().map(q=>[q.id,q]));
  let earned=0;
  for(const row of book.plan.rows){
   if(row.level!==p.level)continue;
   const q=log.get(row.id);
   if(!q?.claimed||s.receipts[row.id]?.xp!==q.reward.xp)return;
   earned+=q.reward.xp;
   if(row.kind==='kill'){
    const n=q.objectives[0].total;
    earned+=n*killXP(book,n===1,p.level,true);
   }
  }
  if(earned===xpToNextLevel(p.level)&&p.xp<earned){
   gainXP(earned-p.xp);
   hud();
  }
 }
 function eligibleHunter(book,map){
  if(map.storyId==='ag_keep'&&rematch(book))return true;
  if(LeafJobChapters.eligible?.(book.key))return true;
  if(map.harvest&&map.journey.hunt)return p.job===book.job;
  if(book.key==='ashgate'&&window.LeafHarvest?.unlocked())return p.level>=map.min;
  return book.job===p.job&&!p.secondJob&&p.level>=map.min&&
   p.story?.[book.key]?.index>=1&&p.rewards?.[ROUTE_FIELDS[p.job]?.[0]];
 }
 function tick(dt){
  stepGather(dt);
  if(window.leafLoading||Story.paused||menuOpen||p.hp<=0)return;
  const map=current(),j=map?.journey;
  if(!j)return;
  if(j.district){
   if(j.district==='hall')window.LeafCityDrills?.tick(dt);
   return;
  }
  const book=books.get(j.key),q=objective();
  const local=q?.map===map.storyId,combat=local&&q.kind==='kill'&&count()<q.total;
  if(victory&&(victory.map!==map||victory.owner!==p||victory.roster!==mobs||(victory.age+=dt)>=2))victory=null;
  if(j.i===6)window.LeafReunion?.tick(dt);
  else if(j.hunt)window.LeafTrek?.tick(dt);
  const repeat=j.i===6&&rematch(book);
  const arden=j.key==='ashgate'&&j.i===6&&window.LeafHarvest?.boss();
  const boss=j.i===6&&(!map.harvest||!ardenCleared)&&(arden||combat&&q.total===1||repeat);
  // Quiet ground while a conversation, search or report is pending.
  const eligible=eligibleHunter(book,map);
  const active=eligible&&(boss||j.hunt&&(!local||combat||q?.training===map.storyId));
  for(let i=mobs.length-1;i>=0;i--){
   const m=mobs[i];
   if(m.road)animate(m,dt);
   if(m.road&&(m.alive?!active:m.death<=0))mobs.splice(i,1);
  }
  if(!active)return;
  discoverNearby();
  const slots=boss?[{x:map.width*.64,y:GROUND,monsterId:arden?'arden':repeat?Object.keys(book.plan.enemies).at(-1):q.target}]:j.hunt.slots;
  for(let i=0;i<slots.length;i++)cooldown[i]=Math.max(0,cooldown[i]-dt);
  if(repeat)cooldown[0]=Math.max(cooldown[0],respawnLeft(map.storyId,rematchSeconds));
  if((wait-=dt)>0)return;
  // More than 32 positions cannot be tracked in a JS bit mask.
  occupied.fill(0);
  for(const m of mobs)if(m.road)occupied[m.lane]=1;
  const free=i=>cooldown[i]<=1e-7&&!occupied[i]&&
   (boss||!rangeArt[j.key]||Math.abs(slots[i].x-p.x)>=116||Math.abs(slots[i].y-p.y)>=88);
  if(map.harvest&&!boss){
   for(let lane=0;lane<slots.length;lane++)if(free(lane)){
    const site=slots[lane];
    if(Math.abs(site.x-p.x)<112&&Math.abs(site.y-p.y)<90){cooldown[lane]=.5;continue}
    spawnLane(lane);
   }
   return;
  }
  let lane=combat?slots.findIndex((s,i)=>s.monsterId===q.target&&free(i)):-1;
  if(lane<0)lane=slots.findIndex((s,i)=>free(i));
  if(lane<0)return;
  spawnLane(lane);wait=.13;
  function spawnLane(lane){
   const {x,y,monsterId}=slots[lane];
   const species=slots[lane].species??Object.keys(book.plan.enemies).indexOf(monsterId);
   const level=slots[lane].level??(arden||repeat?map.min:boss?q.level:map.min+species%3);
   const stats=boss?encounter(level,true,book.part):fieldStats(level,j,species);
   const xp=repeat?0:LeafJobChapters.eligible?.(j.key)?roadXP(level,boss,false):map.harvest?harvestXP(level,boss):killXP(book,boss,level,combat&&monsterId===q.target);
   mobs.push(Object.assign(spawn(x,y),{road:true,lane,storyMob:true,source:j.key,roadMap:map.storyId,roadSlot:activeCharacterSlot,monsterId,roadBoss:boss,roadRematch:repeat,
    species,name:slots[lane].name||book.plan.enemies[monsterId],level,...stats,maxHP:stats.hp,xp,pulse:2.5}));
   if(map.harvest)LeafHarvestCombat.setup(mobs.at(-1));
   if(map.storyId==='ag_keep'&&boss)window.LeafArdenFX?.start(mobs.at(-1));
   if(boss)window.LeafPerfect?.start(mobs.at(-1));
  }
 }
 function killed(m){
  const api=LeafJobChapters.active(),q=objective(),j=current().journey;
  if(!j||!eligibleHunter(books.get(j.key),current())||p.hp<=0||!m.road||m.paid||m.alive!==false||!mobs.includes(m)||m.source!==j.key||m.roadMap!==current().storyId||m.roadSlot!==activeCharacterSlot||menuOpen||Story.paused||window.leafLoading)return;
  // Free hunting still pays when there is no active chapter to record a quest kill.
  // A mixed pack can outlive its objective. Extra kills in the same hit still
  // earn ordinary drops without advancing or paying the completed objective twice.
  const target=q?.map===current().storyId&&q.kind==='kill'&&(q.target==='*'||q.target===m.monsterId)&&count()<q.total;
  if(m.roadRematch){
   const book=books.get(j.key);
   if(j.i!==6||!m.roadBoss||!rematch(book)||m.monsterId!==Object.keys(book.plan.enemies).at(-1))return;
  }else if(target){
   if(!api?.record(activeCharacterSlot,q.id,{kind:'kill',mob:m}))return;
  }else if(m.roadBoss&&m.monsterId==='arden'&&j.key==='ashgate'&&j.i===6){
   if(!window.LeafHarvest?.boss())return;
  }else if(!j.hunt||j.hunt.slots[m.lane]?.monsterId!==m.monsterId)return;
  if(m.harvest){
   if(m.ardenFX)LeafArdenFX.fall(m);
   else m.fallTime=m.death=m.roadBoss?1.35:.64;
   m.knock=0;
   if(m.roadBoss)ardenCleared=true;
  }
  if(m.roadBoss)victory={perfect:window.LeafPerfect?.finish(m),owner:p,map:current(),roster:mobs,x:m.x,y:m.y,name:m.name,age:0};
  m.paid=true;cooldown[m.lane]=respawnDelay(m,j,target);
  noteMonster(m,true);
  if(m.roadRematch)rememberRespawn(current().storyId,cooldown[m.lane]);
  p.kills=(p.kills||0)+1;
  if(!m.roadRematch){
   m.xp=LeafJobChapters.eligible?.(j.key)?roadXP(m.level,m.roadBoss):m.harvest?harvestXP(m.level,m.roadBoss,true):(!m.roadBoss&&m.level===p.level?window.LeafChapter?.fieldXP?.(m.level):undefined)??killXP(books.get(j.key),m.roadBoss,m.level,target);
   gainXP(m.xp);
  }
  const first=window.LeafFirstJob?.roll(p,activeCharacterSlot,current(),m);
  Story.scatter(m,{coins:roadCoins(j.part,m.roadBoss,m.roadRematch,m.roadMap),first});
  save();hud();
  if(m.harvest&&!m.roadRematch)LeafHarvestMaps.defeated(m);
  if(target&&count()===q.total){
   const trek=window.LeafTrek?.field?.(),action=trek?.tip||LeafJobChapters.fieldAction?.(q);
   const key=Story.control('talk');
   msg('목표 달성 · '+(action?(trek?'':'바닥에서 ')+key+' · '+action:key+' 키로 대화하세요.'));
  }
 }
 // Times are in simulation seconds. All positions are world coordinates.
 // A cast owns its locked targets, so death, travel and rematches cannot leak hazards.
 const bossColors=[
  '#ffc368','#ff8459','#9eeaff','#ffe9a0','#67fbe8','#cd9fff','#ffcde1','#bafaff',
  '#d4ff93','#6cdffa','#fff4d1','#b4acff','#ffbc74','#69faff','#ff704a','#ffda8f'
 ];
 // Each entry contains a title, an actionable cue, and a score of timed hit regions.
 const techniques=[
  // 그라모르
  [
   ['광맥 연쇄','균열을 따라 두 번 점프',({line})=>{line(1,[-2,-1,0,1,2],148,.15,84);line(2.4,[2,1,0,-1,-2],148,.15,84)}],
   ['종유석 낙하','표식이 멈추면 옆으로',({mark})=>{mark(1.2,90);mark(2.45,108)}],
   ['암반 융기','두 바위 사이로',({gate,shock})=>{gate(1.35,158,112);shock(2.35,0,490)}]
  ],
  // 아르덴
  [
   ['성문 압착','중앙에 머물기',({gate})=>{gate(1,0,235);gate(1.65,0,105)}],
   ['사슬 견인','되돌아오는 사슬 점프',({wave})=>{wave(.95,1,-360,360);wave(2.08,1,360,-360)}],
   ['철창 교대','열리는 쪽으로 이동',({gate})=>{gate(1.4,130,126);gate(2.85,-130,126)}]
  ],
  // 베른
  [
   ['동결 영장','발자국에서 벗어나기',({mark})=>{mark(1,65);mark(1.78,65);mark(2.56,65)}],
   ['서리 심문','땅에 있다가 점프',({sky,shock})=>{sky(1);sky(1.46);shock(2.14,0,2200)}],
   ['빙결 철책','기둥 사이로 한 칸씩',({comb})=>{comb(1.2,0,300,74);comb(2.45,150,300,74);comb(3.7,0,300,74)}]
  ],
  // 볼트
  [
   ['방패 돌격','방패가 닿기 전에 점프',({wave})=>wave(.96,1.5,-500,630,65)],
   ['창벽 전진','빈틈을 따라 걷기',({gate})=>{gate(1.1,-110,108);gate(1.95,32,108);gate(2.8,174,108)}],
   ['성루 포위','협공을 넘고 중앙 이탈',({wave,pillar})=>{wave(.96,1.32,-480,480);wave(.96,1.32,480,-480);pillar(2.86,0,132)}]
  ],
  // 네레
  [
   ['기억의 물거울','처음 선 자리 피하기',({pillar})=>{pillar(1.12,0,104);pillar(1.95,0,104)}],
   ['역류','양쪽 물결을 한 번에 점프',({wave})=>{wave(1,1.35,-400,400);wave(1,1.35,400,-400)}],
   ['수면 뒤집기','점프 후 착지 유지',({shock,sky})=>{shock(1,0,2200);sky(2.06);sky(2.43)}]
  ],
  // 베스퍼
  [
   ['먹물 마침표','번지는 먹물 밖으로',({pillar})=>{pillar(1,0,54);pillar(1.45,0,132);pillar(1.9,0,212)}],
   ['행간 삭제','글줄 사이에 서기',({comb})=>{comb(1.25,0,346,102);comb(2.62,173,346,102)}],
   ['되쓰기','첫 낙인 위치를 기억하기',({pillar,mark})=>{pillar(1.15,0,82);mark(2.35,92);pillar(3.55,0,134)}]
  ],
  // 모르
  [
   ['책등 봉합','바늘이 닫히면 점프',({shock})=>{for(let k=0;k<4;k++)for(const d of [-1,1])shock(1+k*.2,d*(460-140*k),82)}],
   ['천공의 열','한 칸씩 옆으로',({comb})=>{for(let k=0;k<4;k++)comb(1.1+k*.84,100*k,300,76)}],
   ['절단선','세로선 피한 뒤 점프',({comb,wave})=>{comb(1.1,0,400,95);wave(1.82,1.35,540,-540,58)}]
  ],
  // 아리아
  [
   ['들숨과 날숨','착지 후 두 번째 박에 점프',({sky,shock})=>{sky(.98);shock(1.74,0,2200);sky(2.7)}],
   ['불협화음','짧게 두 번 점프',({shock})=>{for(const t of [1,1.25,2.35,2.6])shock(t,0,2200)}],
   ['마지막 합창','빛나는 틈에서 점프',({gate,shock})=>{gate(1.32,142,108);gate(2.22,142,108);shock(2.22,0,2200)}]
  ],
  // 엘룬
  [
   ['가지 뻗기','양옆으로 번지는 뿔 넘기',({shock})=>{shock(1,0,90);for(let k=1;k<=4;k++)for(const d of [-1,1])shock(1+k*.19,d*k*155,82)}],
   ['흰뿔 도약','착지 지점을 벗어나기',({mark,shock})=>{mark(1.28,115);shock(2.12,-265,175);shock(2.12,265,175)}],
   ['숲의 품','가운데 피신 후 옆으로',({gate,pillar})=>{gate(1,0,128);pillar(2.36,0,155)}]
  ],
  // 가락
  [
   ['투망','그물 표식에서 이동',({mark})=>mark(1.55,142)],
   ['수몰 새장','우리 안에서 물결 점프',({gate,wave})=>{gate(1,0,160);gate(1.85,0,160);wave(1.15,1.4,-420,420)}],
   ['날갯짓 금지','낮게 걸어 빈 칸으로',({sky,comb})=>{sky(1);comb(1.5,0,360,92);sky(1.5);comb(2.8,180,360,92);sky(2.8)}]
  ],
  // 라크
  [
   ['소금비','떨어지는 결정 사이로',({pillar})=>{for(let k=-3;k<=3;k++)pillar(1.05+(k+3)*.16,k*170,54)}],
   ['낙찰 표식','큰 표식 다음 작은 표식',({mark})=>{mark(1.4,126);mark(2.22,54);mark(3.04,54)}],
   ['유리 폭풍','깃털을 넘고 발밑 피하기',({wave,mark})=>{wave(1,1.2,450,-450);mark(2.86,100);wave(3.45,1.2,-450,450)}]
  ],
  // 칼루
  [
   ['함포 일제사격','먼저 터진 쪽으로',({pillar})=>{pillar(1.18,0,120);for(const d of [-1,1])pillar(2.18,d*245,126)}],
   ['달빛 조준','조준선 고정 후 이동',({mark,sky})=>{mark(1.55,114);sky(1.55);mark(2.96,114);sky(2.96)}],
   ['검은 돛 횡단','낮은 파도 두 번 넘기',({wave,sky})=>{wave(.94,1.1,-470,470);sky(2.18);wave(2.38,1.1,470,-470)}]
  ],
  // 무간
  [
   ['메아리 쌍권','두 박자에 맞춰 점프',({shock})=>{shock(1,0,315);shock(2.16,0,500)}],
   ['잔상 돌파','첫 주먹 넘고 표식 이탈',({wave,mark})=>{wave(.98,1,-400,400);mark(2.75,88)}],
   ['무간 삼단','낮게 • 점프 • 옆으로',({sky,shock,mark})=>{sky(1);shock(1.86,0,2200);mark(3.18,98)}]
  ],
  // 해진
  [
   ['밀려오는 장단','같은 방향 두 파도 점프',({wave})=>{wave(.94,1.28,-420,420);wave(2.22,1.28,-420,420)}],
   ['역박','느린 박 뒤 빠른 두 박 점프',({shock})=>{for(const t of [1,2.54,2.8])shock(t,0,2200)}],
   ['썰물의 틈','틈을 따라 이동 후 점프',({gate,shock})=>{gate(1.24,-134,122);gate(2.52,76,115);shock(3.32,0,2200)}]
  ],
  // 강철
  [
   ['연소 난타','같은 방향으로 계속 이동',({mark})=>{for(let k=0;k<5;k++)mark(1+k*.55,62)}],
   ['화로 폭주','불기둥 두 개 사이에서 점프',({pillar,shock})=>{for(const d of [-1,1])pillar(1.2,d*238,128);shock(1.2,0,2200);shock(2.38,0,2200)}],
   ['결승의 일격','바깥쪽에서 안쪽으로',({pillar,gate})=>{pillar(1.45,0,184);gate(2.92,0,82)}]
  ],
  // 태산
  [
   ['산을 가르는 손','손날을 피해 두 번 방향 전환',({gate})=>{gate(1.38,-145,105);gate(2.72,130,105);gate(4.06,-145,105)}],
   ['천지 반전','점프 • 착지 • 점프',({shock,sky})=>{shock(1,0,2200);sky(2.04);shock(2.86,0,2200)}],
   ['대지의 심장','양손을 넘고 낙인 피한 뒤 점프',({wave,mark,shock})=>{for(const d of [-1,1])wave(.96,1.28,d*465,-d*465);mark(3,116);shock(4.15,0,2200)}]
  ]
 ];
 // Different eight-cast cycles keep each enraged boss readable on rematches.
 const enrageOrders=['20101020', '20102010', '20102121', '20120201', '20121021', '20201021', '20202121', '20210201', '20212101', '21010201', '21012021', '21020120', '21021010', '21021210', '21201201', '21202101'];
 function prepareCast(m,j,last){
  const id=j.style*4+j.part,late=!!last?.late||m.hp<=m.maxHP*.5;
  // Enter phase two only between casts. Never retarget a visible warning.
  if(m.ardenFX&&late&&!last?.late)LeafArdenFX.phase(m);
  const turn=last&&last.late===late?last.turn+1:last?.slot===2?1:0;
  const order=late?enrageOrders[id]:"012";
  const slot=Number(order[turn%order.length]);
  const [title,hint,write]=techniques[id][slot];
  const cast={id,slot,title,hint,late,turn,t:0,end:0,events:[]};
  const width=current().width,x=p.x,dir=x<width/2?1:-1;
  function add(at,center,r,kind,travel=0,duration=0,track=false){
   const lead=track?Math.min(at,1.35):Math.min(at,1.05);
   cast.events.push({at,center,r,kind,travel,duration,lead,lock:track?at-.76:0});
   cast.end=Math.max(cast.end,at+duration);
  }
  const shock=(t,dx,r)=>add(t,x+dir*dx,r,'ground');
  const pillar=(t,dx,r)=>add(t,x+dir*dx,r,'column');
  const gate=(t,dx,r)=>{
   const safe=Math.min(width-145,Math.max(145,Math.min(width-185,Math.max(185,x))+dir*dx));
   add(t,safe,r,'gap');
  };
  const comb=(t,dx,step,r)=>{
   for(let at=(x+dir*dx)%step;at<=width+r;at+=step)add(t,at,r,'column');
  };
  const line=(t,steps,step,delay,r)=>steps.forEach((n,k)=>shock(t+k*delay,n*step,r));
  const wave=(at,d,a,b,r=42)=>add(at,x+dir*a,r,'wave',dir*(b-a),d);
  write({shock,pillar,gate,comb,line,wave,sky:t=>add(t,width/2,width,'sky'),mark:(t,r)=>add(t,x,r,'column',0,0,true)});
  if(current().storyId==='ag_keep'&&late){
   if(slot===1)wave(3.51,.81,-330,350,52);
   else if(slot===2)gate(4.18,90,117);
   else shock(2.67,0,430);
  }
  cast.events.sort((a,b)=>a.at-b.at);
  cast.end+=(late ? .82 : 1.32)-j.part*.07;
  return cast;
 }
 function advanceCast(m,dt,j){
  const c=m.duel,prev=c.t;
  c.t+=dt;
  let hit=false;
  for(const e of c.events){
   if(c.t<e.at-e.lead||prev>=e.at+e.duration)continue;
   if(prev<e.lock)e.center=p.x;
   if(!e.warned){e.warned=true;cue(m,4)}
   if(c.t<e.at)continue;
   if(!e.fired){e.fired=true;cue(m,5)}
   if(e.spent||immune>0)continue;
   const altitude=GROUND-p.y;
   if(e.kind==='sky'?altitude<56:(e.kind==='ground'||e.kind==='wave')&&altitude>=56)continue;
   // Sweep the moving front over this frame, including its final partial step.
   const a=e.center+(e.duration?e.travel*Math.max(0,(prev-e.at)/e.duration):0);
   const b=e.center+(e.duration?e.travel*Math.min(1,(c.t-e.at)/e.duration):0);
   const inside=p.x>=Math.min(a,b)-e.r&&p.x<=Math.max(a,b)+e.r;
   if(e.kind==='gap'?!inside:inside){e.spent=true;hit=true}
  }
  if(c.t>=.2)m.last=null;
  if(c.t>=c.end)m.duel=prepareCast(m,j,c);
  return hit;
 }
 function drawSeal(g,m){
  const c=m.duel,next=c.events.find(e=>c.t<e.at);
  if(!next)return;
  const charge=Math.max(0,1-(next.at-c.t)/next.lead);
  const n=4+c.id%4,rad=124-42*charge;
  g.save();g.translate(m.x,m.y-72);
  g.rotate(c.t*(c.late?-1.6:1)*(1+c.slot*.4));
  g.strokeStyle=bossColors[c.id];g.fillStyle=g.strokeStyle;
  g.lineWidth=c.late?4:2;g.globalAlpha=.4+.55*charge;
  g.beginPath();g.arc(0,0,rad,-Math.PI/2,charge*Math.PI*2-Math.PI/2);g.stroke();
  for(let i=0;i<n;i++){
   g.rotate(2*Math.PI/n);
   g.save();g.translate(0,-rad);
   if(c.id<4){
    g.fillRect(-4,-18,8,27);g.fillRect(-11,-1,22,4);
   }else if(c.id<8){
    g.rotate(c.t*3);g.strokeRect(-9,-9,18,18);g.fillRect(-3,-3,6,6);
   }else if(c.id<12){
    for(let k=-2;k<=2;k++)g.fillRect(k*4,Math.abs(k)*6-15,4,14);
   }else{
    g.beginPath();g.arc(0,0,8+charge*6,0,Math.PI*2);g.stroke();g.fillRect(-4,-4,8,8);
   }
   g.restore();
  }
  g.restore();
 }
 const castPosition=(e,u)=>e.center+(e.duration?e.travel*Math.min(1,Math.max(0,u/e.duration)):0);
 function combatCues(emit){
  if(current()?.journey?.i!==6)return;
  for(const m of mobs)if(m.roadBoss&&m.alive){
   const c=m.duel;
   if(c)for(const e of c.events){
    const u=c.t-e.at;
    if(u < -e.lead||u-e.duration>.2)continue;
    const x=castPosition(e,u),y=e.kind==='sky'?GROUND-56:GROUND;
    if(e.kind==='gap'){
     const l=x-e.r,r=x+e.r,w=current().width;
     if(l>0)emit(l/2,y,l/2,56);
     if(r<w)emit((w+r)/2,y,(w-r)/2,56);
    }else emit(x,y,e.r,56);
   }
   const zones=m.zones||(m.last&&c&&c.t<.2?m.last:[]);
   for(const x of zones)emit(x,574,m.radius,56);
   emit(m.x,m.y,98,182);
  }
 }
 function drawCast(g,c){
  const hue=bossColors[c.id],world=current().width;
  g.save();
  const t=c.t;
  // Draw later beats first so that the nearest deadline stays legible.
  for(let i=c.events.length-1;i>=0;i--){
   const e=c.events[i],u=t-e.at,after=u-e.duration;
   if(u < -e.lead||after>.2)continue;
   const active=u>=0,lock=t<e.lock;
   const progress=Math.max(0,Math.min(1,1+u/e.lead));
   const x=castPosition(e,u);
   const sky=e.kind==='sky',low=e.kind==='ground'||e.kind==='wave';
   const y=sky?GROUND-56:GROUND,top=low?GROUND-56:0;
   const ink=active?hue:lock?'#ffbe49':'#ff564f';
   const fade=1-Math.max(0,after)*5;
   function danger(left,right){
    const l=Math.max(0,cam,left),r=Math.min(cam+W,world,right);
    if(l>=r)return;
    g.fillStyle=ink;g.globalAlpha=fade*(active ? .32 : .07+.12*progress);
    g.fillRect(l,top,r-l,y-top);
    g.globalAlpha=fade;g.fillRect(l,y-6,r-l,6);
    if(sky||low){
     // Mark the exact 56px altitude boundary used by the damage checks.
     g.fillRect(l,sky?y-2:top,r-l,2);
     if(!active){
      g.globalAlpha=.75*fade;g.fillStyle='#fff8da';
      for(let k=Math.ceil(l/36)*36;k<r;k+=36)g.fillRect(k,sky?y-4:top,Math.min(15,r-k),3);
     }
    }
    if(!low&&!sky)for(const edge of [left,right])if(edge>=l&&edge<=r)g.fillRect(edge-1,top,2,y-top);
    // A shrinking white bar and chevrons show time and the direction of travel.
    const middle=(l+r)/2;
    g.fillStyle='#fff8da';g.fillRect(middle-(r-l)*(1-progress)/2,y-10,(r-l)*(1-progress),3);
    for(let k=l+14;k<r-6;k+=40){
     g.fillRect(k-5,y-21,12,3);g.fillRect(k-2,y-18,6,3);
    }
    if(c.id===1&&current().harvest)LeafHarvestCombat.warning(g,c,e,x,l,r,progress,active);
    if(!active)return;
    g.fillStyle=hue;
    for(let k=l+8;k<r;k+=26){
     const h=Math.min(y-top,23+Math.abs(Math.sin(k*.079+c.id))*104);
     g.save();g.translate(k,y-6);
     // The bounded damage region has a distinct motif per chapter.
     const variant=c.id%4,beat=Math.sin(k*.06+t*7+variant);
     if(variant===1){g.globalAlpha*=.78;g.rotate(.13*beat)}
     if(variant===2){g.fillStyle='#fff5d9';g.fillRect(-2,-Math.min(y-top,h+10),4,7);g.fillStyle=hue}
     if(variant===3){g.strokeStyle=hue;g.lineWidth=2;g.strokeRect(-10,-h*.65,20,Math.max(1,h*.65))}
     if(c.id<4){
      g.fillRect(-7,-h,14,h);g.fillRect(-4,-h-6,8,6);
     }else if(c.id<8){
      g.translate(0,-h*.65);g.rotate(Math.PI*.25+t*4);
      g.strokeStyle=hue;g.lineWidth=3;g.strokeRect(-11,-11,22,22);g.fillRect(-4,-4,8,8);
     }else if(c.id<12){
      g.rotate(.15);g.fillRect(-2,-h,4,h);g.fillRect(-5,-h,10,12);
     }else{
      g.fillRect(-8,-h*.68,16,h*.68);g.fillRect(-4,-h,8,h*.4);
      g.fillStyle='#fff9bc';g.fillRect(-2,-h*.42,4,h*.42);g.fillStyle=hue;
     }
     g.restore();
    }
   }
   if(e.kind==='gap'){
    danger(0,x-e.r);danger(x+e.r,world);
    g.globalAlpha=.92*fade;g.fillStyle='#79ffd7';g.fillRect(x-e.r,GROUND-6,e.r*2,6);
    tag(g,x,GROUND-82,'통로','#79ffd7');
   }else danger(x-e.r,x+e.r);
   if(e.kind==='wave'&&!active){
    const dir=Math.sign(e.travel);
    g.globalAlpha=.8;g.fillStyle=hue;
    for(let d=10;d<Math.abs(e.travel);d+=52){
     const pos=x+dir*d;
     if(pos<cam||pos>cam+W)continue;
     for(let k=-2;k<=2;k++)g.fillRect(pos-Math.abs(k)*dir*4,GROUND-39+k*4,5,4);
    }
   }
   if(!active&&e.kind==='column'&&x>=cam-24&&x<cam+W+24){
    g.globalAlpha=1;g.strokeStyle=ink;g.lineWidth=3;
    g.beginPath();g.arc(x,GROUND-128,17,0,Math.PI*2*progress);g.stroke();
    g.fillStyle=ink;g.fillRect(x-8,GROUND-130,16,4);g.fillRect(x-2,GROUND-136,4,16);
    if(lock)tag(g,x,GROUND-164,'추적 중','#ffcd69');
   }
  }
  g.globalAlpha=1;
  if(t<=c.end-(c.late ? .82 : 1.32)+.46){
   const next=c.events.find(e=>t<=e.at+e.duration);
   tag(g,cam+W/2,174,(c.late?'◆ 2단계  ':'')+c.title+'  ·  '+c.hint,hue);
   if(next){
    const f=Math.max(0,Math.min(1,(next.at-t)/next.lead));
    g.fillStyle='#151029';g.fillRect(cam+W/2-122,190,244,7);
    g.fillStyle=hue;g.fillRect(cam+W/2-120,192,240*(1-f),3);
   }
  }
  g.restore();
 }
 function strike(m,dt){
  if(!m.alive||Story.paused||window.leafLoading||typeof menuOpen!=='undefined'&&menuOpen)return false;
  if(m.duel)return advanceCast(m,dt,current().journey);
  m.pulse-=dt;
  if(m.pulse<.95&&!m.zones){
   const {part,style}=current().journey,center=p.x;
   const patterns=[[0],[-230,0,230],[-370,-120,120,370],[-470,-235,0,235,470]];
   cue(m,4);
   m.radius=75+style*8;m.zones=patterns[(style+part)%4].map(dx=>center+dx);
  }
  if(m.pulse>0)return false;
  const hit=immune<=0&&Math.abs(p.y-GROUND)<56&&m.zones.some(x=>Math.abs(x-p.x)<=m.radius);
  cue(m,5);m.last=m.zones;m.zones=null;
  m.duel=prepareCast(m,current().journey);return hit;
 }
 // Accent colors for the boss warnings, quest markers and bestiary.
 const palette=[
  ['#332234','#784544','#c97647','#ffca74','#ffe9af'],['#131930','#21466d','#358eae','#6be5ea','#ddfcff'],
  ['#182938','#22514c','#59824a','#c6dc62','#fff4b9'],['#351b31','#792f40','#bd4838','#ff8c50','#ffdf8b']
 ];
 // Location order is fixed by the dialogue plan, not by the artwork. Each
 // digit selects a half-sheet. Every active destination has its own vista.
 // Last two columns are the seven footway materials and near scenery layers.
 const rangeArt={
  pinewatch:   ['012435','tmtrhmg','1001100'],
  reedveil:    ['012435','vmbvtrk','2026125'],
  saltflight:  ['012345','cpckvpa','6663637'],
  nightpine:   ['012345','vpkcgkv','6778066'],
  stillwater:  ['021345','pcctppa','3733553'],
  wordfall:    ['012435','atrcppp','4034353'],
  unbound:     ['024315','aahavca','3484444'],
  vowelspring: ['021435','fyspfcp','5055355'],
  emberstep:   ['023145','qhqrbpg','8080088'],
  tidebreak:   ['012435','qkvbvgk','8760687'],
  cinderpit:   ['024135','jjqjajk','8888838'],
  openhand:    ['024315','qhsqrbk','8278888'],
  dawnwall:    ['021435','gygbjgg','3001383']
 };
 const districtsInAtlas=Object.keys(rangeArt);
 // Five individual finds followed by a cluster of three per chapter.
 const cluesByChapter=['stillwater','wordfall','unbound','vowelspring','pinewatch','reedveil','saltflight','nightpine','emberstep','tidebreak','cinderpit','openhand','dawnwall'];
 function clue(g,j,x,t,n,total,done,copy=false,side=false){
  const art=scenery(j),atlas=side?art.prop:copy?art.copy:art.clues;
  if(!atlas?.naturalWidth)return;
  const c=side?art.cell:copy?8:art.first+(total===3?4+n:j.i-1);
  const h=copy?71:total===3?78:66;
  g.save();g.translate(x,566);
  g.fillStyle='#11121c77';g.beginPath();g.ellipse(0,6,27,5,0,0,Math.PI*2);g.fill();
  if(done)g.globalAlpha=.4;
  else{
   const shine=g.createRadialGradient(0,-22,0,0,-22,50);
   shine.addColorStop(0,copy||side?'#8adfffbc':'#ffed9cb5');shine.addColorStop(1,'#ffda7e00');
   g.fillStyle=shine;g.fillRect(-50,-72,100,100);
   for(let i=0;i<3;i++){
    const s=(t*.43+i/3)%1,y=-Math.round(72*s),xx=Math.round(28*Math.sin(n+i*2.2+2*s));
    g.fillStyle=copy||side?'#bcf9ff':'#fff7bf';g.globalAlpha=Math.sin(s*Math.PI);
    g.fillRect(xx-3,y,8,2);g.fillRect(xx,y-3,2,8);
   }
   g.globalAlpha=1;
  }
  g.drawImage(atlas,c%4*104,Math.floor(c/4)*104,104,104,-Math.floor(h/2),10-h,h,h);
  g.restore();
 }
 // The retired chapter ids can still be referenced by old save previews.
 // Their live replacement maps use the Harvest and Caldeon renderers.
 const archives={
  stonewind:['boriyeoul','goatRidge','ag_road','ag_under','ag_lock','ag_span','ag_keep'],
  ashgate:['ashgate','ag_road','ag_wall','ag_lock','ag_under','ag_span','ag_keep'],
  frostkeep:['ag_wall','ag_road','ag_span','ag_under','ashgate','ag_lock','ag_keep']
 };
 // Material: job, sheet, floor contact, ledge contact, horizontal insets.
 // Only source pixels are used. The decorative tufts sit above the contact.
 const footways={
  h:['archer','heart',38,53,6,7],m:['archer','moss',37,56,5,11],
  r:['archer','ravine',40,47,6,6],t:['archer','trail',38,46,5,7],
  a:['mage','alley',7,9,4,7],c:['mage','canal',7,10,5,7],
  p:['mage','plaza',8,10,4,6],s:['mage','vault',8,10,5,6],
  j:['warrior','citadel',10,11,8,25],g:['warrior','gate',21,20,6,22],
  y:['warrior','yard',43,10,6,10],b:['fighter','bamboo',39,12,14,12],
  q:['fighter','court',22,12,14,28],k:['fighter','peak',25,23,15,20],
  f:['water','courtyard',16,13,8,10],v:['water','village',7,14,7,9]
 };
 const bankBounds=[[12,280],[350,618],[694,968],[2,298],[412,616],[687,954],[139,328],[376,610],[655,927]];
 const fieldProps={
  vowelspring:{1:[2,4],2:[1,9],3:[3,13],5:[2,9]},
  nightpine:{1:[2,10],2:[2,8],4:[4,5],5:[4,9]},
  openhand:{1:[6,12],2:[4,3],4:[4,7],5:[3,12]}
 };
 const scenes=new Map();
 function scenery(j){
  const uid=j.key+'-'+j.i;
  if(scenes.has(uid)){
   const art=scenes.get(uid);
   if(art!==lastScene){scenes.delete(uid);scenes.set(uid,art);lastScene=art}
   return art;
  }
  const page=rangeArt[j.key],i=j.district?0:j.i,n=districtsInAtlas.indexOf(j.key);
  const index=i===6?n:+page?.[0][i],bank=+(page||rangeArt.dawnwall)[2][i];
  const root='assets/story/ranges/',name=i===6?'boss'+(n>>1):j.key+['','-story','-wild'][index>>1];
  const texture=path=>{
   const src=path+'.webp';
   for(const other of scenes.values())for(const img of other.images)if(img.srcKey===src)return img;
   const img=new Image();img.decoding='async';img.srcKey=src;img.src=src;return img;
  };
  const mat=footways[(page||rangeArt.dawnwall)[1][i]],dir='assets/'+mat[0]+'-fields/'+mat[1]+'/';
  const vista=texture(page?root+name:'assets/story/harvest/'+archives[j.key][i]);
  const near=texture(root+'banks'+Math.floor(bank/3)),floor=texture(dir+'floor');
  const ledge=j.hunt?texture(dir+(mat[0]==='mage'?'ledge1':mat[0]==='water'?'ledge':'ledge2')):null;
  const clueRow=cluesByChapter.indexOf(j.key);
  const clues=clueRow>=0&&i>0&&i<6?texture(root+'clues'+(clueRow>>1)):null;
  const copy=j.story&&clues?(clueRow===12?clues:texture(root+'clues6')):null;
  const images=[...new Set([vista,near,floor,ledge,clues,copy].filter(Boolean))];
  const prop=fieldProps[j.key]?.[i];
  const extra=prop&&texture(root+'clues'+prop[0]);
  if(extra&&!images.includes(extra))images.push(extra);
  const art={images,vista,near,bank,mat,floor,ledge,clues,copy,prop:extra,cell:prop?.[1],first:(clueRow&1)*8,
   top:page?(index%2?521:7):120,offset:47*i+179*(n+1)};
  if(scenes.size>=3)scenes.delete(scenes.keys().next().value);
  scenes.set(uid,art);return lastScene=art;
 }
 let lastScene;
 // Mirroring the *interior* at a tile boundary makes adjacent pixels
 // coincide. The two distinct ends of a platform are each drawn once.
 function band(g,img,sx,sy,sw,sh,x,y,w,h,flip){
  if(flip){
   g.save();g.translate(x+w,y);g.scale(-1,1);
   g.drawImage(img,sx,sy,sw,sh,0,0,w,h);g.restore();
  }else g.drawImage(img,sx,sy,sw,sh,x,y,w,h);
 }
 function panorama(g,map,art,view,w,lift){
  const {vista,top}=art;
  if(!(vista.naturalWidth>=w&&vista.naturalHeight>=top+497))return;
  const sx=Math.round(Math.min(1,Math.max(0,view/Math.max(1,map.width-w)))*(vista.naturalWidth-w));
  const sy=top+Math.max(0,6-Math.round(lift*.06)),h=491;
  g.drawImage(vista,sx,sy,w,h,0,0,w,h);
  // A dim reflection below the distant horizon is visible through pier rails.
  g.save();g.translate(0,720);g.scale(1,-1);
  g.drawImage(vista,sx,sy+h-229,w,229,0,0,w,229);g.restore();
  const mist=g.createLinearGradient(0,0,0,640);
  mist.addColorStop(0,'#121a3112');mist.addColorStop(.57,'#11182b0a');
  mist.addColorStop(.76,'#13203350');mist.addColorStop(.86,'#11172fc2');mist.addColorStop(1,'#101625');
  g.fillStyle=mist;g.fillRect(0,0,w,720);
 }
 function detail(g,map,view,w,lift){
  const {near,bank,offset}=scenery(map.journey);
  if(!(near.naturalWidth>64&&near.naturalHeight>=928))return;
  const [top,base]=bankBounds[bank],sh=base-top,sw=near.naturalWidth-24;
  const scale=[.63,.62,.67,.59,.59,.65,.76,.68,.68][bank];
  const width=Math.round(sw*scale),height=Math.round(sh*scale);
  const x=Math.floor(view*.55)+offset,bottom=585+Math.round(lift*.21);
  for(let k=Math.floor(x/width);k*width<x+w;k++)
   band(g,near,12,top,sw,sh,k*width-x,bottom-height,width,height,k%2);
  const shade=g.createLinearGradient(0,bottom-height,0,bottom);
  shade.addColorStop(0,'#080d2000');shade.addColorStop(1,map.journey.i===6?'#0c092775':'#0a153947');
  g.fillStyle=shade;g.fillRect(0,bottom-height,w,height);
 }
 function pavement(g,art,view,w,lift){
  const {floor:img,mat}=art;
  if(!(img.naturalWidth>mat[4]*2&&img.naturalHeight>=mat[2]+20)||lift>=146+mat[2])return;
  const inset=mat[4],width=img.naturalWidth-2*inset,h=img.naturalHeight,top=574-mat[2];
  g.fillStyle='#0f1422';g.fillRect(view,574,w,146);
  for(let k=Math.floor(view/width);k*width<view+w;k++)
   band(g,img,inset,0,width,h,k*width,top,width,h,k%2);
  const shade=g.createLinearGradient(0,587,0,Math.min(725,top+h-4));
  shade.addColorStop(0,'#10132400');shade.addColorStop(.36,'#11162a20');shade.addColorStop(1,'#0f1422');
  g.fillStyle=shade;g.fillRect(view,587,w,133);
 }
 function bridge(g,art,b,view,w){
  const {ledge:img,mat}=art;
  if(!(img?.naturalWidth>2*mat[5]+40&&img.naturalHeight>mat[3]&&b.w>20)||b.x>=view+w||b.x+b.w<=view)return;
  const inset=mat[5],sw=img.naturalWidth-2*inset,sh=img.naturalHeight;
  const x=Math.round(b.x),width=Math.round(b.w),scale=Math.min(1,width/sw,79/sh);
  const height=Math.round(sh*scale),top=b.y-Math.round(mat[3]*scale);
  const cap=Math.round(sw*.18),edge=Math.round(cap*scale),body=sw-2*cap;
  const middle=width-2*edge,step=Math.max(1,Math.round(body*scale));
  band(g,img,inset,0,cap,sh,x,top,edge,height,false);
  // Odd number of center runs leaves the last cut facing the right cap.
  // Shorten the first and last return together at their shared mirror plane.
  let remaining=middle,px=x+edge;
  while(remaining>step+1){
   const span=Math.min(step,Math.floor((remaining-step+1)/2));
   const source=Math.min(body,Math.max(span,Math.round(span/scale)));
   for(const reverse of [false,true]){
    if(px<view+w&&px+span>view)band(g,img,inset+cap,0,source,sh,px,top,span,height,reverse);
    px+=span;
   }
   remaining-=span*2;
  }
  band(g,img,inset+cap,0,body,sh,px,top,remaining,height,false);
  band(g,img,inset+sw-cap,0,cap,sh,x+width-edge,top,edge,height,false);
 }
 function draw(g,view,w,t,state,lift=0){
  const map=current(),j=map.journey,art=scenery(j);
  g.save();g.imageSmoothingEnabled=false;
  g.fillStyle=palette[j.style][0];g.fillRect(0,0,w,720);
  if(!map.cityDistrict||!LeafCapitalWards.background(g,map,view,w,t,lift)){
   panorama(g,map,art,view,w,lift);
   air(g,j,w,view,t);detail(g,map,view,w,lift);
  }else if(j.district==='market')detail(g,map,view,w,lift);
  g.translate(-view,lift);
  if(map.cityDistrict)LeafCapitalWards.street(g,map,view,w,t);
  if(!map.cityDistrict||!LeafCapitalWards.floor(g,map))pavement(g,art,view,w,lift);
  for(const b of map.platforms)bridge(g,art,b,view,w);
  g.restore();return true;
 }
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
 const tagWidths=new WeakMap(),labelRects=[];
 function tag(g,x,y,label,color='#fff3bd',portal=false){
  g.save();g.textAlign='center';g.font='bold 16px system-ui';
  let widths=tagWidths.get(g);if(!widths){widths=new Map();tagWidths.set(g,widths)}
  let w=widths.get(label);if(w===undefined){if(widths.size>=256)widths.clear();w=g.measureText(label).width+26;widths.set(label,w)}
  if(portal){
   // Keep each line on its original row. Once the gate leaves the frame, let its label go too.
   const left=Story.camera?.left?.()??Math.floor(cam/2)*2,pad=Math.ceil(w/2)+8;
   const anchor=Math.max(left+pad,Math.min(left+W-pad,x));
   if(pad*2>W||Math.abs(anchor-x)>32){g.restore();return 0}
   x=anchor;
  }
  g.fillStyle='#111728dc';g.beginPath();g.roundRect(x-w/2,y-20,w,30,9);g.fill();
  g.fillStyle=color;g.fillText(label,x,y);g.restore();
  return w;
 }
 // Keep the player name readable while passing through another actor.
 function mobLabel(g,m,lift,label,color){
  // The standalone monster-book preview also draws actors without sign().
  if(labelRects.length>=32)labelRects.length=0;
  const y=m.y-lift;
  const overlap=Math.abs(p.x-m.x)<124&&Math.abs(p.y-124-y)<48;
  const top=overlap?Math.min(y,p.y-166):y;
  const hint=pendingGatherTag,half=(tagWidths.get(g)?.get(label)??(16*label.length+26))/2;
  let row=top;
  // Only compare visible labels from this draw. Do not feed screen offsets
  // back into the enemy's position or into the next frame.
  for(let i=0;i<labelRects.length+4;i++){
   let next=row;
   // The direction chevron sits between the hero name and tool prompt.
   if(hint&&Math.abs(m.x-p.x)<half+37&&Math.abs(row-p.y+172)<43)next=Math.min(next,p.y-218);
   if(hint&&Math.abs(hint.x-m.x)<half+180&&Math.abs(row-hint.y)<36)next=Math.min(next,hint.y-38);
   if(Math.abs(p.x-m.x)<124&&Math.abs(row-p.y+124)<40)next=Math.min(next,p.y-166);
   for(const r of labelRects)if(Math.abs(r.x-m.x)<half+r.half+4&&Math.abs(r.y-row)<34)next=Math.min(next,r.y-36);
   if(next===row)break;
   row=next;
  }
  const width=tag(g,m.x,row,label,color);
  labelRects.push({x:m.x,y:row,half:width/2});
 }
 function slime(g,m,t){
  if(m.harvest){
   if(!m.roadBoss&&!m.harvest.shots.length&&!m.harvest.bursts?.length){
    const lift=Story.camera?.lift?.()||0;
    if(m.x<cam-470||m.x>cam+W+470||m.y+lift< -210||m.y+lift>960)return true;
   }
   LeafHarvestCombat.draw(g,m,t);
   impact(g,m);
   if(m.alive&&!m.roadBoss)mobLabel(g,m,m.harvest.def.height+43,'Lv.'+m.level+' '+m.name,'#fff7da');
   return true;
  }
  if(!m.road)return false;
  if(m.x<cam-160||m.x>cam+W+160)return true;
  const map=current(),art=sheet(map.journey,'cast'),boss=m.roadBoss;
  if(!art.naturalWidth)return true;
  const flying=/새$|까마귀|매$|박쥐|나방|벌$|솔개|날개|망령|가오리|해파리|먼지령/.test(m.name)&&!boss;
  const stride=1+(m.species%3)*.12+map.journey.part*.04;
  const phase=t*(m.walking?9:3)*stride+(m.seed||0);
  const ai=m.brain,role=m.roadBoss?'G':roleOf(map.journey,m.species),wind=m.alive&&(ai?.wind||0)>0,run=m.alive&&(ai?.run||0)>0;
  const dy=flying?10+Math.round(5*Math.sin(phase)):m.walking&&!run?Math.round((role==='G'?1:3)*Math.abs(Math.sin(phase))):0;
  const hurt=m.alive&&m.hurt>.17,lunging=m.alive&&m.strikeEnd>t;
  const dir=wind||run?ai.dir:m.facing===1?1:-1;
  flourish(g,m,map.journey,t,phase,lunging,dir,flying);
  const kick=(m.hitDir||0)*Math.min(11,m.recoil||0)*(boss ? .32 : 1);
  const x=Math.round(m.x)+(hurt?Math.sign(Math.sin(t*70))*2+kick:lunging?dir*10*Math.sin((m.strikeEnd-t)*7.85):0);
  const width=boss?166:88,height=boss?146:78;
  g.save();
  if(!m.alive)g.globalAlpha=Math.max(0,Math.min(1,m.death/.36));
  g.fillStyle='#10091c77';g.beginPath();g.ellipse(m.x,m.y,boss?59:29,6,0,0,Math.PI*2);g.fill();
  if(boss&&m.alive){
   if(m.duel)drawSeal(g,m);
   g.save();g.strokeStyle=palette[map.journey.style][3];g.lineWidth=3;g.translate(m.x,m.y-70);g.rotate(t*.48);
   for(let k=0;k<8;k++){g.rotate(Math.PI/4);g.strokeRect(-5,-96,10,15)}g.restore();
  }
  // Sources face left. Both halves of a turn share the same foot anchor.
  g.save();g.translate(x,Math.round(m.y)-dy);g.scale(-dir,1);
  if(!boss&&m.alive)g.globalAlpha*=globalThis.LeafGuild?.workAlpha?.(m,34)??1;
  const swing=Math.sin(phase);
  const windTotal=role==='R'?.72:role==='J'?.46:.56;
  const charge=wind?Math.max(0,1-ai.wind/windTotal):0;
  const crouch=wind?(role==='J'?.15:role==='D'?.10:.04)*charge:0;
  const motion=run?(role==='D'?-.19:role==='J'?-.08:0):wind?.10*charge:lunging?-.14:m.walking?swing*(role==='G'?.032:.058):swing*.012;
  g.rotate(!m.alive?(1-Math.max(0,Math.min(1,m.death/.38)))*.74:hurt?.12:motion);
  g.scale(1+crouch*.55+(!hurt&&run&&role==='D'?.06:0),1-crouch+.022*swing);
  g.imageSmoothingEnabled=true;
  const sx=boss?672:112*m.species,sy=boss?0:72,sw=boss?192:112,sh=boss?172:100;
  // Offset paired foot strips in opposite phases. Keep the torso and outline anchored.
  if(m.walking&&!flying&&m.alive&&!hurt&&!lunging&&!wind&&!run){
   const cut=Math.round(sh*.81),top=height*cut/sh,bottom=boss?3:2;
   g.drawImage(art,sx,sy,sw,cut,-width/2,-height+bottom,width,top);
   for(let i=0;i<2;i++){
    const lift=Math.max(0,(i?1:-1)*swing)*4;
    g.drawImage(art,sx+i*sw/2,sy+cut,sw/2,sh-cut,(i-1)*width/2,-height+top+bottom-.5,width/2,height-top+.5-lift);
   }
  }else g.drawImage(art,sx,sy,sw,sh,-width/2,-height+(boss?3:2),width,height);
  if(hurt){
   g.globalCompositeOperation='lighter';g.globalAlpha*=.42;
   g.drawImage(art,sx,sy,sw,sh,-width/2,-height+(boss?3:2),width,height);
  }
  g.restore();
  impact(g,m);
  if(m.alive){
   const q=objective(),target=q?.map===map.storyId&&q.kind==='kill'&&(q.target==='*'||q.target===m.monsterId);
   const marked=m.cardStacks||m.darkMarks;
   const lift=boss?(marked?192:182):marked?130:m.hp<m.maxHP?112:99;
   mobLabel(g,m,lift,(target?'◆ ':'')+'Lv.'+m.level+' '+m.name,target?'#ffe270':'#e6eff5');
  }
  g.restore();return true;
 }
 // Keep the HUD in screen space, independent of skill camera translations.
 let victory=null;
 function bossBar(g){
  const map=current(),j=map?.journey;
  if(j?.i!==6)return;
  const m=mobs.find(v=>v.roadBoss&&v.alive);
  const clear=!m&&victory?.map===map&&victory.owner===p&&victory.roster===mobs? victory:null;
  if(!m&&!clear)return;
  const color=bossColors[j.style*4+j.part],cx=W/2;
  g.save();g.textAlign='center';g.textBaseline='middle';
  if(clear){
   const t=clear.age;
   g.globalAlpha=Math.max(0,Math.min(1,t*7,(2-t)*3));
   g.fillStyle='#171327ed';g.fillRect(cx-194,92,388,46);
   g.fillStyle=color;g.fillRect(cx-194,92,388,2);g.fillRect(cx-194,136,388,2);
   g.font='bold 19px system-ui';g.fillText(clear.name+(clear.perfect?'  ·  퍼펙트 클리어':'  ·  토벌 완료'),cx,115,366);
   for(let k=0;k<26;k++){
    const a=k*2.4,r=(48+11*(k%5))*Math.min(1,t*2);
    g.fillRect(clear.x-cam+Math.sin(a)*r,clear.y-65+Math.cos(a)*r-80*t+42*t*t,4+k%3,5);
   }
   g.restore();return;
  }
  const age=m.age||0,late=m.duel?.late,hp=Math.max(0,Math.min(1,m.hp/m.maxHP));
  const half=m.harvest?308:222,bar=half*2,top=90,opening=Math.min(1,age*2.4);
  g.translate(cx,top-16*(1-opening));
  g.globalAlpha=.35+.65*opening;
  g.fillStyle='#120f21ec';g.fillRect(-half-9,-5,bar+18,51);
  g.strokeStyle=color;g.lineWidth=2;g.strokeRect(-half-7,-3,bar+14,47);
  g.fillStyle='#fff2d1';g.font='bold 16px system-ui';
  g.fillText('Lv.'+m.level+'   '+m.name+(window.LeafRoadCases?.solved(m.source)?'   ·   약점 +15%':''),0,11,bar-120);
  g.font='bold 13px system-ui';g.fillStyle=late?'#ff9278':color;
  g.fillText(late?'2단계':'1단계',-half+26,11);
  g.fillText(Math.ceil(hp*100)+'%',half-28,11);
  g.fillStyle='#4c273a';g.fillRect(-half,25,bar,13);
  g.fillStyle='#ffe4b4';g.fillRect(-half,25,bar*(m.trailHP??hp),13);
  g.fillStyle=late?'#e75844':'#b9325b';g.fillRect(-half,25,bar*hp,13);
  g.fillStyle=late?'#ffb763':'#f77b85';g.fillRect(-half,25,bar*hp,3);
  for(let i=1;i<10;i++){
   g.fillStyle=i===5?'#fff2c0':'#2c102766';g.fillRect(-half+bar*i/10,24,i===5?3:1,15);
  }
  const phase=m.phaseGlow||0;
  const flash=phase||Math.max(0,1-age/1.25);
  if(flash>0){
   g.fillStyle=phase?'#ff9163':color;
   for(const side of [-1,1])for(let i=0;i<8;i++){
    const x=side*(half+16+i*7+(1-flash)*20);
    g.globalAlpha=flash*(1-i/9);g.fillRect(x,7+i,4,24-2*i);
   }
   if(phase){
    g.globalAlpha=Math.min(1,phase*3);g.fillStyle='#2d141a';g.fillRect(-98,-34,196,26);
    g.fillStyle='#ffd08c';g.fillText('◆  2단계 돌입  ◆',0,-20);
   }
  }
  g.restore();
 }
 // The HUD paints before the world. Reuse the last sign's bounds only while the same gate is in reach.
 const activeSign={};
 function portalHint(){
  if(activeSign.map&&activeSign.map===current()&&close(activeSign.x,103))return activeSign;
 }
 function smithSign(g,map,t,canPrompt){
  const desk=map.harvest?.forge,x=desk?.x??smithX;
  if(map.cityDistrict||Math.abs(x-cam-W/2)>=W/2+118)return;
  if(desk&&(window.LeafHarvest?.festival?.()||typeof StoryEvents!=='undefined'&&StoryEvents.active?.()))return;
  if(rangeArt[map.journey?.key])actor(g,'대장장이',x,t);
  else{
   const sheet=smithImage(),h=144+Math.round(Math.sin(t*2));
   if(sheet.naturalWidth)g.drawImage(sheet,384,144,96,144,x-48,GROUND-h,96,h);
  }
  // Kyle and Howard have nameplates at y=430 and 452. Stagger this one.
  const y=desk?382:412;
  Story.npcName?.(g,desk?'대장장이':smithName,x,y);
  if(canPrompt&&atSmith())tag(g,x,y-46,Story.control('talk')+' · 장비 강화 · 보급품','#fff1b8');
 }
 function sign(){
  activeSign.map=null;
  pendingGatherTag=null;
  labelRects.length=0;
  if(!started||!p)return;
  syncFieldBook();
  if(gathering&&!gatheringValid(gathering))cancelGather();
  const map=current(),j=map?.journey;
  if(!j&&extraField(map)){drawGather(ctx,map,performance.now()/1000);return}
  if(!j&&!map?.harvest?.forge&&!entry()&&!LeafJobChapters.intro?.())return;
  const t=performance.now()/1000,g=ctx;
  const canPrompt=!Story.paused&&!(typeof menuOpen!=='undefined'&&menuOpen)&&!window.leafLoading&&
   !(typeof StoryDialogue!=='undefined'&&StoryDialogue.active?.())&&!(typeof StoryEvents!=='undefined'&&StoryEvents.active?.());
  g.save();
  if(map.harvest?.forge){smithSign(g,map,t,canPrompt);g.restore();return}
  const opening=window.LeafFirstOath?.plan();
  if(LeafJobChapters.landing?.()&&opening?.stage===0){
   const name=LeafJobChapters.teachers[map.landingJob];
   actor(g,name,350,t);
   Story.npcName(g,name+' · '+JOBS[map.landingJob].name+' 교관',350,430,undefined,'offer');
   if(canPrompt&&close(350,145))tag(g,350,365,Story.control('talk')+'  교관과 대화','#ffecb8');
  }
  if(j?.hunt&&canPrompt)drawGather(g,map,t);
  for(const o of map.harvest?.objects||[]){
   if(!['ag_road','ag_under'].includes(map.storyId)&&Math.abs(o.x-p.x)<420)tag(g,o.x,455,o.label+(close(o.x,92)?'  '+Story.control('talk'):''),'#ffe5a1');
  }
  const doors=gates();
  const activeDoor=nearestGate(doors);
  const raw=objective(),advice=raw?.training&&LeafJobChapters.trainingAdvice?.();
  const target=globalThis.LeafFirstOath?.plan()?.map||(advice?MAPS[advice.map]?.storyId:raw?.map);
  for(const {x,to} of doors){
   if(x<cam-150||x>cam+W+150)continue;
   const lit=activeDoor?.x===x&&activeDoor.to===to,c=lit?'#ffe498':'#91f6fa';
   SproutPortal.draw(g,x,GROUND,undefined,undefined,MAPS[to]?.journey?.i===6);
   const titleY=GROUND-SproutPortal.height-28;
   const dest=MAPS[to],h=dest.journey?.hunt;
   const goal=!!target&&(target===dest.storyId||routeGate(MAPS[Story.ids[target]])?.to===to);
   const title=(x===rematchX?(dest.journey&&unfinishedVisit(books.get(dest.journey.key))?'남은 이야기 · ':'재도전 · '):'')+(goal?'◆ ':'')+dest.name+'  '+Story.control('dropThrough');
   let top=x===rematchX?320:titleY;
   let width=tag(g,x,top,title,goal?'#ffda64':c,true);
   if(!width)continue;
   if(h){
    top=titleY-34;
    width=Math.max(width,tag(g,x,top,dest.range,'#ffefb6',true));
    if(lit){
     const list=gateEnemies(dest);
     for(let n=0;n<list.length;n+=2){
      top=titleY-68-n*17;
      width=Math.max(width,tag(g,x,top,list.slice(n,n+2).join(' · '),'#bcf7df',true));
     }
    }
   }
   if(lit){
    const cx=x-(Story.camera?.left?.()??Math.floor(cam/2)*2),lift=Story.camera?.lift?.()??0;
    activeSign.map=map;activeSign.x=x;
    activeSign.left=cx-width/2;activeSign.right=cx+width/2;
    activeSign.top=top+lift-(goal?84:20);
    activeSign.bottom=(x===rematchX?320:titleY)+lift+10;
   }
  }
  if(j){
   if(j.district){
    LeafCapitalWards.front(g,map,t,canPrompt,tag);
    g.restore();return;
   }
   const q=objective(),book=books.get(j.key),a=palette[j.style];
   const spot=j.story&&window.LeafRoadCases?.spot();
   if(spot){
    clue(g,j,spot.x,t,2,3,false);
    if(canPrompt)tag(g,spot.x,close(spot.x,100)?382:440,spot.title+(close(spot.x,100)?' · '+Story.control('talk'):' · 선택'),'#95edf9');
   }
   const archive=LeafJobChapters.archive?.();
   if(archive){
    if(archive.rows){
     actor(g,archive.name,archive.x,t);
     Story.npcName?.(g,archive.name,archive.x,412,undefined,archive.mark);
    }else{
     clue(g,j,archive.x,t,1,1,false,true);
     if(canPrompt)tag(g,archive.x,close(archive.x,126)?390:460,archive.name+' · '+Story.control('talk'),'#87d5ff');
    }
   }
   if(j.i===0){
    smithSign(g,map,t,canPrompt);
    window.LeafHearth?.draw(g,t,canPrompt,tag);
   }
   if(map.spring){
    Windhaven.foreground(g,map.storyId,cam,W,t);
    if(Windhaven.canPrompt()){
     LeafSprings.draw(g);
     if(Math.abs(p.x-map.spring.x)>map.spring.rangeX||Math.abs(p.y-map.spring.y)>map.spring.rangeY)tag(g,map.spring.x,372,'생명의 샘','#a5fff4');
    }
   }
   if(!q&&window.LeafFinale?.replayHere?.()){
    StoryActors.sprite('레온',actorX(),p.x<actorX()?-1:1);
    Story.npcName?.(g,'레온',actorX(),438);
   }
   if(q?.training&&j.i===0&&j.key===LeafJobChapters.trainingTown?.()){
    const teacher=LeafJobChapters.teachers[p.job];
    actor(g,teacher,actorX(),t);Story.npcName?.(g,teacher,actorX(),412);
    if(canPrompt&&close(actorX(),145))tag(g,actorX(),321,Story.control('talk')+' · 2차 전직 안내','#ffe8a6');
   }
   if(opening&&opening.place===opening.town){
    actor(g,opening.resident,actorX(),t);
    Story.npcName?.(g,opening.resident,actorX(),412,undefined,opening.stage===1?'offer':null);
   }
   const resident=LeafJobChapters.resident?.();
   if(resident&&Math.abs(actorX()-cam-W/2)<=W/2+150){
    actor(g,resident.name,actorX(),t);
    Story.npcName?.(g,resident.name,actorX(),412);
   }
   const exercise=window.LeafWayboard?.spot();
   if(exercise&&Math.abs(exercise.x-cam-W/2)<W/2+150){
    LeafWayboard.draw(g,exercise,t);
    Story.npcName?.(g,exercise.name,exercise.x,close(exercise.x,113)?400:425,undefined,close(exercise.x,113)?null:exercise.mark);
    if(canPrompt&&close(exercise.x,113))tag(g,exercise.x,340,Story.control('talk')+' · '+(exercise.entry?.won?'결과 보고':exercise.entry?'실습 이어 하기':'길잡이 실습'),'#95e2ff');
   }
   const request=window.LeafDispatch?.spot();
   if(request&&Math.abs(request.x-cam-W/2)<W/2+160){
    const {x,name,mark,field}=request;
    const nearby=close(x,field?108:144);
    if(field){
     clue(g,j,x,t,1,1,false,false,true);
     if(canPrompt)tag(g,x,nearby?387:452,name+(nearby?' · '+Story.control('talk'):' · 조사'),'#95e2ff');
    }else{
     actor(g,name,x,t);
     Story.npcName?.(g,name,x,412,undefined,mark);
     if(canPrompt&&nearby)tag(g,x,321,Story.control('talk')+' · '+request.pack.title,'#95e2ff');
    }
   }
   const meeting=window.LeafFieldStories?.field();
   if(meeting)witness(g,meeting,map,t,canPrompt);
   const reunion=j.i===6&&window.LeafReunion?.field();
   if(reunion&&canPrompt)window.LeafReunionArt?.draw(g,reunion,tag);
   const trek=j.hunt&&window.LeafTrek?.field();
   if(trek&&canPrompt)window.LeafTrekArt?.draw(g,trek,tag,actor);
   if(q?.map===map.storyId&&(!meeting||!meeting.choice&&count()===0)){
    if(q.kind==='talk'){
     const name=book.plan.people[q.target]||book.plan.people[q.who]||q.target;
     if(Math.abs(actorX()-cam-W/2)<=W/2+150){
     if(q.target==='leon'&&typeof StoryActors!=='undefined'&&StoryActors.sprite)StoryActors.sprite('레온',actorX(),p.x<actorX()?-1:1);
     else actor(g,face(name)?name:'기록관 마렌',actorX(),t);
     Story.npcName?.(g,name,actorX(),412,undefined,q.id?.endsWith(':12')?'report':'offer');
     }
    }else if(q.kind==='inspect'){
     for(let n=1;n<=q.total;n++){
      const x=siteX(n,q.total),key=q.target+'_'+n,done=(LeafJobChapters.eligible?.(current().journey?.key)?LeafJobChapters.seen(current().journey.key):status()?.seen)?.includes(key),next=!done&&(!q.order||q.order[count()]===key);
      clue(g,j,x,t,n,q.total,done);
      // The direction arrow hovers above the name at ground level.
      // Use the same clear band as the witness caption near a clue.
      if(canPrompt)tag(g,x,close(x,130)?325:456,done?'✓':(q.sites?.[n-1]||n+'번')+(next?'  '+Story.control('talk'):''),next?'#ffe688':'#abcfdf');
     }
    }
    if(!trek&&!reunion&&q.kind!=='talk'&&count()===q.total&&canPrompt)
     tag(g,p.x,Math.max(120,p.y-205),ground()?(LeafJobChapters.fieldAction?.(q)||'현장 살피기')+'  '+Story.control('talk'):'바닥으로 내려오세요');
   }
   if(j.hunt)for(const m of mobs)if(m.road&&!m.harvest)intent(g,m,a[3]);
   for(const m of mobs)if(m.roadBoss&&m.alive){
    const v=j.style*4+j.part;
    if(m.age<1.25)tag(g,cam+W/2,174,'◆  '+m.name+'  ◆',a[4]);
    if(m.zones)tag(g,cam+W/2,174,powers[v]+'  ·  점프',a[4]);
    if(m.duel)drawCast(g,m.duel);
    const hit=m.last&&m.duel&&m.duel.t<.2;
    for(const x of (m.zones||(hit&&m.last)||[])){
     g.fillStyle=hit?'#ffdc83bc':'#ff462979';g.fillRect(x-m.radius,hit?518:560,2*m.radius,hit?56:14);
     if(m.zones){
      const u=Math.max(0,m.pulse/.95);
      g.fillStyle=a[4];g.fillRect(x-m.radius*u,561,m.radius*2*u,3);
      for(let k=0;k<4+j.part;k++){
       const offset=k*6.283/(4+j.part)+u*4;
       g.fillRect(x+Math.cos(offset)*m.radius*u,552-32*u+Math.sin(offset)*10,5,5);
      }
     }
     if(hit){
      const life=m.duel.t*5;
      for(let k=0;k<7;k++){
       const h=(1-life)*(65+((v+3)*(k+5)*17)%122);
       const dx=(k-3)*m.radius*.26;
       g.save();g.translate(x+dx,574);
       g.fillStyle=a[2+k%3];
       if(j.style===0){
        g.rotate(dx*.003);g.fillRect(-8,-h,16,h);g.fillRect(-5,-h-9,10,9);
       }else if(j.style===1){
        g.translate(0,-h);g.rotate(.785+life*2);g.fillRect(-9,-9,18,18);
        g.strokeStyle=a[4];g.strokeRect(-13,-13,26,26);
       }else if(j.style===2){
        g.rotate(-.3);g.fillRect(-2,-h,4,h);g.fillRect(-5,-h,10,14);
       }else{
        g.fillRect(-9,-h*.68,18,h*.68);g.fillRect(-5,-h,10,h*.44);
        g.fillStyle=a[4];g.fillRect(-3,-h*.5,6,h*.5);
       }
       g.restore();
      }
     }
     g.fillStyle='#ffeba7';g.fillRect(x-m.radius,571,2*m.radius,3);
    }
   }
  }
  g.restore();
 }
 function witnessArt(name,keepsake){
  const canvas=document.createElement('canvas');canvas.width=416;canvas.height=332;
  canvas.setAttribute('aria-label',current().name+' · '+name);
  const g=canvas.getContext('2d'),j=current().journey,art=scenery(j);
  const f=face(name),head=f&&fieldPage(f.page),c=art.first+Math.max(0,j.i-1);
  g.imageSmoothingEnabled=false;
  function render(){
   g.fillStyle='#18353e';g.fillRect(0,0,416,332);
   if(art.vista.naturalWidth)g.drawImage(art.vista,Math.round((art.vista.naturalWidth-624)/2),art.top,624,498,0,0,416,332);
   const dusk=g.createLinearGradient(0,24,0,332);
   dusk.addColorStop(0,'#10243609');dusk.addColorStop(.8,'#0f2135ad');dusk.addColorStop(1,'#071d28');
   g.fillStyle=dusk;g.fillRect(0,0,416,332);
   const glint=g.createRadialGradient(295,160,12,295,160,104);
   glint.addColorStop(0,'#ffe69e98');glint.addColorStop(1,'#ffc85200');
   g.fillStyle=glint;g.fillRect(190,52,214,215);
   if(keepsake){
    g.save();g.translate(222,86);g.scale(1.5,1.5);keepsake.icon(g,0);g.restore();
   }else if(j.i===6&&window.LeafReunionArt)LeafReunionArt.card(g,j.key,sheet(j,'cast'));
   else if(window.LeafTrek?.field()&&window.LeafTrekArt)LeafTrekArt.card(g,current());
   else if(art.clues?.naturalWidth)g.drawImage(art.clues,c%4*104,(c>>2)*104,104,104,217,75,156,156);
   if(head?.naturalWidth)g.drawImage(head,f.x/136*120,f.y/160*144,120,144,0,17,240,288);
   g.fillStyle='#10252ad9';g.fillRect(0,274,416,58);
   g.textAlign='center';g.font='bold 19px system-ui';g.fillStyle='#ffeab7';g.fillText(keepsake?name+' · '+keepsake.token:name,208,310);
   g.strokeStyle='#ffe69e99';g.strokeRect(5.5,5.5,405,321);
  }
  render();
  for(const img of [head,art.clues,art.vista,keepsake?.image])if(img&&!img.complete)img.addEventListener('load',render,{once:true});
  return canvas;
 }
 function witness(g,a,m,t,canPrompt){
  const key=LeafFieldStories,x=key.speakerX(),site=key.target(a),n=a.event.npc;
  if(x>=cam-136&&x<=cam+W+136){
   actor(g,n,x,t);
   Story.npcName?.(g,n,x,419,undefined,a.choice&&!site?'report':null);
   if(canPrompt&&!a.choice&&count())tag(g,x,348,'대화 · '+Story.control('talk'),'#ffe29e');
   if(canPrompt&&a.choice)tag(g,x,366,(site?'도움 요청':'보고')+(key.near()?' · '+Story.control('talk'):''),'#ffe29e');
  }
  const burst=key.burst();
  if(burst){
   const life=(time-burst.when)/.46;
   g.save();g.globalAlpha=1-life;
   for(let i=0;i<18;i++){
    const d=(24+(i%3)*18)*(1+life*.8),theta=i*Math.PI/9;
    const xx=burst.x+Math.round(Math.cos(theta)*d),yy=burst.y+Math.round(Math.sin(theta)*d-22*life);
    g.fillStyle=i%2?'#fffada':'#8effdf';g.fillRect(xx-5,yy-1,10,2);g.fillRect(xx-1,yy-5,2,10);
   }g.restore();
  }
  if(!site||site.cx<cam-145||site.cx>cam+W+145)return;
  const {cx,cy,turn,open,k,n:total}=site,hero=p.job;
  const light=hero==='mage'?'#a6ecff':hero==='archer'?'#b3ffbb':open?'#ffe798':'#f5a480';
  const art=scenery(m.journey),c=art.first+m.journey.i-1;
  g.save();g.translate(cx,cy);g.imageSmoothingEnabled=false;
  const r=site.rhythm?42+Math.round(site.drift*10):42;
  const glow=g.createRadialGradient(0,0,8,0,0,74);
  glow.addColorStop(0,light+'bb');glow.addColorStop(1,light+'00');
  g.fillStyle=glow;g.fillRect(-75,-75,150,150);
  for(let i=0;i<48;i++){
   const theta=i*Math.PI/24+(hero==='mage'?t*.38:0);
   const d=hero==='mage'?r/(Math.abs(Math.cos(theta))+Math.abs(Math.sin(theta))):r;
   const xx=Math.round(Math.cos(theta)*d/2)*2,yy=Math.round(Math.sin(theta)*d/2)*2;
   g.fillStyle='#152935';g.fillRect(xx-4,yy-4,8,8);
   g.fillStyle=i%6?light:'#fffde5';g.fillRect(xx-2,yy-2,4,4);
  }
  if(art.clues?.naturalWidth){
   g.globalAlpha=open?1:.4;g.drawImage(art.clues,c%4*104,(c>>2)*104,104,104,-31,-31,62,62);g.globalAlpha=1;
  }
  if(hero==='archer'){
   for(let i=0;i<4;i++){
    g.fillStyle='#0c3537';g.fillRect(-4,24,8,24);g.fillStyle=light;g.fillRect(-2,26,4,22);g.rotate(Math.PI/2);
   }
  }
  if(turn){
   g.scale(turn,1);g.fillStyle=light;
   for(let i=-4;i<=4;i++)g.fillRect(-56-Math.abs(i)*3,i*3,6,3);
   g.fillRect(-92,-2,29,5);
  }
  g.restore();
  if(canPrompt){
   const face=hero==='fighter'&&site.rhythm?(open?'지금!':'기다리기'):turn?(turn===1?'왼쪽에서 →':'← 오른쪽에서'):'';
   const label=a.choice.target+'  '+(k+1)+' / '+total;
   const top=m.journey.story?site.y-274:site.y-204;
   // Gathering is drawn last, so move its prompt clear of both aiming rows.
   if(pendingGatherTag?.map===m&&Math.abs(pendingGatherTag.x-cx)<254&&
      pendingGatherTag.y>top-38&&pendingGatherTag.y<top+70)pendingGatherTag.y=top-40;
   tag(g,cx,top,label,'#ffe6ac');
   tag(g,cx,top+32,(face?face+' · ':'')+Story.control('basic')+' 기본 공격',light);
  }
 }

 function caseArt(side=false){
  const art=scenery(current().journey),sheet=side?art.prop:art.clues,cell=side?art.cell:art.first+6;
  return {
   icon(g){if(sheet?.naturalWidth)g.drawImage(sheet,cell%4*104,Math.floor(cell/4)*104,104,104,0,0,104,104)},
   draw(g){if(art.vista?.naturalWidth)g.drawImage(art.vista,Math.floor((art.vista.naturalWidth-960)/2),art.top+54,960,376,0,0,960,376)}
  };
 }
 function work(){
  const a=gathering;
  if(a&&p===a.hero&&current()===a.map&&activeCharacterSlot===a.slot)return {node:a.node,dir:a.dir,progress:Math.min(1,a.elapsed/a.seconds)};
 }
 return Object.freeze({dialogueFace:face,smithImage,mentorImage,drawMentor,resumeTown,work,fieldEligible,migrateLegacy,gatherNodes,resourceRoute,gatheringThreat,beginGather,cancelGather,monsterBook,trackList,noteSpoils,knowledge,portraitSheet,fieldDetails,getFieldDrops,openFieldBook,redirect,legacyField,firstTown,beginJob,ambience,react,impact,patrol,boltHit,bossBar,atSmith,home,recoverHuntXP,trainingXP,academyHunt,trainingKills,encounter,damage,install,installCities,score,portrait,dialogueBust,info,catalog,enter,restore,mini,miniMarkers,gates,near,ready,portal,board,talk,tick,killed,strike,sign,routeGate,gateCue,portalHint,guidance,townGuideY,gatherHint,fieldPrompt,caseArt,witnessArt,combatCues});
})();
