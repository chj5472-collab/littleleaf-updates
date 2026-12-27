'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const read=f=>fs.readFileSync(__dirname+'/'+f,'utf8');
function boot(){
 const pages=[],calls=[],noop=()=>{};
 class Image{
  set src(url){this.url=url;if(url.startsWith('gear/front/')){
   assert(fs.existsSync(__dirname+'/dist/'+url));pages.push(url);
  }}
  async decode(){}
 }
 const g=new Proxy({createLinearGradient:()=>({addColorStop:noop}),drawImage(image,...v){
  assert.ok(image);assert(v.every(Number.isFinite));
  if(image.url?.startsWith('gear/front/'))calls.push([image.url,...v]);
 }},{get:(obj,key)=>obj[key]??noop});
 const c=vm.createContext({Image,Path2D:class{},console,addEventListener:noop,
  portraitLayer:()=>({naturalWidth:200,naturalHeight:360,async decode(){}}),
  document:{addEventListener:noop,createElement:()=>({getContext:()=>g})}});
 c.window=c;
 for(const file of ['model','weapon-catalog','first-job-data','first-job-drops','shared-armor','first-job','options','front-view'])
  vm.runInContext(read('dist/gear/'+file+'.js'),c);
 vm.runInContext(read('dist/slot-floor.js'),c);
 return {c,pages,calls};
}
test('current wardrobe and inherited clothes use dedicated front tiles for both sexes',async()=>{
 const {c,pages,calls}=boot(),api=c.LeafFirstJob,view=c.LeafFrontView;
 const all=[...api.stock,...c.LeafSharedArmor.items,...c.LeafSharedArmor.exclusive,...c.LeafFirstWeapons.list()].filter(it=>api.usable({job:'warrior',level:30},it));
 assert.equal(all.length,63);
 for(const sex of ['female','male']){
  for(const item of all){
   const actor={job:'warrior',level:30,equipment:{weapon:item.kit},gear:{version:1,inventory:[{itemId:item.id,uid:'a'}],firstEquipped:{[item.slot]:'a'}}};
   const copy=JSON.stringify(actor);
   const tile=item.kit?view.armament(item,item.kit):view.part(item);
   assert(tile&&tile[1]>=0,item.id);
   calls.length=0;
   const frame=await c.LeafJobFront(actor,sex,{});
   assert.equal(frame.height,720,item.id);
   const [page,index]=tile,cols=[6,6,4,5][page];
   assert(calls.some(([url,x,y])=>url.includes(['f8a2','3856','9c61','5ca8'][page])&&x===index%cols*148+2&&y===Math.floor(index/cols)*172+2),item.id);
   assert.equal(JSON.stringify(actor),copy);
  }
  for(let stage=0;stage<3;stage++)for(let i=0;i<7;i++){
   const mask=(1<<i)|(1<<(i+7*stage));
   const frame=await c.LeafSlotFront(sex,mask,{});
   assert.equal(frame.height,720);
   const outfit=view.starter(mask);
   assert.equal(Object.values(outfit)[0].stage,stage);
   for(const job of c.LeafFirstJobDrops.jobs)assert(await view.draw(job,sex,outfit,{},{}));
  }
 }
 assert.equal(pages.length,4);
});
test('promotion-only saves, both genders, no cross-slot reuse after cancellation',async()=>{
 const {c}=boot();
 for(const [job,kits] of Object.entries({warrior:['dualBlades','greatsword','swordShield'],mage:['staff','distanceStaff','orb','spellbook'],fighter:['handWrap','ironFist','leatherFist'],archer:['longbow','shortbow','crossbow']})){
  for(const sex of ['female','male'])for(const weapon of kits){
   const actor={job,equipment:{weapon,armor:true}};
   assert(c.LeafFrontView.armament(null,weapon));
   const f=await c.LeafJobFront(actor,sex,{});
   assert.equal(f.y,944);
   assert.equal(await c.LeafJobFront(actor,sex,{aborted:true}),undefined);
  }
 }
 const tag=JSON.parse(read('rules.json')).find(row=>row[2].includes('slot-floor.js'))[2];
 assert.match(tag,/gear\/front-view.js.*slot-floor.js/);
});
test('field canvases cannot replace raw front art during repeated equipment changes',async()=>{
 const {c}=boot();
 c.frontArt=new Map();
 let calls=0,decoded=0;
 c.portraitLayer=(id,dir)=>{
  calls++;
  c.frontArt.set('assets/'+dir+'/'+id+'.webp',{naturalWidth:200,naturalHeight:360,async decode(){decoded++}});
  return {width:200,height:360}; // field composite, no Image.decode()
 };
 for(const job of ['warrior','mage','archer','fighter'])for(const sex of ['male','female']){
  for(const mask of [127,127<<7|127,127<<14|127]){
   const frame=await c.LeafFrontView.draw(job,sex,c.LeafFrontView.starter(mask),{});
   assert.equal(frame.y,944);
  }
 }
 assert.equal(calls,8);
 assert.equal(decoded,24);
});
