'use strict';
// node build.cjs <original story-dev/dist> <output story-dev/dist> [section]
// Sources are pinned in NPC-PROPORTIONS.md. Rebuilding a baked atlas on itself is invalid.
const {ADULT,read,blank,write,crop,put,bounds,rig}=require('./rig.cjs');
const fs=require('node:fs'),path=require('node:path');
const [source,dest,section]=process.argv.slice(2);
if(!source||!dest||path.resolve(source)===path.resolve(dest))throw Error('Specify separate original and output dist folders');
const file=(root,name)=>path.join(root,'assets/story',name+'.webp');
const load=id=>read(file(source,id)),save=(id,art,lossless=false)=>write(art,file(dest,id),lossless);
const log=[];
function fit(tag,src,c){
 const result=rig(src,c);
 const [l,t,r,b]=bounds(result.image);
 if(t>=b)throw Error('Empty '+tag);
 const coord=v=>Math.round((result.sy-result.locate(c.axis||0,v)[1])/(c.unit||1)*10)/10;
 if(Math.abs(coord(c.crown)-coord(c.chin)-ADULT.head)>.11 ||
    Math.abs(coord(c.crown)+(c.dip||0)-ADULT.height)>.06)throw Error('Invalid scale '+tag);
 log.push([tag,coord(c.crown),coord(c.chin),l,t,r,b,c.w,c.h]);
 if(!l||r===c.w||!t)throw Error('Clipped frame '+tag);
 return result;
}
// Only the cream background of the approved plate is removed. Preserve bright
// metal, white sleeves and fur inside the outline.
function key(src){
 const {w,h,data}=src;
 const todo=[];
 const push=(x,y)=>{
  if(x<0||y<0||x>=w||y>=h)return;
  const k=(y*w+x)*4;
  if(data[k+3]===0||data[k]<223||data[k+1]<207||data[k+2]<180)return;
  data[k+3]=0;todo.push([x,y]);
 };
 for(let x=0;x<w;x++){push(x,0);push(x,h-1)}
 for(let y=0;y<h;y++){push(0,y);push(w-1,y)}
 while(todo.length){const [x,y]=todo.pop();push(x-1,y);push(x+1,y);push(x,y-1);push(x,y+1)}
 for(let i=0;i<data.length;i+=4)if(data[i]>246&&data[i+1]>238&&data[i+2]>218&&data[i+2]<248)data[i+3]=0;
 return src;
}
async function palace(){
 const original=await load('caldeon/actors'),out=blank(672,432);
 const approved=await read(path.join(__dirname,'palace.png'));
 // left, right, crown, chin, boot line, foot axis, eye, glint
 const approvedPose={
  0:[440,770,176,306,698,619,668,251,729,175],
  3:[898,1212,170,308,698,1071,1094,249,1149,454],
  14:[1304,1624,170,305,698,1500,1529,245,1560,420]
 };
 const originalPose=[null,[6,32,50],[8,32,53],null,[6,32,48],[8,33,47],[9,32,53],
  [7,32,50],[9,32,52],[9,32,51],[8,34,47],[6,32,49],[8,32,55],[9,32,48]];
 const anchors=[];
 for(let i=0;i<15;i++){
  let frame,c,eye;
  if(approvedPose[i]){
   const [l,r,crown,chin,sole,axis,ex,ey,gx,gy]=approvedPose[i];
   // The thin guide line starts at row 698 and is never included in a frame.
   frame=key(crop(approved,l,0,r-l,sole));
   c={axis:axis-l,crown,chin,sole,headWidth:120/(sole-crown),blend:9};
   eye=[ex-l,ey,gx-l,gy];
  }else{
   frame=crop(original,i%7*96,Math.floor(i/7)*128,96,128);
   const [crown,chin,pivot]=originalPose[i];
   c={crown,chin,sole:128,axis:48,pivot,blend:10,limit:i===9?[11,19]:[15,32]};
  }
  const part=fit('capital/'+i,frame,{...c,w:96,h:144});
  put(out,part.image,i%7*96,Math.floor(i/7)*144);
  const [ex,ey,gx,gy]=eye||[[0],[57,18,54,38],[59,23,69,43],[],[53,21,53,41],[47,20,66,31],[58,21,62,11],[55,22,56,24],[58,20,59,39],[55,22,70,30],[45,16,65,44],[47,16,71,28],[63,20,32,33],[54,22,71,39]][i];
  anchors.push([...part.locate(ex,ey),...part.locate(gx,gy)].map(Math.round));
 }
 console.log('eye and glint',JSON.stringify(anchors));
 await save('caldeon/actors',out,true);
}
// Per-frame skull landmarks. The head may be crowned by a hat or bun.
// These are source pixels measured within each 136x160 dialogue cell.
const roadCast=[
 [[22,86,53],[25,77,56],[12,76,57],[14,78,57],[31,85,58],
  [14,74,57],[12,70,64],[17,73,58],[15,71,67],[17,75,59],
  [28,86,43],[32,86,62],[15,78,63],[5,70,66],[24,77,63],
  [11,73,54],[20,72,77],[21,75,78],[33,86,73],[29,81,63],
  [18,74,55],[21,73,66],[12,72,67],[22,74,65],[20,78,69],
  [6,71,75],[29,82,72],[16,73,73],[16,75,61],[7,71,70]],
 [[21,78,53],[25,84,62],[12,75,57],[24,79,66],[16,80,64],
  [31,85,78],[26,79,54],[17,74,50],[40,89,61],[15,71,57],
  [18,75,55],[36,83,62],[16,72,61],[8,75,54],[13,69,56],
  [11,73,61],[6,61,61],[11,68,64],[23,65,70],[11,66,70],
  [20,77,47],[6,65,59],[13,69,52],[17,74,62],[31,82,68],
  [17,77,54],[24,74,65],[19,78,61],[11,73,62],[30,82,61],
  [14,75,68],[24,71,50],[23,74,68],[30,82,60],[32,77,56]]
];
async function roads(){
 for(let p=0;p<2;p++){
  const poses=roadCast[p],src=await load('roads30/people-'+p),out=blank(5*120,144*poses.length/5);
  poses.forEach(([crown,chin,pivot],i)=>{
   const x=i%5,y=Math.floor(i/5);
   const person=crop(src,x*136,y*160,136,160);
   const sole=bounds(person)[3];
   const scale=120/(sole-crown),hs=31/(chin-crown);
   // The road portraits have very wide chibi silhouettes. Keep their weapons
   // straight, leave room for hats and recover a normal leg-to-torso ratio.
   const {image}=fit('roads/'+p+'/'+i,person,{crown,chin,sole,pivot,axis:68,
    w:120,h:144,bodyWidth:Math.min(.73,scale*.78),headWidth:Math.min(.72,hs*1.10),blend:15});
   put(out,image,x*120,y*144);
  });
  await save('roads30/field-'+p,out);
 }
}
// Earlier villages use high resolution single frames, plus two 12-frame atlases.
// A running body dips and lifts, but its rigid head uses the same scale as idle.
async function opening(){
 const singles=[
  // name, crown, chin, boot axis, width and pivot
  ['elina',0,130,80,208,94],['veron',10,127,94,224,100],
  ['lumi',0,117,96,208,97],['duncan',0,114,120,280,109],
  ['mira',40,98,58,144,48]
 ];
 for(const [name,crown,chin,axis,w,pivot] of singles){
  const id=name==='mira'?'harbor/mira':'npcs/'+name;
  const art=await load(id),unit=name==='mira'?2:4;
  const out=fit(name,art,{w,h:unit*(name==='mira'?148:128),axis,crown,chin,pivot,sole:art.h,unit});
  await save(id,out.image);
 }
 for(const [key,poses] of Object.entries({
  flowers:[[25,61],[24,61],[37,61]],
  village:[[24,52],[24,52],[26,52]]
 })){
  const id='motions/'+key,src=await load(id),sheet=blank(3072,768);
  for(let row=0;row<3;row++)for(let i=0;i<12;i++){
   const p=crop(src,256*i,row*256,256,256),[,crown,,sole]=bounds(p,93);
   const [ref,head]=poses[row],sprint=key==='flowers'&&row===2;
   const lift=(240-sole)*.55;
   const dip=(crown-ref)*.55+lift+(sprint?7:0);
   const part=fit(key+'/'+row+'/'+i,p,{w:256,h:256,x:128,y:240,unit:1.8,
    crown,chin:crown+head,sole,pivot:sprint?174:135,lift,dip,blend:10});
   put(sheet,part.image,256*i,256*row);
  }
  await save(id,sheet);
 }
}
async function merchants(){
 const name='windhaven/cast',sheet=await load(name),out=blank(896,672);
 for(let i=0;i<4;i++)for(let pose=0;pose<3;pose++){
  const cell=crop(sheet,i*224,pose*224,224,224);
  const crown=i===3&&pose===2?29:bounds(cell)[1];
  const chin=crown+[62,60,63,66][i];
  const {image}=fit('merchant/'+i+'/'+pose,cell,{w:224,h:224,y:216,unit:1.6,crown,chin,sole:216,
   pivot:[110,117,112,108][i],blend:12,limit:i===2||i===3?undefined:[16,29]});
  put(out,image,i*224,224*pose);
 }
 await save(name,out);
 const src=await load('campfire/provisions');
 for(let i=0;i<6;i++){
  const x=i%3*120,y=116+Math.floor(i/3)*144;
  const p=crop(src,x,y,120,144),apex=i<3?20:21;
  const {image}=fit('tara/'+i,p,{w:120,h:144,y:134,crown:apex,chin:apex+31,sole:135,axis:60,pivot:59});
  put(src,image,x,y);
 }
 await save('campfire/provisions',src);
}
// Maintain the exact stride, action/rest frame count and per-frame foot contact.
// Each range is relative to the feet. The seated musician's pelvis stays on the stool.
const neighbors=[
 [101,23,0],[103,24,2],[107,26,0],[103,25,2],
 [103,23,1],[106,24,-1],[99,27,0],[103,25,5],
 [83,22,0],[107,25,0],[106,25,0],[107,26,1]
];
async function street(){
 const id='caldeon/avenue/neighbors',src=await load(id);
 const manifest=fs.readFileSync(path.join(source,'maps/harbor.js'),'utf8').match(/const streetFrames=\[([\s\S]*?)\];/)[1];
 const frames=JSON.parse('['+manifest.replace(/\/\/[^\n]+/g,'').trim().replace(/,$/,'')+']');
 const cells=[],rows=[];
 let height=0,width=0;
 for(let i=0;i<frames.length;i++){
  const [start,w,h,ax,ay,n,cols]=frames[i],count=n+(cols===17?1:0);
  const sourceFrames=Array.from({length:count},(_,j)=>crop(src,j%cols*w,start+Math.floor(j/cols)*h,w,h));
  const tiles=[];
  let ox=ax,oy=ay,tw=w,th=h;
  if(i<4)tiles.push(...sourceFrames);
  else{
   const [size,head,offset]=neighbors[i-4],base=ay-bounds(sourceFrames.at(-1))[1];
   let l=999,r=0,t=999;
   for(const [j,p] of sourceFrames.entries()){
    const crown=ay-size,chin=crown+head,sole=ay;
    const delta=base-(ay-bounds(p)[1]);
    const dip=i===12?15:0;
    const config={w:220,h:168,x:100,y:164,axis:ax,pivot:ax+offset,crown,chin,sole,dip,
      blend:10,limit:[17,30],bodyWidth:(120-dip)/size};
    // Hold the standing keyframe fixed while retaining the stride's vertical bob.
    config.crown+=delta;config.chin+=delta;config.dip+=delta*config.bodyWidth;
    const {image}=fit('street/'+i+'/'+j,p,config);
    const [a,b,c]=bounds(image,10);l=Math.min(l,a);r=Math.max(r,c);t=Math.min(t,b);
    tiles.push(image);
   }
   ox=101-l;oy=165-t;tw=r-l+2;th=oy+1;
   for(let j=0;j<tiles.length;j++)tiles[j]=crop(tiles[j],l-1,t-1,tw,th);
  }
  cells.push([height,tw,th,ox,oy,n,cols]);rows.push(tiles);
  height+=th*Math.ceil(count/cols);width=Math.max(width,tw*cols);
 }
 const out=blank(width,height);
 for(const [i,tiles] of rows.entries()){
  const [top,w,h,,,,cols]=cells[i];
  tiles.forEach((tile,j)=>put(out,tile,j%cols*w,top+Math.floor(j/cols)*h));
 }
 console.log('street',JSON.stringify(cells));
 await save(id,out);
}

async function build(){
 const builders={palace,roads,opening,merchants,street};
 if(section&&!Object.hasOwn(builders,section))throw Error('Unknown section '+section);
 for(const [name,fn] of Object.entries(builders))if(!section||section===name)await fn();
 fs.writeFileSync(path.join(dest,'..','npc-'+(section||'all')+'.json'),JSON.stringify(log));
}
build().catch(err=>{console.error(err);process.exitCode=1});
