'use strict';
// Whole-campaign estimates use a recorded 196 regular kills in approximately 757 s.
// The passage has no quest XP or drops. No hunt duration comes from staging.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const g={};g.window=g;
for(const f of ['last-leaf','passage-story','passage'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'dist/events/'+f+'.js'),'utf8'),g);
const h=g.LeafPassageStory;
const keys=['brief','room1','room2','room3','finish','report'];
const all=[4.1,5.7,7.1,4.5,6.2,8.3,5.9,7.4,15.6];
const sum=a=>a.reduce((n,v)=>n+v,0);
const base=[543.71,484.64,490.06,477.35];
const scenes=h.chapters.map((r,c)=>{
 const parts=keys.flatMap(key=>h.steps(c,key,{})),lines=parts.flatMap(s=>s.lines||[]);
 const chars=sum(lines.map(l=>l.line.length)),pages=lines.length;
 const duration=sum(parts.map(s=>s.ms||0))/1000;
 return {name:r.title,chars,pages,duration};
});
const pace=[{kpm:25,cps:10,support:9,multiplier:1.42},{kpm:15.54,cps:7,support:5,multiplier:1.42},{kpm:10,cps:5,support:0,multiplier:1.42}];
const forecast=pace.map(({kpm,cps,support,multiplier})=>{
 const ordinary=60/kpm;
 const areas=scenes.map(({name,chars,pages,duration})=>{
  const story=chars/cps+pages*.55+duration;
  const cues=7*.86;
  const walk=((2400-285-128)*2+2400-285-150)/260+13.998;
  // Approximate single-target damage with a same-level regular monster.
  // A group may be hit by AoE; do not sum the HP of all helpers.
  const fights=sum(all.map((h,i)=>{
   const direct=h*ordinary;
   const used=Math.min(8,direct/multiplier);
   return direct-(i<support?used*(multiplier-1):0);
  }));
  return {name,story,cues,walk,fights,seconds:story+cues+walk+fights};
 });
 const extra=sum(areas.map(a=>a.seconds))/60;
 return {kpm,cps,support,areas,extra,total:base.map(v=>v+extra)};
});
module.exports={scenes,forecast};
if(require.main===module)console.log(JSON.stringify(module.exports,null,2));
