'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot(){
 const noop=()=>{},draws=[],requests=[];
 const el={setAttribute:noop,querySelector:()=>({addEventListener:noop}),querySelectorAll:()=>[],addEventListener:noop};
 const g={clearRect:noop,save:noop,restore:noop,drawImage:s=>draws.push(s)};
 const c=vm.createContext({console,AbortController,StoryMotionArt:{},addEventListener:noop,
  document:{readyState:'loading',addEventListener:noop,createElement:()=>el},Path2D:class{},
  LeafFieldKit:{bake:()=>assert.fail('side view must not be used')}});
 c.window=c;
 const stub=(sex,mask,signal,tool)=>new Promise(done=>{
   requests.push({sex,mask,signal,tool,finish(surface){done({surface,x:400,y:948,height:800})}});
  });
 for(const f of ['slot-floor','gear/prologue-data','gear/prologue','gear/story-outfit','gear/entry'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c,{filename:f});
 const front=c.LeafSlotFront;c.LeafSlotFront=stub;
 c.alignSlotFeet=noop;
 const canvas={getContext:()=>g,width:360,height:400};
 return {front,c,draws,requests,show:(s,native=()=>assert.fail('unexpected fallback'))=>c.LeafSlotPreview.show(canvas,s,native,()=>true)};
}
const save=(gender='male')=>({custom:{gender},p:{story:{id:'test'},gear:{version:1,inventory:[],equipped:{}}}});
test('slot uses only equipped UIDs for all seven slots in each starter set',async()=>{
 const {c,requests,show}=boot(),parts=c.PrologueParts;
 for(const [tier,ids] of [parts.ids,parts.campIds,parts.huntIds].entries()){
  const s=save(),gear=s.p.gear;
  parts.slots.forEach(({id},i)=>{gear.inventory.push({uid:id,itemId:ids[i]});gear.equipped[id]=id});
  const before=JSON.stringify(s),pending=show(s),r=requests.at(-1);
  assert.equal(r.mask,127|(127<<(7*tier)));assert.equal(r.sex,"male");
  r.finish({});await pending;assert.equal(JSON.stringify(s),before);
  gear.inventory[0].pending=true;delete gear.equipped.hat;gear.equipped.cape='missing';
  const changed=show(s),next=requests.at(-1);
  assert.equal(next.mask,60|(60<<(7*tier)));next.finish({});await changed;
 }
});
test('late slot frames cannot repaint a new character or a closed panel',async()=>{
 const {c,requests,draws,show}=boot(),a=show(save()),b=show(save('female'));
 assert.equal(requests[0].signal.aborted,true);assert.equal(requests[1].sex,'female');
 assert.equal(requests[1].mask,0);requests[1].finish('second');await b;
 requests[0].finish('first');await a;
 const late=show(save());c.LeafSlotPreview.cancel();requests[2].finish('late');await late;
 assert.deepEqual(draws,['second']);
});
test('job and legacy previews keep native portraits',async()=>{
 const {requests,show}=boot();let calls=0;
 for(const p of [{job:'warrior',gear:{}},{}])await show({p,custom:{}},()=>{calls++;return [{complete:true,naturalWidth:32}]});
 assert.equal(calls,4);assert.equal(requests.length,0);
});
test('uses the original front for both genders with or without equipment',async()=>{
 const {c,front}=boot(),layers=[];
 const ctx=new Proxy({
  drawImage:image=>layers.push(image.src),
  createLinearGradient:()=>({addColorStop(){}}),
  getImageData:()=>({data:[]})
 },{get:(o,k)=>o[k]??(()=>{})});
 c.document.createElement=()=>({getContext:()=>ctx});
 c.Image=class {async decode(){}};
 c.portraitLayer=src=>({src,async decode(){}});
 for(const sex of ['female','male'])for(const mask of [0,127,127|(127<<7),127|(127<<14)]){
  layers.length=0;
  const frame=await front(sex,mask,new AbortController().signal);
  assert.equal(layers[0],sex+'-front');
  assert.equal(layers.some(path=>path.startsWith('gear/')),!!mask);
  assert.equal(frame.height,800);
 }
});

function profession(){
 class Image{async decode(){}}
 const noop=()=>{};
 const c=vm.createContext({Image,console,activeCharacterSlot:0,menuOpen:'character',started:true,
  StoryLedger:{session:()=>true},currentWeapons:()=>({greatsword:{},dualBlades:{},swordShield:{}}),
  save:noop,hud:noop,refreshMenus:noop,maxHP:()=>100,maxMP:()=>100});
 c.window=c;
 for(const file of ['model','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'),c,{filename:file});
 const api=c.LeafFirstJob,shared=c.LeafSharedArmor.items.filter(it=>['rabbit','vampire','rage'].includes(it.set));
 const lion=[...c.LeafSharedArmor.exclusive,...c.LeafFirstWeapons.list()].filter(it=>it.set==='lion');
 const all=[...shared,...lion,...api.stock];
 c.p={level:30,job:'warrior',hp:10,mp:20,equipment:{},gear:{version:1,collection:[],inventory:[]}};
 return {api,c,all,shared};
}
test('63 current first-job pieces equip, restore and unequip by UID',()=>{
 const {api,c,all,shared}=profession();
 assert.equal(shared.length,9);assert.equal(api.stock.length,45);assert.equal(all.length,63);
 for(const item of all){
  const uid='own-'+item.id;
  const a=c.p;
  a.gear.inventory=[{uid,itemId:item.id,options:[],enhance:0}];
  a.level=api.plan(item).level-1;
  assert.equal(api.equip(a,0,item.slot,uid),false);
  a.level++;
  assert.equal(api.equip(a,0,item.slot,uid),true);
  assert.equal(api.load(a).items[item.slot],item);
  assert.ok(api.detail(a,a.gear.inventory[0]).title);
  const gear=c.LeafEquipment.restoreGear(JSON.parse(JSON.stringify(a.gear)),c.LeafEquipment.allIds,a.level);
  assert.equal(api.load({...a,gear},true).items[item.slot],item);
  assert.equal(api.equip(a,0,item.slot,null),true);
  assert.deepEqual(Object.keys(api.load(a).items),[]);
 }
});
test('shared sets work across jobs, legacy, pending and mismatched gear cannot be worn',()=>{
 const {api,c,shared}=profession();
 for(const job of c.LeafFirstJobDrops.jobs){
  c.p.job=job;
  for(const item of shared)assert.ok(api.usable(c.p,item));
  for(const item of api.stock)assert.equal(api.usable(c.p,item),job==='warrior');
  for(const item of [...api.legacy,...api.trophies,...c.LeafSharedArmor.exclusive,...c.LeafFirstWeapons.list()])
   assert.equal(api.usable(c.p,item),item.chapter?item.job===job:job==='warrior'&&item.set==='lion');
  for(const item of c.LeafSharedArmor.items.filter(it=>it.set&&!shared.includes(it)))
   assert.equal(api.usable(c.p,item),false);
 }
 c.p.gear.inventory=[{uid:'pending',itemId:shared[0].id,pending:true}];
 assert.equal(api.equip(c.p,0,shared[0].slot,'pending'),false);
 assert.equal(api.rows(c.p).length,0);
});

test('field uses the current frame, caches by outfit and never repaints effects or NPCs',async()=>{
 const {api,c}=profession();
 const src='assets/warrior/male-greatsword-walk.webp',image={src,naturalWidth:2,naturalHeight:1};
 const effect={src:'assets/warrior/double-trail.webp'};
 const cells=[0,1].map(()=>({l:0,t:0,W:1,H:1,mask:[6],rig:{}}));
 const sheet={move:'walk',path:src,root:[0,1],job:'warrior',ref:1,width:2,height:1,cols:2,rows:1,first:0,count:2,frames:cells};
 const draws=[],idle=[],g={drawImage:im=>draws.push(im)};
 const ctx=new Proxy({getImageData:()=>({data:new Uint8ClampedArray([100,120,140,255])})},{get:(o,k)=>o[k]??(()=>{})});
 c.document={createElement:()=>({getContext:()=>ctx})};
 c.AbortController=AbortController;c.requestIdleCallback=fn=>idle.push(fn);
 c.custom={gender:'male'};c.p.equipment={weapon:'greatsword'};
 c.portraitLayer=()=>image;
 c.hero=(context,x)=>{context.drawImage(image,x,0,1,1,0,0,1,1);context.drawImage(effect,0,0,1,1)};
 c.LeafJobLayers=require('./dist/gear/job-layers.js');
 c.LeafWarriorParts={load:async()=>new Map([[src,sheet]])};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/warrior-field.js','utf8'),c);
 const set=async tier=>{
  const item=api.stock.find(it=>it.kit==='greatsword'&&it.tier===tier);
  c.p.gear={version:1,inventory:[{uid:'a',itemId:item.id}],firstEquipped:{weapon:'a'}};
  await c.LeafFieldOutfit.prepare(c.p,'male',api.load(c.p).items);
 };
 await set(1);
 c.hero(g,0);c.hero(g,0);
 assert.notEqual(draws[0],image);assert.equal(draws[1],effect);assert.equal(draws[0],draws[2]);
 await set(2);idle.shift()({timeRemaining:()=>50});c.hero(g,0);
 assert.notEqual(draws[0],draws[4]);assert.notEqual(draws[4],image);
 c.hero(g,1);assert.notEqual(draws[6],draws[4]);
 c.hero(g,0,0,1,0,null,true);assert.equal(draws[8],image);
 // A cutscene uses the same two cells even with a frozen combat clock.
 const abort=new AbortController(),scene=c.LeafFieldOutfit.scene(abort.signal);
 await scene.ready;
 const dir=[],canvas={...g,save(){},restore(){},translate(){},scale(x){dir.push(x)}};
 assert.ok(scene.draw(canvas,{state:'walk',cycle:.25},0,0,1,-1));
 assert.ok(scene.draw(canvas,{state:'walk',cycle:.75}));
 assert.deepEqual(dir,[-1,1]);assert.equal(draws[10],draws[4]);assert.equal(draws[11],draws[6]);
 c.activeCharacterSlot=1;assert.equal(scene.draw(canvas,{state:'idle',index:0}),false);
 c.activeCharacterSlot=0;abort.abort();assert.equal(scene.draw(canvas,{state:'walk',index:1}),false);
 const other=c.LeafFieldOutfit.scene();await other.ready;
 c.p.gear={version:1,inventory:[]};assert.equal(other.draw(canvas,{state:'idle',index:0}),false);
 c.hero(g,0);assert.equal(draws[12],image);
});

test('field reaction keeps the equipped actor through impact and recovers once after falling',()=>{
 const {c}=boot(),r=c.LeafFieldReaction;
 const equipment={weapon:'greatsword'};
 Object.assign(c,{p:{map:0,hp:-1,x:12,y:20,dir:1,job:'warrior',equipment},activeCharacterSlot:0,started:true,
  action:{},clearHeldInputs(){},fieldArtScale:{player:.85},GROUND:22,adventurerLandingTime:0,playerHitFlashUntil:0,adventurerHitTime:0});
 let count=0,angle=0,frames=0;
 const g={save(){},restore(){},translate(){},rotate(a){angle=a},globalAlpha:1};
 const body=()=>{assert.equal(c.p.equipment,equipment);frames++};
 r.paint(g,1,.34,body);assert.ok(angle<0);
 r.begin(()=>count++);r.begin(()=>assert.fail('duplicate'));
 assert.equal(c.action,null);assert.equal(c.p.hp,0);
 assert.equal(r.tick(.38),true);r.paint(g,1,0,body);
 assert.ok(angle>1);assert.equal(frames,2);assert.equal(count,0);
 assert.equal(r.tick(.38),false);r.finish();assert.equal(count,1);
 r.begin(()=>assert.fail('switched character'));c.activeCharacterSlot=1;
 assert.equal(r.tick(1),false);
 c.p.secondJob='advanced';r.begin(()=>count++);assert.equal(count,2);
});

test('rear rope frames follow equipment, sex, and the eight climbing phases',()=>{
 const {c}=boot();
 let last;
 const scales=[];
 const g=new Proxy({scale(x,y){if(y>0&&y<1)scales.push([x,y])},drawImage(img){last=img},getImageData(){return {data:[]}}},{get:(o,k)=>o[k]??(()=>{})});
 c.document.createElement=()=>({getContext:()=>g});
 c.Image=class{constructor(){this.naturalWidth=640}};
 c.clamp=(v,l,h)=>Math.min(h,Math.max(l,v));
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/terrain-traversal.js','utf8')+'\nthis.traversal=TerrainTraversal;',c);
 const t=c.traversal,map={platforms:[]},p={x:0,y:150,vy:0};
 t.install(map,{climbs:[{type:'rope',x:0,top:0,bottom:200}],movers:[]});
 t.enter(map);assert.ok(t.attach(map,p,-1));
 const paint=f=>{assert.ok(t.climber(g,map,p,f));return last};
 const empty=paint({mask:0}),blade=paint({mask:1});
 assert.notEqual(empty,blade);assert.equal(blade,paint({mask:1}));
 assert.notEqual(blade,paint({mask:16385}));
 const kit={kit:'dualBlades',items:{},sex:'female'};
 const phases=Array.from({length:9},(_,i)=>{p.y=150-10*i;return paint(kit)});
 assert.equal(new Set(phases).size,8);assert.equal(phases[0],phases[8]);
 assert.notEqual(phases[0],paint({...kit,sex:'male'}));
 assert.notEqual(last,paint({...kit,sex:'male',items:{}}));
 // The second half mirrors the torso, but keeps the crown upright.
 c.LeafFieldOutfit={rearHat:()=>true};
 const hats=[...[1,8,15].map(index=>({starter:true,index})),
  ...[0,1,2,3,4].map(tier=>({warriorBasic:true,tier})),...['rabbit','rage','lion'].map(set=>({set}))];
 for(const hat of hats){
  let male;
  for(const sex of ['male','female']){
   const f={items:{hat},sex};
   scales.length=0;
   for(let i=0;i<8;i++){p.y=150-i*10;paint(f)}
   assert.equal(scales.length,8);
   const size=scales[0][1];
   assert.ok(size>=.67&&size<=.83);
   if(sex==='male')male=size;
   else assert.ok(size<male);
   scales.forEach(([x,y],i)=>{assert.equal(y,size);assert.equal(x,i<4?size:-size)});
  }
 }
 t.detach();assert.equal(t.climber(g,map,p,kit),false);
});

async function warriorRenderer(){
 const {api,c}=profession(),calls=[];
 let sheet,k,image,atlas;
 const rec=name=>(...args)=>calls.push([name,...args]);
 const g=new Proxy({drawImage:rec('image'),fillRect:rec('bar'),scale:rec('scale'),
  createImageData:()=>({data:[]}),getImageData:()=>({data:[]})},{get:(o,name)=>o[name]??(()=>{})});
 c.document={createElement:()=>({getContext:()=>g})};
 c.AbortController=AbortController;c.portraitLayer=()=>image;
 c.LeafJobLayers=require('./dist/gear/job-layers.js');
 const parts=require('./dist/gear/warrior.js');
 c.LeafWarriorParts={load:async(sex,kit)=>{
  const id=sex+'-'+kit;
  return parts.unpack(require('node:zlib').gunzipSync(fs.readFileSync(__dirname+'/dist/gear/warrior/'+id+'.bin')),id);
 }};
 c.hero=context=>{
  const f=c.LeafJobLayers.frame(sheet,k);
  context.drawImage(image,f.sx,f.sy,f.w,f.h,0,0,f.w,f.h);
 };
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/warrior-field.js','utf8'),c);
 atlas=await api.basicIcons();
 const profiles=await c.LeafFieldOutfit.loadProfiles();
 assert.equal(profiles.src,'gear/field-profiles.webp');
 assert.ok(fs.existsSync(__dirname+'/dist/'+profiles.src));
 c.LeafHatFit=require('./dist/gear/hat-fit.js');
 return {api,c,g,calls,profiles,atlas,draw(s,i){
  sheet=s;k=i;image={src:s.path,naturalWidth:s.width,naturalHeight:s.height};
  calls.length=0;c.hero(g,0,0,1);return image;
 }};
}
test('warrior helmet bands stay inside the hair width across idle, walk and jump frames',async()=>{
 const {api,c,calls,profiles,draw}=await warriorRenderer();
 for(const gender of ['male','female'])for(const kit of ['swordShield','dualBlades','greatsword','unarmed']){
  c.custom={gender};c.p.equipment={weapon:kit==='unarmed'?null:kit};
  const sheets=await c.LeafWarriorParts.load(gender,kit);
  for(const tier of [0,1,2,3,4]){
   const hat=api.stock.find(it=>it.slot==='hat'&&it.tier===tier);
   c.p.gear={version:1,inventory:[{uid:'hat',itemId:hat.id}],firstEquipped:{hat:'hat'}};
   await c.LeafFieldOutfit.prepare(c.p,gender,api.load(c.p).items);
   const bands=[];
   for(const s of sheets.values()){
    if(!['idle','walk','jump'].includes(s.move))continue;
    for(let i=0;i<s.count;i++){
     draw(s,i);
     const at=calls.findIndex(op=>op[0]==='image'&&op[1]===profiles&&op[2]===192*tier&&op[3]===0);
     const msg=[gender,kit,s.move,i].join('/');
     assert.ok(at>0&&calls[at-1][0]==='scale',msg);
     const band=calls[at-1][1]*88,head=c.LeafHatFit.job(s,i);
     if(tier!==1)assert.ok(band>=head.width*.80&&band<=head.width*.89,msg);
     else{
      assert.ok(band>=head.width*.799&&band<=head.width*.931,msg);
      if(s.move!=='jump')bands.push(band/s.ref);
     }
    }
   }
   if(tier===1)assert.ok(bands.length&&Math.max(...bands)-Math.min(...bands)<.025,gender+'/'+kit);
  }
 }
});
test('warrior wind-up, spinning pair and empty-hand skills retain their weapons',async()=>{
 const {api,c,g,calls,profiles,atlas,draw}=await warriorRenderer();
 let sheet,k,image;
 const helmet=api.stock.find(it=>it.slot==='hat'&&it.tier===2);
 for(const gender of ['female','male'])for(const kit of ['greatsword','dualBlades','swordShield']){
  c.custom={gender};c.p.equipment={weapon:kit};
  const item=api.stock.find(it=>it.kit===kit&&it.tier===4);
  c.p.gear={version:1,inventory:[{uid:'weapon',itemId:item.id},{uid:'h',itemId:helmet.id}],firstEquipped:{weapon:'weapon',hat:'h'}};
  await c.LeafFieldOutfit.prepare(c.p,gender,api.load(c.p).items);
  for(sheet of (await c.LeafWarriorParts.load(gender,kit)).values()){
   if(!['down','punch','rock','twinMoon'].includes(sheet.move))continue;
   for(k=0;k<sheet.count;k++){
    image=draw(sheet,k);
    const msg=[gender,kit,sheet.move,k].join('/');
    assert.notEqual(calls.at(-1)[1],image,msg);
    if(sheet.move==='punch'||sheet.move==='rock')
     assert.ok(calls.some(a=>a[1]===profiles&&a[2]===384&&a[3]===0),msg);
    if(sheet.move==='twinMoon'&&k===4)
     assert.ok(calls.some(a=>a[1]===profiles&&a[2]===192&&a[3]===384),msg);
    if(kit==='greatsword'&&sheet.move==='down'&&gender==='female'&&k===2)
     assert.ok(calls.some(a=>a[1]===atlas&&a[2]===0&&a[3]===384),msg);
    if(kit!=='greatsword'&&['punch','rock'].includes(sheet.move))
     assert.ok(calls.some(a=>a[0]==='bar'),msg);
    if(kit==='dualBlades'&&sheet.move==='twinMoon'&&k===0)
     assert.ok(calls.filter(a=>a[0]==='image').length>=3,msg);
   }
  }
 }
 // A map change drops the prologue cache before the next walk cell is drawn.
 c.Path2D=class{};
 c.Image=class{complete=true;naturalWidth=128;async decode(){}};
 g.createLinearGradient=()=>({addColorStop(){}});
 for(const file of ['hat-fit','prologue-data'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'),c);
 for(const gender of ['male','female'])for(let stage=0;stage<3;stage++){
  c.custom={gender};c.p.equipment={weapon:null};
  const ids=c.LeafEquipment.allIds.slice(stage*7,stage*7+2);
  c.p.gear={version:1,inventory:ids.map((itemId,i)=>({itemId,uid:'item'+i})),
   firstEquipped:{weapon:'item0',hat:'item1'}};
  await c.LeafFieldOutfit.prepare(c.p,gender,api.load(c.p).items);
  c.PrologueParts.release();
  sheet=[...(await c.LeafWarriorParts.load(gender,'unarmed')).values()].find(s=>s.move==='walk');
  const src=['gear/village.webp','gear/camp-atlas.webp','gear/hunt.webp'][stage];
  for(k=0;k<sheet.count;k++){
   draw(sheet,k);
   assert.ok(calls.filter(a=>a[0]==='image'&&a[1]?.src===src).length>=2,[gender,stage,k].join('/'));
  }
 }

});

test('promoted inventory shows stored UID copies alongside job gear without spending new slots',()=>{
 const {c,api}=profession(),noop=()=>{};
 function node(){
  return {children:[],dataset:{},style:{setProperty:noop},classList:{add:noop},isConnected:true,
   append(...xs){this.children.push(...xs)},replaceChildren(){this.children=[]},
   setAttribute(k,v){this[k]=v},getAttribute(k){return this[k]},querySelector(){return null}};
 }
 const src=f=>fs.readFileSync(__dirname+'/dist/gear/'+f+'.js','utf8');
 Object.assign(c,{Path2D:class{},addEventListener:noop,document:{addEventListener:noop,createElement:node},menuOpen:'inventory',inventoryTab:'장비',custom:{gender:'male'},
  currentWeapons:()=>({}),currentArmor:()=>null,StoryLedger:{...c.StoryLedger,inspect:noop},hideTip:noop,
  LeafFirstJob:{...api,icon:node},LeafForge:{limit:3}});
 for(const f of ['prologue-data','bag','details'])vm.runInContext(src(f),c);
 const live=src('live');
 vm.runInContext(live.slice(live.indexOf(' const field='),live.indexOf(' function head('))+
  live.slice(live.indexOf(' const owner='),live.indexOf(' const same='))+
  live.slice(live.indexOf(' const same='),live.indexOf('\n',live.indexOf(' const same=')))+
  'const capacity=50,organizer=LeafBag,info={...LeafItemDetails({items,ids,read,grade,shopName,prices,glyph,el}),attach(cell,ok,get){cell.inspect=get}};'+
  live.slice(live.indexOf(' function inventorySlots('),live.indexOf(' // Use the equipped UID')),c);
 c.document.getElementById=()=>({querySelectorAll:()=>[]});
 const blade={itemId:'iron_dagger',uid:'old',options:[{attackPct:2}],enhance:2};
 const item=api.stock[0],job={itemId:item.id,uid:'job'};
 c.p.gear={version:1,inventory:[blade,{...blade,uid:'copy',enhance:1},{...blade,uid:'waiting',pending:true}],
  equipped:{blade:'old'},collection:[blade.itemId]};
 for(const mixed of [false,true]){
  if(mixed){c.p.gear.inventory.push(job);c.p.gear.firstEquipped={[item.slot]:job.uid}}
  c.p.gear=c.LeafEquipment.restoreGear(JSON.parse(JSON.stringify(c.p.gear)),c.LeafEquipment.allIds,c.p.level);
  api.inherit(c.p);
  const saved=JSON.stringify(c.p.gear);
  const list=node(),view=c.LeafBag.sync(c.p,0);
  const render=()=>{c.inventorySlots(list,0);return list.children.find(e=>e.className==='ll-bag').children.filter(e=>e.className==='ll-cell')};
  view.query='';assert.equal(render().length,mixed?3:2);
  const header=list.children[0].children.find(e=>e.className==='lb-count');
  assert.equal(header.children[1].textContent,'모험가 2개 · 가방 '+Number(mixed)+' / 50');
  view.query='무쇠 단검';const cells=render();
  assert.equal(cells.length,2);assert.equal(cells[0]["aria-pressed"],String(!mixed));
  assert.equal(typeof cells[0].ondblclick,'function');
  assert.deepEqual(cells.map(e=>e.inspect().card.level),[2,1]);
  assert.equal(cells[0].inspect().card.options[0].attackPct,2);
  assert.ok(!cells[0].inspect().help.includes('착용 불가'));
  assert.equal(JSON.stringify(c.p.gear),saved);
  cells[1].ondblclick();assert.equal(api.equipped(c.p,c.p.gear.inventory[1]),true);
  const worn=render().find(cell=>cell['aria-pressed']==='true');
  worn.ondblclick();assert.equal(c.p.gear.firstEquipped.weapon,undefined);
 }
});

test('promotion preserves all starter tiers, existing job slots and rolled stats through reload',()=>{
 const {api,c}=profession(),E=c.LeafEquipment;
 for(const job of c.LeafFirstJobDrops.jobs)for(let stage=0;stage<3;stage++){
  const a=c.p;a.job=job;a.equipment={weapon:null,armor:false};
  const inventory=E.allIds.slice(stage*7,stage*7+7).map((itemId,i)=>({itemId,uid:'carry'+i,enhance:[0,4,5].includes(i)?2:0,
   options:i?[]:[{attackPct:2},{walkPct:1},{critChancePct:5}]}));
  const equipped=Object.fromEntries(E.slots.map((slot,i)=>[slot,inventory[i].uid]));
  a.gear=E.restoreGear({version:1,inventory,equipped,collection:[]},E.allIds,a.level);
  const original=JSON.stringify(a.gear);
  assert.equal(Object.keys(api.load(a,true).items).length,7);
  assert.equal(JSON.stringify(a.gear),original);
  api.inherit(a);api.inherit(a);
  assert.equal(api.choices(a).length,7);assert.equal(api.rows(a).length,0);
  assert.ok(Object.values(a.gear.equipped).every(uid=>!uid));
  a.gear=E.restoreGear(JSON.parse(JSON.stringify(a.gear)),E.allIds,a.level);
  for(const row of a.gear.inventory){
   const item=api.piece(row.itemId),base=E.intrinsic(row);
   assert.equal(api.load(a).items[item.slot],item);
   const extra=base.key==='walkPct'?1:base.key==='critChancePct'?5:0;
   assert.equal(api.stat(a,base.key),base.value+row.enhance+extra);
   assert.ok(api.detail(a,row).title);
   assert.ok(api.equip(a,0,item.slot,null));
   assert.ok(!api.load(a).items[item.slot]);
   assert.ok(api.equip(a,0,item.slot,row.uid));
  }
  assert.equal(api.stat(a,'attackPct'),2);
  assert.equal(api.stat(a,'critDamagePct'),20);
  assert.equal(E.equippedBase(a,'hat'),api.stat(a,'maxMp'));
  assert.equal(E.equippedBase(a,'gloves'),api.stat(a,'haste'));
  assert.equal(E.equippedBase(a,'shirt'),0);
  assert.equal(a.gear.inventory.length,7);
 }
 const a=c.p;a.job='warrior';a.equipment={weapon:'greatsword',armor:false};
 const hat=api.stock.find(it=>it.slot==='hat');
 a.gear={version:1,inventory:[...a.gear.inventory,{itemId:hat.id,uid:'new',enhance:0,options:[]}],
  equipped:{blade:'carry0',hat:'carry1',shirt:'carry2'},firstEquipped:{hat:'new'}};
 api.inherit(a);
 assert.equal(api.load(a).items.hat,hat);assert.equal(api.load(a).items.shirt.starter,true);
 assert.equal(api.load(a).items.weapon,undefined);assert.equal(a.equipment.weapon,'greatsword');
 assert.ok(api.equip(a,0,'weapon','carry0'));assert.equal(a.equipment.weapon,null);
 assert.ok(api.equip(a,0,'hat','carry1'));
 assert.equal(api.load(a).items.hat.id,E.allIds[15]);
});

test('equipment cards use one compact layout and shop copies keep their actual options',()=>{
 const {c,api,all}=profession();
 const a=c.p,E=c.LeafEquipment;
 for(const it of [...all,...E.allIds.map(id=>api.piece(id))]){
  const row={itemId:it.id,uid:'held',enhance:0,options:[]};
  const data=api.detail(a,row);
  assert.deepEqual(Array.from(data.facts,f=>f[0]),['착용 직업','장착 부위','착용 레벨']);
  assert.equal(data.card.options.length,0);
  assert.ok(data.base.label&&Number.isFinite(data.base.value));
  assert.doesNotMatch(data.detail,/없음|보유|비교|획득|교체/);
  assert(!data.meta&&!data.changes);
 }
 const live=fs.readFileSync(__dirname+'/dist/gear/live.js','utf8');
 const shop=vm.runInContext('(()=>{const ids=[],items=[],info={};'+live.slice(live.indexOf(' function tradeView('),live.indexOf(' const hideTip=info.hide'))+';return tradeView()})()',c);
 const item=api.stock.find(it=>it.slot==='hat'),i=shop.ids.indexOf(item.id);
 const row={itemId:item.id,uid:'hat',enhance:2,options:[{attackPct:2},{walkPct:1}]};
 a.gear.inventory=[row,{...row,uid:'other',enhance:0,options:[]}];
 const before=JSON.stringify(a.gear);
 assert.equal(shop.info.gear(a,0,i).card.options.length,0);
 assert.equal(shop.info.gear(a,0,i,'other').card.level,0);
 assert.equal(shop.info.gear(a,0,i,'hat').card.level,2);
 assert.equal(shop.info.gear(a,0,i,'hat').card.options.length,2);
 assert.equal(JSON.stringify(a.gear),before);
 a.gear.inventory=[];
 assert.equal(shop.info.gear(a,0,i,'hat'),null);
 assert.equal(shop.info.receipt(a,row).card.options[1].walkPct,1);
});

function registrationLab(){
 const {c,api,all}=profession(),pending=[],shown=[],sounds=[];
 let clock=0,shop=false;
 const node=tag=>({tag,children:[],style:{},classList:{add(){}},setAttribute(){},remove(){},
  append(...nodes){this.children.push(...nodes)},getContext(){return {drawImage(){}}}});
 Object.assign(c,{Path2D:class{},addEventListener(){},document:{createElement:node,readyState:'complete',querySelector:()=>shop?{}:null},
  performance:{now:()=>clock},setTimeout:fn=>pending.push(fn),LeafGearFeedback:{play:k=>sounds.push(k)},
  $:key=>key==='game'?{append:panel=>{
   const [icon,copy]=panel.children[0].children;
   assert.equal(copy.children[0].textContent,'장비 도감 등록');
   shown.push([copy.children[1].textContent,icon.tag]);
  }}:null});
 const src=f=>fs.readFileSync(__dirname+'/dist/gear/'+f+'.js','utf8');
 for(const file of ['bag','prologue-data','chapter','ledger'])vm.runInContext(src(file),c);
 const live=src('live');
 vm.runInContext('window.LeafGearUI=(()=>{'+
  live.slice(live.indexOf(' const field='),live.indexOf(' function head('))+
  'const organizer=LeafBag,capacity=50;'+
  live.slice(live.indexOf(' let progress=null;'),live.indexOf(' function near()'))+
  'return {trackBag}})()',c);
 const ledger=vm.runInContext('StoryLedger',c);
 const tick=()=>api.tick(c.p,1/60);
 const flush=()=>{
  for(let i=0;pending.length&&i<250;i++){clock+=3100;pending.shift()()}
  assert.equal(pending.length,0);
 };
 return {c,api,all,ledger,shown,sounds,tick,flush,block(flag){shop=flag;if(flag&&pending.length)pending.shift()()}};
}

test('promoted gear notifications use the scroll, real item icons and one chime per new ID',()=>{
 const {c,api,ledger,shown,sounds,tick,flush,block}=registrationLab();
 const hero=c.p,model=ledger.session(hero,0).model;
 hero.coins=100000;
 assert(model.receive('iron_dagger'));tick();flush();assert.equal(shown.length,0);
 const drops=ledger.eastRoadGear(hero,0,'puffRabbit',()=>0);
 for(const drop of drops)assert(ledger.collectGear(hero,0,drop));
 tick();tick();flush();
 assert.deepEqual(shown,Array.from(drops,d=>[api.get(d.itemId).name,'canvas']));
 assert(model.receive('shared_rabbit_gloves'));tick();flush();
 assert.deepEqual(shown.at(-1),['달토끼 장갑','canvas']);
 const hat=api.stock.find(it=>it.slot==='hat'&&it.level===15);
 assert(model.openShop({shop:'windhaven_armor',scene:'caldeonCity'}));
 assert(model.buy(hat.id,api.offer(hat.id).buy));
 tick();block(true);assert.equal(shown.length,4);
 model.closeWindow();block(false);flush();
 assert.deepEqual(shown.at(-1),[hat.name,'canvas']);
 assert(model.receive(hat.id));tick();flush();
 ledger.restore(hero);tick();flush();
 assert.equal(shown.length,5);assert.deepEqual(sounds,Array(5).fill('codex'));
});

test('pending gear registers on collection, slot changes discard queued registrations',()=>{
 const {c,api,shown,tick,flush}=registrationLab();
 const model=c.LeafEquipment.create({player:c.p,capacity:1});
 const old=model.receive('iron_dagger');tick();
 const row=model.receive('shared_rabbit_boots',true);assert(row.pending);
 tick();flush();assert.equal(shown.length,0);
 assert(model.sell(old.uid,1));assert.equal(model.collectPending().length,1);
 tick();flush();assert.deepEqual(shown,[['달토끼 신발','canvas']]);
 assert(model.sell(row.uid,1));assert(model.receive(api.stock[0].id));tick();
 c.activeCharacterSlot=1;c.p={...c.p,gear:JSON.parse(JSON.stringify(c.p.gear))};
 tick();flush();assert.equal(shown.length,1);
});

test('all current first-job registrations survive UI loading and preserve starter notices',async()=>{
 const {c,all,shown,tick,flush,sounds}=registrationLab();
 const model=c.LeafEquipment.create({player:c.p});
 const ui=c.LeafChapterUI;
 c.LeafChapterReady=Promise.resolve(ui);c.LeafChapterUI=undefined;
 tick();
 for(const item of all)assert(model.receive(item.id));
 tick();flush();assert.equal(shown.length,0);
 await c.LeafChapterReady;c.LeafChapterUI=ui;
 flush();
 assert.equal(all.length,63);
 assert.deepEqual(shown,Array.from(all,it=>[it.name,'canvas']));
 assert.equal(sounds.length,63);
 c.p.job=null;
 assert(model.receive('iron_dagger'));c.LeafGearUI.trackBag();flush();
 assert.deepEqual(shown.at(-1),['무쇠 단검','i']);
});

test('hover and equipped panels omit comparisons, sources and empty option labels',()=>{
 const {c,api}=profession(),noop=()=>{};
 function el(tag,cls,text=''){
  return {tag,cls,text,children:[],style:{setProperty:noop},dataset:{},classList:{add:noop},
   isConnected:true,closest:()=>null,setAttribute:noop,removeAttribute:noop,remove:noop,
   append(...nodes){this.children.push(...nodes)},replaceChildren(...nodes){this.children=nodes},
   getBoundingClientRect:()=>({left:0,right:10,top:0,bottom:10})};
 }
 const body=el('body'),cell=el('button'),content=n=>[n.text,...n.children.map(content)].join(' ');
 Object.assign(c,{document:{body,createElement:el,addEventListener:noop},addEventListener:noop});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/details.js','utf8'),c);
 const ui=c.LeafItemDetails({el});
 for(const item of [api.stock[3],api.stock[4],api.get('shared_rabbit_hat'),api.piece('iron_dagger'),null]){
  for(const count of [0,2]){
   const data=item?api.detail(c.p,{itemId:item.id,enhance:count,options:count?[{attackPct:2},{walkPct:1}]:[]}):
    ui.job({name:'검과 방패',atk:8,def:5},null,false,false,'전사');
   ui.attach(cell,()=>true,()=>data);
   cell.onmouseenter({});
   const shown=content(body.children.at(-1));
   assert.equal(shown,content(ui.panel(data)));
   assert.match(shown,/착용 직업.*장착 부위.*착용 레벨.*능력치.*고유 옵션/);
   assert.doesNotMatch(shown,/교체|비교|획득|보유|없음|→|해제 후/);
   if(count&&item)assert.match(shown,/\(\+2\).*추가 옵션.*공격력.*\+2%.*보행 속도.*\+1%/);
   else assert.doesNotMatch(shown,/추가 옵션|\(\+0\)/);
   cell.onmouseleave();
  }
 }
});

test('warrior fronts fit inherited accessories without pasting inventory tiles over limbs',async()=>{
 const {c}=boot();
 const noop=()=>{},art={},body={decode:noop,naturalWidth:377,naturalHeight:966};
 const calls=[],stack=[];
 const ctx=new Proxy({
  save(){stack.push(this.globalCompositeOperation)},restore(){this.globalCompositeOperation=stack.pop()},
  drawImage(image){calls.push(image)},getImageData(){return {data:[]}},
  createLinearGradient(){return {addColorStop:noop}}
 },{get:(o,k)=>k in o?o[k]:noop});
 c.document.createElement=()=>({getContext:()=>ctx});
 c.portraitLayer=()=>body;
 c.LeafSharedArmor={stamp:()=>assert.fail('unexpected inventory tile')};
 for(const sex of ['male','female'])for(const stage of [0,1,2]){
  const items=Object.fromEntries(['boots','hat','gloves','cape'].map(slot=>[slot,{slot,starter:true,stage}]));
  c.LeafFirstJob={eligible:()=>true,load:()=>({items}),starterReady:()=>({hatArt:art}),basicIcons:noop};
  calls.length=0;
  const result=await c.LeafJobFront({job:'warrior',gear:{version:1}},sex,{aborted:false});
  assert.deepEqual(calls,[body,art]);
  assert.equal(stack.length,0);
  assert.equal(result.y,884);
 }
});

test('slot and equipment front portraits fit all warrior crowns at the brow',async()=>{
 const {c,show}=boot(),{api,all}=profession();
 const hats=[...['straw_hat','traveler_leather_hat','sprout_slime_cap'].map(api.piece),
  ...all.filter(it=>it.slot==='hat'&&(it.warriorBasic||['rabbit','rage','lion'].includes(it.set)))];
 assert.equal(hats.length,11);
 const fits=[];
 const ctx=new Proxy({scale(x,y){if(x===y&&x>0&&x<1)fits.push(x)},
  createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 c.document.createElement=()=>({getContext:()=>ctx});
 c.Image=class {async decode(){}};
 c.portraitLayer=()=>({naturalWidth:377,naturalHeight:966,async decode(){}});
 c.LeafFirstJob={eligible:()=>true,load:p=>({items:{hat:p.hat}})};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/front-view.js','utf8'),c);
 for(const hat of hats)for(const gender of ['male','female']){
  const actor=save(gender);Object.assign(actor.p,{job:'warrior',hat,equipment:{}});
  fits.length=0;
  await show(actor);
  const frame=await c.LeafFieldPreview.slotPortrait(actor,new AbortController().signal);
  assert.equal(frame.height,720);
  assert.equal(fits.length,2,hat.id);
  assert.equal(fits[0],fits[1]);
  assert.ok(fits[0]>=.76&&fits[0]<=.88,hat.id);
 }
});

test('cutscene accepts the first lion atlas refresh but stops after a helmet change',async()=>{
 const {api,c,g}=await warriorRenderer();
 const sex='female',actor=c.p;
 c.custom={gender:sex};actor.equipment={weapon:null};
 const wear=id=>{actor.gear={version:1,inventory:[{uid:'hat',itemId:id}],firstEquipped:{hat:'hat'}}};
 wear('warrior_lion_hat');
 const sheets=await c.LeafWarriorParts.load(sex,'unarmed');
 c.portraitLayer=id=>{
  const sheet=[...sheets.values()].find(s=>s.path.endsWith('/'+id+'.webp'));
  return {src:sheet.path,naturalWidth:sheet.width,naturalHeight:sheet.height};
 };
 const scene=c.LeafFieldOutfit.scene();
 await scene.ready;
 assert.equal(scene.failed,false);
 for(const state of ['walk','idle'])assert.ok(scene.draw(g,{state,index:0}));
 wear(api.stock.find(it=>it.slot==='hat').id);
 assert.equal(scene.draw(g,{state:'walk',index:1}),false);
});
