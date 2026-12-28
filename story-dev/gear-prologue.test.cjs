'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const text=name=>fs.readFileSync(path.join(__dirname,'dist',name),'utf8');
const ids=['sleep','wake','palm'];
const motions=ids.map(id=>require('../art-source/story/motions/anchors/'+id+'-anchors.json').motions[id]);
function context(){
 const w=vm.createContext({atob,Path2D:class {}});
 w.window=w;
 for(const file of ['model.js','prologue-data.js','prologue.js','story-outfit.js'])vm.runInContext(text('gear/'+file),w);
 return w;
}
test('packed gear frame and real prologue cue agree at the beginning and end of all 96 cells',()=>{
 const w=context(),art=vm.runInContext(text('maps/story-motion-art.js')+'\nStoryMotionArt',w);
 for(const [sex,hidden] of [['male',16],['female',11]]){
  const frames=w.PrologueFrames[sex];
  assert.equal(frames.length,48);
  assert.equal(frames.filter(f=>f.hidden).length,hidden);
  assert.equal(frames.reduce((ms,f)=>ms+f.ms,0),8000);
  for(const [i,c] of motions.flatMap(m=>m[sex]).entries()){
   const f=frames[i],rise=c.motionId==='palm'&&c.k>=5;
   assert.deepEqual([f.motionId,f.k,f.ms,f.occlusion],[c.motionId,c.k,c.ms,c.occlusion]);
   assert.deepEqual([f.sx,f.sy],[400*c.k+(c.motionId==='palm'?4800:0),c.motionId==='wake'?400:0]);
   assert.equal(f.hidden,!!(c.farHandHidden||c.freeHandEstimated));
   for(const edge of [0,c.ms-1]){
    const cue={id:rise?'rise':c.motionId,ms:c.startMs+edge-(rise?1100:0)};
    assert.deepEqual([...art.pose(cue)],[f.motionId,f.k]);
   }
   const tags=new Set();
   w.PrologueInspector.runs(f,(tag,x,y,n)=>{
    assert.ok(x+n<=400&&y<400&&n>0);tags.add(tag);
   });
   for(const bit of [4,8,16,32])assert.ok(tags.has(bit));
   assert.equal(tags.has(17),!f.hidden);
   if(c.motionId==='palm'&&c.k>=1&&c.k<=5){
    assert.equal(f.occlusion,sex==='male'?'inspectNear':'inspectFar');
    assert.equal(f.hidden,sex==='male');
   }
  }
 }
 assert.deepEqual([...art.pose({id:'palm',ms:9999})],['palm',4]);
 assert.deepEqual([...art.pose({id:'rise',ms:0})],['palm',5]);
 assert.deepEqual([...art.pose({id:'rise',ms:900})],['palm',11]);
 assert.deepEqual([...art.pose({id:'sleep',ms:3600})],['sleep',0]);
});
test('e144e21 keeps 128 selections across 96 bare-hand poses, skip and field return',()=>{
 const w=context(),E=w.LeafEquipment;
 const p={coins:45,equipment:{weapon:'job-item'}};
 const model=E.create({player:p,slot:0,trial:true,stats:{cotton_gloves:{attackPct:1},worn_leather_shoes:{walkPct:1}}});
 model.grantOnce({slot:0,rewardKey:'story.knife',quantity:1});
 E.ids.slice(1).forEach(id=>model.receive(id));
 const link=w.createStoryEquipmentLink(model);
 for(let mask=0;mask<128;mask++){
  assert.equal(model.select(mask),mask);
  assert.equal(w.LeafStoryOutfit.maskOf(p,127),mask);
  const before=JSON.stringify(p),stats=JSON.stringify(model.getBonuses(0));
  if(mask===127)assert.deepEqual({...model.getBonuses(0)},{attackFlat:4,attackPct:2,walkPct:1});
  for(const sex of ['male','female'])for(const f of w.PrologueFrames[sex]){
   const order=[],g={save(){},restore(){},translate(){},scale(){},drawImage(){order.push('body')}};
   const plan=w.PrologueParts.drawStoryFrame(g,{motionId:f.motionId,mask:w.LeafStoryOutfit.maskOf(p),
    drawBack(){order.push('back')},drawOutfit(){order.push('outfit')},drawWeapon(){assert.fail('blade')}});
   assert.deepEqual(order,['back','body','outfit']);
   assert.deepEqual({...plan},{mask,weaponVisible:false,weapon:null});
   assert.equal(JSON.stringify(link.bonus(0,null)),stats);
   assert.equal(E.appearance(model.equippedMask(),{motionId:'idle'}).weapon,mask&1?'iron_dagger':'worn_dagger');
  }
  assert.equal(JSON.stringify(p),before);
 }
});
test('F8 controls seek, play, flip, compare hands and survive a late image without touching the parent',async()=>{
 const w=context(),html=text('gear/prologue.html'),nodes={},pending=[],draws=[];
 function node(){return {dataset:{},children:[],setAttribute(a,b){this[a]=String(b)},append(n){this.children.push(n)},getContext(){return {clearRect(){}}}}}
 const group={};
 for(const key of ['sex','start'])group[key]=Array.from(html.matchAll(new RegExp('data-'+key+'="([^"]+)"','g')),m=>({...node(),dataset:{[key]:m[1]}}));
 w.document={createElement:node,getElementById:id=>nodes[id]??=node(),querySelectorAll:sel=>group[sel.slice(6,-1)]};
 w.Image=class{decode(){return new Promise(done=>pending.push(done))}};
 w.requestAnimationFrame=cb=>w.cb=cb;
 w.PrologueParts={...w.PrologueParts,ready:()=>Promise.resolve()};
 w.PrologueInspector={poses:w.PrologueFrames,renderer:img=>(target,f,mask,dir,inspect)=>draws.push([img.src,f.motionId,f.k,mask,dir,inspect])};
 for(const [,js] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))vm.runInContext(js,w);
 const tick=()=>new Promise(resolve=>setImmediate(resolve));
 group.sex[1].onclick();pending[1]();await tick();
 pending[0]();await tick();
 group.start[3].onclick();nodes.prev.onclick();nodes.flip.onclick();nodes.zone.onclick();
 assert.deepEqual(draws.at(-1),['../assets/story/motions/female.webp','palm',4,127,-1,true]);
 nodes.slots.children[0].onclick();
 assert.equal(draws.at(-1)[3],126);
 nodes.next.onclick();assert.equal(draws.at(-1)[2],5);
 nodes.frame.oninput({target:{value:'47'}});nodes.play.onclick();
 w.cb(10);w.cb(210);w.cb(340);assert.equal(draws.at(-1)[2],1);
 w.studioHidden=true;w.cb(810);assert.equal(draws.at(-1)[2],1);
 w.offerOutfit('female',19);nodes.mine.onclick();
 assert.deepEqual(draws.at(-1),['../assets/story/motions/female.webp','sleep',1,19,-1,false]);
 assert.equal(nodes.slots.children[4]['aria-pressed'],'true');
 assert.equal(nodes.slots.children[5]['aria-pressed'],'false');
 nodes.hunting.onclick();assert.equal(draws.at(-1)[3],127*16385);
 assert.match(nodes.status.textContent,/자수정 송곳니 숨김/);
 nodes.slots.children[0].onclick();assert.equal(draws.at(-1)[3],127*16385-16384+128);
 nodes.premium.onclick();assert.equal(draws.at(-1)[3],16383);
 assert.match(nodes.status.textContent,/강철 사냥칼 숨김/);
 nodes.slots.children[0].onclick();assert.equal(draws.at(-1)[3],16383-128);
 nodes.standard.onclick();assert.equal(draws.at(-1)[3],127);
 w.offerOutfit('female',129);nodes.mine.onclick();
 assert.equal(draws.at(-1)[3],129);assert.equal(nodes.slots.children[0].textContent,'강철 사냥칼');
 assert.equal(w.makeLeafOutfit,undefined);
 assert.doesNotMatch(html+text('gear/prologue.js'),/\b(parent|localStorage|sessionStorage|indexedDB|makeLeafOutfit)\b/);
});

test('actual story clock controls the renderer, including held poses, delayed sheets, skip and retrigger',()=>{
 const w=context(),images=[],draws=[],renders=[],queue=new Map(),map={yard:true};
 let serial=0;
 w.Image=class{
  set src(path){
   images.push(this);this.srcPath=path;
   this.complete=false;this.naturalWidth=9600;this.naturalHeight=800;
  }
 };
 w.requestIdleCallback=fn=>{queue.set(++serial,fn);return serial};
 w.cancelIdleCallback=k=>queue.delete(k);
 w.document={createElement:()=>({})};
 w.PrologueInspector={poses:w.PrologueFrames,renderer:sheet=>(c,f,mask)=>{
   renders.push([sheet.srcPath,f.motionId,f.k,mask]);c.tag=renders.at(-1);
 }};
 vm.runInContext(text('gear/story-outfit.js'),w);
 const art=vm.runInContext(text('maps/story-motion-art.js')+'\nStoryMotionArt',w);
 const p={story:{id:'dream',prologue:'wake'},x:456,y:574,dir:-1};
 const g={save(){},restore(){},translate(x,y){assert.deepEqual([x,y],[456,574])},
  scale(x,y){assert.deepEqual([x,y],[-1,1])},drawImage(c,...args){draws.push([c.tag,...args])}};
 let sex='male',mask=17;
 const live=w.LeafStoryOutfit.connect(art,()=>mask);
 const show=(id,ms)=>live.player(g,p,sex,map,{id,ms});
 const [sheet]=live.images(map,sex,p.story);
 assert.equal(images.length,1);
 assert.ok(show('sleep',0));assert.equal(draws.length,0);
 sheet.complete=true;
 assert.ok(show('sleep',0));assert.equal(queue.size,1);
 assert.deepEqual(draws[0][0],['assets/story/motions/male.webp','sleep',0,17]);
 const unit=124*.85/338;
 assert.deepEqual(draws[0].slice(1),[-280*unit,-472*unit,560*unit,520*unit]);
 for(const [id,cb] of queue){queue.delete(id);cb()}
 assert.equal(renders.length,2);
 show('sleep',320);assert.equal(renders.length,2);
 show('wake',2399);show('palm',1100);
 const n=renders.length;
 for(let i=0;i<200;i++)show('palm',2000+i);
 assert.equal(renders.length,n);assert.equal(draws.at(-1)[0][2],4);
 show('rise',0);assert.equal(draws.at(-1)[0][2],5);
 mask=32;show('rise',0);assert.equal(draws.at(-1)[0][3],32);
 mask=1;show('rise',899);assert.equal(draws.at(-1)[0],undefined);
 assert.equal(draws.at(-1)[1],9200);
 mask=127;sex='female';const [next,hat]=live.images(map,sex,p.story);
 assert.equal(images.length,3);assert.equal(hat.srcPath,'gear/village.webp');
 next.complete=true;show('wake',0);assert.equal(draws.at(-1)[0][3],125);
 hat.complete=true;show('wake',0);
 assert.deepEqual(draws.at(-1)[0],['assets/story/motions/female.webp','wake',0,127]);
 const count=draws.length;p.story.prologue='walk';
 assert.equal(show('wake',99),false);assert.equal(draws.length,count);assert.equal(queue.size,0);
 p.story.prologue='wake';show('sleep',0);
 assert.deepEqual(draws.at(-1)[0],['assets/story/motions/female.webp','sleep',0,125]);
 assert.equal(live.player(g,p,sex,{},null),false);
});

test('unowned, wrong-slot and pending equipment never become story layers',()=>{
 const {maskOf}=context().LeafStoryOutfit;
 assert.equal(maskOf({},17),17);assert.equal(maskOf({job:'archer'},17),0);
 const gear={version:1,equipped:{blade:'bad',hat:'missing',gloves:'1',boots:'2',cape:'3'},
  inventory:[{uid:'bad',itemId:'cotton_gloves'},{uid:'1',itemId:'cotton_gloves'},
   {uid:'2',itemId:'worn_leather_shoes',pending:true},{uid:'3',itemId:'faded_cloak'}]};
 const original=JSON.stringify(gear);
 assert.equal(maskOf({gear},127),80);
 assert.equal(maskOf({gear:{...gear,version:7}},127),0);
 assert.equal(maskOf({gear,job:'mage'},127),0);
 assert.equal(JSON.stringify(gear),original);
});

test('real prologue sequencing returns to field once after completion or Escape from every pose',async()=>{
 const source=fs.readFileSync(path.join(__dirname,'story.js'),'utf8');
 for(const stop of ['sleep','wake','palm','rise','complete']){
  const w=context(),p={x:456,y:574,map:0,dir:1,vx:0,vy:0,story:{id:'dream'},equipment:{weapon:'kept'},coins:45};
  const E=w.LeafEquipment,model=E.create({slot:0,trial:true,player:p});
  E.ids.forEach(id=>model.receive(id));model.select(127);
  const original=JSON.stringify([p.gear,p.coins,p.equipment,model.getBonuses(0)]);
  let now=0,raf,key,saves=0;
  const node=()=>({style:{},classList:{add(){},remove(){}},setAttribute(){},toggleAttribute(){},focus(){},
   querySelector:node,append(){},showModal(){},close(){}});
  const map={storyId:'homeYard',width:2000,yard:true};
  Object.assign(w,{document:{body:node(),createElement:node,getElementById:node,addEventListener(){}},p,MAPS:[map],
   Story:{ids:{homeYard:0},here:()=>true},custom:{name:'모험가'},bindings:{},cam:0,W:1280,H:720,WORLD:2000,GROUND:574,
   menuOpen:false,started:true,action:null,performance:{now:()=>now},clearHeldInputs(){},cameraForPlayer:()=>0,
   save(){saves++},hud(){},requestAnimationFrame(fn){raf=fn;return 1},cancelAnimationFrame(){raf=null},
   addEventListener(type,fn){if(type==='keydown')key=fn},Image:class{complete=true;naturalWidth=9600;naturalHeight=800}});
  w.PrologueInspector={poses:w.PrologueFrames,renderer:()=>((c,f,mask)=>{assert.equal(mask,127);c.pose=f.motionId})};
  vm.runInContext(text('gear/story-outfit.js'),w);
  const [art,events,story]=vm.runInContext([text('maps/story-motion-art.js'),text('events/sequence.js'),
   source.slice(source.indexOf('const StoryPrologue=')),';[StoryMotionArt,StoryEvents,StoryPrologue]'].join('\n'),w);
  const live=w.LeafStoryOutfit.connect(art,()=>w.LeafStoryOutfit.maskOf(p));
  const g={save(){},restore(){},translate(){},scale(){},drawImage(c){assert.equal(c.pose,art.pose(events.art())[0])}};
  story.connect({mapId:'homeYard',spawn:{x:456,y:574},door:{x:1756,y:574},tree:{x:470,y:430}});
  story.begin(p.story);story.tick();
  const seen=new Set();
  for(let i=0;i<400&&events.active();i++){
   const cue=events.art();seen.add(cue.id);
   assert.ok(live.player(g,p,'female',map,cue));
   key({code:cue.id===stop?'Escape':'Space',preventDefault(){},stopImmediatePropagation(){}});
   if(raf&&events.active())raf(now+=50);
  }
  await new Promise(resolve=>setImmediate(resolve));
  if(stop==='complete')assert.deepEqual([...seen],['sleep','wake','palm','rise']);
  else assert.ok(seen.has(stop));
  assert.equal(p.story.prologue,'walk');assert.equal(saves,1);assert.equal(w.Story.paused,false);
  assert.equal(live.player(g,p,'female',map,null),false);
  assert.equal(JSON.stringify([p.gear,p.coins,p.equipment,model.getBonuses(0)]),original);
 }
});

test('all 2187 empty / village / camp combinations survive UID restore and story hiding',()=>{
 const w=context(),E=w.LeafEquipment,player={coins:200},m=E.create({trial:true,player});
 E.itemIds.forEach(id=>m.receive(id));
 assert.equal(new Set(E.itemIds).size,14);
 for(let choice=0;choice<3**7;choice++){
  let bits=0;
  for(let i=0,n=choice;i<7;i++,n=Math.floor(n/3)){
   bits|=[0,1,129][n%3]<<i;
  }
  assert.equal(m.select(bits),bits&127);
  assert.equal(m.visualMask(),bits);
  const gear=E.restoreGear(player.gear);
  assert.equal(w.LeafStoryOutfit.maskOf({gear}),bits);
  assert.equal(w.LeafStoryOutfit.maskOf({},bits),bits);
  const before=JSON.stringify(player),stats=JSON.stringify(m.getBonuses(0));
  for(const motionId of ids)assert.equal(E.appearance(bits,{motionId}).weapon,null);
  assert.equal(E.appearance(bits).weapon,bits&128?E.campIds[0]:bits&1?'iron_dagger':'worn_dagger');
  assert.equal(JSON.stringify(player),before);
  assert.equal(JSON.stringify(m.getBonuses(0)),stats);
 }
});
