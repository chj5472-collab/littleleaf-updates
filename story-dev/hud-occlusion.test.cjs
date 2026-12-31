'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'dist/gear/hud-overlap.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'dist/gear/hud-overlap.css'),'utf8');
function fixture(width,height,rackWidth,rackHeight){
 let reads=0,writes=0,time=0,resize;
 function box(x,y,w,h){
  const attrs={},values={};
  return {x,y,w,h,attrs,values,
   style:{setProperty(k,v){writes++;values[k]=v},removeProperty(k){writes++;delete values[k]}},
   setAttribute(k,v){attrs[k]=v},removeAttribute(k){delete attrs[k]},listeners:{},addEventListener(k,cb){this.listeners[k]=cb},
   getBoundingClientRect(){
    reads++;
    const top=this.y+(parseFloat(values['--leaf-notice-y'])||0);
    return {width:this.w,height:this.h,left:this.x,right:this.x+this.w,top,bottom:top+this.h};
   }};
 }
 const world=box(0,0,width,height),toast=box(width/2-138,height-165,276,50);
 const rack=box(width-15-rackWidth,height-38-rackHeight,rackWidth,rackHeight);
 const nodes={world,toast,quickRack:rack,quickStack:{contains:n=>n===rack},
  'leaf-guide':Object.assign(box(width/2-140,.2*height,280,50),{hidden:true}),
  questPanel:box(width-263,85,235,165),kingHUD:box(0,0,0,0)};
 const nav=box(width-540,24,512,42),logo=box(28,24,196,90);
 const ctx={W:1280,H:720,menuOpen:false,performance:{now:()=>time},addEventListener(){},
  ResizeObserver:class{constructor(cb){resize=cb}observe(){}},
  document:{getElementById:id=>nodes[id],querySelector:sel=>({'.topnav':nav,'.location':logo})[sel],querySelectorAll:()=>[]}};
 ctx.window=ctx;vm.runInNewContext(source,ctx);
 const run=(x=512,y=574,dt=16)=>{time+=dt;ctx.LeafQuestOverlap(x,y,.85)};
 const show=()=>{toast.textContent='첫 잎의 다리 · 새벽감시학 토벌';toast.style.opacity='1'};
 const mask=()=>rack.values['--leaf-cutout'];
 return {run,show,nodes,toast,rack,mask,ctx,resize,reads:()=>reads,writes:()=>writes};
}
test('960, 1280, 1920 · 가리는 위치에만 마스크를 두고 원래 키 크기와 사용 상태를 유지',()=>{
 for(const [w,h,rw,rh] of [[960,540,509,173],[1280,720,528,179],[1920,1080,762,259]]){
  const {run,mask,reads,writes,rack}=fixture(w,h,rw,rh);
  rack.values['--ll-scale']='1.5';rack.values['--ll-bg-153']='.45';
  run(320);assert(!mask());
  run(1020);const first=mask();assert.match(first,/ellipse \d+px \d+px at/);
  const [rx,ry,x,y]=first.match(/-?\d+/g).map(Number);
  assert(rx*2<rw/2&&ry>=rx);
  assert(Math.abs(x+rack.x-1020*w/1280)<1);
  assert(Math.abs(y+rack.y-(574-67*.85-7)*h/720)<1);
  const n=reads(),changes=writes();
  run(1020);run(1020);assert.equal(reads(),n);assert.equal(writes(),changes);
  run(1120);assert.notEqual(mask(),first);
  run(320);assert(!mask());assert(!rack.attrs['data-leaf-mask']);
  assert.equal(rack.values['--ll-scale'],'1.5');assert.equal(rack.values['--ll-bg-153'],'.45');
 }
 assert.match(css,/mask-image:radial-gradient\(var\(--leaf-cutout\)/);
 assert.match(css,/focus-visible\)\{mask-image:none/);
});
test('목표 안내가 인물이나 퀵슬롯과 겹치면 위로 이동하며 측정할 때마다 떠오르지 않는다',()=>{
 for(const [w,h,rw,rh] of [[960,540,509,173],[1280,720,528,179]]){
  const {run,show,toast,rack,nodes,resize}=fixture(w,h,rw,rh);
  show();run();
  const anchor=toast.getBoundingClientRect();
  assert(anchor.top>66);assert(anchor.bottom<rack.y);
  for(let i=0;i<16;i++)run(512,574,300);
  assert.deepEqual(toast.getBoundingClientRect(),anchor);
  Object.assign(nodes.kingHUD,{x:w/2-194,y:78,w:388,h:70});resize();run();
  assert(toast.getBoundingClientRect().top>=148);
  run(640,260);const dodge=toast.getBoundingClientRect();
  assert(dodge.bottom<(260-132*.85-30)*h/720||dodge.top>(260+6)*h/720);
  assert.equal(toast.style.opacity,'1');
  assert.equal(toast.textContent,'첫 잎의 다리 · 새벽감시학 토벌');
 }
});
test('큰 화면에서 겹치지 않는 알림은 원래 자리, 화면 크기 변경 및 편집 화면에서 마스크 정리',()=>{
 const {run,show,toast,mask,nodes,resize,ctx}=fixture(1920,1080,528,179);
 show();run();assert(!toast.values['--leaf-notice-y']);
 run(1120);assert(mask());
 ctx.menuOpen='settings';run(1120);assert(!mask());
 ctx.menuOpen=null;run(1120);assert(mask());
 nodes.quickStack.contains=()=>false;run(1120);assert(!mask());
 nodes.quickStack.contains=()=>true;nodes.quickRack.w=0;resize();run(1120);assert(!mask());
 nodes.quickRack.w=528;resize();run(1120);assert(mask());
 ctx.leafLoading=true;run(1120);assert(!mask());
});
test('같은 안내가 떠 있는 중에 전체 화면이 되면 새 화면에서 빈 기본 자리로 돌아간다',()=>{
 const {run,show,toast,nodes,rack,resize}=fixture(960,540,509,173);
 show();run();assert(toast.values['--leaf-notice-y']);
 Object.assign(nodes.world,{w:1920,h:1080});
 Object.assign(rack,{x:1368,y:863,w:528,h:179});
 Object.assign(toast,{x:822,y:915});
 resize();run();assert(!toast.values['--leaf-notice-y']);
});
test('보스방에서 재접속 알림이 체력과 공격 예고, 퍼펙트 도전을 가리지 않는다',()=>{
 for(const [w,h,rw,rh] of [[960,540,509,173],[1280,720,528,179]]){
  const {ctx,run,show,toast,rack}=fixture(w,h,rw,rh);
  ctx.MAPS=[{journey:{i:6}},{journey:{i:1}}];ctx.p={map:0};show();run(640);
  const a=toast.getBoundingClientRect();
  assert(a.top>=h*.28+45);assert(a.bottom<rack.y);
  ctx.p.map=1;toast.textContent='다음 사냥터';run(640,574,300);assert(toast.getBoundingClientRect().top<a.top);
 }
});

test('보리여울·동문 안내가 뜨거나 위치만 바뀌어도 기존 알림과 같은 자리를 쓰지 않는다',()=>{
 for(const [w,h,rw,rh] of [[960,540,509,173],[1280,720,528,179]]){
  const {run,show,nodes,toast,reads,writes}=fixture(w,h,rw,rh);
  show();run(400);const old=toast.getBoundingClientRect(),guide=nodes['leaf-guide'];
  guide.hidden=false;guide.y=old.top;run(400);
  for(const top of ['64%','']){
   const r=toast.getBoundingClientRect();assert(r.bottom<=guide.y-7||r.top>=guide.y+guide.h+7);
   const n=reads(),k=writes();run(400);assert.equal(reads(),n);assert.equal(writes(),k);
   guide.y=r.top;guide.style.top=top;run(400);
  }
  guide.hidden=true;run(400);assert.deepEqual(toast.getBoundingClientRect(),old);
 }
});

test('퀘스트 목록은 단축키 크기와 겹치는 가로 구간을 읽고 목록 높이만 제한한다',()=>{
 const {run,nodes,rack,resize,writes}=fixture(960,540,509,173);
 const limits={},hud={style:{setProperty(k,v){limits[k]=v},removeProperty(k){delete limits[k]}},offsetHeight:226,
  getBoundingClientRect(){return {left:710,right:920,top:121,width:210,height:this.offsetHeight}}};
 nodes.questPanel.querySelector=id=>id==='#jrhud'?hud:null;
 run(110);assert.equal(limits['--jr-room'],'199px');
 hud.offsetHeight=199;resize();run(110);assert.equal(limits['--jr-room'],'199px');
 const log=nodes['leaf-hunt-log']={childElementCount:1,getBoundingClientRect:()=>({left:650,right:936,top:304,height:19})};
 run(110);assert.equal(limits['--jr-room'],'174px');
 log.childElementCount=0;run(110);assert.equal(limits['--jr-room'],'199px');
 rack.y-=65;resize();run(110);assert.equal(limits['--jr-room'],'134px');
 const changes=writes();run(110);assert.equal(writes(),changes);
 nodes.quickStack.hidden=true;run(110);assert.deepEqual(limits,{});
 nodes.quickStack.hidden=false;run(110);assert.equal(limits['--jr-room'],'134px');
 rack.x=10;run(110,574,300);assert.deepEqual(limits,{});
 assert.equal(rack.w,509);assert.equal(rack.h,173);
});

for(const [w,h] of [[960,540],[1280,720]])test('promotion message clears an achievement appearing on the same frame · '+w,()=>{
 const {run,show,nodes,toast}=fixture(w,h,350,160);
 Object.assign(toast,{x:w/2-174,y:h*.16,w:348,h:50});
 show();run();const pos=toast.getBoundingClientRect();
 const badge=nodes['medals-toast']={hidden:false,getBoundingClientRect:()=>({
  width:220,height:40,left:w/2-110,right:w/2+110,top:h*.12,bottom:h*.12+40})};
 assert(pos.top<badge.getBoundingClientRect().bottom);
 run();assert(toast.getBoundingClientRect().top>=badge.getBoundingClientRect().bottom+7);
 assert(toast.getBoundingClientRect().bottom<h*.44,'Teacher and training prompt need room below both banners');
 badge.hidden=true;run();assert.deepEqual(toast.getBoundingClientRect(),pos);
});

test('마을의 생활 NPC와 단축키 · 출구를 지나면 전투 표시로 복원',()=>{
 const {rack,ctx,run}=fixture(960,540,450,176);
 rack.toggleAttribute=(attr,enabled)=>{if(enabled)rack.attrs[attr]='';else delete rack.attrs[attr]};
 ctx.p={map:0};
 for(const map of [{spring:{id:'active'}},{caldeon:true},{landingJob:'archer'},{storyId:'camp'},{interior:true},{cityDistrict:'market'},{storyId:'caldeonCity'},{storyId:'windhaven'},{storyId:'boriyeoul'},
  {journey:{i:0},harvest:{}},{journey:{i:0}},{finale:{stage:0}}]){
  ctx.MAPS=[map];run();assert('data-city-street' in rack.attrs);
  for(const out of [undefined,{spring:{dry:true}},{ascent:1,spring:{}},{rabbit:true},{prairie:true},{journey:{i:4}},{journey:{i:6}},{finale:{stage:1}},{finale:{stage:4}},{finale:{stage:6,passage:true}}]){
   ctx.MAPS=[out];run();assert(!('data-city-street' in rack.attrs));
  }
 }
});

test('낚시 입질과 도구의 방향을 따라 겹친 곳만 비우고 중단 시 복원한다',()=>{
 const {run,ctx,mask,rack,nodes}=fixture(960,540,509,173);
 const panel=nodes.questPanel;
 rack.toggleAttribute=(key,on)=>on?rack.setAttribute(key,''):rack.removeAttribute(key);
 run(834);const original=mask();
 assert(original);assert(!panel.attrs['data-leaf-overlap']);
 ctx.LeafLife={fishing:()=>({phase:'bite'})};
 run(834);
 assert.equal(panel.attrs['data-leaf-overlap'],'player');
 assert(Object.hasOwn(rack.attrs,'data-leaf-work'));
 const [r,,right]=mask().match(/-?\d+/g).map(Number);
 assert(r>parseInt(original.match(/\d+/)[0],10));
 ctx.LeafLife.fishing=()=>undefined;
 ctx.LeafGuild={motion:()=>({kind:'mine',dir:-1})};run(834);
 assert(!panel.attrs['data-leaf-overlap']);
 assert(Number(mask().match(/-?\d+/g)[2])<right);
 ctx.LeafGuild.motion=()=>null;run(834);
 assert(!Object.hasOwn(rack.attrs,'data-leaf-work'));assert.equal(mask(),original);
});

for(const [w,h,rw,rh] of [[960,540,508,173],[1280,720,528,179],[1920,1080,762,259]]){
 test(w+' · combat openings follow the lifted camera, stack with the hero and clear on every rack handoff',()=>{
  const {run,ctx,mask,nodes,reads,writes,rack}=fixture(w,h,rw,rh),zoom=w/1280;
  const cues=()=>rack.values['--leaf-cues'];
  ctx.p={map:0,x:1860,y:574};ctx.MAPS=[{finale:{stage:6,passage:true}},{journey:{i:6}},{}];
  let target=2260,call=0;
  ctx.LeafFinale={combatCues(emit){call++;emit(target,574,61,46);emit(2420,574,61,146);
   emit(1950,310,40,62);emit(3400,574,65,110);emit(NaN,574,62,19)}};
  ctx.LeafRoads={combatCues(emit){emit(2350,574,240,56)}};
  run(510,600);
  assert.equal(call,1);assert.equal((cues().match(/radial-gradient/g)||[]).length,2);
  const [,x,y]=cues().match(/ at (\d+)px (\d+)px/).map(Number);
  assert(Math.abs(x+rack.x-910*zoom)<1);
  assert(Math.abs(y+rack.y-579.5*zoom)<1);
  assert(!mask());assert(!nodes.questPanel.attrs['data-leaf-overlap']);
  const n=reads(),changes=writes();run(510,600);
  assert.equal(reads(),n);assert.equal(writes(),changes);
  target=1750;run(1150);assert(mask()&&cues());
  ctx.menuOpen='inventory';run();assert(!cues()&&!mask());ctx.menuOpen=false;
  ctx.p.map=1;run();assert.equal(cues().match(/radial-gradient/g).length,1);
  ctx.LeafWindows={has:k=>k==='skills'};run();assert(!cues());ctx.LeafWindows=null;
  run();assert(cues());ctx.leafLoading=true;run();assert(!cues());ctx.leafLoading=false;
  run();assert(cues());nodes.quickStack.contains=()=>false;run();assert(!cues());
  nodes.quickStack.contains=()=>true;run();assert(cues());
  ctx.LeafGuild={motion:()=>({dir:1})};run();assert(!cues());ctx.LeafGuild=null;
  ctx.LeafCityDrills={bounds:()=>({})};run();assert(!cues());ctx.LeafCityDrills=null;
  run();assert(cues());ctx.p.map=2;run();assert(!cues());assert(!rack.attrs['data-leaf-combat']);
  assert(css.includes('mask-composite:intersect'));assert(css.includes(':not([data-combat-hover]:hover)'));
 });
}
test('combat masking is bounded even when several telegraphs overlap',()=>{
 const {run,ctx,rack}=fixture(1280,720,510,170);
 ctx.p={map:0,x:400,y:574};ctx.MAPS=[{finale:{stage:2}}];
 ctx.LeafFinale={combatCues(emit){for(let i=0;i<48;i++)emit(900+i*3,574,46,74)}};
 run(400);assert.equal(rack.values['--leaf-cues'].match(/radial-gradient/g).length,8);
 ctx.LeafFinale.combatCues=()=>{};run();assert(!rack.values['--leaf-cues']);
});

test('원정 방 안내 · 메뉴 아래 여백과 카메라 보정, 토스트와 함께 이동',()=>{
 for(const [w,h] of [[960,540],[1280,720],[1920,1080],[960,680]]){
  const {run,show,ctx,toast,resize,reads}=fixture(w,h,509,173);
  ctx.p={map:0,x:1000,y:574};ctx.MAPS=[{finale:{stage:6,passage:true}}];
  const s=Math.min(w/1280,h/720),origin=(h-720*s)/2;
  run(280,629);
  const top=ctx.LeafQuestOverlap.passageY;
  assert.equal(ctx.LeafQuestOverlap.passageViewY,55);
  assert.equal(top,h===540?95:82);
  const n=reads();run(280,545);assert.equal(reads(),n);assert.equal(ctx.LeafQuestOverlap.passageViewY,-29);
  show();toast.y=origin+(top+22)*s;resize();run(280);
  const b=toast.getBoundingClientRect();
  assert(b.bottom<=origin+(top-2)*s||b.top>=origin+(top+62)*s);
  const nav=ctx.document.querySelector('.topnav');nav.h+=36;resize();run(280);
  assert(origin+(ctx.LeafQuestOverlap.passageY-1)*s>=nav.y+nav.h+4);
 }
});

test('새 캐릭터 입장과 이동 후에는 커서가 멈춰 있어도 문 앞의 모험가가 보인다',()=>{
 const {rack,run,mask,ctx}=fixture(960,540,509,173);
 rack.toggleAttribute=(k,v)=>{if(v)rack.attrs[k]='';else delete rack.attrs[k]};
 ctx.p={map:0};ctx.MAPS=[{storyId:'homeYard'},{storyId:'home'},{journey:{i:2}},{finale:{stage:1}}];
 ctx.Story={paused:false};
 const over=()=>'data-rack-hover' in rack.attrs;
 for(let i=0;i<ctx.MAPS.length;i++){
  ctx.p.map=i;run(820);assert(mask());assert(!over());
  rack.listeners.pointermove();run(820);assert(over());
  rack.listeners.pointerleave();run(820);assert(!over());
  rack.listeners.pointermove();run(820);assert(over());
  ctx.Story.paused=true;run(820);assert(!over());ctx.Story.paused=false;
  rack.listeners.pointermove();run(820);assert(over());
 }
 ctx.menuOpen=true;run(820);assert(!over());
 assert(css.includes('#quickRack[data-leaf-overlap][data-rack-hover]:hover'));
 assert(css.includes(':is(#quickRack[data-rack-hover],.status.panel)'));
});

test('칼데온 청소 훈련이 끝날 때까지 전투 단축키를 유지한다',()=>{
 const {ctx,rack,run}=fixture(960,540,509,173);
 rack.toggleAttribute=(k,v)=>{if(v)rack.attrs[k]='';else delete rack.attrs[k]};
 ctx.p={map:0};ctx.MAPS=[{caldeon:true}];ctx.mobs=[{dust:true,alive:true}];
 run();assert(!('data-city-street' in rack.attrs));
 Object.assign(ctx.mobs[0],{alive:false,death:1});run();assert(!('data-city-street' in rack.attrs));
 ctx.mobs[0].death=0;run();assert('data-city-street' in rack.attrs);
});
test('종나루 알림은 이름과 퀘스트 화살표를 비우고 마을 경계는 발밑에 고정된다',()=>{
 for(const [w,h,rw,rh] of [[960,540,509,173],[1280,720,528,179]]){
  const {ctx,rack,nodes,toast,show,run,reads,writes}=fixture(w,h,rw,rh);
  rack.toggleAttribute=(k,v)=>{if(v)rack.attrs[k]='';else delete rack.attrs[k]};
  ctx.p={map:0,x:520,y:574};
  ctx.MAPS=[{groundY:574,finale:{stage:0},npcs:[{x:650,y:574,npcName:'신호수 린'}]},{finale:{stage:1}}];
  const guide=nodes['leaf-guide'];guide.hidden=false;guide.h=w===960?40:50;
  show();run();
  const b=toast.getBoundingClientRect();
  assert(b.top>=guide.y+guide.h+8&&b.bottom<=(574-282)*h/720-8);
  const edge='--leaf-street-edge';
  assert.equal(rack.values[edge],Math.ceil(577*h/720-rack.y)+'px');
  const before=[reads(),writes()];run();run();assert.deepEqual([reads(),writes()],before);
  run(512,574,300);assert.deepEqual(toast.getBoundingClientRect(),b);
  ctx.p.y=494;run(512,494);assert.equal(rack.values[edge],Math.ceil(577*h/720-rack.y)+'px');
  ctx.menuOpen=true;run();assert(!rack.values[edge]);
  ctx.menuOpen=false;run(512,494);assert(rack.values[edge]);
  ctx.p.map=1;run();assert(!rack.values[edge]);
 }
});
