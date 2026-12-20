'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const read=path=>fs.readFileSync(__dirname+'/'+path,'utf8');
function scene(){
 const samples=[],stack=[];let steps,finish,saves=0;
 const ctx={globalAlpha:1,save(){stack.push(this.globalAlpha)},restore(){this.globalAlpha=stack.pop()}};
 const p={map:0,x:2490,y:574,vx:0,vy:0,story:{id:'knife',status:'ready',actorCue:'elinaExit',actorFrom:2685,actorPlace:'village',actorPlayerX:2490}};
 const c={p,ctx,MAPS:[{storyId:'village'}],WORLD:3075,W:1280,cam:1795,GROUND:574,started:true,menuOpen:false,action:null,Story:{paused:false,localPortals:()=>[{to:'hill',x:650},{to:'farm',x:2925},{to:'flowers',x:1870}]},ellipse(){},hud(){},save(){saves++},
 StoryMotionArt:{prepareActor(name){assert.equal(name,'엘리나')},actor(g,name,x,y,dir,speed,travel){samples.push({name,x,y,dir,speed,travel,alpha:g.globalAlpha});return true}},
 StoryEvents:{play(s){steps=s;return new Promise(resolve=>finish=resolve)}}};
 c.window=c;const api=vm.runInNewContext(read('dist/events/actors.js')+'\nStoryActors',c);
 return {c,api,samples,get steps(){return steps},finish:(v)=>finish(v),get saves(){return saves}};
}
test('Elina travels left from Mia to the grove portal on the walk atlas, fading only at the end',async()=>{
 const s=scene();s.api.tick();
 assert.equal(s.steps.find(step=>step.type==='face').dir,-1);
 const walk=s.steps.find(v=>v.type==='actor');assert.ok(Math.abs(walk.ms-815/175*1000)<1);
 for(const t of [0,.2,.5,.8,.9,.995,1]){walk.update(t);s.api.draw()}
 assert.equal(s.samples[0].x,2685);assert.equal(s.samples[0].name,'엘리나');
 assert.ok(s.samples.every(v=>v.dir===-1&&v.y===574&&v.speed===175));
 assert.ok(s.samples[4].alpha===1&&s.samples[0].alpha===1);
 assert.ok(s.samples.at(-1).x>1870&&s.samples.at(-1).x<1878&&s.samples.at(-1).alpha<.1);
 assert.ok(s.samples.every((v,i)=>!i||v.x<s.samples[i-1].x));
 assert.equal(s.c.p.x,2490);assert.equal(s.c.p.story.id,'knife');
 s.finish('complete');await Promise.resolve();
 assert.equal(s.c.p.story.actorCue,undefined);assert.equal(s.c.p.story.actorFrom,undefined);
 assert.equal(s.api.draw(),false);assert.equal(s.saves,1);
 s.api.tick();assert.equal(s.api.draw(),false);
});
test('skip clears departure; a cancelled sequence leaves cue available for a reload',async()=>{
 const s=scene();s.api.tick();s.finish('cancel');await Promise.resolve();
 assert.equal(s.c.p.story.actorCue,'elinaExit');
 s.api.tick();s.finish('skip');await Promise.resolve();
 assert.equal(s.c.p.story.actorCue,undefined);assert.equal(s.api.draw(),false);
});
test('walk atlas is loaded only for treatment and an interrupted departure in Sunleaf',()=>{
 const c={Image:class{set src(value){this.url=value}}};
 const api=vm.runInNewContext(read('dist/maps/story-motion-art.js')+'\nStoryMotionArt',c),v={storyId:'village'};
 function urls(state){return [...api.images(v,'male',state)].map(i=>i.url)}
 assert.deepEqual(urls({id:'meal'}),['assets/story/motions/village.webp']);
 for(const state of [{id:'heal'},{id:'knife',actorCue:'elinaExit'}]){
  assert.deepEqual(urls(state),['assets/story/motions/village.webp','assets/story/motions/flowers.webp']);
 }
 assert.deepEqual(urls({id:'knife'}),['assets/story/motions/village.webp']);
});
