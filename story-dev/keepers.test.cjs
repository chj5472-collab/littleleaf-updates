'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const local=fs.existsSync(path.join(__dirname,'changes.json'))&&fs.existsSync(path.join(__dirname,'keepers.js'));
const dist=path.resolve(__dirname,local?'../../review-current/story-dev/dist/events':'dist/events');
const read=name=>fs.readFileSync(path.join(dist,name+'.js'),'utf8');
let source=read('finale');
if(local){
 const changes=require('./changes.json');
 for(const [a,b] of changes){
  if(source.includes(b))continue;
  assert.equal(source.split(a).length-1,1,'patch target: '+a.slice(0,40));
  source=source.replace(a,b);
 }
}
const scripts=[read('last-leaf'),read('return-road'),local?fs.readFileSync(path.join(__dirname,'keepers.js'),'utf8'):read('keepers'),source]
 .map((s,i)=>new vm.Script(s,{filename:['last-leaf','return-road','keepers','finale'][i]+'.js'}));
const roster={warrior:['darkKnight','bladeDancer','paladin'],archer:['shadowArcher','heavyArcher','mechanic'],mage:['elementalMaster','druid','scholar','yokai'],fighter:['qigong','wildcard','breaker']};
function game(){
 const p={x:550,y:574,level:60,hp:500,mp:200,job:'mage',secondJob:'scholar',story:{journal:{}}};
 const context=vm.createContext({
  p,W:1280,GROUND:574,WORLD:1710,time:0,immune:0,mobs:[],MAPS:[],platforms:[],started:true,menuOpen:null,activeCharacterSlot:0,
  spawn:(x,y)=>({x,y,base:y,home:x,seed:.2,facing:1,hurt:0,alive:true}),
  xpToNextLevel:()=>5000,Windhaven:{data:{springs:{}}},Story:{ids:{},paused:false},StoryCamera:{left:()=>210},
  leafSound:{play(){}},msg(){},hud(){},maxHP:()=>800,maxMP:()=>600,
  Image:class{naturalWidth=617;naturalHeight=408},drawFireballBurn(){},drawMobHealth(){}
 });
 context.window=context;for(const script of scripts)script.runInContext(context);
 context.LeafFinale.install(context.MAPS,context.Story.ids);
 return context;
}
function setup(g,c,choice=undefined,x=770){
 const p=g.p;g.time=0;g.immune=0;
 p.hp=500;p.mp=200;p.x=x;p.y=g.GROUND;p.map=g.Story.ids['finale_'+c+'_4'];
 const b={step:4,boss:0,clues:[0,1,2]};
 if(choice!==undefined)b.response=choice;
 const arc=p.story.journal.finale={chapter:c,books:[],ended:false};
 arc.books[c]=b;g.LeafFinale.enter();
 return g.mobs[0];
}
const json=s=>JSON.parse(JSON.stringify(s));
const readState=(g,m)=>g.LeafKeepers.state(m);
function start(g,m,phase=1){
 g.time+=g.LeafKeepers?.carry(m)||0;
 m.hp=m.maxHP*(phase===1 ? .66 : .33);
 assert.equal(g.LeafFinale.strike(m,.02),false);
 assert(m.warn,'expected telegraph');
 return readState(g,m);
}
function update(g,m,dt){
 g.time+=dt;g.immune=Math.max(0,g.immune-dt);
 return g.LeafFinale.strike(m,dt);
}
// Normal walk and jump only. Simulate the same ground and 1550 px/s² fall as game.js.
function follow(g,m,dt=.04){
 let vy=0,hit=false,frames=0;
 const p=g.p,w=m.warn;
 while(m.warn&&frames++<300){
  const t=readState(g,m)?.target;
  if(t){
   const d=t.x-p.x;
   p.x+=Math.sign(d)*Math.min(Math.abs(d),dt*260);
   if(t.air&&Math.abs(d)<120&&p.y===574)vy=-650;
  }else if(w.t<.54&&p.y===574&&w.zones.some(([x,r])=>Math.abs(x-p.x)<r))vy=-650;
  vy+=1550*dt;p.y+=dt*vy;if(p.y>=574){p.y=574;vy=0}
  hit=update(g,m,dt);
 }
 assert(frames<300);
 return hit;
}
test('Six keepers × three response states × two warnings across every second job',()=>{
 const g=game(),moves=new Set();
 let count=0;
 for(const [job,list] of Object.entries(roster))for(const secondJob of list){
  Object.assign(g.p,{job,secondJob});
  for(let c=0;c<6;c++)for(const choice of [0,1,undefined]){
   const m=setup(g,c,choice,[38,810,1665][count%3]);
   if(g.p.x<40)m.x=m.home=830;
   const original=json(g.p.story);
   for(const phase of [1,2]){
    const s=start(g,m,phase);
    assert.equal(s.phase,phase);assert.equal(s.response,choice??2);
    assert.equal(s.mode,'playing');assert(s.target);
    assert(m.warn.delay>=3&&m.warn.delay<4);moves.add(s.move);
    const before=m.warn;
    assert.equal(follow(g,m,count%4===1 ? .08 : .04),false);
    const done=readState(g,m);
    assert.equal(done.mode,'good',JSON.stringify({c,choice,phase,secondJob,done,before}));
    assert(Math.abs(m.cd-(2.8-.55*phase+1.5))<1e-6);
    assert.equal(done.at,done.total);
    // A retained stale warning cannot pay twice.
    const cd=m.cd;g.LeafKeepers.end(m,before);assert.equal(m.cd,cd);
    assert.deepEqual(json(g.p.story),original);
    g.p.y=574;count++;
   }
  }
 }
 assert.equal(count,468);assert.equal(moves.size,10);
});
test('Only the two threshold warnings change, never their attack patterns, raw damage or kill receipts',()=>{
 const g=game(),off=game();delete off.LeafKeepers;
 for(let c=0;c<6;c++)for(let cycle=0;cycle<6;cycle++){
  const m=setup(g,c),other=setup(off,c);
  m.cycle=other.cycle=cycle;
  m.hp=m.maxHP*.67;other.hp=other.maxHP*.67;
  m.cd=other.cd=0;g.LeafFinale.strike(m,.03);off.LeafFinale.strike(other,.03);
  assert.equal(readState(g,m),undefined);assert.deepEqual(json(m.warn),json(other.warn));
  m.hp=m.maxHP*.66;
  assert(!readState(g,m));
  while(m.warn)update(g,m,.04);while(other.warn)update(off,other,.04);
  start(g,m);other.hp=other.maxHP*.66;off.LeafFinale.strike(other,.02);
  assert.equal(m.warn.k,other.warn.k);assert.deepEqual(json(m.warn.zones),json(other.warn.zones));
  const a=update(g,m,5),b=update(off,other,5);
  assert.equal(a,b);assert.equal(m.cd,other.cd);
  assert.equal(readState(g,m).mode,'miss');
  update(g,m,4);assert(m.warn.delay<1.4);assert.equal(readState(g,m),undefined);
  assert.equal(g.p.story.journal.finale.books[c].step,4);
 }
});
test('Skipped phase, death, map re-entry, unreported wins and deep/rematch bosses',()=>{
 const g=game(),m=setup(g,3,1);
 assert.equal(start(g,m,2).phase,1);
 follow(g,m);update(g,m,5);assert.equal(readState(g,m).phase,2);
 g.p.hp=0;assert(!readState(g,m));g.p.hp=500;
 g.LeafFinale.enter();assert(!readState(g,m));
 const next=g.mobs[0];assert.notEqual(m,next);assert(!readState(g,next));
 assert.equal(start(g,next).phase,1);
 for(const excluded of ['deep','finaleRematch','won','ended','wrongRoom','wrongBook']){
  const a=setup(g,2);const arc=g.p.story.journal.finale;
  if(excluded==='won')arc.books[2].boss=1;
  else if(excluded==='ended')arc.ended=true;
  else if(excluded==='wrongRoom')g.p.map=g.Story.ids.finale_2_3;
  else if(excluded==='wrongBook')arc.books[2].step=5;
  else a[excluded]=true;
  assert(!start(g,a));assert(a.warn.delay<1.4);
 }
});
test('Arrival gifts, immunity, cancelled attacks and armor break stay independent',()=>{
 const g=game();
 for(const [c,choice] of [[1,0],[1,1],[2,0],[2,1],[3,0],[3,1],[4,0],[4,1],[5,0],[5,1]]){
  const m=setup(g,c,choice);
  g.LeafAfterword={help:()=>({choice,aid:'도움'})};
  start(g,m);
  const a=g.LeafReturnRoad.gift(m);assert(a);
  assert(g.LeafFinale.talk());assert(m.giftUsed);assert(!g.LeafReturnRoad.gift(m));
  if(a.kind==='hush'){
   assert.equal(readState(g,m).mode,'gift');assert(!m.warn);assert.equal(m.cd,4);
  }else{
   assert.equal(readState(g,m).mode,'playing');
   if(a.kind==='seal')assert.equal(m.brokenUntil,6);
   if(a.kind==='shelter')assert.equal(g.immune,4);
   follow(g,m);assert.equal(readState(g,m).mode,'good');
   if(a.kind==='seal')assert.equal(m.brokenUntil,6);
  }
 }
 // Complete a motion but deliberately stay in the attack's red zone.
 const m=setup(g,0,0);m.cycle=1;g.immune=10;
 start(g,m);assert.equal(m.warn.k,2);
 g.p.x=readState(g,m).target.x;g.p.y=480;update(g,m,.05);
 assert.equal(readState(g,m).at,1);
 g.p.x=m.x;g.p.y=574;assert.equal(update(g,m,4),false);
 assert.equal(readState(g,m).mode,'miss');assert.equal(m.cd,2.8-.55);
});
test('Drawing with and without decoded art keeps world and screen coordinates finite',()=>{
 const g=game();let stack=0,atlas=0,panels=0;
 const valid=(...v)=>assert(v.every(Number.isFinite),v.join(','));
 g.ctx={save(){stack++},restore(){stack--},globalAlpha:1,translate:valid,scale:valid,
  drawImage(img,...v){valid(...v);if(img.src.includes('relic-'))atlas++},
  fillRect:valid,fillText(line,x,y,width){assert(line);valid(x,y);if(width){valid(width);panels++}}};
 for(const w of [960,1280])for(let c=0;c<6;c++){
  g.W=w;const m=setup(g,c,undefined);start(g,m);
  g.LeafFinale.drawEnemy(m);g.LeafKeepers.paint(g.ctx,m,()=>null);
  follow(g,m);g.LeafFinale.drawEnemy(m);
  start(g,m,2);g.LeafFinale.drawEnemy(m);follow(g,m);g.LeafFinale.drawEnemy(m);
  assert.equal(stack,0);
 }
 assert.equal(atlas,48);assert(panels>100);
});

test('Fast burst crossing 33% during the first tell retains only the earned 1.5 seconds',()=>{
 const g=game(),m=setup(g,2);
 start(g,m);
 m.hp=m.maxHP*.30;
 assert.equal(follow(g,m),false);assert.equal(readState(g,m).mode,'good');
 assert(Math.abs(g.LeafKeepers.carry(m)-1.5)<1e-6);
 for(let i=0;i<13;i++)update(g,m,.1);
 assert(!m.warn&&m.phase===2);assert(g.LeafKeepers.carry(m)>.19);
 for(let i=0;i<4&&!m.warn;i++)update(g,m,.1);
 assert(m.warn);assert.equal(readState(g,m).phase,2);
 assert.equal(g.LeafKeepers.carry(m),0);
});

test('Only memory phase toasts are suppressed. Gift, nameplate and story panel stay in separate rows',()=>{
 const g=game(),toasts=[],labels=[];
 g.msg=v=>toasts.push(v);
 const stack=[];
 let y=0;
 g.ctx={globalAlpha:1,save(){stack.push(y)},restore(){y=stack.pop()},translate(x,dy){y+=dy},scale(){},
  drawImage(){},fillRect(){},measureText(s){return {width:s.length*15}},
  fillText(s,x,dy){labels.push({text:String(s),y:y+dy})}
 };
 for(const c of [4,5])for(const choice of [0,1])for(const W of [960,1280]){
  g.W=W;const m=setup(g,c,choice);
  g.LeafAfterword={help:()=>({choice,aid:'구해 온 전갈'})};
  const last=toasts.length;
  for(const phase of [1,2]){
   start(g,m,phase);
   assert.equal(toasts.length,last);
   labels.length=0;g.LeafFinale.drawEnemy(m);
   assert.equal(stack.length,0);
   const gift=labels.find(t=>t.text.includes('구해 온 전갈'));
   const hp=labels.find(t=>t.text.includes(m.name));
   const note=labels.find(t=>t.text.includes(readState(g,m).name));
   assert.equal(gift?.y,141);assert.equal(hp?.y,102);assert.equal(note?.y,169);
   assert(note.y-gift.y>=24);
   if(phase===2){
    assert(g.LeafFinale.talk());labels.length=0;g.LeafFinale.drawEnemy(m);
    assert(labels.some(t=>t.y===141));assert(labels.some(t=>t.y===169));
   }
   follow(g,m);
  }
 }
 for(const key of ['deep','finaleRematch']){
  const m=setup(g,2);m[key]=true;
  const before=toasts.length;start(g,m);
  assert.equal(toasts.length,before+1);assert.match(toasts.at(-1),/두 번째 기억/);
 }
});
