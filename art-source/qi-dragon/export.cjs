// Run from repository root with @napi-rs/canvas installed. Rebuild full-resolution transparent source frames.
const fs=require('node:fs'),{createCanvas,loadImage}=require('@napi-rs/canvas'),vm=require('node:vm');
const src=fs.readFileSync('overlay/dist/fighter.js','utf8');
(async()=>{
 const context=vm.createContext({Image:require('@napi-rs/canvas').Image,custom:{gender:'male'},cam:0,W:1280});
 vm.runInContext(src.slice(src.indexOf('// Azure dragon.')),context);
 const images=vm.runInContext('azureArt',context);
 for(const name of ['poses','head'])images.set(name,await loadImage(__dirname+'/'+name+'.png'));
 // Use the optimized texture for the atlas coordinates used by the body scales.
 const head=images.get('head'),tex=createCanvas(640,320);
 tex.getContext('2d').drawImage(head,0,0,640,320);images.set('head',await loadImage(tex.toBuffer('image/png')));
 const cast={reach:560,height:290,dir:1,ox:0,oy:0};
 for(const [name,count,size,extent,x,y] of [['ground',24,800,420,210,246],['flight',48,2048,1024,216,592],['nova',36,1024,512,256,256],['male',24,256,224,112,184],['female',24,256,224,112,184]]){
  fs.mkdirSync('export/'+name,{recursive:true});
  const canvas=createCanvas(size,size),g=canvas.getContext('2d');
  g.scale(size/extent,size/extent);g.translate(x,y);
  for(let i=0;i<count;i++){
   g.clearRect(-x,-y,extent,extent);
   if(name==='flight')context.azureFlight(g,cast,i);
   else if(name==='ground'||name==='nova')context.azureBlast(g,i,name==='ground');
   else {context.custom.gender=name;context.drawAzurePose(g,0,0,.85,{...cast,elapsed:(i+.5)/15});}
   fs.writeFileSync('export/'+name+'/'+String(i).padStart(2,'0')+'.png',canvas.toBuffer('image/png'));
  }
 }
})();
