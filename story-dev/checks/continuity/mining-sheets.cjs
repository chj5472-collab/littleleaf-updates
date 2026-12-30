'use strict';
// Export the live warrior mining renderer as aligned layers. No slot is read.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
async function run(){
 const server=await require('./serve-game.cjs')();
 let browser;
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
  const page=await browser.newPage();
  await page.goto(server.url,{waitUntil:'domcontentloaded'});
  const result=await page.evaluate(async()=>{
   const guild=window.LeafGuild;
   const actor={job:'warrior',secondJob:null,x:600,y:GROUND,hp:100,level:15,equipment:{armor:true}};
   const state={kind:'mine',progress:0,tier:1,dir:1,node:{x:652,y:GROUND,kind:1}};
   const side=224,columns=6,rows=4,foot=[96,193],frames=columns*rows;
   function canvas(w=side,h=side){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
   }
   const layers=['01-pick-behind','02-warrior','03-pick-front','04-sparks','preview'];
   const sheets=layers.map(()=>canvas(columns*side,rows*side)),output=canvas(),check=canvas();
   const draw=output.drawImage.bind(output),fill=output.fillRect.bind(output);
   const events=[],margin=[side,side,side,side];
   let mode,body,pick,order,grip;
   output.drawImage=(source,...args)=>{
    if(source.src?.endsWith('/guild/mine1.webp')){
     const t=output.getTransform();grip=[+t.e.toFixed(2),+t.f.toFixed(2)];
     pick++;order=body?2:0;if(mode===order||mode===4)draw(source,...args);
    }else{
     body++;if(mode===1||mode===4)draw(source,...args);
    }
   };
   output.fillRect=(...args)=>{if(mode===3||mode===4)fill(...args)};
   let maxError=0;
   try{
    window.LeafGuild={...guild,motion:()=>state};
    await LeafWorkMotion.prepare(actor,'male','mine',1);
    const img=new Image();img.src='assets/story/guild/mine1.webp';await img.decode();
    for(let i=0;i<frames;i++){
     const x=i%columns*side,y=Math.floor(i/columns)*side;
     state.progress=i/(frames-1);check.clearRect(0,0,side,side);
     for(mode=0;mode<5;mode++){
      body=pick=0;output.resetTransform();output.clearRect(0,0,side,side);
      output.translate(foot[0]-actor.x,foot[1]-actor.y);
      if(!LeafWorkMotion.draw(output,actor,'male',{storyId:'preview'},1)||body!==1||pick!==1)throw Error('Missing pose '+i);
      sheets[mode].drawImage(output.canvas,x,y);
      if(mode<4)check.drawImage(output.canvas,0,0);
     }
     const merged=check.getImageData(0,0,side,side).data,actual=output.getImageData(0,0,side,side).data;
     for(let j=0;j<merged.length;j+=4){
      const a=actual[j+3],b=merged[j+3];
      if(!a&&!b)continue;
      const px=j/4%side,py=Math.floor(j/4/side);
      margin[0]=Math.min(margin[0],px);margin[1]=Math.min(margin[1],py);
      margin[2]=Math.min(margin[2],side-1-px);margin[3]=Math.min(margin[3],side-1-py);
      maxError=Math.max(maxError,Math.abs(a-b));
      for(let k=j;k<j+3;k++)maxError=Math.max(maxError,Math.abs(merged[k]*b-actual[k]*a)/255);
     }
     events.push({frame:i+1,progress:+state.progress.toFixed(6),grip,toolLayer:layers[order]});
    }
    if(Math.min(...margin)<1||maxError>3)throw Error('Check alignment '+margin+' / '+maxError);
    return {sheets:Object.fromEntries(layers.map((l,i)=>[l,sheets[i].canvas.toDataURL().split(',')[1]])),
     timeline:{side,columns,rows,foot,frames,margin,maxError,contacts:[.309,.742],events}};
   }finally{window.LeafGuild=guild}
  });
  const out=process.env.OUTPUT||'Mining-Sheets';fs.mkdirSync(out,{recursive:true});
  for(const [k,v]of Object.entries(result.sheets))fs.writeFileSync(path.join(out,k+'.png'),Buffer.from(v,'base64'));
  const t=result.timeline;fs.writeFileSync(path.join(out,'timing.json'),JSON.stringify(t,null,2)+'\n');
  console.log('MINING_LAYERS',t.frames,t.margin,t.maxError);
 }finally{await browser?.close();server.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
