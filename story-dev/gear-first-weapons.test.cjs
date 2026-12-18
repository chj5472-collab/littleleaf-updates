'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const gear=require('./dist/gear/weapon-catalog.js');
test('26 unique weapon icons in 8 existing armor sets with no gameplay changes',()=>{
 const rows=gear.list();
 assert.equal(rows.length,26);assert.equal(new Set(rows.map(x=>x.id)).size,26);assert.equal(new Set(rows.map(x=>x.set)).size,8);
 assert.deepEqual(Object.fromEntries(['warrior','mage','archer','fighter'].map(j=>[j,gear.list(j).length])),{warrior:6,mage:8,archer:6,fighter:6});
 for(const r of rows){assert.equal(r.slot,'weapon');assert.equal(gear.get(r.id,r.job),r);assert.equal(gear.get(r.id,'other'),null);assert.equal(r.stats,null);assert.equal(r.acquisition,null);assert.ok(Object.isFrozen(r));assert.equal(r.rect[0]%96,0);assert.equal(r.rect[1]%96,0);assert.ok(r.rect[0]+96<=384&&r.rect[1]+96<=768);}
 const png=fs.readFileSync(path.join(__dirname,'dist/gear/first-job-weapons.png'));
 assert.equal(png.readUInt32BE(16),384);assert.equal(png.readUInt32BE(20),768);assert.equal(png[25],6);
});
