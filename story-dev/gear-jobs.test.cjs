'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {build,serialize}=require('./gear-tools/job-sheets.cjs');
const L=require('./dist/gear/job-layers.js');
const text=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const db=build(),sheets=db.sheets;
const handSource=text('../art-source/story/gear/first-jobs/fighter-hand-frames.js');
const hands=vm.runInNewContext(handSource+';fighterHandFrames');

test('installed sources and F8 index agree with the original v1.0.675 pair set',()=>{
 assert.equal(serialize(db),text('dist/gear/job-sheets.js'));
 assert.equal(sheets.length,298);assert.equal(sheets.reduce((sum,s)=>sum+s.size,0),124172280);
 assert.equal(new Set(sheets.map(s=>s.path)).size,298);
 const counts={warrior:[84,542,3],mage:[100,404,4],archer:[74,450,3],fighter:[40,160,3]};
 for(const [job,[files,frames,weapons]] of Object.entries(counts)){
  const rows=sheets.filter(s=>s.job===job);
  assert.equal(rows.length,files);assert.equal(rows.reduce((n,s)=>n+(s.count||0),0),frames);
  assert.equal(new Set(rows.map(s=>s.kit)).size,weapons+1);
 }
 if(process.env.LEAF_TEST_DIST&&fs.existsSync(path.resolve(process.env.LEAF_TEST_DIST,'fighter-hand-frames.js')))
  assert.deepEqual(build(process.env.LEAF_TEST_DIST),db);
});
test('all source cells and foot pivots fit, without exposing inactive fighter tiles',()=>{
 for(const s of sheets){
  if(s.move==='hands')continue;
  for(let k=0;k<s.count;k++){
   const f=L.frame(s,k);
   assert(f.sx>=0&&f.sy>=0&&f.sx+f.w<=s.width&&f.sy+f.h<=s.height,s.path);
   assert.equal(f.root[0],f.w/2);assert(f.root[1]<=f.h);
   for(const dir of [-1,1])assert.deepEqual(L.world(f,s.root,30,40,.25,dir),[30,40]);
  }
  assert.throws(()=>L.frame(s,s.count),RangeError);
  assert.throws(()=>L.frame(s,-1),RangeError);
 }
 const find=(move,sex='male')=>sheets.find(s=>s.move===move&&s.sex===sex);
 assert.equal(L.frame(find('motion'),0).tile,9);
 assert.equal(L.frame(find('skills'),3).tile,11);
 assert.deepEqual(sheets.find(s=>s.kit==='greatsword'&&s.sex==='female'&&s.move==='idle').root,[204,717]);
 assert.equal(L.frame(find('twinMoon'),0).root[1],243);
});
test('first fighter field glove draws match all native source and destination rectangles, with no extra writes',()=>{
 const code=text('../overlay/dist/fighter.js');
 const original=code.slice(code.indexOf('function drawFighterHands('),code.indexOf('const fighterFieldHeights'));
 const c=vm.createContext({window:{LeafJobLayers:L},p:{job:'fighter',equipment:{},gear:{version:1}},custom:{},fighterEquipmentArt:()=>c.art});
 vm.runInContext(handSource+'\n'+original,c);const native=c.drawFighterHands;
 vm.runInContext(text('dist/gear/job-field.js'),c);
 assert.notEqual(c.drawFighterHands,native);
 let total=0;
 for(const atlas of sheets.filter(s=>s.move==='hands')){
  c.custom.gender=atlas.sex;c.p.equipment.weapon=atlas.kit;
  c.art={naturalWidth:atlas.width,naturalHeight:atlas.height,complete:true};
  const before=JSON.stringify(c.p);
  for(const s of sheets.filter(s=>s.job==='fighter'&&s.sex===atlas.sex&&s.kit==='unarmed'&&s.move!=='front')){
   for(let k=0;k<s.count;k++){
    const {tile}=L.frame(s,k),rect=hands[s.sex][s.move][tile];
    assert(rect,s.path);
    const args=[s.move,tile,-22.625,-38.5,0.28],a=[],b=[];
    native({drawImage:(...cmd)=>a.push(cmd)},...args);
    c.drawFighterHands({drawImage:(...cmd)=>b.push(cmd)},...args);
    assert.equal(a.length,1);
    assert.deepEqual(b,a);total++;
   }
  }
  assert.equal(JSON.stringify(c.p),before);
 }
 assert.equal(total,456);
 c.p.secondJob='breaker';let calls=0;
 c.window.LeafJobLayers={patch:()=>assert.fail('second job was intercepted')};
 c.drawFighterHands({drawImage:()=>calls++},'side',0,0,0,1);
 assert.equal(calls,1);
});
test('joint records are source-bound, require real measurements and enforce a hidden blade',()=>{
 const s=sheets[0],rig=L.template(s,0);
 assert(L.validate(s,0,rig).includes('brow'));
 for(const key of ['brow','shoulder','hip','elbow','cape','shirtCenter','pantsCenter','gripZone'])rig[key]=[5,10];
 Object.assign(rig,{shoulderRad:0,hatRad:0,bootTops:[[1,1],[2,2]],knees:[[3,3],[4,4]],farHandHidden:true,weaponVisible:false});
 assert.deepEqual(L.validate(s,0,rig),[]);
 assert(L.validate(s,1,rig).includes('source'));
 assert(L.validate(s,0,{...rig,guard:[4,5]}).includes('hidden weapon'));
 assert(L.validate(s,0,{...rig,farHandHidden:false}).includes('freeHandZone'));
 assert(L.validate(s,0,{...rig,weaponVisible:true}).includes('weapon'));
});
test('the shared renderer mirrors once, orders clothing and preserves the foreground fingers',()=>{
 const s=sheets[0],rig=L.template(s,0);
 for(const key of ['brow','shoulder','hip','elbow','cape','shirtCenter','pantsCenter','gripZone'])rig[key]=[5,10];
 Object.assign(rig,{shoulderRad:0,hatRad:0,bootTops:[[1,1],[2,2]],knees:[[3,3],[4,4]],farHandHidden:true,weaponVisible:false});
 const draws=[],scales=[],offsets=[];let depth=0;
 const g={save(){depth++},restore(){depth--},translate(...v){offsets.push(v)},rotate(){},scale(...v){scales.push(v)},drawImage(art){draws.push(art.name)}};
 const layers={};
 for(const name of ['fingers','hat','body','weapon','offhand','farGlove','shirt','pants','backCape','glove'])
  layers[name]={image:{name,width:s.width,height:s.height}};
 layers.hat.mount='brow';
 const spec={sheet:s,k:0,x:60,y:30,unit:.5,dir:-1,layers,rig};
 assert(L.draw(g,spec));assert.equal(depth,0);assert.deepEqual(scales,[[-.5,.5]]);
 assert.deepEqual(offsets.at(-1),rig.brow);
 assert.deepEqual(draws,['backCape','body','pants','shirt','hat','glove','fingers']);
 Object.assign(rig,{weaponVisible:true,guard:[5,10],bladeLength:32,bladeRad:.4,farHandHidden:false,freeHandZone:[12,5]});
 draws.length=0;L.draw(g,spec);
 assert.deepEqual(draws,['backCape','farGlove','body','pants','shirt','hat','offhand','weapon','glove','fingers']);
 assert.equal(depth,0);
 assert(!L.patch(g,layers.body.image,[s.width-1,0,3,1,0,0]));
});
test('development viewer uses the installed atlas, not a second set of images in dist',()=>{
 for(const file of ['job-field','job-layers','job-sheets','job-viewer'])new vm.Script(text('dist/gear/'+file+'.js'));
 const html=text('dist/gear/jobs.html');
 for(const file of ['job-sheets.js','job-layers.js','job-viewer.js','job-viewer.css','../fighter-hand-frames.js'])
  assert.equal(html.split('"'+file+'"').length,2);
 for(const sheet of sheets)assert(!fs.existsSync(path.join(__dirname,'dist',sheet.path)));
 // Canvas.save() preserves the current transform while drawing the foot guides.
 const viewer=text('dist/gear/job-viewer.js').replaceAll('g.save()', '');
 assert.doesNotMatch(viewer,/\b(save|perform|receive|equip)\s*\(/);
});
