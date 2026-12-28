'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
function scene(still=false){
 const urls=[],notes=[],frames=[];
 const ac={state:'running',currentTime:3,
  createOscillator:()=>({frequency:{},connect(){},start(t){notes.push([this.frequency.value,t])},stop(){}}),
  createGain:()=>({connect(){},gain:{setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){}}})
 };
 const p={level:4,x:629,y:574,story:{id:'ash',place:'ruins',status:'ready',count:0,items:[],loss:true}};
 const w=vm.createContext({
  MAPS:[],WORLD:3075,W:1280,GROUND:574,ElinaHome:{},SunleafVillage:{},BurningSunleaf:{},p,
  mobs:[],started:true,menuOpen:false,activeCharacterSlot:0,matchMedia:()=>({matches:still}),
  Image:class{set src(url){urls.push(url)}},document:{hidden:false,createElement:()=>({getContext:()=>({drawImage(){}})})},leafSound:{storyBus:()=>({ac,out:{}})},
  save(){},hud(){},msg(){},xpToNextLevel:()=>200,maxHP:()=>120,maxMP:()=>70,gainXP(){}
 });
 w.window=w;
 for(const file of ['dist/gear/model','dist/gear/ledger','dist/maps/story-field','dist/maps/elina-yard','dist/maps/ruined-sunleaf','story'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,file+'.js'),'utf8'),w,{filename:file});
 const s=vm.runInContext('Story',w);s.register(w.MAPS);
 const map=w.MAPS[p.map=s.ids.ruins],art=map.villageArt;s.arrive();
 const g=new Proxy({drawImage(img,...args){frames.push(args)}},{get:(obj,key)=>obj[key]??(()=>{})});
 function ready(){art.images().forEach((img,i)=>{img.naturalWidth=i?512:3075;img.naturalHeight=i?288:720})}
 function frame(t,view=0){
  frames.length=0;assert.equal(art.draw(g,view,t,'ruins'),true);
  art.clues(g,view,1280,t,p.story,p,574);return frames.slice();
 }
 const leaves=t=>frame(t).filter(row=>row[0]===70&&row[1]===196&&row[6]>32);
 return {w,s,p,map,art,ready,urls,frame,leaves,notes};
}

test('only ruins loads the new street, once, and preserves both adjacent village states',()=>{
 const {w,s,map,art,urls}=scene();
 assert.equal(w.MAPS[s.ids.fire].villageArt,w.BurningSunleaf);
 assert.equal(w.MAPS[s.ids.village].villageArt,w.SunleafVillage);
 assert.equal(art,vm.runInContext('RuinedSunleaf',w));
 assert.equal(map.width,3075);assert.equal(map.platforms.length,0);assert.equal(s.shopAt(922,574),null);
 assert.equal(art.draw(null,0,0,'fire'),false);assert.equal(urls.length,0);
 assert.equal(art.draw(null,0,0,'ruins'),false);assert.equal(art.images(),art.images());
 assert.deepEqual(urls,['assets/story/ruined-panorama.webp','assets/story/ruined-village/ashes.webp']);
 const [street,sheet]=urls.map(f=>fs.readFileSync(path.join(__dirname,'dist',f)));
 assert.equal(street.toString('ascii',12,16),'VP8L');
 assert.deepEqual([0,14].map(k=>((street.readUInt32LE(21)>>>k)&16383)+1),[3075,720]);
 assert.equal(sheet.toString('ascii',12,16),'VP8L');
 const v=sheet.readUInt32LE(21);assert.ok(v&(1<<28));
 assert.deepEqual([(v&16383)+1,((v>>>14)&16383)+1],[512,288]);
});

test('one live ash pickup sounds once and stays gone through reload and the chapter ending',()=>{
 const {s,p,ready,leaves,frame,notes}=scene();ready();
 assert.equal(s.marker(),690);assert.equal(s.exit(),undefined);assert.equal(leaves(0).length,1);
 s.accept(true);assert.deepEqual([...s.target()],[690,574]);assert.equal(leaves(.1).length,1);
 s.talk();assert.equal(p.story.count,1);
 assert.equal(leaves(.5).length,1);assert.equal(leaves(1.4).length,0);
 assert.deepEqual(notes,[[587.33,3],[293.66,3.2]]);
 p.story=JSON.parse(JSON.stringify(p.story));s.restore();s.arrive();
 assert.equal(leaves(2).length,0);s.complete();assert.equal(leaves(3).length,0);
 assert.equal(p.story.raidEnd,'ash');assert.equal(p.story.loss,true);
 assert.deepEqual([...p.story.items],['검은 잎']);assert.equal(s.exit(),s.ids.wind);
 assert.equal(frame(4,770).filter(row=>row[0]===70&&row[1]===196&&row[6]===32).length,4);
 assert.equal(notes.length,2);
});

test('distant sill leaves are culled beyond the left edge and weather never edits the save',()=>{
 const {frame,p,ready}=scene();ready();
 const before=JSON.stringify(p);
 const sign=row=>row[0]===70&&row[1]===196&&row[6]===32;
 const a=frame(1),b=frame(2);
 assert.equal(a.filter(sign).length,4);assert.deepEqual(a.filter(sign),b.filter(sign));
 assert.notDeepEqual(a.filter(row=>row[1]===0),b.filter(row=>row[1]===0));
 const right=frame(2,1795);assert.equal(right.filter(sign).length,3);
 assert.deepEqual(right[0],[1795,0,1280,720,0,0,1280,720]);
 assert.equal(JSON.stringify(p),before);
});

test('reduced motion freezes local weather and skips the leaf flight',()=>{
 const {frame,ready,leaves,s}=scene(true);ready();
 assert.deepEqual(frame(0),frame(6));
 s.accept(true);assert.deepEqual(frame(7),frame(8));
 s.talk();assert.equal(leaves(8.1).length,0);
});
