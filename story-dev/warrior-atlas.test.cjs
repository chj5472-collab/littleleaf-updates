'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot(){
 class Element{
  nodes=new Map();children=[];style={};classList={add(){},toggle(){}};
  set innerHTML(v){this.children=[]}
  querySelector(key){if(!this.nodes.has(key))this.nodes.set(key,new Element());return this.nodes.get(key)}
  querySelectorAll(key){return key==='dd'?[new Element(),new Element()]:this.children}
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
 pins()[0].onclick();assert.deepEqual(labels(),['보리여울 마을']);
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
