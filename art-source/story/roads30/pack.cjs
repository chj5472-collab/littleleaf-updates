const {execFileSync}=require('child_process'),fs=require('fs');
const temp=fs.mkdtempSync(require('path').join(require('os').tmpdir(),'roads30-'));
const src='art-source/story/roads30/',out='story-dev/dist/assets/story/roads30/';
function run(...args){return execFileSync('convert',args,{maxBuffer:30000000})}
function load(f){return run(src+f+'.png','-depth','8','rgba:-')}
function bg(n){
 const w=1419,h=1108,raw=load('bg'+n);
 function edges(horiz,size,count){
 let list=[0];
 for(let i=1;i<count;i++){
  const a=Math.round(i*size/count);let best=Infinity,at;
  for(let k=a-53;k<=a+53;k++){
   let s=0;
   for(let j=0;j<(horiz?w:h);j++){
    const p=(horiz?k*w+j:j*w+k)*4;
    s+=raw[p]+raw[p+1]+raw[p+2];
   }
   if(s<best){best=s;at=k}
  }
  list.push(at)
 }
 return [...list,size];
 }
 const X=edges(false,w,4),Y=edges(true,h,7);
 console.log(n,X,Y);
 for(let r=0;r<7;r++)for(let c=0;c<4;c++){
  const crop=(X[c+1]-X[c]-10)+'x'+(Y[r+1]-Y[r]-10)+'+'+(X[c]+5)+'+'+(Y[r]+5);
  run(src+'bg'+n+'.png','-crop',crop,'+repage','-resize','344x148!',temp+'/bg-'+n+'-'+c+'-'+r+'.png');
 }
 for(let c=0;c<4;c++)run(...Array.from({length:7},(_,r)=>temp+'/bg-'+n+'-'+c+'-'+r+'.png'),'-append','-quality','96',out+'vista-'+n+c+'.webp')
}

function sprites(n){
 const w=1659,h=948,raw=load('mon'+n);
 // Find a transparent seam through the gaps between the sprites.
 function seam(length,k,alpha){
 const d=80,s=2*d+1,dirs=new Int8Array(length*s);
 let prev=new Float64Array(s);
 for(let i=0;i<length;i++){
  const next=new Float64Array(s);
  for(let j=0;j<s;j++){
   const x=k+j-d;
   let m=prev[j],e=0;
   for(let q=-2;q<=2;q++)if(prev[j+q]+Math.abs(q)*4<m){m=prev[j+q]+Math.abs(q)*4;e=q}
   dirs[i*s+j]=e;
   const a=alpha(i,x);
   next[j]=m+Math.max(0,a-15)**2+Math.abs(j-d)*.8;
  }
  prev=next;
 }
 let end=prev.indexOf(Math.min(...prev)),r=[];
 for(let i=length-1;i>=0;i--){r[i]=k+end-d;end+=dirs[i*s+end]}
 return r
 }
 const X=Array.from({length:6},(_,i)=>seam(h,(i+1)*237,(y,x)=>raw[(y*w+x)*4+3]));
 const Y=Array.from({length:3},(_,i)=>seam(w,(i+1)*237,(x,y)=>raw[(y*w+x)*4+3]));
 const cells=Array.from({length:28},()=>Buffer.alloc(420*420*4));
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const p=(y*w+x)*4;
  if(raw[p+3]<48)continue;
  let a=0,b=0;while(X[a]&&x>=X[a][y])a++;while(Y[b]&&y>=Y[b][x])b++;
  const xx=x-237*a+90,yy=y-237*b+90;
  cells[7*b+a].writeUInt32LE(raw.readUInt32LE(p),4*(420*yy+xx));
 }
 for(let row=0;row<4;row++){
  const tiles=[];
  for(let a=0;a<7;a++){
   const im=cells[row*7+a],area=420*420;
   let keep=new Uint8Array(area),marked=new Uint8Array(area);
   for(let i=0;i<area;i++){
    if(marked[i]||!im[i*4+3])continue;
    const q=[i];marked[i]=1;
    for(let l=0;l<q.length;l++)for(const e of [q[l]-1,q[l]+1,q[l]+420,q[l]-420]){
     if(!marked[e]&&im[e*4+3]){q.push(e);marked[e]=1}
    }
    if(q.length>125)for(const e of q)keep[e]=1
   }
   for(let i=0;i<area;i++)if(!keep[i])im[i*4+3]=0;
   fs.writeFileSync(temp+'/cut'+n+'.rgba',im);
   const f=temp+'/enemy'+n+'-'+row+'-'+a+'.png',dim=a===6?'184x163':'103x90',box=a===6?'192x168':'112x96';
   run('-size','420x420','-depth','8','rgba:'+temp+'/cut'+n+'.rgba','-trim','+repage','-resize',dim,'-background','none','-gravity','south','-extent',box,'-gravity','north','-extent',a===6?'192x172':'112x100',f);
   tiles.push(f);
  }
  run(...tiles,'-background','none','-gravity','south','+append','-quality','96',out+'cast-'+n+row+'.webp');
 }
}
fs.mkdirSync(out,{recursive:true});
try{for(let n=0;n<4;n++){bg(n);sprites(n)}}
finally{fs.rmSync(temp,{recursive:true,force:true})}
