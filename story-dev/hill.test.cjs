'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');

function hill(){
 const urls=[];
 const w=vm.createContext({
  MAPS:[],WORLD:1760,GROUND:574,mobs:[],ElinaHome:{},started:true,menuOpen:false,
  p:{x:220,y:574,skills:{rock:1},story:{id:'fruit',status:'ready',count:0}},
  Image:class{set src(url){urls.push(url)}},spawn:x=>({x,alive:true}),
  maxMP:()=>60,bindings:{},keyName(){},msg(){},save(){},hud(){}
 });
 w.window=w;w.activeCharacterSlot=0;
 for(const file of ['dist/gear/model.js','dist/gear/ledger.js','dist/maps/story-field.js','dist/maps/elina-yard.js','dist/maps/little-hill.js','story.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),w,{filename:file});
 const story=vm.runInContext('Story',w);
 story.register(w.MAPS);
 w.p.map=story.ids.hill;
 story.arrive();
 const map=w.MAPS[w.p.map];
 return {w,story,urls,map,art:map.hillArt};
}

test('the hill uses its own lazy assets, and the original two landing surfaces cast the player shadow',()=>{
 const {w,art,urls,map}=hill();
 assert.deepEqual(w.MAPS.filter(m=>m.hillArt).map(m=>m.storyId),['hill']);
 assert.deepEqual(urls,[]);
 assert.equal(art.actor(null,480,574,-1),false);
 assert.equal(art.draw(null,0,1280,0,w.p.story),false);
 const slime={};
 assert.equal(art.images(slime)[2],slime);
 assert.equal(art.images(slime).length,3);
 assert.deepEqual(urls,['assets/story/little-hill.webp','assets/story/npcs/lumi.webp']);
 for(const url of urls)assert.ok(fs.existsSync(path.join(__dirname,'dist',url)));
 const feet=[],g={save(){},beginPath(){},ellipse(x,y){feet.push(y)},fill(){},restore(){}};
 for(const [x,y] of [[220,574],[631,457],[916,450],[965,363],[1235,363],[758,574]])
  art.shadow(g,{x,y},574,map.platforms);
 assert.deepEqual(feet,[574,457,457,363,363,574]);
});

test('the ground cannot harvest the fruit and a completed pickup stays gone for Robin',()=>{
 const {w,art,story}=hill(),{p}=w;
 story.accept(true);
 assert.deepEqual([...story.target()],[758,457]);
 p.x=758;story.talk();
 assert.equal(art.picked(p.story),false);
 p.y=457;story.talk();story.arrive();
 assert.equal(p.story.count,1);
 assert.equal(story.target(),null);
 assert.equal(art.picked(p.story),true);
 p.story={id:'stone',count:0,status:'ready'};
 story.accept(true);
 assert.equal(art.picked(p.story),true);
 assert.equal(w.mobs.length,story.current().total);
 assert.ok(w.mobs.every(m=>m.monsterId==='grass_slime'));
 assert.equal(art.picked({id:'heal',history:{fruit:{coins:10}}}),true);
 assert.equal(art.picked({id:'fruit',history:{fruit:true},count:0}),false);
});
