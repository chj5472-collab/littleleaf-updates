'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {setup}=require('./harvest-maps.test.cjs');

function world(){
 const c=setup({Image:class{async decode(){}cloneNode(){return new this.constructor()}}});
 for(const file of ['gear/materials','gear/model','gear/ledger','gear/weapon-catalog','gear/first-job-data','gear/first-job-drops','gear/shared-armor','gear/first-job','gear/options','events/last-leaf','events/finale']){
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+file+'.js','utf8'),c,{filename:file});
 }
 c.LeafFinale.install(c.MAPS,c.Story.ids);
 c.p.story.chapter=1;c.p.level=60;
 return c;
}

test('monster guide lists the live class pool for each of the 91 ordinary chapter and boss entries, independent of viewer',()=>{
 const c=world(),a=c.LeafFirstJob,f=c.LeafRoads;
 const rows=f.monsterBook().filter(r=>r.key==='dawnwall'||r.job&&r.job!=='warrior');
 assert.equal(rows.length,91);
 for(const row of rows){
  const boss=row.kind==='boss',level=10+5*(row.part+Number(boss));
  const pool=(row.job==='warrior'?a.stock:a.roadStock).filter(it=>it.job===row.job&&it.level===level);
  assert.equal(pool.length,row.job==='mage'?10:9);
  c.p.job=row.job==='warrior'?'mage':'warrior';
  const drops=f.getFieldDrops(row),ids=new Set(drops.map(d=>d.id));
  assert.equal(ids.size,drops.length);
  for(const it of pool)assert(drops.some(d=>d.id===it.id&&d.name===it.name),row.id+' '+it.id);
  assert.equal(drops.filter(d=>a.get(d.id)?.chapter).length,Number(boss));
  assert.equal(drops.filter(d=>a.get(d.id)&&!a.get(d.id).chapter).length,pool.length);
  c.p.job=row.job;
  const roadMap=row.sources[0].id,map=c.MAPS[c.p.map=c.Story.ids[roadMap]];
  function roll(rate,choice,rematch=false){
   const mob={paid:true,alive:false,road:true,source:row.key,roadMap,roadSlot:0,roadBoss:boss,roadRematch:rematch,monsterId:row.monsterId};
   const numbers=[rate,choice,.9];
   return a.roll(c.p,0,map,mob,()=>numbers.shift()??.9).filter(d=>!a.get(d.itemId)?.chapter);
  }
  const rate=boss?1:[.03,.025,.02,.018][row.part];
  const actual=new Set();
  for(let i=0;i<pool.length;i++){
   const [drop]=roll(rate-.00001,(i+.5)/pool.length);
   assert(drop&&ids.has(drop.itemId),row.id);actual.add(drop.itemId);
  }
  assert.equal(actual.size,pool.length);
  if(boss)assert.equal(roll(.24999,0,true).length,1);
  assert.equal(roll(boss ? .25 : rate,0,boss).length,0);
 }
});

test('guide distinguishes equipment pools, separate trophy and vampire rolls, and repeat payouts',()=>{
 const c=world(),f=c.LeafRoads;
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.textContent='';this.attrs={};this.value=''}
  append(...nodes){this.children.push(...nodes)}
  setAttribute(k,v){this.attrs[k]=v}
  replaceChildren(...nodes){this.children=nodes}
  addEventListener(){}
  showModal(){}
 }
 c.p.job='archer';c.p.secondJob='heavyArcher';c.p.equipment={weapon:'longbow'};
 const body=new Element('body');
 c.document={createElement:tag=>new Element(tag),body};
 assert(f.openFieldBook());
 const [dialog]=body.children;
 const find=(n,label)=>n.attrs['aria-label']===label?n:n.children.map(x=>find(x,label)).find(Boolean);
 const read=n=>[n.textContent,...n.children.map(read)].join(' ');
 const job=find(dialog,'직업'),search=find(dialog,'몬스터 검색');
 function detail(key,kind){
  const row=f.monsterBook().find(r=>r.key===key&&r.kind===kind);
  job.value=row.job||'archer';search.value=row.sources[0].name;search.oninput();
  const text=read(dialog);
  assert(text.includes(row.name));return text;
 }
 for(const [key,rate] of [['pinewatch','3'],['wordfall','2.5'],['cinderpit','2'],['dawnwall','1.8']]){
  const field=detail(key,'field'),boss=detail(key,'boss');
  assert(field.includes('총 '+rate+'%'),field);assert(!field.includes('재도전'));
  assert(boss.includes('첫 승리 확정, 재도전 25%'));assert(boss.includes('별도 15%'));
  assert(boss.includes('첫 승리 시 지급'));
 }
 const gate=detail('ashgate','field');
 assert(gate.includes('총 2.5%'));assert.equal(gate.match(/별도 0.5%/g).length,2);
 const arden=detail('ashgate','boss');
 assert(arden.includes('총 12% (첫 승리만)'));assert(!arden.includes('재도전 25%'));
 const boss=detail('finale','boss');
 assert(boss.includes('영웅 이상'));assert(boss.includes('재도전 35%'));
 assert(!boss.includes('첫 승리 시 지급'));
 assert(detail('finale','field').includes('총 1.8%'));
});
