'use strict';
const {spawn}=require('node:child_process'),path=require('node:path');
const queue=[];
for(const mode of ['full','old','hand','skip'])for(let i=0;i<3;i++)for(const j of ['mage','archer','fighter']){
 if(mode==='skip'&&i!==1)continue;
 queue.push([j,String(i),mode,mode==='old'||mode==='hand'?'1000':'1280']);
}
let failed=0,passed=0;
async function next(){
 while(queue.length){
  const args=queue.shift();
  console.log('START',args.join(' '));
  const child=spawn(process.execPath,[path.join(__dirname,'hearth-play.cjs'),...args],{stdio:'inherit',timeout:155000});
  const code=await new Promise(r=>child.once('exit',r));
  if(code===0)passed++;else{failed++;console.log('ERROR',args.join(' '),code)}
  if(failed>=5)return;
 }
}
Promise.all([next(),next(),next()]).then(()=>{console.log('Scenes',passed,'failed',failed,'pending',queue.length);if(failed||queue.length)process.exitCode=1});
