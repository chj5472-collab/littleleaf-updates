'use strict';
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const out=process.env.OUTPUT;fs.mkdirSync(out,{recursive:true});
let game;
// Renderer fixtures only. Direction, pose time and the preview actor are
// injected into the disposable preview tab, not into any saved character.
const roles={warrior:['darkKnight','bladeDancer','paladin'],mage:['druid','elementalMaster','scholar','yokai'],archer:['shadowArcher','heavyArcher','mechanic'],fighter:['qigong','wildcard','breaker']};
async function run(b,sex){
 const errors=[],t=await b.newPage({viewport:{width:1280,height:720}});
 t.on('pageerror',e=>errors.push(e.stack));
 t.on('console',m=>{if(m.text().includes('일손 모션'))errors.push(m.text())});
 try{
  await t.goto(game.url,{waitUntil:'domcontentloaded'});
  const result=await t.evaluate(async({sex,roles})=>{
   const old=window.LeafLife,team=window.LeafGuild;
   let fish,wood;
   window.LeafLife={...old,fishing:()=>fish};
   window.LeafGuild={...team,motion:()=>wood};
   // A single still has no following frame to pick up lazily loaded inventory art.
   const trout=window.LeafMaterials.get('gather_trout').image;
   await trout.decode();
   const can=document.createElement('canvas');can.width=5*230;can.height=13*290;
   const g=can.getContext('2d');
   let row=0,done=[],landed=0;
   const draw=g.drawImage.bind(g);
   g.drawImage=(source,...rest)=>{if(source===trout)landed++;draw(source,...rest)};
   for(const [job,list] of Object.entries(roles))for(const secondJob of list){
    const actor={job,secondJob,x:1410,y:GROUND,level:60,hp:155,equipment:{armor:sex==='male'}};
    await LeafWorkMotion.prepare(actor,sex,'fish');
    await LeafWorkMotion.prepare(actor,sex,'gather',1+row%3);
    const tool=new Image();tool.src='assets/story/guild/gather'+(1+row%3)+'.webp';await tool.decode();
    const frames=[['throw',140],['wait',170],['bite',300],['reel',220],['branch',0]];
    for(let i=0;i<frames.length;i++){
     const [phase,ms]=frames[i];
     fish=i<4?{phase,ms}:null;
     wood=i===4?{kind:'gather',tier:1+row%3,dir:-1,node:{kind:3,x:1367,y:GROUND},progress:.695}:null;
     g.save();
     g.translate(i*230,row*290);
     g.fillStyle=row%2===0?'#494847':'#4c5358';g.fillRect(0,0,230,290);
     g.beginPath();g.rect(0,0,230,290);g.clip();
     g.fillStyle='#131913';g.fillRect(0,276,230,14);
     g.translate((i===4?117:57)-actor.x,277-actor.y);
     if(!LeafWorkMotion.draw(g,actor,sex,{storyId:i===4?'test':'camp'},.85))throw Error(secondJob+' '+phase);
     g.restore();
    }
    if(landed!==row+1)throw Error(secondJob+' no trout landed');
    done.push(secondJob);row++;
   }
   window.LeafLife=old;window.LeafGuild=team;
   return {done,base:can.toDataURL('image/png').split(',')[1]};
  },{sex,roles});
  assert.equal(result.done.length,13);assert.deepEqual(errors,[]);
  fs.writeFileSync(path.join(out,sex+'.png'),Buffer.from(result.base,'base64'));
  console.log(sex,result.done.join(' '));
 }finally{await t.close()}
}
(async()=>{
 game=await require('./serve-game.cjs')();
 const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--disable-accelerated-2d-canvas','--disable-gpu','--no-zygote','--no-sandbox','--allow-file-access-from-files','--autoplay-policy=no-user-gesture-required','--disable-dev-shm-usage'],headless:true});
 try{for(const sex of process.argv.length>2?process.argv.slice(2):['female','male'])await run(browser,sex)}
 finally{await browser.close();game.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1});
