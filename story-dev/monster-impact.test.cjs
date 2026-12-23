'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const read=name=>fs.readFileSync(path.join(__dirname,'dist/maps',name+'.js'),'utf8');
const maps=[{portals:[]}],links=[],ids={windhaven:0};
const c={cam:0,W:1280,p:{x:100},Image:class{naturalWidth=1664},
 Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(v=>v.from===id)},
 WindForest:{makeAmbience(){},slimeImage(){}},drawFieldAtlas(){},matchMedia:()=>({matches:false})};
c.window=c;
vm.createContext(c);
vm.runInContext(read('roads30'),c);
const draw=c.LeafRoads.impact;
test('공통 피격은 짧은 방향성 효과만, 사망 시에는 별도 덧그림 없음',()=>{
 let sparks=0;
 const g={save(){},restore(){},scale(){},translate(){},rotate(){},fillRect(){sparks++},globalAlpha:1};
 for(const attrs of [{},{road:true},{storyMob:true},{storyBoss:true},{roadBoss:true},{site:{k:2}},{dust:true},{trialTarget:true}]){
  const m={x:250,y:574,hurt:.32,...attrs};
  for(let i=0;i<100;i++)draw(g,{...m,alive:false,death:i/60});
  assert.equal(sparks,0);
  for(let i=0;i<=32;i++)draw(g,{...m,alive:true,hurt:i/100});
  assert.equal(sparks>0,!attrs.dust&&!attrs.trialTarget);sparks=0;
 }
});
test('먼지구름 10마리의 피격 16장과 소멸 32장, 방향 고정, 종료 처리',()=>{
 const harbor=vm.runInContext(read('harbor')+'\nLeafHarbor',c);
 harbor.install(maps,ids);
 const field=maps[ids.caldeonBarracks].leafField;field.images();
 let side,frame;
 const g={save(){},restore(){},translate(){},scale(d){side=d},drawImage(img,x,y,w,h){frame=x/w+8*y/h}};
 for(let i=0;i<10;i++){
  const m={x:200+i*70,y:574,dust:true,dustHit:0,dustIndex:i,hitDir:i%2?1:-1};
  for(let j=0;j<=48;j++){
   frame=null;side=1;c.p.x=j%2?50:1000;m.alive=j<16;m.death=(48-j)/24;
   field.slime(g,m,(j+.1)/24,0,1280);draw(g,m);
   assert.equal(frame,j===48?null:150+j);
   if(j<48)assert.equal(side,m.hitDir);
  }
 }
});
test('레온 수련장 허수아비는 타격 후 반동과 볏짚만 남겼다가 제자리로 돌아온다',()=>{
 const training=vm.runInContext(read('leon-training').replace('return Object.freeze({forMap,ambience,strike})','return {forMap,ambience,strike,dummy}')+'\nLeonTraining',c);
 training.forMap([]).images();
 let bits=0,angles=[];
 const g={save(){},restore(){},translate(){},rotate(v){angles.push(v)},ellipse(){},beginPath(){},fill(){},fillRect(){bits++}};
 training.strike({x:260,y:574},1,90,10);training.dummy(g,10.06);
 assert(angles[0]>0&&bits>=16);
 bits=0;angles=[];training.dummy(g,11.1);assert.equal(angles[0],0);assert.equal(bits,0);
});
test('물안개 계곡부터 성소 앞까지 네 종의 전용 사망 모션 36장',()=>{
 Object.assign(c,{H:720,fieldArtScale:{monster:1},StoryCamera:{lift:()=>0,left:()=>0}});
 const hunt=vm.runInContext(read('ascent-hunt')+'\nAscentHunt',c);
 for(let k=0;k<4;k++){
  const frames=[],g={save(){},restore(){},translate(){},scale(){},globalAlpha:1,drawImage(_,x,y,w,h){frames.push(y/h*10+x/w)}};
  for(let j=0;j<36;j++)hunt.draw(g,{site:{k},x:480,y:574,alive:false,death:.58*(1-(j+.5)/36)},0);
  assert.deepEqual(frames,Array.from({length:36},(_,i)=>108+i));
 }
});
