'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),{world,flush}=require('./second-sim.cjs');
const paths={warrior:{darkKnight:'abyssJudgment',paladin:'archangel',bladeDancer:'hundredFlash'},mage:{druid:'druidWorldTree',scholar:'lastWish',elementalMaster:'elementalVortex',yokai:'nightParade'},archer:{heavyArcher:'siegeMarch',shadowArcher:'shadowLegion',mechanic:'ragnarok'},fighter:{wildcard:'cardBarrage',qigong:'spiritBomb',breaker:'zeroImpact'}};
for(const [job,group] of Object.entries(paths))for(const [second,id] of Object.entries(group))test(second+' · 수련을 마친 교관과 전투 조언, 엔딩 후 고향 소식',async()=>{
 const c=world(job),{p,LeafJobChapters:j}=c;
 const m={storyId:'finale_4_0',finale:{stage:0,chapter:4}};
 Object.assign(p,{job,secondJob:second,level:49,jobSkills:{[id]:1},x:1190,map:c.Story.ids.finale_4_0=c.MAPS.push(m)-1});
 p.story.journal.finale={ended:false};
 let scene;
 c.StoryEvents.play=async steps=>{scene=steps;return 'complete'};
 assert.equal(j.mentorVisit(),false);p.level=50;
 for(const x of [1040,1115,1265,1340]){p.x=x;assert(!j.mentorVisit())}
 p.x=1190;m.finale.stage=1;assert(!j.mentorVisit());m.finale.stage=0;
 const old=JSON.stringify(p);assert(j.mentorVisit());assert(!j.mentorVisit());await flush();
 assert.equal(Math.abs(scene[0].x-p.x),70);
 const first=scene.at(-1).lines;assert.equal(first.length,3);assert.equal(first[0].speaker,j.teachers[job]);
 assert.equal(first[1].speaker,'모험가');assert.equal(JSON.stringify(p),old);
 p.story.journal.finale.ended=true;
 assert(j.mentorVisit());await flush();
 assert.equal(scene.at(-1).lines.length,4);assert.notEqual(scene.at(-1).lines[0].line,first[0].line);
 assert.equal(p.jobSkills[id],1);
});
