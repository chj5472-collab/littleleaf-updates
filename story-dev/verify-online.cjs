'use strict';
const fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict');
const location=fs.mkdtempSync(path.join(os.tmpdir(),'leaf-upgrade-'));
const app=path.resolve('review/resources/app'),root=path.resolve('review/resources/dist');
const {create}=require(path.join(app,'update.cjs'));
(async()=>{
 const setup=create(root,location),snapshot=setup.local();console.log('offline',snapshot.id);
 let missing=0;
 const online=await setup.check((n,total)=>{missing=total});
 console.log('online',online.id,online.rows.length,'downloads',missing);
 assert.equal(online.id,snapshot.id);assert.equal(missing,0);
 setup.commit(online);assert.equal(create(root,location).local().id,online.id);
 console.log('verified updater and reopen');
})().catch(err=>{console.error(err);process.exitCode=1});

