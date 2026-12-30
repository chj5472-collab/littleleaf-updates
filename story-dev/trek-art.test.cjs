'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const folder=fs.existsSync(path.join(__dirname,'trek-art.js'))?__dirname:path.join(__dirname,'dist/events');
const rows=[];
const ctx={time:2,cam:0,W:1280,GROUND:574,p:{x:500,y:340,dir:1},LeafTrek:{register(k,i,s){rows.push([k,i,s])},burst(){}}};
ctx.window=ctx;
for(const v of ['trek-art','trek-mage','trek-archer','trek-fighter'])vm.runInNewContext(fs.readFileSync(path.join(folder,v+'.js'),'utf8'),ctx);
const art=ctx.LeafTrekArt;
test('All visit and carry labels include a real 4 by 4 clue cell',()=>{
 assert.equal(rows.length,20);
 let n=0;
 for(const [key,i,s] of rows)for(const b of s.routes)for(const a of b.steps){
  n++;
  for(const id of [a.object,a.carry].filter(Boolean)){
   const cell=art.code(key,id);
   assert(Number.isInteger(cell)&&cell>=0&&cell<700&&cell%100<16,key+' '+i+' '+id);
  }
 }
 assert.equal(n,125);
});
test('Jump prompt is readable when the character stands directly underneath it',()=>{
 const sprites=[],tags=[];
 const g=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??(()=>{})});
 ctx.LeafReunionArt={icon(g,k,x,y,w){sprites.push({x,y,w})},star(){},arrow(){}};
 for(const dir of [-1,1]){
  ctx.p.dir=dir;
  art.draw(g,{key:'pinewatch',object:'반사판',phase:'action',action:'jump',open:true,x:500,y:340},(g,x,y)=>tags.push({x,y}));
  assert.ok(sprites.at(-1).y+sprites.at(-1).w/2<=340-112);
  assert.ok((tags.at(-1).x-500)*dir>=80);
 }
});
