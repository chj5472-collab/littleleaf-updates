'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {route}=require('./checks/continuity/letters-keys.cjs');
const load=name=>fs.readFileSync(path.join(__dirname,'dist/events',name+'.js'),'utf8');
const world=new Function('window',load('letter-art')+'\n'+load('field-letters')+'\nreturn window')({});
const api=world.LeafFieldLetters,keys={X:'use',U:'up',D:'down',L:'left',R:'right'};
const finite=(...args)=>args.forEach(n=>{if(typeof n==='number')assert.ok(Number.isFinite(n))});
const pen=new Proxy({},{get(){return finite}});
for(let c=0;c<6;c++)for(let k=0;k<3;k++){
 test(api.rows[c].name+' · '+(k+1),()=>{
  const a=api.scene(c,k),start=a.initial(),s=structuredClone(start),walk=route(c,k);
  assert.equal(api.valid(c,k,null),false);
  assert.equal(api.valid(c,k,{...s,i:999}),false);
  assert.equal(api.complete(c,k,start),false);
  const env={label:finite,time:2,elapsed:.15,key:'Space'};
  world.LeafLetterArt.badge(pen,c);
  for(let i=0;i<walk.length;i++){
   assert.ok(a.hint(s).length);assert.doesNotMatch(a.hint(s),/undefined|NaN/);
   env.prev=structuredClone(s);
   const r=a.act(s,keys[walk[i]]);
   assert.ok(api.valid(c,k,JSON.parse(JSON.stringify(s))));
   assert.equal(!!r?.won,i===walk.length-1);
   assert.equal(api.complete(c,k,s),!!r?.won);
   a.draw(pen,s,env);
  }
  assert.deepEqual(a.initial(),start);
 });
}
test('Each completed chapter unlocks only its own letter. No reward on reading.',()=>{
 const books=Array.from({length:6},()=>({})),hero={story:{journal:{finale:{books}}}};
 for(let c=0;c<6;c++){
  assert.equal(api.read(hero,c),undefined);
  books[c].posted=true;const old=structuredClone(hero);
  assert.equal(api.read(hero,c)[0].lines[0].length,2);
  assert.deepEqual(old,hero);
 }
 assert.equal(api.has({seals:[0]}),false);
 assert.ok(api.has({desks:api.fresh()}));
});
