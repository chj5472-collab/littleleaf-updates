'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot(){
 const noop=()=>{},draws=[],requests=[];
 const el={setAttribute:noop,querySelector:()=>({addEventListener:noop}),querySelectorAll:()=>[],addEventListener:noop};
 const g={clearRect:noop,save:noop,restore:noop,drawImage:s=>draws.push(s)};
 const c=vm.createContext({console,AbortController,StoryMotionArt:{},addEventListener:noop,
  document:{readyState:'loading',addEventListener:noop,createElement:()=>el},Path2D:class{},
  LeafFieldKit:{bake:(sex,mask,copy,signal,portraitOnly)=>new Promise(done=>{
   requests.push({sex,mask,signal,portraitOnly,finish(surface){copy('idle',0,338,surface,280,472);done()}});
  })}});
 c.window=c;
 for(const f of ['slot-floor','gear/prologue-data','gear/prologue','gear/story-outfit','gear/entry'])
  vm.runInContext(fs.readFileSync(__dirname+'/dist/'+f+'.js','utf8'),c,{filename:f});
 c.alignSlotFeet=noop;
 const canvas={getContext:()=>g,width:360,height:400};
 return {c,draws,requests,show:(s,native=()=>assert.fail('unexpected fallback'))=>c.LeafSlotPreview.show(canvas,s,native,()=>true)};
}
const save=(gender='male')=>({custom:{gender},p:{story:{id:'test'},gear:{version:1,inventory:[],equipped:{}}}});
test('slot uses only equipped UIDs for all seven slots in each starter set',async()=>{
 const {c,requests,show}=boot(),parts=c.PrologueParts;
 for(const [tier,ids] of [parts.ids,parts.campIds,parts.huntIds].entries()){
  const s=save(),gear=s.p.gear;
  parts.slots.forEach(({id},i)=>{gear.inventory.push({uid:id,itemId:ids[i]});gear.equipped[id]=id});
  const before=JSON.stringify(s),pending=show(s),r=requests.at(-1);
  assert.equal(r.mask,127|(127<<(7*tier)));assert.equal(r.portraitOnly,true);
  r.finish({});await pending;assert.equal(JSON.stringify(s),before);
  gear.inventory[0].pending=true;delete gear.equipped.hat;gear.equipped.cape='missing';
  const changed=show(s),next=requests.at(-1);
  assert.equal(next.mask,60|(60<<(7*tier)));next.finish({});await changed;
 }
});
test('late slot frames cannot repaint a new character or a closed panel',async()=>{
 const {c,requests,draws,show}=boot(),a=show(save()),b=show(save('female'));
 assert.equal(requests[0].signal.aborted,true);assert.equal(requests[1].sex,'female');
 assert.equal(requests[1].mask,0);requests[1].finish('second');await b;
 requests[0].finish('first');await a;
 const late=show(save());c.LeafSlotPreview.cancel();requests[2].finish('late');await late;
 assert.deepEqual(draws,['second']);
});
test('job and legacy previews keep native portraits',async()=>{
 const {requests,show}=boot();let calls=0;
 for(const p of [{job:'warrior',gear:{}},{}])await show({p,custom:{}},()=>{calls++;return []});
 assert.equal(calls,4);assert.equal(requests.length,0);
});
