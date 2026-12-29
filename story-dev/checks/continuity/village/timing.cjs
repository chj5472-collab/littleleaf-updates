'use strict';
// Keep optional village scenes separate from the first-play target. Compare
// taking all 18 guide offers against the same route fighting all 54 formations.
const fs=require('node:fs'),os=require('node:os'),vm=require('node:vm'),path=require('node:path');
const cp=require('node:child_process'),assert=require('node:assert/strict');
assert(process.env.LEAF_TEST_DIST);
const read=n=>fs.readFileSync(path.resolve(__dirname,'../../../dist/events/'+n+'.js'),'utf8');
const ctx=vm.createContext({GROUND:574});ctx.window=ctx;
for(const k of ['last-leaf','episodes','town-days','town-river','town-pass','town-hearth'])vm.runInContext(read(k),ctx);
const walk=Number(fs.readFileSync(path.resolve(process.env.LEAF_TEST_DIST,'game.js'),'utf8').match(/const playerWalkSpeed=([0-9]+)/)[1]);
const round=n=>Math.round(n*100)/100, sum=a=>a.reduce((x,y)=>x+y,0);
const count=lines=>Array.from(lines,x=>[...x.line].length).reduce((a,b)=>a+b,0);
const {prev}=require('../pace/inputs.json'),cps=prev.assumptions.cps;
const scenarios=['fast','base','slow'];
const town=Array.from({length:6},(_,c)=>{
 const d=ctx.LeafTownDays.scene(c),e={chapter:c,key:'SPACE',response:c%2};
 const s=d.initial(e);let moves=0;
 for(;;){
  const result=d.act(s,d.advice(s),e);
  assert(d.valid(s)&&++moves<=100);
  if(result?.won)break;
 }
 const lines=ctx.LeafEpisodes.dialogue(c,[...d.intro,...d.outro(s)]).lines;
 const seconds=scenarios.map((_,k)=>count(lines)/cps[k]+lines.length*.55+moves*[1,2.5,5][k]+
   // Return stand at 1800 and back, from a straight walk to report at 650.
   2*(1800-650)/walk+2*1.5);
 return {c,title:d.title,moves,chars:count(lines),lines:lines.length,seconds:seconds.map(round)};
});
const source=read('passage');
vm.runInContext(source.replace('return Object.freeze({recover,install','return Object.freeze({grounds,span,shelves,marker,guideSpot,notes,recover,install'),ctx);
const p=ctx.LeafPassage;
const guide=Array.from({length:6},(_,c)=>{
 const lines=ctx.LastLeaf.lines(p.notes[c]);
 const platforms=[0,1,2].flatMap(n=>p.shelves(c,n,[]));
 let extra=0,stations=0;
 for(let n=1;n<=3;n++){
  const r={n,c,left:p.span*(n-1),map:{platforms},a:{guiding:{i:0}}};
  const xs=[p.grounds[0],p.marker(r)-r.left];
  for(let i=0;i<=n;i++){
   r.a.guiding.i=i;xs.push(p.guideSpot(r).x-r.left);stations++;
  }
  xs.push(p.grounds[2]);
  extra+=sum(xs.slice(1).map((x,i)=>Math.abs(x-xs[i])))-(p.grounds[2]-p.grounds[0]);
 }
 assert.equal(stations,9);assert(extra>=0);
 return {c,stations,extraPixels:extra,chars:count(lines),lines:lines.length};
});
const coeff=JSON.parse(source.match(/const coef=main\?(\[[^\]]+\])/)[1]);
const folder=fs.mkdtempSync(path.join(os.tmpdir(),'leaf-home-')),file=path.join(folder,'result.json');
const env={...process.env,WAYBOARD:'0',MAIN_JOURNEY:'0',FIRST_ROUTE:'skill',ESCORT:'1',EARLY_REPORT:'1',OUTPUT:file};
cp.execFileSync(process.execPath,['--expose-internals',path.resolve(__dirname,'../pace/audit.cjs')],{env,stdio:['ignore','ignore','inherit']});
const {jobs}=JSON.parse(fs.readFileSync(file,'utf8'));
fs.unlinkSync(file);fs.rmdirSync(folder);
const bands=scenarios.map((speed,i)=>{
 const perInput=[1,2.5,5][i],fightFactor=[.75,1,1.5][i];
 // Include an activation per room, nine interactions per region and
 // the optional lines, but no second charge for walking the main traverse.
 const guideSeconds=sum(guide.map(a=>a.chars/cps[i]+a.lines*.55+a.extraPixels/walk+3*1.5+a.stations*perInput));
 const cases={};
 for(const [job,result] of Object.entries(jobs)){
  const ref=result.cases[speed];let savedSeconds=0;
  for(const rate of ref.rates)for(const k of [1,4,7]){
   const t=coeff[k]*60/rate*fightFactor;
   savedSeconds+=t-(k<5?.42*Math.min(8,t/1.42):0);
  }
  const delta=(guideSeconds-savedSeconds)/60;
  cases[job]={combatPath:round(ref.minutes),removedCombat:round(savedSeconds/60),difference:round(delta),companionPath:round(ref.minutes+delta)};
 }
 return {speed,secondsPerInput:perInput,cps:cps[i],guideMinutes:round(guideSeconds/60),
  optionalTownMinutes:round(sum(town.map(a=>a.seconds[i]))/60),cases};
});
console.log(JSON.stringify({town,guide,bands},null,2));
