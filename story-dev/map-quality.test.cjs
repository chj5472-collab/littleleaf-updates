'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {dimensions,check}=require('./check-map.cjs');

test('작은 원본 영역 확대, 중간 캔버스 확대, 찌그러짐, 잘못된 잘라내기 검출',()=>{
 assert.throws(()=>check([1800,720],1800,720,[86,0,522,246]),/확대/);
 assert.throws(()=>check([900,360],1800,720),/확대/);
 assert.throws(()=>check([1800,720],1280,720),/비율/);
 assert.throws(()=>check([1800,720],1280,720,[521,0,1280,720]),/이탈/);
 check([1800,720],1280,720,[520,0,1280,720]);
 check([3600,1440],1800,720);
});

test('칼데온 입구 배경과 수호병, 보행선, 양쪽 출입구',()=>{
 const dist=path.join(__dirname,'dist');
 const maps=[{portals:[]}],ids={windhaven:0},links=[];
 const world={Image:class{},p:{x:500,story:{journal:{windhaven:{gatePermit:true}}}},
  Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(l=>l.from===id)},
  StoryDialogue:{active:()=>true}};
 const harbor=vm.runInNewContext(fs.readFileSync(path.join(dist,'maps/harbor.js'),'utf8')+'\nLeafHarbor',world);
 harbor.install(maps,ids);
 const map=maps[ids.caldeonGate],field=map.leafField;
 const [art,people]=field.images();
 assert.equal(art.src,'assets/story/roads30/caldeon-gate.webp');
 const size=dimensions(path.join(dist,art.src));
 [art.naturalWidth,art.naturalHeight]=size;
 assert.equal(people.src,'assets/story/caldeon/actors.webp');
 assert.deepEqual(dimensions(path.join(dist,people.src)),[672,432]);
 people.naturalWidth=672;
 const guard=map.npcs.find(n=>n.npcId==='caldeonGuard');
 assert.deepEqual([map.width,map.height,map.groundY,guard.x,guard.y],[1800,720,574,86,574]);
 for(const [to,x] of [['caldeonCity',212],['landing_warrior',1670]]){
  const edge=map.fieldLinks.find(l=>l.to===to);
  assert.deepEqual([edge.x,edge.y],[x,map.groundY]);
  assert(maps[ids[to]].fieldLinks.some(l=>l.to===map.storyId));
 }
 for(const view of [0,260,520]){
  const calls=[],stack=[];let tx=0,ty=0;
  const g={save(){stack.push([tx,ty])},restore(){[tx,ty]=stack.pop()},
   translate(x,y){tx+=x;ty+=y},scale(x,y){assert.equal(Math.abs(x),1);assert.equal(y,1)},
   drawImage(image,...args){calls.push({image,args,tx,ty})}};
  assert(field.draw(g,view,1280,0));
  const bg=calls.find(c=>c.image===art),npc=calls.find(c=>c.image===people&&c.args[0]===0&&c.args[1]===88);
  assert.deepEqual([bg.tx,bg.ty,...bg.args],[0-view,0,0,0]);
  check(size,map.width,map.height);
  assert.deepEqual(size,[map.width,map.height]);
  if(view>guard.x+48){assert(!npc);continue}
  assert.deepEqual([npc.tx,npc.ty+npc.args.at(-3)+npc.args.at(-1)],[guard.x-view,map.groundY]);
 }
});

test('칼데온 시가지 원본 배율, 카메라 전 구간과 동문 왕복 위치',()=>{
 const dist=path.join(__dirname,'dist'),maps=[{portals:[]}],ids={windhaven:0},links=[];
 const harbor=vm.runInNewContext(fs.readFileSync(path.join(dist,'maps/harbor.js'),'utf8')+'\nLeafHarbor',
  {window:{},Image:class{},p:{x:5400},StoryDialogue:{active:()=>true},Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(l=>l.from===id)}});
 harbor.install(maps,ids);
 const city=maps[ids.caldeonCity],gate=maps[ids.caldeonGate],f=city.leafField;
 const required=f.images(),art=f.enter();
 assert.equal(f.images(),required);
 assert.equal(f.enter(),art);
 assert.equal(city.width,10800);assert.equal(city.height,720);
 assert.equal(city.spring.x,city.width/2);assert.equal(city.groundY,574);
 const cottages=city.streetBuildings.filter(b=>b.kind.startsWith('cottage'));
 assert.equal(cottages.length,9);
 assert.equal(new Set(cottages.map(b=>b.kind)).size,4);
 for(const b of cottages){
  assert(city.fieldLinks.every(l=>Math.abs(l.x-b.x)>200));
  // Houses are scenery. Keep counters clear and check the smaller child sprite separately.
  assert(city.shops.every(n=>Math.abs(n.x-b.x)>160));
  assert(city.npcs.every(n=>Math.abs(n.x-b.x)>(n.npcId==='caldeonMilly'?83:160)));
  assert(Math.abs(city.spring.x-b.x)>310);
 }
 const milly=city.npcs.find(n=>n.npcId==='caldeonMilly');
 assert(city.shops.every(n=>Math.abs(n.x-milly.x)>n.rangeX+83));
 const [valley,road]=art;
 const neighbors=art.find(img=>img.src.endsWith('/avenue/neighbors.webp'));
 assert(neighbors);
 for(const img of art){
  [img.naturalWidth,img.naturalHeight]=dimensions(path.join(dist,img.src));
 }
 assert.equal(f.images(),art);
 assert(valley.naturalWidth>=1280&&valley.naturalHeight>=720);
 assert.equal(road.naturalHeight+508,720);
 const {width}=city;
 for(let view=0;view<=width-1280;view++){
  let x=0,y=0,scale=1,covered=0,sky=false;
  const stack=[];
  assert(f.draw({save(){stack.push([x,y,scale])},restore(){[x,y,scale]=stack.pop()},beginPath(){},ellipse(){},fill(){},fillRect(){},
   translate(a,b){x+=scale*a;y+=b},scale(a,b){assert.equal(Math.abs(a),b);scale*=a},
   drawImage(img,...args){
    assert.equal(Math.abs(scale),1); // Vector details can scale, image pixels stay native.
    if(img===neighbors){
     const [sx,sy,w,h,dx,dy,dw,dh]=args;
     assert(sx>=0&&sy>=0&&sx+w<=img.naturalWidth&&sy+h<=img.naturalHeight);
     assert(w===dw&&h===dh&&y+dy+h===y+1);
     assert(y>=538&&y<=564&&x>=-72&&x<=1352);
     return;
    }
    if(img.src.endsWith('/milly.webp')){
     assert.equal(x+view,milly.x);assert.equal(y+args[1]+args[3],574);assert.equal(args[2],34);return;
    }
    if(img.src.endsWith('/actors.webp')){assert.equal(args.length,8);return}
    assert.equal(args.length,2);
    const left=x+scale*args[0]-(scale<0?img.naturalWidth:0),right=left+img.naturalWidth;
    if(img===valley){assert(left<=0&&right>=1280&&y===0);sky=true}
    if(img===road){
     assert.equal(y,508);assert.equal(Math.max(0,left),covered);
     covered=Math.min(1280,right);
    }
   }},view,1280,0));
  assert(sky);assert.equal(covered,1280);
 }
 const entry=gate.fieldLinks.find(l=>l.to===city.storyId),exit=city.fieldLinks.find(l=>l.to===gate.storyId);
 assert.deepEqual([entry.arrival.x,entry.arrival.y,exit.x,exit.y],[10460,574,10610,574]);
 assert.deepEqual([exit.arrival.x,exit.arrival.y],[322,574]);
 for(const [a,b] of [[entry,exit],[exit,entry]])assert(Math.abs(a.arrival.x-b.x)>b.rangeX);
});

test('칼데온 왕궁 입구 원본 배율과 수호대 5명 접지 및 귀환',()=>{
 const dist=path.join(__dirname,'dist'),maps=[{portals:[]}],ids={windhaven:0},links=[];
 const harbor=vm.runInNewContext(fs.readFileSync(path.join(dist,'maps/harbor.js'),'utf8')+'\nLeafHarbor',
  {Image:class{},p:{x:900},StoryDialogue:{active:()=>true},Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(l=>l.from===id)}});
 harbor.install(maps,ids);
 const map=maps[ids.caldeonPalace],f=map.leafField,[art,people]=f.enter();
 assert.equal(art.src,'assets/story/roads30/caldeon-palace.webp');
 assert.equal(f.enter()[0],art);
 const size=dimensions(path.join(dist,art.src));
 assert.deepEqual(size,[map.width,map.height]);check(size,1800,720);
 const [w,h]=dimensions(path.join(dist,people.src));
 art.naturalWidth=size[0];people.naturalWidth=w;
 assert.equal(map.npcs.length,5);
 for(const view of [0,260,520]){
  const stack=[],feet=[];let x=0,y=0;
  const g={save(){stack.push([x,y])},restore(){[x,y]=stack.pop()},translate(a,b){x+=a;y+=b},scale(){},
   drawImage(img,...a){
    if(img===art)return assert.deepEqual([x,y,...a],[0-view,0,0,0]);
    assert(a[0]+a[2]<=w&&a[1]+a[3]<=h);
    if(a[5]+a[7]===0)feet.push([x,y]);
   }};
  assert(f.draw(g,view,1280,1));
  assert.deepEqual(feet,Array.from(map.npcs,n=>[n.x-view,map.groundY]));
 }
 const back=map.fieldLinks.find(e=>e.to==='caldeonCity'),entry=maps[ids.caldeonCity].fieldLinks.find(e=>e.to===map.storyId);
 for(const [a,b] of [[entry,back],[back,entry]])assert(Math.abs(a.arrival.x-b.x)>b.rangeX);
});

test('기사단 네 맵의 원본 배율, 이동 범위와 왕복 포탈',()=>{
 const dist=path.join(__dirname,'dist'),maps=[{portals:[]}],ids={windhaven:0},links=[];
 const harbor=vm.runInNewContext(fs.readFileSync(path.join(dist,'maps/harbor.js'),'utf8')+'\nLeafHarbor',
  {Image:class{},Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(l=>l.from===id)}});
 harbor.install(maps,ids);
 for(const [id,name] of [['Academy','academy'],['Commander','commander'],['Barracks','barracks'],['Yard','yard']]){
  const map=maps[ids['caldeon'+id]],f=map.leafField,[art]=f.enter();
  assert.equal(art.src,'assets/story/caldeon/'+name+'.webp');
  assert.equal(f.images()[0],art);
  const size=dimensions(path.join(dist,art.src));
  assert.deepEqual(size,[map.width,720]);check(size,map.width,map.height);
  art.naturalWidth=size[0];
  for(let view=0;view<=map.width-1280;view++){
   const calls=[];
   assert(f.draw({save(){},restore(){},translate(x,y){calls.push([x,y])},drawImage(...args){calls.push(args)}},view,1280,0));
   assert.deepEqual(calls,[[-view,0],[art,0,0]]);
  }
  if(id==='Barracks'){
   f.setNight(true);
   for(const view of [0,300,600]){
    const calls=[];
    assert(f.draw({save(){},restore(){},translate(x,y){calls.push([x,y])},drawImage(...a){calls.push(a)},
     fillRect(...a){calls.push([this.fillStyle,...a])}},view,1280,0));
    assert.deepEqual(calls,[[-view,0],[art,0,0],['rgba(4, 9, 30, 0.72)',0,0,1880,720]]);
   }
   assert.equal(f.enter()[0],art);assert(!f.isNight());
  }
  assert.equal(map.fieldLinks.length,id==='Academy'?4:1);
  for(const edge of map.fieldLinks){
   const other=maps[ids[edge.to]];
   assert(other.fieldLinks.some(e=>e.to===map.storyId));
   assert(edge.x>=edge.rangeX&&edge.x+edge.rangeX<=map.width);
   assert.equal(edge.y,map.groundY);
   assert.equal(edge.arrival.y,other.groundY);
   assert(edge.arrival.x>0&&edge.arrival.x<other.width);
   assert(other.fieldLinks.every(e=>Math.abs(edge.arrival.x-e.x)>e.rangeX));
  }
 }
});

test('칼데온 생활 주민은 움직여도 상점, 샘, 포탈과 대화에 간섭하지 않는다',()=>{
 const dist=path.join(__dirname,'dist'),source=fs.readFileSync(path.join(dist,'maps/harbor.js'),'utf8');
 for(const reduced of [false,true]){
  const maps=[{portals:[]}],ids={windhaven:0},links=[],p={x:0,y:574,hp:1};
  const world={Image:class{},p,MAPS:maps,started:true,menuOpen:false,matchMedia:()=>({matches:reduced}),
   StoryEvents:{active:()=>false},Story:{ids,npcName(){}},StoryDialogue:{active:()=>false},
   Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(l=>l.from===id)}};
  world.window=world;
  const harbor=vm.runInNewContext(source+'\nLeafHarbor',world);
  harbor.install(maps,ids);p.map=ids.caldeonCity;
  const city=maps[p.map],field=city.leafField,art=field.enter();
  const sheet=art.find(img=>img.src.endsWith('/neighbors.webp'));
  assert.equal(field.enter(),art);
  assert(!maps[ids.caldeonGate].leafField.enter().includes(sheet));
  // A late or failed decorative download must not stall the starterSceneImages gate.
  assert(!field.images().includes(sheet));
  assert.equal(field.images().length,art.length-1);
  const sourceURL=sheet.src;
  sheet.onerror();
  assert.equal(sheet.src,sourceURL+'?retry=1');
  assert.equal(sheet.onerror,null);
  sheet.complete=true;
  assert.equal(field.enter(),art);
  assert.equal(sheet.src,sourceURL);
  for(const img of art)[img.naturalWidth,img.naturalHeight]=dimensions(path.join(dist,img.src));
  assert.equal(field.images(),art);
  const reserved=[...city.npcs,...city.fieldLinks,city.spring],before=JSON.stringify(city.npcs);
  function sample(t){
   const all=[];
   for(let view=0;view<city.width;view+=1280){
    const span=Math.min(1280,city.width-view),stack=[];
    let x=0,y=0;
    const g={beginPath(){},ellipse(){},fill(){},fillRect(){},save(){stack.push([x,y])},restore(){[x,y]=stack.pop()},translate(a,b){x+=a;y+=b},scale(){},
     drawImage(img,sx,sy,w,h){
      if(img!==sheet||x<0||x>=span)return;
      assert(sx>=0&&sy>=0&&sx+w<=sheet.naturalWidth&&sy+h<=sheet.naturalHeight);
      p.x=view+x;
      if(sy>=324)assert(reserved.every(n=>Math.abs(n.x-p.x)>100));
      if(!city.npcs.some(n=>Math.abs(n.x-p.x)<=83))assert.equal(harbor.residentTalk(),false);
      all.push([p.x,y,sx,sy]);
     }};
    assert(field.draw(g,view,span,t));
   }
   assert.equal(all.length,29);
   const square=all.filter(([x])=>Math.abs(x-city.spring.x)<610);
   if(!t)assert.equal(square.filter(([x,,,sy])=>x<city.spring.x&&sy<324).length,2,'샘 왼쪽에서 뛰는 아이들');
   assert(square.some(([x,,,sy])=>x>city.spring.x&&sy===324),'샘 오른쪽의 신사');
   assert(square.some(([x,,,sy])=>x>city.spring.x&&sy>=713&&sy<959),'샘 오른쪽에서 빨래를 터는 주민');
   return all;
  }
  const first=sample(0);
  assert.notDeepEqual(sample(.5).map(n=>n[0]),first.map(n=>n[0]));
  const children=rows=>rows.filter(n=>n[3]<324).sort((a,b)=>a[3]-b[3]||a[1]-b[1]||a[0]-b[0]);
  const runs=children(first).map(([x])=>({min:x,max:x,x}));
  assert.equal(runs.length,6);
  for(let k=1;k<=(reduced?700:416);k++){
   const kids=children(sample(k/8));
   assert.equal(kids.length,6);
   kids.forEach(([x],i)=>{
    const r=runs[i];
    assert(Math.abs(x-r.x)<=(reduced?13:21),'달리는 동안 순간 이동 없음');
    r.min=Math.min(r.min,x);r.max=Math.max(r.max,x);r.x=x;
   });
  }
  assert(runs.every(r=>r.max-r.min>=2400),'아이마다 여러 건물을 지나 달린다');
  assert.equal(JSON.stringify(city.npcs),before);
  sheet.naturalWidth=0;
  assert(field.draw({save(){},restore(){},translate(){},scale(){},drawImage(img){assert.notEqual(img,sheet)}},9520,1280,0));
 }
});

test('칼데온 사자 분수의 물결은 세 물줄기 아래 수면에만 그린다',()=>{
 const dist=path.join(__dirname,'dist');
 const {LifeSpringArt}=vm.runInNewContext(fs.readFileSync(path.join(dist,'maps/windhaven-art.js'),'utf8')+'\nWindhavenArt',{});
 const [w,h]=dimensions(path.join(dist,'assets/story/caldeon/avenue/lion.webp'));
 const point={id:'spring_caldeon',x:w/2,baseY:h,y:h+19,art:'sprout'};
 let x=0,y=0;
 const stack=[],jets=new Set();
 const g=new Proxy({
  save(){stack.push([x,y])},restore(){[x,y]=stack.pop()},translate(dx,dy){x+=dx;y+=dy},
  createRadialGradient(){return {addColorStop(){}}},
  ellipse(cx,cy,rx,ry){
   if(y+cy>=300)return; // Interaction rings at the player's feet.
   assert.ok(y+cy-ry>=206&&y+cy+ry<=220);
   jets.add(cx+x);
  }
 },{get:(obj,key)=>obj[key]??(()=>{})});
 for(const state of ['idle','near'])for(let frame=0;frame<60;frame++){
  jets.clear();
  LifeSpringArt.paint(g,point,state,frame/20,0);
  assert.deepEqual([...jets],[64,165,266]);
  assert.equal(stack.length,0);
 }
});

test('생활관 먼지구름은 전용 시트의 일곱 동작을 쓰고 소멸 마지막 프레임까지 표시한다',()=>{
 const maps=[{portals:[]}],ids={windhaven:0},links=[];
 const api=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/maps/harbor.js'),'utf8')+';LeafHarbor',
  {Image:class{},p:{x:100},Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(l=>l.from===id)}});
 api.install(maps,ids);
 const field=maps[ids.caldeonBarracks].leafField,[,sheet]=field.enter();
 assert.equal(sheet.src,'assets/story/caldeon/dust.webp');
 const file=path.join(__dirname,'dist',sheet.src);
 assert.deepEqual(dimensions(file),[1664,2600]);
 assert.equal(fs.readFileSync(file.replace('.webp','.ogg')).toString('ascii',0,4),'OggS');
 sheet.naturalWidth=1664;
 const m={x:450,y:574,dust:true,dustIndex:0,alive:true},frames=[];
 const g={save(){},restore(){},translate(){},scale(){},drawImage(img,x,y,w,h,dx,dy){
  assert.equal(img,sheet);assert.deepEqual([w,h,dx,dy],[208,104,-104,-88]);
  frames.push(y/h*8+x/w);
 }};
 for(const t of [0,1,2,4,9])assert(field.slime(g,m,t,0,1280));
 m.dustHit=10;field.slime(g,m,10,0,1280);
 m.alive=false;
 for(const ticks of [32,1,0]){m.death=ticks/24;field.slime(g,m,11,0,1280)}
 assert.deepEqual(frames,[0,48,72,120,96,150,166,197]);
});

test('칼데온 시가지 주민 전원과 상점 주인은 동작 줄이기에서도 움직인다',()=>{
 const src=fs.readFileSync(path.join(__dirname,'dist/maps/harbor.js'),'utf8');
 for(const reduced of [true,false]){
  const maps=[{portals:[]}],ids={windhaven:0},links=[];
  const world={window:{},Image:class{},p:{x:5400},matchMedia:()=>({matches:reduced}),StoryDialogue:{active:()=>true},
   Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(l=>l.from===id)}};
  vm.runInNewContext(src+'\nLeafHarbor',world).install(maps,ids);
  const city=maps[ids.caldeonCity],f=city.leafField,images=f.enter();
  for(const image of images)image.naturalWidth=1;
  const street=images.find(i=>i.src.endsWith('/neighbors.webp')),actors=images.find(i=>i.src.endsWith('/actors.webp'));
  const child=images.find(i=>i.src.endsWith('/milly.webp')),heights=new Set();
  const poses=Array.from({length:29+city.shops.length},()=>new Set());
  for(let tick=0;tick<=80;tick++){
   let resident=0,part=0;
   const g={beginPath(){},ellipse(){},fill(){},fillRect(){},save(){},restore(){},translate(){},scale(){},drawImage(image,sx,sy,w,h,dx,dy){
    if(image===child){assert.equal(sy+h,0);heights.add(h)}
    if(image===street)poses[resident++].add([sx,sy].join());
    if(image===actors&&part++%2===1)poses[28+part/2].add([dx,dy].join());
   }};
   assert(f.draw(g,0,city.width,tick/8));
   assert.equal(resident,29);assert.equal(part,8);
  }
  assert.deepEqual([...heights].sort(),reduced?[82]:[82,83]);
  assert.deepEqual(poses.flatMap((frames,i)=>frames.size<2?[i]:[]),[], '정지한 NPC 번호 (동작 줄이기 '+reduced+')');
 }
});
