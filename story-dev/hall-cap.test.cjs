'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {readFileSync}=require('node:fs'),{join}=require('node:path');
test('성소 저장을 복원할 때 10을 넘긴 모험가의 레벨과 경험치를 낮추지 않는다',()=>{
 const rule=require('./rules.json').find(([file,src])=>file==='game.js'&&src.startsWith('function characterLevelCap('));
 const p={job:null,map:0,story:{chapter:1}};
 const g={p,MAPS:[{pathHall:true},{storyId:'windhaven'},{}],Story:{here:()=>!!g.MAPS[g.p.map]?.storyId}};
 vm.runInNewContext(rule[2],g);
 assert.equal(g.characterLevelCap(),60);
 p.map=1;assert.equal(g.characterLevelCap(),60);
 p.map=2;assert.equal(g.characterLevelCap(),10);
 p.map=0;p.story=null;assert.equal(g.characterLevelCap(),10);
 p.job='warrior';assert.equal(g.characterLevelCap(),60);
});
test('성소의 임시 16레벨 직업에는 생활 기술 전갈이 오지 않는다',()=>{
 const messages=[];
 const g={started:true,activeCharacterSlot:null,menuOpen:false,testing:true,
  MAPS:[{pathHall:true},{name:'세라의 서재'}],Story:{ids:{stillwater_hall:1},paused:false},
  p:{job:'mage',level:16,story:{},hp:100,map:0},StoryEvents:{active:()=>false},StoryDialogue:{active:()=>false},
  msg:s=>messages.push(s)};
 g.window=g;
 vm.createContext(g);
 // The trial controller is declared with const, not as a property of window.
 vm.runInContext('const StoryTrial={active:()=>testing}',g);
 vm.runInContext(readFileSync(join(__dirname,'dist','events','guild.js'),'utf8'),g);
 g.LeafGuild.tick();assert.deepEqual(messages,[]);
 g.testing=false;g.activeCharacterSlot=0;g.p.map=1;
 g.LeafGuild.tick();g.LeafGuild.tick();assert.equal(messages.length,1);assert.match(messages[0],/세라의 전갈/);
});
