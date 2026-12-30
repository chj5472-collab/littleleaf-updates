'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
function world(){
 const els=new Set(),sounds=[],ctx={Image:class{naturalWidth=0;naturalHeight=0},leafSound:{play:s=>sounds.push(s)}};
 const gradient={addColorStop(){}},draw=new Proxy({createRadialGradient:()=>gradient,createLinearGradient:()=>gradient},{get:(target,k)=>target[k]??(()=>{})});
 const stage={append(el){els.add(el)}};
 ctx.document={getElementById:id=>id==='leaf-scene'?stage:null,createElement(){return {style:{},setAttribute(){},getContext:()=>draw,remove(){els.delete(this)}}}};
 ctx.window=ctx;
 for(const name of ['last-leaf','passage-props','passage-story']){
  const f=path.join(__dirname,'dist/events/'+name+'.js');vm.runInNewContext(fs.readFileSync(f,'utf8'),ctx,{filename:f});
 }
 return {parse:ctx.LastLeaf.lines,story:ctx.LeafPassageStory,rows:ctx.LastLeaf.rows,els,sounds};
}
for(let c=0;c<6;c++)test('Passage '+(c+1)+' · lines, original cast, six art sources and interruptible closeup',()=>{
 const {story,rows,els,sounds}=world(),hero={},other={},d=story.chapters[c];
 assert.equal(d.rooms.length,3);assert.equal(new Set(d.rooms).size,3);
 const sources=story.images(c);assert(sources.length>=2);
 assert.equal(sources[0].src,'assets/story/'+d.photo+'.webp');
 for(const a of sources){
  assert(!a.src.includes('..'));
  const overlay=path.join(__dirname,'dist',a.src);
  if(process.env.LEAF_TEST_DIST)assert(fs.existsSync(overlay)||fs.existsSync(path.join(process.env.LEAF_TEST_DIST,a.src)),a.src);
 }
 for(const key of ['brief','room1','room2','room3','report','finish']){
  const steps=story.steps(c,key,hero);
  const lines=steps.flatMap(s=>s.lines||[]);
  assert(lines.length>=2);
  for(const line of lines){
   assert(line.line.trim().length>0);assert(['player',rows[c].speaker[0]].includes(line.npcId));
   assert(['neutral','serious','happy'].includes(line.expression));
  }
 }
 const seq=story.steps(c,'finish',hero);assert.equal(seq.length,3);
 const shot=seq[1];assert.equal(shot.type,'actor');
 shot.update(.1);assert.equal(els.size,1);assert.equal(sounds.length,0);
 story.leave(c,'finish',other);story.leave(c,'report',hero);assert.equal(els.size,1);
 shot.update(.45);shot.update(.65);assert.deepEqual(sounds,[d.sound]);
 story.leave(c,'finish',hero);assert.equal(els.size,0);
 const again=story.steps(c,'finish',hero)[1];again.update(0);again.update(1);
 assert.equal(els.size,0);assert.equal(sounds.length,2);assert.deepEqual(hero,{});
});

test('Each answered room gets its own short exchange, never on a combat-only path',()=>{
 const {story,parse,rows}=world(),variations=new Set();
 for(let c=0;c<6;c++){
  for(const mask of [0,1,2,3,4,5,6,7,8,9,1.5,-1,'7',null,undefined]){
   for(const [i,name] of ['room2','room3','finish','room1','report','brief'].entries()){
    const text=story.echo(c,name,mask);
    assert.equal(!!text,Number.isInteger(mask)&&mask>0&&mask<=7&&i<3&&!!(mask&(1<<i)));
    if(!text)continue;
    variations.add(text);
    const lines=parse(text);assert.equal(lines.length,2);
    assert.deepEqual(lines.map(v=>v.npcId).sort().join(','),['player',rows[c].speaker[0]].sort().join(','));
    for(const l of lines)assert(l.line.trim()&&l.line.length<85);
   }
  }
 }
 assert.equal(variations.size,18);
});
