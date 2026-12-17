'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const text=name=>fs.readFileSync(path.join(__dirname,'dist',name),'utf8');
const ids=['sleep','wake','palm'];
const motions=ids.map(id=>require('../art-source/story/motions/anchors/'+id+'-anchors.json').motions[id]);
function context(){
 const w=vm.createContext({atob,Path2D:class {}});
 w.window=w;
 for(const file of ['model.js','prologue-data.js','prologue.js'])vm.runInContext(text('gear/'+file),w);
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
  const before=JSON.stringify(p),stats=JSON.stringify(model.getBonuses(0));
  if(mask===127)assert.deepEqual({...model.getBonuses(0)},{attackFlat:4,attackPct:2,walkPct:1});
  for(const sex of ['male','female'])for(const f of w.PrologueFrames[sex]){
   const order=[],g={save(){},restore(){},translate(){},scale(){},drawImage(){order.push('body')}};
   const plan=w.PrologueParts.drawStoryFrame(g,{motionId:f.motionId,mask:model.equippedMask(),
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
 w.PrologueParts.ready=()=>Promise.resolve();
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
 assert.equal(w.makeLeafOutfit,undefined);
 assert.doesNotMatch(html+text('gear/prologue.js'),/\b(parent|localStorage|sessionStorage|indexedDB|makeLeafOutfit)\b/);
});
