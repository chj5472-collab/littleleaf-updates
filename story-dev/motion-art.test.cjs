'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const meta='../art-source/story/motions/anchors/';
function fixture(){
 const requests=[],draws=[];
 class Image{
  set src(path){
   requests.push(path);this.path=path;
   const file=fs.readFileSync(__dirname+'/dist/'+path);
   if(file.toString('ascii',8,16)==='WEBPVP8X'){
    assert.ok(file[20]&16,'alpha channel');this.naturalWidth=1+file.readUIntLE(24,3);
    this.naturalHeight=1+file.readUIntLE(27,3);this.complete=true;return;
   }
   assert.equal(file.toString('ascii',8,16),'WEBPVP8L');
   const bits=file.readUInt32LE(21);
   this.naturalWidth=(bits&16383)+1;this.naturalHeight=((bits>>>14)&16383)+1;
   assert.ok(bits&(1<<28),'alpha channel');
   this.complete=true;
  }
 }
 const clock={now:()=>clock.ms,ms:0},g={
  save(){},restore(){},translate(x,y){this.root=[x,y]},scale(x,y){this.flip=[x,y]},
  drawImage(img,sx,sy,w,h,x,y,dw,dh){
   assert.ok(sy>=0&&sy+h<=img.naturalHeight);assert.equal(w,h);
   assert.ok(sx>=0&&sx+w<=img.naturalWidth);
   assert.equal(dw,dh);assert.equal(x,-dw/2);
   assert.ok(Math.abs(y+(w===400?380:240)*dh/h)<.0001);
   draws.push({path:img.path,k:sx/w,row:sy/h});
  }
 };
 const api=vm.runInNewContext(fs.readFileSync(__dirname+'/dist/maps/story-motion-art.js','utf8')+'\nStoryMotionArt',{Image,performance:clock});
 return {api,requests,draws,g,clock};
}
test('both heroes share the field root, empty hands and all timing markers',()=>{
 for(const sex of ['male','female']){
  const {api,requests,g,draws}=fixture(),map={yard:true,storyId:'homeYard'};
  const p={x:456,y:574,story:{id:'dream',prologue:'wake'},dir:-1,equipped:{weapon:'story.knife'}};
  const before=JSON.stringify(p),images=api.images(map,sex,p.story);
  assert.equal(images.length,1);
  for(const id of ['sleep','wake','palm']){
   const m=require(meta+id+'-anchors.json').motions[id],cells=m[sex];
   const img=images[0];assert.ok(img.path.endsWith('/'+sex+'.webp'));
   assert.equal(img.naturalWidth,9600);assert.equal(img.naturalHeight,800);
   const source=fs.readFileSync(__dirname+'/../'+m.sheetRoot+m.files[sex]);
   assert.equal((source.readUInt32LE(21)&16383)+1,m.count*400);
   assert.equal(cells.length,m.count);
   let elapsed=0;
   for(const c of cells){
    assert.equal(c.motionId,id);assert.deepEqual(c.root,[200,380]);
    assert.equal(c.startMs,elapsed);assert.equal(c.ms,m.frameMs[c.k]);elapsed+=c.ms;
    for(const key of ['guard','bladeRad','bladeLength'])assert.equal(c[key],null);
    assert.equal(c.weaponVisible,false);
    for(const key of ['gripZone','freeHandZone','shoulder','cape','brow','bootTops'])assert.equal(c[key].length,2);
    const cue=id==='palm'&&c.k>=5?{id:'rise',ms:c.startMs-1100}:{id,ms:c.startMs};
    assert.ok(api.player(g,p,sex,map,cue));
    assert.equal(draws.at(-1).k,c.k+(id==='palm'?12:0));
    assert.equal(draws.at(-1).row,id==='wake'?1:0);
    assert.deepEqual(g.root,[456,574]);assert.deepEqual(g.flip,[-1,1]);
   }
   assert.equal(elapsed,m.durationMs);
  }
  assert.equal(api.pose({id:'palm',ms:60000})[1],4);
  assert.equal(api.pose({id:'rise',ms:60000})[1],11);
  assert.equal(requests.length,1);assert.equal(JSON.stringify(p),before);
  images[0].complete=false;assert.equal(api.player(g,p,sex,map,{id:'sleep'}),false);
  p.story.prologue='walk';assert.equal(api.player(g,p,sex,map,{id:'wake'}),false);
  assert.equal(api.images(map,sex,p.story).length,0);
 }
});
test('NPC steps use travel, idle frames use their own clock, legacy art remains available',()=>{
 const {api,g,requests,draws,clock}=fixture();
 const spec=require(meta+'npc-motions.json');
 for(const m of Object.values(spec.motions)){
  clock.ms=0;
  for(let k=0;k<m.count;k++){
   const dist=m.cyclePx?(k+.25)*m.cyclePx/m.count:0;
   assert.ok(api.actor(g,m.name,343,574,-1,m.cyclePx?170:0,dist));
   assert.equal(draws.at(-1).k,k);const index=['elina-walk','robin-idle','robin-run','mia-idle','leon-idle','leon-walk'].indexOf(m.id);
   assert.equal(draws.at(-1).row,index%3);
   assert.ok(draws.at(-1).path.endsWith(index<3?'/flowers.webp':'/village.webp'));
   assert.deepEqual(g.root,[343,574]);assert.deepEqual(g.flip,[-1,1]);
   clock.ms+=m.frameMs?.[k]||0;
  }
 }
 assert.equal(api.actor(g,'엘리나',0,574,1,0,0),false);
 assert.equal(api.actor(g,'베론',0,574,1,0,0),false);
 assert.equal(requests.length,2);
});
