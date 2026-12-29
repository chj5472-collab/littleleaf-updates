'use strict';
// Node smoke check for both the standalone scene asset and its in-game copy.
const fs=require('node:fs');
const path=require('node:path');
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const script=['props.js','dist/events/passage-props.js','dist/events/props.js']
 .map(name=>path.resolve(__dirname,name)).find(f=>fs.existsSync(f));
function boot(document){
 class Picture{naturalWidth=0}
 const ctx={window:{},Image:Picture,document};
 vm.runInNewContext(fs.readFileSync(script,'utf8'),ctx,{filename:script});
 return ctx.window.LeafPassageProps;
}
function recording(){
 let level=0;
 const seen=[],rects=[];
 function finite(...v){assert.ok(v.every(Number.isFinite))}
 return {
  seen,rects,depth:()=>level,save(){level++},restore(){assert.ok(level>0);level--},
  translate:finite,scale:finite,beginPath(){},moveTo:finite,lineTo:finite,closePath(){},clip(){},
  drawImage(image,...coords){assert.ok(image);finite(...coords);seen.push(image)},
  fillRect(...r){finite(...r);assert.ok(r[2]>0&&r[3]>0);rects.push(r)}
 };
}
test('Passage props · load each game source once and wait for complete art',()=>{
 const p=boot(),sources=new Map(),g=recording();
 for(let i=0;i<6;i++){
  const list=p.images(i);
  assert.ok(list.length>0);
  for(const a of list){
   assert.match(a.src,/^(?:gear|assets\/story)\/[^:]+\.webp$/);
   if(sources.has(a.src))assert.equal(sources.get(a.src),a);
   sources.set(a.src,a);
  }
  p.draw(g,i,154,125,130,0);
 }
 assert.equal(g.seen.length,0);
 assert.equal(g.rects.length,0);
 assert.equal(sources.size,7);
 assert.equal(p.images(6).length,0);
});
test('Passage props · every component appears at field and close-up sizes',()=>{
 const p=boot();
 for(let c=0;c<6;c++){
  const src=p.images(c);
  for(const a of src)a.naturalWidth=256;
  for(const size of [72,130]){
   const g=recording();
   p.draw(g,c,122,256,size,0.42);
   assert.equal(g.depth(),0);
   for(const a of src)assert.ok(g.seen.includes(a),a.src);
   if(c===4)assert.equal(g.seen.filter(a=>a===src[0]).length,6);
  }
 }
});
test('Passage props · reuse a single static layer per chapter and keep highlights live',()=>{
 const layers=[];
 const p=boot({createElement(tag){
  assert.equal(tag,'canvas');
  const ctx=recording();
  layers.push(ctx);
  return {getContext(){return ctx}};
 }});
 for(let c=0;c<6;c++){
  for(const a of p.images(c))a.naturalWidth=256;
  const g=recording();
  p.draw(g,c,62,72,72,(Math.PI*2.5-c)/3);
  p.draw(g,c,240,168,130,(Math.PI*3.5-c)/3);
  assert.equal(layers.length,c+1);
  assert.equal(layers[c].depth(),0);
  assert.equal(g.depth(),0);
  assert.equal(g.seen.length,2);
  assert.equal(g.seen[0],g.seen[1]);
  assert.equal(g.rects.length,2);
 }
});
