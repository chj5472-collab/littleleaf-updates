'use strict';
// Offline segmentation. A label is an owner of the original texel, never a new colour in the art.
// The only build dependency outside Node is sharp (WebP decode). The game uses the installed sheet.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {gzipSync}=require('node:zlib'),crypto=require('node:crypto');
const {build,serialize}=require('./job-sheets.cjs');
const L=require('../dist/gear/job-layers.js');
const src=path.join(__dirname,'../../art-source/story/gear/first-jobs');
// Coordinates of guides use a 100-square fitted to the visible extent, including a 3px gutter.
function cut(data,s,k,threshold=0){
 const {sx,sy,w,h}=L.frame(s,k);
 let l=w,t=h,r=0,b=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++)if(data[((sy+j)*s.width+sx+i)*4+3]>threshold){
  l=Math.min(i,l);t=Math.min(j,t);r=Math.max(i+1,r);b=Math.max(j+1,b);
 }
 l=Math.max(0,l-3);t=Math.max(0,t-3);r=Math.min(r+3,w);b=Math.min(b+3,h);
 const W=r-l,H=b-t,px=Buffer.alloc(W*H*4);
 for(let j=0;j<H;j++){
  const at=((sy+t+j)*s.width+sx+l)*4;
  data.copy(px,j*W*4,at,at+W*4);
 }
 return {l,t,W,H,px};
}
function verifyPixels(cell,label,s,k,data,Parts){
 const {W,H,px}=cell,{w,h,sx,sy}=L.frame(s,k);
 const merged=Buffer.alloc(px.length);
 for(const name of Parts.names){
  const layer=Parts.paint({mask:label},px,name);
  for(let p=0;p<px.length;p+=4)if(layer[p+3]){
   if(merged[p+3])throw Error('overlap '+s.path);
   merged.writeUInt32LE(layer[p]+256*layer[p+1]+65536*layer[p+2]+16777216*layer[p+3],p);
  }
 }
 let count=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const raw=((sy+y)*s.width+sx+x)*4,dx=x-cell.l,dy=y-cell.t;
  if(!data[raw+3])continue;
  if(dx<0||dy<0||dx>=W||dy>=H||merged.readUInt32LE((dy*W+dx)*4)!==data.readUInt32LE(raw))
   throw Error('reconstruction '+s.path+' '+k+' '+x+' '+y);
  count++;
 }
 return count;
}

async function pack(check,{job,guides,separate,Parts,validate}){
 const dest=path.join(__dirname,'../dist/gear',job);
 const sharp=require('sharp');
 const index=build();
 assert.equal(serialize(index),fs.readFileSync(path.join(__dirname,'../dist/gear/job-sheets.js'),'utf8'));
 // The installed fighter hand atlases are separate overlays, with no body cells.
 const sheets=index.sheets.filter(s=>s.job===job&&s.move!=='hands'),packs=new Map();
 let pixels=0;
 assert.equal(Object.keys(guides).length,sheets.length);
 for(const s of sheets){
  const key=s.sex+'-'+s.kit,meta=guides[s.path];
  assert.equal(meta.sha256,s.sha256);assert.equal(meta.frames.length,s.count);
  if(!packs.has(key))packs.set(key,{sheets:[],parts:[]});
  const group=packs.get(key),frames=[];
  const raw=fs.readFileSync(path.join(src,s.path));
  assert.equal(crypto.createHash('sha256').update(raw).digest('hex'),s.sha256);
  const data=await sharp(raw).ensureAlpha().raw().toBuffer();
  for(let k=0;k<s.count;k++){
   // Faint alpha outside the character is still part of the source. Keep it in the body layer,
   // without letting near-transparent pixels move the ruler used by the original annotations.
   const guide=cut(data,s,k,72),cell=cut(data,s,k);
   const {l,t,W,H}=cell,{label:inside,rig}=separate(s,k,guide);
   const label=Buffer.alloc(W*H);
   for(let y=0;y<guide.H;y++)
    inside.copy(label,(guide.t-t+y)*W+guide.l-l,y*guide.W,(y+1)*guide.W);
   const counts=new Array(Parts.names.length).fill(0);
   for(let i=0;i<label.length;i++)if(cell.px[i*4+3])counts[label[i]]++;
   validate(counts,rig,s,k);
   if(check)pixels+=verifyPixels(cell,label,s,k,data,Parts);
   frames.push({l,t,W,H,span:Math.max(guide.W,guide.H),rig,counts});group.parts.push(label);
  }
  group.sheets.push({...s,frames});
 }
 if(!check)fs.mkdirSync(dest,{recursive:true});
 for(const [key,{sheets,parts}] of packs){
  const header=Buffer.from(JSON.stringify({version:1,key,sheets})+'\n');
  const bytes=Buffer.concat([header,...parts]);
  const file=path.join(dest,key+'.bin');
  if(check)assert(require('node:zlib').gunzipSync(fs.readFileSync(file)).equals(bytes),key);
  else fs.writeFileSync(file,gzipSync(bytes,{level:9}));
  console.log(key,parts.length,fs.statSync(file).size);
 }
 if(check)console.log('Reconstructed RGBA pixels',pixels);
}
module.exports={cut,pack};
