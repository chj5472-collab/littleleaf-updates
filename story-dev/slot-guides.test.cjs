'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
const rules=JSON.parse(read('rules.json')).filter(r=>r[0]==='title-screen.js');
test('leaving play removes the movement guide before loading without another gameplay frame',()=>{
 let title=read('../overlay/dist/title-screen.js');
 for(const [,a,b] of rules){assert.equal(title.split(a).length,2,a);title=title.replace(a,()=>b)}
 new vm.Script(title);
 const noop=()=>{},els={},node=()=>({children:[{},{},{},{}],style:{},setAttribute:noop});
 let loading,opened=false;
 const c={fieldArtScale:{player:1},document:{body:{append(n){els[n.id]=n}},createElement:node,getElementById:()=>({})},
  p:{story:{prologue:'walk'},x:50,y:574,map:0},MAPS:[{storyId:'homeYard'}],started:true,menuOpen:false,
  Story:{codexLesson:()=>false,here:()=>true,current:()=>({id:'dream'})},StoryPrologue:{outside:()=>true,doorX:()=>900},
  ctx:new Proxy({},{get:()=>noop}),time:0,cam:0,W:1280,GROUND:574,bindings:{},save:noop,closeMenu:noop,
  clearTimeout,leafSound:{startTitle:noop},showSlot(){opened=true},startLeafLoading(_,cb){loading=cb}};
 c.window=c;vm.createContext(c);
 vm.runInContext(read('dist/events/tutorial.js'),c);
 vm.runInContext(title.match(/window\.returnToCharacterSlots = [\s\S]*?\n \};/)[0],c);
 const frame=()=>vm.runInContext('StoryTutorial.frame()',c);
 frame();const panel=els['leaf-guide'];assert.equal(panel.hidden,false);
 assert.equal(panel.children[2].textContent,'방향키로 움직이세요.');
 els['leaf-receipt'].hidden=false;
 c.returnToCharacterSlots();assert.equal(panel.hidden,true);assert.equal(els['leaf-receipt'].hidden,true);
 loading();assert.ok(opened);assert.equal(panel.hidden,true);
 c.started=true;frame();assert.equal(panel.hidden,true);
 c.p={...c.p,helpSeen:{}};frame();assert.equal(panel.hidden,false);
 assert.match(title,/function showSlot\(\) \{\s*window.clearLeafFieldGuides/);
});

test('slot feet track the wooden surface across portrait changes and resize without cumulative drift',()=>{
 const noop=()=>{};
 let resize,boardLoad,offset=0,scale=1,sole=340;
 const board={naturalWidth:0,naturalHeight:100,addEventListener(_,cb){boardLoad=cb},
  getBoundingClientRect:()=>({bottom:675*scale,width:430*scale,height:100*scale})};
 const canvas={width:360,height:400,offsetHeight:400,parentElement:{querySelector:()=>board},
  style:{removeProperty(){offset=0},setProperty(_,n){offset=parseFloat(n)}},
  getBoundingClientRect:()=>({bottom:(575+offset)*scale,width:360*scale,height:400*scale}),
  getContext:()=>({getImageData(x,y,w,h){
   const data=new Uint8ClampedArray(w*h*4);
   data.fill(255,(sole-y-1)*w*4,(sole-y)*w*4);return {data};
  }})};
 const data=new Uint8ClampedArray(256*4);
 data.fill(255,25*4,225*4);
 const c={window:{addEventListener:noop},ResizeObserver:class{constructor(cb){resize=cb}observe(){}},
  document:{createElement:()=>({getContext:()=>({drawImage:noop,getImageData:()=>({data})})})}};
 vm.runInNewContext(read('dist/slot-floor.js'),c);
 c.window.alignSlotFeet(canvas);assert.equal(offset,0);
 board.naturalWidth=430;boardLoad();
 const verify=()=>assert(Math.abs(canvas.getBoundingClientRect().bottom-(400-sole)*scale-610*scale)<1);
 verify();
 for(const y of [340,354,329]){
  sole=y;c.window.alignSlotFeet(canvas);verify();
  for(const height of [715,720,1080,768,540]){
   scale=height/715;resize();resize();verify();
  }
 }
});
