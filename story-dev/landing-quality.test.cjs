'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {dimensions,check}=require('./check-map.cjs');

for(const job of ['archer','mage','fighter'])test('landing_'+job+' native terrain, deck, ramp and shoreline at both edges and mid-scroll',()=>{
 const maps=[{portals:[]}],ids={windhaven:0},links=[],dist=path.join(__dirname,'dist');
 let clock=0;const loaded=[];
 const world={Image:class{constructor(){loaded.push(this)}},performance:{now:()=>clock},
  Windhaven:{data:{links,windhaven:maps[0]},linksFrom:id=>links.filter(l=>l.from===id)}};
 const h=vm.runInNewContext(fs.readFileSync(path.join(dist,'maps/harbor.js'),'utf8')+'\nLeafHarbor',world);
 h.install(maps,ids);
 const m=maps[ids['landing_'+job]],field=m.leafField;
 assert.deepEqual([m.width,m.height,m.groundY],[1620,720,574]);
 const art=field.enter(),[sea,ship,pier,shore]=art;
 assert.equal(field.enter(),art);assert.equal(field.images(),art);
 assert.equal(loaded.length,4);
 const harbor=h.images();
 assert.equal(harbor[1],ship);assert.equal(harbor[2],pier);assert.equal(loaded.length,6);
 assert.equal(sea.src,'assets/story/landings/'+job+'.webp');
 assert.equal(shore.src,'assets/story/landings/'+job+'-shore.webp');
 for(const i of art)[i.naturalWidth,i.naturalHeight]=dimensions(path.join(dist,i.src));
 assert.deepEqual([sea.naturalWidth,sea.naturalHeight],[1774,887]);
 for(const view of [0,170,340])for(clock of [0,1083,3250]){
  const calls=[],stack=[],transforms=[];
  let tx=0,ty=0,sx=1,sy=1;
  const g=new Proxy({
   save(){stack.push([tx,ty,sx,sy])},restore(){[tx,ty,sx,sy]=stack.pop()},
   translate(x,y){tx+=sx*x;ty+=sy*y},scale(x,y){sx*=x;sy*=y},
   transform(...args){transforms.push([tx,ty,...args])},
   drawImage(img,...a){
    const size=[img.naturalWidth,img.naturalHeight];
    const [x,y,w=size[0],height=size[1]]=a.length===8?a.slice(4):a;
    const dw=Math.round(Math.abs(w*sx)),dh=Math.round(Math.abs(height*sy));
    check(size,dw,dh,a.length===8?a.slice(0,4):[]);
    const left=tx+sx*x+(sx<0?-dw:0),top=ty+sy*y;
    calls.push({img,left,top,width:dw,height:dh,right:left+dw,bottom:top+dh});
   }
  },{get:(o,k)=>o[k]??(()=>{})});
  const t=clock/1000;
  assert(field.draw(g,view,1280,t));assert.equal(stack.length,0);
  const bg=calls.find(x=>x.img===sea),deck=calls.find(x=>x.img===ship);
  assert(bg.left<=0&&bg.right>=1280&&bg.top<=0&&bg.bottom>=720);
  const [base,bank]=calls.filter(x=>x.img===shore),planks=calls.find(x=>x.img===pier);
  assert(base.left<=0&&base.bottom>=720&&base.top<bank.bottom);
  assert.equal(bank.left+view,0);
  assert.equal(bank.top+(job==='archer'?59:64),m.groundY);
  assert.equal(planks.top+20,m.groundY);
  assert(planks.left<bank.right&&planks.right+view>656&&planks.bottom>=720);
  const [[endX,endY,scale,slope,,,dx,dy]]=transforms;
  assert.equal(endX+view,940);assert.equal(endY,deck.top+401);
  assert.equal(scale,1);assert.equal(dx,-284);assert.equal(endY+dy,574);
  for(const x of [0,126,350,420,430,656,732,798,940,1290]){
   const feet=574+Math.max(0,Math.min(284,x-656))*slope;
   assert(Math.abs(m.harborFloor(x,t)-feet)<1e-6);
   const actor={x,y:feet,vy:0,vx:190};m.harborWalk(actor,1/60);
   assert(Math.abs(actor.y-feet)<1e-6);
  }
 }
});
