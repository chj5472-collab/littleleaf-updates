'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const media=name=>fs.readFileSync(path.join(__dirname,'dist/assets',name));
test('Both Spirit Bomb casts have their own complete two-second AVC clip below the wait timeout',()=>{
 const files=['spirit-cutin','spirit-cutin-female'];
 const clips=files.map(name=>media('fighter/'+name+'.mp4'));
 assert(!clips[0].equals(clips[1]));
 for(const b of clips){
  assert.equal(b.toString('ascii',4,8),'ftyp');
  for(const tag of ['moov','mdat','avc1','mvhd'])assert(b.indexOf(tag)>0,tag);
  const mv=b.indexOf('mvhd');
  assert.equal(b[mv+4],0);
  assert.equal(b.readUInt32BE(mv+20)/b.readUInt32BE(mv+16),2);
 }
 if(process.env.LEAF_TEST_DIST){
  const src=fs.readFileSync(path.join(process.env.LEAF_TEST_DIST,'fighter.js'),'utf8');
  assert(src.includes("custom.gender==='female'?'spirit-cutin-female':'spirit-cutin'"));
  assert(src.includes("'assets/fighter/'+clipName+'.mp4"));
 }
});
test('Ragnarok homing volley can use the original Titan missile through the WebP portrait loader',()=>{
 const b=media('mechanic/titan-homing.webp');
 assert.equal(b.toString('ascii',8,16),'WEBPVP8L');
 const dims=b.readUInt32LE(21);
 assert.equal((dims&0x3fff)+1,400);assert.equal(((dims>>>14)&0x3fff)+1,200);
 if(process.env.LEAF_TEST_DIST)assert(fs.readFileSync(path.join(process.env.LEAF_TEST_DIST,'ragnarok.js'),'utf8').includes("portraitLayer('titan-homing','mechanic')"));
});
