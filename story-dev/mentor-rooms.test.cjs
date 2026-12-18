'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const fs=require('node:fs'),path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,name),'utf8');
const jobs=['warrior','mage','archer','fighter'];
const part=(source,start,end)=>{
 const i=source.indexOf(start),j=source.indexOf(end,i+start.length);
 assert(i>=0&&j>i,start);return source.slice(i,j);
};
function patched(file){
 let code=read('../overlay/dist/'+file);
 for(const [name,a,b] of require('./rules.json'))if(file===name){
  assert.equal(code.split(a).length,2,a);code=code.replace(a,()=>b)
 }
 return code;
}
function fixture(reduced=false){
 const trace=[],urls=[],game=patched('game.js'),noop=()=>{};
 const ctx=new Proxy({drawImage:(img,...rest)=>trace.push([img.src,...rest]),
  fillRect:(...args)=>trace.push(['pixel',...args,ctx.globalAlpha]),createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
 const w=vm.createContext({ctx,Image:class{set src(url){this.url=url;urls.push(url)}get src(){return this.url}},
  matchMedia:()=>({matches:reduced}),p:{x:220,y:574,level:10},W:1280,H:720,GROUND:574,DEFAULT_WORLD_WIDTH:3500,WORLD:1920,
  Story:{here:()=>false,ids:{ridge:500}},StoryCamera:{tick:noop},GIYU_TRAINING:501,advancementArt:{},levelUpArt:{},travelPortalArt:{},
  inAdvancementRoom:()=>false,jobEquipmentImages:()=>[],cam:0,time:0,performance:{now:()=>0},
  STARTER_BACKDROPS:[],STARTER_TERRAIN:[],STARTER_NPCS:[],STARTER_SLIMES:[]});
 const run=code=>vm.runInContext(code,w);
 const fn=name=>part(game,'function '+name+'(','\n}')+'\n}';
 run(read('dist/maps/mentor-rooms.js'));
 run(read('dist/maps/highland-routes.js'));
 run(read('../overlay/dist/jobs-data.js'));
 run([part(game,'const MAPS=[','const WELCOME_MENTOR_X='),
  part(game,'const JOB_ROOM_ART=','function drawMentorRoomBackdrop('),
  part(game,'const MENTOR_ART=','function drawJobMentor('),
  ...['starterSceneImages','mapEntryImages','nearbyMentor','nextMapIndex','previousMapIndex','drawStarterBackdrop','drawStarterTerrainAtlas'].map(fn)
 ].join('\n'));
 const install=game.match(/if\(typeof HighlandRoutes[^;]+;Story\.register/)[0].split(';Story.')[0];
 run(install);
 // Run the actual patched draw branches. A second draw of the old backdrop,
 // training path or route floor would invoke a deliberately absent renderer.
 const draw=run('()=>{const currentMap=MAPS[p.map];'+
  part(game,'const capital=currentMap.capitalStage;','if(capital!=null)drawCapitalSky(capital);')+
  part(game,'const starterTerrain=capital!=null','if(!isSafeMap()&&currentMap.capitalStage==null){')+
  'return roomBackdrop&&roomGround}');
 return {w,urls,trace,run,draw};
}
test('the dev patch loads only the requested room, once, without the old floor',()=>{
 const html=patched('index.html'),ref='maps/mentor-rooms.js';
 assert.equal(html.split(ref).length,2);assert(html.indexOf(ref)<html.indexOf('src="game.js'));
 const {w,urls,trace,run,draw}=fixture();
 assert(!urls.some(url=>url.includes('mentor-rooms/')));
 assert.equal(urls.filter(url=>url.includes('job-rooms/')).length,2);
 for(const job of jobs){
  w.job=job;const map=run('MAPS[p.map=ROUTES[job]]');
  assert(map.room&&map.width===1920&&map.platforms.length===0);
  const url='assets/story/mentor-rooms/'+job+'.webp',images=run('mapEntryImages(p.map)');
  const [img]=images;assert.equal(img.src,url);assert.equal(images.filter(x=>x===img).length,1);
  assert.equal(draw(),false);assert.equal(run('starterSceneImages(p.map)[0]'),img);
  const width=['warrior','mage'].includes(job)?1920:2450;
  const file=fs.readFileSync(path.join(__dirname,'dist',url));
  assert.equal(file.toString('ascii',12,16),'VP8 ');
  assert.deepEqual([file.readUInt16LE(26),file.readUInt16LE(28)],[width,720]);
  img.naturalWidth=width;img.complete=true;
  for(const cam of [0,319,640]){
   w.cam=cam;trace.length=0;assert.equal(draw(),true);
   assert.deepEqual(trace.filter(x=>x[0]!=='pixel'),[[url,(cam-cam%2)*(width/1920),0,1280*(width/1920),720,0,0,1280,720]]);
  }
  assert.equal(urls.filter(u=>u===url).length,1);
 }
 assert.equal(run("MentorRooms.get('water')"),undefined);
 assert.equal(run("MAPS[ROUTES.water].width"),2450);
 assert.match(run("JOB_ROOM_ART.water.ground.src"),/job-rooms\/water-ground/);
});
test('first-job access, mentor reach, both portals and reduced motion stay intact',()=>{
 for(const reduced of [true,false]){
  const {w,run,trace,draw}=fixture(reduced);
  for(const [i,job] of jobs.entries()){
   w.job=job;w.p.job=null;w.time=0;
   run('p.map=ROUTES[job];starterSceneImages(p.map)[0].naturalWidth=["warrior","mage"].includes(job)?1920:2450');
   const x=run('MENTORS[job].x');assert.equal(x,[620,920,945,780][i]);
   w.p.x=x-125;assert.equal(run('nearbyMentor()'),null);
   w.p.x=x-124;assert.equal(run('nearbyMentor()'),job);
   assert.equal(run('previousMapIndex()'),500);assert.equal(run('nextMapIndex()'),undefined);
   w.p.job=job;assert.equal(run('nextMapIndex()'),run('ROUTE_FIELDS[job][0]'));
   trace.length=0;draw();const before=trace.splice(0);w.time=.734;draw();
   if(reduced)assert.deepEqual(trace,before);else assert.notDeepEqual(trace,before);
  }
 }
});
test('anvil sparks only appear in the right viewport with motion enabled',()=>{
 for(const reduced of [false,true]){
  const {w,run,trace,draw}=fixture(reduced);
  run('p.map=ROUTES.warrior;starterSceneImages(p.map)[0].naturalWidth=1920');
  for(const cam of [0,640]){
   w.cam=cam;trace.length=0;draw();
   const sparks=trace.filter(([id,x,y,width,height])=>id==='pixel'&&width===2&&height===3);
   assert.equal(sparks.length>0,cam===640&&!reduced);
   for(const [,x,y] of sparks)assert.ok(Math.abs(x-1536)<68&&y<=430&&y>=339);
  }
 }
});
test('armoury fades both ways, ducks once, and cancels late effects',async()=>{
 const log=[],sources=[];
 const ac={state:'running',currentTime:2,decodeAudioData:b=>b,
  createBufferSource(){const src={connect(){},disconnect(){},start(){this.played=true},stop(t){this.end=t??0}};sources.push(src);return src},
  createGain(){return {context:ac,connect(){},disconnect(){},gain:{
   cancelAndHoldAtTime(){},setValueAtTime(){},linearRampToValueAtTime(v,t){log.push([v,t])},
   setTargetAtTime(v){log.push(v)}
  }}}
 };
 let done;
 const c={document:{hidden:false},leafSound:{storyBus:()=>({ac,out:{}})},fetch:()=>new Promise(resolve=>{done=()=>resolve({ok:true,arrayBuffer:()=>42})})};
 c.window=c;vm.runInNewContext(read('dist/maps/bran-audio.js'),c);
 const a=c.BranAudio,enter=name=>{const src=ac.createBufferSource();a.connect(ac,src,{},name);return src};
 const old=enter('skyTrial');a.change(ac,'skyTrial','branArmoury');a.stop(old);
 const room=enter('branArmoury');assert.equal(old.end,3);
 a.talk(true);a.talk(true);a.strike();a.talk(false);done();await new Promise(setImmediate);
 assert.equal(sources.length,2);assert.deepEqual(log,[[0,3],[1,3],.501187,1]);
 a.talk(true);a.strike();await new Promise(setImmediate);assert.ok(sources[2].played);
 a.talk(false);assert.equal(sources[2].end,0);
 ac.currentTime=7;a.change(ac,'branArmoury','warrior');a.stop(room);enter('warrior');
 assert.equal(room.end,8);assert.deepEqual(log.slice(-2),[[0,8],[1,8]]);
 a.mute();assert.equal(room.end,0);
 assert.match(patched('index.html'),/maps\/bran-audio.js/);
 assert.match(patched('audio.js'),/branArmoury:.*bran-armoury\.ogg/);
});
test('Sera leaves the water flame lit through choices, reset, and reduced motion',()=>{
 for(const reduced of [false,true]){
  const {run,trace,w,draw}=fixture(reduced);
  run('p.map=ROUTES.mage;starterSceneImages(p.map)[0].naturalWidth=1920');
  for(const page of [0,1,2,0,1,-1]){
   run('MentorRooms.setCandle('+page+')');trace.length=0;draw();
   const flame=y=>trace.some(([kind,x,h,width,height])=>kind==='pixel'&&h===y&&height===2);
   assert.equal(flame(-73),page<=0);assert.ok(flame(-35));
  }
 }
 assert.match(patched('audio.js'),/mageStudy:.*sera-afterglow\.ogg/);
});
test('Sera keeps her own music while speaking and never requests the anvil cue',()=>{
 const c={};c.window=c;vm.runInNewContext(read('dist/maps/bran-audio.js'),c);
 const gains=[],ac={currentTime:4,createGain:()=>({context:ac,connect(){},disconnect(){},gain:{
  cancelAndHoldAtTime(){},setTargetAtTime:v=>gains.push(v),setValueAtTime(){},linearRampToValueAtTime:(v,t)=>gains.push([v,t])}})};
 const a=c.BranAudio,src={connect(){},stop(t){this.until=t},disconnect(){}};
 a.change(ac,'skyTrial','mageStudy');a.connect(ac,src,{},'mageStudy');
 a.talk(true);a.talk(true);a.talk(false);ac.currentTime=8;a.change(ac,'mageStudy','skyTrial');a.stop(src);
 assert.equal(src.until,9);assert.deepEqual(gains,[[1,5],.501187,1,[0,9]]);
});
