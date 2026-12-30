'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const dist=__dirname+'/dist/',base=(process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist')+'/';
const html=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
const scripts=[...html.slice(html.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g)].map(m=>m[0]).concat('maps/roads30.js')
 .map(file=>new vm.Script(fs.readFileSync(dist+file,'utf8'),{filename:file}));
const chapters='stillwater wordfall unbound vowelspring pinewatch reedveil saltflight nightpine emberstep tidebreak cinderpit openhand dawnwall'.split(' ');
const cast=['기록사 이나','조판사 나림','제본사 루','교관 세라','초소장 자작','수의사 나리','정찰병 유라','검은 망토 서린','도공 봄이','권사 무간','의무관 연두','사범 단','교관 브란','기록관 마렌','교관 리안','대장장이'];
const dims=new Map();
function dimensions(src){
 if(dims.has(src))return dims.get(src);
 const path=fs.existsSync(dist+src)?dist+src:base+src;
 const b=fs.readFileSync(path);
 assert.equal(b.toString('ascii',8,12),'WEBP',src);
 const format=b.toString('ascii',12,16);
 assert(['VP8 ','VP8L','VP8X'].includes(format),src);
 const d=format==='VP8X'?[b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1]:format==='VP8L'?
  [(b.readUInt32LE(21)&16383)+1,((b.readUInt32LE(21)>>>14)&16383)+1]:[b.readUInt16LE(26),b.readUInt16LE(28)];
 dims.set(src,d);return d;
}
class Image{
 set src(path){this.path=path;[this.naturalWidth,this.naturalHeight]=dimensions(path)}
 get src(){return this.path}
}
function world(){
 const calls=[],names=[],lines=[],noop=()=>{};
 const ctx=new Proxy({measureText:()=>({width:98}),createRadialGradient:()=>({addColorStop:noop}),createLinearGradient:()=>({addColorStop:noop}),
  drawImage(img,...coords){if(img.src.includes('/clues'))calls.push([img.src,...coords])}},{get:(o,k)=>o[k]??noop});
 const c={MAPS:[],mobs:[],p:{map:0},cam:0,W:1280,GROUND:574,ctx,Image,started:true,activeCharacterSlot:0,performance,
  Story:{ids:{},control:s=>s,npcName:(g,name,x,y,extra,mark)=>names.push([name,mark])},StoryEvents:{play:async steps=>{
   for(const step of steps){
    if(step.type==='walk')c.p.x=step.x;
    if(step.type==='face')c.p.dir=step.dir;
    if(step.type==='dialogue')lines.push(...step.lines);
   }
   return 'complete';
  }},
  ROUTE_FIELDS:{},ROUTES:{},menuOpen:null,save:noop,hud:noop,msg:noop,leafSound:{play:noop},xpToNextLevel:()=>1000,gainXP:n=>c.p.xp+=n,
  LeafSprings:{interact:()=>false},SproutPortal:{draw:noop,height:100},Windhaven:{data:{springs:{}},canPrompt:()=>false,foreground:noop,
   springImage:()=>Object.assign(new Image(),{src:'assets/story/windhaven/roots.webp'})}};
 c.window=c;vm.createContext(c);for(const script of scripts)script.runInContext(c);
 const roads=c.LeafRoads,api=c.LeafJobChapters;roads.install();
 function start(key){
  const job=Object.keys(api.paths).find(j=>api.paths[j].includes(key)),pilgrimage={};
  c.p={job,hp:100,level:30,xp:0,y:574,x:1070,map:c.Story.ids[key],story:{journal:{pilgrimage,harvest:{i:22},windhaven:{arrivedJob:job}}}};
  while(api.active().key!==key){
   const previous=api.active();assert(!pilgrimage[previous.key]);
   pilgrimage[previous.key]={step:previous.plan().rows.length,count:0,seen:[]};
  }
  pilgrimage[key]={step:0,count:0,seen:[]};
  return api.active();
 }
 function draw(){calls.length=names.length=0;roads.sign();return calls}
 return {c,roads,api,start,draw,lines,names};
}
const atlas=i=>'assets/story/ranges/clues'+Math.floor(i/2)+'.webp';
test('meeting, outgoing gate, active hunt, local inspection and boss return give distinct directions',()=>{
 const {c,start,roads,api}=world();
 for(const key of chapters){
  const a=start(key),town=c.p.map,{pilgrimage}=c.p.story.journal;
  const quest=()=>api.log().find(row=>row.type==='main'&&row.status!=='completed');
  assert.equal(quest().status,'active');assert.equal(roads.guidance()[2],c.MAPS[town].width/2);
  pilgrimage[key]={step:1,count:0,seen:[]};
  const gate=roads.routeGate(c.MAPS[quest().map]);
  assert.equal(gate.x,150);assert.equal(gate.to,quest().map);
  assert.equal(roads.guidance()[2],gate.x);
  const titleY=c.GROUND-c.SproutPortal.height-28;
  assert.equal(roads.guidance()[3],titleY-34-52);
  c.p.x=gate.x;
  assert(roads.guidance()[3]<=titleY-68-52);
  c.p.map=gate.to;assert.equal(roads.guidance().length,0);
  pilgrimage[key]={step:2,count:0,seen:[]};assert.equal(roads.guidance()[2],c.MAPS[c.p.map].width/2);
  c.p.map=c.Story.ids[a.plan().rows[11].map];
  pilgrimage[key]={step:12,count:0,seen:[]};
  assert.equal(quest().status,'ready');assert.equal(roads.routeGate(c.MAPS[town]).to,town);
  assert.equal(roads.guidance()[2],150);
  c.p.map=town;assert.equal(roads.routeGate(c.MAPS[town]),undefined);
 }
});
test('the lead stays for advice, faces the hero across a gap, and never pays twice on revisits',async()=>{
 const {c,start,roads,api,draw,names,lines}=world(),answers=new Set();
 for(const key of chapters){
  const chapter=start(key),town=c.MAPS[c.p.map],x=town.width/2;
  c.p.x=x;c.cam=x-c.W/2;
  assert(!api.resident());assert(roads.talk());await new Promise(setImmediate);
  assert.equal(c.p.x,x+94);assert.equal(c.p.dir,-1);
  const resident=api.resident();
  assert(resident,key);assert.equal(c.p.xp,200);
  assert.equal(lines.at(-1).speaker,resident.name);
  assert.equal(lines.at(-2).speaker,'모험가');answers.add(lines.at(-2).line);
  draw();assert.equal(names.filter(([name])=>name===resident.name).length,1);
  assert.equal(roads.miniMarkers().find(m=>m.name===resident.name).kind,'npc');
  c.p.x=x-12;assert(roads.talk());await new Promise(setImmediate);
  assert.equal(c.p.x,x-94);assert.equal(c.p.dir,1);assert.equal(lines.at(-1).line,resident.line);
  assert.equal(c.p.xp,200);assert.equal(chapter.current().id,'vow:'+key+':1');
  c.p.story.journal.pilgrimage[key]={step:12,count:0,seen:[]};
  assert(!api.resident());assert(roads.talk());await new Promise(setImmediate);
  assert.equal(c.p.xp,400);answers.add(lines.at(-1).line);
  if(api.resident()){
   assert(roads.talk());await new Promise(setImmediate);
   assert.notEqual(lines.at(-1).line,resident.line);assert.equal(c.p.xp,400);
  }
 }
 assert.equal(answers.size,26);
});
const requests={
 vowelspring_1:[2,4],vowelspring_2:[1,9],vowelspring_3:[3,13],vowelspring_5:[2,9],
 nightpine_1:[2,10],nightpine_2:[2,8],nightpine_4:[4,5],nightpine_5:[4,9],
 openhand_1:[6,12],openhand_2:[4,3],openhand_4:[4,7],openhand_5:[3,12]
};
test('the twelve regional objectives have the intended icon in the field and the investigation panel',()=>{
 const {c,roads,start,draw}=world();
 for(const [id,[page,cell]] of Object.entries(requests)){
  start(id.split('_')[0]);c.p.map=c.Story.ids[id];c.cam=c.MAPS[c.p.map].width-1080;
  c.LeafDispatch={spot:()=>({x:c.cam+500,name:'조사',field:true})};
  const icon=[atlas(page*2),cell%4*104,(cell>>2)*104,104,104];
  const calls=draw();
  assert(calls.some(row=>row.slice(0,5).join()===icon.join()),id);
  const log=[];
  roads.caseArt(true).icon({drawImage:(image,...points)=>log.push([image.src,...points])});
  assert.deepEqual(log,[[...icon,0,0,104,104]],id);
 }
});
test('all 91 areas preload the right atlases and all referenced WebP resources',()=>{
 const {c}=world();let maps=0;
 for(const map of c.MAPS){
  const {key,i,story,hunt}=map.journey,n=chapters.indexOf(key);if(n<0)continue;
  maps++;
  const images=Array.from(map.leafField.images()),paths=images.map(img=>img.src);
  assert(images.every(img=>img.naturalWidth>0&&img.naturalHeight>0),map.storyId);
  assert.equal(new Set(paths).size,paths.length,map.storyId);
  const required=new Set(i>0&&i<6?[atlas(n)]:[]);if(story)required.add(atlas(12));
  if(requests[map.storyId])required.add(atlas(requests[map.storyId][0]*2));
  assert.deepEqual(new Set(paths.filter(s=>s.includes('/clues'))),required,map.storyId);
  for(const src of required)assert.deepEqual(dimensions(src),[416,416]);
  assert.equal(paths.some(s=>s.includes('/cast-')),!!hunt||i===6);
  assert.equal(paths.includes('assets/story/ranges/residents.webp'),i===0);
  if(!i)assert.deepEqual(dimensions('assets/story/ranges/residents.webp'),[512,1024]);
 }
 assert.equal(maps,91);
});
function mainPins(roads,map){
 const pins=roads.miniMarkers().filter(m=>m.kind==='quest');
 const blue=pins.filter(m=>m.name==='푸른 탁본');
 assert.equal(blue.length,Number(!!map.journey.story),map.storyId);
 if(blue.length){assert.equal(blue[0].x,310);assert.equal(blue[0].color,'#6fcaff')}
 return pins.filter(m=>m.name!=='푸른 탁본');
}
const rubbingCell=call=>call[0]===atlas(12)&&call[1]===0&&call[2]===208;
test('104 named finds render distinct 104px cells and accept only the current map and step',()=>{
 const {c,start,roads,api,draw}=world(),cells=new Set(),ids=new Set();
 for(const [index,key] of chapters.entries()){
  const chapter=start(key),plan=chapter.plan(),{p}=c;
  const rows=plan.rows.filter(q=>q.kind==='inspect');
  assert.equal(rows.length,6,key);assert.equal(rows.filter(q=>q.total===3).length,1);
  for(const q of rows){
   const state=p.story.journal.pilgrimage[key]={step:plan.rows.indexOf(q),seen:[],count:0};
   p.map=c.Story.ids[q.map];const map=c.MAPS[p.map];
   assert.equal(chapter.current().id,q.id);assert.equal(q.sites.length,q.total);
   assert.equal(new Set(q.sites).size,q.total);
   const all=draw();
   assert.equal(all.filter(rubbingCell).length,Number(!!map.journey.story),q.id);
   const calls=all.filter(call=>!rubbingCell(call));assert.equal(calls.length,q.total,q.id);
   for(let i=0;i<q.total;i++){
    assert(q.sites[i].trim());
    const cell=(index%2)*8+(q.total===3?5+i:map.journey.i-1);
    const crop=calls[i].slice(0,5);
    assert.deepEqual(crop,[atlas(index),cell%4*104,Math.floor(cell/4)*104,104,104],q.id);
    cells.add(crop.join(':'));
    const id=q.target+'_'+(i+1),e={kind:'inspect',key:id};ids.add([q.map,q.id,id].join('/'));
    p.x=Math.round(520+(map.width-1040)*(i+1)/(q.total+1));
    assert(roads.near(q.map,id));assert(!roads.near(q.map,q.target+'_0'));
    p.map=c.Story.ids[key];assert(!chapter.record(0,q.id,e));p.map=c.Story.ids[q.map];
    assert(!chapter.record(0,rows.find(row=>row!==q).id,e));
    assert(!chapter.record(0,q.id,{kind:'inspect',key:q.target+'_'+(q.total+1)}));
    assert(chapter.record(0,q.id,e));assert(!chapter.record(0,q.id,e));
    assert.equal(state.count,i+1);assert(api.seen(key).includes(id));
    assert.equal(mainPins(roads,map).length,q.total-i-1);
   }
  }
 }
 assert.equal(cells.size,104);assert.equal(ids.size,104);
});
test('Maren shows a blue offer only until acceptance, then a report when a rubbing is ready',async()=>{
 const {c,start,roads,api,draw,names,lines}=world(),name='기록관 마렌';
 for(const key of chapters){
  const chapter=start(key),town=c.p.map;
  function check(mark,status){
   const a=api.archive();assert.equal(a.mark,mark,key);
   assert.equal(a.rows.length,4);assert.equal(a.rows[2].status,status);
   draw();assert.deepEqual(names.filter(r=>r[0]===name),[[name,mark]]);
   const marker=roads.miniMarkers().find(m=>m.name===name);
   assert.equal(marker.kind,mark?'questNpc':'npc');
   if(mark)assert.equal(marker.color,'#6fcaff');
  }
  check('sideOffer','available');assert(roads.talk());await new Promise(setImmediate);
  assert.equal(lines.at(-1).speaker,name);assert.equal(lines.at(-1).roadSpeaker,true);
  check(null,'active');
  const site=chapter.plan().rows.find(q=>q.kind==='inspect'&&q.total===3);
  c.p.map=c.Story.ids[site.map];c.p.x=api.archive().x;
  assert.deepEqual(draw().map(row=>row.slice(0,5)),[[atlas(12),0,208,104,104]]);
  assert(roads.talk());assert(!api.archive());assert.equal(draw().length,0);
  c.p.map=town;c.p.x=api.archive().x;check('report','ready');
  assert(roads.talk());await new Promise(setImmediate);check(null,'completed');
  assert.equal(c.p.xp,200);assert(roads.talk());await new Promise(setImmediate);assert.equal(c.p.xp,200);
 }
});
test('a find before meeting Maren survives saving, needs a signature and pays once on a later report',async()=>{
 const {c,start,roads,api,draw}=world();
 for(const key of chapters){
  const chapter=start(key),town=c.p.map,site=chapter.plan().rows.find(q=>q.kind==='inspect'&&q.total===3);
  c.p.map=c.Story.ids[site.map];c.p.x=310;
  assert.equal(draw().filter(rubbingCell).length,1);
  assert(roads.talk());assert(!api.archive());assert(!c.p.story.journal.surveys?.[key]);
  assert(c.p.story.journal.rubbings[key]);assert.equal(c.p.xp,0);
  c.p=JSON.parse(JSON.stringify(c.p));
  assert.equal(draw().filter(rubbingCell).length,0);
  assert(!roads.miniMarkers().some(m=>m.name==='푸른 탁본'));
  c.p.map=town;c.p.x=1070;
  assert.equal(api.archive().mark,'sideOffer');
  assert(roads.talk());await new Promise(setImmediate);
  assert.equal(api.archive().rows[2].status,'ready');assert.equal(c.p.xp,0);
  assert(roads.talk());await new Promise(setImmediate);
  assert.equal(api.archive().rows[2].status,'completed');assert.equal(c.p.xp,200);
  assert(roads.talk());await new Promise(setImmediate);assert.equal(c.p.xp,200);
 }
});
function portraits(c){
 class Node{
  children=[];nodes=new Map();dataset={};style={};classList={add(){},remove(){},toggle(){}};
  querySelector(k){
   if(!this.nodes.has(k)){const n=new Node();if(k==='.ld-choices')n.children=[new Node(),new Node()];this.nodes.set(k,n)}
   return this.nodes.get(k);
  }
  append(){} setAttribute(){} focus(){} animate(){} showModal(){this.open=true} close(){this.open=false}
 }
 const box=new Node();
 Object.assign(c,{document:{createElement:()=>box,body:new Node(),getElementById:()=>new Node()},
  custom:{name:'테스터',gender:'male'},bindings:{talk:'Space'},keyName:()=> 'Space',setTimeout:()=>1,clearTimeout(){},addEventListener(){},StoryRaid:{line(){}}});
 const dialogue=vm.runInContext(fs.readFileSync(dist+'dialogue/dialogue.js','utf8')+'\nStoryDialogue',c);
 return entry=>{
  assert(dialogue.scene([entry],()=>{}));
  const portrait=box.querySelector('.ld-portrait');
  const out={...portrait.style,...portrait.dataset};
  dialogue.cancelScene();return out;
 };
}
test('road dialogue selects 16 dedicated portraits ahead of legacy crops and falls back for other NPCs',async()=>{
 const {c,start,roads,api,lines}=world(),show=portraits(c);
 for(const [n,name] of cast.entries()){
  const page=Math.floor(n/4),cell=n%4,src='assets/story/ranges/speakers'+page+'.webp';
  assert.deepEqual(dimensions(src),[768,768]);
  let entry={speaker:name,roadSpeaker:true,line:'안녕하세요.'};
  if(n<chapters.length){
   start(chapters[n]);c.p.x=c.MAPS[c.p.map].width/2;
   lines.length=0;assert(api.conclude());await new Promise(setImmediate);
   entry=lines.find(line=>line.roadSpeaker);assert(entry,chapters[n]);
   assert.equal(entry.speaker.replace(/^(사범|교관) /,''),name.replace(/^(사범|교관) /,''));
  }
  const crop=roads.dialogueBust(entry.speaker);assert.equal(crop.url,src);assert.equal(crop.cell,cell);
  const face=show(entry);assert.equal(face.backgroundImage,'url("'+src+'")');
  assert.equal(face.backgroundSize,'200% 200%');assert.equal(face.aspectRatio,'');
  assert.equal(face.backgroundPosition,(cell%2*100)+'% '+(Math.floor(cell/2)*100)+'%');
 }
 assert.equal(roads.dialogueBust('모험가'),null);
 const other=show({speaker:'광부 핀',line:'여기예요.',roadSpeaker:true});
 assert.equal(other.backgroundImage,'url("assets/story/roads30/people-0.webp")');
 assert.equal(other.aspectRatio,'136 / 160');
});
test('a legacy single-find save paused before the response resumes exactly once',async()=>{
 const {c,start,roads}=world();
 for(const key of chapters){
  const chapter=start(key),rows=chapter.plan().rows;
  for(const [step,q] of rows.entries()){
   if(q.kind!=='inspect'||q.total!==1)continue;
   const p=c.p;p.map=c.Story.ids[q.map];p.x=c.MAPS[p.map].width/2;
   p.story.journal.pilgrimage[key]={step,count:1,seen:[key+'_seal_1']};
   assert.equal(mainPins(roads,c.MAPS[p.map]).length,0,q.id);
   assert(roads.ready());const xp=p.xp;
   assert(roads.talk());roads.talk();await new Promise(setImmediate);
   assert.equal(p.xp,xp+200);assert.equal(chapter.current().id,rows[step+1].id);
   assert.equal(p.story.journal.pilgrimage[key].seen.length,0);
  }
 }
});

test('overlapping field labels avoid hero, gathering hint and each other, then reset',()=>{
 const source=fs.readFileSync(dist+'maps/roads30.js','utf8'),rows=[];
 const part=source.slice(source.indexOf(' const tagWidths='),source.indexOf(' function slime('));
 const c={p:{x:502,y:574},pendingGatherTag:{x:510,y:388}};
 const {mobLabel,reset}=vm.runInNewContext(part+';({mobLabel,reset(){labelRects.length=0}})',c);
 const g=new Proxy({measureText:()=>({width:146}),fillText:(s,x,y)=>rows.push(y)},{get:(o,k)=>o[k]??(()=>{})});
 const draw=()=>mobLabel(g,{x:546,y:574},99,'◆ Lv.11 잉크방울','gold');
 draw();draw();draw();reset();draw();
 assert.equal(rows[0],rows[3]);
 for(const y of rows.slice(0,3)){
  assert(Math.abs(y-450)>=40);assert(Math.abs(y-388)>=36);
  assert(rows.slice(0,3).every(r=>r===y||Math.abs(y-r)>=34));
 }
 assert.equal(new Set(rows).size,3);
 c.pendingGatherTag.y=354;reset();draw();
 assert(Math.abs(rows.at(-1)-402)>=43,'leave room for the quest direction arrow');
 assert(Math.abs(rows.at(-1)-354)>=36,'leave room for the durability indicator');
});

test('the paladin orb draws just once behind the player, leaving shield and spears in front',()=>{
 const code=fs.readFileSync(dist+'paladin.js','utf8');
 const calls=[],c={drawJudgmentLight:()=>calls.push('judgment'),drawHolyOrb:()=>calls.push('orb')};
 new vm.Script(code);
 vm.runInNewContext(code.match(/function drawHolyWorldBack\(g\)\{[^}]+\}/)[0]+';drawHolyWorldBack({})',c);
 assert.deepEqual(calls,['judgment','orb']);
 assert.equal(code.split('drawHolyOrb(g);').length,2);
 assert.match(code,/function drawHolyWorld\(g\)\{\s*drawRevelationWorld\(g\);\s*drawGungnir\(g\);/);
});
test('at level 60 a rubbing is still accepted and recorded exactly once without promising more experience',async()=>{
 const {c,start,roads,api}=world(),notes=[];start('stillwater');c.p.level=60;
 c.msg=t=>notes.push(t);const j=c.p.story.journal;j.rubbings={stillwater:true};
 const talk=async()=>{assert(roads.talk());await new Promise(setImmediate)};
 await talk();const row=()=>api.archive().rows[2];
 assert.equal(row().status,'ready');assert.equal(row().reward.xp,0);
 await talk();assert.equal(row().status,'completed');assert.equal(row().reward.xp,0);
 assert(!notes.join(' ').includes('EXP'));const receipt=j.surveys.stillwater;
 const i=row().id.split(':')[2];assert.equal(receipt.paid[i],200);assert.equal(receipt.atCap[i],true);
 const copy=JSON.stringify(receipt);await talk();assert.equal(c.p.xp,0);assert.equal(JSON.stringify(receipt),copy);
});
