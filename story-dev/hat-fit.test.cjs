'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),z=require('node:zlib');
const base=path.join(__dirname,'dist/gear');
const fit=require('./dist/gear/hat-fit.js');
test('registration, band scaling, pivot, angle, front variant and canvas isolation',()=>{
 const image={width:200},front={width:180},ops=[];
 const g=Object.fromEntries(['translate','rotate','scale','drawImage','save','restore'].map(k=>[k,(...a)=>ops.push([k,...a])]));
 assert.throws(()=>fit.register('broken',{image,pivot:[0,0],band:0}));
 fit.register('sample',{image,band:112,pivot:[45,30],front:{image:front,band:56,pivot:[70,40]}});
 assert.throws(()=>fit.register('sample',{}));
 const pose=fit.pose(15,23,84,.4,'female');
 assert.equal(fit.draw(g,pose,'sample'),true);
 assert.deepEqual(ops,[['save'],['translate',15,23],['rotate',.4],['scale',1.5,1.5],['rotate',0],['scale',.5,.5],['drawImage',image,-45,-30],['restore']]);
 fit.draw(g,{...pose,front:true},'sample');
 assert.deepEqual(ops.at(-2),['drawImage',front,-70,-40]);
 assert.equal(fit.draw(g,pose,'unknown'),false);
});
test('no hair falls back to brow, frame guards, cache and three independent detection signals',()=>{
 const cell={rig:{brow:[60,60],hatRad:0},l:0,t:0,W:120,H:120,mask:new Uint8Array(14400)};
 const sheet={ref:100,frames:[cell]};
 assert.equal(fit.job(sheet,0).estimated,true);
 assert.throws(()=>fit.job(sheet,1));
 const data=new Uint8Array(224*224*4);
 for(let y=140;y<178;y++)for(let x=0;x<224;x++)data[(y*224+x)*4+3]=255;
 const ctx={save(){},restore(){},translate(){},rotate(){},scale(){},drawImage(){},getImageData(){return {data}}};
 const inspect=fit.inspector('test-eyes',()=>({getContext:()=>ctx}));
 fit.register('test-eyes',{image:{width:224},band:112,pivot:[112,144]});
 assert.deepEqual(inspect(sheet,0),['머리 폭 추정','들뜸 의심','눈 가림 의심']);
 const other={ref:100,frames:[{...cell,mask:new Uint8Array(14400).fill(1)}]};
 assert.ok(inspect(other,0).includes('머리카락 돌출 의심'));
});
test('runtime and both studios load the shared fitter',()=>{
 const rules=require('./rules.json').map(r=>r[2]).join('');
 for(const html of [rules,...['starter.html','jobs.html'].map(n=>fs.readFileSync(path.join(base,n),'utf8'))]){
  assert.equal(html.split('hat-fit.js').length,2);
 }
});
const jobs=['warrior','archer','mage','fighter'];
const complete=jobs.every(job=>fs.existsSync(path.join(base,job)));
test('registered first-job packs have bounded, stable per-frame poses',{skip:!complete},()=>{
 for(const job of jobs){
  const api=require('./dist/gear/'+job+'.js');
  for(const file of fs.readdirSync(path.join(base,job)).filter(n=>n.endsWith('.bin'))){
   const bytes=z.gunzipSync(fs.readFileSync(path.join(base,job,file)));
   for(const s of api.unpack(bytes,file.slice(0,-4)).values()){
    for(let k=0;k<s.count;k++){
     const p=fit.job(s,k);
     assert.equal(p,fit.job(s,k));assert.equal(p.angle,s.frames[k].rig.hatRad);
     assert.ok(p.width>.28*s.ref&&p.width<.46*s.ref);
     assert.equal(p.sex,s.sex);
    }
   }
  }
 }
});
