'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),test=require('node:test');
const stories={},routes=Object.fromEntries(Object.entries(require('./hearth-routes.json')).filter(([k])=>["emberstep","tidebreak","cinderpit"].includes(k)));
const source=fs.readFileSync(path.join(__dirname,'dist/events/hearth-fighter.js'),'utf8');
const load=()=>{
 const out={};
 vm.runInNewContext(source,{window:{LeafHearth:{register(k,p){assert(!out[k]);out[k]=p}}}});
 return out;
};
Object.assign(stories,load());
const copy=o=>JSON.parse(JSON.stringify(o));
const env={time:1.2,key:'SPACE',prev:null,elapsed:.16,action:'',advised:false,actor(){},label(t,x,y){assert(t&&x>=0&&x<=960&&y>=0&&y<=376)}};
const g={save(){},restore(){},scale(){},translate(){},fillRect(...a){assert(a.every(Number.isFinite));assert(a[2]>=0&&a[3]>=0)}};
for(const [key,keys] of Object.entries(routes)){
 test(key+' · keyboard + checkpoint + draw + click',()=>{
  const data=stories[key],scene=data.scene;
  assert(data.token.length<=9);data.icon(g,1);
  let s=copy(scene.initial(env));
  for(let j=0;j<keys.length;j++){
   const k=keys[j],before=copy(s);
   assert(scene.help(s,env));assert(scene.hint(s,env));
   scene.draw(g,s,env);
   let click=false;
   for(let x=24;x<960&&!click;x+=24)for(let y=12;y<376;y+=16)if(scene.click(s,x,y,env)===k){click=true;break}
   assert(click,k+' not clickable');
   const old=load()[key].scene,next=copy(s),r=old.act(next,k,env)||{},r2=scene.act(s,k,env)||{};
   assert.deepEqual(copy(s),copy(next));assert.deepEqual(copy(r),copy(r2));
   assert.equal(!!r.won,j===keys.length-1,JSON.stringify({j,k,s,r}));
   assert(s.step>=0&&s.step<3&&JSON.stringify(s).length<8000);
   scene.draw(g,s,{...env,prev:before,action:k});s=copy(s);
  }
  assert.equal(s.step,2);assert(s.done);
 });
}

const keysByGlyph={'←':'left','→':'right','↑':'up','↓':'down','S':'use'};
for(const [key,data] of Object.entries(stories))test(key+' · recover via hints from every reachable state',()=>{
 const sc=data.scene,visited=new Set(),queue=[copy(sc.initial(env))];
 for(let i=0;i<queue.length;i++){
  const s=queue[i],token=JSON.stringify(s);
  if(visited.has(token)||s.done)continue;
  visited.add(token);
  assert(visited.size<2500,'excess states');
  for(const button of ['up','left','down','right','use']){
   const probe=copy(s);sc.act(probe,button,env);
   if(!visited.has(JSON.stringify(probe)))queue.push(copy(probe));
  }
  const run=copy(s);
  let won=false;
  for(let n=0;n<74&&!won;n++){
   const h=sc.hint(run,env),command=keysByGlyph[h[0]];
   assert(command,h);
   const result=sc.act(run,command,{...env,advised:true});
   won=!!result?.won;
  }
  assert(won,JSON.stringify({s,run}));
 }
 console.log(key,'reachable unfinished states',visited.size);
});
