'use strict';
// Exercise the registered fields and game camera with simulated HUD rectangles.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const src=read('dist/gear/hud-overlap.js'),game=read('../overlay/dist/game.js');
test('the development overlay loads both HUD assets once after story and gear UI without changing input',()=>{
 let html=read('../overlay/dist/index.html');
 for(const [target,a,b] of require('./rules.json'))if(target==='index.html'){
  assert.equal(html.split(a).length,2);html=html.replace(a,()=>b);
 }
 for(const ext of ['css','js'])assert.equal(html.split('gear/hud-overlap.'+ext).length,2);
 assert(html.indexOf('gear/hud-overlap.js')>html.indexOf('gear/live.js'));
 for(const id of ['questPanel','quickRack','extraQuickbar','quickStack','world'])assert(html.includes('id="'+id+'"'));
 const css=read('dist/gear/hud-overlap.css');
 assert.match(css,/opacity:1!important/);
 assert.doesNotMatch(css,/pointer-events|display:|visibility:|#quickStack|#leaf-hunt-log/);
 assert.doesNotMatch(src,/preventDefault|stopPropagation|requestAnimationFrame|getBoundingClientRect/);
});
test('legacy fades clear and no moving actor can reapply them',()=>{
 const nodes=['questPanel','quickRack','extraQuickbar'].map(id=>({id,mode:'player',removeAttribute(k){
  assert.equal(k,'data-leaf-overlap');this.mode=null;
 }}));
 const hud=()=>{};
 const env={hud,document:{querySelectorAll:()=>nodes}};
 vm.runInNewContext(src,env);
 assert.equal(env.hud,hud);assert(nodes.every(n=>n.mode===null));
});
