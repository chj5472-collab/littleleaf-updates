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
 const c={document:{body:{append(n){els[n.id]=n}},createElement:node,getElementById:()=>({})},
  p:{story:{prologue:'walk'},x:50,y:574,map:0},MAPS:[{storyId:'homeYard'}],started:true,menuOpen:false,
  Story:{here:()=>true,current:()=>({id:'dream'})},StoryPrologue:{outside:()=>true,doorX:()=>900},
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
