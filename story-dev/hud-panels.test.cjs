'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test'),assert=require('node:assert/strict');
const dir=fs.existsSync(path.join(__dirname,'hud-overlap.js'))?__dirname:path.join(__dirname,'dist/gear');
const script=fs.readFileSync(path.join(dir,'hud-overlap.js'),'utf8');
const css=fs.readFileSync(path.join(dir,'hud-overlap.css'),'utf8');
function field(){
 let reads=0,writes=0,time=0,resize;
 function box(left,top,width,height){
  const attrs={},values={'--ll-bg-153':'0.25'};
  return {left,top,width,height,attrs,values,
   style:{setProperty(k,v){values[k]=v;writes++},removeProperty(k){delete values[k];writes++}},
   addEventListener(){},setAttribute(k,v){attrs[k]=v},removeAttribute(k){delete attrs[k]},
   getBoundingClientRect(){reads++;return {left:this.left,top:this.top,width:this.width,height:this.height,
    right:this.left+this.width,bottom:this.top+this.height}}};
 }
 const nodes={world:box(0,0,1280,720),quickStack:{contains:n=>n===nodes.quickRack},
  quickRack:box(736,503,528,179),questPanel:box(960,45,300,295)};
 const hp=box(12,596,307,86);
 const c={W:1280,H:720,menuOpen:false,performance:{now:()=>time},
  ResizeObserver:class{constructor(cb){resize=cb}observe(){}},addEventListener(){},
  document:{getElementById:k=>nodes[k],querySelector:k=>k==='#game .status.panel'?hp:null,querySelectorAll:()=>[]}};
 c.window=c;vm.runInNewContext(script,c);
 return {hp,rack:nodes.quickRack,board:nodes.questPanel,nodes,c,
  run(x,y=574){time+=12;c.LeafQuestOverlap(x,y,.85)},resize,
  reads:()=>reads,writes:()=>writes};
}
const mask=n=>n.values['--leaf-cutout'];
const fade=n=>n.attrs['data-leaf-overlap'];
test('체력과 단축키는 실제 가림이 있는 부분만 흐리고 매 프레임 레이아웃을 다시 읽지 않는다',()=>{
 const {hp,rack,board,run,reads,writes}=field();
 run(35);assert.ok(!mask(hp)&&!mask(rack));const initial=reads();
 run(35,635);assert.ok(mask(hp)&&!mask(rack)&&!fade(board));
 const n=writes();for(let i=0;i<4;i++)run(35,635);assert.equal(writes(),n);
 run(512,635);assert.ok(!mask(hp)&&!mask(rack));
 run(1200);assert.ok(!mask(hp)&&mask(rack)&&!fade(board));
 run(1200,300);assert.ok(!mask(hp)&&!mask(rack)&&fade(board));
 assert.equal(reads(),initial);
});
test('1000×563 창 크기, 바깥 여백, 점프 및 사용자 설정 불투명도',()=>{
 const {hp,rack,run,nodes,resize}=field();
 run(35);Object.assign(nodes.world,{top:40,left:10,width:1000,height:563});
 Object.assign(hp,{left:22,top:479,width:286,height:86});resize();
 run(35);assert.equal(mask(hp),'ellipse 63px 91px at 15px -40px');
 run(35,470);assert.ok(!mask(hp)&&!fade(hp));
 assert.equal(rack.values['--ll-bg-153'],'0.25');assert.equal(hp.values['--ll-bg-153'],'0.25');
});
test('조작 창과 메뉴, 기존 창에서 떼어낸 단축키에는 마스크를 남기지 않는다',()=>{
 const {hp,rack,nodes,c,run}=field();
 for(const dialog of ['skills','settings','inventory','character']){
  run(35,635);assert.ok(mask(hp));c.LeafWindows={has:s=>s===dialog};run(35,635);
  assert.ok(!mask(hp)&&!fade(hp));run(1200);assert.ok(!mask(rack)&&!fade(rack));delete c.LeafWindows;
 }
 run(1200);assert.ok(mask(rack));c.menuOpen=true;run(1200);assert.ok(!mask(rack));c.menuOpen=false;
 run(1200);assert.ok(mask(rack));nodes.quickStack.contains=()=>false;run(1200);assert.ok(!mask(rack)&&!fade(rack));
});
test('목격자와 주인공이 함께 겹치면 주인공을 우선하고 중복 쓰기를 피한다',()=>{
 const {rack,c,run,writes}=field();
 c.LeafFieldStories={bounds:()=>({x:980,y:620,left:951,right:1009,top:532,bottom:640})};
 run(1200);assert.match(mask(rack),/ at 464px /);const n=writes();run(1200);assert.equal(writes(),n);
 run(500);assert.match(mask(rack),/ at 244px /);delete c.LeafFieldStories;run(500);assert.ok(!mask(rack));
});
test('HUD 포인터·누름·키보드 포커스 중 원래 명암을 유지하며 입력을 변경하지 않는다',()=>{
 for(const selector of [':hover',':active',':has(:focus-visible)']){
  assert.ok(css.split('[data-leaf-overlap]'+selector).slice(1).some(s=>/^[^{]*\{mask-image:none/.test(s)));
 }
 assert.doesNotMatch(css,/pointer-events\s*:|--ll-bg-/);
 assert.doesNotMatch(script,/preventDefault|stopPropagation/);
});
