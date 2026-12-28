'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
// Works from story-dev in the repository and from the isolated verification directory.
const base=fs.existsSync(path.join(__dirname,'dist/gear/job-board.js'))?path.join(__dirname,'dist/gear'):__dirname;
const data=require(base+'/first-job-data.js');global.LeafFirstJobGearData=data;
const roadSources=Object.freeze(['warrior','mage','archer','fighter'].flatMap(job=>Array.from({length:4},(_,part)=>{
 const level=10+part*5,key=job+'_part_'+part;
 const fields=Array.from({length:4},(_,n)=>Object.freeze({kind:'field',job,key,part,level:level+n,min:level+n,max:level+n+2,
  mapId:key+'_'+(n+1),mapName:job+' '+part+'-'+n,monsters:Object.freeze([Object.freeze({id:key+'_mob'+n,name:job+' 몬스터 '+n})])}));
 return [...fields,Object.freeze({kind:'boss',job,key,part,level:level+4,min:level+4,max:level+5,
  mapId:key+'_6',mapName:job+' 보스 '+part,monsters:Object.freeze([Object.freeze({id:key+'_mob6',name:job+' 보스'})])})];
}).flat()));
global.LeafRoads={catalog:()=>roadSources};
const drops=require(base+'/first-job-drops.js');global.LeafFirstJobDrops=drops;
const board=require(base+'/job-board.js'),weapons=require(base+'/weapon-catalog.js');
const scope={window:{},Image:class{decode(){return Promise.resolve()}}};
vm.runInNewContext(fs.readFileSync(base+'/shared-armor.js','utf8'),scope);
const armor=scope.window.LeafSharedArmor;
const allArmor=[...armor.items,...armor.exclusive];
test('all seven slots filter the actual 125-item catalog, without cross-job leakage',()=>{
 assert.equal(board.slots.length,7);assert.equal(allArmor.length,99);assert.equal(weapons.list().length,26);
 for(const job of ['warrior','mage','archer','fighter']){
  for(const [slot] of board.slots){
   const rows=board.choices(allArmor,weapons.list(),job,slot);
   assert.ok(rows.length>0);assert.ok(rows.every(r=>r.slot===slot&&(!r.job||r.job===job)));
  }
  const rows=board.slots.flatMap(([slot])=>board.choices(allArmor,weapons.list(),job,slot));
  assert.equal(rows.length,63+weapons.list(job).length);
 }
});
test('seven fitting slots support independent changes and never mutate player data',()=>{
 const actor={equipment:{weapon:'greatsword',armor:true},gear:{inventory:[]},coins:30};
 const snapshot=JSON.stringify(actor);let context={actor,slot:0,sex:'male',job:'warrior',secondJob:null};
 const s=board.session(()=>context);assert.equal(s.mode(),'actual');
 assert.equal(s.select('hat',allArmor.find(r=>r.slot==='hat')),false);
 s.setMode('fit');
 for(const [slot] of board.slots){const item=board.choices(allArmor,weapons.list(),'warrior',slot)[0];assert.ok(s.select(slot,item))}
 assert.equal(Object.keys(s.selection()).length,7);
 const hat=s.selection().hat;assert.equal(s.select('hat',weapons.list('mage')[0]),false);assert.equal(s.selection().hat,hat);
 s.select('boots',null);assert.equal(Object.keys(s.selection()).length,6);
 s.setMode('actual');assert.equal(s.select('cape',null),false);s.setMode('fit');assert.equal(Object.keys(s.selection()).length,6);
 assert.equal(JSON.stringify(actor),snapshot);
 for(const patch of [{sex:'female'},{slot:1},{job:'mage'},{actor:{}},{secondJob:'paladin'}]){
  const old=context;context={...context,...patch};assert.equal(s.mode(),'actual');assert.deepEqual(s.selection(),{});context=old;s.setMode('fit');s.select('hat',hat);
 }
 s.reset();assert.deepEqual(s.selection(),{});
});
test('native change and isolated seven-slot fitting dialogs use separate action paths',async()=>{
 class Element{
  constructor(tag,cls='',text=''){this.tagName=tag.toUpperCase();this.className=cls;this.textContent=text;this.children=[];this.dataset={};this.attrs={};this.style={};this.disabled=false;this.open=false}
  append(...nodes){for(const n of nodes){n.parentNode=this;this.children.push(n)}}
  replaceChildren(...nodes){for(const n of this.children)n.parentNode=null;this.children=[];this.append(...nodes)}
  remove(){if(this.parentNode){const p=this.parentNode;p.children=p.children.filter(n=>n!==this);this.parentNode=null}}
  get isConnected(){return this===details||!!this.parentNode?.isConnected}
  contains(node){return node===this||this.children.some(x=>x.contains(node))}
  querySelectorAll(sel){let arr=[];for(const c of this.children){if(c.className.split(' ').includes(sel.slice(1)))arr.push(c);arr.push(...c.querySelectorAll(sel))}return arr}
  querySelector(sel){return this.querySelectorAll(sel)[0]||null}
  setAttribute(k,v){this.attrs[k]=String(v)}
  showModal(){this.open=true}close(){this.open=false}focus(){}
  click(){if(!this.disabled)this.onclick?.()}
  getContext(){return {drawImage(){},clearRect(){}}}
 }
 const details=new Element('div'),actor={equipment:{weapon:'greatsword',armor:true},gear:{inventory:[]}};
 let nativeCalls=[],draws=0,portraits=0;const timers=[];
 const ctx=()=>({actor,slot:0,sex:'male',job:'warrior',kit:actor.equipment.weapon,armor:actor.equipment.armor,secondJob:null});
 const fakeArmor={...armor,ready:Promise.resolve(),prepare:async()=>{},stamp(){},render(){return {image:new Element('canvas'),rect:[0,0,100,100,0,0]}}};
 const fakeProfile={load:async(sex,kit)=>new Map([['front',{move:'front',kit,width:100,height:100,path:'assets/test.webp'}]]),render:()=>null};
 const sandbox={module:{exports:{}},document:{currentScript:{src:'https://test.invalid/gear/job-board.js'},createElement:t=>new Element(t)},URL,AbortController,Set,Map,setTimeout:fn=>timers.push(fn),
  LeafSharedArmor:fakeArmor,LeafFirstWeapons:weapons,LeafWarriorParts:fakeProfile,LeafSharedWear:null,LeafWeaponWear:null,
  LeafWeaponArt:{render:(image,sheet,k,item,piece)=>piece||{image:new Element('canvas'),rect:[0,0,100,100,0,0]}},
  LeafJobLayers:{frame:()=>({ref:100,w:100,h:100}),draw:()=>{draws++}},
  fetch:async()=>({ok:true,blob:async()=>({})}),createImageBitmap:async()=>({width:100,height:100,close(){}})
 };
 vm.runInNewContext(fs.readFileSync(base+'/job-board.js','utf8'),sandbox);
 const api=sandbox.module.exports,el=(t,c,s)=>new Element(t,c,s),btn=(s,fn,c)=>{const b=el('button',c,s);b.onclick=fn;return b};
 let hero;
 function refresh(){hero=el('div');details.replaceChildren(hero);api.render({hero,details,context:ctx,character:{name:'검수',level:10,jobName:'전사'},weaponItems:{greatsword:{name:'대검'},dualBlades:{name:'쌍검'}},uniform:'수련용 흉갑',icon:()=>el('img'),changeNative:(kind,value)=>{nativeCalls.push([kind,value]);actor.equipment[kind]=value},portrait:()=>{portraits++;return el('canvas')},refresh,el,btn})}
 const slot=key=>hero.querySelectorAll('.ljb-slot').find(n=>n.dataset.slot===key);
 refresh();
 assert.equal(timers.length,3);
 timers.shift()();assert.equal(portraits,2);
 api.reset(); // A hidden equipment panel can remain attached after closing.
 for(const fn of timers.splice(0))fn();
 assert.equal(portraits,2);
 refresh();assert.equal(hero.querySelectorAll('.ljb-slot').length,7);assert.equal(hero.querySelectorAll('.ljb-slot').filter(x=>x.disabled).length,5);
 slot('weapon').click();let dialog=details.querySelector('.ljb-dialog');assert.ok(dialog.open);
 assert.equal(dialog.querySelector('.ljb-confirm').disabled,true);
 dialog.querySelectorAll('.ljb-choice')[2].click();dialog.querySelector('.ljb-confirm').click();assert.deepEqual(nativeCalls,[['weapon','dualBlades']]);
 assert.equal(actor.equipment.weapon,'dualBlades');
 const snapshot=JSON.stringify(actor);
 hero.querySelectorAll('.ljb-mode')[1].click();assert.ok(hero.querySelectorAll('.ljb-slot').every(x=>!x.disabled));
 await new Promise(resolve=>setImmediate(resolve));
 slot('weapon').click();await new Promise(resolve=>setImmediate(resolve));dialog=details.querySelector('.ljb-dialog');
 assert.equal(dialog.querySelectorAll('.ljb-choice').length,7);
 dialog.querySelectorAll('.ljb-choice')[1].click();dialog.querySelector('.ljb-confirm').click();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(slot('weapon').dataset.filled,'true');
 slot('hat').click();await new Promise(resolve=>setImmediate(resolve));dialog=details.querySelector('.ljb-dialog');
 assert.ok(dialog.querySelectorAll('.ljb-choice').length>2);
 dialog.querySelectorAll('.ljb-choice')[1].click();dialog.querySelector('.ljb-confirm').click();
 await new Promise(resolve=>setImmediate(resolve));assert.equal(slot('hat').dataset.filled,'true');assert.equal(slot('weapon').dataset.filled,'true');
 assert.ok(draws>0);assert.equal(JSON.stringify(actor),snapshot);assert.equal(nativeCalls.length,1);
 hero.querySelectorAll('.ljb-mode')[0].click();assert.equal(slot('hat').disabled,true);assert.equal(slot('hat').dataset.filled,'false');assert.equal(slot('weapon').dataset.filled,'true');
 const skin=weapons.list('warrior').find(w=>w.kit==='dualBlades');
 actor.gear.collection=[skin.id];
 sandbox.LeafFirstJob={eligible:()=>true,load:()=>({items:{},visible:{},counts:{}}),get:id=>weapons.get(id),
  compatible:(a,k,i)=>k==='weapon'&&i.kit===a.equipment.weapon,icon:()=>el('canvas'),
  style(a,n,k,id){assert.equal(a,actor);assert.equal(n,0);assert.equal(k,'weapon');a.gear.firstStyle=id?{weapon:id}:{};return true}};
 refresh();hero.querySelectorAll('.ljb-mode')[2].click();
 const chooseSkin=()=>{
  slot('weapon').click();const box=details.querySelector('.ljb-dialog');
  box.querySelector('.ljb-choice').click();box.querySelector('.ljb-confirm').click();
 };
 chooseSkin();assert.equal(actor.gear.firstStyle.weapon,skin.id);
 chooseSkin();assert.deepEqual(actor.gear.firstStyle,{});
 assert.equal(nativeCalls.length,1);
 const ops=[];
 sandbox.LeafFirstJob.inspectPreset=(a,entry)=>entry?{labels:Array(7).fill('장비')}:{error:'빈 조합'};
 sandbox.LeafFirstJob.preset=(a,n,i,op)=>{
  ops.push([i,op]);a.gear.firstPresets??=[];a.gear.firstPresets[i]=op==='clear'?null:{};return '';
 };
 hero.querySelectorAll('.ljb-mode')[0].click();
 hero.querySelector('.ljb-status').querySelector('.ljb-reset').click();
 const dlg=details.querySelector('.ljb-presets');
 dlg.querySelectorAll('.ljb-mode')[1].click();
 dlg.querySelector('.ljb-reset').click();dlg.querySelector('.ljb-reset').click();
 dlg.querySelector('.ljb-actions').parentNode.children.at(-1).querySelector('.ljb-cancel').click();
 dlg.querySelector('.ljb-confirm').click();
 assert.deepEqual(ops,[[1,'store'],[1,'apply']]);assert.equal(dlg.open,false);api.reset();
});

test('all 125 designs expose one balance proposal without mutating catalog rows',()=>{
 const allWeapons=weapons.list(),rows=[...allArmor,...allWeapons],snapshot=JSON.stringify(rows);
 assert.deepEqual(data.validate(allArmor,allWeapons),{count:125,unique:125,complete:true});
 for(const row of rows){
  const plan=data.get(row),detail=board.plannedDetail(row,{},allArmor,allWeapons),facts=Object.fromEntries(detail.facts);
  assert.ok(plan&&plan.level>=10&&plan.level<=31);assert.ok(plan.stat.value>0);
  assert.equal(detail.title,row.name);assert.match(detail.tag,/밸런스 개발안/);
  assert.match(facts['등급 / 요구 레벨'],/Lv\. /);assert.equal(facts['기본 능력치'],plan.statText);
  assert.match(facts['랜덤 옵션'],/공격력 30%/);if(row.set==='vampire'){
   assert.equal(drops.get(row),null);assert.ok(detail.source);
  }else{assert.match(detail.source,/%/);assert.match(facts['드롭 구간'],/사냥터|보스/);assert.match(facts['드롭 확률'],/%/)}
  assert.match(detail.meta,/메인 개발실 연동 전/);
  if(row.set){
   assert.match(facts['세트 효과'],/세트/);
   assert.match(facts['세트'],row.job?/시험 1\/7부위$/:/시험 1\/3부위$/);
  }else assert.equal(facts['세트'],'없음');
 }
 assert.equal(JSON.stringify(rows),snapshot);
 const weapon=allWeapons[0],hat=allArmor.find(r=>r.job===weapon.job&&r.set===weapon.set&&r.slot==='hat');
 const detail=board.plannedDetail(weapon,{hat},allArmor,allWeapons);
 assert.match(Object.fromEntries(detail.facts)['세트'],/시험 2\/7부위$/);
});


test('all 125 drop plans use exact job routes, level bands and immutable rates',()=>{
 const rows=[...allArmor,...weapons.list()],snapshot=JSON.stringify(rows);
 assert.deepEqual(drops.validate(allArmor,weapons.list()),{count:125,planned:122,complete:false});
 for(const item of rows){
  const plan=data.get(item),drop=drops.get(item);
  if(item.set==='vampire'){assert.equal(drop,null);continue}
  assert.equal(drop.level,plan.level);assert.equal(new Set(drop.sources.map(source=>source.job)).size,item.job?1:4);
  assert.ok(drop.sources.every(source=>source.job===item.job||!item.job));
  assert.ok(drop.sources.every(source=>source.part===Math.min(3,Math.floor((plan.level-10)/5))));
  assert.ok(drop.sources.every(source=>source.chance>0&&source.chanceText.endsWith('%')));
  if(item.slot==='weapon'||item.slot==='cape'||!item.job&&plan.rank===4)
   assert.ok(drop.sources.every(source=>source.kind==='boss'));
 }
 for(const map of roadSources){
  const rowsOnMap=drops.byMap(map.mapId,rows);
  assert.equal(rowsOnMap.length===0,/[a-z]+_part_(0_6|1_[34])$/.test(map.mapId),map.mapId);
  assert.ok(rowsOnMap.every(row=>row.sources.every(source=>source.mapId===map.mapId)));
 }
 assert.equal(JSON.stringify(rows),snapshot);
});
