'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'dist/blade-spiral.js'),'utf8');
function world(dir=1){
 const p={x:600,y:540,dir,map:0},mobs=[],sounds=[],math=Object.create(Math);
 let rolls=0;
 math.random=()=>{rolls++;return 0};
 const c=vm.createContext({p,mobs,Math:math,MAPS:[{}],custom:{gender:'male'},fieldArtScale:{player:.85},
  monsterHitHeight:m=>m.height,monsterHitHalfWidth:m=>m.half,
  leafSound:{play:id=>sounds.push(id)},portraitLayer:id=>id==='ring-fx'?{naturalWidth:3072}:null,
  damageMob(m,kind,face,power,stun,sound){m.hits.push([kind,face,power,stun,sound]);if(m.fragile)m.alive=false;}});
 vm.runInContext(source,c);
 const cast={ticks:0,power:137,elapsed:0};
 function add(dx,dy,extra={}){
  const mob={alive:true,x:p.x+dx*dir,y:p.y+dy,height:90,half:26,hits:[],...extra};
  mobs.push(mob);return mob;
 }
 return {c,cast,add,p,mobs,sounds,rolls:()=>rolls,tick(t){cast.elapsed=t;c.tickBladeRing(cast)}};
}
for(const dir of [-1,1]){
 test('bladeRing mirrors the five sweeps at the player, including adjacent floors '+dir,()=>{
  const {c,add,tick,p,cast}=world(dir);
  const hit=[add(260,0),add(100,-113),add(0,113),add(-260,0)];
  const miss=[add(350,0),add(-350,0),add(100,-220),add(0,210),add(0,0,{alive:false})];
  // Two tiny targets inside the texture rectangle, one inside a clear gap.
  const ink=add(100,0,{height:4,half:2}),gap=add(0,-20,{height:4,half:2});
  tick(.1);
  assert.deepEqual(Array.from(cast.ringRows),[0,1,2,3,4]);
  for(const m of [...hit,ink])assert.equal(m.hits.length,1);
  for(const m of [...miss,gap])assert.equal(m.hits.length,0);
  assert.deepEqual(hit[0].hits[0],['bladeRing',dir,137,0,false]);
  assert.equal(hit[3].hits[0][1],-dir);
  p.dir=-dir;tick(.2);
  assert.equal(ink.hits.length,1);
  c.MAPS[0]={interior:{actorScale:.5}};tick(.3);
  assert.equal(hit[0].hits.length,2);
  p.x+=dir*260;tick(.4);
  assert.equal(hit[0].hits.length,3);
 });
}
test('overlapping trails and duplicate references never stack, including catch-up ticks',()=>{
 const {add,tick,mobs,cast,sounds}=world();
 const m=add(0,0),fragile=add(0,0,{fragile:true}),other=add(5,0);
 mobs.push(m);
 for(const t of [0,.09,.1,.12,.3,1.78,4.99,5,5.3]){
  tick(t);
  const n=Math.min(50,Math.floor((t+1e-6)*10));
  assert.equal(cast.ticks,n);assert.equal(m.hits.length,n);assert.equal(other.hits.length,n);
  assert.equal(fragile.hits.length,Math.min(1,n));
 }
 assert.equal(m.knock,0);
 assert.equal(sounds.filter(id=>id==='dualSlash').length,13);
 assert.equal(sounds.filter(id=>id==='dualContact').length,25);
});
test('both passes and contact retain one row selection across the six animation frames',()=>{
 const {c,cast,rolls,tick}=world(),draws=[];
 const g={globalAlpha:1,save(){},restore(){},drawImage(sheet,...args){draws.push(args)}};
 for(let i=0;i<6;i++){
  tick(i*5/96);draws.length=0;
  c.drawBladeRingTrails(g,cast,false);c.drawBladeRingTrails(g,cast,true);
  assert.equal(draws.length,10);assert.equal(rolls(),5);
  for(let j=0;j<5;j++){
   const back=draws[j],front=draws[j+5];
   assert.deepEqual(back.slice(0,4),[i*512,j*512,512,256]);
   assert.deepEqual(front.slice(0,4),[i*512,j*512+256,512,256]);
   assert.equal(back[4],front[4]);assert.equal(back[5]+back[7],front[5]);
  }
 }
 tick(.40);assert.equal(rolls(),10);c.drawBladeRingTrails(g,cast,false);assert.equal(rolls(),10);
});
test('every one of the 6,720 possible row selections covers a central enemy',()=>{
 const {c,add}=world(),m=add(0,0);
 function visit(rows){
  if(rows.length===5){assert.ok(c.bladeRingTouches(rows,m,.85*.85));return 1}
  let n=0;for(let i=0;i<8;i++)if(!rows.includes(i))n+=visit([...rows,i]);
  return n;
 }
 assert.equal(visit([]),6720);
});
let canvas;
try{canvas=require('@napi-rs/canvas')}catch{}
async function ringMasks(file){
 const {createCanvas,loadImage}=canvas;
 const image=await loadImage(file),g=createCanvas(512,512).getContext('2d');
 const masks=[];
 for(let row=0;row<8;row++){
  const counts=new Uint16Array(128*64);
  for(let col=0;col<6;col++){
   g.clearRect(0,0,512,512);
   g.drawImage(image,col*512,row*512,512,512,0,0,512,512);
   const pixels=g.getImageData(0,0,512,512).data;
   for(let y=0;y<512;y++)for(let x=0;x<512;x++)if(pixels[(y*512+x)*4+3]>100)counts[(y>>3)*128+(x>>2)]++;
  }
  const lines=[];
  for(let y=0;y<64;y++){
   const spans=[];
   for(let x=0;x<128;){
    if(counts[y*128+x]<4){x++;continue;}
    const start=x++;while(x<128&&counts[y*128+x]>=4)x++;
    spans.push(start*4,x*4);
   }
   if(!spans.length&&!lines.length)continue;
   if(!lines.length)lines.push(y*8);
   lines.push(spans);
  }
  while(lines.length&&!lines.at(-1).length)lines.pop();
  masks.push(lines);
 }
 return masks;
}
test('ring-fx.webp alpha and actual draw coordinates agree with the collision strips',
 {skip:!canvas||!process.env.LEAF_TEST_DIST},async()=>{
  const file=path.join(process.env.LEAF_TEST_DIST,'assets/blade-dancer/ring-fx.webp');
  const {c,cast,add,p,tick}=world(),sheet=await canvas.loadImage(file);
  assert.deepEqual(JSON.parse(vm.runInContext('JSON.stringify(bladeRingMasks)',c)),await ringMasks(file));
  c.portraitLayer=id=>id==='ring-fx'?sheet:null;
  const g=canvas.createCanvas(1200,720).getContext('2d');
  const targets=[add(100,0,{height:4,half:2}),add(-100,0,{height:4,half:2}),add(260,0),add(100,-113),add(0,113),add(350,0),add(0,-20,{height:4,half:2})];
  tick(.1);
  for(let f=0;f<6;f++){
   cast.elapsed=f*5/96;
   c.drawBladeRing(g,p.x,p.y,.85*.85,cast);
  }
  for(const m of targets){
   const a=g.getImageData(m.x-m.half,m.y-m.height,m.half*2,m.height).data;
   let ink=0;for(let i=3;i<a.length;i+=4)if(a[i]>80)ink++;
   assert.equal(m.hits.length,ink>0?1:0,'overlap pixels '+ink);
  }
 });
