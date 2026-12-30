'use strict';
// node --expose-internals story-dev/checks/continuity/pace/audit.cjs
// OUTPUT=- prints only the JSON result. PACE_LEGACY=1 reproduces the
// historical target order and rescue dialogue for the same route.
// Read-only ledger simulation and time model. No combat loop, browser, saves or network.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
// The story route accepts choices offered during a main report, but no
// side-quest XP. Keep the optional co-op combat separate from that route.
const main=process.env.MAIN_JOURNEY==='1';
const skipDungeon=main&&process.env.PASSAGE_RUN!=='full';
// Both modes keep the same timed hunt samples.
const legacy=process.env.PACE_LEGACY==='1';
const practice=process.env.WAYBOARD==='1';
const earlyReport=!main&&process.env.EARLY_REPORT==='1';
// Each chapter contains three boards. A move includes thinking time. Travel
// to the boards is part of the regular field route, only add direct inputs.
const escort=process.env.ESCORT==='1'?require('./escort-input.json'):null;
const moveSeconds=[1,2.5,5],escortUseSeconds=6;
if(process.env.ESCORT==='1'){
 assert(Array.isArray(escort)&&escort.length===6,'Expected six chapters in escort-input.json');
 for(const row of escort)for(const k of ['chars','lines','moves']){
  assert(Number.isSafeInteger(row?.[k])&&row[k]>=(k==='moves'?1:0),'Invalid escort '+k);
 }
}
const base=path.resolve(__dirname,'../../..');
assert(process.env.LEAF_TEST_DIST,'Set LEAF_TEST_DIST to the verified v1.0.675 resources/dist directory');
const read=f=>fs.readFileSync(f,'utf8'), ev=f=>read(base+'/dist/events/'+f+'.js');
const rescueCredit=require('./rescue-credit.cjs');
const {world,nativeXP,journey,flush}=require(base+'/second-sim.cjs');
const {prev,hist,motion:routes,bands}=require('./inputs.json'),prior=require(base+'/checks/f77e843a/evidence.json');
const field=require(base+'/checks/e1d208ea/evidence.json');
const jobs=['warrior','mage','archer','fighter'], sum=a=>a.reduce((s,n)=>s+n,0);
assert.equal(sum(field.map(v=>v.kills)),391);
const walk=Number(read(process.env.LEAF_TEST_DIST+'/game.js').match(/const playerWalkSpeed=([0-9]+)/)[1]);
const cps=7,advance=.55, portal=prev.assumptions.portalSec[1];
const story=require('./text.cjs');
const launchXP=hist.carry.mage;assert.equal(launchXP,hist.carry.archer);
const packs={dispatch:{},hearth:{},reunion:{},trek:{}};
const registry={LeafDispatch:{register:(key,o)=>packs.dispatch[key]=o},LeafHearth:{register:(key,o)=>packs.hearth[key]=o},
 LeafReunion:{register:(key,o)=>packs.reunion[key]=o},LeafTrek:{register:(key,i,o)=>(packs.trek[key]??={})[i]=o}};
const sandbox=registry;registry.window=registry;for(const tag of ['dispatch','hearth','trek'])for(const job of jobs.slice(1))vm.runInNewContext(ev(tag+'-'+job),sandbox);
for(const id of ['vowelspring','nightpine','openhand'])vm.runInNewContext(ev('hearth-'+id),sandbox);
assert.equal(Object.keys(packs.hearth).length,12);
vm.runInNewContext(ev('first-trails'),sandbox);
for(const tag of ['voices-near','voices-far','witnesses','road-voices','last-leaf','passage-story'])vm.runInNewContext(ev(tag),sandbox);
const {LeafWitnesses,LastLeaf,LeafPassageStory,LeafRoadAnswers,LeafRoadVoices}=registry;
// The route below plays branch zero in each reunion. Count the replacement
// line instead of paying for both versions, then replay the saved answer
// only when the later report actually includes that memory.
const paths=Object.fromEntries(jobs.map(job=>[job,story.roads[job].map(row=>row.id)]));
registry.LeafJobChapters={paths};
const answers=Object.fromEntries(jobs.map(job=>[job,{
 pilgrimage:Object.fromEntries(paths[job].map(key=>[key,{step:13}])),
 roadAnswers:Object.fromEntries(paths[job].map(key=>[key,0]))
}]));
// Warrior harvest ledger only. Reuse data, award calculations and fieldXP from the installed story code.
const {harvest,war}=require('./harvest.cjs');
function caldeon(){
 const c=war,p=c.p, w={arrivedJob:'warrior',palaceStep:17,patrol:{stage:1,count:0,paid:{}}};
 Object.assign(p,{job:null,level:10,xp:launchXP,story:{journal:{windhaven:w}}});
 // Same fallback paid by AscentHunt.defeat before setFirstJob. Story.here() holds on both fields.
 assert(read(base+'/dist/maps/ascent-hunt.js').includes('Math.round(xpToNextLevel(m.level)*.45/(5*m.level+5))'));
 for(const l of [11,12])for(let i=0;i<15;i++)c.gainXP(Math.max(1,Math.round(c.xpToNextLevel(l)*.45/(5*l+5))));
 const promotion=[p.level,p.xp];p.job='warrior';const counts=[],gates=[];
 function kill(){c.gainXP(c.LeafChapter.fieldXP(10))}
 function train(level){let n=0;while(p.level<level){kill();assert(++n<600)}gates.push(n)}
 for(const stage of [1,2,5,6,7]){
  w.patrol.stage=stage;
  const q=c.LeafChapter.patrol(),required=q.total||60;
  for(let i=0;i<required;i++)kill();
  counts.push([required,q.xp]);c.gainXP(q.xp);
  if(stage===2)train(13);
 }
 if(!main)c.gainXP(70+100+65);
 train(15);
 assert.equal(p.level,15);
 return {promotion,counts,gates,kills:30+sum(counts.map(r=>r[0]))+sum(gates),left:p.xp};
}
const city=caldeon(),grain=harvest({side:!main,spawnXP:city.left});
// Count just the exercises needed for the last promotion. Use each live
// journal amount and solve the scene with its own hint before crediting XP.
// This is a simulation, not a keyboard speed measurement.
function boardPractice(c,key,result){
 vm.runInContext(ev('wayboard'),c);
 c.LeafEpisodes={};
 c.p.story.journal.wayboard={[key]:{}};
 const client=c.LeafWayboard;
 while(c.p.level<30){
  const task=client.client(key);
  if(!task)break;
  const i=task.i,row=client.log().at(-1),xp=row.reward.xp;
  assert.equal(row.status,'available');assert.equal(row.requestMap,c.p.map);
  const scene=client.sceneFor(c.p.job,i),s=scene.initial();
  let moves=0;
  do{assert(++moves<=90,'Board hint loop')}while(!scene.act(s,scene.advice(s)).won);
  const dialogue=story.board[c.p.job][i].slice(1,4);
  const before=[c.p.level,c.p.xp];
  c.p.story.journal.wayboard[key][i]={version:1,won:true,paid:xp,state:s};
  c.gainXP(xp);
  result.push({title:scene.title,moves,chars:[...dialogue.join('')].length,lines:dialogue.length,xp,before:before,after:[c.p.level,c.p.xp]});
 }
}
async function early(job){
 const c=world(job);nativeXP(c);c.p.xp=job==='warrior'?grain.xp:launchXP;
 const keys=c.LeafJobChapters.paths[job],last=keys.at(-1),totals=keys.map(()=>0);
 const gain=c.gainXP;let dispatch=0;
 // Record dialogue delivered by the four presentations. The optional return
 // trip to the dock serves only the simulation and is never charged here.
 const oath={chars:0,lines:0,shots:0,pause:0,actions:0,approach:0,stages:[]};
 const play=c.StoryEvents.play;
 let previous;
 c.StoryEvents.play=async steps=>{
  const plan=c.LeafFirstOath.plan();
  if(plan){
   oath.stages.push(plan.stage);
   for(const step of steps){
    if(step.type==='dialogue'){
     oath.lines+=step.lines.length;
     for(const item of step.lines)oath.chars+=[...item.line].length;
    }else if(step.type==='focus'||step.type==='wait'){
     oath.pause+=step.ms;
     if(step.type==='focus')oath.shots++;
    }
   }
  }
  return play(steps);
 };
 const board=[],training29={kills:0,remaining:0};
 c.gainXP=x=>{
  gain(x);
  const s=c.p.story.journal.surveys?.[last];
  if(!main&&job!=='warrior'&&!dispatch&&s&&Object.keys(s.paid).length===4){
   assert(c.p.level>=25,'The dispatch client can only accept a report at Lv.25+');
   dispatch=sum(packs.dispatch[last].fields.map(f=>Math.round(c.xpToNextLevel(24+f.i)*.2)));gain(dispatch);
  }
 };
 // Read this switch after each report in second-sim.journey(). The next
 // chapter opens on a completed story, not a multiple of five. The only
 // remaining level check in this route is the second promotion at 30.
 const {levels,kills,extra}=await journey(c,0,{
  say(){
   const plan=c.LeafFirstOath.plan();
   if(plan&&plan.place===plan.hall){
    if(previous!=null)oath.approach+=Math.abs(previous-c.p.x);
    previous=c.p.x;
    if(plan.trial)oath.actions++;
   }
   return c.MAPS[c.p.map].journey?c.LeafRoads.talk():c.LeafJobChapters.speak();
  },
  get train(){
   const lastReport=!!c.LeafJobChapters.active()?.current()?.promotion;
   if(practice&&lastReport&&c.p.level<30&&!board.length)boardPractice(c,last,board);
   return lastReport;
  },
  survey:!main,circuit:true,trainingCap:main?3000:700,
  hit(m){
   if(c.p.level===29&&c.LeafJobChapters.active()?.current()?.promotion){
    if(!training29.kills)training29.remaining=c.xpToNextLevel(c.p.level)-c.p.xp;
    training29.kills++;
   }
   m.alive=false;m.death=0;c.LeafRoads.killed(m);
  },
  start(q){if(q.kind==='kill')totals[keys.indexOf(c.LeafJobChapters.active().key)]+=q.total}
 });
 assert(extra.slice(0,-1).every(n=>n===0));
 assert(levels.at(-1)[0]>=30);
 assert.equal(sum(totals)+sum(extra),kills);
 const regular=totals.map((n,i)=>n-1+extra[i]);
 if(job==='warrior')regular.unshift(city.kills,grain.kills[0],grain.kills[1]-1);
 else assert(main?dispatch===0:dispatch>0);
 if(job!=='warrior'){
  assert.deepEqual(oath.stages,[0,1,2,6]);
  assert(oath.lines>0&&oath.chars>oath.lines&&oath.pause>0,JSON.stringify(oath));
  // The last stand is approached from the left by the archer, center by
  // the mage and right by the fighter. Compare full out-and-back lengths.
  assert.equal(oath.approach,2*(({mage:1580,archer:1520,fighter:1640})[job]-535),job+' exercise distance');
  assert.equal(oath.actions,({mage:4,archer:3,fighter:6})[job]);
 }else assert.equal(oath.lines,0);
 return {oath,keys:[...keys],levels,extra,dispatch,regular,training29,board,carry:levels.at(-1)[1]};
}
// Visit each spawn slot once per sweep, in the map's array order. The only
// exception is an active captain: fight it first, removing its slot from
// this sweep if still pending. A captain promoted on an already visited
// slot is an extra encounter, not another regular elite or a new sweep.
// Thus each sweep has at most the map's natural elite count (currently
// floor(slots / 11)). No camping one spawn or manufacturing elite rolls.
// The ledger respawns immediately, but each new ordinary spawn waits for
// the next sweep. Combat and respawn time come from observed kills/min.
function patrolSlots(mobs){
 const order=mobs.map((_,i)=>i),pending=new Set();
 const cap=mobs.filter(m=>m.elite).length;
 let sweeps=0,elites=0;
 return {
  pick(){
   if(!pending.size){
    for(const i of order)pending.add(i);
    sweeps++;
   }
   const captain=mobs.findIndex(m=>m.alive&&m.echo);
   const i=captain>=0?captain:legacy?mobs.findIndex(m=>m.alive&&!m.elite):pending.values().next().value;
   const m=mobs[i];
   assert(m?.alive&&!m.paid,'Incomplete field respawn');
   pending.delete(i);
   if(m.elite&&!m.echo)elites++;
   return m;
  },
  counts(){
   assert(elites<=cap*sweeps,'More ordinary elites than available slots');
   return {slots:order.length,cap,elites,sweeps:legacy?null:sweeps};
  }
 };
}
async function late(job,carry,sideKills=40){
 const c=world(job);nativeXP(c);const {p}=c;
 Object.assign(c,{leafSound:{setTheme(){},sfx(){}},mobs:[],MAPS:[],Story:{ids:{},here:()=>true,scatter(){},useLocalPortal(){return false}},Windhaven:{data:{springs:{}}},
  StoryEvents:{active:()=>false,play:async()=> 'complete'},started:true,activeCharacterSlot:0,menuOpen:false,
  spawn:(x,y)=>({x,y,base:y,home:x,alive:true}),loadMap(i){p.map=i;p.story.place=c.MAPS[i].storyId;c.LeafFinale.enter()}});
 Object.assign(p,{level:30,hp:150,coins:0,xp:carry,job,secondJob:'advanced',story:{journal:{}}});
 for(const name of ['last-leaf','finale'])vm.runInContext(ev(name),c);
 const api=c.LeafFinale;api.install(c.MAPS,c.Story.ids);assert(api.begin());
 const go=(i,k)=>c.loadMap(c.Story.ids['finale_'+i+'_'+k]);
 const talk=async(x,y=574)=>{Object.assign(p,{x,y});assert(api.talk());await flush()};
 const rows=[];
 for(let i=0;i<6;i++){
  const arc=p.story.journal.finale,book=arc.books[i],kills=[0,0,0],hp=[0,0,0];let echoes=0;
  go(i,0);await talk(650);if(!main)await talk(850);
  const fields=[];
  const startField=k=>{go(i,k);fields.push(patrolSlots(c.mobs))};
  const kill=k=>{
   const m=k===4?c.mobs[0]:fields[k-1].pick();
   assert(m);if(m.echo)echoes++;
   if(k!==4){kills[k-1]++;hp[k-1]+=m.maxHP}
   m.alive=false;api.killed(m);m.t=0;api.tick(.02);
  };
  startField(1);const baseHP=c.mobs[0].maxHP,xp=c.mobs[0].xp;
  if(!main)rescueCredit(c,20);
  while(book.step===1){assert(kills[0]<200);kill(1)}
  assert.equal(book.step,2);startField(2);
  for(let n=0;n<sideKills;n++)kill(2);
  if(!main){
   for(const b of c.MAPS[p.map].platforms.filter(b=>b.y>434).slice(0,3))await talk(b.x+b.w/2,b.y);
   assert.equal(book.seals.length,3);
  }else assert(!book.seals);
  assert(!book.posted);
  for(const n of [740,1590,2430])await talk(n);
  assert.equal(book.step,3);
  if(earlyReport){
   // Field 2 → field 1 → town, then return to field 2. Use the real
   // resident receipt so that reward timing, level cap and carry stay native.
   go(i,1);go(i,0);await talk(850);assert(book.posted);
   go(i,1);go(i,2);assert.equal(book.step,3);
  }
  startField(3);
  if(escort){
   // 두 길, 한 걸음. Settle each board before rescue and combat. Rounding
   // applies per board and the native XP ledger clears overflow at Lv.60.
   const reward=Math.round(c.xpToNextLevel(33+i*5)*.2);
   for(let board=0;board<3&&p.level<60;board++)c.gainXP(reward);
  }
  if(!main)rescueCredit(c,30);
  while(book.step===3){assert(kills[2]<230);kill(3)}
  assert.equal(book.step,4);let extra=0;
  while(p.level<35+i*5){assert(++extra<500);kill(3)}
  go(i,4);assert(c.mobs[0].finaleBoss);kill(4);await talk(760);
  // The default route reports on the way back from the keeper.
  assert.equal(book.step,5);
  if(!main&&!earlyReport)await talk(850);
  assert.equal(!!book.posted,!main);
  await talk(650);assert.equal(book.step,6);
  const spawns=fields.map(f=>f.counts());
  rows.push({level:30+i*5,goals:[api.goal(i,1),api.goal(i,3)],kills,extra,echoes,elites:sum(spawns.map(f=>f.elites)),spawns,xp,baseHP,hp,equivalent:sum(hp)/baseHP,carry:p.xp});
 }
 assert(p.story.journal.finale.ended);return rows;
}
const span=xs=>sum(xs.slice(1).map((x,i)=>Math.abs(x-xs[i])));
function atJob(job,keys){
 const ctx=world(job),data={chars:0,lines:0,steps:0,moving:0,interaction:0,choices:0};
 const speech=(words,pages=words.length)=>{
  for(const s of words){const t=(Array.isArray(s)?s[1]:s).replace(/^@/,'').replaceAll('{name}','모험가');data.chars+=[...t].length}
  data.lines+=pages;
 };
 if(job==='warrior'){
  const segment=ev('chapter').split('function enterCity(){')[1].split('function tick(){')[0];
  speech([...segment.matchAll(/say\('([^']+)'/g)].map(m=>m[1]));
  data.moving+=sum([...segment.matchAll(/ms:([0-9]+)/g)].map(m=>+m[1]))/1000;
  const dust=ev('chapter').split("id:'caldeon-sweeping-'")[1].split("},'field'")[0];
  const lines=[...dust.matchAll(/line:'([^']+)'/g)].map(m=>m[1]);assert.equal(lines.length,3);speech(lines);
  data.interaction+=90*.5; // Dust-clearing action budget, not a measured attack interval.
 }
 vm.runInContext(ev('trek'),ctx);
 for(const key of keys){
  const v=packs.reunion[key],b=v.choices[0],path=[1980*.64,...b.steps.map(s=>s.x),150];
  speech([...v.intro,...b.start,...b.steps.flatMap(s=>s.lines),...v.ending]);
  const close=LeafRoadVoices[key].close;
  const index=close.findIndex((_,i)=>LeafRoadAnswers.report(answers[job],key,i));
  assert(index>=0,'Missing saved line '+key);
  data.chars+=[...LeafRoadAnswers.report(answers[job],key,index)].length-[...close[index]].length;
  speech([v.title,v.question,...v.choices.map(s=>s.text)],1);
  data.moving+=(span(path)-(path[0]-150))/walk;
  data.interaction+=b.steps.length*1.5;data.choices++;
  if(job==='warrior')continue;
  for(const a of LeafWitnesses[key]){
   const selected=a.choices[0];
   speech([...a.intro,...selected.start,...selected.end]);
   speech([a.title,a.question,...a.choices.map(s=>s.text)],1);
  }
  const d=packs.dispatch[key];
  if(d&&!main){
   speech([...d.intro,...d.ending,...d.fields.flatMap(f=>[...f.lead,...f.done])]);
   speech([d.title,'사냥터 네 곳에서 부탁을 들어줄까요? 25레벨부터 마친 곳을 따로 보고할 수 있어요.도울게요나중에 올게요'],1);
   data.steps+=sum(d.fields.map(f=>f.scene.goals.length));data.choices++;
   data.interaction+=6*1.5; // field objects, offer, report
   data.moving+=2*(1830-1070)/walk;
  }
  // A final town can have both a courier and a scene during the report.
  {
   const h=packs.hearth[key];assert(h,key);speech([...h.intro,...h.ending]);
   speech([h.scene.title,h.ask,h.accept,'주민에게 맡기고 길을 나선다'],1);
   data.steps+=h.scene.goals.length;data.choices++;
  }
  for(const [i,s] of Object.entries(packs.trek[key])){
   ctx.LeafTrek.register(key,+i,s);
   const map=ctx.MAPS.find(m=>m?.journey?.key===key&&m.journey.i===+i);
   const pick=s.trail&&process.env.FIRST_ROUTE==='skill'?1:0;
   const branch=s.routes[pick],steps=ctx.LeafTrek.route(map,pick);
   if(s.trail)speech([registry.LeafFirstTrails.clue(key),branch.arrival,branch.recall]);
   speech([...s.intro,...branch.lead,...steps.flatMap(o=>o.lines),...branch.ending]);
   speech([s.title,'여기서 어떻게 할까?','직접 둘러보기','간단히 보기'],1);
   data.choices++;
   let x=map.width/2,y=574;
   for(const o of steps){
    if(y!==o.y||x<o.left||x>o.right){
     if(y<574)data.moving+=Math.sqrt(2*(574-y)/1550);
     if(o.climb){const a=o.climb;data.moving+=Math.abs(x-a.x)/walk+(a.bottom-a.top)/(a.type==='rope'?145:170);x=a.x}
    }
    data.moving+=Math.abs(x-o.x)/walk;x=o.x;y=o.y;
    data.interaction+=o.pulse?2.25:1.5;
    if(o.action==='down'){data.moving+=Math.sqrt(2*(574-y)/1550);y=574}
   }
   data.moving+=Math.abs(x-map.width/2)/walk+Math.sqrt(2*(574-y)/1550);
  }
 }
 const motion=routes[job]; // no text duplicated
 if(job!=='warrior'){assert.equal(motion.events,20);data.moving+=motion.walkSec;data.interaction+=motion.reserveSec+motion.actionSec}
 return data;
}
const duel=require('../return-journey/duels.json').battles;
const careers={warrior:'darkKnight',mage:'druid',archer:'shadowArcher',fighter:'qigong'};
// Convert the measured kill samples to basic-HP equivalents once.
// Samples have no ecology bonus. Captains are treated as ordinary-origin.
function units(v,xp){
 const echo=(v.points-v.kills)/2;
 const elite=(v.xp-v.points*xp)/(Math.round(1.65*xp)-xp);
 assert([echo,elite,v.kills-echo-elite].every(n=>Number.isInteger(n)&&n>=0),'Unmatched sample '+v.job);
 return v.kills+1.2*echo+.65*elite;
}
const skipCopy=ev('passage').match(/prompt:inRoom\?'([^']+)'[^\n]*\n\s*options:\[inRoom\?'([^']+)'[^\n]*?,'([^']+)'\]/);
assert(skipCopy,'Check the in-room skip prompt');
const skipChars=[...skipCopy.slice(1).join('')].length;
const passage=LeafPassageStory.chapters.map((r,i)=>{
 const parts=(skipDungeon?['brief','room1']:['brief','room1','room2','room3','finish','report']).flatMap(k=>LeafPassageStory.steps(i,k,{}));
 const words=parts.flatMap(v=>v.lines||[]);return {chars:sum(words.map(v=>v.line.length)),lines:words.length,duration:sum(parts.map(v=>v.ms||0))/1000};
});
const coefficients=JSON.parse(ev('passage').match(/const coef=main\?(\[[^\]]+\])/)[1]);
assert.equal(coefficients.length,9);
// Price a second route using the same saved chapter decisions. Get the real
// shelf/marker order and closing lines without exposing debug hooks in game.
function cooperation(){
 const api={};const code=ev('passage').replace('return Object.freeze({recover,','return Object.freeze({shelves,guideSpot,marker,grounds,span,notes,recover,');
 vm.runInNewContext(code,{window:api,GROUND:574});
 const {shelves,guideSpot,marker,grounds,span,notes}=api.LeafPassage;
 assert(shelves&&guideSpot&&marker&&notes.length===6);
 const lines=[];let inputs=0,extraPixels=0,hold=0;
 for(let c=0;c<6;c++){
  const platforms=[0,1,2].flatMap(n=>shelves(c,n,[]));
  for(let n=1;n<=3;n++){
   const left=(n-1)*span,point=marker({left});
   let x=point,travel=0;
   for(let i=0;i<=n;i++){
    const spot=guideSpot({c,n,left,map:{platforms},a:{guiding:{i}}});
    assert(Number.isFinite(spot.x));travel+=Math.abs(x-spot.x);x=spot.x;
    inputs++;hold+=[0,0,.42,.36,.74,0][c];
   }
   const end=left+grounds[2];
   extraPixels+=travel+Math.abs(x-end)-(end-point);
   lines.push(...LastLeaf.lines(LeafPassageStory.echo(c,['room2','room3','finish'][n-1],7)));
  }
  lines.push(...LastLeaf.lines(notes[c]));
 }
 assert.equal(inputs,54);assert.equal(lines.length,48);assert(extraPixels>0);
 return {chars:sum(lines.map(v=>v.line.length)),lines:lines.length,inputs,extraPixels,hold};
}
const assisted=cooperation();
const knobs=prev.assumptions;
// The tab's simulation can advance more slowly than real time in the
// parallel browser runs. Change only the field samples that have both
// counters. Keep the shared level 30 sample and boss measurements intact.
const fieldClock=process.env.PACE_CLOCK||'wall';
assert(['game','wall'].includes(fieldClock),'PACE_CLOCK must be game or wall');
function model(job,e,l,extra,mode,team=false){
 assert(!team||!skipDungeon);
 const mid=bands[job].slice(2,6),late=bands[job].slice(6);
 const trial=mode==='slow'?2:mode==='fast'?0:1;
 const sample=field.filter(v=>v.job===job);
 const pace=prev.earlyKpm[job]*knobs.earlySpeed[trial],rate=knobs.cps[trial],portalSeconds=knobs.portalSec[trial];
 const read=t=>t.chars/rate+advance*t.lines;
 const mix=mode==='slow'?1.5:mode==='fast'?.75:1;
 const rawRates=[],rates=l.map((row,i)=>{
  if(!i)return rawRates[i]=hist.combat.summary.kpm;
  const sub=sample.find(s=>s.start===row.level);assert(sub);
  const paired=i===5?[sub,prior.samples.find(v=>v.job===job)]:[sub];
  const elapsed=sum(paired.map(v=>fieldClock==='game'?v.seconds:v.wall)),kills=sum(paired.map(v=>v.kills));
  assert(Number.isFinite(elapsed)&&elapsed>0);
  rawRates[i]=kills*60/elapsed;
  return sum(paired.map(v=>units(v,row.xp)))*60/elapsed;
 });
 const dungeon=skipDungeon?[]:l.map((r,i)=>sum(coefficients.map((factor,k)=>{
   if(team&&k%3===1)return 0;
   // Same five support activations in either route, with the last one on floor 3.
   const seconds=factor*60/rates[i]*mix,used=(team?k!==6:k<5)?Math.min(8,seconds/1.42):0;
   return seconds-.42*used;
 })));
 // The third room ends at the portal. Its approach is already charged
 // in latePortal. Count just the two internal walks per full passage.
 const dWalk=skipDungeon?0:6*(2400-310-128)*2/walk;
 // Read shared copy once. Each menu title and confirmation cost another input.
 const dStory=sum(passage.map((t,i)=>read(t)+t.duration+(skipDungeon?read({chars:[...LeafPassageStory.chapters[i].title].length+(i?0:skipChars),lines:1}):7*.86)));
 const origins=story.originChars[job]-story.originChars.mage;
 const report=LastLeaf.homecoming[job].flatMap((_,i)=>LastLeaf.lines(LastLeaf.memoryOfHome(job,i,answers[job])));
 // Both the river briefing and farewell are function calls, not
 // literals in the array parsed by text.cjs. Count actual spoken lines.
 const spoken=script=>LastLeaf.lines(script).map(t=>[...t.line].length);
 const ending=spoken(LastLeaf.farewell(job));
 const river=spoken(LastLeaf.riverClue(job,careers[job]));
 const bookText={chars:sum(report.map(t=>t.line.length))+origins+sum(ending)+sum(river),lines:report.length+ending.length+river.length};
 const midScript=job==='warrior'?[...story.warrior,story.roads.warrior[0]]:story.roads[job];
 const earlyWalk=job==='warrior'
   ?prev.warPath.reduce((acc,[paths,fixed],i)=>{
     const back=i?1:2;
     // The Arden arena rejects return scrolls. Even a scroll user must exit
     // to ag_span first. A full walk already contains that transition.
     const scrollReturn=back*paths.length+(i===2?1:0);
     const ret=scrollReturn+(sum(paths)-scrollReturn)*knobs.walkBackFraction[trial];
     // The prior model assumed just 12 transfers before the oath (16 outside cutscenes), and that
     // the final 16-link Academy report always used a named city scroll.
     return acc+fixed+sum(paths)+ret+(i===0?4:i===2?14*knobs.walkBackFraction[trial]:0);
    },8+(e.extra[0]?10:0))
   :8*4+10*e.extra.filter(n=>n>0).length;
 // Town → 1 → 2 → 3 → keeper → town. New chapter from
 // the golden marker takes one transition, not two. Two for each return
 // story, one additional passage entrance per chapter, one initial arrival.
 const lateWalk=5*6+5+1+6+(main?0:2*5)+(earlyReport?4*l.length:0);
 // Count direct transfers separately. No load-only duration has been measured.
 const skipTransfers=skipDungeon?6:0,charged=lateWalk-skipTransfers;
 const lateFight=sum(l.map((r,i)=>r.equivalent*60/rates[i]*mix));
 const baseUnits=sum(l.map((r,i)=>sum(r.kills)*60/rawRates[i]*mix));
 const q=knobs.goalSec[trial],act=knobs.interactSec[trial],detour=2*knobs.detoursPerArea[trial];
 const manage=knobs.manageSec[trial],shops=knobs.equipmentStops[trial],train=knobs.extraPromotionStops[trial];
 // Two warrior gatekeepers after the shared opening. The optional
 // vampire only appears on the route that credits the cloak contract.
 const earlyBoss=job==='warrior'?2+Number(!main):4;
 const earlyBosses=earlyBoss*knobs.bossSec[trial];
 const lateBosses=sum(l.slice(0,5).map((v,i)=>knobs.bossSec[trial]*(knobs.lateBossStartFactor[trial]+i*knobs.lateBossIncrement[trial])))+duel[careers[job]].win.seconds;
 const m={
   dock:sum(prev.observedOpeningSec.flatMap(t=>Object.values(t))),
   earlyHunt:sum(e.regular)*60/pace,earlyBosses,
   // Count the plaza-to-hall and return portals once. Portal samples
   // already include approach. Only walk inside the actual exercise here.
   earlyOath:e.oath.lines?read(e.oath)+e.oath.pause/1000+2*portalSeconds+e.oath.approach/walk+1.5*e.oath.actions:0,
   earlyText:sum(midScript.map(t=>read(t)+(t.cutSec||0)))+read(extra),
   earlyPortal:(earlyWalk+4*detour)*portalSeconds,
   earlyEvents:sum(mid.map(t=>t.actions))*act+extra.moving+extra.interaction+extra.choices*2,
   earlyPuzzles:q*sum(midScript.map(t=>t.goals||0))+extra.steps*[15,30,60][trial],
   // Same puzzle input assumption as the escort route, plus two talks.
   earlyPractice:sum(e.board.map(t=>read(t)+t.moves*moveSeconds[trial]+2*act)),
   earlyPrep:(4*shops+2*train)*manage,
   lateFight,lateBosses,
   lateText:(.62+.46)+sum(story.late.map(t=>read(t)+(t.cutSec||0)))+read(bookText)+read(story.lastMemory[job]),
   latePortal:(charged+6*detour)*portalSeconds,
   // In addition to rescue posts the player must accept and hand in each
   // rescue, then request and deliver each villager errand. Only direct inputs.
   lateEvents:main?6*4*act:sum(late.map(t=>t.actions))*act+(12*2+6*2)*1.5,
   latePuzzles:q*sum(story.late.map(t=>t.goals+t.afterword.puzzle)),
   // Only the newly accepted resident requests use the 18 ledge puzzles.
   // Inspecting the location and moving between ledges already count above.
   lateDesks:main?0:story.late.length*3*[15,30,60][trial],
   ...(escort?{lateEscort:sum(escort.map(t=>read(t)+t.moves*moveSeconds[trial]+escortUseSeconds))}:{}),
   latePrep:6*shops*manage,
   dungeonStory:dStory,dungeonWalk:dWalk,dungeonFight:sum(dungeon),
   ...(team?{dungeonCooperation:read(assisted)+assisted.extraPixels/walk+assisted.hold+
    18*act+assisted.inputs*moveSeconds[trial]-18*(.86-.45)}:{}),
   retry:knobs.failedBossesPerChapter[trial]*(earlyBosses+lateBosses+(earlyWalk+charged)/2*portalSeconds)
 };
 const byPart=Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v/60]));
 const minutes=sum(Object.values(m))/60;
 const byZone=Object.fromEntries(['dock','early','late','dungeon','retry'].map(k=>[k,sum(Object.entries(byPart).filter(([key])=>key.startsWith(k)).map(([,n])=>n))]));
 return {minutes,byPart,byZone,earlyWalk,lateWalk,skipTransfers,rates,rawRates,evenHPMinutes:baseUnits/60,lateHuntOld:sum(late.map(t=>t.hunt))/60,rate,portalSeconds};
}
(async()=>{
 const output={...(main?{route:'main'}:{}),inputs:{fieldClock,cps,advance,walk,portal,lateSamples:field.length,lateWall:sum(field.map(v=>v.wall)),lateKills:sum(field.map(v=>v.kills)),
  long55:prior.samples.map(({job,kills,wall})=>({job,kills,wall})),lowKpm:prev.earlyKpm,launchXP,city,grain,passage,warriorDialogue:story.warrior.map(({id,chars,lines})=>({id,chars,lines}))},jobs:{}};
 output.inputs.patrolOrder=legacy?'captain-then-first-normal':'captain-then-slot-sweep';
 output.inputs.rescueReports=story.rescueReports;
 if(earlyReport)output.inputs.earlyReport=true;
 if(escort)output.inputs.escort={chapters:escort,moveSeconds,interactionSecondsPerChapter:escortUseSeconds};
 for(const job of jobs){
  const e=await early(job),arr=await late(job,e.carry,main?0:40),noHunt=main?arr:await late(job,e.carry,0),text=atJob(job,e.keys);
  const cases=Object.fromEntries(['fast','base','slow'].map(k=>[k,model(job,e,arr,text,k)]));
  const {minutes,byPart,byZone,earlyWalk,lateWalk,rates}=cases.base;
  const secondary=Object.fromEntries([['noField2',model(job,e,noHunt,text,'base').minutes],['allPortals',(earlyWalk+lateWalk-cases.base.skipTransfers+20)*portal/60],
   ['noHPRatio',minutes-byPart.lateFight+cases.base.evenHPMinutes],['huntScaled1_5',minutes+.5*(byPart.lateFight+byPart.dungeonFight)]]);
  if(main){
   assert(arr.every(r=>r.kills[1]===0));assert.equal(e.dispatch,0);
   const survey=await late(job,e.carry,40);
   secondary.fieldStudyOnly={minutes:model(job,e,survey,text,'base').minutes,kills:survey.map(r=>r.kills),extra:survey.map(r=>r.extra)};
  }
  output.jobs[job]={e,arr,text,cases,secondary,noField2:noHunt.map(t=>t.kills)};
  if(process.env.OUTPUT!=='-')console.log(job, {ordinary:e.regular,late:sum(arr.map(t=>sum(t.kills))),noSecond:sum(noHunt.map(t=>sum(t.kills))),fast:cases.fast.minutes.toFixed(1),ref:minutes.toFixed(1),slow:cases.slow.minutes.toFixed(1),zone:byZone,secondary,kpm:rates});
 }
 if(process.env.OUTPUT==='-')console.log(JSON.stringify(output));
 else publish(process.env.OUTPUT||path.resolve('duration-simulation.json'),JSON.stringify(output,null,2)+'\n');
})().catch(err=>{console.error(err);process.exitCode=1});
// Never truncate an existing evidence file shared with another snapshot.
function publish(file,body){
 const tmp=file+'.'+process.pid+'.tmp';
 fs.writeFileSync(tmp,body,{flag:'wx'});
 try{fs.renameSync(tmp,file)}finally{fs.rmSync(tmp,{force:true})}
}
