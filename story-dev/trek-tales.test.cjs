'use strict';
// The shared runtime tests exercise player controls. These checks tie the
// two stories to the actual previous witness, local artwork and terrain.
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const staged=fs.existsSync(path.join(__dirname,'trek.js'));
const root=staged?path.resolve(__dirname,'../../review-current/story-dev'):__dirname;
const events=path.join(root,'dist/events'),src=staged?__dirname:events;
const {world}=require(path.join(root,'second-sim.cjs'));
function run(scope,dir,name){
 const filename=path.join(dir,name+'.js');
 vm.runInNewContext(fs.readFileSync(filename,'utf8'),scope,{filename});
}
const c=world('archer'),data=new Map(),codas={};
run(c,src,'trek');run(c,src,'trek-art');run(c,events,'witnesses');run(c,events,'road-voices');
for(const part of ['near','far'])run({window:{LeafReunion:{register(k,v){codas[k]=v}}}},events,'voices-'+part);
for(const job of ['archer','fighter'])run({window:{LeafTrek:{register(key,i,s){
 const id=key+':'+i;assert(!data.has(id));c.LeafTrek.register(key,i,s);
 const m=c.MAPS.find(m=>m?.journey?.key===key&&m.journey.i===i);
 assert(m?.journey.hunt);assert.equal(m.journey.job,job);
 data.set(id,{key,i,m,s});
}}}},src,'trek-'+job);
// Each pair ties one detail in the receipt to one detail in the follow-up.
// Do not silently swap left/right branches or assume a skipped decision.
const links={
 'pinewatch:2':[['약초포','약초포'],['손목','손목']],
 'pinewatch:5':[['덧문','덧문'],['놋쇠판','놋쇠판']],
 'reedveil:2':[['부레','부레'],['널빤지','널빤지']],
 'reedveil:5':[['발가락','발가락'],['종이함','종이함']],
 'saltflight:2':[['깃발','깃발'],['수레','수레']],
 'saltflight:5':[['고래','고래'],['별명','별명']],
 'emberstep:2':[['놋대야','놋대야'],['돌판','돌판']],
 'emberstep:5':[['쇳조각','쇳조각'],['쐐기','쐐기']],
 'tidebreak:2':[['무릎','무릎'],['소라','소라']],
 'tidebreak:5':[['식힘통','식힘통'],['재받이','재받이']],
 'cinderpit:3':[['판정판','판정판'],['장막','장막']],
 'cinderpit:4':[['접힌 의자','접힌 의자'],['옷 갈아입고','옷 갈아입고']],
 'nightpine:5':[['밧줄','밧줄'],['장치','장치']],
 'openhand:5':[['손톱','손톱'],['찻잔','찻잔']],
 'openhand:4':[['종이','탁본'],['뒷장','뒷장']],
 'cinderpit:5':[['바구니','바구니'],['수건','수건']]
};
function short(text,n){
 assert.equal(typeof text,'string');assert(text.trim()&&text===text.trim()&&text.length<=n,text);
 assert(!/[\n\r]|undefined|NaN|^@@/.test(text),text);
}
function checkLines(arr,lo,hi){
 assert(arr.length>=lo&&arr.length<=hi);
 for(const word of arr){short(word,55);assert(word.replace(/^@/,'').trim())}
}
function art(key,name){
 short(name,8);
 const cell=c.LeafTrekArt.code(key,name);
 assert(Number.isInteger(cell)&&cell>=0&&cell<=615&&cell%100<16,key+' '+name);
}
test('궁수·격투가 · 기존 갈림길과 보스 직전 사냥터의 두 갈래',()=>{
 const expected=[];
 for(const job of ['archer','fighter'])for(const k of c.LeafJobChapters.paths[job].slice(0,3)){
  const hunts=c.MAPS.filter(m=>m?.journey?.key===k&&m.journey.hunt).sort((x,y)=>x.journey.i-y.journey.i);
  assert.equal(hunts.length,4);
  for(const h of [hunts[1],hunts[3]])expected.push(k+':'+h.journey.i);
 }
 expected.push('cinderpit:4','openhand:4','nightpine:5','openhand:5');
 assert.deepEqual([...data.keys()].sort(),expected.sort());assert.equal(data.size,16);
 assert.equal(new Set([...data.values()].map(x=>x.s.title)).size,16);
});
for(const [id,{key,i,m,s}] of data){
 const all=c.LeafWitnesses[key],prior=all[i-2],current=all[i-1];
 const familiar=new Set([prior,current].flatMap(w=>[...w.intro,...w.choices.flatMap(b=>[...b.start,...b.end,b.echo])])
  .concat(Object.values(c.LeafRoadVoices[key]).flat(),codas[key].intro,codas[key].ending).map(t=>Array.isArray(t)?t[1]:t.replace(/^@/,'')));
 test(m.name+' · 새 장면과 구 저장 대사',()=>{
  short(s.title,12);checkLines(s.intro,3,6);checkLines(s.legacy,1,2);
  assert(c.LeafRoads.dialogueFace(s.npc),s.npc);
  assert.notEqual(s.npc,current.npc,'Keep the next witness entrance distinct');
  assert(!/아까.{0,10}(골랐|했죠|해 주|보셨|쏘셨|기억)/.test(s.legacy.join(' ')));
  assert.equal(c.LeafTrek.route(m,null),c.LeafTrek.route(m,0));
  const [a,b]=s.routes;assert.notEqual(a.brief,b.brief);
  assert.notDeepEqual(a.steps.map(x=>x.at),b.steps.map(x=>x.at));
  assert.notDeepEqual(a.steps.map(x=>x.action),b.steps.map(x=>x.action));
  assert.notDeepEqual(a.ending,b.ending);
 });
 for(const [pick,b] of s.routes.entries())test(m.name+' · '+prior.choices[pick].text+' 이후의 동선과 소품',()=>{
  const [past,present]=links[id][pick],w=prior.choices[pick];
  assert([w.text,w.target,...w.start,...w.end,w.echo].join(' ').includes(past),past);
  assert(b.lead.join(' ').includes(present),present);
  checkLines(b.lead,2,4);checkLines(b.ending,2,4);checkLines([b.brief],1,1);
  const direct=b.steps.flatMap(t=>t.lines);assert(!direct.includes(b.brief));
  for(const word of [...s.intro,...s.legacy,...b.lead,...direct,b.brief,...b.ending]){
   assert(!familiar.has(word.replace(/^@/,'')),'repeated '+word);
  }
  const itinerary=c.LeafTrek.route(m,pick);
  assert.equal(itinerary.length,b.steps.length);
  const sites=new Set(itinerary.map(t=>t.at));
  assert.equal(sites.size,itinerary.length);assert(sites.has('L')&&sites.has('R'));
  let carrying='';
  for(const [idx,t] of itinerary.entries()){
   const before=itinerary[idx-1];
   short(t.label,18);checkLines(t.lines,1,3);art(key,t.object);
   assert(t.x>=t.left+68&&t.x<=t.right-68);
   if(before)assert(Math.abs(t.x-before.x)>120||t.y!==before.y);
   if(t.climb){
    assert(m.platforms.some(p=>p.x===t.left&&p.x+p.w===t.right&&p.y===t.y));
    assert(Math.abs(t.x-t.climb.x)>=110);
    if(t.action==='jump')assert(!m.platforms.some(p=>p.y<t.y&&p.y>=t.y-150&&p.x<=t.x&&t.x<=p.x+p.w),'jump ceiling '+t.object);
   }
   if(t.action==='cross'||t.action==='back'){
    const direction=t.action==='cross'?1:-1;
    assert(t.label.includes(direction===1?'오른쪽':'왼쪽'));
    assert(((t.climb?.x??before.x)-t.x)*direction<0,'reverse approach '+t.object);
   }
   if(t.action==='lift')assert(t.carry);
   if(t.carry){assert(!carrying);art(key,t.carry);carrying=t.carry}
   if(t.action==='place'){assert(carrying);carrying=''}
   if(t.person)assert.equal(t.action,'rescue');
   if(t.pulse)assert.equal(t.action,'strike');
  }
  assert(!carrying,'unplaced '+carrying);
 });
}
