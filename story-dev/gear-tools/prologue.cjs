'use strict';
// Share the same bare-hand masks and drawing code between the field and F8.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const sharp=require('sharp');
const root=path.resolve(__dirname,'../..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const source='art-source/story/motions/', dist=path.join(root,'story-dev/dist/');
const ids=['sleep','wake','palm'];
const near=(x,y,[a,b],w,h=w)=>((x-a)/w)**2+((y-b)/h)**2<=1;
function classify(f,sex,x,y,r,g,b){
 const {motionId:id,k,gripZone:hand,freeHandZone:far,bootTops:boots}=f;
 const prone=id==='sleep'||(id==='wake'&&k<7);
 const inspect=id==='palm'&&k>=1&&k<=5, up=id==='palm'&&k>=6;
 const spread=up&&k===6;
 const red=r-g, gold=g-b;
 if(near(x,y,[f.brow[0]+4,f.brow[1]+12],29,23)&&(!prone||y<hand[1]-15))return 0;
 // The skin outline belongs to the artwork. Clip the glove to visible fingers,
 // leaving hair, cheek, collar, cuff and the knee in their original order.
 if(r>139&&g>75&&red>32&&gold>15&&gold>red*.29&&gold<red*1.1){
   const palm=inspect&&f.occlusion==='inspectNear', other=inspect&&f.occlusion==='inspectFar';
   const a=near(x,y,hand,palm?23:21,palm?21:17), z=!f.farHandHidden&&!f.freeHandEstimated&&
     near(x,y,far,other?23:19,other?22:16)&&(!prone||y>=far[1]-8);
   if((a||z)&&(!inspect||y>f.brow[1]+36||x>f.brow[0]+17)){
     return z&&(!a||(x-far[0])**2+(y-far[1])**2<(x-hand[0])**2+(y-hand[1])**2)?17:16;
   }
 }
 const footX=Math.min(boots[0][0],boots[1][0]),footY=Math.min(boots[0][1],boots[1][1]);
 // Project the cuff line along each bent leg instead of treating the
 // boot tops as the corners of a rectangle. Keep the belt and hair outside.
 const cuff=spread?y>=boots[0][1]-(sex==='female'?11:1)-.44*(x-boots[0][0])&&x>181:
   up?y>=footY+(k===7?4:0)&&x>=footX-(k===7?21:33):x>=footX+3-.36*(y-343)&&y>=footY-22;
 if(cuff&&r>52&&red>20&&gold>=red*.13&&gold<red*.52&&r<228)return 32;
 const leg=spread?(x>150&&y>300||x>112&&y>373-.73*(x-120)):
  k===7?y>278&&(x>150||y>319&&x>96)&&y<(x<footX-20?359:footY+7):
  up?x>f.hip[0]-42&&y>Math.min(f.hip[1]+3,f.knees[1][1]-27)&&y<footY+7:
  inspect?x>f.hip[0]-18&&y>Math.max(320,372-.83*(x-147))&&x<footX+8:
  x>f.hip[0]-25&&y>f.hip[1]-36&&x<footX+8;
 if(leg&&r>46&&r<156&&red>15&&gold>=-2&&gold<red*.327)return 8;
 const body=near(x,y,f.shoulder,77,71)||near(x,y,f.hip,57,46);
 if(body&&r>52&&r<180&&gold>red*.7&&gold>14&&red>9&&
    y>f.brow[1]+(prone?-13:22)&&!(r>148&&gold>55&&red>40)&&!(g>125&&b<53))return 4;
 // Only tint the light woven collar; no fastener painted across hair or jaw.
 if((x<f.brow[0]-21||y>f.brow[1]+36||prone)&&near(x,y,f.cape,61,36)&&r>=157&&red>7&&red<=52&&g>128&&b>96&&
    gold>=4&&gold<34&&gold<red*1.12&&(!prone||x>=f.cape[0]-12))return 64;
 return 0;
}
function encode(frame,sex,bytes,stride){
 // One word per horizontal run, 9 bits each for x, y and length, 5 for label.
 const bits=[0,4,8,16,17,32,64],runs=[],counts={};
 for(let y=0;y<400;y++){
  let start=0,last=0;
  for(let x=0;x<=400;x++){
   const i=(y*stride+frame.k*400+x)*4;
   let code=x<400&&bytes[i+3]>=128?classify(frame,sex,x,y,bytes[i],bytes[i+1],bytes[i+2]):0;
   if(code===last)continue;
   if(last&&x-start>=2){
    counts[last]=(counts[last]||0)+x-start;
    runs.push((start|(y<<9)|((x-start)<<18)|(bits.indexOf(last)<<27))>>>0);
   }
   last=code;start=x;
  }
 }
 const result=Buffer.alloc(runs.length*4);
 runs.forEach((value,i)=>result.writeUInt32LE(value,i*4));
 return {counts,data:result.toString('base64')};
}
async function build(){
 const tables={}, report=[];
 for(const sex of ['male','female']){
  const packed=await sharp(path.join(dist,'assets/story/motions/'+sex+'.webp')).ensureAlpha().raw().toBuffer();
  const frames=tables[sex]=[];
  for(const id of ids){
   const m=JSON.parse(read(source+'anchors/'+id+'-anchors.json')).motions[id];
   assert.deepEqual(m.cell,[400,400]);assert.deepEqual(m.root,[200,380]);
   assert.deepEqual(m.layerOrder,['drawBack','base','drawOutfit']);
   const {data,info}=await sharp(path.join(root,m.sheetRoot,m.files[sex])).ensureAlpha().raw().toBuffer({resolveWithObject:true});
   assert.deepEqual([info.width,info.height],[400*m.count,400]);
   const sx=id==='palm'?4800:0,sy=id==='wake'?400:0;
   for(let y=0;y<400;y++)for(let x=0;x<info.width;x++){
    const a=4*(y*info.width+x),b=4*((y+sy)*9600+x+sx);
    if(data[a+3]!==packed[b+3]||(data[a+3]&&data.readUInt32LE(a)!==packed.readUInt32LE(b)))
     throw Error([sex,id,x,y]+' source and playable frame differ');
   }
   for(const [k,f] of m[sex].entries()){
    const {motionId,ms,brow,cape,hatRad,guard,bladeRad,bladeLength,weaponVisible,occlusion}=f;
    assert.deepEqual([k,id,false,null,null,null],[f.k,motionId,weaponVisible,guard,bladeRad,bladeLength]);
    const hidden=!!(f.farHandHidden||f.freeHandEstimated);
    const {counts,data:mask}=encode(f,sex,data,info.width);
    assert.equal(!!counts[17],!hidden,[sex,id,k]+' far hand');
    for(const bit of [4,8,16,32])assert.ok(counts[bit]>20,[sex,id,k,bit]+' empty');
    const {shoulder,shoulderRad,gripZone,freeHandZone,bootTops,knees}=f;
    frames.push({motionId,k,ms,brow,cape,hatRad,occlusion,hidden,sx:sx+k*400,sy,mask,
     shoulder,shoulderRad,gripZone,freeHandZone:hidden?null:freeHandZone,bootTops,knees});
    report.push({sex,id,k,counts});
   }
  }
  assert.equal(frames.length,48);
 }
 return {tables,report};
}
// Use the same straw hat, cloak, palettes and bare-hand drawing function as the
// wardrobe. Fail on source drift. Exclude all field blade and grip repair code.
function parts(){
 const src=read('prototypes/starter-wardrobe/gear.js');
 const equipment=require('../../prototypes/starter-wardrobe/equipment.js');
 const model=read('prototypes/starter-wardrobe/equipment.js');
 const policy=model.slice(model.indexOf('const prologue = new Set('),model.indexOf('// AGREEMENT.md 336215c'));
 assert.ok(policy.includes('function appearance(')&&!policy.includes('function create('));
 function section(a,b){
  const i=src.indexOf(a),j=src.indexOf(b,i+1);
  assert.ok(i>=0&&j>i&&src.lastIndexOf(a)===i,'Check gear.js boundary '+a);
  return src.slice(i,j);
 }
 // Inline the pure e144e21 visibility policy only. Never initialize a live ledger.
 const draw=section('function drawStoryFrame(','function outfit(');
 assert.equal(draw.split('window.LeafEquipment.appearance(').length,2);
 const catalog=section('const slots=','const motions=');
 assert.deepEqual([...catalog.matchAll(/\['(\w+)',/g)].map(m=>m[1]),equipment.slots);
 return ['window.PrologueParts=(()=>{',"'use strict';",catalog,
  'items.forEach((item,i)=>{item.level=[1,5,7][Math.floor(i/7)]});',
  'const ids=Object.freeze('+JSON.stringify(equipment.ids)+'),knife=ids[0];',
  'const campIds=Object.freeze('+JSON.stringify(equipment.campIds)+');',
  'const huntIds=Object.freeze('+JSON.stringify(equipment.huntIds)+');',policy.trim(),
  `let shop,camp,hunt;
function hatImage(path='village.webp'){
 if(!shop){shop=new Image();shop.src=path}
 return shop;
}
function campImage(path='camp-atlas.webp'){
 if(!camp){camp=new Image();camp.src=path}
 return camp;
}
function huntImage(path='hunt.webp'){
 if(!hunt){hunt=new Image();hunt.src=path}
 return hunt;
}
function release(){shop=camp=hunt=null}
async function ready(){await Promise.all([hatImage().decode(),campImage().decode(),huntImage().decode()])}`,
  section('const ink=','function clasp('),section('const palettes=','// Each zone'),
  draw.replace('window.LeafEquipment.appearance(','appearance('),
  'return Object.freeze({ids,campIds,huntIds,slots,campSlots,huntSlots,lookFor,appearance,ready,hatImage,campImage,huntImage,release,hat,cloak,ramps,campRamps,huntRamps,trimPiece,drawStoryFrame});})();'].join('\n');
}
async function output(){
 const {tables,report}=await build();
 const script='// Generated by story-dev/gear-tools/prologue.cjs for story rendering and F8.\n'+
  parts()+'\nwindow.PrologueFrames='+JSON.stringify(tables)+';\n';
 return {script,report};
}
module.exports={output};
if(require.main===module)output().then(({script})=>{
 fs.writeFileSync(path.join(dist,'gear/prologue-data.js'),script);
 console.log('Checked and packed both heroes, 96 frames, '+Buffer.byteLength(script)+' bytes');
}).catch(e=>{console.error(e);process.exitCode=1});
