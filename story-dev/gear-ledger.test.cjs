'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
function setup(){
 const c=vm.createContext({});c.window=c;
 for(const name of ['model','ledger'])vm.runInContext(read('dist/gear/'+name+'.js'),c);
 const E=c.LeafEquipment,ledger=vm.runInContext('StoryLedger',c);
 const m=E.create({trial:false,coins:51});
 for(const id of E.itemIds)assert(m.equip(m.receive(id).uid));
 return {c,m,ledger,E};
}
test('non-trial preview adds the collection once and excludes worn stats after advancement',()=>{
 const {ledger,m}=setup(),p=m.p,snapshot=JSON.stringify(p);
 const stats=()=>{const b=ledger.inspect(p,0);return [b.attackFlat,b.attackPct,b.walkPct,b.book]};
 assert.deepEqual(stats(),[6,3,1,2]);
 assert.match(ledger.report(p,0,JSON.parse(snapshot)),/저장본 일치/);
 assert.equal(JSON.stringify(p),snapshot);
 p.job='mage';assert.deepEqual(stats(),[0,2,0,2]);
 p.job=null;p.gear.inventory=[];assert.deepEqual(stats(),[0,2,0,2]);
});
test('empty and unsupported saves retain their data and pending equipment stays unavailable',()=>{
 const {ledger,m}=setup();
 for(const gear of [undefined,{version:2,inventory:[]},{version:1,inventory:[{uid:'x',itemId:'future'}]}]){
  const p={gear};ledger.restore(p);assert.equal(p.gear,gear);assert.equal(ledger.inspect(p,0),null);
 }
 const gear=m.p.gear;
 gear.inventory.find(x=>x.uid===gear.equipped.blade).pending=true;
 gear.claimed['story.knife']=true;
 ledger.restore(m.p);const b=ledger.inspect(m.p,1);
 assert.equal(b.pending,1);assert.equal(b.attackFlat,0);assert.equal(b.knife,true);
 assert.equal(m.p.gear.equipped.blade,null);
});
test('patched save and restore keep character slots, story, coins and job gear separate',()=>{
 const {c,m,ledger}=setup(),data=new Map();
 Object.assign(c,{SAVE:'test',GROUND:574,bindings:{},kingFight:null,DEFAULT_PLAYER:{},DEFAULT_CUSTOM:{},
  activeCharacterSlot:0,characterCreated:true,custom:{gender:'female'},p:m.p,
  localStorage:{setItem:(k,v)=>data.set(k,v),getItem:k=>data.get(k)}});
 let src=read('../overlay/dist/game.js');
 for(const [file,a,b] of JSON.parse(read('rules.json')))if(file==='game.js'){
  assert.equal(src.split(a).length,2);src=src.replace(a,()=>b);
 }
 const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>=0&&j>i);return src.slice(i,j)};
 vm.runInContext(cut('function characterSlotKey','function deleteCharacterSlot')+
  cut('function restoreCharacterSlot','restoreCharacterSlot(0,true)')+
  cut('function save(){','function round('),c);
 assert.match(src,/Story\.restore\(\); StoryLedger\.restore\(p\)/);
 c.p.story={history:{knife:{xp:5,coins:15}}};c.p.equipment={weapon:'bow'};c.p.gear.claimed['story.knife']=true;
 c.save();c.restoreCharacterSlot(1);ledger.restore(c.p);assert.equal(c.p.gear,undefined);
 c.characterCreated=true;c.p.coins=9;c.save();
 c.restoreCharacterSlot(0);ledger.restore(c.p);
 assert.equal(c.p.coins,51);assert.equal(c.p.equipment.weapon,'bow');assert(c.p.gear.claimed['story.knife']);
 assert.equal(c.p.story.history.knife.coins,15);assert.equal(ledger.inspect(c.p,0).registered,14);
 assert.equal(ledger.inspect(c.p,0).attackFlat,6);
 c.restoreCharacterSlot(1);assert.equal(c.p.gear,undefined);assert.equal(c.p.coins,9);
 c.activeCharacterSlot=null;const prior=JSON.stringify([...data]);c.p.coins=1234;c.save();assert.equal(JSON.stringify([...data]),prior);
});
