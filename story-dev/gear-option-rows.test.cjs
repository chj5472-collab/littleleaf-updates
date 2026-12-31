'use strict';
// Resolve a real expedition drop and render the same card used by the bag,
// shop tooltip and equipment picker. No saves, canvas drawing or game boot.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.LEAF_STORY_DEV||__dirname;
function element(tag,cls,text){
 return {cls,text,children:[],style:{setProperty(){}},classList:{add(){}},dataset:{},
  setAttribute(){},append(...kids){this.children.push(...kids)},replaceChildren(...kids){this.children=kids}};
}
function rows(node,cls){
 return node.cls===cls?[node]:node.children.flatMap(child=>rows(child,cls));
}
function scene(){
 const c={addEventListener(){},Image:class{decode(){return Promise.resolve()}},
  p:{job:'warrior',secondJob:'darkKnight',level:60,map:0,hp:600,mp:300,story:{journal:{}},equipment:{weapon:'greatsword'}},
  MAPS:[{name:'마지막 원정',finale:{chapter:5,stage:4}}],activeCharacterSlot:0,
  started:true,menuOpen:'inventory',currentWeapons:()=>({greatsword:{}}),maxHP:()=>600,maxMP:()=>300,hud(){},refreshMenus(){},save(){}};
 c.window=c;vm.createContext(c);
 for(const file of ['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','details']){
  const src=fs.readFileSync(path.join(root,'dist','gear',file+'.js'),'utf8');
  vm.runInContext(src,c,{filename:file+'.js'});
 }
 const ledger=vm.runInContext('StoryLedger',c);
 ledger.session(c.p,0);
 return {...c,ledger,ui:c.LeafItemDetails({el:element}),ctx:c};
}
const names={attackPct:'공격력',walkPct:'보행 속도',attackFlat:'고정 공격력',defense:'방어력'};
function assertCard(ui,data){
 const panel=ui.panel({...data,icon:null});
 const actual=rows(panel,'ll-stat-row').map(line=>line.children.slice(1).map(n=>n.text));
 const expected=[[data.base.label,'+'+data.base.value+data.base.unit]];
 for(const option of data.card.options){
  const [[key,n]]=Object.entries(option);
  if(key==='critChancePct'){
   expected.push(['치명타 확률','+'+n+'%'],['치명타 데미지','+'+({5:20,8:25,10:30})[n]+'%']);
  }else{
   assert(names[key],key);
   expected.push([names[key],'+'+n+(key.endsWith('Pct')?'%':'')]);
  }
 }
 assert.deepEqual(actual,expected);
}
for(const [part,name] of [['weapon','greatsword'],['shirt','shirt']]){
 test('legendary '+part+' shows every rolled line, including defense separately from base stats',()=>{
  const {ctx,p,MAPS,ledger,LeafFirstJob:F,LeafEquipment:E,ui}=scene();
  const pool=F.expeditionPool(p,5,4),index=pool.findIndex(i=>i.slot===part);
  assert(index>=0);
  vm.runInContext('Math.random=()=>.9999',ctx);
  const mob={finale:true,finaleBoss:true,paid:true,alive:false};
  let first=true;
  const [drop]=F.roll(p,0,MAPS[0],mob,()=>first?(first=false,0):(index+.5)/pool.length);
  assert.equal(drop.itemId,'trail_warrior_60_'+name);
  const row=ledger.collectGear(p,0,drop);
  assert.equal(E.gradeOf(row),5);assert.equal(row.options[4].defense,3);
  assert(F.equip(p,0,part,row.uid));
  const native=part==='shirt'?22:0;
  assert.equal(F.defenseBonus(p,0),native+3);
  assertCard(ui,F.detail(p,row));
 });
}
test('one to four options keep distinct percent and flat lines for every rank',()=>{
 const {p,ctx,ledger,LeafFirstJob:F,LeafEquipment:E,LeafOptions:O,ui}=scene();
 for(let grade=0;grade<4;grade++){
  const roll=O.gradeRates.expedition.slice(0,grade).reduce((sum,n)=>sum+n,0)/10000;
  vm.runInContext('Math.random=()=>'+roll,ctx);
  const drop=ledger.groundGear(p,0,'trail_warrior_60_greatsword');
  const row=ledger.collectGear(p,0,drop);
  assert.equal(E.gradeOf(row),grade+1);
  assert.equal(row.options.length,grade+1);
  assertCard(ui,F.detail(p,row));
 }
});
