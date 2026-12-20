'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
function game(){
 const c={p:{skills:{rock:0},coins:100,level:3,x:0,y:574,hp:50,mp:25,potions:1},MAPS:[],GROUND:574,WORLD:3075,H:720,JOB_GATE:100,ElinaHome:{},ElinaYard:{scene:['homeYard','yard',0,2000],id:'homeYard',door:{to:'home',x:1756}},StoryField:{shopFor(id){return id==='village'?{target:'duncan',x:1682}:null},shopAt(){return null},monsterId(){}},mobs:[],msg(){},hud(){},save(){},maxHP:()=>100,maxMP:()=>100,activeCharacterSlot:0,started:true,menuOpen:false,StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false},StoryTrial:{active:()=>false}};
 c.window=c;vm.runInNewContext(read('story.js')+';window.Story=Story',c);
 c.Story.register(c.MAPS);c.p.map=c.Story.ids.village;
 vm.runInNewContext(read('dist/events/consumables.js'),c);
 return c;
}
test('fixed residents stay in place; Elina leaves after treatment regardless of receipts',()=>{
 const c=game(),s=c.Story,expected='베론:1060,던컨:1682,미아:2573,엘리나:320';
 for(const [id,x] of [['meal',320],['heal',2573],['miaMana',2573],['knife',1682],['veronTrade',1682],['flower',null]]){
  for(const history of [{},{heal:{xp:1,coins:1}}]){
   c.p.story={id,status:'ready',history};
   assert.equal(s.villageResidents().map(r=>r.npcName+':'+r.x).join(','),id==='meal'?expected.replace('베론:1060,',''):id==='heal'?expected:expected.replace(',엘리나:320',''));
   assert.equal(s.marker(),x);
   assert.equal(s.shopAt(1060,574),null);assert.equal(s.shopAt(1682,574).target,'duncan');
   assert.equal(s.shopAt(2573,574).target,'mia');assert.equal(s.shopAt(2573,490),null);
  }
 }
 c.p.story={id:'veronTrade',status:'active',count:0};
 assert.equal(s.shopAt(1682-134,574).target,'duncan');
 c.p.map=s.ids.fire;assert.equal(s.villageResidents().length,0);assert.equal(s.shopAt(2573,574),null);
 c.p.map=s.ids.ruins;assert.equal(s.villageResidents().length,0);
});
test('Mia alone has village consumables; purchases save in existing character ledger',()=>{
 const c=game(),api=c.LeafConsumables;c.p.story={id:'knife',status:'ready'};
 for(const x of [1060,1682,2237,320]){
  c.p.x=x;assert.equal(api.snapshot().shop,null);assert.equal(api.buy('small_hp_potion',2,0).ok,false);
 }
 c.p.x=2573;assert.equal(api.snapshot().shop,'sunleaf');
 assert.equal(api.buy('small_hp_potion',2,0).ok,true);
 assert.equal(api.snapshot().counts.small_hp_potion,2);assert.equal(c.p.coins,90);
 assert.equal(api.use('small_hp_potion',0).ok,true);assert.equal(c.p.hp,100);
 assert.equal(api.snapshot().counts.small_hp_potion,1);
 c.p.x=1682;assert.equal(api.sell('small_hp_potion',1,0).ok,false);
});
test('actual shop availability preserves quest dialogue priority and redirects trade lesson',()=>{
 const c=game(),code=read('dist/gear/live.js');
 const begin=code.indexOf(' const windShop='),end=code.indexOf(' const dialog=',begin);
 c.LeafSupplyUI={};vm.runInNewContext(code.slice(begin,end)+'\nwindow.available=available;window.supplyOnly=supplyOnly;',c);
 c.p.story={id:'heal',status:'ready'};c.p.x=2573;assert.equal(c.available(),null);
 c.p.story={id:'miaMana',status:'ready',count:0};assert.equal(c.available(),null);
 c.p.story.status='active';assert.equal(c.available().target,'mia');
 c.p.story.count=2;assert.equal(c.available(),null);
 c.p.x=1682;assert.equal(c.available().target,'duncan');
 c.p.story={id:'veronTrade',status:'active',count:0};c.p.x=1682;assert.equal(c.available().target,'duncan');
 c.p.story.count=1;assert.equal(c.available().target,'duncan');
 c.p.story.count=2;assert.equal(c.available(),null); // Equip the purchased hat.
 c.p.story.count=3;assert.equal(c.available(),null);
 c.p.x=2573;assert.equal(c.available().target,'mia');assert.equal(c.supplyOnly('mia'),true);
 c.p.x=1060;assert.equal(c.available(),null);
});
test('consumable UI is registered after consumable API and gear live host',()=>{
 const rules=JSON.parse(read('rules.json')),html=rules.filter(r=>r[0]==='index.html').map(r=>r[2]).join('');
 assert.ok(html.includes('gear/supplies.css'));
 const supply=rules.find(r=>r[2].includes('gear/supplies.js'));
 assert.ok(supply[2].indexOf('gear/live.js')<supply[2].indexOf('gear/supplies.js'));
 // API is placed immediately after story.js in the game boot, before gear/live.js.
 assert.ok(rules.some(r=>r[1]==='<script src="events/quest-log.js"></script>'&&r[2].includes('events/consumables.js')));
});

test('Elina remains until the heal report finishes, then waits in the flower grove',()=>{
 const c=game(),s=c.Story,hasElina=()=>s.villageResidents().some(r=>r.npcName==='엘리나');
 c.xpToNextLevel=()=>100;c.gainXP=()=>{};c.bindings={talk:'Space'};c.keyName=k=>k;
 let cue;c.StoryActors={tick(){cue=c.p.story.actorCue}};
 c.p.story={id:'heal',status:'active',count:1,items:[],history:{}};
 c.StoryDialogue.open=(q,mode,finish)=>{assert.equal(q.id,'heal');assert.equal(mode,'report');c.finish=finish};
 s.converse();assert.equal(hasElina(),true);
 // Closing/cancelling without the completion callback leaves the resident intact.
 s.converse();assert.equal(hasElina(),true);c.finish();
 assert.equal(c.p.story.id,'miaMana');assert.equal(hasElina(),false);assert.equal(cue,'elinaExit');assert.equal(c.p.story.actorFrom,320);
 // Reloading or jumping back observes the selected story stage, not payout receipts.
 c.p.story=JSON.parse(JSON.stringify(c.p.story));assert.equal(hasElina(),false);
 c.p.story.id='flower';c.p.story.status='ready';c.p.map=s.ids.flowers;
 assert.ok(Number.isFinite(s.marker()));assert.equal(s.current().npc,'엘리나');
 c.p.map=s.ids.village;assert.equal(hasElina(),false);
 c.p.story.id='heal';assert.equal(hasElina(),true);
 assert.match(read('dist/dialogue/dialogue.js'),/미아한테 물약 쓰는 법을 마저 배우고 대장간에 들르렴\."[,\s]+"~나는 별꽃을 좀 따러 숲에 먼저 가 볼까 한다/);
});

test('Sunleaf width, distinct fixed portals and return coordinates persist through every opening quest',()=>{
 const c=game(),s=c.Story,ids=s.ids;
 c.loadMap=(i)=>{c.p.map=i;c.WORLD=c.MAPS[i].width;c.p.x=220};
 c.cam=0;c.cameraForPlayer=()=>Math.max(0,c.p.x-640);
 assert.equal(c.MAPS[ids.village].width,3075);
 assert.equal(c.MAPS[ids.village].spring.x,2237);
 for(const id of ['meal','farm','grass','fruit','stone','heal','miaMana','knife','veronTrade','flower','alarm']){
  c.p.story={id,status:'active',count:1,history:{}};
  c.p.map=ids.village;c.WORLD=3075;
  const links=s.localPortals();
  assert.equal(links.map(e=>e.to+':'+e.x).join(','),'hill:650,flowers:2035,farm:2925');
  for(const e of links){
   c.p.x=e.x;c.p.y=574;
   assert.equal(s.useLocalPortal(),true);
   assert.equal(c.p.map,ids[e.to]);assert.equal(c.p.x,220);
   assert.equal(c.p.story.count,1);assert.equal(c.p.story.id,id);
   assert.equal(s.localPortals()[0].to,'village');
   c.p.x=150;assert.equal(s.useLocalPortal(),true);
   assert.equal(c.p.map,ids.village);
   assert.ok(Math.abs(c.p.x-e.x)<140);
   assert.equal(c.p.story.count,1);
  }
 }
 c.p.story={id:'fruit',status:'ready'};c.p.map=ids.farm;
 assert.equal(s.exit(),ids.village);assert.equal(s.portalX(),150);
 c.p.map=ids.village;assert.equal(s.exit(),ids.hill);assert.equal(s.portalX(),650);
 c.p.story={id:'flower',status:'active',count:2};c.p.map=ids.flowers;
 assert.equal(s.exit(),undefined);assert.equal(s.localPortals()[0].to,'village');
 c.p.x=150;c.p.y=475;assert.equal(s.useLocalPortal(),false);
 c.p.y=574;c.p.story.id='farewell';assert.equal(s.localPortals()[0].to,'fire');
 assert.equal(s.useLocalPortal(),true);assert.equal(c.p.map,ids.fire);
 assert.equal(c.p.x,2105);
 for(const id of [ids.fire,ids.ruins]){
  assert.equal(c.MAPS[id].width,c.MAPS[ids.village].width);
  assert.equal(c.MAPS[id].spring.x,c.MAPS[ids.village].spring.x);
  assert.equal(c.MAPS[id].spring.dry,true);
 }
 const rules=JSON.parse(read('rules.json'));
 assert.ok(rules.some(r=>r[2].includes('Story.localPortals().length)return Story.useLocalPortal()')));
 assert.ok(rules.some(r=>r[2].includes('Story.localPortals().map(e=>e.x)')));
});
test('Sunleaf shop, spring, and portal layout matches west-to-east order',()=>{
 const c=game(),s=c.Story;c.p.story={id:'heal',status:'ready'};
 assert.deepEqual([...s.villageResidents().map(r=>r.x)].sort((a,b)=>a-b),[320,1060,1682,2573]);
 assert.deepEqual([...s.localPortals()].map(e=>e.x),[650,2035,2925]);
 const all=[320,650,1060,1682,2035,c.MAPS[s.ids.village].spring.x,2573,2925];
 assert.ok(all.every((x,i)=>!i||all[i-1]<x));
});
