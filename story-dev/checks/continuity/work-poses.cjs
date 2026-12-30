'use strict';
// This exercises the real drawing path in the browser. Preview actors and
// animation times are synthetic, never assigned to a slot or a saved player.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const roles={warrior:['darkKnight','bladeDancer','paladin'],mage:['druid','elementalMaster','scholar','yokai'],archer:['shadowArcher','heavyArcher','mechanic'],fighter:['qigong','wildcard','breaker']};
async function check(browser,url,sex){
 const page=await browser.newPage(),errors=[];
 page.on('pageerror',err=>errors.push(err.message));
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});
  const info=await page.evaluate(async({roles,sex})=>{
   const guild=window.LeafGuild;
   custom.gender=sex;
   const kinds=['gather','mine','mine','gather','explore'];
   const times=[0,.09,.19,.25,.31,.51,.625,.69,.75,.93,1];
   let current,tool,body,zoom,scans=0,cycles=0,frames=0,leastPoses=Infinity,leastAngles=Infinity;
   const cv=document.createElement('canvas');cv.width=400;cv.height=320;
   const g=cv.getContext('2d',{willReadFrequently:true}),render=g.drawImage.bind(g);
   // Distinguish rotating a tool in front of a static actor from changing
   // actual source poses. Track tool pivot and facing in canvas coordinates.
   g.drawImage=(source,...args)=>{
    const m=g.getTransform();
    if(source.src?.endsWith('/stele.webp')){
     zoom={x:m.e,y:m.f};scans++;
     if(args.length!==8||args[2]!==22||args[3]!==22||m.a<=0||m.d<=0)throw Error('bad lens crop');
    }else if(source.src?.includes('/story/guild/')){
     if(tool)throw Error('duplicate tool');
     tool={x:m.e,y:m.f,angle:Math.atan2(m.b,m.a),file:source.src.split('/').pop(),mirror:m.a*m.d-m.b*m.c<0};
    }else body=source;
    render(source,...args);
   };
   window.LeafGuild={...guild,motion:()=>current};
   try{
    await guild.art('stele').decode();
    for(const [job,list] of Object.entries(roles))for(const secondJob of [null,...list]){
     const actor={job,secondJob,x:600,y:GROUND,hp:100,level:60,equipment:{armor:sex==='male'}};
     for(const tier of [1,2,3])for(const kind of new Set(kinds)){
      await LeafWorkMotion.prepare(actor,sex,kind,tier);
      const image=new Image();image.src='assets/story/guild/'+kind+tier+'.webp';await image.decode();
      const task={};let status='loading';
      for(let j=0;j<120&&status==='loading';j++){
       status=LeafWorkMotion.fieldStatus(task,actor,kind,tier);
       if(status==='loading')await new Promise(r=>setTimeout(r,20));
      }
      if(status!=='ready')throw Error('not ready '+[job,secondJob,sex,tier,kind,status].join('/'));
     }
     for(const [id,kind] of kinds.entries())for(const tier of [1,2,3])for(const dir of [-1,1])for(const distance of [0,52,67]){
      const poses=new Set(),angles=new Set(),label=[sex,secondJob,id,tier,dir].join('/');
      for(const progress of times){
       current={kind,tier,dir,progress,node:{kind:id,x:actor.x+dir*distance,y:actor.y}};
       g.resetTransform();g.clearRect(0,0,cv.width,cv.height);
       g.translate(200-actor.x,261-actor.y);tool=null;body=null;zoom=null;
       if(!LeafWorkMotion.draw(g,actor,sex,{storyId:'preview'},1)||!body||!tool)throw Error('missing frame '+label+' '+progress);
       if(tool.file!==kind+tier+'.webp'||tool.mirror!==(dir<0)||Math.abs(tool.x-200)>115||tool.y<110||tool.y>270)
        throw Error('tool '+label+' '+JSON.stringify(tool));
       if(!!zoom!==(kind==='explore'&&progress>.32&&progress<.92))throw Error('lens timing '+label+' '+progress);
       if(zoom&&(Math.hypot(zoom.x-tool.x,zoom.y-tool.y)>39||Math.hypot(zoom.x-tool.x,zoom.y-tool.y)<32))throw Error('loose lens');
       if(progress===.31){
        const rgba=g.getImageData(80,90,240,200).data;
        let opaque=0;for(let i=3;i<rgba.length;i+=4)if(rgba[i]>127)opaque++;
        if(opaque<1000)throw Error('empty sprite '+label);
       }
       poses.add(body);angles.add(tool.angle.toFixed(2));frames++;
      }
      if(poses.size<3||angles.size<6)throw Error('static '+label+' '+poses.size+' '+angles.size);
      leastPoses=Math.min(leastPoses,poses.size);leastAngles=Math.min(leastAngles,angles.size);cycles++;
     }
    }
   }finally{window.LeafGuild=guild}
   return {sex,cycles,scans,frames,leastPoses,leastAngles};
  },{roles,sex});
  assert.equal(info.cycles,17*5*3*2*3);assert.equal(info.frames,info.cycles*11);assert.equal(info.scans,info.cycles/5*4);
  assert.deepEqual(errors,[]);console.log('WORK_FRAMES',JSON.stringify(info));
 }finally{await page.close()}
}
(async()=>{
 const game=await require('./serve-game.cjs')(),browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-sandbox','--disable-dev-shm-usage']});
 try{for(const sex of ['male','female'])await check(browser,game.url,sex)}
 finally{await browser.close();game.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
