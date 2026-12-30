'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');

// Reuse the actual inventory, tooltip and codex harness, without registering
// its unrelated tests here. Every test gets a separate character and DOM.
const helpers=fs.readFileSync(path.join(__dirname,'gear-live.test.cjs'),'utf8').split('\ntest(')[0];
const {setup,Node,read,gear}=vm.runInNewContext(helpers+'\n;({setup,Node,read,gear})',
 {__dirname,require,AbortController,atob,queueMicrotask});
function world(job='warrior',level=25){
 const {c,run,bag,body}=setup(true);
 Object.assign(c.p,{job,level,potions:0});
 c.Image=class extends Node{constructor(){super('img')}async decode(){}};
 c.msg=()=>{};c.Story.control=()=> 'Space';
 for(const key of ['materials','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job'])run(gear(key));
 run(read('dist/events/life.js'));
 const life=c.LeafLife,p=c.p;
 const text=element=>[element,...element.all()].map(x=>x.textContent||'').join(' ');
 function page(mode,part){
  const root=new Node('div');body.append(root);
  life.mount(root,mode,{player:p,slot:0,lifeBand:part},()=>true,()=>{});
  return root;
 }
 function openBag(){
  c.menuOpen='inventory';c.inventoryTab='기타';c.refreshInventory();
  return id=>{
   const name=c.LeafMaterials.get(id).name;
   const cell=bag.querySelectorAll('.ll-cell').find(n=>n.title?.startsWith(name+' · '));
   assert(cell,name);cell.onmouseenter();
   const tip=body.querySelector('.ll-gear-tip');assert(tip,name);
   const content=text(tip);cell.onmouseleave();return content;
  };
 }
 return {c,p,life,page,openBag,text};
}
test('기타 인벤토리 · 요리와 제작 재료의 쓰임새, 보유량, 판매가, 실제 입수처를 함께 안내한다',()=>{
 const {p,openBag}=world('mage',30);
 p.story.materials={gather_1_herb:5,field_barley_grain:2,hedgehog_burr:1,dew_jelly:2,
  spotted_mushroom:1,gather_trout:2,gather_amber:1,azure_cluster:3};
 const before=JSON.stringify(p),inspect=openBag(),herb=inspect('gather_1_herb');
 for(const name of ['체력 물약','혼합 물약','가까운 마을 귀환 주문서','보리여울 약초죽','요리와 식사','보유 5개','판매가 1 코인'])assert(herb.includes(name),herb);
 const grain=inspect('field_barley_grain'),burr=inspect('hedgehog_burr');
 assert.match(grain,/보리여울 약초죽.*알밤 보리떡/);assert.match(grain,/원정부터 약초 채집/);
 assert.match(burr,/알밤 보리떡/);assert.match(burr,/원정부터 마른 가지 채집/);
 assert.doesNotMatch(grain+burr,/보리쥐|밤송이고슴도치/);
 assert.match(inspect('dew_jelly'),/새잎차/);assert.match(inspect('spotted_mushroom'),/꼬마버섯 수프/);
 assert.match(inspect('gather_trout'),/달빛송어탕/);
 assert.match(inspect('gather_amber'),/기본 강화석/);
 assert.match(inspect('azure_cluster'),/일반 전리품 · 판매가 3 코인/);
 assert.equal(JSON.stringify(p),before);
});
test('채집 도감과 인벤토리 · 재료별 실제 제작법을 반영하고 직업 전용 장비는 해당 직업에만 표시한다',()=>{
 const {c,p,life,page,text,openBag}=world();
 p.story.materials={gather_3_herb:3,gather_2_herb:1,gather_1_herb:1,gather_wood:3};
 const inspect=openBag(),cloak='붉은 사자의 맹세 망토';
 assert(inspect('gather_3_herb').includes(cloak));
 assert(!inspect('gather_2_herb').includes(cloak));
 assert.match(inspect('gather_wood'),/귀환 주문서.*장비/);
 const atlas=page('gather',1);
 const herb=atlas.querySelectorAll('.life-card').find(row=>text(row).includes('은잎 약초'));
 assert(herb);assert.match(text(herb),/보리여울 약초죽/);
 assert(text(page('gather',3)).includes(cloak));
 for(const job of ['mage','archer','fighter']){
  p.job=job;
  assert(!life.materialInfo(p,'gather_3_herb').uses.includes(cloak));
  assert(!text(page('gather',3)).includes(cloak));
  // Lv.24 gear still uses the common wood, even when Lv.25 has no pattern.
  assert(life.materialInfo(p,'gather_wood').uses.includes('장비'));
 }
 p.job='warrior';p.level=24;
 assert(!life.materialInfo(p,'gather_3_herb').uses.includes(cloak));
 assert.match(life.materialInfo(p,'field_barley_grain').source,/보리쥐 또는 Lv.30/);
 assert.equal(c.saved,undefined);
});
test('기본 강화석 두 제작법의 옛 기록을 유지하고 코인과 필요한 강화석을 정확히 안내한다',()=>{
 const {p,life,page,text}=world();
 p.story.life={version:1,xp:26,made:{forge:3,resin:1,heal:2,'food/tea':1},rewards:{alchemist:true}};
 const before=JSON.stringify(p),row=life.tasks(p,0).find(t=>t.id==='alchemist');
 assert.equal(row.n,4);assert.equal(row.paid,true);assert.match(row.label,/제작법/);
 assert(!life.reward(p,0,'alchemist'));
 const craft=page('craft',1),notice=craft.querySelector('.life-notice').textContent;
 assert.match(notice,/코인.*\+5.*기본 강화석.*\+9.*고급 강화석/);
 assert.doesNotMatch(notice,/대신/);
 assert.match(text(craft),/서로 다른 제작법 사용/);
 assert.equal(life.recipes(p,1).filter(r=>r.name==='기본 강화석').length,2);
 assert.equal(life.materialInfo(p,'gather_1_ore').uses.filter(s=>s==='기본 강화석').length,1);
 assert.equal(JSON.stringify(p),before);
});
