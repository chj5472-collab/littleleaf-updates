'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');

// Drive the live cutscene clock. Record actual draw sources rather than comparing pixels.
function harbor(job,sex='female'){
 const noop=()=>{},gradient=()=>({addColorStop:noop}),links=[],requests=[],transfers=[],frames=[],errors=[];
 const chart=new Set(),arrivals=new Set();
 let key,dialog,next,now=0,lines;
 const ctx=new Proxy({
  createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:24}),
  getImageData:()=>({data:new Uint8ClampedArray(418*236*4)}),
  drawImage(source){
   if(source.worn)frames.push([dialog.label,source.worn]);
   // A chart sign is printed in one pass, the arrival title one glyph at a time.
   if(source.text?.length)(source.text.length===1?chart:arrivals).add(source.text.join(''));
  }
 },{get:(target,k)=>target[k]??noop});
 const document={addEventListener:noop,body:{append:noop},getElementById:noop,createElement(name){
  if(name==='canvas'){
   const text=[],context=Object.create(ctx);
   context.fillText=value=>text.push(value);
   return {style:{},text,getContext:()=>context};
  }
  return dialog={querySelector:()=>({}),style:{},append:noop,remove:noop,setAttribute(_,v){this.label=v},
   showModal(){this.open=true},close(){this.open=false}};
 }};
 const selection={destinationJob:job,items:job?{['pass_'+job]:1}:{}};
 const p={job:null,x:445,y:574,story:{journal:{windhaven:selection}}};
 const clips={};
 for(const action of ['idle','walk'])clips[action]=Array.from({length:6},(_,i)=>({x:30,y:90,surface:{worn:action+i}}));
 const c=vm.createContext({
  document,StoryMotionArt:{actor:noop},AbortController,p,custom:{gender:sex},activeCharacterSlot:0,started:true,menuOpen:false,cam:0,
  console:{warn:(m,e)=>errors.push(e)},performance:{now:()=>now},setTimeout:noop,clearTimeout:noop,
  Image:class{width=1280;height=720;naturalWidth=1280;async decode(){requests.push(this.src)}},
  requestAnimationFrame(fn){next=fn;return 1},cancelAnimationFrame(){next=null},
  addEventListener(type,fn){if(type==='keydown')key=fn},removeEventListener(){key=null},
  MAPS:[{storyId:'windhaven',portals:[]}],Story:{ids:{windhaven:0},paused:false},
  Windhaven:{data:{links,windhaven:{portals:[]}},linksFrom:id=>links.filter(r=>r.from===id)},
  StoryDialogue:{active:()=>false,open(q,mode,confirm){lines=q.fieldLines.join(" ");confirm()}},leafSound:{play:noop},
  LeafStoryOutfit:{maskOf:actor=>actor===p?123:-1},
  LeafFieldPreview:{sync(actual){assert.equal(actual,true);return {sex,mask:123,slot:0,owner:p,clips}}},
  loadMap(i){transfers.push(c.MAPS[i].storyId);p.map=i},
  cameraForPlayer:()=>0,clearHeldInputs:noop,save:noop,hud:noop,msg:noop
 });
 c.window=c;
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/sequence.js','utf8'),c);
 // End the short dock approach synchronously. The clock below only drives
 // the ship and both streams, not the separate field conversation.
 vm.runInContext('StoryEvents',c).play=steps=>{
  assert.deepEqual(Array.from(steps,s=>s.type),['walk','face']);
  assert.equal(steps[0].x,steps[1].dir===1?353:340);
  Object.assign(p,{x:steps[0].x,dir:steps[1].dir});
  return {then:cb=>cb('complete')};
 };
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/windhaven-quests.js','utf8'),c);
 for(const name of ['voyage','harbor']){
  const path=__dirname+'/dist/maps/'+name+'.js';
  vm.runInContext(fs.readFileSync(path,'utf8'),c,{filename:path});
 }
 const port=vm.runInContext('LeafHarbor',c);
 port.install(c.MAPS,c.Story.ids);p.map=c.Story.ids.leafHarbor;
 function tick(n){
  while(next&&n-->0){const fn=next;next=null;fn(now+=100)}
  assert.deepEqual(errors,[]);
 }
 return {port,c,p,selection,frames,transfers,requests,tick,chart,arrivals,
  async board(){
   const place=c.LeafWindhaven.paths[job].town;
   if(!selection.farewellJob){
    p.x=248;assert(port.talk());assert(lines.includes(place));p.x=445;
   }
   assert(port.talk());assert(lines.includes(place));assert(!port.talk());
   await new Promise(setImmediate);tick(0);
   assert(next&&dialog.open&&c.Story.paused);
  },
  skip(){key({code:'Escape',preventDefault:noop,stopImmediatePropagation:noop})},
  closed(){assert(!dialog.open&&!next&&!key&&!c.Story.paused)}
 };
}

// Record the two media streams and the field music gain on the cutscene clock.
function listen(c,volume=.3){
 const events=new EventTarget(),tracks=[],changes=[];
 const ac={get currentTime(){return c.performance.now()/1000}};
 const gain={value:.8,cancelScheduledValues(){},
  setValueAtTime(value,at){this.value=value;changes.push({value,at})}};
 c.leafSound.storyBus=()=>({ac,music:{gain}});
 c.leafSound.sceneVolume=()=>volume;
 c.Audio=class extends EventTarget{
  constructor(src){super();this.src=src;tracks.push(this)}
  paused=true;currentTime=0;readyState=4;
  async play(){this.paused=false;this.dispatchEvent(new Event('playing'))}
  pause(){this.paused=true;this.dispatchEvent(new Event('pause'))}
  removeAttribute(){this.src=''}
  load(){}
 };
 c.document.addEventListener=events.addEventListener.bind(events);
 function hide(hidden){
  c.document.hidden=hidden;events.dispatchEvent(new Event('visibilitychange'));
 }
 return {changes,tracks,ac,hide};
}

for(const [job,sex,seconds] of [['warrior','male',15],['mage','female',17.5],['archer','female',20],['fighter','male',15]]){
 test(job+' boards, sails and walks ashore in the same equipped frames',async()=>{
  const h=harbor(job,sex),{c,p,selection,frames,tick}=h;
  const {tracks,changes,ac}=listen(c);
  await h.board();
  assert.deepEqual(h.requests.filter(x=>x.includes('/voyage/')).sort(),
   [job,'world'].map(name=>'assets/story/voyage/'+name+'.webp').sort());
  tick(120);
  assert(frames.length&&frames.every(([label])=>label.includes('출항')));
  assert.equal(new Set(frames.map(([,id])=>id).filter(id=>id.startsWith('walk'))).size,6);
  assert.deepEqual(tracks.map(s=>s.src),Array(2).fill('assets/story/voyage/'+job+'.ogg'));
  const [intro,score]=tracks;
  assert(!intro.paused&&intro.volume===.3&&score.paused);
  tick(7);assert(intro.volume>0&&score.volume>0);
  tick(seconds*10-18);
  assert(intro.paused&&score.volume===.3&&!score.paused);
  assert.deepEqual(changes.map(m=>m.value),[0]);
  tick(7);
  assert.deepEqual(changes,[{value:0,at:0}]);
  assert(c.Story.paused);assert.equal(p.map,c.Story.ids.leafHarbor);
  const paths=c.LeafWindhaven.paths;
  assert.deepEqual(h.chart,new Set(Object.values(paths).map(path=>path.town)));
  assert.deepEqual([...h.arrivals],[paths[job].town]);
  const landing=new Set(frames.filter(([label])=>label.includes('하선')).map(([,frame])=>frame));
  assert.equal(landing.size,12);
  tick(12);h.closed();
  assert(tracks.every(a=>a.paused&&!a.src));assert.equal(changes.at(-1).value,.8);
  assert.deepEqual(h.transfers,['landing_'+job]);
  const dock=c.MAPS[p.map],edge=dock.fieldLinks[0];
  assert.deepEqual([...dock.fieldLinks].map(e=>e.to),job==='warrior'?['caldeonGate']:[]);
  assert.equal(dock.landingJob,job);assert.equal(p.dir,-1);assert.equal(p.y,574);
  if(edge)assert(p.x>edge.x+edge.rangeX);assert.equal(selection.items['pass_'+job],undefined);
  assert.equal(selection.passageJob,job);assert.equal(selection.arrivedJob,job);
  assert.equal(dock.name,({warrior:'칼데온 왕성항',mage:'아르카나 협곡 선착장',archer:'솔바람 숲 부두',fighter:'청운도 선착장'})[job]);
 });
}
test('a renamed ticket destination is used by the sailing chart and the arrival title',async()=>{
 const h=harbor('mage'),data=h.c.LeafWindhaven,town='별빛 도서관';
 h.c.LeafWindhaven={...data,paths:{...data.paths,mage:{...data.paths.mage,town}}};
 await h.board();h.tick(320);h.closed();
 assert(h.chart.has(town)&&!h.chart.has(data.paths.mage.town));
 assert.deepEqual([...h.arrivals],[town]);
});
test('Escape transfers once from either scene, even on repeat voyages',async()=>{
 const h=harbor('mage');
 for(const ticks of [15,155,260]){
  h.p.map=h.c.Story.ids.leafHarbor;h.p.x=445;
  await h.board();h.tick(ticks);h.skip();h.tick(400);h.closed();
 }
 assert.deepEqual(h.transfers,Array(3).fill('landing_mage'));
});
test('no ticket prevents departure',async()=>{
 const h=harbor('fighter');delete h.selection.items.pass_fighter;
 assert(h.port.talk());h.tick(130);assert(!h.c.Story.paused);
 assert(!h.requests.some(x=>x.includes('/voyage/')));assert.deepEqual(h.transfers,[]);
});
test('changing slot or losing the registered route cancels the old crossing',async()=>{
 for(const change of [h=>h.c.activeCharacterSlot++,h=>delete h.selection.passageJob]){
  const h=harbor('archer');await h.board();h.tick(146);change(h);h.tick(1);h.closed();
  assert.deepEqual(h.transfers,[]);
 }
});

test('buffering and hiding keep the field muted until Escape',async()=>{
 const h=harbor('archer'),{changes,tracks,hide}=listen(h.c);
 await h.board();h.tick(145);
 const [intro,score]=tracks;
 score.currentTime=2.8;h.tick(1);assert.equal(score.currentTime,2.8);
 score.dispatchEvent(new Event('waiting'));assert.equal(changes.at(-1).value,0);
 score.dispatchEvent(new Event('playing'));assert.equal(changes.at(-1).value,0);
 hide(true);assert(score.paused);assert.equal(changes.at(-1).value,0);
 hide(false);assert(!score.paused&&intro.paused);assert.equal(changes.at(-1).value,0);
 h.skip();h.closed();assert.equal(changes.at(-1).value,.8);
 hide(false);assert(score.paused&&intro.paused);
});
test('muted music remains muted across the crossing',async()=>{
 const h=harbor('fighter'),{changes,tracks}=listen(h.c,0);
 await h.board();h.tick(180);
 assert(tracks.every(a=>a.volume===0));assert.deepEqual(changes,[{value:0,at:0}]);
 h.skip();h.closed();
});

test('Escape while preparing or boarding restores the previous field level exactly once',async()=>{
 for(const timing of ['loading','boarding','ended']){
  const h=harbor('warrior'),{changes,tracks}=listen(h.c);
  if(timing==='loading'){
   h.p.x=248;h.port.talk();h.p.x=445;h.port.talk();
  }else{
   await h.board();h.tick(timing==='boarding'?10:155);
   if(timing==='ended')tracks[1].dispatchEvent(new Event('ended'));
  }
  assert.deepEqual(changes.map(c=>c.value),[0]);
  h.skip();await new Promise(setImmediate);h.closed();
  assert.deepEqual(changes.map(c=>c.value),[0,.8]);
  assert(tracks.every(a=>a.paused));
 }
});
