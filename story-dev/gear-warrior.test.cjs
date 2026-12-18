'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path'),{gunzipSync}=require('node:zlib');
const L=require('./dist/gear/job-layers.js'),P=require('./dist/gear/warrior.js');
const guides=require('../art-source/story/gear/warrior/guides.json');
const read=p=>fs.readFileSync(path.join(__dirname,'dist/gear',p));
const sheets=vm.runInNewContext(read('job-sheets.js').toString()+';window.LeafJobSheets.sheets',{window:{}}).filter(s=>s.job==='warrior');
const get=key=>P.unpack(gunzipSync(read('warrior/'+key+'.bin')),key);

test('all 542 warrior frames have source-bound masks, both grips and in-cell garment anchors',()=>{
 let frames=0,pixels=0,weapons=0,offhands=0;
 assert.equal(sheets.length,84);assert.equal(Object.keys(guides).length,84);
 for(const sex of ['male','female'])for(const kit of ['greatsword','dualBlades','swordShield','unarmed']){
  const group=get(sex+'-'+kit),list=sheets.filter(s=>s.sex===sex&&s.kit===kit);
  assert.equal(group.size,list.length);
  for(const s of list){
   const m=group.get(s.path),guide=guides[s.path];
   assert.equal(m.sha256,s.sha256);assert.equal(guide.sha256,s.sha256);
   assert.equal(guide.frames.length,s.count);assert.equal(m.frames.length,s.count);
   for(let k=0;k<s.count;k++){
    const {mask,W,H,l,t,counts,rig,span}=m.frames[k],f=L.frame(s,k);
    frames++;pixels+=counts.reduce((a,b)=>a+b,0);
    assert.equal(mask.length,W*H);assert(span>0&&span<=Math.max(W,H));
    assert(l+W<=f.w&&t+H<=f.h);assert.deepEqual(L.validate(s,k,rig),[]);
    assert(counts.slice(0,6).every(c=>c>0));
    const [first,second]=guide.frames[k].split('/');
    assert.equal(first.length===8,!!counts[6]);assert.equal(second?.length===8,!!counts[7]);
    assert.equal(!!counts[6],rig.weaponVisible);assert.equal(!!counts[7],!!rig.offhand);
    assert.equal(!rig.freeHandZone,rig.farHandHidden);
    if(counts[6])weapons++;
    if(counts[7])offhands++;
    for(const pt of [rig.brow,rig.shoulder,rig.elbow,rig.shirtCenter,rig.pantsCenter,rig.cape,rig.hip,
     ...rig.knees,...rig.bootTops,rig.gripZone,rig.freeHandZone,rig.guard,rig.offhand?.center,rig.offhand?.guard].filter(Boolean)){
     assert(pt[0]>=0&&pt[0]<f.w&&pt[1]>=0&&pt[1]<f.h,s.path+' '+k);
    }
    for(const dir of [-1,1])assert.deepEqual(L.world(f,rig.root,100,120,.375,dir),[100,120]);
   }
  }
 }
 assert.deepEqual({frames,pixels,weapons,offhands},{frames:542,pixels:26229052,weapons:453,offhands:328});
});
test('an eight-layer partition keeps faint alpha without bleed and the cloth only touches the shirt',()=>{
 const cell={W:8,H:1,span:8,mask:Uint8Array.from([0,1,2,3,4,5,6,7])};
 const source=Uint8ClampedArray.from(P.names.flatMap((_,i)=>[200,196,190,i===5?1:255]));
 const orig=source.slice(),out=new Uint8ClampedArray(source.length);
 for(const name of P.names){
  const part=P.paint(cell,source,name);
  for(let p=0;p<out.length;p++)out[p]+=part[p];
 }
 assert.deepEqual(out,orig);
 const cloth=P.paint(cell,source,'cloth');
 assert.notDeepEqual(cloth.slice(8,11),orig.slice(8,11));
 cloth.set(orig.slice(8,11),8);assert.deepEqual(cloth,orig);
 assert.deepEqual(source,orig);
});
test('split produces eight drawable layers including the glove in the common paint order',()=>{
 const cell={l:0,t:0,W:8,H:1,mask:Uint8Array.from(P.names.keys()),counts:Array(8).fill(1)};
 const sheet={count:1,first:0,width:8,height:1,cols:1,rows:1,root:[0,0],ref:1,frames:[cell]};
 const src=Uint8ClampedArray.from(P.names.flatMap((_,i)=>[50+i,70,90,255]));
 const ctx=vm.createContext({window:{},LeafJobLayers:L,document:{currentScript:{src:'https://localhost/warrior.js'},
  createElement(){return {getContext(){return this},drawImage(){},getImageData(){return {data:src}},
   putImageData(pixels){this.data=pixels.data}}}},ImageData:class {constructor(data){this.data=data}},URL});
 vm.runInContext(read('job-parts.js').toString(),ctx);
 vm.runInContext(read('warrior.js').toString(),ctx);
 const layers=ctx.LeafWarriorParts.split({},sheet,0),out=new Uint8ClampedArray(src.length);
 const canvas={save(){},restore(){},translate(){},scale(){},drawImage(layer){
  for(let i=0;i<src.length;i++)out[i]+=layer.data[i];
 }};
 assert.equal(Object.keys(layers).length,8);
 assert.equal(L.draw(canvas,{sheet,k:0,x:0,y:0,unit:1,layers}),true);
 assert.deepEqual(out,src);
});
test('uncovered weapon pixels use opposing body edges and preserve a transparent outer blade',()=>{
 const mask=new Uint8Array(100*4),src=new Uint8ClampedArray(mask.length*4);
 for(let i=0;i<mask.length;i++){
  const x=i%100;
  mask[i]=x>=44&&x<49||x>85?6:3;
  src.set(mask[i]===6?[240,229,210,255]:[49,34,19,255],4*i);
 }
 const dst=P.paint({mask,span:100,W:100,H:4},src,'hidden');
 assert.deepEqual([...dst.slice(4*146,4*147)],[49,34,19,255]);
 assert.equal(dst[4*196+3],0);assert.equal(src[4*196+3],255);
});
test('bad packs and cropped frames cannot cross into another atlas cell',()=>{
 const key='female-dualBlades',bytes=gunzipSync(read('warrior/'+key+'.bin'));
 assert.throws(()=>P.unpack(bytes,'male-dualBlades'));
 assert.throws(()=>P.unpack(bytes.subarray(0,-1),key));
 const sheet=sheets[0],k=0,{w}=L.frame(sheet,k);
 const layers={body:{image:{width:20,height:20},rect:[0,0,20,20,w-19,0]}};
 assert.equal(L.draw({},{sheet,k,x:0,y:0,unit:1,layers}),false);
});
test('a delayed clothing render cannot change the next character, another job, second jobs or weapon trails',async()=>{
 const hero={job:'warrior',equipment:{weapon:'greatsword',armor:false},gear:{version:1},coins:54};
 const original=JSON.stringify(hero),image={complete:true,naturalWidth:32,naturalHeight:32};
 const requests=[];
 const ctx=vm.createContext({p:hero,custom:{gender:'female'},portraitLayer:()=>image,AbortController,
  window:{LeafWarriorParts:{load:(sex,kit,signal)=>new Promise(resolve=>requests.push({signal,resolve}))}},
  setTimeout,document:{createElement(){assert.fail('stale surface')}}});
 vm.runInContext(read('warrior-field.js').toString(),ctx);
 const art=(id='female-greatsword-side')=>ctx.portraitLayer(id,'warrior');
 assert.equal(art('greatsword-trail'),image);assert.equal(requests.length,0);
 assert.equal(art(),image);assert.equal(requests.length,1);
 ctx.p={...hero,secondJob:'darkKnight'};assert.equal(art(),image);assert(requests[0].signal.aborted);
 requests[0].resolve(new Map());await new Promise(resolve=>setImmediate(resolve));
 ctx.p={...hero,job:'mage'};assert.equal(art(),image);
 ctx.p={...hero,equipment:{...hero.equipment,armor:true}};assert.equal(art(),image);
 assert.equal(requests.length,1);assert.equal(JSON.stringify(hero),original);
});
test('warrior modules are included exactly once in the field and inspector',()=>{
 const rules=require('./rules.json'),body=rules.find(row=>row[0]==='index.html'&&row[2].includes('gear/job-field.js'))[2];
 for(const name of ['warrior.js','warrior-field.js']){
  assert.equal(body.split('gear/'+name).length,2);new vm.Script(read(name).toString());
 }
 assert(body.indexOf('gear/job-layers.js')<body.indexOf('gear/warrior.js'));
 assert(body.indexOf('gear/warrior.js')<body.indexOf('gear/warrior-field.js'));
 const html=read('jobs.html').toString();assert(html.includes('id="warrior-view"'));
 assert.equal(html.split('"warrior.js"').length,2);assert(!html.includes('warrior-field.js'));
});
