const {webp,expedition}=require('./field-fixtures.cjs');
'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function forest(){
 const urls=[],world=vm.createContext({
  MAPS:[],GROUND:574,WORLD:1930,ElinaHome:{},mobs:[],started:true,menuOpen:false,activeCharacterSlot:0,
  p:{level:4,x:480,y:574,skills:{rock:1},story:{id:'flower',place:'flowers',status:'ready',count:0,items:[]}},
  Image:class{set src(url){urls.push(url)}},save(){},hud(){},msg(){},bindings:{},keyName(){},
  maxHP:()=>120,maxMP:()=>70,xpToNextLevel:()=>200,gainXP(){}
 });
 world.window=world;
 for(const file of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard',
    'dist/maps/highland-routes','dist/maps/starflower-grove','story'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,file+'.js'),'utf8'),world,{filename:file});
 const story=vm.runInContext('Story',world);
 story.register(world.MAPS);
 const map=world.MAPS[world.p.map=story.ids.flowers];
 story.arrive();
 return {world,story,urls,map,art:map.groveArt};
}

test('only the forest requests the grove plate, sprites and theme, once per page',()=>{
 const {world,art,map,urls}=forest();
 assert.deepEqual(world.MAPS.filter(m=>m.groveArt||m.music==='starflower').map(m=>m.storyId),['flowers']);
 assert.equal(map.width,1930);assert.equal(map.platforms.length,18);
 assert.equal(map.music,'starflower');assert.equal(urls.length,0);
 assert.equal(art.draw(null,0,1280,0,world.p.story),false);
 assert.equal(art.images(),art.images());
 assert.deepEqual(urls,['assets/story/starflower/grove.webp','assets/story/starflower/botany.webp','assets/story/wind-forest/boughs.webp','assets/story/starflower/canopy.webp']);
 const data=fs.readFileSync(path.join(__dirname,'dist',urls[0]));
 assert.equal(data.readUInt16LE(26)&16383,map.width);
 assert.equal(data.readUInt16LE(28)&16383,720);
 for(const file of ['assets/music/five-white-stars.ogg','assets/story/starflower/brook.ogg'])
  assert.equal(fs.readFileSync(path.join(__dirname,'dist',file)).toString('ascii',0,4),'OggS');
});

test('five real pickups survive re-entry, then the alarm and departure keep the garden picked',()=>{
 const {world,art,story}=forest(),p=world.p;
 assert.equal(story.marker(),480);assert.equal(story.target(),null);
 story.accept(true);assert.equal(p.story.actorCue,'home');
 // StoryActors clears the exit cue when Elina finishes walking away.
 delete p.story.actorCue;delete p.story.actorPlace;delete p.story.actorPlayerX;delete p.story.actorFrom;
 for(const [i,[x,y]] of [...story.flowerPath].reverse().entries()){
  p.x=x;p.y=y;assert.deepEqual([...story.target()],[x,y]);
  p.x=x;p.y=y-30;world.StoryDialogue={open(q,mode){assert.equal(mode,'guide')}};story.talk();assert.equal(p.story.count,i);
  p.y=y;story.talk();p.story=JSON.parse(JSON.stringify(p.story));story.restore();story.arrive();
  assert.equal(p.story.flowers[i],4-i);story.talk();assert.equal(art.picked(p.story),i+1);assert.equal(p.story.count,i+1);
 }
 assert.equal(story.target(),null);assert.equal(story.marker(),1000);assert.equal(story.soloLabel(),'1층 냇가에서 별꽃 엮기');
 p.x=story.marker();p.y=574;world.StoryDialogue={open(q,mode,done){assert.equal(mode,'report');done()}};
 world.StoryActors={tick(){}};story.talk();assert.equal(p.story.id,'alarm');assert.equal(p.story.actorCue,'alarm');
 assert.equal(art.picked(p.story),5);assert.equal(story.exit(),undefined);
 story.accept(true);story.complete();
 assert.equal(p.story.id,'farewell');assert.equal(art.picked(p.story),5);assert.equal(story.exit(),story.ids.fire);
 assert.equal(art.picked({id:'flower',count:0,history:p.story.history}),0);
});

test('garden draws the remaining heads, one wreath only at five and no butterflies during the alarm',()=>{
 const {art}=forest(),draws=[];
 const g=new Proxy({
  drawImage(img,...args){if(img===art.images()[1])draws.push(args)},
  createRadialGradient(){return {addColorStop(){}}}
 },{get:(o,k)=>o[k]??(()=>{})});
 for(const img of art.images())img.naturalWidth=1;
 for(const [id,count,heads,wreath] of [['flower',0,5,0],['flower',2,3,0],['flower',5,0,1],['alarm',0,0,0]]){
  draws.length=0;
  art.draw(g,0,1930,2,{id,count,status:'active'});
  assert.equal(draws.filter(d=>d[0]===2).length,heads);
  assert.equal(draws.filter(d=>d[0]===104&&d[1]===100).length,wreath);
  assert.equal(draws.some(d=>d[0]===54),id==='flower');
 }
});

test('brook decode after leaving is silent, and distance, mute and repeat visits reuse one buffer',async()=>{
 const {world,art}=forest();
 let downloads=0,starts=0,stops=0;
 const levels=[];
 world.fetch=async()=>{downloads++;return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}};
 const ac={currentTime:0,decodeAudioData:async()=>({}),
  createBufferSource:()=>({connect(){},start(){starts++},stop(){stops++}}),
  createGain:()=>({connect(){},gain:{setTargetAtTime(v){levels.push(v)}}})};
 const tick=(wanted,x=0)=>art.ambience(ac,{},wanted,x);
 tick(true);tick(true);tick(false);
 await new Promise(setImmediate);tick(false);
 assert.deepEqual([downloads,starts,stops],[1,0,0]);
 tick(true,220);tick(true,855);assert.ok(levels[1]>levels[0]);
 tick(false);tick(false);tick(true);tick(false);
 assert.deepEqual([downloads,starts,stops],[1,2,2]);
});

test('a count-only save retains its pickups, and a different bloom can be picked next',()=>{
 const {story,world:{p}}=forest();
 story.accept();p.story.count=2;story.restore();
 [p.x,p.y]=story.flowerPath[4];story.talk();
 assert.deepEqual([...p.story.flowers],[0,1,4]);assert.equal(p.story.count,3);
});
test('normal jumps reach the summit, with rounded world offset and slower sky movement',()=>{
 const {story,world,map,art}=forest(),p=world.p,camera=story.camera;
for(const fps of [30,60,120]){
 const floor=[{x:0,y:574,w:1930},...map.platforms],seen=new Set([floor[0]]);
 for(const a of seen)for(let start=a.x+5;start<a.x+a.w;start+=10)for(const d of [-1,0,1]){
  let x=start,y=a.y,v=-650;
  for(let i=0;i<=fps;i++){
   const old=y;x+=260*d/fps;v+=1550/fps;y+=v/fps;
   const b=floor.filter(b=>x>b.x-12&&x<b.x+b.w+12&&old<=b.y+1&&y>=b.y&&v>=0).sort((a,b)=>a.y-b.y)[0];
   if(b){seen.add(b);break}
  }
 }
 assert.equal(seen.size,floor.length);
 for(const [x,y] of story.flowerPath)assert([...seen].some(b=>b.y===y&&x>=b.x&&x<=b.x+b.w));
 }
 const sky=[],g=new Proxy({drawImage(im,x,y){if(im===art.images()[3])sky.push(y)},
  createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 for(const img of art.images())img.naturalWidth=1;
 for(let i=0;i<=240;i++){
  p.y=574-Math.min(1120,i*5);camera.tick(map,i/60);art.draw(g,0,1280,i/60,p.story,camera.lift());
  assert(p.y+camera.lift()>=184&&p.y+camera.lift()<=596);
 }
 assert(camera.lift()>850);assert(sky.at(-1)-sky[0]<camera.lift());
 world.cam=183;
 const {x,y}=camera.screen(600,-546);assert.equal(x,418);assert(Math.abs(y-374)<=2);
 assert.deepEqual({...camera.world(x,y)},{x:600,y:-546});
 camera.focus(-120);assert.equal(camera.lift(),480);camera.focus(null);
 camera.tick({platforms:[{y:-340}]},5);assert.equal(camera.lift(),730);
 camera.tick({platforms:[{y:160}]},6);assert.equal(camera.lift(),0);
});
