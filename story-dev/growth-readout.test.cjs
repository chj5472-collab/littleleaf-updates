'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const root=process.env.LEAF_TEST_DIST||__dirname+'/../overlay/dist';
let source=fs.readFileSync(root+'/game.js','utf8');
for(const [file,a,b] of require('./rules.json'))if(file==='game.js'){
 assert.equal(source.split(a).length,2,a.slice(0,72));source=source.replace(a,()=>b);
}
function display(){
 const p={level:1,xp:0,job:'mage'},nodes={xpLabel:{},xpFill:{style:{}},xpTrack:{setAttribute(k,v){this[k]=v}}};
 const g={p,Story:{here:()=>true},$:k=>nodes[k]};
 const cost=source.slice(source.indexOf('const jobLevelXp ='),source.indexOf('const advancementArt='));
 const body=source.slice(source.indexOf('const capped=p.level>=characterLevelCap();'),source.indexOf("$('hudLevel').textContent="));
 assert(cost.includes('function xpToNextLevel')&&body.includes("xpLabel"));
 vm.runInNewContext(cost+'\nfunction refresh(){'+body+'}',g);
 return {p,g,nodes};
}
test('모든 성장 구간에서 0.5 EXP가 남은 상태를 만렙이나 100%로 표시하지 않는다',()=>{
 const {p,g,nodes}=display();
 for(let level=1;level<60;level++){
  p.level=level;const n=g.xpToNextLevel(level);
  for(const xp of [0,n/2,n-1,n-.5,n]){
   p.xp=xp;g.refresh();
   const label=nodes.xpLabel.textContent,v=100*xp/n;
   assert.equal(p.xp,xp);assert.equal(label,'EXP '+xp+' / '+n+' · '+Math.min(xp<n?99.9:100,v).toFixed(1)+'%');
   assert.equal(nodes.xpTrack['aria-valuetext'],label);
   assert.equal(Number(nodes.xpTrack['aria-valuenow']),v);
   assert.equal(parseFloat(nodes.xpFill.style.width),v);
  }
 }
 p.level=60;p.xp=0;g.refresh();assert.equal(nodes.xpLabel.textContent,'EXP · MAX');assert.equal(nodes.xpFill.style.width,'100%');
});
