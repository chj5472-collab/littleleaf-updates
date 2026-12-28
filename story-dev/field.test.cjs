'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function field(){
 const world=vm.createContext({MAPS:[],GROUND:574,WORLD:2000,p:{skills:{rock:1},x:220,y:574},
  spawn:x=>({x,alive:true}),mobs:[],ElinaHome:{},maxMP:()=>100,gainXP(){},save(){},hud(){},msg(){}});
 world.window=world;world.activeCharacterSlot=0;
 for(const file of ['dist/gear/model.js','dist/gear/ledger.js','dist/maps/story-field.js','dist/maps/elina-yard.js','story.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),world,{filename:file});
 const story=vm.runInContext('Story',world);
 story.register(world.MAPS);
 function enter(place,id){
  world.p.map=story.ids[place];
  world.p.story={place,id,status:'ready',count:0};
  world.WORLD=world.MAPS[world.p.map].width;
  story.arrive();
 }
 return {world,story,enter};
}

test('village shops and camp counter resolve within their ranges, clear of portals',()=>{
 const {world,story,enter}=field();
 for(const [place] of story.scenes){
  enter(place,place==='village'?'knife':story.stages.find(q=>q.place===place)?.id??'patrol');
  if(!['camp','village'].includes(place)){
   for(const x of [922,1682,2573])assert.equal(story.shopAt(x,574),null);
   continue;
  }
  for(const [x,target] of place==='village'?[[1682,'duncan'],[2573,'mia']]:[[922,'camp']]){
   const shop=story.shopAt(x,574);
   assert.equal(shop.scene,place);assert.equal(shop.target,target);
   for(const dx of [-80,80])for(const dy of [-20,20])
    assert.deepEqual(story.shopAt(x+dx,shop.y+dy),shop);
   for(const dx of [-81,81])assert.equal(story.shopAt(x+dx,574),null);
   assert.equal(story.shopAt(x,553),null);
   assert.ok(x+shop.rangeX<world.WORLD-150-140);
   for(const q of story.stages.filter(q=>q.place===place)){
    world.p.story.id=q.id;
    if(q.npc===shop.npcName)assert.equal(story.marker(),x);
    else assert.ok(Math.abs(story.marker()-x)>134+shop.rangeX);
   }
   world.p.story.id='knife';world.cam=1180;world.p.x=x;assert.deepEqual(story.shopAt(),shop);
  }
 }
});
test('each hunt uses a stable species, including reinforcements and the boss',()=>{
 const {story,world,enter}=field();
 const expected={grass:'grass_slime',stone:'grass_slime',rage:'grass_slime',patrol:'grass_slime',drill:'grass_slime',watch:'mushroom_slime',skill:'grass_slime',
  hunt:'mushroom_slime',test:'crystal_slime',boss:'corrupted_crystal_slime'};
 for(const q of story.stages.filter(q=>['돌','처치'].includes(q.goal))){
  enter(q.place,q.id);story.accept(true);
  const first=world.mobs[0];
  assert.ok(first&&story.monsters[first.monsterId]);
  assert.equal(first.monsterId,expected[q.id]);assert.equal(!!first.storyBoss,q.id==='boss');
  first.alive=false;story.killed(first,q.goal==='돌'?'rock':'basic');
  assert.equal(world.p.story.count,1);
  assert.equal(world.mobs.length,Math.min(({patrol:8,drill:9,hunt:10,watch:11,test:12})[q.id]??5,q.total-1));
  for(const m of [first,...world.mobs]){
   assert.equal(m.monsterId,expected[q.id]);assert.equal(m.source,'story');
  }
 }
});
test('manual summons never inherit story drop eligibility',()=>{
 const {story,world,enter}=field();
 for(const [place] of story.scenes){
  enter(place,story.stages.find(q=>q.place===place)?.id??'patrol');
  story.summon(600);
  const mob=world.mobs.at(-1);
  assert.equal(mob.source,'debug');assert.ok(story.monsters[mob.monsterId]);
 }
});
test('homeYard is a separate flat map and the real entrance follows the prologue bounds',()=>{
 const {world,story,enter}=field();
 const {spawn,door,tree,rest,width}=world.MAPS[story.ids.homeYard].yard;
 assert.equal(story.ids.homeYard,story.ids.cave+1);
 assert.equal(story.stages.length,17);
 assert.equal(story.stages.find(s=>s.id==='dream').place,'home');
 assert.equal(world.MAPS[story.ids.homeYard].platforms.length,0);
 assert.ok(tree.x<spawn.x&&rest.left<=spawn.x-110&&rest.right>=spawn.x+110);
 assert.equal(door.x-spawn.x,1300);
 assert.equal(spawn.y,world.GROUND);assert.equal(door.y,world.GROUND);
 assert.ok(door.x+door.rangeX<width);
 assert.equal(door.to,'home');
 for(const sign of [-1,1]){
  assert.equal(door.contains({x:door.x+139*sign,y:door.y+20*sign}),true);
  assert.equal(door.contains({x:door.x+140*sign,y:door.y}),false);
  assert.equal(door.contains({x:door.x,y:door.y+21*sign}),false);
 }
 enter('homeYard','meal');
 assert.equal(story.marker(),null);assert.equal(story.exit(),undefined);
 assert.equal(story.shopAt(922,574),null);assert.equal(world.mobs.length,0);
});
test('director can opt into the yard without changing a saved character',()=>{
 const {world,story,enter}=field();
 world.H=720;world.cam=0;world.cameraForPlayer=()=>0;
 const director=vm.runInContext('StoryPrologue',world);
 enter('home','dream');
 const site=world.MAPS[story.ids.homeYard].yard.site;
 const before=JSON.stringify(world.p.story);
 director.connect(site);assert.equal(JSON.stringify(world.p.story),before);
 assert.equal(director.outside(),false);
 world.p.map=director.begin(world.p.story);story.arrive();
 assert.equal(world.p.story.id,'dream');assert.equal(director.outside(),true);
 assert.equal(world.p.x,site.spawn.x);assert.equal(world.p.y,site.spawn.y);
 assert.equal(director.doorX(),site.door.x);assert.equal(story.exit(),story.ids.home);
 assert.equal(story.marker(),null);
});

test('the peaceful street loads one panorama and does not also load the separate smithy',()=>{
 const requested=[];
 class Image{
  set src(path){requested.push(path)}
 }
 const w=vm.createContext({Image});
 for(const name of ['story-field','sunleaf'])vm.runInContext(
  fs.readFileSync(path.join(__dirname,'dist/maps',name+'.js'),'utf8'),w);
 const {village,field}=vm.runInContext('({village:SunleafVillage,field:StoryField})',w);
 assert.equal(requested.length,0);
 const map={storyId:'village',shop:field.shopFor('village',574),villageArt:village};
 const bundle=village.images();
 assert.equal(bundle.length,2);
 assert.equal(village.images()[0],bundle[0]);
 assert.equal(village.draw(null,0,0),false); // Still decoding.
 field.images(map);
 assert.deepEqual(requested,['assets/story/village-panorama.webp','assets/story/village.webp','assets/story/npcs/elina.webp','assets/story/npcs/duncan.webp']);
 field.images({storyId:'camp',shop:field.shopFor('camp',574)});
 assert.equal(requested.at(-1),'assets/story/shops/camp.webp');
 const data=fs.readFileSync(path.join(__dirname,'dist',requested[0]));
 // The windmill hub, water outlets and roof flues use source pixel positions.
 assert.equal(data.toString('ascii',12,16),'VP8L');
 assert.equal((data.readUInt32LE(21)&16383)+1,3075);
 assert.equal(((data.readUInt32LE(21)>>>14)&16383)+1,720);
 const legacy=fs.readFileSync(path.join(__dirname,'dist',requested[1]));
 assert.equal(legacy.toString('ascii',12,16),'VP8 ');
 assert.equal(legacy.readUInt16LE(26)&16383,2115);
 assert.equal(legacy.readUInt16LE(28)&16383,744);
});

test('raid and ruins still use the original plate and StoryRaid roof coordinates',()=>{
 const frames=[],calls=[];
 const art=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/maps/sunleaf.js'),'utf8')+'\nSunleafVillage',{
  Image:class{naturalWidth=2115},StoryRaid:{village:(g,...args)=>calls.push(args)}
 });
 const ctx={save(){},restore(){},translate(){},drawImage(img,...args){frames.push(args)}};
 for(const id of ['fire','ruins'])assert.equal(art.draw(ctx,770,4,id),true);
 assert.deepEqual(calls,[[770,4,false],[770,4,true]]);
 assert.deepEqual(frames,[[0,0,2050,722],[0,0,2050,722]]);
});

function fieldScene(){
 const {world,enter,story}=field();
 delete world.ElinaHome;
 const frames=[],shadows=[],loads=[],clock={ms:0,now:()=>clock.ms};
 class Image{
  set src(f){
   loads.push(f);this.file=f;
   const bytes=fs.readFileSync(path.join(__dirname,'dist',f));
   this.complete=true;
   if(bytes.toString('ascii',12,16)==='VP8L'){
    const h=bytes.readUInt32LE(21);
    this.naturalWidth=(h&16383)+1;this.naturalHeight=((h>>>14)&16383)+1;
    assert.ok(h&(1<<28));
    }else if(bytes.toString('ascii',12,16)==='VP8X'){
    this.naturalWidth=bytes.readUIntLE(24,3)+1;this.naturalHeight=bytes.readUIntLE(27,3)+1;
    assert.ok(bytes[20]&16);
   }else this.naturalWidth=1;
  }
 }
 const ctx={globalAlpha:1,save(){},restore(){},scale(){},translate(){},fillRect(){},strokeText(){},
  createRadialGradient(){return {addColorStop(){}}},
  drawImage(img,...args){if(img.file)frames.push([img.file,...args])}};
 Object.assign(world,{Image,cam:0,W:1280,time:0,ctx,performance:clock,
  drawTravelPortal(){},StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false},round(){},text(){},bindings:{},keyName(){},
  ellipse(g,x,y){shadows.push([x,y])},
  block(){assert.fail('a placeholder building or actor was drawn')}});
 const badgeContext=new Proxy({createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 Object.assign(world,{document:{createElement:()=>({getContext:()=>badgeContext})},STARTER_NPCS:['lumi','mushroom-merchant','crystal-guide'].map(name=>({image:{file:'assets/npcs/'+name+'.webp',naturalWidth:80,naturalHeight:120}}))});
 Object.assign(ctx,{fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){}});
 for(const file of ['maps/elina-home','maps/story-motion-art','maps/sunleaf','events/actors'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,'dist',file+'.js'),'utf8'),world);
 const {home,fieldArt,village,actors}=vm.runInContext(
  '({home:ElinaHome,fieldArt:StoryField,village:SunleafVillage,actors:StoryActors})',world);
 world.MAPS[story.ids.home].interior=home;
 world.MAPS[story.ids.village].villageArt=village;
 function frame(){
  frames.length=shadows.length=0;
  story.scenery();
  return frames.map(f=>f[0]);
 }
 return {world,story,enter,frames,shadows,loads,clock,frame,actors,fieldArt};
}

test('village handoff uses one smith sprite at the existing marker without the old merchant',()=>{
 const {world,enter,story,frames,shadows,loads,frame,fieldArt}=fieldScene();
 enter('village','heal');world.cam=1795;
 const people=fieldArt.images(world.MAPS[world.p.map]);
 assert.deepEqual(frame(),['assets/story/motions/village.webp','assets/story/npcs/elina.webp']);
 world.p.story.id='knife';world.cam=1180;
 const smith=people.find(img=>img.file.endsWith('/npcs/duncan.webp'));
 assert.deepEqual([smith.naturalWidth,smith.naturalHeight],[280,512]);
 smith.naturalWidth=0;assert.deepEqual(frame(),[]);
 smith.naturalWidth=280;
 for(const heroX of [1800,1682]){
  world.p.x=heroX;
  assert.deepEqual(frame(),[smith.file]);
  assert.equal(story.marker(),1682);
  assert.equal(frames[0][2]+frames[0][4],0);
  assert.equal(shadows.filter(([x,y])=>x===1682&&y===573).length,1);
 }
 assert.equal(loads.filter(f=>f===smith.file).length,1);
 assert.equal(story.shopAt().target,'duncan');
});

test('Duncan remains the village speaker when accepting and resuming the dagger lesson',()=>{
 const {world,enter,story,frame}=fieldScene();
 enter('village','knife');
 const {p}=world;
 p.x=story.marker();
 Object.assign(world,{started:true,menuOpen:false});
 world.StoryDialogue.open=(q,mode,finish)=>{
  assert.equal(q.npc,'던컨');
  assert.equal(mode,'offer');
  finish();
 };
 assert.equal(story.shopAt().target,'duncan');world.cam=1180;
 story.talk();
 const uid=p.story.knifeUid;
 assert.ok(uid);
 story.arrive();
 assert.equal(p.story.knifeUid,uid);
 assert.equal(p.gear.inventory.length,1);
 assert.equal(p.story.count,0);
 assert.deepEqual(frame(),['assets/story/npcs/duncan.webp']);
});

test('Elina breathes with her boots grounded and the walk sheet takes over during travel',()=>{
 const {enter,clock,frames,shadows,frame,actors}=fieldScene();
 enter('home','dream');
 const heights=[];
 for(const ms of [0,785,2356]){
  clock.ms=ms;
  assert.deepEqual(frame(),['assets/story/npcs/elina.webp']);
  assert.equal(shadows.filter(([x])=>x===480).length,1);
  assert.equal(frames[0][2]+frames[0][4],0);
  heights.push(frames[0][4]);
 }
 assert.ok(heights[1]>heights[0]&&heights[0]>heights[2]);
 enter('flowers','flower');
 frames.length=0;
 actors.sprite('엘리나',480,-1,175,39);
 assert.equal(frames.length,1);
 assert.deepEqual(frames[0].slice(0,3),['assets/story/motions/flowers.webp',1536,0]);
});

test('both camp visits keep the tent without phantom quest actors, and Leon appears in the forest',()=>{
 const {enter,world,frame,story}=fieldScene();
 for(const id of ['rescue','patrol']){
  enter('camp',id);world.p.x=922;
  assert.deepEqual(frame(),['assets/story/shops/camp.webp']);
  assert.equal(story.shopAt().target,'camp');
  enter('wind',id);assert.deepEqual(frame(),['assets/story/motions/village.webp']);
 }
});

test('the forge never trades at its retired location, and remains open independent of quest markers',()=>{
 const {world,story,enter}=field();
 for(const id of ['meal','farm','heal','flower']){
  enter('village',id);
  for(const x of [842,922,1002])assert.equal(story.shopAt(x,574),null);
 }
 enter('village','knife');world.p.x=1682;
 assert.equal(story.shopAt().target,'duncan');
 story.toggle();assert.equal(story.marker(),null);assert.equal(story.shopAt().target,'duncan');
 story.toggle();assert.equal(story.shopAt().target,'duncan');
});

test('only the burning village replaces Elina with the fallen sprite and keeps her pose fixed',()=>{
 const {world,enter,actors,fieldArt,frames}=fieldScene();
 enter('fire','farewell');
 const images=fieldArt.images(world.MAPS[world.p.map]);
 assert(images.some(i=>i.file.endsWith('/elina-fallen.webp')));
 for(const dir of [-1,1])actors.sprite('엘리나',480,dir);
 assert.deepEqual(frames[0],['assets/story/npcs/elina-fallen.webp',405,528,150,50]);
 assert.deepEqual(frames[1],frames[0]);
 enter('flowers','flower');actors.sprite('엘리나',480,-1);
 assert(frames[2][0].endsWith('/elina.webp'));
});
