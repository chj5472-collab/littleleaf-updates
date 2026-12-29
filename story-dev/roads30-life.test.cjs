'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const html=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
const files=Array.from(html.slice(html.indexOf('events/job-chapters.js')).matchAll(/events\/[\w-]+\.js/g),m=>m[0]);
function fixture(){
 const c={GROUND:574,started:true,characterCreated:true,activeCharacterSlot:0,secondJobTestVisit:false,StoryTrial:{active:()=>false},
  Story:{ids:{},stages:[],current(){}},MAPS:[],p:{map:0},Windhaven:{data:{springs:{}}},cam:0,W:1280,
  document:{createElement:()=>({style:{}})},Image:class{naturalWidth=864}};
 c.window=c;vm.createContext(c);
 for(const file of [...files,'maps/roads30.js','gear/world-data.js'])vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file,'utf8'),c);
 c.LeafRoads.install();c.atlas=vm.runInContext('LeafAtlasData',c);return c;
}
test('112 map arrangements and 16 journals with visited-only adjacent routes',()=>{
 const c=fixture(),score=c.LeafRoads.score(),songs=new Set();
 assert.equal(c.atlas.pages()[0].nodes.length,1);
 for(const [i,m] of c.MAPS.entries()){
  c.p.map=i;c.atlas.visit();
  const [notes,bass,beat]=score[m.music];songs.add(JSON.stringify(score[m.music]));
  assert.equal(notes.length,64);assert.equal(bass.length,4);assert(beat>.1);
  assert(notes.every(n=>n===null||Number.isFinite(n)));
 }
 assert.equal(songs.size,112);
 const pages=c.atlas.pages();assert.equal(pages.length,16);
 for(const page of pages){
  assert.equal(page.nodes.length,7);assert.equal(page.road.length,6);
  assert.equal(page.nodes.filter(n=>n.monster).length,5);
  assert.equal(new Set(page.nodes.map(n=>[n.x,n.y].join())).size,7);
 }
 c.activeCharacterSlot=1;assert.equal(c.atlas.pages().length,1);
});
test('named chapter NPCs have bounded portrait crops, including aliases',()=>{
 const c=fixture(),seen=new Set();
 const parent={append(node){
  const css=node.style.cssText;
  const [,page,x,y]=css.match(/people-(\d).webp"\) -(\d+)px -(\d+)px/);
  const file=fs.readFileSync(__dirname+'/dist/assets/story/roads30/people-'+page+'.webp');
  assert(+x+92<=file.readUIntLE(24,3)+1&&+y+92<=file.readUIntLE(27,3)+1);seen.add(css);
 }};
 for(const api of Object.values(c))if(api?.plan){
  for(const name of Object.values(api.plan().people)){
   if(['모험가','레온'].includes(name))continue;
   if(Object.values(api.plan().enemies).includes(name)){
    let css;c.LeafRoads.portrait({append(n){css=n.style.cssText}},name,api.key);
    assert.match(css,/cast-/);continue;
   }
   let found=false;c.LeafRoads.portrait({append(n){found=true;parent.append(n)}},name);assert(found,name);
  }
 }
 assert.equal(seen.size,65);
});
test('render all enemy states and maintain original boss warning geometry',()=>{
 const c=fixture();c.immune=0;c.GROUND=c.p.y=574;c.p.x=620;
 let draws=0;
 const g=new Proxy({measureText:()=>({width:20}),drawImage(img,...v){assert(v.every(Number.isFinite));draws++}},{get:(o,k)=>o[k]??(()=>{})});
 for(const [i,map] of c.MAPS.entries()){
  const j=map.journey;if(j.i!==6)continue;c.p.map=i;
  const enemies=Object.values(c['Leaf'+j.key[0].toUpperCase()+j.key.slice(1)].plan().enemies);
  for(const [species,name] of enemies.entries()){
   const m={x:650,y:574,alive:true,road:true,species,name,roadBoss:species===6,age:.5,pulse:2.5};
   for(const state of [{},{walking:true},{strikeEnd:1.3},{hurt:.25},{alive:false,death:.2}]){
    const prev=draws;map.leafField.slime(g,{...m,...state},1);assert(draws>prev);
   }
   if(m.roadBoss){
    assert(!c.LeafRoads.strike(m,1.6));assert.equal(m.zones.length,[1,3,4,5][(j.style+j.part)%4]);
    assert.equal(m.radius,75+j.style*8);assert.equal(c.LeafRoads.strike(m,1),(j.style+j.part)%4!==2);
   }
  }
 }
});
test('combat cues share the effects bus and debounce simultaneous hits',()=>{
 const c=fixture();
 let starts=0,ends=0,connections=0;
 const param={setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(v){assert(v>0)}};
 const out={},ac={currentTime:1,
  createOscillator:()=>({frequency:param,connect(){},start(){starts++},stop(t){assert(t>ac.currentTime);ends++}}),
  createGain:()=>({gain:param,connect(dest){assert.equal(dest,out);connections++}})};
 Object.assign(c,{leafSound:{storyBus:()=>({ac,out})},menuOpen:false,mobs:[],GROUND:574,immune:0});
 c.p.map=6;c.p.hp=10;c.p.x=620;c.p.y=574;
 const m={road:true,roadBoss:true,species:6,x:600,alive:true,hurt:.32,strikeEnd:2,pulse:2.5};
 c.mobs.push(m,{...m});c.LeafRoads.tick(.01);assert.equal(starts,6);
 c.LeafRoads.strike(m,1.65);c.LeafRoads.strike(m,1);
 c.mobs.push({...m,alive:false,death:.35});c.LeafRoads.tick(.01);c.LeafRoads.tick(.01);
 assert.equal(starts,12);assert.equal(ends,starts);assert.equal(connections,starts);
});
