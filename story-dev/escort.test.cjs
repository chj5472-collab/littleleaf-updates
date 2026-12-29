'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,'dist/events/'+n+'.js'),'utf8');
const metrics=require('./checks/continuity/pace/escort-input.json');
const q=read('escort').replace('return Object.freeze({talk','return Object.freeze({boards,scenes,stamp,walk,index,done,run,talk');
const task=()=>new Function('window',read('last-leaf')+'\n'+q+';return window')({});
test('All joint walks offer a real next step from every reachable checkpoint, including ice, locks and mirrored controls',()=>{
 const {LeafEscort:api,LastLeaf}=task();
 const sign={left:'←',right:'→',up:'↑',down:'↓'};
 assert.equal(api.boards.length,6);
 for(const [c,group] of api.boards.entries()){
  let chars=0,lines=0,moves=0;
  assert.equal(group.length,3);
  for(const [k,pair] of group.entries()){
   for(const row of pair){
    assert.match(row,/^[#.oX~SG]{35}$/);
    for(const t of ['S','G'])assert.equal(row.split(t).length,2);
   }
   for(const text of [api.scenes[c][k].begin,api.scenes[c][k].end]){
    for(const line of LastLeaf.lines(text)){
     assert(['neutral','happy','serious'].includes(line.expression));
     assert([LastLeaf.rows[c].speaker[0],'player'].includes(line.npcId));
     assert(line.line);lines++;chars+=line.line.length;
    }
   }
   const scene=api.scene(c,k),s=scene.initial(),{size,next}=api.index(pair,c);
   assert.equal(next.size,size);
   for(const [id,key] of next){
    const v={step:0,a:id%35,b:Math.floor(id/35)%35,items:Math.floor(id/(35*35))};
    assert(api.valid(c,k,v));assert.equal(api.done(pair,v),key===null);
    if(key===null)continue;
    const u=api.walk(pair,c,v,key);
    assert.notEqual(api.stamp(u),id);assert(next.has(api.stamp(u)));
   }
   const before={...s},remaining=scene.act(s,'use').note;
   assert.deepEqual(s,before);
   const initialMoves=moves;
   let won=false;
   for(let n=0;n<50&&!won;n++){
    const key=next.get(api.stamp(s));assert(scene.hint(s).includes(sign[key]));
    won=scene.act(s,key).won;moves++;
   }
   assert(remaining.includes('최소 '+(moves-initialMoves)+'걸음'));
   assert(won);assert(api.done(pair,s));assert(api.valid(c,k,JSON.parse(JSON.stringify(s))));
   assert(!api.valid(c,k,{...s,a:35,b:s.b-1}));
  }
  assert.deepEqual({chars,lines,moves},metrics[c]);
 }
});
test('Optional walks have no effect on earlier books, field actions or a claimed payment',()=>{
 const a={step:2};
 const {LeafEscort:api}=task();
 assert.equal(api.tip(1,a),'');a.step=3;assert.match(api.tip(1,a),/1\/3/);
 a.escort={v:1,i:2,paid:[300]};assert.equal(api.tip(1,a),'');
 a.escort.paid.push(300);assert.match(api.tip(1,a),/3\/3/);
 a.escort={v:1,i:3,paid:[300,300,300]};assert.equal(api.tip(1,a),'');
 a.escort={v:2,i:0,paid:[]};assert.equal(api.tip(1,a),'');
});
function game(level){
 const a={step:4,first:95,last:115,seals:[0,1]},ledger={books:[a],chapter:0};
 const ctx={p:{level,hp:200,secondJob:'druid',map:0,x:850,y:505,story:{journal:{finale:ledger}}},
  started:true,activeCharacterSlot:1,immune:0,GROUND:505,msg(){},xpToNextLevel:l=>10*l,gainXP:x=>ctx.xp+=x,xp:0,
  MAPS:[{finale:{chapter:0,stage:3}}],LeafEscortArt:{},LeafEpisodes:{active:()=>false}};
 ctx.window=ctx;require('node:vm').runInNewContext(read('last-leaf')+'\n'+q,ctx);
 let round=0;
 const answer=async (_,cb)=>{round++;cb();return true};
 const run=()=>ctx.LeafEscort.run(answer);
 const finish=async (c,b,check,bg,field)=>{
  const s=field.scene.initial(),api=ctx.LeafEscort,pair=api.boards[c][a.escort.i],{next}=api.index(pair,c);
  while(!api.done(pair,s))field.scene.act(s,next.get(api.stamp(s)));
  b.episode.state=s;b.episode.won=true;return true;
 };
 ctx.LeafEpisodes.open=finish;
 return {ctx,run,a,finish,calls:()=>round};
}
test('Only a complete dialogue settles each board once, at Lv.33 rate even for a returning player',async()=>{
 const {ctx,run,a,calls}=game(42);
 for(let i=0;i<4;i++)await run();
 assert.equal(calls(),6);assert.equal(a.step,4);assert.equal(a.last,115);
 assert.deepEqual(a.seals,[0,1]);assert.deepEqual([...a.escort.paid],[66,66,66]);assert.equal(ctx.xp,198);
 assert(!ctx.LeafEscort.marker(ctx.MAPS[0]));assert(ctx.immune>=1);
});
test('No double claim after an interrupted hand-off or character switch. At cap the player can finish the story',async()=>{
 const {ctx,run,a,finish}=game(59);
 ctx.LeafEpisodes.open=async(...args)=>{await finish(...args);return false};
 await run();assert(a.escort.episode.won);assert.equal(ctx.xp,0);
 ctx.LeafEpisodes.open=async()=>{ctx.activeCharacterSlot=2;return true};
 await run();assert.equal(ctx.xp,0);assert.equal(a.escort.i,0);
 ctx.activeCharacterSlot=1;ctx.LeafEpisodes.open=async()=>true;
 await run();assert.equal(ctx.xp,66);assert.equal(a.escort.i,1);
 ctx.p.level=60;ctx.LeafEpisodes.open=finish;
 await run();await run();assert.deepEqual([...a.escort.paid],[66,0,0]);
});
