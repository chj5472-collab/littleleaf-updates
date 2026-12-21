'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');

// Drive the live cutscene clock. Record actual draw sources rather than comparing pixels.
function harbor(job,sex='female'){
 const noop=()=>{},gradient=()=>({addColorStop:noop}),links=[],requests=[],transfers=[],frames=[],errors=[];
 let key,dialog,next,now=0,lines;
 const ctx=new Proxy({
  createLinearGradient:gradient,createRadialGradient:gradient,measureText:()=>({width:24}),
  getImageData:()=>({data:new Uint8ClampedArray(418*236*4)}),
  drawImage(source){if(source.worn)frames.push([dialog.label,source.worn])}
 },{get:(target,k)=>target[k]??noop});
 const document={body:{append:noop},getElementById:noop,createElement(name){
  if(name==='canvas')return {style:{},getContext:()=>ctx};
  return dialog={style:{},append:noop,remove:noop,setAttribute(_,v){this.label=v},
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
 return {port,c,p,selection,frames,transfers,requests,tick,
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

for(const [job,sex,seconds] of [['warrior','male',15],['mage','female',17.5],['archer','female',20],['fighter','male',15]]){
 test(job+' boards, sails and walks ashore in the same equipped frames',async()=>{
  const h=harbor(job,sex),{c,p,selection,frames,tick}=h;
  await h.board();
  assert.deepEqual(h.requests.filter(x=>x.includes('/voyage/')).sort(),
   [job,'world'].map(name=>'assets/story/voyage/'+name+'.webp').sort());
  tick(120);
  assert(frames.length&&frames.every(([label])=>label.includes('출항')));
  tick(seconds*10-4);
  assert(c.Story.paused);assert.equal(p.map,c.Story.ids.leafHarbor);
  const landing=new Set(frames.filter(([label])=>label.includes('하선')).map(([,frame])=>frame));
  assert.equal(landing.size,12);
  tick(12);h.closed();
  assert.deepEqual(h.transfers,['landing_'+job]);
  const dock=c.MAPS[p.map],edge=dock.fieldLinks.find(e=>e.to==='leafHarbor');
  assert.equal(dock.landingJob,job);assert.equal(p.dir,-1);assert.equal(p.y,574);
  assert(p.x<edge.x-edge.rangeX);assert.equal(selection.items['pass_'+job],undefined);
  assert.equal(selection.passageJob,job);assert.equal(selection.arrivedJob,job);
  assert.equal(dock.name,({warrior:'칼데온 왕성항',mage:'아르카나 협곡 선착장',archer:'솔바람 숲 부두',fighter:'청운도 선착장'})[job]);
 });
}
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
