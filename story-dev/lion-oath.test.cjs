'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
test('first warrior promotion plays one lion, cancels on map change and leaves other promotions alone',async()=>{
 const patch=require('./rules.json').find(([file,match])=>file==='game.js'&&match.includes('if(elapsed>=1.65)'));
 let now=0,plays=0,stops=0,legacy=0,images=0,labels=0;
 const noop=()=>{};
 const g=new Proxy({createRadialGradient:()=>({addColorStop:noop}),fillText(text){assert.equal(text,'1차 전직 완료');labels++},
  drawImage(img){assert.match(img.src,/lion-oath.webp$/);images++}}, {get:(o,k)=>o[k]??noop});
 const ac={state:'running',decodeAudioData:async b=>b,createGain:()=>({gain:{},connect:noop}),
  createBufferSource:()=>({connect:noop,start(){plays++},stop(){stops++}})};
 const c={W:1280,H:720,StoryCamera:{lift:()=>0,left:()=>308},p:{job:'warrior',x:948,y:574},
  ctx:{save:noop,restore:noop,drawImage:noop,fillRect:noop},leafSound:{storyBus:()=>({ac,out:{}})},
  document:{createElement:()=>({getContext:()=>g})},Image:class{naturalWidth=1152},
  fetch:async path=>({ok:true,arrayBuffer:()=>fs.readFileSync(__dirname+'/dist/'+path)}),
  performance:{now:()=>now},advancementStarted:0,old:()=>legacy++};
 c.window=c;vm.createContext(c);
 vm.runInContext(read('dist/maps/lion-oath.js')+
  '\nfunction tick(){if(advancementStarted===null)return;const elapsed=(performance.now()-advancementStarted)/1000;'+patch[2]+'old()}',c);
 c.LionOath.prepare();await new Promise(setImmediate);
 for(now=0;now<=3800;now+=10)c.tick();
 assert.equal(plays,1);assert.equal(legacy,0);assert.equal(stops,1);assert.equal(c.advancementStarted,null);
 assert(images>30&&images<=114);assert(labels>0);
 c.p.job='mage';c.advancementStarted=now;c.tick();assert.equal(legacy,1);
 c.p.job='warrior';c.p.secondJob='knight';c.tick();assert.equal(legacy,2);
 c.p.secondJob=null;c.tick();c.tick();assert.equal(plays,2);c.LionOath.stop();assert.equal(stops,2);
});
