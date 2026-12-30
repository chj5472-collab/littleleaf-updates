'use strict';
// node checks/continuity/pace/dusk-time.cjs
// Uses the two observed controls independently and an identical sequence of HP
// totals. No wall-time measurement, pathfinding, elite farming or loot model.
const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');
const fields=require('./field-paths.json'),samples=require('./field-samples.json').samples;
const ledges=require('./follow-ledge.json').runs.map(v=>v.row);
const event=n=>fs.readFileSync(__dirname+'/../../../dist/events/'+n+'.js','utf8');
const goals={main:176,skipped:443,withLeon:215}; // 6th book, main, see dusk-count.cjs.
const round=n=>Number(n.toFixed(2));
function measure(job){
 const book={step:4,trail:[0,128,0,0],patrols:true};
 const p={x:2430,y:574,level:58,xp:0,hp:150,job,secondJob:'test',story:{journal:{finale:{chapter:5,books:[{},{},{},{},{},book]}}}};
 const g=vm.createContext({MAPS:[],GROUND:574,p,mobs:[],activeCharacterSlot:0,Story:{ids:{},scatter(){}},Windhaven:{data:{springs:{}}},
  spawn:(x,y)=>({x,y,home:x,base:y,alive:true}),xpToNextLevel:n=>3200+(n-29)*175,gainXP(){},hud(){},msg(){},save(){return true}});
 g.window=g;
 for(const key of ['last-leaf','finale','dusk']){
  let code=event(key);
  // Expose only the script text and step counts for this local, read-only estimate.
  if(key==='dusk')code=code.replace('Object.freeze({marker,scene','Object.freeze({pages,replies,boards,marker,scene');
  vm.runInContext(code,g);
 }
 const api=g.LeafFinale;
 api.install(g.MAPS,g.Story.ids);p.map=g.Story.ids.finale_5_3;api.enter();
 const pending=new Set(),hp=[0];
 for(let i=0;i<goals.skipped;i++){
  if(!pending.size)g.mobs.forEach((_,j)=>pending.add(j));
  const k=g.mobs.findIndex(m=>m.alive&&m.echo),slot=k>=0?k:pending.values().next().value;
  pending.delete(slot);
  const m=g.mobs[slot];hp.push(hp[i]+m.maxHP);m.alive=false;api.killed(m);m.t=0;api.tick(.02);
 }
 const {pages,replies,boards}=g.LeafDusk;
 const lines=pages.flatMap(row=>row.slice(1)).concat(replies[job]).flatMap(s=>g.LastLeaf.lines(s));
 const count=lines.reduce((n,l)=>n+Array.from(l.line).length,0),steps=boards.reduce((n,board)=>n+board[1].length,0);
 const seconds=count/7+lines.length*.55;
 const scene=[3,8].map(perStep=>round((seconds+steps*perStep)/60));
 const old=fields.find(t=>t.route==='main'&&t.job===job);
 const controls=[samples.find(t=>t.job===job&&t.start===58),ledges.find(t=>t.job===job)].map((v,i)=>{
  const minutes=health=>health*v.seconds/v.taken/60;
  assert.equal(round(minutes(hp[goals.skipped])),old.lastField[i?'ifFollowingLedges':'minutes']);
  const before=minutes(hp[goals.skipped]-hp[goals.main]),after=minutes(hp[goals.withLeon]-hp[goals.main]);
  const saved=before-after,base=i?old.ifFollowingLedges:old.minutes;
  return {sample:i?'same-ledge':'initial',base,before:round(before),after:round(after),saved:round(saved),total:scene.map(delta=>round(base-saved+delta))};
 });
 return {job,health:Object.fromEntries(Object.entries(goals).map(([k,n])=>[k,hp[n]])),
  lines:lines.length,characters:count,steps,readSeconds:round(seconds),scene,controls};
}
console.log(JSON.stringify(['warrior','mage','archer','fighter'].map(measure),null,2));
