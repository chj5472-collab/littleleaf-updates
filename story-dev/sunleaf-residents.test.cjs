'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
function game(){
 const c={p:{skills:{rock:0},coins:100,level:3,x:0,y:574,hp:50,mp:25,potions:1},MAPS:[],GROUND:574,WORLD:2050,H:720,JOB_GATE:100,ElinaHome:{},ElinaYard:{scene:['homeYard','yard',0,2000],id:'homeYard',door:{to:'home',x:1756}},StoryField:{shopFor(id){return id==='village'?{target:'duncan',x:922}:null},shopAt(){return null},monsterId(){}},mobs:[],msg(){},hud(){},save(){},maxHP:()=>100,maxMP:()=>100,activeCharacterSlot:0,started:true,menuOpen:false,StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false},StoryTrial:{active:()=>false}};
 c.window=c;vm.runInNewContext(read('story.js')+';window.Story=Story',c);
 c.Story.register(c.MAPS);c.p.map=c.Story.ids.village;
 vm.runInNewContext(read('dist/events/consumables.js'),c);
 return c;
}
test('four residents and shop counters stay fixed across quests, regardless of receipts',()=>{
 const c=game(),s=c.Story,expected='베론:448,던컨:922,미아:1548,엘리나:1768';
 for(const [id,x] of [['meal',1768],['heal',1548],['knife',922],['flower',null]]){
  for(const history of [{},{heal:{xp:1,coins:1}}]){
   c.p.story={id,status:'ready',history};
   assert.equal(s.villageResidents().map(r=>r.npcName+':'+r.x).join(','),expected);
   assert.equal(s.marker(),x);
   assert.equal(s.shopAt(448,574),null);assert.equal(s.shopAt(922,574).target,'duncan');
   assert.equal(s.shopAt(1548,574).target,'mia');assert.equal(s.shopAt(1548,490),null);
  }
 }
 c.p.story={id:'knife',status:'ready',tradeLesson:true};
 assert.equal(s.shopAt(922-134,574).target,'duncan');
 c.p.map=s.ids.fire;assert.equal(s.villageResidents().length,0);assert.equal(s.shopAt(1548,574),null);
 c.p.map=s.ids.ruins;assert.equal(s.villageResidents().length,0);
});
test('Mia alone has village consumables; purchases save in existing character ledger',()=>{
 const c=game(),api=c.LeafConsumables;c.p.story={id:'knife',status:'ready'};
 for(const x of [448,922,1306,1768]){
  c.p.x=x;assert.equal(api.snapshot().shop,null);assert.equal(api.buy('small_hp_potion',2,0).ok,false);
 }
 c.p.x=1548;assert.equal(api.snapshot().shop,'sunleaf');
 assert.equal(api.buy('small_hp_potion',2,0).ok,true);
 assert.equal(api.snapshot().counts.small_hp_potion,2);assert.equal(c.p.coins,90);
 assert.equal(api.use('small_hp_potion',0).ok,true);assert.equal(c.p.hp,100);
 assert.equal(api.snapshot().counts.small_hp_potion,1);
 c.p.x=922;assert.equal(api.sell('small_hp_potion',1,0).ok,false);
});
test('actual shop availability preserves quest dialogue priority and redirects trade lesson',()=>{
 const c=game(),code=read('dist/gear/live.js');
 const begin=code.indexOf(' const windShop='),end=code.indexOf(' const dialog=',begin);
 c.LeafSupplyUI={};vm.runInNewContext(code.slice(begin,end)+'\nwindow.available=available;window.supplyOnly=supplyOnly;',c);
 c.p.story={id:'heal',status:'ready'};c.p.x=1548;assert.equal(c.available(),null);
 c.p.x=922;assert.equal(c.available().target,'duncan');
 c.p.story={id:'knife',status:'ready',tradeLesson:true};c.p.x=922;assert.equal(c.available().target,'duncan');
 delete c.p.story.tradeLesson;assert.equal(c.available(),null);
 c.p.x=1548;assert.equal(c.available().target,'mia');assert.equal(c.supplyOnly('mia'),true);
 c.p.x=448;assert.equal(c.available(),null);
});
test('consumable UI is registered after consumable API and gear live host',()=>{
 const rules=JSON.parse(read('rules.json')),html=rules.filter(r=>r[0]==='index.html').map(r=>r[2]).join('');
 assert.ok(html.includes('gear/supplies.css'));
 const supply=rules.find(r=>r[2].includes('gear/supplies.js'));
 assert.ok(supply[2].indexOf('gear/live.js')<supply[2].indexOf('gear/supplies.js'));
 // API is placed immediately after story.js in the game boot, before gear/live.js.
 assert.ok(rules.some(r=>r[1]==='<script src="events/quest-log.js"></script>'&&r[2].includes('events/consumables.js')));
});
