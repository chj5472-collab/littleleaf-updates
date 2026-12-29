'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const scenes={};
const art={panel(){},gem(){},person(){}};
const town={art,register(c,d){assert.ok(!scenes[c]);scenes[c]=d}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/events/town-hearth.js'),'utf8'),{window:{LeafTownDays:town}});
const g={fillRect(){},createRadialGradient(){return {addColorStop(){}}}};
const env={actor(){},label(v,x,y){assert.ok(v&&x>=0&&x<960&&y>=0&&y<376,v)},time:0,key:'SPACE'};
const copy=x=>JSON.parse(JSON.stringify(x));
const keys=['left','right','up','down','use'];

function guide(d,s,stop=3,inspect=false){
 for(let n=0;n<110;n++){
  if(s.step===stop)return n;
  const cmd=d.advice(s);
  assert.ok(keys.includes(cmd));
  if(inspect){
   assert.ok(d.hint(s,env)&&d.help(s,env));
   d.draw(g,s,env);
   const old=copy(s),r=d.act(old,cmd,env);
   assert.ok(d.valid(old));
   const step=s.step,actual=d.act(s,cmd,env);
   assert.equal(JSON.stringify(old),JSON.stringify(s));
   assert.equal(actual.won,r.won);
   assert.ok(s.step>=step&&s.step<=step+1);
   if(!actual.won)continue;
  }else if(!d.act(s,cmd,env).won)continue;
  assert.equal(s.step,2);
  assert.ok(d.valid(s));
  return n+1;
 }
 assert.fail(JSON.stringify(s));
}
for(const c of [4,5]){
 const d=scenes[c];
 test(d.title+' · 키 안내와 저장 재개, 모든 단계 그리기',t=>{
  const s=d.initial(env);
  assert.ok(d.valid(s));
  assert.equal(d.goals.length,3);
  const count=guide(d,s,3,true);
  t.diagnostic(count+'회');
  assert.ok(count>=20&&count<=50);
  assert.ok(d.keepsake(s).length<=8);
  d.draw(g,s,env);
  assert.ok(d.act(s,'use',env).won);
 });
 test(d.title+' · 각 단계에서 임의 변경 후 안내로 해결',()=>{
  let seed=6138;
  for(let step=0;step<3;step++){
   const base=d.initial(env);
   guide(d,base,step);
   assert.equal(base.step,step);
   for(let i=0;i<120;i++){
    const s=copy(base);
    for(let j=0;j<i%31;j++){
     seed=(Math.imul(seed,1664525)+1013904223)>>>0;
     if(d.act(s,keys[(seed>>>8)%5],env).won)break;
    }
    assert.ok(d.valid(s));
    guide(d,copy(s));
   }
  }
 });
 test(d.title+' · 마우스만으로 재개부터 완료까지',()=>{
  const s=d.initial(env);
  for(let n=0;n<80;n++){
   const k=d.advice(s),x=112+184*s.at;
   const button=k==='use'?[820,340]:[x+({up:-63,down:63,left:-184,right:184})[k],282];
   const cmd=d.click(s,...button);
   assert.equal(cmd,c===4&&k==='down'?'up':k);
   const r=d.act(s,cmd,env);
   if(c===4&&k==='down')d.act(s,d.click(s,...button),env);
   if(r.won)return;
  }
  assert.fail('mouse completion');
 });
}
test('모종은 그늘을 나누거나 차양을 덮을 수 있다',()=>{
 const d=scenes[4],base=d.initial();
 guide(d,base,2);
 const souvenirs=new Set();
 for(const style of [0,2]){
  const s=copy(base);
  s.canopy=[1,style,1,1,2];
  assert.ok(d.act(s,'use',env).won);
  assert.ok(d.valid(s));
  souvenirs.add(d.keepsake(s));
  s.canopy[0]=0;
  assert.ok(!d.valid(s));
 }
 assert.equal(souvenirs.size,2);
});
test('어느 창에 등을 걸어도 내 자리에 앉고, 빵의 합계는 보존된다',()=>{
 const d=scenes[5],base=d.initial();
 guide(d,base,1);
 const invalid=copy(base);
 invalid.bread[0]++;
 assert.ok(!d.valid(invalid));
 const broken=copy(base);
 broken.bench[1]=broken.bench[0];
 assert.ok(!d.valid(broken));
 guide(d,base,2);
 const souvenirs=new Set();
 for(const window of [0,1]){
  const s=copy(base);
  while(s.at>window)d.act(s,'left',env);
  assert.ok(!d.act(s,'use',env).won);
  assert.equal(s.light,window);
  guide(d,s);
  assert.equal(s.bench[s.at],4);
  souvenirs.add(d.keepsake(s));
 }
 assert.equal(souvenirs.size,2);
});

test('마을 소품 · 첫 방문과 두 마무리에 따라 달라지고 중앙 80px 안에 그린다',()=>{
 for(const c of [4,5]){
  const pictures=new Set();
  for(const mark of [null,0,1]){
   const s=mark===null?null:c===4?{canopy:[1,mark*2,1,1,2]}:{bench:[0,1,2,3,4],light:mark};
   const pixels=[];
   scenes[c].souvenir({fillRect(x,y,w,h){
    assert.ok(x>=8&&y>=8&&x+w<=88&&y+h<=88,JSON.stringify({x,y,w,h}));
    assert.match(this.fillStyle,/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    pixels.push([x,y,w,h,this.fillStyle]);
   }},s,0);
   pictures.add(JSON.stringify(pixels));
  }
  assert.equal(pictures.size,3);
 }
});
