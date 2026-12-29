'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot(){
 class Element{
  nodes=new Map();children=[];style={};classList={add(){},toggle(){}};
  set innerHTML(v){this.children=[]}
  querySelector(key){if(!this.nodes.has(key))this.nodes.set(key,new Element());return this.nodes.get(key)}
  querySelectorAll(key){return key==='dd'?[this.querySelector('monster'),this.querySelector('npcs')]:this.children}
  append(el){this.children.push(el)}
  add(el){this.append(el)}
  replaceChildren(){this.children=[]}
  closest(){return this}
  setAttribute(key,value){this[key]=value}
  showModal(){this.open=true}
  close(){this.open=false}
  focus(){this.onfocus?.()}
 }
 const body=new Element(),MAPS=['landing_warrior','caldeonGate','caldeonCity','caldeonPalace','caldeonAcademy','caldeonBarracks','caldeonYard','caldeonCommander','landing_mage'].map((storyId,i)=>({storyId,name:storyId,...(i===0||i===8?{landingJob:i?'mage':'warrior'}:{caldeon:true})}));
 const c=vm.createContext({document:{body,createElement:()=>new Element(),querySelector:()=>null},$:k=>body.querySelector(k),
  window:{addEventListener(){}},Option:Element,MAPS,Story:{stages:[],current:()=>null},StoryField:{monsterId:()=>null},
  StoryTrial:{active:()=>false},activeCharacterSlot:0,started:true,characterCreated:true,capturing:false,menuOpen:false,
  secondJobTestVisit:false,p:{map:0,story:{}},clearHeldInputs(){},renderQuestBoard(){},setTimeout,clearTimeout});
 for(const file of ['world-data','world-map'])vm.runInContext(fs.readFileSync(__dirname+'/dist/gear/'+file+'.js','utf8'),c);
 const dialog=body.children[0],find=s=>dialog.querySelector(s),pins=()=>find('.la-map').children;
 return {c,find,pins,atlas:c.window.LeafAtlas,data:vm.runInContext('LeafAtlasData',c)};
}
test('전사 지역 확대와 복귀는 탐험 기록을 바꾸지 않는다',()=>{
 const {atlas,pins,find,data}=boot();
 atlas.toggle();
 const labels=()=>pins().map(b=>b.querySelector('span').textContent);
 assert.deepEqual(labels(),['보리여울','칼데온','항구']);
 assert.deepEqual(pins().map(b=>parseFloat(b.style.left)),[16.25,50,83.75]);
 pins()[0].onclick();assert.deepEqual(labels(),['동쪽 성벽 입구','교역마차 야영지','네잎풀 초원','민들레 바람길','이슬내 초원','꽃바람 언덕','황금보리 들녘','보리여울 마을']);
 find('.la-back').onclick();pins()[1].onclick();
 assert.deepEqual(labels(),['시가지','서쪽 성벽','동쪽 성벽','남쪽 성벽','왕궁 입구','왕궁','기사단 훈련소']);
 const [city,w,e,s,g,p,a]=data.warriorView(data.pages()[0],'castle').nodes;
 assert.ok(w.x<city.x&&city.x<e.x&&s.y>city.y&&s.x===city.x&&p.y<g.y&&g.y<city.y&&g.x===city.x&&p.x===city.x&&a.x>city.x&&a.y<city.y);
 assert.equal(data.visit().maps.size,1);assert.equal(atlas.locate(2),false);
 find('.la-home').onclick();assert.equal(pins()[2]['aria-current'],'location');atlas.toggle();
});
test('시가지와 훈련소 내부에서 내 위치 및 퀘스트 위치 찾기',()=>{
 const {c,atlas,pins,find,data}=boot();
 for(let i=0;i<8;i++){c.p.map=i;data.visit()}
 atlas.toggle();assert.equal(pins()[1]['aria-current'],'location');
 find('.la-home').onclick();assert.equal(pins()[6]['aria-current'],'location');
 assert.ok(atlas.locate(2));assert.equal(pins()[0]['aria-pressed'],'true');
 assert.ok(atlas.locate(0));assert.equal(pins().length,3);
 assert.ok(atlas.locate(5));assert.equal(pins()[6]['aria-pressed'],'true');
 atlas.toggle();c.p.map=8;atlas.toggle();assert.equal(pins()[0].querySelector('span').textContent,'landing_mage');atlas.toggle();
});
test('보리여울 실제 맵 순서, 미방문 미리보기, 토끼 레벨 및 현재 위치',()=>{
 const {c,atlas,pins,find,data}=boot();
 const links=[],ids={caldeonCity:2};
 Object.assign(c,{ids,mobs:[],TerrainTraversal:{install(){}},Windhaven:{data:{links,springs:{}},linksFrom:id=>links.filter(l=>l.from===id)}});
 vm.runInContext(fs.readFileSync(__dirname+'/dist/maps/east-road.js','utf8')+';EastRoad.install(MAPS,ids)',c);
 atlas.toggle();pins()[0].onclick();
 const road=data.warriorView(data.pages()[0],'barley').road;
 assert.equal(road.length,7);
 for(const [from,to] of road){
  const field=c.MAPS[ids[from]];
  assert.ok((field.fieldLinks||field.localLinks).some(l=>l.to===to));
 }
 const enemy=c.document.body.children[0].querySelectorAll('dd')[0];
 const rows=[
  ['caldeonEastGate','gate','없음'],['eastCaravan','camp','없음'],
  ['cloverMeadow','clover','클로버토끼 (Lv.11)'],['dandelionWay','dandelion','솜털토끼 (Lv.12)'],
  ['dewbrookMeadow','dewbrook','이슬방울개구리 (Lv.13)'],['poppyHill','poppy','꽃꼬리여우 (Lv.14)'],['barleyFields','barley','보리깃꿩 (Lv.15)']
 ];
 for(const [i,[id,key,info]] of rows.entries()){
  pins()[i].onclick();
  const path='assets/story/world-atlas/views/east-'+key+'.webp';
  assert.ok(fs.existsSync(__dirname+'/dist/'+path));
  assert.ok(find('.la-art').style.backgroundImage.includes(path));
  assert.equal(enemy.textContent,info);
  assert.equal(atlas.locate(ids[id]),false);
 }
 assert.equal(data.visit().maps.size,1);
 for(const [i,[id]] of rows.entries()){
  atlas.toggle();c.p.map=ids[id];atlas.toggle();
  assert.equal(pins()[0]['aria-current'],'location');
  pins()[0].onclick();assert.equal(pins()[i]['aria-pressed'],'true');
  find('.la-home').onclick();assert.equal(pins()[i]['aria-current'],'location');
 }
 assert.ok(atlas.locate(ids.eastCaravan));assert.equal(pins()[1]['aria-pressed'],'true');
 atlas.toggle();
});

test('보리여울 경계 지도 버튼은 양방향으로 실제 방문한 지점을 선택하며 캐릭터를 이동시키지 않는다',()=>{
 const {c,atlas,pins,find,data}=boot();
 c.Story.ids={boriyeoul:9,barleyWaves:10};
 c.MAPS.push({storyId:'boriyeoul',name:'보리여울 마을',harvest:{links:[{to:'barleyWaves'}]}},
  {storyId:'barleyWaves',name:'황금물결 보리밭',harvest:{links:[{to:'boriyeoul'}]},journey:{i:1}});
 c.LeafRoads={info:()=>({monster:'보리쥐',level:15,npcs:[]})};
 c.LeafHarvestMaps={route:['barleyFields','boriyeoul','barleyWaves']};
 c.p.map=10;data.visit();c.p.map=9;atlas.toggle();
 find('.la-home').onclick();
 const link=()=>find('footer small').children[0];
 assert.match(link().textContent,/황금물결 보리밭/);link().onclick();
 assert.equal(find('h3').textContent,'황금물결 보리밭');assert.equal(pins().length,1);
 assert.match(link().textContent,/보리여울 마을/);link().onclick();
 assert.equal(find('h3').textContent,'보리여울 마을');assert.equal(pins().at(-1)['aria-current'],'location');
 assert.equal(c.p.map,9);assert.equal(data.visit().maps.size,2);
});

test('전사 동문 아랫마을 연결은 기사단 훈련소에만 보인다',()=>{
 const {c,data}=boot();
 c.p.job='warrior';
 c.Story.ids={landing_warrior:0,caldeonAcademy:4,dawnwall:9};
 c.window.LeafJobChapters={paths:{warrior:['dawnwall']}};
 c.LeafRoads={info:()=>({monster:'',npcs:[]})};
 c.MAPS.push({storyId:'dawnwall',name:'동문 아랫마을',journey:{job:'warrior',key:'dawnwall',i:0}});
 for(const id of [0,4,9]){c.p.map=id;data.visit()}
 const nodes=data.pages().flatMap(page=>page.nodes);
 assert(!nodes.find(n=>n.id==='landing_warrior').exitIds);
 assert.deepEqual(Array.from(nodes.find(n=>n.id==='caldeonAcademy').exitIds),['dawnwall']);
 assert.deepEqual(Array.from(nodes.find(n=>n.id==='dawnwall').exitIds),['caldeonAcademy']);
});
