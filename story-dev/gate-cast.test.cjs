'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {dimensions}=require('./check-map.cjs');
const script=f=>fs.readFileSync(path.join(__dirname,'dist',f+'.js'),'utf8');
function setup(){
 const c={Image:class{naturalWidth=896},performance:{now:()=>1000}};
 c.window=c;vm.createContext(c);vm.runInContext(script('maps/gate-cast'),c);
 return c;
}
test('16 looks • lazy sheet reuse • both directions and all 14 frames',()=>{
 const cast=setup().LeafGateCast;
 assert.deepEqual([...cast.ids],require('./art-source/gate-cast/ids.json'));
 assert.equal(cast.image('kyle'),undefined);
 for(const id of cast.ids){
  const sheet=cast.image(id);
  assert.deepEqual(dimensions(path.join(__dirname,'dist',sheet.src)),[896,304]);
  const used=new Set();
  for(const action of ['idle','front','walk'])for(let i=0;i<500;i++)
    used.add(cast.frame(id,i/50,action));
  assert.equal(used.size,14);
  for(const dir of [-1,1]){
   const coords=[],g={save(){},restore(){},translate(...p){coords.push(p)},scale(u,v){assert.equal(u,dir);assert.equal(v,1)},
    drawImage(src,x,y,w,h,dx,dy,dw,dh){
     assert.equal(src,sheet);assert(x>=0&&y>=0&&x+w<=896&&y+h<=304);
     assert.deepEqual([w,h,dx,dy,dw,dh],[128,152,-64,-144,128,152]);
    }};
   assert(cast.draw(g,id,120,574,1,dir,'walk',64));assert.deepEqual(coords,[[120,574]]);
  }
 }
});
test('quest-only sprites, injured Ren and no duplicate of map-owned NPC',()=>{
 const c=setup(),ids={},maps=['boriyeoul','barleyWaves','windmillHill','brookwoodTrail','ag_road','ashgate'].map((storyId,i)=>{
  ids[storyId]=i;return {storyId,npcs:[],localLinks:[]};
 });
 for(let i=0;i<3;i++){maps[i].localLinks.push({to:maps[i+1].storyId});maps[i+1].localLinks.push({to:maps[i].storyId})}
 const journal={windhaven:{arrivedJob:'warrior',palaceStep:17,patrol:{stage:9}},harvest:{sites:[]}};
 const noop=()=>{},calls=[];
 Object.assign(c,{Story:{ids,npcName:noop,npcQuestMark:noop,control:noop},MAPS:maps,cam:500,W:1280,GROUND:574,
  p:{map:0,x:1000,job:'warrior',level:20,story:{journal}}});
 vm.runInContext(script('events/warrior-harvest'),c);
 const g={save:noop,restore:noop,translate:noop,scale:noop,fillRect:noop,drawImage(img){calls.push(img.src)}};
 for(const [i,map,id] of [[2,0,'barley_howard'],[6,0,'barley_betty'],[13,4,'ren_injured'],[14,5,'edda']]){
  journal.harvest.i=i;c.p.map=map;c.cam=map?500:0;c.LeafHarvest.draw(g);
  assert.deepEqual(calls.splice(0),['assets/story/gate-cast/'+id+'.webp']);
 }
 maps[5].npcs.push({npcId:'edda',x:1350});c.LeafHarvest.draw(g);assert.equal(calls.length,0);
});
