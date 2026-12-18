'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {gunzipSync}=require('node:zlib');
const L=require('./dist/gear/job-layers.js'),P=require('./dist/gear/fighter.js');
const guides=require('../art-source/story/gear/fighter/guides.json');
const read=name=>fs.readFileSync(path.join(__dirname,'dist/gear',name));
const catalog=vm.runInNewContext(read('job-sheets.js')+';window.LeafJobSheets',{window:{}});
const source=catalog.sheets.filter(s=>s.job==='fighter');
const hands=vm.runInNewContext(read('../../../art-source/story/gear/first-jobs/fighter-hand-frames.js')+';fighterHandFrames');
const bytes=key=>gunzipSync(read('fighter/'+key+'.bin'));
const kits=['unarmed','handWrap','leatherFist','ironFist'];
test('the two fighter bodies share 152 moving poses, with eight independent fronts and six overlay atlases',()=>{
 assert.equal(source.length,40);
 assert.equal(Object.keys(guides).length,34);
 let count=0,pixels=0,fronts=0;
 for(const sex of ['male','female'])for(const kit of kits){
  const key=sex+'-'+kit,pack=P.unpack(bytes(key),key);
  const sheets=source.filter(s=>s.sex===sex&&s.kit===kit&&s.move!=='hands');
  assert.equal(pack.size,sheets.length);
  let n=0,size=0;
  for(const s of sheets){
   const record=pack.get(s.path),guide=guides[s.path];
   assert.equal(record.sha256,s.sha256);assert.equal(guide.sha256,s.sha256);
   assert.equal(guide.frames.length,s.count);
   for(const [k,cell] of record.frames.entries()){
    const {rig,counts,mask,W,H}=cell,f=L.frame(s,k);
    assert.deepEqual(L.validate(s,k,rig),[]);
    assert.equal(mask.length,W*H);
    assert.equal(counts.length,P.names.length);
    for(const index of [0,1,2,3,4,5,7,9])assert(counts[index]>0,s.path+' slot '+index);
    assert.equal(rig.weaponVisible,kit!=='unarmed');
    assert.equal(!!counts[6],rig.weaponVisible);
    assert.equal(rig.farHandHidden,guide.frames[k].split('/')[3].length===4);
    assert.equal(rig.wrists.length,rig.farHandHidden?1:2);
    assert.equal(rig.feet.length,2);
    if(s.move==='front')fronts++;
    else{
     assert.equal(kit,'unarmed');
     assert(counts[8]>0);
     assert(hands[sex][s.move][f.tile]);
     if(s.move==='skills')assert.equal(f.tile,8+k);
     if(s.move==='motion')assert.equal(f.tile,9+k);
    }
    for(const [x,y] of [rig.brow,rig.elbow,rig.shoulder,rig.cape,rig.hip,rig.gripZone,rig.freeHandZone,
     rig.shirtCenter,rig.pantsCenter,...rig.knees,...rig.bootTops,...rig.wrists,...rig.feet].filter(Boolean))
     assert(x>=0&&x<f.w&&y>=0&&y<f.h,s.path+' '+k);
    for(const dir of [-1,1])assert.deepEqual(L.world(f,rig.root,300,450,.37,dir),[300,450]);
    pixels+=counts.reduce((a,b)=>a+b,0);n++;size+=W*H*4;
   }
  }
  assert(size<28*1024*1024);assert.equal(n,kit==='unarmed'?77:1);count+=n;
 }
 assert.deepEqual({count,fronts,pixels},{count:160,fronts:8,pixels:7802297});
});
test('equipped fighter hands cover fingers once and stay out of bare previews and isolated slots',()=>{
 const atlas={naturalWidth:300,naturalHeight:250},rect=[7,8,50,40,21,22];
 for(const mode of ['joined','original','joints','cloth','weapon']){
  const overlay=P.handLayer(atlas,rect,mode);
  assert.equal(overlay.image,atlas);assert.equal(overlay.rect,rect);
 }
 for(const mode of ['hidden','base',...P.names.filter(name=>name!=='weapon')])assert.equal(P.handLayer(atlas,rect,mode),null);
 assert.equal(P.handLayer(null,rect,'joined'),null);
 assert(L.order.indexOf('handGear')>L.order.indexOf('fingers'));
 const sheet={count:1,cols:1,rows:1,width:100,height:100,root:[50,95],first:0,ref:90};
 const log=[],g={save(){},restore(){},translate(){},scale(){},drawImage(...args){log.push(args)}};
 const body={width:100,height:100},fingers={width:100,height:100};
 L.draw(g,{x:0,y:0,unit:1,sheet,k:0,dir:-1,layers:{body:{image:body},fingers:{image:fingers},handGear:P.handLayer(atlas,rect,'joined')}});
 assert.deepEqual(log.map(row=>row[0]),[body,fingers,atlas]);
 assert.deepEqual(log.at(-1).slice(1),[7,8,50,40,21,22,50,40]);
});
test('removing a training uniform only recolors orange cloth and retains alpha, skin and trim',()=>{
 const n=P.names.length,cell={mask:Uint8Array.from(P.names.keys()),W:n,H:1,span:n};
 const raw=Uint8ClampedArray.from(P.names.flatMap(()=>[225,108,38,188]));
 const before=raw.slice(),out=P.paint(cell,raw,'cloth');
 for(let j=0;j<n;j++){
  const rgba=a=>a.slice(j*4,j*4+4);
  if(j===2||j===3)assert.notDeepEqual(rgba(out),rgba(raw));
  else assert.deepEqual(rgba(out),rgba(raw));
  assert.equal(out[j*4+3],188);
 }
 assert.deepEqual(before,raw);
 for(const rgb of [[34,22,18],[244,183,138],[229,199,169]]){
  raw.set(rgb,8);raw.set(rgb,12);assert.deepEqual(P.paint(cell,raw,'cloth').slice(8,16),raw.slice(8,16));
 }
});
test('fighter field follows native tile offsets, bypasses special effects and rejects stale actor and second job work',async()=>{
 const p={job:'fighter',equipment:{weapon:'ironFist',armor:false},gear:{claimed:{}},coins:27};
 const image={src:'https://localhost/assets/fighter/female-skills.webp?v=1',complete:true,naturalWidth:1448,naturalHeight:1086};
 const fx={...image,src:'https://localhost/assets/fighter/sky-fx.webp'};
 const requests=[],jobs=[],seen=[],piece={width:120,height:200};
 const c=vm.createContext({p,custom:{gender:'female'},AbortController,performance,setTimeout:()=>0});
 c.window=c;c.requestIdleCallback=fn=>jobs.push(fn);
 c.LeafFighterParts={loadPack:(sex,kit,signal)=>new Promise(resolve=>requests.push({sex,kit,signal,resolve})),
  render(art,sheet,k,mode){assert.equal(mode,'cloth');seen.push(k);return {image:piece}}};
 c.drawFighterSprite=function(g,tile){
  g.drawImage(image,tile%4*362,Math.floor(tile/4)*362,362,362,-181,-348,362,362);
  g.drawImage(fx,0,0,362,362,0,0,362,362);return true;
 };
 vm.runInContext(read('fighter-field.js').toString(),c);
 const snap=tile=>{
  const calls=[];
  assert(c.drawFighterSprite({drawImage(...args){calls.push(args)}},tile));
  assert.equal(calls[1][0],fx);
  return calls[0];
 };
 const before=JSON.stringify(p);
 assert.equal(snap(8)[0],image);
 assert.equal(requests[0].kit,'unarmed');
 requests[0].resolve(new Map([['assets/fighter/female-skills.webp',{cols:4,rows:3,width:1448,height:1086,first:8,
  count:4,move:'skills',frames:Array.from({length:4},()=>({l:15,t:19,W:120,H:200}))}]]));
 await new Promise(r=>setImmediate(r));
 assert.equal(snap(7)[0],image);
 for(let i=0;i<3;i++)assert.deepEqual(snap(9),[piece,0,0,120,200,-166,-329,120,200]);
 assert.deepEqual(seen,[1]);assert.equal(JSON.stringify(p),before);
 p.equipment.weapon='handWrap';assert.equal(snap(9)[0],piece);assert.equal(requests.length,1);
 c.custom.gender='male';assert.equal(snap(9)[0],image);assert(requests[0].signal.aborted);
 p.secondJob='breaker';assert.equal(snap(9)[0],image);assert(requests[1].signal.aborted);
 requests[1].resolve(new Map());jobs.forEach(fn=>fn());assert.deepEqual(seen,[1]);
 p.secondJob=null;p.equipment.armor=true;assert.equal(snap(9)[0],image);assert.equal(requests.length,2);
});
test('the viewer and field use the same profile and keep the hand atlas out of the body decoder',()=>{
 const field=require('./rules.json').find(r=>r[0]==='index.html'&&r[2].includes('gear/job-field.js'))[2];
 const viewer=read('jobs.html').toString();
 assert(field.indexOf('gear/fighter.js')>field.indexOf('gear/job-parts.js'));
 assert(field.indexOf('gear/fighter-field.js')>field.indexOf('gear/fighter.js'));
 assert.equal(field.split('gear/fighter-field.js').length,2);
 assert(!viewer.includes('fighter-field.js'));assert(viewer.includes('src="fighter.js"'));
 const raw=bytes('male-unarmed');
 assert.throws(()=>P.unpack(raw,'female-unarmed'));
 assert.throws(()=>P.unpack(raw.subarray(0,-1),'male-unarmed'));
 assert.throws(()=>require('./dist/gear/archer.js').unpack(raw,'male-unarmed'));
});
