const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=process.argv[2],s=fs.readFileSync(dir+'/fighter.js','utf8');
const code=s.slice(s.indexOf('// Final uppercut only.'),s.indexOf('function drawUpperSheet'));
vm.runInNewContext(code+`
const p={x:1500,y:574,dir:1},WORLD=3400,GROUND=574,H=720,W=1280,cam=860;
const leafSound={play(){}},isBreaker=()=>true,monsterHitHeight=()=>50,monsterHitHalfWidth=()=>12,basicPower=()=>100;
let grabFollowTarget=null,grabFollowSeconds=0,jobFX=[],platforms=[],mobs=[],hits=[],drawn=[];
function fx(kind,x,y,dir,life){jobFX.push({kind,x,y,dir,max:life,life});}
function damageMob(m,id,dir,n){hits.push([m,n]);}
function breakerBlastContact(){}
function portraitLayer(id){return {naturalWidth:1,id:Number(id)};}
const ctx={save(){},translate(){},scale(){},restore(){},drawImage(im){drawn.push(im.id);}};
assert.equal(upperFrames.length,48);
assert.equal(upperWidth,780);assert.equal(upperHeight,752);
for(const [x,y,w,h] of upperFrames)assert(x>=0&&y>=0&&w>0&&h>0&&x+w<=780&&y+h<=752);
for(const dir of [1,-1])for(const floor of [574,340])for(const linked of [true,false])for(const dt of [1/60,.033,.19,1.4]){
 p.x=1500;p.y=floor;p.dir=dir;
 const m={x:p.x+dir*100,y:floor,base:floor,alive:true};
 platforms=[{x:300,w:2500,y:floor}];jobFX=[];hits=[];mobs=[m];if(linked)grabFollowTarget=m;
 const a={kind:'groundUpper',rank:11,elapsed:0};startGroundUpper(a,m);
 const target=(dx,dy)=>({x:1500+dir*(335+dx),y:floor-dy,alive:true});
 const front=target(482,0),rear=target(-295,0),high=target(0,710),far=target(510,0),above=target(0,721);
 mobs.push(front,rear,high,far,above);
 do{a.elapsed+=dt;advanceGroundUpper(a);}while(!a.finished);
 advanceGroundUpper(a);
 assert.equal(hits.filter(([e,n])=>e===m&&n===100).length,3);
 const end=hits.filter(([,n])=>n===500).map(([e])=>e);
 assert.equal(end.length,4);assert(end.includes(front)&&end.includes(rear)&&end.includes(high)&&end.includes(m));
 for(let i=0;i<12;i++)mobs.push(target(i,0));assert.equal(groundUpperTargets(a,296,484,720).length,5);
 const blasts=jobFX.filter(f=>f.kind==='upperEruption');assert.equal(blasts.length,1);
 const f=blasts[0];drawn=[];
 for(let i=0;i<48;i++){
  f.life=f.max-i/60;drawUpperEruption(f,1-f.life/f.max);
  const offset=upperCameraShift(a);assert(Number.isFinite(offset)&&offset>=0);
 }
 assert.equal(new Set(drawn).size,48);
}
`,{assert});
for(let i=0;i<48;i++)assert(fs.statSync(dir+'/assets/breaker-upper/'+i+'.webp').size>100);
console.log('PASS Ground Uppercut: 32 casts, both directions, floors and combos, 3 scrapes + 1 finisher, 5 targets, doubled bounds and 48 frames');
