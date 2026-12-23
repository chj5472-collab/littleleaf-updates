'use strict';
const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const dist=__dirname+'/dist/';
test('칼데온 첫날밤 성별, 아침 대화, 취소와 건너뛰기',async()=>{
 const nodes={},noop=()=>{};
 function node(k){return nodes[k]??={style:{},querySelector:node,setAttribute:noop,append:noop,showModal:noop,close:noop,focus:noop,classList:{add:noop,remove:noop}}}
 let frame,dialog,lines,press,t=0;
 const j={palaceStep:5,cityIntro:true},p={x:440,y:574,hp:1,vy:0,story:{springs:{active:{spring_caldeon:true}},journal:{windhaven:j}}};
 const c={p,cam:0,W:1280,H:720,GROUND:574,custom:{},started:true,activeCharacterSlot:0,action:null,menuOpen:false,
  document:{body:node('body'),createElement:node,getElementById:node,addEventListener:noop},
  Story:{here:()=>true,paused:false,ids:{windhaven:0}},MAPS:[{portals:[]}],Windhaven:{data:{links:[],windhaven:{portals:[]}},linksFrom:()=>[]},
  StoryDialogue:{scene(a,b){lines=a;dialog=b;return true},cancelScene:noop,active:()=>false},
  hud:noop,save:noop,cameraForPlayer:()=>0,clearHeldInputs:noop,performance:{now:()=>t},
  addEventListener(k,f){if(k==='keydown')press=f},requestAnimationFrame(f){frame=f;return 1},cancelAnimationFrame:noop};
 c.window=c;vm.createContext(c);
 const load=(name,id)=>vm.runInContext(fs.readFileSync(dist+name+'.js','utf8')+'\n'+id,c);
 const events=load('events/sequence','StoryEvents'),harbor=load('maps/harbor','LeafHarbor');
 harbor.install(c.MAPS,c.Story.ids);p.map=c.Story.ids.caldeonBarracks;
 const room=c.MAPS[p.map].leafField;
 for(const [gender,end] of [['female','complete'],['male','cancel'],['female','skip'],['male','complete']]){
  c.custom.gender=gender;j.palaceStep=5;room.setNight(true);
  assert(harbor.residentTalk());assert.match(lines.at(-1).line,/내일은/);
  dialog(true);for(let i=0;i<48;i++)frame(t+=60);
  const art=node('.ls-still').style,file='assets/story/caldeon/sleep-'+gender+'.webp';
  assert.equal(art.backgroundImage,'url("'+file+'")');assert(fs.existsSync(dist+file));
  assert.equal(art.opacity,1);assert.equal(node('.ls-black').style.opacity,1);
  if(end==='skip')press({code:'Escape',preventDefault:noop,stopImmediatePropagation:noop});
  else if(end==='cancel')events.cancel();
  else{
   for(let i=0;i<110;i++)frame(t+=60);
   assert.match(lines[0].line,/아침/);assert.equal(art.opacity,0);dialog(true);
  }
  await new Promise(setImmediate);
  assert(!events.active());assert.equal(j.palaceStep,end==='cancel'?5:6);
  assert.equal(room.isNight(),end==='cancel');assert.equal(art.backgroundImage,'none');
 }
});
