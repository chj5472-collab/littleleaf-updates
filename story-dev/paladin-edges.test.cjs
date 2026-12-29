'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(__dirname+'/dist/paladin-revelation.js','utf8');
const impact='revelation-impact',fusion='revelation-fusion';
function scene(){
 const output=[],tiles=[],masks=[],surfaces=[];
 const sheet={naturalWidth:1536,naturalHeight:1024,complete:true};
 const g={save(){},restore(){},drawImage(...args){output.push(args)}};
 const ctx={
  createLinearGradient(...axis){
   const stops=[];
   return {axis,stops,addColorStop(offset,color){
    const alpha=Number(color.match(/,([\d.]+)\)$/)[1]);stops.push([offset*256,alpha]);
   }};
  },
  drawImage(...args){assert.equal(this.globalCompositeOperation,'copy');tiles.push(args)},
  fillRect(...args){
   assert.equal(this.globalCompositeOperation,'destination-in');assert.deepEqual(args,[0,0,256,256]);
   masks.push(this.fillStyle);
  }
 };
 const document={createElement(name){
  assert.equal(name,'canvas');
  const tile={getContext:()=>ctx};surfaces.push(tile);return tile;
 }};
 const c={document,portraitLayer:()=>sheet,holyState:{},fieldArtScale:{player:1},cam:0,W:1280};
 vm.runInNewContext(code,c);
 const draw=(name,frame)=>c.revelationDrawTile(g,name,frame,256,256,6,150,70,800,800);
 return {c,g,output,tiles,masks,surfaces,sheet,draw};
}
test('paladin keeps each original frame, caching only the current 256px tile across both sheets',()=>{
 const {output,tiles,masks,surfaces,sheet,draw}=scene();
 for(const name of [fusion,impact,fusion])for(let i=0;i<24;i++){
  draw(name,i);draw(name,i);
  assert.deepEqual(tiles.at(-1),[sheet,(i%6)*256,Math.floor(i/6)*256,256,256,0,0,256,256]);
  assert.deepEqual(output.at(-1),[surfaces[0],150,70,800,800]);
 }
 assert.equal(surfaces.length,1);assert.equal(surfaces[0].width*surfaces[0].height*4,262144);
 assert.equal(output.length,144);assert.equal(tiles.length,72);assert.equal(masks.length,144);
 draw(impact,23);assert.equal(tiles.length,73);
});
test('the glow falls off at all four edges while the core and the impact contact line stay opaque',()=>{
 const {draw,masks}=scene();
 draw(fusion,12);draw(impact,12);
 for(const [i,mask] of masks.entries()){
  assert.deepEqual(mask.axis,i%2?[0,0,0,256]:[0,0,256,0]);
  const points=mask.stops.slice().sort((a,b)=>a[0]-b[0]);
  assert.deepEqual(points[0],[2,0]);assert.deepEqual(points.at(-1),[254,0]);
  const low=points.filter(([x])=>x<128),high=points.filter(([x])=>x>128).reverse();
  for(const side of [low,high]){
   assert.equal(side.at(-1)[1],1);assert.ok(side.length>4);
   for(let k=1;k<side.length;k++)assert.ok(side[k][1]>side[k-1][1]);
  }
  assert.ok(low.at(-1)[0]<=40);assert.ok(high.at(-1)[0]>=216);
  if(i===3)assert.ok(high.at(-1)[0]>=256*.92);
 }
});
test('a late or missing paladin sheet never reuses a visible tile, and other drawings are unchanged',()=>{
 const {draw,output,tiles,surfaces,sheet,c}=scene();
 c.portraitLayer=()=>null;draw(impact,12);
 c.portraitLayer=()=>sheet;sheet.complete=false;draw(fusion,12);
 sheet.complete=true;draw(impact,24);draw(impact,-1);
 assert.equal(output.length,0);assert.equal(surfaces.length,0);
 draw('revelation-summon',2);
 assert.deepEqual(output[0],[sheet,512,0,256,256,150,70,800,800]);
 draw(impact,12);c.portraitLayer=()=>({...sheet});draw(impact,12);
 assert.equal(tiles.length,2);
});
test('revelation impact keeps its full range, viewport culling and single hit at the boundary',()=>{
 const {c,g,output}=scene(),hits=[];
 const r={power:17,finalDamage:2,age:0},a={kind:'holyRevelationSlam',elapsed:.75,duration:1,dir:1};
 Object.assign(c,{custom:{},p:{x:20,y:574},WORLD:2600,mobs:[],leafSound:{play(){}},
  monsterHitHeight:()=>80,segmentCrossesMonster:()=>false,damageMob:(m,s,dir,dmg)=>hits.push([m.x,dmg])});
 c.holyState.revelation=r;
 const x=c.revelationWeaponGeometry(20,574,1,1,8).tipX;
 c.mobs=[{alive:true,x:x+400,y:614},{alive:true,x:x+401,y:614}];
 c.advanceRevelation(a,0);c.advanceRevelation(a,.75);
 assert.deepEqual(hits,[[x+400,34]]);
 c.drawRevelationWorld(g);
 assert.deepEqual(output[0].slice(1),[x-400,574-800*.92,800,800]);
 c.cam=x+401;c.drawRevelationWorld(g);
 assert.equal(output.length,1);
});
