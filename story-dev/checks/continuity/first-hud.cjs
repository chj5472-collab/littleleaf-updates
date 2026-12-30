'use strict';
// From story-dev. The game journal and HUD are real, the DOM, choice playback and JSON reload are simulated.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
const read=file=>fs.readFileSync(process.cwd()+'/'+file+'.js','utf8'),{world}=require(process.cwd()+'/second-sim.cjs');
const careers={warrior:'paladin',mage:'druid',archer:'heavyArcher',fighter:'qigong'};
function start(job,dev){
 const c=world(job),{p,MAPS,Story}=c,j=p.story.journal;
 const noop=()=>{};
 Object.assign(c,{LeafChapter:{log:()=>[],total:60},LeafEpisodes:{},StoryTrial:{active:()=>false},keys:new Set(),save:()=>true,action:null,bindings:{left:'ArrowLeft',right:'ArrowRight'},currentWeapons:()=>({swordShield:{}}),SKILLS:{},JOB_SKILLS:{},skillBudget:()=>0,initJobState:noop,jobSkillIds:()=>[],isBreaker:()=>false,initializeStats:noop,initializeSeasonCrownState:noop,restoreCharacterQuickbar:noop,LeafWindhaven:{list:()=>[]},resetCardTempo:noop,jobCooldowns:{},jobEvents:[],jobFX:[],guardTime:0,selectedJob:null,skillTab:null});
 Object.assign(c.Story,{current:()=>null,stages:[],control:()=> 'SPACE'});
 c.JOBS=Object.fromEntries(Object.entries(careers).map(([j,k])=>[j,{advancements:{[k]:{name:k}},skills:[]}]));
 for(const file of [...['model','ledger','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','forge','first-workshop','materials','expedition-shop'].map(s=>'gear/'+s),'events/life','events/guild','events/last-leaf','events/passage-story','events/passage','events/finale','events/quest-log']){
  vm.runInContext(read('dist/'+file),c,{filename:file});
 }
 vm.runInContext(read('lab').split('// Development journal')[0],c);
 c.LeafFinale.install(c.MAPS,Story.ids);
 c.loadMap=i=>{c.p.map=i;c.p.story.place=c.MAPS[i].storyId;if(c.MAPS[i].finale)c.LeafFinale.enter()};
 Object.assign(p,{gear:{version:1,inventory:[],collection:[]},coins:1,xp:0});Object.assign(j,{entries:{},pins:[],muted:[],pilgrimage:{}});
 if(dev){
  p.job=null;p.level=1;
  assert(c.LeafCareerLab.second(careers[job],30))
 }else{
  for(const k of c.LeafJobChapters.paths[job])j.pilgrimage[k]={step:13,count:0,seen:[]};
  Object.assign(p,{job,secondJob:careers[job],level:30,hp:200});assert(c.LeafFinale.begin())
 }
 return c;
}
function dom(c){
 const registry={};
 const mk=()=>({
   dataset:{},hidden:false,open:false,children:[],firstElementChild:{},textContent:'',
   get childElementCount(){return this.children.length+(this.content?1:0)},
   get innerHTML(){return this.content||''},set innerHTML(s){this.content=s;this.children=[]},
   setAttribute(){},before(){},append(o){this.children.push(o);registry[o.id]=o},prepend(o){this.children.unshift(o)},replaceChildren(...nodes){this.content='';this.children=nodes},
   querySelector(id){return registry[id]??=mk()},
   classList:{data:new Set(),toggle(k,v){if(v)this.data.add(k);else this.data.delete(k)},contains(k){return this.data.has(k)},remove(k){this.data.delete(k)}}
 });
 c.document={body:mk(),createElement:mk};c.$=id=>registry[id]??=mk();
 c.closeMenu=()=>{};c.addEventListener=()=>{};c.setInterval=()=>{};c.keyName=()=>'Q';c.Story.finished=()=>true;c.Story.shopAt=()=>null;
 c.LeafEpisodes.begin=()=>null;
 c.LeafFinale.board();
 vm.runInContext(read('dist/gear/journal'),c,{filename:'journal.js'});
 return (verbose=false)=>{
  c.LeafFinale.board();c.LeafQuestUI.refresh(true);c.LeafQuestUI.refresh(false);
  const b=registry.questPanel,h=registry.jrhud;
  assert(!b.hidden&&b.open&&b.classList.contains('jr-live'));
  assert(h.innerHTML.includes('data-id="lastleaf:0"'));assert(h.innerHTML.includes('대장간 보급품 · 전갈 읽기')||h.innerHTML.includes('data-id="lastleaf:post:0"'));
  if(c.p.story.life?.blueprint){
   assert(h.children.length===1);assert(h.children[0].dataset.blueprint===c.p.story.life.blueprint.key);
  }
  if(verbose)console.log((h.children.map(o=>o.innerHTML)+' '+h.innerHTML).replace(/<[^>]+>/g,' ').replace(/\s+/g,' '));
 };
}
(async()=>{
for(const [job,paths] of Object.entries({warrior:['darkKnight','bladeDancer','paladin'],mage:['druid','elementalMaster','scholar','yokai'],archer:['shadowArcher','heavyArcher','mechanic'],fighter:['qigong','wildcard','breaker']}))for(const second of paths)for(const dev of [false,true]){
 careers[job]=second;
 const c=start(job,dev),view=dom(c);
 const reload=()=>{c.p=JSON.parse(JSON.stringify(c.p));c.LeafFinale.restore();c.LeafFinale.enter();view()};
 view();reload();
 c.p.x=400;assert.equal(c.LeafExpeditionShop.counter().expedition,'smith');assert(c.LeafLife.track(c.p,0,4,'forgeHigh'));view(job==='warrior'&&!dev);reload();
 c.p.x=650;assert(c.LeafFinale.talk());await new Promise(r=>setImmediate(r));
 assert.equal(c.p.story.journal.finale.books[0].step,1);
 view(job==='warrior'&&!dev);reload();
 c.p.x=850;assert(c.LeafFinale.talk());await new Promise(r=>setImmediate(r));
 assert(c.p.story.journal.finale.books[0].seals);view();reload();
 c.p.level=31;c.p.x=400;
 const plan=c.LeafLife.smithPlan(c.p,4);
 assert(c.LeafLife.track(c.p,0,4,plan.pick.key));view();reload();
 c.loadMap(c.Story.ids.finale_0_1);view(job==='warrior'&&!dev);reload();
 console.log(job,second,dev?'F8':'ordinary','pass')
}
})();
