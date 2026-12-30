'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const scripts=['last-leaf','passage-story','passage','finale'].map(key=>
 new vm.Script(fs.readFileSync(__dirname+'/dist/events/'+key+'.js','utf8'),{filename:key+'.js'}));
function route(c){
 const book={step:0,first:0,last:0,boss:0,clues:[]},s={chapter:c,books:[],ended:false};
 s.books[c]=book;
 const ids={dawnwall:0},p={job:'warrior',secondJob:'darkKnight',level:30+c*5,hp:250,x:520,y:574,
  story:{journal:{finale:s,pins:[],muted:[]}}};
 const maps=[{storyId:'dawnwall',name:'훈련장',journey:{key:'dawnwall',i:0}}];
 const g={p,Story:{ids},MAPS:maps,GROUND:574,Windhaven:{data:{springs:{}}},mobs:[],
  StoryCamera:{left:()=>940,lift:()=>0},SproutPortal:{height:168}};
 g.window=g;vm.createContext(g);
 for(const script of scripts)script.runInContext(g);
 const f=g.LeafFinale;
 f.install(maps,ids);
 const go=(stage,i=c)=>{p.map=ids['finale_'+i+'_'+stage];p.x=520;p.y=g.GROUND;return maps[p.map]};
 const check=(action,x,pattern)=>{
  const before=JSON.stringify(p),hint=f.guidance();
  assert.equal(JSON.stringify(p),before,'guide is read-only');
  if(!action){assert.equal(hint.length,0);return}
  assert.equal(hint[0],action);assert.equal(hint[2],x);if(pattern)assert.match(hint[1],pattern);
 };
 return {g,f,s,p,go,ids,book,check};
}
for(let c=0;c<6;c++)test('expedition '+(c+1)+' · arrival, gates, passage, clues, level gate and report',()=>{
 const {g,f,s,p,go,ids,book:b,check}=route(c);
 const hub=go(0),gate=hub.width-150;
 check('right',650,/만나기/);p.x=552;check('talk',650);p.x=749;check('left',650);
 b.step=1;b.patrols=true;b.passage=g.LeafPassage.fresh();
 check('right',gate);p.x=gate-140;check('right',gate);assert.equal(f.portalHint(),undefined);
 p.x+=.25;check('dropThrough',gate);assert(f.portalHint().left<gate-940);
 p.y=490;check('dropThrough',gate,/지상/);assert.equal(f.portalHint(),undefined);
 const field=go(1);check();b.step=2;
 const room=g.MAPS[ids['passage_'+c]];
 check('right',field.width-150);assert.equal(f.nextGate(room.name).x,field.width-150);
 go(2);check('left',150);p.map=ids[room.storyId];check();
 b.passage.status='open';go(0);check('right',650,/이어가기/);p.x=650;check('talk',650);
 b.passage.status='skip';go(2);check('right',740);p.x=740;check('talk',740);
 b.clues=[0,2];check('right',1590);b.clues.push(1);b.step=3;check('right',g.MAPS[p.map].width-150);
 const last=go(3);check();b.step=4;check();go(4);check('left',150);
 p.level+=5;check();go(3);check('right',last.width-150);
 go(4);b.boss=1;b.step=5;check('right',760,/귀환/);p.x=760;check('talk',760);
 go(0);check('right',650,/보고/);p.x=650;check('talk',650);
 go(0,(c+1)%6);check('right',1340,/기억의 길/);p.x=1264;check('right',1340);p.x=1265;check('talk',1340);
 b.step=6;s.ended=true;check();
});
test('the expedition guide respects tracking, visits to an earlier town and death',()=>{
 const {p,f,go,check,ids}=route(0);go(0);
 p.story.journal.muted=['lastleaf:0'];check();p.story.journal.muted=[];
 p.hp=0;check();p.hp=300;check('right',650);
 p.map=ids.dawnwall;check('right',850);p.x=850;check('dropThrough',850);
 p.secondJob=null;assert.equal(f.guidance(),undefined);
});
