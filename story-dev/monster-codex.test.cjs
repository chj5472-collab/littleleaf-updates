'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {setup}=require('./harvest-maps.test.cjs');
const {dimensions}=require('./check-map.cjs');
const read=f=>fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8');
function world(){
 const c=setup({Image:class{async decode(){}cloneNode(){return new this.constructor()}}});
 for(const id of 'farm hill wind mushroom crystal mistVale mapleDusk whisperWood darkSanctum cave'.split(' ')){
  c.Story.ids[id]=c.MAPS.length;c.MAPS.push({storyId:id,name:id,width:1800});
 }
 for(const file of ['gear/materials','gear/model','gear/ledger','gear/weapon-catalog','gear/first-job-data',
  'gear/first-job-drops','gear/shared-armor','gear/first-job','events/last-leaf','events/finale','gear/monster-codex']){
  vm.runInContext(read(file),c,{filename:file});
 }
 c.LeafFinale.install(c.MAPS,c.Story.ids);return c;
}
test('처치 수 100·300·500·1000에서만 다음 그림으로 바뀌고 현재 구간 기준으로 진행률을 표시한다',()=>{
 const c={};c.window=c;vm.runInNewContext(read('gear/monster-codex'),c);
 const {progress}=c.LeafMonsterCodex;
 const cuts=[0,100,300,500,1000],labels=['실루엣','희미한 윤곽','옅은 빛깔','선명한 모습','원화 완성'];
 for(const [i,n]of cuts.entries()){
  const next=cuts[i+1]??null;
  for(const k of [n,next?next-1:3401]){
   const stage=progress(k);
   assert.equal(stage.kills,k);assert.equal(stage.tier,i);assert.equal(stage.label,labels[i]);
   assert.equal(stage.left,next?next-k:0);assert.equal(stage.next,next);
   assert.equal(stage.fraction,next?(k-n)/(next-n):1);
  }
 }
 for(const invalid of [undefined,null,NaN,Infinity,-3,'1000',100.1])assert.equal(progress(invalid).kills,0);
});
test('모험가부터 원정 수호자까지 141종의 대기 자세는 모두 실제 이미지 안에 있고 열람은 수집 기록을 바꾸지 않는다',()=>{
 const c=world(),api=c.LeafRoads,art=c.LeafMonsterCodex,rows=api.monsterBook(),sizes=new Map();
 const legacy=c.p.story.monsterBook={version:1,entries:{'stonewind/old':{kills:1087},'opening/dewOtter':{seen:true,kills:678}}};
 const before=JSON.stringify(c.p.story);
 assert.equal(rows.length,141);assert.equal(new Set(rows.map(r=>r.id)).size,141);
 for(const row of rows){
  const sheet=api.portraitSheet(row);
  if(!sizes.has(sheet.src))sizes.set(sheet.src,dimensions(__dirname+'/dist/'+sheet.src));
  const [w,h]=sizes.get(sheet.src);
  assert(sheet.n>0&&sheet.fps>0&&sheet.src.endsWith('.webp'));
  for(let i=0;i<sheet.n;i++){
   const [x,y,width,height]=art.imageFrame(row,sheet,i);
   assert(x>=0&&y>=0&&width>0&&height>0&&x+width<=w&&y+height<=h,row.id+' frame '+i);
  }
  const info=api.fieldDetails(c.p,row);
  assert(info.notes&&Array.isArray(info.guide)&&Array.isArray(info.found),row.id);
  assert.equal(info.items.length,api.getFieldDrops(row).length,row.id);
 }
 assert.equal(art.progress(api.knowledge(c.p,'opening/dewOtter').kills).tier,3);
 assert.equal(c.p.story.monsterBook,legacy);
 assert.equal(JSON.stringify(c.p.story),before);
});
test('비동기 그림·검색·실시간 처치 단계 갱신과 열람 종료가 다른 슬롯이나 저장 기록에 영향을 주지 않는다',()=>{
 const c=world(),queue=[],frames=[];
 class Element{
  constructor(tag){this.tag=tag;this.children=[];this.style={};this.attrs={};this.dataset={};this.textContent=''}
  append(...nodes){this.children.push(...nodes)}
  replaceChildren(...nodes){this.children=nodes}
  setAttribute(k,v){this.attrs[k]=String(v)}
  contains(n){return this===n||this.children.some(v=>v.contains(n))}
  find(test){return test(this)?this:this.children.map(v=>v.find(test)).find(Boolean)}
  querySelector(tag){return this.find(n=>n.tag===tag)}
  get isConnected(){return root.contains(this)}
  getContext(){return {clearRect(){},drawImage(img){frames.push(img.path)}}}
 }
 const root=new Element('div');
 let tick,live=true;
 c.Image=class{set src(s){this.path=s;queue.push(()=>this.onload())}};
 c.document={createElement:tag=>new Element(tag)};
 c.setInterval=f=>{tick=f;return 1};c.clearInterval=()=>{tick=null};
 c.matchMedia=()=>({matches:true});
 const flush=()=>queue.splice(0).forEach(fn=>fn());
 const first='opening/grass_slime';
 const log=c.p.story.monsterBook={version:1,entries:{[first]:{kills:99}}};
 const original=JSON.stringify(log);
 const stop=c.LeafMonsterCodex.mount(root,c.p,()=>live);
 const find=cls=>root.find(n=>n.className===cls);
 assert.equal(find('mc-grid').children.length,57);
 assert.match(find('mc-goal').textContent,/다음 단계까지 1마리/);
 const input=find('mc-query');
 input.value='클로버';input.oninput();flush();
 assert.deepEqual(frames,['assets/story/ascent/cloverRabbit.webp','assets/story/ascent/cloverRabbit.webp']);
 assert.equal(JSON.stringify(log),original);
 input.value='farm';input.oninput();flush();
 assert.equal(find('mc-card').dataset.id,first);
 log.entries[first].kills=100;tick();
 assert.match(find('mc-goal').textContent,/다음 단계까지 200마리/);
 assert.equal(find('mc-rank').textContent,'희미한 윤곽');
 const count=frames.length;live=false;flush();
 assert.equal(frames.length,count);tick();assert.equal(tick,null);
 stop();assert.equal(log.entries[first].kills,100);
});
