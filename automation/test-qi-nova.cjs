const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const dir=process.argv[2],read=name=>fs.readFileSync(dir+'/'+name+'.js','utf8');
const f=read('fighter'),data=read('jobs-data');
const part=(a,b)=>f.slice(f.indexOf(a),f.indexOf(b,f.indexOf(a)));
const calls=[],ctx=new Proxy({drawImage(img){calls.push(img.key);},createRadialGradient(){return {addColorStop(){}};}},{get:(o,k)=>o[k]??(()=>{})});
vm.runInNewContext(data+'\n'+part('const qiPalmOffsets','function qiPalmOrigin')+part('// Spirit Bomb uses','function orbitCardPose')+part('function azureGlow','function drawAzurePose')+`
const p={job:'fighter',secondJob:'qigong',level:60,x:960,y:574,jobSkills:{spiritBomb:1}},W=1280,H=720,WORLD=3500,GROUND=574,cam=320,fieldArtScale={player:.85};
const leafSound={play:n=>sounds.push(n)},custom={},$=()=>null,portraitLayer=key=>({key,naturalWidth:400});
const monsterHitHeight=()=>65,monsterHitHalfWidth=()=>20;
function basicPower(){return 100;}function damageMob(m,id,d,v){hits.push(v);}
let platforms=[],mobs=[],hits=[],sounds=[];
assert.equal(spiritBurstSize,884);assert.equal(novaRects.length,48);
for(const gender of ['female','male'])for(const dir of [-1,1])for(const floor of [574,346])for(const dt of [1/120,1/60,.05,.39,1.2]){
 custom.gender=gender;p.y=floor;hits=[];sounds=[];calls.length=0;
 platforms=floor===574?[]:[{x:500,w:920,y:floor}];
 mobs=Array.from({length:12},(_,i)=>({x:p.x+dir*(310+i),y:floor,alive:true}));
 const a={kind:'spiritBomb',elapsed:0,dir};beginSpiritBomb(a);
 do{
  a.elapsed+=dt;updateSpiritBomb(a);
  const shift=spiritCameraShift(a);assert.ok(Number.isFinite(shift));
  if(a.elapsed>=spiritLift&&a.elapsed<spiritRelease)assert.ok(spiritChargeCenter(a,a.elapsed).y+shift-spiritChargeSize(a.elapsed)*.46>0);
  drawSpiritEffects(a);
 }while(a.elapsed<a.duration);
 assert.equal(a.pulses,8);assert.equal(hits.length,100);
 assert.ok(hits.slice(0,20).every(v=>v===700));assert.ok(hits.slice(20).every(v=>v===500));
 assert.equal(p.y,floor);assert.equal(a.palms.length,2);assert.equal(a.shot.ground,floor);
 assert.ok(a.palms.every(s=>s.hit&&s.ground===floor));
 assert.equal(sounds.filter(s=>s==='spiritBlast').length,1);
 if(dt<=1/60)assert.equal(new Set(calls.filter(k=>k.startsWith('nova-'))).size,48);
}
`,{assert,window:{},ctx,calls});
for(let i=0;i<48;i++)assert(fs.statSync(dir+'/assets/qi-ult/nova-'+i+'.webp').size>100);
console.log('PASS 40 casts: both directions and genders, two floors, 48 frames, camera, 1+1+8 hits, 10 targets, repeat and long frames');
