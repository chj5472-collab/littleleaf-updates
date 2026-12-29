'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.LEAF_STORY_DEV||__dirname;
const {world,flush}=require(path.join(root,'second-sim.cjs'));
const scripts=['road-voices','road-cases','witnesses','field-stories'].map(name=>{
 const filename=path.join(root,'dist/events',name+'.js');
 return new vm.Script(fs.readFileSync(filename,'utf8'),{filename});
});
const copy=x=>JSON.parse(JSON.stringify(x));
const clean=s=>typeof s==='string'&&s.trim()&&!s.includes('undefined');
function checkScript(event,choice,roads){
 assert(event&&clean(event.title)&&clean(event.npc)&&clean(event.question));
 assert(roads.dialogueFace(event.npc),event.npc);
 assert.equal(event.choices.length,2);
 assert.notEqual(event.choices[0].text,event.choices[1].text);
 assert.notEqual(event.choices[0].target,event.choices[1].target);
 for(const [lines,min,max] of [[event.intro,6,10],[choice.start,2,4],[choice.end,4,8]]){
  assert(lines.length>=min&&lines.length<=max,event.title);
  for(const line of lines)assert(clean(line)&&line.length<=65,line);
 }
 assert(clean(choice.text)&&choice.text.length<=16,choice.text);
 assert(clean(choice.target)&&choice.target.length<=8,choice.target);
 assert(clean(choice.echo),choice.echo);
}
function checkLines(lines,expected,npc){
 let pos=0;
 for(const s of expected){
  const hero=s.startsWith('@'),line=hero?s.slice(1):s;
  const found=lines.findIndex((v,i)=>i>=pos&&v.line===line);
  assert(found>=pos,'빠진 대사 · '+line);
  assert.equal(lines[found].speaker,hero?'모험가':npc,line);pos=found+1;
 }
}
function strike(c,job,t){
 const f=c.LeafFieldStories,dir=t.turn||1;
 c.p.y=t.y;c.p.x=t.cx-dir*70;c.p.dir=dir;
 if(job==='fighter')return f.hand(1,105);
 return f.projectile({x:t.cx+dir*42,y:t.cy,dir,life:1,kind:job==='mage'?'bolt':'arrow'},t.cx-dir*42,t.cy);
}
function finishTargets(c,job,n,map){
 const f=c.LeafFieldStories;
 for(let tries=0;tries<n*100;tries++){
  const a=f.field(),hits=a.mark.hits;
  if(hits===n)return;
  c.time+=.22;
  const t=f.target(a);
  assert(t&&t.n===n&&Number.isFinite(t.cy)&&t.cx>0&&t.cx<map.width,'과녁 좌표와 개수');
  assert.equal(t.k,hits);
  if(t.y!==c.GROUND)assert(map.platforms.some(b=>b.y===t.y&&b.x<=t.x&&b.x+b.w>=t.x));
  if(!t.open){
   assert(t.rhythm);assert(!strike(c,job,t));assert.equal(a.mark.hits,hits);
   continue;
  }
  if(t.turn)assert(!strike(c,job,{...t,turn:-t.turn}),'반대 방향의 주문');
  if(job==='archer')assert(!strike(c,job,{...t,cy:t.cy+100}),'빗나간 화살');
  if(job==='fighter')assert(!strike(c,job,{...t,cx:t.cx+250}),'손이 닿지 않는 거리');
  assert.equal(a.mark.hits,hits);
  assert(strike(c,job,t));assert.equal(f.field().mark.hits,hits+1,'한 동작당 한 번만 처리');
 }
 assert.fail('과녁을 다 맞힐 수 없어요.');
}
for(const job of ['mage','archer','fighter']){
 // Keep the immutable map layout per class. The default serial runner gives
 // each branch a fresh character, active slot, event log and save snapshot.
 const c=world(job);for(const s of scripts)s.runInContext(c);
 const {LeafJobChapters:chap,LeafRoads:roads,LeafFieldStories:f}=c;
 const keys=chap.paths[job],fresh=copy(c.p);
 assert.equal(keys.length,4);
 for(const [part,key] of keys.entries()){
  const events=c.LeafWitnesses[key];
  assert.equal(events.length,5,key);
  for(let i=1;i<=5;i++)for(const pick of [0,1]){
   const event=events[i-1],choice=event.choices[pick];
   test(job+' · '+key+' '+i+' · '+event.title+' · '+choice.text,async()=>{
    checkScript(event,choice,roads);
    const p=c.p=copy(fresh);
    Object.assign(c,{time:30,xp:0,activeCharacterSlot:0,menuOpen:null,mobs:[],action:null,started:true});
    Object.assign(p,{job,level:10+part*5+i-1,hp:150,y:c.GROUND,dir:1,vx:0,vy:0});
    const step=2*i,ledger=p.story.journal.pilgrimage={};
    for(const id of keys.slice(0,part))ledger[id]={step:13,count:0,seen:[]};
    ledger[key]={step,count:0,seen:[]};
    const api=chap.active(),q=api.current(),map=c.MAPS[c.Story.ids[q.map]];
    assert.equal(api.key,key);assert.equal(q.kind,'inspect');assert.equal(q.total,1);
    assert.equal(map.journey.i,i);
    c.loadMap(c.Story.ids[q.map]);p.x=map.width/2;
    let selected=0,saved;const spoken=[],menus=[];
    const entry=()=>chap.log().find(row=>row.id===q.id);
    c.save=()=>{saved=copy(c.p);return true};
    c.StoryEvents.play=async steps=>{
     for(const part of steps){
      if(part.type==='dialogue')spoken.push(...part.lines);
      if(part.type==='choice'){selected++;menus.push(part);part.select(pick)}
     }
     return 'complete';
    };
    // Take the actual single clue through its Space interaction. The event
    // cannot pay or advance until the selected objects and report are done.
    assert(roads.talk());await flush();
    assert.equal(selected,1);assert.equal(api.current().id,q.id);
    assert.equal(menus[0].prompt,event.question);assert.deepEqual(Array.from(menus[0].options),Array.from(event.choices,v=>v.text));
    assert.equal(c.xp,0);checkLines(spoken,['@'+q.line,...event.intro,...choice.start],event.npc);
    assert.equal(saved.story.journal.witnesses[q.id].pick,pick);
    assert.equal(saved.story.journal.witnesses[q.id].hits,0);
    c.p=copy(saved);
    const pending=f.field();
    assert.equal(pending.key,key);assert.equal(pending.i,i);assert.equal(pending.choice.target,choice.target);
    const n=f.target(pending).n;
    assert(Number.isInteger(n)&&n>0);
    assert.equal(entry().status,'active');assert.equal(entry().objectives[0].total,n);
    assert(entry().objectives[0].label.includes(choice.target));
    const target=f.target(pending);
    c.p.hp=0;assert(!strike(c,job,target));c.p.hp=150;
    assert.equal(pending.mark.hits,0);
    finishTargets(c,job,n,map);
    assert.equal(f.field().mark.hits,n);assert.equal(c.xp,0);
    assert.equal(api.current().id,q.id);
    assert.equal(saved.story.journal.witnesses[q.id].hits,n);
    assert(!f.target(f.field()));assert.equal(entry().status,'ready');assert.equal(entry().npc,event.npc);
    c.p.x=0;c.p.y=c.GROUND;chap.conclude();await flush();
    assert.equal(c.xp,0,'멀리서 보고할 수 없음');assert.equal(api.current().id,q.id);
    c.p=copy(saved);Object.assign(c.p,{x:map.width/2,y:c.GROUND});
    assert(chap.conclude());await flush();
    checkLines(spoken,choice.end,event.npc);
    assert.equal(selected,1);
    assert.equal(c.xp,Math.round(c.xpToNextLevel(q.level)*.2));
    assert.equal(api.current().id,api.plan().rows[step+1].id);
    assert.equal(saved.story.journal.pilgrimage[key].step,step+1);
    assert.equal(entry().status,'completed');assert(entry().description.includes(choice.echo));
    assert.equal(entry().objectives[0].label,choice.text);assert(!f.field());
    const reward=c.xp;
    assert(!chap.conclude());await flush();
    assert.equal(c.xp,reward);assert.equal(selected,1);
   });
  }
 }
}


function atMarker(){
 const c=world('mage');for(const s of scripts)s.runInContext(c);
 const key='stillwater';
 Object.assign(c,{time:0,action:null,activeCharacterSlot:0});
 Object.assign(c.p,{job:'mage',level:10,y:c.GROUND,vx:0,vy:0});
 c.p.story.journal.pilgrimage={[key]:{step:2,count:0,seen:[]}};
 const api=c.LeafJobChapters.active(),q=api.current(),map=c.MAPS[c.Story.ids[q.map]],f=c.LeafFieldStories;
 c.loadMap(c.Story.ids[q.map]);c.p.x=f.speakerX();
 return {c,f,api,q,map,roads:c.LeafRoads};
}
test('the speaker accepts Space at their feet and directs the player down from above',async()=>{
 const {c,f,api,q,roads}=atMarker();
 c.p.y=c.GROUND-120;assert.equal(f.guide(f.field())[0],'dropThrough');
 c.p.y=c.GROUND;
 let saved;
 c.save=()=>{saved=copy(c.p)};
 c.StoryEvents.play=async()=> 'cancel';
 assert(roads.talk());await flush();assert(!f.field().choice);assert.equal(c.xp,0);
 assert.equal(c.LeafJobChapters.tally(api.key),1);
 c.p=copy(saved);assert.equal(f.guide(f.field())[0],'talk');
 c.StoryEvents.play=async list=>{list.find(i=>i.type==='choice')?.select(1);return 'complete'};
 assert(roads.talk());await flush();assert.equal(f.field().mark.pick,1);
 assert.equal(api.current().id,q.id);assert.equal(c.xp,0);
});
test('gathering at the outer node remains available with an active choice',async()=>{
 const {c,f,q,map,roads}=atMarker();
 c.StoryEvents.play=async list=>{list.find(i=>i.type==='choice')?.select(0);return 'complete'};
 assert(roads.talk());await flush();assert(f.field().choice);
 c.LeafMaterials={get:id=>({id,name:id})};
 const mineral=roads.gatherNodes(map).find(a=>Math.abs(a.x-map.width/2)>210);
 c.p.x=mineral.x;assert(roads.beginGather(q));assert.equal(c.xp,0);
});
test('changing slot, map or character, and death discard pending choices and reports',async()=>{
 for(const interrupt of [g=>g.activeCharacterSlot++,g=>g.p.map++,g=>g.p=copy(g.p),g=>g.p.hp=0]){
  for(const stage of [0,1]){
   const {c,f,q,roads}=atMarker(),hero=c.p;
   c.StoryEvents.play=async list=>{
    const menu=list.find(i=>i.type==='choice');if(menu)menu.select(0);
    if(!stage||!menu&&f.field().mark.hits)interrupt(c);
    return 'complete';
   };
   assert(roads.talk());await flush();
   if(stage){
    const a=f.field();a.mark.hits=f.target(a).n;
    assert(roads.talk());await flush();
   }else assert(!hero.story.journal.witnesses?.[q.id]);
   assert.equal(c.xp,0);assert.equal(hero.story.journal.pilgrimage.stillwater.step,2);
  }
 }
});
