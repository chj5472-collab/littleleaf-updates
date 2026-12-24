// Bake 24 directional pixel cuts at 1:1. Run from story-dev with @napi-rs/canvas.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs');
const sheet=createCanvas(256*6,208*4),g=sheet.getContext('2d');
const pal=['#9a2615','#d93a0b','#fa5911','#ff8d0f','#ffbc19','#ffe141','#fff695','#ffffe5'];
const unit=x=>Math.max(0,Math.min(1,x)),sin=Math.sin;
let seed=614;function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const masks=[];
let ink;
function dot(x,y,c,size=1){
 x=Math.round(x);y=Math.round(y);
 if(x< -117||x+size>136||y< -137||y+size>68)return;
 if(ink)ink[(y+138)*256+x+118]=1;
 g.fillStyle=pal[c];g.fillRect(x,y,size,size);
}
function star(x,y,r){
 for(let j=0;j<2;j++)for(let i=-r;i<=r;i++){
  const w=Math.floor(r*(j?.075:.15)*(1-Math.sqrt(Math.abs(i)/r)));
  for(let k=-w;k<=w;k++){
   dot(x+i,y+k,j?7:4);dot(x+k,y+i,j?7:4);
  }
 }
}
function point(u,d){
 const t=1-u;
 return [-102*t*t+2*76*u*t+103*u*u+d*(.18+.82*u),48*t*t+2*29*u*t-118*u*u+d*(1-.82*u)];
}
const chips=Array.from({length:98},()=>[rand(),rand(),rand(),rand()]);
for(let f=0;f<24;f++){
 g.save();g.translate(f%6*256+118,Math.floor(f/6)*208+138);
 const tip=unit((f-2)/5),tail=unit((f-10)/10)**1.5,burn=unit((21-f)/10);
 if(f<5)star(15,12,Math.round([5,12,21,14,6][f]));
 const pixels=new Uint8Array(256*208);
 ink=pixels;
 if(tip>tail){
  // Draw staggered tongues outside the hot edge. Noise follows the cut.
  for(let layer=0;layer<4;layer++){
   for(let i=0;i<=750;i++){
    const v=i/750,u=tail+(tip-tail)*v;
    const amp=Math.pow(sin(Math.PI*v),.72)*Math.min(1,tip*2)*burn;
    const tooth=(u*18+f*.063)%1,noise=sin(u*43+f*.46)+sin(u*117-f*.6)*.56;
    const center=layer===0?-26:layer===1?18:layer===2?-15:0;
    const radius=[3,2.6,4.7,14][layer];
    const w=amp*radius*(1+.12*noise);
    const mid=amp*(center+noise*(layer===3?1:3));
    const low=mid-w-amp*(layer===3?8:4)*tooth**3;
    const high=mid+w+amp*(layer===3?6:3)*(1-tooth)**4;
    for(let y=low;y<=high;y+=.55){
     const z=(y-mid)/(w||1),k=Math.abs(z-.12);
     let c=k>1.15?1:k>.93?2:k>.72?3:k>.49?4:k>.30?5:k>.19?6:7;
     if(layer<3)c=k>.78?2:k>.48?3:layer===1?6:4;
     if(z<-.46&&z>-.63)c=6;
     if(z>.70&&z<.85)c=2;
     if(k>.88&&rand()<.14)c=5;
     dot(...point(u,y),c);
    }
   }
  }
  ink=null;
  if(f<=7)star(...point(tip*.93,0),f===7?12:8);
 }
 ink=null;
 // Preserve every gap between flame tongues. Exclude sparks and glints.
 const runs=[];
 for(let y=0;y<208;y++)for(let x=0;x<256;){
  if(!pixels[y*256+x]){x++;continue}
  const left=x;
  while(x<256&&pixels[y*256+x])x++;
  runs.push(y-138,left-118,x-118);
 }
 masks.push(runs);
 for(const [u,a,b,h] of chips){
  const age=(f-2-u*5-h*3)/14;
  if(age<=0||age>=1)continue;
  const [x,y]=point(u,(b>.5?1:-1)*(9+age*(38+60*a)));
  const size=(1-age)*(.5+h*2.1);
  for(let j=0;j<Math.ceil(5*size);j++){
   const px=x-age*age*58-j,py=y-50*age*(1-age)+j*(u-.25);
   dot(px,py,j<2?7:j<5?5:2,j<3&&size>1?2:1);
  }
  if(h>.91&&age<.5)star(x-age*age*58,y-50*age*(1-age),Math.ceil(size*2.5));
 }
 g.restore();
}
fs.writeFileSync('dist/gear/rush-slash.png',sheet.toBuffer('image/png'));

const file='dist/gear/rush-slash.js',src=fs.readFileSync(file,'utf8');
const block='// BEGIN BAKED RUNS\n const masks=[\n'+masks.map(row=>'  '+JSON.stringify(row)).join(',\n')+'\n ];\n // END BAKED RUNS';
if(!src.includes('// BEGIN BAKED RUNS'))throw Error('Missing rush mask markers');
fs.writeFileSync(file,src.replace(/\/\/ BEGIN BAKED RUNS[\s\S]*?\/\/ END BAKED RUNS/,block));
