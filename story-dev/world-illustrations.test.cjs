'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const files='dist/assets/story/world-atlas/';
const order='homeYard home village farm hill flowers fire ruins wind training mushroom camp trial crystal cave'.split(' ');
function dimensions(file){
 const b=fs.readFileSync(path.join(__dirname,files+file+'.webp'));
 assert.equal(b.toString('ascii',8,12),'WEBP');
 if(b.toString('ascii',12,16)==='VP8L'){
  const bits=b.readUInt32LE(21);
  return [1+(bits&16383),1+((bits>>>14)&16383)];
 }
 assert.equal(b.toString('ascii',12,16),'VP8 ');
 return [b.readUInt16LE(26),b.readUInt16LE(28)];
}
test('story atlas loads once after the map and packages 15 independent scenic views',()=>{
 let html=read('../overlay/dist/index.html');
 for(const [file,a,b] of require('./rules.json'))if(file==='index.html')html=html.replace(a,()=>b);
 for(const ext of ['css','js']){
  const ref='maps/world-illustrations.'+ext;
  assert.equal(html.split(ref).length,2);
  assert(html.indexOf('gear/world-map.js')<html.indexOf(ref)&&html.indexOf(ref)<html.indexOf('lab.js'));
 }
 assert.deepEqual(dimensions('sunleaf'),[1600,920]);
 assert.deepEqual(dimensions('landmarks'),[5*96,3*96]);
 for(const id of order)assert.deepEqual(dimensions('views/'+id),[448,224],id);
});
test('art follows the real story names, ignores stale loads and keeps the fog and roads',()=>{
 const w=vm.createContext({ElinaHome:{},GROUND:574,MAPS:[],mobs:[],p:{level:5,skills:{rock:1}}});
 w.window=w;
 for(const f of ['dist/maps/story-field.js','dist/maps/elina-yard.js','story.js'])vm.runInContext(read(f),w);
 vm.runInContext('Story.register(MAPS)',w);
 let notify,pins=[],active,title='햇살잎 일대';
 const loads=new Map(),root='assets/story/world-atlas/';
 const attrs={},svg={children:[],insertBefore(node,before){assert.equal(before,fog);this.children.splice(this.children.indexOf(before),0,node)}};
 const fog={parentNode:svg},placeholder={remove(){svg.children.splice(1,1)}};
 svg.children=[{localName:'defs'},placeholder,fog,{road:true}];
 const chart={contains:n=>n===fog||pins.includes(n),querySelectorAll:()=>pins,querySelector:q=>q.includes('rect')?fog:active};
 const card={style:{removeProperty(k){delete attrs[k]},setProperty(k,v){attrs[k]=v}},classList:{add(){},remove(){}}};
 const dialog={querySelector:q=>q==='.la-map'?chart:q==='.la-art'?card:{textContent:title}};
 Object.assign(w,{document:{getElementById:()=>dialog,createElementNS:()=>({setAttribute(k,v){this[k]=v}})},
  MutationObserver:class{constructor(cb){notify=cb}observe(target){assert.equal(target,chart)}},
  Image:class{addEventListener(_,cb){loads.set(this.src,cb)}}});
 vm.runInContext(read('dist/maps/world-illustrations.js'),w);
 assert.equal(loads.size,0);
 pins=order.map(id=>{
  const map=w.MAPS.find(m=>m.storyId===id);
  const symbol={style:{},classList:{add(){}}};
  return {dataset:{},getAttribute:()=>map.name+(id==='fire'?' · 현재 위치':''),querySelector:()=>symbol,symbol};
 });
 active=pins[6];notify([{target:chart,type:'childList'}]);
 loads.get(root+'landmarks.webp')();loads.get(root+'sunleaf.webp')();
 assert.equal(svg.children[1].href,root+'sunleaf.webp');
 assert.equal(svg.children[2],fog);assert(svg.children[3].road);
 for(const [i,pin] of pins.entries()){
  assert.equal(pin.dataset.landmark,order[i]);
  assert.equal(pin.symbol.style.backgroundPosition,(i%5*25)+'% '+Math.floor(i/5)*50+'%');
 }
 active=pins[14];notify([{target:active,type:'attributes'}]);
 loads.get(root+'views/cave.webp')();loads.get(root+'views/fire.webp')();
 assert.match(attrs['--leaf-landscape'],/views\/cave.webp/);
 title='갈림길 일대';active=null;pins=[];notify([{target:chart,type:'childList'}]);
 assert.equal(attrs['--leaf-landscape'],undefined);
 assert.equal(loads.size,4);
});
