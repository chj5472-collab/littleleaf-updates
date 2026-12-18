'use strict';
// Run with Node + sharp 0.35.6. World pixels, atlas cells and anchors are
// fixed so every class uses the same projection, including both body sets.
const path=require('node:path'),fs=require('node:fs'),sharp=require('sharp');
const source=id=>sharp(path.join(__dirname,id+'.png'));
const out=path.resolve(__dirname,'../../../story-dev/dist/assets/story/sky-trial');
async function part(name,rect,box){
 const [left,top,width,height]=rect,[x,y,w,h]=box;
 const cut=source(name).extract({left,top,width,height}).resize(w,h,{fit:'fill'});
 if(name==='sky')return {left:x,top:y,input:await cut.png().toBuffer()};
 const rgba=await cut.ensureAlpha().raw().toBuffer();
 for(let i=3;i<rgba.length;i+=4){
  if(rgba[i]<55)rgba[i]=0;
  if(rgba[i]>=231)rgba[i]=255;
 }
 return {left:x,top:y,input:await sharp(rgba,{raw:{width:w,height:h,channels:4}}).png().toBuffer()};
}
// Petal, laurel and crescent motifs for the five revolving seals. Bake
// delicate linework once, rather than tessellating it during an attack.
function seal(color){
 let petals='',ticks='';
 for(let i=0;i<8;i++){
  petals+='<g transform="rotate('+i*45+')"><path d="M0 -78 Q-23 -63 0 -30 Q23 -63 0 -78Z M0 -98 L-6 -87 0 -83 6 -87Z"/><path fill="#fffde8" d="M0 -74 L-3 -66 0 -48 3 -66Z"/><circle cy="-104" r="2.6" fill="'+color+'"/></g>';
 }
 for(let i=0;i<64;i++)ticks+='<path transform="rotate('+i*5.625+')" d="M0 -113V-'+(i%4?109:104)+'"/>';
 const svg='<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="-120 -120 240 240">'+
  '<defs><radialGradient id="a"><stop stop-color="'+color+'" stop-opacity=".16"/><stop offset=".7" stop-color="'+color+'" stop-opacity=".08"/><stop offset=".85" stop-color="'+color+'" stop-opacity=".55"/><stop offset="1" stop-color="'+color+'" stop-opacity="0"/></radialGradient></defs>'+
  '<circle r="120" fill="url(#a)"/><g fill="none" stroke="'+color+'" stroke-width="1.8"><circle r="114"/><circle r="101"/><circle r="81"/><circle r="30"/>'+ticks+petals+
  '</g><g fill="none" stroke="#fff8d7" stroke-width="1.3"><circle r="106"/><circle r="79"/><circle r="26"/><path d="M-70 -70H70V70H-70Z M0 -99L99 0 0 99 -99 0Z"/></g></svg>';
 return sharp(Buffer.from(svg)).resize(240).png().toBuffer();
}
async function build(){
 fs.mkdirSync(out,{recursive:true});
 const plate=await Promise.all([
  part('sky',[0,0,1902,529],[0,0,1650,484]),
  part('sky',[0,529,1902,81],[0,484,1650,104]),
  part('sky',[0,610,1902,217],[0,588,1650,132])
 ]);
 const canvas=(width,height)=>sharp({create:{width,height,channels:4,background:'#00000000'}});
 await canvas(1650,720).composite(plate).removeAlpha().webp({quality:93,smartSubsample:true}).toFile(path.join(out,'terrace.webp'));
 const row=[];
 for(let i=0;i<4;i++)row.push(await part('guardians',[543*i,0,543,724],[192*i+6,11,180,240]));
 for(let i=0;i<6;i++)row.push(await part('wisp',[512*(i%3),512*Math.floor(i/3),512,512],[768+i%3*96,Math.floor(i/3)*96,96,96]));
 for(const [i,c] of ['#ff6547','#cb81ff','#23ebbe','#ffb53a','#ffa8cf'].entries()){
  row.push({left:i*240,top:256,input:await seal(c)});
 }
 await canvas(1200,496).composite(row).webp({lossless:true,effort:6}).toFile(path.join(out,'spirits.webp'));
}
build().catch(e=>{console.error(e);process.exitCode=1});
