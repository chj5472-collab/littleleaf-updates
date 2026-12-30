const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=require('node:path').resolve(__dirname,'../../..');
const read=f=>fs.readFileSync(src+'/dist/'+f+'.js','utf8');
const c=require(src+'/harvest-maps.test.cjs').setup();
const {p,Story,MAPS}=c;
c.Story.here=()=>true;c.LeafWindhaven={list:()=>[]};
vm.runInContext(read('events/chapter'),c);
vm.runInContext(read('events/consumables'),c);
const {rows,order}=vm.runInContext(read('events/warrior-harvest').replace('return Object.freeze({passed,nextStop','return Object.freeze({rows,order,passed,nextStop')+';LeafHarvest',c);
// Harness supplies EastRoad and Harvest links. Add only the bidirectional Academy link from harbor.js.
const H='caldeonAcademy',C='caldeonCity',B='boriyeoul',A='ashgate';
const at=id=>MAPS[Story.ids[id]]
const harbor=read('maps/harbor');assert(harbor.includes('[city,academy,3640,265,1],[academy,city,117,3520,1]'));
Story.ids[H]=MAPS.push({storyId:H,fieldLinks:[{to:C}]})-1;at(C).fieldLinks.push({to:H});
function distance(from,to) {
 const queue=[[from,0]],seen=new Set([from]);
 for (const [s,n] of queue){
  if (s===to)return n;
  const m=at(s);
  for (const {to:k} of m.harvest?.links||m.localLinks||m.fieldLinks||[])
   if(!seen.has(k)){seen.add(k);queue.push([k,n+1])}
 }
 throw Error(from+' -> '+to);
}
const ids=['return_caldeon','return_boriyeoul','return_nearest'];
p.story.consumables={version:1,counts:Object.fromEntries(ids.map(v=>[v,99])),visited:{},until:{}};
const visit=id=>{p.map=Story.ids[id];c.LeafConsumables.arrive()};
const preview=(map,id)=>{p.map=Story.ids[map];const result=c.LeafConsumables.previewReturn(id,0);assert(result.ok,JSON.stringify({map,id,result}));return result.mapId}
// Explicitly no death, bypasses, side trips or scroll purchases; previews assume adequate supplies.
const loop=(town,fields,id,target)=>fields.map(field=>{
 let stop=field;
 if(at(field).returnBlocked){
   assert.equal(field,'ag_keep');p.map=Story.ids[field];
   assert.equal(c.LeafConsumables.previewReturn(id,0).code,'blocked');
   const ways=c.LeafRoads.gates();assert.equal(ways.length,1);
   stop=MAPS[ways[0].to].storyId;assert.equal(stop,'ag_span');
 }
 const back=preview(stop,id);assert.equal(back,target);
 const out=distance(town,field);
 assert.equal(distance(field,town),out);
 return {field,out,back,exit:distance(field,stop)+1+distance(back,town)};
});
const plans=c.LeafJobChapters.debugPlans().story;
const keyMap={};
for (const {job,key,goals} of plans){
 const chain=goals.map(q=>q.map).filter((v,i,a)=>!i||v!==a[i-1]);
 assert.equal(chain[0],key);assert.equal(chain.at(-1),key);
 assert.deepEqual(Array.from(chain,x=>at(x).journey.i),[0,1,2,3,4,5,6,0]);
 (keyMap[job]??=[]).push(chain);
}
console.log('roads',Object.fromEntries(Object.entries(keyMap).map(([job,rows])=>[job,rows.reduce((sum,c)=>sum+c.length,0)])));
const baseRows=order.map(i=>rows[i]).filter(q=>q.field);
const patrol=c.LeafChapter.debugPatrols();
function segments(train){
 p.story.consumables.visited={};
 visit(C);
 const cald=patrol.filter(q=>q.field&&!q.visit&&(train||!q.need)).map(q=>q.field);
 const early=loop(H,cald,ids[0],C);
 const rp=baseRows.filter(q=>q.base===B).map(q=>q.field);if(train)rp.push('brookwoodTrail');
 visit(B);const bori=loop(B,rp,ids[1],B);
 const nearest=preview('boarGlen',ids[2]);
 const ap=baseRows.filter(q=>q.base===A).map(q=>q.field);if(train)ap.splice(ap.indexOf('ag_keep'),0,'ag_span');
 visit(A);const ash=loop(A,ap,ids[2],A);
 const last=preview(A,ids[0]);assert.equal(last,C);
 const hh=distance(last,H)+1;const long=distance(A,H);
 // One map change per gate or scroll. Half is an arithmetic midpoint, never a claim of measured usage.
 const leg=(row,fixedReturn,fixedWalk=fixedReturn)=>{
  const short=row.reduce((s,x)=>s+x.out+x.exit,fixedReturn),full=row.reduce((s,x)=>s+2*x.out,fixedWalk);
  return [short,(short+full)/2,full];
 };
 const phases=[
  leg(early,distance(H,B)),leg(bori,distance(B,A)),leg(ash,hh+distance(A,rows[12].base)*2,long+distance(A,rows[12].base)*2),leg([],8)
 ];
 const tot=phases.reduce((r,row)=>r.map((n,i)=>n+row[i]),[0,0,0]);
 assert.deepEqual(tot,train?[171,218.5,266]:[140,178,216]);
 console.log(JSON.stringify({train,cald,bori:rp,ash:ap,nearest,phases,tot,scrolls:early.length+bori.length+ash.length+1,prior:tot.map(n=>n+16),lastToAcademy:[hh,long],minutes:tot.map(n=>+(n*13.998/60).toFixed(2))}));
}
segments(true);segments(false);
