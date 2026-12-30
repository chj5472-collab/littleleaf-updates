'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,'dist/events/'+name+'.js'),'utf8');
class Element{
 constructor(tag){
  this.tag=tag;this.dataset={};this.children=[];this.nodes={};this.textContent='';this.attrs={};
  this.classList=new Set();this.classList.remove=this.classList.delete.bind(this.classList);
  this.selectedIndex=0;this.scrollTop=0;
 }
 setAttribute(k,v){this.attrs[k]=v}
 getAttribute(k){return this.attrs[k]}
 append(...nodes){for(const n of nodes){this.children.push(n);n.parent=this}}
 before(n){this.parent.append(n)}
 replaceChildren(...nodes){this.children=[];this.append(...nodes)}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(n=>n!==this)}
 querySelector(k){
  if(k==='header strong')k='strong';
  if(k==='header progress')k='progress';
  if(k==='.lm-bar select')k='select';
  if(!this.nodes[k]){
   const n=this.nodes[k]=new Element(k);
   this.append(n);
  }
  return this.nodes[k];
 }
 close(){this.open=false}
 focus(){this.focused=true}
 getContext(){return {clearRect(){},save(){},restore(){},translate(){}}}
 click(){assert(!this.disabled);this.onclick?.()}
 all(){return [this,...this.children.flatMap(n=>n.all())]}
 find(name){return this.all().filter(n=>n.className===name)}
 get text(){return this.all().map(n=>n.textContent).join(' ')}
}
const done=(step=6)=>({step,passage:{v:1,room:3,wave:3,status:'done',seen:true}});
const hero=books=>({hp:111,coins:125,level:55,job:'fighter',story:{journal:{finale:{books}}}});
function setup(books){
 const h=hero(books),painted=[],listened=new Set(),body=new Element('body'),nodes={};
 const art={complete:false,addEventListener(k,f){listened.add(f)},removeEventListener(k,f){listened.delete(f)}};
 const fail=()=>assert.fail('Viewing memories must never start an event, alter rewards or write saves');
 const off=()=>false;
 const c={p:h,activeCharacterSlot:2,bindings:{},started:true,characterCreated:true,capturing:null,menuOpen:null,
  Story:{paused:false},StoryEvents:{active:off,play:fail},StoryDialogue:{active:off},save:fail,
  document:{createElement:t=>new Element(t),body,querySelector:()=>null},
  $:id=>nodes[id]??=new Element(id),addEventListener(){},LeafWindows:{show(n,close){n.open=true;c.exit=close}},
  LeafAchievements:{defs:[],eligible:(owner,i)=>c.p===owner&&c.activeCharacterSlot===i,
   read:()=>[],claim:fail,choose:fail},LeafQuestUI:{isOpen:()=>true}};
 c.window=c;vm.createContext(c);
 for(const file of ['last-leaf','passage-story','gallery','medals'])vm.runInContext(source(file),c,{filename:file});
 c.LeafPassageStory={...c.LeafPassageStory,steps:fail,images:()=>[art],paint:(_,i)=>painted.push('scene'+i)};
 c.LeafPassageProps={images:()=>[art],draw:(_,i)=>painted.push('item'+i)};
 const book=body.children.find(n=>n.id==='leaf-medals'),one=name=>book.find(name)[0];
 book.querySelector('header h2').textContent='모험 업적';
 book.querySelector('header button').setAttribute('aria-label','업적 닫기');
 book.querySelector('progress').setAttribute('aria-label','전체 달성도');
 return {c,h,book,one,painted,listened,open:()=>c.LeafMedals.toggle(),enter:()=>one('lpg-enter').click()};
}
test('gallery · a malformed, skipped, unfinished or unversioned record never opens a page',()=>{
 const wrong=[{v:2},{v:undefined},{v:'1'},{wave:2},{wave:'3'},{status:'skip'},{status:'open'},{seen:false},{room:1}];
 for(const data of [undefined,null,{},[],[undefined],wrong.map(x=>({step:6,passage:{...done().passage,...x}})),
   wrong.slice(5).map(x=>({step:6,passage:{...done().passage,...x}}))]){
  const {open,one,c,painted}=setup(data);
  c.LeafPassageStory.chapters=new Proxy([], {get(){throw Error('read locked chapter')}});
  open();assert(!one('lpg-enter'));assert.deepEqual(painted,[]);
 }
 const {open,one,c}=setup([done(),done()]);
 c.LeafPassageStory.chapters=[undefined,{title:'Incomplete'}];
 open();assert(!one('lpg-enter'));
});
test('gallery · only one of six objects known, earlier report text and future scenes stay private',()=>{
 const books=[done(3),undefined,done(),done()];books[2].passage.status='skip';books[3].passage.v=0;
 const {open,enter,c,painted,book,one}=setup(books);
 const d=c.LeafPassageStory.chapters[0];
 Object.defineProperty(d,'report',{get(){throw Error('premature report')}});
 for(let i=1;i<6;i++)Object.defineProperty(c.LeafPassageStory.chapters,i,{get(){throw Error('premature title')}});
 open();assert.match(one('lpg-enter').textContent,/1\/6/);enter();
 assert.equal(book.find('lpg-pick').length,1);assert.equal(book.find('lpg-locked').length,5);
 assert.deepEqual(painted,['item0']);
 one('lpg-pick').click();assert.equal(one('lpg-select').children.length,6);
 for(let i=0;i<6;i++)one('lpg-turn').children[2].click();
 assert(one('lpg-shelf'));assert.deepEqual(painted,['item0','scene0','item0']);
});
test('gallery · six props and every dialogue line including reports come from the real chapters',()=>{
 const {open,enter,c,painted,book,one,h}=setup(Array.from({length:6},()=>done()));
 const prior=JSON.stringify(h);
 open();enter();
 for(let i=0;i<6;i++){
  const d=c.LeafPassageStory.chapters[i],pick=book.find('lpg-pick')[i];
  assert.ok(pick.text.includes(d.title));pick.click();assert.equal(painted.at(-1),'scene'+i);
  for(const key of ['brief','room1','room2','room3','before','after','report']){
   const data=c.LastLeaf.lines(d[key]),lines=one('lpg-lines').children;
   assert.equal(lines.length,data.length);
   data.forEach((row,n)=>{
    assert.equal(lines[n].children[0].textContent,row.speaker);
    assert.equal(lines[n].children[1].textContent,row.line);
   });
   one('lpg-turn').children[2].click();
  }
  assert(book.find('lpg-pick')[i].focused);
 }
 assert.equal(JSON.stringify(h),prior);
});
test('gallery · page select, previous, list and back preserve medal state and dispose pending art',()=>{
 const {open,enter,one,book,listened,painted}=setup([done()]);
 open();
 const filter=book.querySelector('select'),list=book.querySelector('section'),header=book.querySelector('header h2');
 filter.selectedIndex=2;list.scrollTop=185;enter();
 const stale=one('lpg-pick');stale.click();
 const jump=one('lpg-select');jump.selectedIndex=4;jump.onchange();one('lpg-turn').children[0].click();
 assert.equal(jump.selectedIndex,3);
 const pending=[...listened];assert.ok(pending.length);
 one('lpg-return').click();one('lpg-return').click();
 assert.equal(listened.size,0);assert.equal(header.textContent,'모험 업적');
 assert.equal(list.scrollTop,185);assert.equal(filter.selectedIndex,2);assert(one('lpg-enter').focused);
 const n=painted.length;stale.click();for(const draw of pending)draw();
 assert.equal(painted.length,n);assert(!one('lpg-pages'));
});
test('gallery · closing the window or losing its slot drops old callbacks, even on reopen',()=>{
 const {c,open,enter,one,book,listened,painted}=setup([done()]);
 open();enter();one('lpg-pick').click();
 const stale=one('lpg-turn').children[2],pending=[...listened],n=painted.length;
 c.activeCharacterSlot=1;c.p=hero([]);c.LeafMedals.check();
 assert(!book.open);assert(!one('lpg-enter'));assert(!one('lpg-pages'));assert.equal(listened.size,0);
 open();assert(!one('lpg-enter'));
 stale.click();for(const draw of pending)draw();
 assert.equal(painted.length,n);assert(!one('lpg-lines'));
 c.exit();c.p=hero([done()]);open();enter();one('lpg-pick').click();c.exit();
 assert(!book.open);assert(!one('lpg-enter'));assert.equal(listened.size,0);
});

function oathReader(job,secondJob,books){
 const api=setup(books),{c,h}=api;
 Object.assign(h,{job,secondJob,level:secondJob?41:12});
 c.custom={name:'해솔'};
 for(const name of ['job-chapters','first-oath','../maps/roads30'])
  vm.runInContext(source(name),c,{filename:name});
 return api;
}
const oathJobs={mage:['elementalMaster','druid','scholar','yokai'],archer:['shadowArcher','heavyArcher','mechanic'],
 fighter:['qigong','wildcard','breaker']};
for(const [job,promotions] of Object.entries(oathJobs)){
 test(job+' · the first vow opens before expeditions and remains readable on older promoted slots',()=>{
  for(const secondJob of [null,...promotions]){
   const {c,h,one,open,book}=oathReader(job,secondJob);
   if(!secondJob)h.story.journal.firstOath={job,stage:7};
   else assert(!h.story.journal.firstOath);
   delete h.story.journal.finale;
   c.LeafPassageProps=undefined;
   const prior=JSON.stringify(h),record=c.LeafFirstOath.memory(h);
   assert.equal(record.pages.length,4);
   open();assert(!one('lpg-enter'));one('lpg-oath').click();
   assert.equal(book.querySelector('header h2').textContent,'첫 맹세');
   assert.equal(one('lpg-select').children.length,4);
   record.pages.forEach((scene,i)=>{
    assert.equal(one('lpg-place').textContent,scene.place);
    assert.equal(one('lpg-caption').textContent,scene.caption);
    assert.equal(one('lpg-select').selectedIndex,i);
    assert.equal(book.querySelector('progress').value,i+1);
    const image=one('lpg-frame').getAttribute('style'),face=one('lpg-face').getAttribute('style');
    assert(image.includes(i<2?'story/landings/'+job+'.webp':'job-rooms/'+job+'-background.webp'));
    assert.equal(!!one('lpg-civic'),i===1);
    assert(face.includes(c.LeafRoads.dialogueBust(scene.lines[0].speaker).url));
    const rows=one('lpg-lines').children;
    assert.equal(rows.length,scene.lines.length);
    scene.lines.forEach(({speaker,line},k)=>{
     assert.equal(rows[k].children[0].textContent,speaker);
     assert.equal(rows[k].children[1].textContent,line);
    });
    one('lpg-turn').children[2].click();
   });
   assert(!one('lpg-pages'));assert(one('lpg-oath').focused);
   assert.equal(JSON.stringify(h),prior);assert(!c.Story.paused);
  }
 });
}
test('first vow · absent or broken source never exposes a partial transcript or hides a recovered object',()=>{
 for(const job of [null,'warrior','adventurer']){
  const {one,open}=oathReader(job,null,[done()]);
  open();assert(!one('lpg-oath'));assert(one('lpg-enter'));
 }
 const {c,open,one}=oathReader('mage',null,[done()]);
 c.LeafFirstOath={memory:()=>({title:'비어 있는 페이지',job:'mage',pages:[{},null]})};
 open();assert(!one('lpg-oath'));assert(one('lpg-enter'));
});
test('first vow · reader, item shelf and medal filters stay independent, stale controls cannot cross slots',()=>{
 const {c,h,open,enter,one,book}=oathReader('mage',null,[done()]);
 const prior=JSON.stringify(h);
 open();
 const header=book.querySelector('header h2'),status=book.querySelector('select'),section=book.querySelector('section');
 status.selectedIndex=3;section.scrollTop=134;
 const oldTitle=header.textContent,oldMax=book.querySelector('progress').max;
 one('lpg-oath').click();
 const jump=one('lpg-select');jump.selectedIndex=3;jump.onchange();one('lpg-turn').children[0].click();
 assert.equal(jump.selectedIndex,2);one('lpg-return').click();
 assert.equal(status.selectedIndex,3);assert.equal(section.scrollTop,134);
 assert.equal(header.textContent,oldTitle);assert.equal(book.querySelector('progress').max,oldMax);
 enter();assert.match(header.textContent,/돌아온 물건들/);
 jump.onchange();assert(!one('lpg-lines'));assert(one('lpg-shelf'));
 one('lpg-return').click();one('lpg-oath').click();
 const stale=one('lpg-turn').children[2],priorPage=one('lpg-place').textContent;
 c.activeCharacterSlot=1;c.p=hero([]);
 stale.click();assert.equal(one('lpg-place').textContent,priorPage);
 c.LeafMedals.check();assert(!book.open);assert(!one('lpg-pages'));assert(!one('lpg-oath'));
 open();one('lpg-oath').click();stale.click();
 assert.equal(one('lpg-select').selectedIndex,0);
 assert.equal(one('lpg-place').textContent,c.LeafFirstOath.memory(c.p).pages[0].place);
 assert.equal(JSON.stringify(h),prior);
});
