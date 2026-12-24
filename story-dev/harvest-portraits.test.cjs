'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=file=>fs.readFileSync(__dirname+'/dist/'+file,'utf8');
const noop=()=>{};
function setup(map='boriyeoul'){
 const nodes=new Map();
 function node(name){
  if(!nodes.has(name))nodes.set(name,{setAttribute:noop,append:noop,focus:noop,animate:noop,showModal:noop,
   close:noop,querySelector:node,children:[],style:{},dataset:{},classList:{add:noop,remove:noop,toggle:noop}});
  return nodes.get(name);
 }
 let press;
 const c=vm.createContext({
  Story:{paused:false,brief:noop},started:true,p:{map:0,story:{journal:{windhaven:{palaceStep:17}}}},
  MAPS:[{storyId:map}],custom:{name:'나'},bindings:{talk:'Space'},keyName:noop,
  leafSound:{play:noop},clearHeldInputs:noop,setTimeout:noop,clearTimeout:noop,
  addEventListener:(event,fn)=>{if(event==='keydown')press=fn},
  document:{body:node('body'),createElement:node,getElementById:node}
 });
 c.window=c;
 const box=vm.runInContext(read('dialogue/dialogue.js')+';StoryDialogue',c);
 const key=(code='Space')=>press({code,stopImmediatePropagation:noop,preventDefault:noop});
 return {c,box,face:node('.ld-portrait'),key,move:()=>{key();key()}};
}

test('모든 필드 인물과 검은 망토의 남자가 서로 다른 초상화 칸을 사용한다',()=>{
 const {box,c,face,key}=setup();
 vm.runInContext(read('maps/gate-cast.js'),c);
 const sheets=['village','festival','gate','workshop','black-cloak'];
 const ids=[...c.LeafGateCast.ids,'black_cloak'];
 ids.forEach((id,i)=>{
  const who='화자',line='확인합니다.';
  box.open({id:'field',npc:who,npcId:id,fieldLines:[{line}]},'field',noop);
  const file='dialogue/harvest/'+sheets[Math.floor(i/4)]+'.webp',one=id==='black_cloak';
  assert.equal(face.dataset.face,id);
  assert.equal(face.style.backgroundImage,'url("'+file+'")');
  assert(fs.statSync(__dirname+'/dist/'+file).size>0);
  assert.equal(face.style.backgroundSize,one?'contain':'200% 200%');
  assert.equal(face.style.backgroundPosition,one?'center bottom':(i%2)*100+'% '+(i%4>=2?100:0)+'%');
  const caption={style:{},dataset:{}};
  assert(box.paintSpeaker(caption,who,line,'neutral',id));
  assert.deepEqual(caption.style,face.style);
  assert.equal(caption.dataset.face,id);
  key('Escape');assert(!box.active());
 });
});

test('컷신 화자 변경, 익명 목소리, 이전 대사 및 동명이인 테오',()=>{
 const {box,face,key,move}=setup();
 const person=(speaker,npcId)=>({line:'가자.',speaker,npcId});
 box.scene([person('테오','barley_theo'),person('모험가','player'),person('???','unknown'),
  person('촌장 하워드'),person('검은 망토의 남자','black_cloak'),person('테오')],noop);
 assert.equal(face.dataset.face,'barley_theo');
 move();assert.equal(face.style.transform,'scaleX(-1)');
 move();assert.equal(face.style.backgroundImage,'none');
 move();assert.equal(face.dataset.face,'barley_howard');assert.equal(face.style.transform,'none');
 move();assert.equal(face.dataset.face,'black_cloak');assert.equal(face.style.backgroundSize,'contain');
 move();assert.equal(face.dataset.face,'barley_theo');
 key('Backspace');assert.equal(face.dataset.face,'black_cloak');
 key('Backspace');assert.equal(face.dataset.face,'barley_howard');
 key('Escape');
 const camp=setup('eastCaravan');
 camp.box.scene([person('테오')],noop);
 assert.equal(camp.face.dataset.face,'theo');
 assert.match(camp.face.style.backgroundImage,/remorse\/theo-face[.]webp/);
});

test('부상 모습은 수레바퀴 고개에서만 보이고 일반 대화에서 주인공과 NPC가 교대한다',()=>{
 const {box,face,c,move}=setup('ag_road');
 box.open({id:'field',npc:'마부 렌',npcId:'ren',fieldLines:['조심하세요.','@네, 알겠습니다.','저쪽이에요.']},'field',noop);
 assert.equal(face.dataset.face,'ren_injured');
 move();assert.equal(face.dataset.face,'adventurers0');
 move();assert.equal(face.dataset.face,'ren_injured');
 c.MAPS[0].storyId='ashgate';
 for(const [name,id] of [['마부 렌','ren'],['칼데온의 오토','otto'],['퇴역병 가람','gara'],['성문대장 에다','edda']]){
  assert(box.paintSpeaker(face,name,'보고합니다.'));
  assert.equal(face.dataset.face,id);
 }
});

test('칼데온의 브루노와 오토는 기존 초상화와 지정된 칸을 유지한다',()=>{
 const {box,face,move}=setup('caldeonCity');
 box.scene([
  {speaker:'브루노',npcId:'blacksmith',caldeonFace:11,line:'대장간이다.'},
  {speaker:'오토',npcId:'otto',caldeonFace:5,line:'항구에 왔구나.'},
  {speaker:'농장주 브루노',npcId:'barley_bruno',line:'수확을 하자.'},
  {speaker:'기관사 오토',npcId:'otto',line:'손을 떼.'}
 ],noop);
 assert.equal(face.dataset.face,'caldeon-11');
 move();assert.equal(face.dataset.face,'caldeon-5');
 move();assert.equal(face.dataset.face,'barley_bruno');
 move();assert.equal(face.dataset.face,'otto');
});
