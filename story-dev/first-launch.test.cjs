'use strict';
// Exercise the real packager, updater and current dist tree without a Windows install.
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {execFileSync}=require('node:child_process');
test('empty cache uses packaged files, and retries only missing changes',async t=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'leaf-first-'));
 t.after(()=>fs.rmSync(tmp,{recursive:true,force:true}));
 const dir=path.join(tmp,'app'),cache=path.join(tmp,'empty-cache');
 fs.mkdirSync(dir);
 const core=['story.js','lab.js','rules.json'];
 for(const f of [...core,'make-snapshot.cjs','update.cjs','base.json','dist'])
  fs.cpSync(path.join(__dirname,f),path.join(dir,f),{recursive:true});
 // Only the installed game's patch stage is outside this test.
 fs.writeFileSync(path.join(dir,'patch.cjs'),"module.exports=(_,read)=>({story:read('story.js'),lab:read('lab.js'),rules:JSON.parse(read('rules.json'))})");
 execFileSync(process.execPath,[path.join(dir,'make-snapshot.cjs')]);
 const {create,hash}=require(path.join(dir,'update.cjs'));
 const rows=require(path.join(dir,'snapshot.json'));
 const files=rows.filter(r=>!core.includes(r.name));
 assert.deepEqual(files.map(r=>r.name),files.map(r=>r.name).sort((a,b)=>Buffer.compare(Buffer.from(a),Buffer.from(b))));
 assert(files.length>=60);
 const sha='a'.repeat(40),list=rows.filter(r=>core.includes(r.name)).map(r=>({...r,type:'file'}));
 list.push({name:'dist',type:'dir',sha});
 const tree=files.map(r=>({type:'blob',mode:'100644',path:r.name,sha:r.sha}));
 const data=Buffer.from('// changed map\n'),originalFetch=global.fetch;
 let api=0,raw=0,blocked=false;
 t.after(()=>{global.fetch=originalFetch});
 global.fetch=async url=>{
  if(url.startsWith('https://raw.githubusercontent.com/')){
   raw++;assert(new URL(url).pathname.endsWith('/story-dev/dist/maps/sunleaf.js'));return new Response(data);
  }
  api++;
  if(blocked)return new Response('Forbidden',{status:403});
  if(url.includes('/contents/'))return Response.json(list);
  if(url.includes('/git/trees/'))return Response.json({sha:list.at(-1).sha,tree,truncated:false});
  throw Error('Unexpected per-file API request: '+url);
 };
 const start=()=>create(tmp,cache);
 const up=start(),offline=up.local();
 assert.equal(offline.paths.size,files.length);assert.equal(api+raw,0);
 blocked=true;await assert.rejects(up.check(),/403/);assert.equal(start().local().id,offline.id);
 blocked=false;api=0;
 const first=await up.check();assert.equal(first.id,offline.id);assert.deepEqual([api,raw],[2,0]);
 up.commit(first);
 list.at(-1).sha='b'.repeat(40);
 tree.find(f=>f.path==='maps/sunleaf.js').sha=hash(data);
 const next=await up.check();assert.deepEqual([api,raw],[4,1]);up.commit(next);
 assert.deepEqual(fs.readFileSync(start().local().paths.get('maps/sunleaf.js')),data);
 assert.equal((await start().check()).id,next.id);assert.deepEqual([api,raw],[5,1]);
 const other=path.join(tmp,'other-pc','Updates');
 fs.cpSync(cache,other,{recursive:true});blocked=true;
 const moved=create(tmp,other);
 await assert.rejects(moved.check(),/403/);
 assert.equal(moved.local().id,next.id);
 blocked=false;
 fs.writeFileSync(path.join(other,'dist-tree.json'),'{');
 assert.equal((await moved.check()).id,next.id);assert.equal(raw,1);
 t.diagnostic(files.length+' dist assets: 0 offline requests, 2 metadata calls, 1 raw request for 1 change');
});
