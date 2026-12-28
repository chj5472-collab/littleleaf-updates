'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
test('save failures stay visible across other slots and clear once the same slot succeeds',()=>{
 const bars=new Set(),c={document:{body:{append(el){bars.add(el)}},createElement(){return {style:{},setAttribute(){},remove(){bars.delete(this)}}}}};
 c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync(__dirname+'/dist/events/save-health.js','utf8'),c);
 const health=c.LeafSaveHealth;
 health.failed(0);health.failed(0);health.recovered(1);
 assert.equal(bars.size,1);assert.match([...bars][0].textContent,/1번 슬롯 저장 실패/);
 health.failed(2);assert.match([...bars][0].textContent,/1, 3번/);
 health.recovered(0);assert.match([...bars][0].textContent,/^3번/);
 health.recovered(2);assert.equal(bars.size,0);
});
