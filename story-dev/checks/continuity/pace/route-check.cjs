'use strict';
// From the current runtime's quest definitions and existing short samples.
// LEAF_TEST_DIST=<v1.0.675 dist> node route-check.cjs > OUTPUT.json
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {execFileSync}=require('node:child_process');
const run=(file,...args)=>execFileSync(process.execPath,[path.resolve(__dirname,file+'.cjs'),...args],
 {encoding:'utf8',env:{...process.env,PACE_LEGACY:'0',FIRST_STORY_ROOT:path.resolve(__dirname,'../../..')}});
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'leaf-journey-'));
try{
 const fields=path.join(dir,'fields.json'),dusk=path.join(dir,'dusk.json');
 fs.writeFileSync(fields,run('field-estimate'));
 fs.writeFileSync(dusk,run('dusk-time',fields));
 const estimates=JSON.parse(run('first60',dusk));
 assert.equal(estimates.length,4);
 for(const r of estimates){
  assert.equal(r.routes.length,5);
  for(const row of r.routes)assert(row.adjusted.every(x=>Number.isFinite(x)&&x>0));
 }
 const journals=run('first-routes').split('\n').filter(line=>line.startsWith('FIRST_ROUTES ')).map(line=>JSON.parse(line.slice(13)));
 assert.deepEqual(journals.map(row=>row.job),['mage','archer','fighter']);
 const lookup=(d,n)=>d.variants.find(v=>v.tasks===n).boards;
 for(const {data} of journals){
  const choose=mode=>data.find(d=>d.mode===mode);
  for(const d of data)assert.equal(d.mainKills,1204);
  assert.equal(lookup(choose('late'),4)[4].kills,0);
  assert.equal(lookup(choose('rubbing'),4)[3].kills,0);
  for(let tasks=1;tasks<=4;tasks++)assert.equal(lookup(choose('all'),tasks)[5-tasks].kills,0);
 }
 console.log(JSON.stringify({samples:'existing field, boss and first 60 kill rate samples',estimates,journals},null,1));
}finally{fs.rmSync(dir,{recursive:true,force:true})}
