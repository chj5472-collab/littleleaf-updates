'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
let html=read('../overlay/dist/index.html');
for(const [path,a,b] of JSON.parse(read('rules.json')))if(path==='index.html')html=html.replace(a,()=>b);
const files=Array.from(html.matchAll(/src="(maps\/[-a-z]+\.js)"/g),m=>m[1]);
function setup(){
 const p={level:8,x:220,y:574,hp:40,mp:50,story:{id:'paths',place:'camp',status:'ready',history:{},count:0,items:[]}};
 const events=new EventTarget(),noop=()=>{},dialogues=[],minimap=[];
 const w=vm.createContext({
  p,MAPS:[{},...['warrior','mage','archer','fighter'].map(job=>({job,room:true,width:1920}))],
  JOB_GATE:0,ROUTES:{warrior:1,mage:2,archer:3,fighter:4},GROUND:574,W:1280,H:720,cam:0,
  now:0,activeCharacterSlot:0,started:true,menuOpen:false,mobs:[],bindings:{},save:noop,hud:noop,msg:noop,
  StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false,open:(...a)=>dialogues.push(a)},
  StoryActors:{markNpc:x=>minimap.push(x)},maxHP:()=>100,maxMP:()=>120,cameraForPlayer:()=>0,
  performance:{now:()=>w.now},Image:class{},CustomEvent,addEventListener:events.addEventListener.bind(events),
  removeEventListener:events.removeEventListener.bind(events),dispatchEvent:events.dispatchEvent.bind(events)
 });
 w.window=w;
 for(const f of ['gear/model.js','gear/ledger.js',...files,'events/springs.js'])vm.runInContext(read('dist/'+f),w,{filename:f});
 const s=vm.runInContext(read('story.js')+'\nStory',w);
 s.register(w.MAPS);s.installPaths(w.MAPS);
 const field=w.LeafWindhavenField;
 function enter(place){
  const m=w.MAPS[p.map=s.ids[place]];
  field.arrive(m);w.LeafSprings.arrive();return m;
 }
 const town=enter('windhaven');
 return {p,w,field,s,town,enter,dialogues,minimap};
}
test('Windhaven appends after the overlook, with independent entrance, plaza and five NPC pins',()=>{
 const {w,s,field,town,minimap}=setup();
 assert.equal(s.ids.windhaven,s.ids.ridge+1);
 const count=w.MAPS.length;field.install(w.MAPS,s.ids,w.JOB_GATE);
 assert.equal(w.MAPS.length,count);
 assert.deepEqual([town.width,town.height,town.entry.x,town.entry.y,town.camera.maxX],[5400,720,220,574,4120]);
 for(const p of [town.plaza,town.returnPoint,town.revivePoint,town.spring])assert.deepEqual([p.x,p.y],[2700,574]);
 field.foreground({},'windhaven',-1800,1200,0,null);
 assert.deepEqual(minimap.sort((a,b)=>a-b),[1070,1550,2000,3050,3390]);
 const points=[...town.npcs,town.spring,...town.portals].sort((a,b)=>a.x-b.x);
 for(let i=1;i<points.length;i++)assert(points[i-1].x+points[i-1].rangeX<points[i].x-points[i].rangeX);
});
test('Six town exits and fourteen round trips retain story keys, job destinations and valid landings',()=>{
 const {field,w,town}=setup();
 assert.equal(town.portals.length,6);
 assert.equal(field.data.links.length,28);
 assert.equal(new Set(field.data.links.map(e=>e.id)).size,28);
 for(const edge of field.data.links){
  const a=w.MAPS[field.indexOf(edge.from)],b=w.MAPS[field.indexOf(edge.to)];
  assert(a.fieldLinks.includes(edge),edge.from);assert(edge.x>=0&&edge.x<=a.width);
  const back=b.fieldLinks.find(r=>r.to===edge.from);assert.ok(back,edge.id);
  const dest=field.arrival(edge.from,edge.to);
  assert(dest.x>0&&dest.x<b.width&&dest.y===574,edge.id);
  assert(Math.abs(dest.x-back.x)>back.rangeX,edge.id);
 }
 assert.equal(field.arrival('wind','windhaven',true).x,220);
 assert.equal(field.arrival('wind','windhaven').x,300);
 assert.equal(field.arrival('cave','windhaven'),null);
});
test('Shop boundaries, original dialogue, camp identity and slot-safe follow-up',()=>{
 const {p,w,field,s,town,dialogues,enter}=setup();
 assert.equal(town.shops.length,4);
 for(const shop of town.shops){
  const n=field.npc(shop.target);
  assert.equal(n.x,shop.x);assert.equal(n.npcId,shop.target);
  assert.equal(s.shopAt(shop.x+80,594).target,n.npcId);
  assert.equal(s.shopAt(shop.x-81,574),null);
  p.x=n.x;let trades=0;
  assert(field.greet(s.shopAt(),()=>trades++));
  const [q,mode,finish]=dialogues.pop();
  assert.equal(q.npc,n.npcName);assert.equal(mode,'field');
  assert.equal(q.npcId,n.npcId);assert(q.fieldLines.length>1);
  finish();assert.equal(trades,1);
  w.activeCharacterSlot=1;finish();assert.equal(trades,1);w.activeCharacterSlot=0;
 }
 p.x=3050;assert(field.talk());assert.equal(dialogues.pop()[0].npcId,'leon');
 field.bind({talk:id=>id==='leon'});assert(field.talk());assert.equal(dialogues.length,0);
 enter('camp');p.x=922;assert(field.greet(s.shopAt()));assert.equal(dialogues.pop()[0].npc,'타라');
});
test('First registration retains the crest past the 1.2 s controller state, then restores the interaction prompt',()=>{
 const {w,field,town,p,enter}=setup(),springs=w.LeafSprings;
 p.x=town.spring.x;springs.tick();assert(field.canPrompt());
 assert(springs.interact());assert.equal(springs.snapshot().state,'activate');assert(!field.canPrompt());
 w.now=1210;springs.tick();assert.equal(springs.snapshot().state,'near');assert(!field.canPrompt());
 w.now=2500;assert(field.canPrompt());p.mp=1;
 assert(springs.interact());assert.equal(springs.snapshot().state,'heal');
 w.now+=1210;springs.tick();assert(field.canPrompt());
 for(const kind of ['return','revive']){assert(springs.land(kind));assert(!field.canPrompt())}
 const initial=JSON.stringify(p.story);
 enter('village');p.x=1306;springs.tick();assert(field.canPrompt());
 field.previewSpring();assert(!field.canPrompt());assert.equal(JSON.stringify(p.story),initial);
 for(const id of ['fire','ruins']){
  enter(id);assert.equal(springs.snapshot().state,'dry');assert(!springs.interact());
 }
 assert.equal(JSON.stringify(p.story),initial);
});
test('All three crystals sit on walkable terrain, separate from the discovery marker and the live boss',()=>{
 const {w,s,p,enter,field}=setup(),map=enter('crystal'),before=JSON.stringify(p.story);
 const points=[...map.corruptions,map.caveEntrance];
 assert.deepEqual(points.map(q=>q.objectId),['corruption_01','corruption_02','corruption_03','crystal_cave_entrance']);
 for(const q of points)assert(q.y===574||map.platforms.some(b=>b.y===q.y&&q.x-56>=b.x&&q.x<=b.x+b.w),q.objectId);
 assert.equal(map.caveEntrance.x,map.fieldLinks.find(e=>e.to==='cave').x);
 for(const i of [0,1,2])field.inspectSample(i);
 assert.equal(JSON.stringify(p.story),before);
 assert.equal(w.MAPS[s.ids.cave].corruptions,undefined);
});
test('Seven sound cues, field and portrait images and the two atlas assets are runtime files',()=>{
 const {field,town}=setup();
 assert.equal(field.data.springStates.length,7);
 const root=__dirname+'/dist/';
 for(const name of field.data.springStates)
  assert.equal(fs.readFileSync(root+'assets/story/springs/'+name+'.ogg').toString('ascii',0,4),'OggS');
 for(const file of [town.atlas.icon,town.atlas.view,...town.npcs.map(n=>n.portrait.src),
   ...['west','plaza','east','cast','roots','corruption'].map(s=>'assets/story/windhaven/'+s+'.webp')])
  assert.equal(fs.readFileSync(root+file).toString('ascii',8,12),'WEBP',file);
});
test('Dry spring waits for approach and sounds once per visit, without a new registration',()=>{
 const {w,field}=setup(),played=[];
 const ac={currentTime:0,createGain:()=>({gain:{setTargetAtTime(){}},connect(){},disconnect(){}}),
  createBufferSource:()=>({connect(){},stop(){},disconnect(){},start(){played.push(this.buffer)}})};
 const s=field.data.springs.spring_sunleaf;
 const mixer=vm.runInContext('WindhavenArt.LifeSpringArt',w).sound(ac,{}, {idle:'loop',dry:'dry'});
 for(const dx of [-1050,-360,-110])mixer.update(s,dx,'dry',1);
 assert.deepEqual(played,['loop']);
 for(const dx of [-105,-3,500,650,0])mixer.update(s,dx,'dry',1);
 assert.deepEqual(played,['loop','dry']);
 mixer.update(s,5,'dry',2);assert.deepEqual(played,['loop','dry','dry']);mixer.dispose();
});
test('offscreen names are omitted, visible nameplates stay within the viewport, and camp labels use the actor position',()=>{
 const {field,w,enter,p}=setup();
 const labels=[],g=new Proxy({measureText:t=>({width:t.length*16}),translate(x){this.x=x},fillText(t){labels.push([t,this.x])}},{get:(o,k)=>o[k]??(()=>{})});
 w.keyName=k=>k;w.bindings.talk='Space';
 field.foreground(g,'windhaven',1070,1280,0,null);
 assert.equal(labels.length,3);
 for(const [name,x] of labels)assert(x>=1070+name.length*8+15&&x<=2350-name.length*8-15,name);
 labels.length=0;
 const camp=enter('camp');p.x=922;field.merchantTag(g,camp.campMerchant,0,1280);
 assert.deepEqual(labels,[['타라 · 야영지 상인  Space',856]]);
 w.StoryDialogue.active=()=>true;
 field.merchantTag(g,camp.campMerchant,0,1280);assert.equal(labels.length,1);
});
