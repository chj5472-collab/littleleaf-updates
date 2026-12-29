'use strict';
// node verify-increment.cjs <previous commit> <previous snapshot id> <verified v1.0.675 dist>
// Check a real, cold previous version, without using a player's cache or files.
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),{hash}=require('./update.cjs');
const [rev,tag,runtime]=process.argv.slice(2);
assert.match(rev,/^[a-f0-9]{40}$/);assert.match(tag,/^[a-f0-9]{8}$/);assert(runtime);
const root=fs.mkdtempSync(path.join(os.tmpdir(),'leaf-previous-')),app=path.join(root,'app'),cache=path.join(root,'update');
const git=(...args)=>execFileSync('git',args,{cwd:path.resolve(__dirname,'..'),maxBuffer:105000000});
const client=new Set(['main.cjs','asset-path.cjs','base.json','update.cjs','patch.cjs','make-snapshot.cjs','story.js','rules.json','lab.js']);
async function check(){
 for(const row of git('ls-tree','-r','-z',rev,'--','story-dev/').toString().split('\0').filter(Boolean)){
  const m=row.match(/^100(?:644|755) blob ([a-f0-9]{40})\tstory-dev\/(.+)$/);if(!m)continue;
  const [,sha,rel]=m;
  if(!client.has(rel)&&!rel.startsWith('dist/'))continue;
  const file=path.resolve(app,rel);assert(file.startsWith(app+path.sep));fs.mkdirSync(path.dirname(file),{recursive:true});
  const base=path.join(__dirname,rel);
  const bytes=fs.existsSync(base)?fs.readFileSync(base):null;
  const data=bytes&&hash(bytes)===sha?bytes:git('cat-file','blob',sha);
  assert.equal(hash(data),sha,rel);fs.writeFileSync(file,data,{flag:'wx'});
 }
 execFileSync(process.execPath,[path.join(app,'make-snapshot.cjs')]);
 const {create}=require(path.join(app,'update.cjs'));
 const clientBefore=create(path.resolve(runtime),cache),before=clientBefore.local();
 assert.equal(before.id,tag);
 const expected=JSON.parse(fs.readFileSync(path.join(__dirname,'snapshot.json')));
 const diff=expected.filter(f=>!before.rows.some(d=>d.name===f.name&&d.sha===f.sha));
 let calls=0;
 const after=await clientBefore.check((i,n)=>{assert.equal(n,diff.length);assert.equal(i,++calls)});
 assert.equal(calls,diff.length);assert.deepEqual(after.rows,expected);
 clientBefore.commit(after);
 const again=create(path.resolve(runtime),cache);assert.equal(again.local().id,after.id);
 const warm=await again.check(()=>assert.fail('unnecessary download'));assert.equal(warm.id,after.id);
 const bytes=diff.reduce((a,f)=>a+fs.statSync(path.join(__dirname,['lab.js','story.js','rules.json'].includes(f.name)?'':'dist',f.name)).size,0);
 console.log('UPGRADE',tag,'to',after.id,'downloads',calls,'bytes',bytes,'reopen',0);
}
check().finally(()=>fs.rmSync(root,{recursive:true,force:true})).catch(err=>{console.error(err);process.exitCode=1});
