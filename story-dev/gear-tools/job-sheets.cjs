'use strict';
// Build the inspection index directly from the unmodified v1.0.675 WebPs.
// node story-dev/gear-tools/job-sheets.cjs [--check] [installed resources/dist]
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const assert=require('node:assert/strict');
const originals=path.resolve(__dirname,'../../art-source/story/gear/first-jobs');
const output=path.resolve(__dirname,'../dist/gear/job-sheets.js');
const hash=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function dimensions(b){
 assert.equal(b.toString('ascii',0,4),'RIFF');
 assert.equal(b.readUInt32LE(4)+8,b.length);
 assert.equal(b.toString('ascii',8,12),'WEBP');
 switch(b.toString('ascii',12,16)){
  case 'VP8L':{
   assert.equal(b[20],47);
   const wh=b.readUInt32LE(21);
   return [(wh&16383)+1,((wh>>>14)&16383)+1];
  }
  case 'VP8X':return [b.readUIntLE(24,3)+1,b.readUIntLE(27,3)+1];
  default:throw Error('Expected transparent WebP');
 }
}
// Native cells use different baselines and different reference heights even within a kit.
// Pairs below are male, female, and measure height at the game's 124 px character scale.
function layout(job,file,sex,W,H){
 const f=sex==='female';
 const height=value=>Array.isArray(value)?value[+f]:value;
 function grid(kit,move,cols,rows,base,ref,first=0,count=cols*rows){
  const w=W/cols,h=H/rows;
  assert(Number.isInteger(w)&&Number.isInteger(h)&&base>0&&base<=h&&height(ref)>0);
  return {kit,move,cols,rows,root:[w/2,base],ref:height(ref),first,count};
 }
 const still=(kit,move)=>grid(kit,move,1,1,H,H);
 const id=file.replace(/^(equipment\/)?(fe)?male-/,'').slice(0,-5);
 let [kit,...parts]=id.split('-'),move=parts.join('-').replace(/-v[23]$/,'')||'front';
 if(job==='warrior'){
  if(move==='front'||move==='side')return still(kit,move);
  if(move==='idle')return grid(kit,move,3,2,H/2-12,height({greatsword:[648,647],dualBlades:[444,464],swordShield:[609,467]}[kit]));
  if(move==='twinMoon'){
   if(kit==='greatsword')return grid(kit,move,6,3,251,248/(f?1.02:.99));
   return kit==='swordShield'?grid(kit,move,6,2,248,[232,220]):grid(kit,move,6,2,243,[211,203]);
  }
  if(kit==='greatsword'){
   const refs={walk:[348,310],jump:[365,405],down:[310,316],up:[310,316],rock:[450,443],punch:416,
    doubleAttack:[295,340],megaSlash:[290,300],ironGuard:[440,418]};
   return grid(kit,move,W/1024,H/640,620,refs[move]);
  }
  const refs={
   dualBlades:{walk:[405,413],slash:[322,323],thrust:[332,325],double:[414,408],mega:[414,407],
    ironGuard:[403,402],jump:[259,258],rock:[254,260],punch:[265,260]},
   swordShield:{ironGuard:[452,449],mega:414,double:[430,416],slash:392,walk:414,jump:[276,273],rock:[276,273],punch:[276,273]},
   unarmed:{walk:415,basic:460,jump:460}
  };
  return grid(kit,move,W/512,H/512,492,refs[kit][move]);
 }
 if(job==='mage'){
  if(kit==='unequipped')kit='unarmed';
  if(move==='front'||move==='side')return still(kit,move);
  const refs={
   unarmed:{walk:280,basic:[384,424],default:[202,196]},
   staff:{default:[204,192],frostNova:[364,351]},
   distanceStaff:{basic:[375,355],meteor:[336,342],frostNova:312,magicBolt:390,idle:303,walk:400,jump:220,punch:285,rock:285},
   spellbook:{walk:[275,262],jump:[275,262],rock:[296,283],punch:[296,283],frostNova:[410,408],
    meteor:[392,382],idle:276,basic:[411,408],magicBolt:[411,410]},
   orb:{default:210,frostNova:[352,344],forwardCast:[318,316],meteor:[202,198],idle:[370,346],basic:[328,320]}
  };
  return grid(kit,move,W/H,1,H-8,refs[kit][move]??refs[kit].default);
 }
 if(job==='archer'){
  if(id==='arrow-rain'||id==='backstep'){kit='shortbow';move=id}
  if(move==='front')return still(kit,move);
  const short=kit==='shortbow';
  if(move==='backstep')return grid(kit,move,3,2,short?(f?352:349):271,short?[339,334]:[243,234]);
  if(move==='arrow-rain')return grid(kit,move,W/420,1,H-22,short?[351,341]:kit==='longbow'?[314,282]:[305,289]);
  const refs={
   unarmed:{walk:[468,477],jump:[429,405],basic:[443,449]},
   shortbow:{walk:[394,406],piercingShot:[405,410],keenEye:[490,408],idle:[432,436],basic:[436,444],
    rock:[448,453],punch:[441,449],jump:[436,443]},
   longbow:{idle:[291,277],keenEye:[312,296],piercingShot:[328,307],basic:[318,312],punch:[312,305],
    rock:[315,307],jump:[298,293],walk:[320,309]},
   crossbow:{piercingShot:[343,335],keenEye:[428,394],idle:[349,340],twinShot:[324,278],walk:[171,153],
    jump:[171,153],basic:[168,154],rock:[155,137],punch:[133,130]}
  };
  const rows=short||kit==='unarmed'?2:1,cell=H/rows;
  return grid(kit,move,W/cell,rows,cell-(rows===2?20:kit==='longbow'?12:8),refs[kit][move]);
 }
 assert.equal(job,'fighter');
 if(file.startsWith('equipment/')){
  if(kit==='front')return still(move,'front');
  return {kit,move:'hands'};
 }
 if(id==='front'||id==='side')return still('unarmed',id);
 const refs={'field-walk':[344,326],'field-jump':[376,348],'field-basic':[410,386],
  'field-rock':[336,321],'field-punch':[341,334],chain:335,gale:425,flashStep:409,skybreaker:377,
  belt:[349,341],skills:315,motion:315};
 const [cell,base,first,count]=({
  chain:[480,450],belt:[362,357],skills:[362,348,8,4],motion:[362,348,9,3],
  gale:[640,540],flashStep:[640,540],skybreaker:[640,540]
 })[id]||[512,480];
 return grid('unarmed',id,W/cell,H/cell,base,refs[id],first,count);
}
function build(root=originals){
 const sheets=[];
 for(const job of ['warrior','mage','archer','fighter']){
  const dir=path.join(root,'assets',job);
  const files=fs.readdirSync(dir,{recursive:true}).map(f=>f.split(path.sep).join('/')).sort();
  for(const file of files){
   const match=/^(?:equipment\/)?(female|male)-(?!breaker-|wild-|qi-).+\.webp$/.exec(file);
   if(!match)continue;
   const sex=match[1],bytes=fs.readFileSync(path.join(dir,file)),[width,H]=dimensions(bytes);
   const geometry=layout(job,file,sex,width,H);
   sheets.push({job,sex,...geometry,path:'assets/'+job+'/'+file,width,height:H,size:bytes.length,sha256:hash(bytes)});
  }
 }
 const index=new Map(sheets.map(s=>[[s.job,s.sex,s.kit,s.move].join('/'),s]));
 assert.equal(index.size,sheets.length,'duplicate key');
 for(const s of sheets){
  const other=index.get([s.job,s.sex==='female'?'male':'female',s.kit,s.move].join('/'));
  assert(other&&s.count===other.count,'missing pair '+s.path);
 }
 const handSHA=hash(fs.readFileSync(path.join(root,'fighter-hand-frames.js')));
 return {version:1,base:'1.0.675',handSHA,sheets};
}
const serialize=index=>"'use strict';\n// Generated by gear-tools/job-sheets.cjs from unmodified v1.0.675 art.\nwindow.LeafJobSheets="+
 JSON.stringify(index).replaceAll('},{','},\n{')+';\n';
if(require.main===module){
 const index=build(),bytes=serialize(index);
 if(process.argv[2]==='--check'){
  assert.equal(fs.readFileSync(output,'utf8'),bytes,'outdated sheet index');
  if(process.argv[3])assert.deepEqual(build(process.argv[3]),index,'different installed sources');
 }else fs.writeFileSync(output,bytes);
 for(const job of new Set(index.sheets.map(s=>s.job))){
  const list=index.sheets.filter(s=>s.job===job);
  console.log(job,list.length,'WebPs,',list.reduce((n,s)=>n+(s.count||0),0),'source frames');
 }
}
module.exports={build,serialize};
