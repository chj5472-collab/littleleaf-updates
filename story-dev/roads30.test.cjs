'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
const game=fs.existsSync(root+'/game.js')&&fs.readFileSync(root+'/game.js','utf8');
const xp=game&&vm.runInNewContext(game.match(/const jobLevelXp = (\[[^\]]+\])/)[1]);
const html=require('./rules.json').find(r=>r[2].includes('events/job-chapters.js'))[2];
const files=Array.from(html.slice(html.indexOf('events/job-chapters.js')).matchAll(/events\/([\w-]+)\.js/g),m=>m[0]);
const scripts=files.concat('maps/roads30.js').map(name=>new vm.Script(fs.readFileSync(__dirname+'/dist/'+name,'utf8'),{filename:name}));
for(const job of ['warrior','mage','archer','fighter'])for(const branch of [0,1]){
 test('walking '+job+' Lv.10–30 · '+branch,{skip:!game},()=>{
 const p={job,level:10,xp:0,hp:500,map:0,x:350,y:574,coins:0,potions:0,story:{chapter:1,status:'done',history:{'windhaven:24':{}}},rewards:{}};
 const visited=new Set(),ui={},ctx=new Proxy({measureText:()=>({width:50}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{})});
 let reports=0,bosses=0,loot=0;
 const c={started:true,activeCharacterSlot:1,GROUND:574,ROUTES:{[job]:0},ROUTE_FIELDS:{[job]:[2]},performance,ctx,W:1280,cam:0,immune:0,
  MAPS:[{room:true},{leonX:350},{}],mobs:[],menuOpen:null,Story:{paused:false,ids:{ridge:1},control:id=>id,scatter(){loot++}},
  Windhaven:{data:{springs:{}},springImage(){},foreground(){}},LeafSprings:{interact(){return false},draw(){}},
  $:id=>ui[id]??={dataset:{}},save(){},hud(){},msg(){},nearbyMentor:()=>job,p,leafSound:{play(){}},
  Image:class{naturalWidth=1448},spawn(x,y=574){return {x,y,alive:true,seed:1}},
  loadMap(i){c.mobs=[];p.map=i;p.x=220;c.LeafRoads.enter()},
  advanceJob(){},clearHeldInputs(){},addEventListener(){},JOBS:{warrior:{},mage:{},archer:{},fighter:{}},
  gainXP(x){p.xp+=x;while(p.xp>=xp[p.level-10])p.xp-=xp[p.level++-10]}
 };
 c.window=c;vm.createContext(c);for(const script of scripts)script.runInContext(c);
 class Node {
  children=[];setAttribute(){} focus(){} querySelector(){return new Node()}
  append(n){this.children.push(n)} replaceChildren(){this.children=[]}
  showModal(){this.open=true} close(){this.open=false}
 }
 const sheet=new Node();ui.world=new Node();
 c.document={body:new Node(),createElement:t=>t==='dialog'?sheet:new Node()};
 vm.runInContext(fs.readFileSync(__dirname+'/dist/events/trial.js','utf8'),c);
 const f=c.LeafRoads;f.install();f.install();
 assert.equal(c.MAPS.length,115);assert.equal(Object.keys(c.Windhaven.data.springs).length,16);
 assert.equal(new Set(c.MAPS.slice(3).map(m=>m.storyId)).size,112);
 for(const hz of [30,60,120]){
  let y=574,vy=-650;
  while(vy<0){vy+=1550/hz;y+=vy/hz}
  const height=574-y;
  for(const map of c.MAPS.slice(3)){
   for(const b of map.platforms){
    assert(b.x>0&&b.x+b.w<map.width);
    assert(574-b.y<height||map.platforms.some(step=>574-step.y<height&&step.y>b.y&&step.y-b.y<height&&Math.abs(step.x+step.w-b.x)<20));
   }
  }
 }
 const map=()=>c.MAPS[p.map];
 let fields=0;
 for(let step=0;step<104;step++){
  const api=c.LeafJobChapters.active(),q=api.current();assert(q,'missing '+step);
  if(step===1)assert.equal(p.map,2);
  if(q.map!==map().storyId&&!(q.map==='ridge'&&p.map===1)&&!(q.map.startsWith('mentor_')&&p.map===0)){
   const door=f.gates().at(-1);assert(door,q.id);
   p.x=door.x;f.sign();assert(f.portal(),q.id);
  }
  if(map().journey){
   assert.equal(map().storyId,q.map,q.id);visited.add(q.map);fields++;
   p.story.place=q.map;const saved=p.map;p.map=0;f.restore();assert.equal(p.map,saved);
   f.mini(ctx,x=>x,y=>y);
   f.board();f.sign();map().leafField.draw(ctx,0,1280,1);
   if(q.kind==='talk'){p.x=map().width/2;f.talk()}
   if(q.kind==='inspect'){
    for(let i=0;i<q.total;i++){
     const n=q.order?Number(q.order[i].split('_').pop()):i+1;
     p.x=520+(map().width-1040)*n/(q.total+1);f.talk();
     assert.equal(p.story[api.key].count,i+1,q.id);
    }
   }
   if(q.kind==='kill'){
    for(let i=0;i<q.total;i++){
     f.tick(.25);const m=c.mobs.find(m=>m.alive);assert(m,q.id);
     if(m.roadBoss){bosses++;assert(!f.strike(m,1.7));f.sign();p.y=440;assert(!f.strike(m,1));p.y=574}
     if(!i)map().leafField.slime(ctx,m,1);
     m.alive=false;m.death=0;f.killed(m);const before=loot;f.killed(m);assert.equal(loot,before);
     assert.equal(p.story[api.key].count,i+1,q.id);
    }
    f.talk();
   }
   assert(sheet.open,q.id);
   if(step===1){
    sheet.children.at(-1).children[0].onclick();
    assert.equal(api.current().id,q.id);assert(!sheet.open);f.talk();
   }
   for(let i=0;i<q.lines.length&&sheet.open;i++)sheet.children.at(-1).children.at(-1).onclick();
   assert(!sheet.open,q.id);reports++;
   assert.equal(fields,reports,q.id);
  }else p.x=350;
  const choice=step?branch:({mage:1,archer:[1,2,0],fighter:[0,1,0,2]})[job];
  if(!map().journey)assert(api.finish(1,q.id,choice),q.id);
  assert(p.story[api.key].receipts[q.id],q.id);
  assert(!api.finish(1,q.id,choice),q.id);
  p.story=JSON.parse(JSON.stringify(p.story));
  if(!step){c.loadMap(2);p.rewards[2]=true;c.gainXP(750)}
 }
 assert.equal(p.level,30);assert.equal(p.xp,0);assert.equal(p.map,1);
 assert.equal(visited.size,28);assert.equal(bosses,4);assert.equal(loot,824);
 assert.equal(c.LeafJobChapters.active().log().length,104);
 });
}
