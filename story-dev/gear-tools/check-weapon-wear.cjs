'use strict';
const fs=require('node:fs'),path=require('node:path'),z=require('node:zlib'),assert=require('node:assert/strict'),crypto=require('node:crypto'),vm=require('node:vm');
const {createCanvas,loadImage,ImageData,GlobalFonts}=require('@napi-rs/canvas');
const root=path.resolve(__dirname,'../..'),base=path.join(root,'story-dev/dist/gear'),source=path.join(root,'art-source/story/gear/first-jobs'),sample=process.env.LEAF_WEAPON_SAMPLES,output=process.env.LEAF_WEAPON_OUTPUT||process.cwd();
const assetFile=s=>sample?path.join(sample,path.basename(s.path)):path.join(source,s.path);
const packFile=(job,sex,kit)=>sample?path.join(sample,job+'-'+sex+'-'+kit+'.bin'):path.join(base,job,sex+'-'+kit+'.bin');
global.document={currentScript:{src:'file:///gear/job-parts.js'},createElement:()=>createCanvas(1,1)};global.ImageData=ImageData;
global.LeafJobLayers=require(base+'/job-layers.js');const L=global.LeafJobLayers,P=Object.fromEntries(['warrior','mage','archer','fighter'].map(j=>[j,require(base+'/'+j+'.js')]));
const catalog=require(base+'/weapon-catalog.js'),A=require(base+'/weapon-wear.js');
const names={warrior:'전사',mage:'마법사',archer:'궁수',fighter:'격투가'};
const font=process.env.LEAF_KOREAN_FONT||'/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc';if(fs.existsSync(font))GlobalFonts.registerFromPath(font,'Korean');
const rows=Array.from(new Set(catalog.list().map(r=>r.job+'/'+r.kit)));
const contact=createCanvas(1050,rows.length*202+70),cg=contact.getContext('2d');
const action=createCanvas(1050,rows.length*202+70),ag=action.getContext('2d');
for(const [g,c,title] of [[cg,contact,'전용 무기 · 정면 착용'],[ag,action,'전용 무기 · 공격 모션 프레임']]){
 g.fillStyle='#102027';g.fillRect(0,0,c.width,c.height);g.font='28px Korean';g.fillStyle='#fff0c8';g.fillText(title,24,42);
}
const handFrames=vm.runInNewContext(fs.readFileSync(path.join(sample||source,'fighter-hand-frames.js'),'utf8')+'\nfighterHandFrames');
const packs=new Map();
function pack(job,sex,kit){
 const k=job+'/'+sex+'/'+kit;
 if(!packs.has(k))packs.set(k,P[job].unpack(z.gunzipSync(fs.readFileSync(packFile(job,sex,kit))),sex+'-'+kit));
 return packs.get(k);
}
let frontCells=0,attackCells=0,maskCells=0,gloveCells=0,pixels=0;
function frameTest(image,s,k,item){
 const f=L.frame(s,k),cell=s.frames[k],{l,t,W,H}=cell;
 const canvas=createCanvas(W,H),g=canvas.getContext('2d');g.drawImage(image,f.sx+l,f.sy+t,W,H,0,0,W,H);
 const before=g.getImageData(0,0,W,H).data,after=new Uint8ClampedArray(before),n=A.paint(after,cell,item,s.job,s.kit);
 let changed=0;
 for(let i=0;i<cell.mask.length;i++){const p=i*4;assert.equal(after[p+3],before[p+3]);const different=after[p]!==before[p]||after[p+1]!==before[p+1]||after[p+2]!==before[p+2];if(different){assert.ok(A.isWeapon(s.job,cell.mask[i])&&before[p+3]);changed++}}
 if(n>0&&before.some((v,i)=>i%4===3&&v))assert.ok(changed>0||n<4,'empty visible treatment '+s.path+' '+k);
 pixels+=changed;
 return A.render(image,s,k,item);
}
function drawCell(g,canvas,row,col,item,sex){
 const x=190+col*210,y=70+row*202;
 g.fillStyle='#1b353d';g.fillRect(x,y,205,194);g.fillStyle='#e3eada';g.font='14px Korean';g.fillText(item.group+' · '+(sex==='male'?'남':'여'),x+8,y+20);
 const a=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let left=canvas.width,top=canvas.height,right=0,bottom=0;for(let i=0;i<a.length/4;i++)if(a[i*4+3]>24){const xx=i%canvas.width,yy=Math.floor(i/canvas.width);left=Math.min(left,xx);right=Math.max(right,xx);top=Math.min(top,yy);bottom=Math.max(bottom,yy)}
 const sw=right-left+1,sh=bottom-top+1,ratio=Math.min(180/sw,164/sh),w=sw*ratio,h=sh*ratio;
 g.imageSmoothingEnabled=false;g.drawImage(canvas,left,top,sw,sh,x+(205-w)/2,y+26+(164-h)/2,w,h);
}
function verified(s){const p=assetFile(s);if(!fs.existsSync(p))return null;const b=fs.readFileSync(p);assert.equal(crypto.createHash('sha256').update(b).digest('hex'),s.sha256);return loadImage(b)}
(async()=>{
 for(let row=0;row<rows.length;row++){
  const [job,kit]=rows[row].split('/'),items=catalog.list(job).filter(i=>i.kit===kit);
  for(const g of [cg,ag]){g.font='19px Korean';g.fillStyle='#e9d8ab';g.fillText(names[job],24,70+row*202+55);g.font='16px Korean';g.fillText(items[0].label,24,70+row*202+84)}
  for(const [sx,sex] of ['male','female'].entries()){
   const index=pack(job,sex,kit),front=[...index.values()].find(s=>s.move==='front');assert.ok(front);
   const fi=await verified(front);assert.ok(fi);
   for(const s of index.values())for(let k=0;k<s.count;k++){assert.equal(s.frames[k].mask.length,s.frames[k].W*s.frames[k].H);maskCells++}
   let attacks=[...index.values()].filter(s=>s.move!=='front'&&['basic','slash','down','up','double','doubleAttack','magicBolt','forwardCast','twinShot'].includes(s.move)&&fs.existsSync(assetFile(s)));
   if(job==='fighter'){
    const body=pack(job,sex,'unarmed');attacks=[...body.values()].filter(s=>s.move==='field-basic');
    const handsPath=assetFile({path:'assets/fighter/equipment/'+sex+'-'+kit+'.webp'});
    assert.ok(fs.existsSync(handsPath));const hands=await loadImage(handsPath);
    for(const [si,item] of items.entries()){
     const result=frameTest(fi,front,0,item);frontCells++;drawCell(cg,result.image,row,si*2+sx,item,sex);
     const overlay=A.handAtlas(hands,item),orig=createCanvas(hands.width,hands.height),oc=orig.getContext('2d');oc.drawImage(hands,0,0);
     const aa=oc.getImageData(0,0,hands.width,hands.height).data,bb=overlay.getContext('2d').getImageData(0,0,hands.width,hands.height).data;
     let changed=0;for(let i=0;i<aa.length;i+=4){assert.equal(aa[i+3],bb[i+3]);if(aa[i+3]&&(aa[i]!==bb[i]||aa[i+1]!==bb[i+1]||aa[i+2]!==bb[i+2]))changed++}
     assert.ok(changed);
     for(const rects of Object.values(handFrames[sex]))for(const rect of rects)if(rect){const [x,y,w,h]=rect;assert.ok(x>=0&&y>=0&&x+w<=hands.width&&y+h<=hands.height);gloveCells++}
     const s=attacks[0],src=await verified(s);assert.ok(src);const k=Math.min(2,s.count-1),f=L.frame(s,k),c=createCanvas(f.w,f.h),g=c.getContext('2d');g.drawImage(src,f.sx,f.sy,f.w,f.h,0,0,f.w,f.h);assert.ok(L.patch(g,overlay,handFrames[sex][s.move][f.tile]));drawCell(ag,c,row,si*2+sx,item,sex);attackCells+=s.count;
    }
   }else{
    assert.ok(attacks.length,job+' '+kit+' '+sex+' missing attack');
    for(const [si,item] of items.entries()){
     const result=frameTest(fi,front,0,item);frontCells++;drawCell(cg,result.image,row,si*2+sx,item,sex);
     let shown=false;
     for(const s of attacks){const src=await verified(s);for(let k=0;k<s.count;k++){const p=frameTest(src,s,k,item);attackCells++;if(!shown&&k===Math.floor(s.count/2)){drawCell(ag,p.image,row,si*2+sx,item,sex);shown=true}}}
    }
   }
  }
 }
 fs.writeFileSync(path.join(output,'First-job-weapon-wear.png'),contact.toBuffer('image/png'));
 fs.writeFileSync(path.join(output,'First-job-weapon-attacks.png'),action.toBuffer('image/png'));
 console.log(JSON.stringify({frontCells,attackCells,maskCells,gloveCells,changedWeaponPixels:pixels}));
})().catch(e=>{console.error(e);process.exitCode=1})
