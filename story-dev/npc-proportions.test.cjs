'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {ADULT,PLAYER,rig,blank}=require('./art-source/adult-npcs/rig.cjs');
const {dimensions}=require('./check-map.cjs');
const dist=path.join(__dirname,'dist');
const script=id=>fs.readFileSync(path.join(dist,'maps',id+'.js'),'utf8');
const size=id=>dimensions(path.join(dist,'assets/story',id+'.webp'));
const near=(x,y)=>assert(Math.abs(x-y)<1e-5,x+' vs '+y);
test('성인 기본 자세는 발에서 정수리 120, 턱 89. 모자, 해상도 및 동작과 무관하게 머리 31',()=>{
 assert.deepEqual(ADULT,{height:120,head:31});
 assert.deepEqual(PLAYER,{height:105,head:33});
 const src=blank(48,160);
 for(const [crown,chin,sole,unit,dip,lift] of [[24,55,144,1,0,0],[14,76,155,1.5,0,0],[18,42,121,1,15,0],[25,86,240,1.8,7,4]]){
  const {locate}=rig(src,{w:110,h:Math.round(160*unit),crown,chin,sole,unit,dip,lift});
  const line=v=>locate(24,v)[1]/unit;
  near(line(sole),160-lift);
  near(line(sole)-line(crown)+dip,120);
  near(line(sole)-line(chin)+dip,89);
  near(line(chin)-line(crown),31);
  assert(line(0)<line(crown));
 }
 assert.throws(()=>rig(src,{crown:55,chin:55,sole:144,w:96,h:144}),/Invalid/);
});
test('전신 시트와 원본 대화창은 서로 다른 칸을 사용한다',()=>{
 const shapes={'caldeon/actors':[672,432],'npcs/elina':[208,512],'npcs/duncan':[280,512],
  'npcs/veron':[224,512],'npcs/lumi':[208,512],'harbor/mira':[144,296],
  'motions/flowers':[3072,768],'motions/village':[3072,768],'windhaven/cast':[896,672]};
 for(const [name,shape] of Object.entries(shapes))assert.deepEqual(size(name),shape,name);
 for(let p=0;p<2;p++){
  const rows=6+p;
  assert.deepEqual(size('roads30/people-'+p),[136*5,160*rows]);
  assert.deepEqual(size('roads30/field-'+p),[120*5,144*rows]);
 }
});
test('네 교관은 장면에서 같은 전신을 사용하고 발은 보행선에 고정된다',()=>{
 const w={window:{},p:{x:1000},Image:class{naturalWidth=512}};
 vm.runInNewContext(script('roads30'),w);
 const r=w.window.LeafRoads;
 for(const [i,job] of ['warrior','mage','archer','fighter'].entries()){
  const img=r.mentorImage(job);
  assert.equal(img.src,'assets/story/ranges/residents.webp');
  const n=[12,3,14,11][i],poses=new Set();
  for(let t=0;t<7;t+=.1){
   const trace=[];
   assert(r.drawMentor({drawImage:(...a)=>trace.push(a)},job,900,t));
   assert.equal(trace.length,1);
   const [im,sx,sy,sw,sh,x,y,width,height]=trace[0];
   assert.equal(im,img);
   assert.deepEqual([sx,sw,sh],[(n%4)*128,128,128]);
   poses.add(sy-(n>>2)*256);
   assert.equal(x+width/2,900);assert.equal(y+height,574);
   assert.equal(height,128);
  }
  assert.deepEqual(poses,new Set([0,128]));
 }
 assert.equal(r.mentorImage('other'),undefined);
});
test('마을 대기, 보행과 달리기는 동일한 월드 배율과 발 기준점을 사용한다',()=>{
 class Image{complete=true;naturalWidth=3072;naturalHeight=768}
 const motion=vm.runInNewContext(script('story-motion-art')+'\nStoryMotionArt',{Image,performance:{now:()=>120}});
 for(const [name,speed,row] of [['엘리나',80,0],['로빈',0,1],['로빈',420,2],['미아',0,0],['레온',0,1],['레온',90,2]]){
  for(const dir of [-1,1]){
   const g={save(){},restore(){},translate(x,y){assert.deepEqual([x,y],[420,574])},
    scale(x,y){assert.deepEqual([x,y],[dir,1])},drawImage(...args){this.last=args}};
   assert(motion.actor(g,name,420,574,dir,speed,44));
   const [,,sy,w,h,dx,dy,dw,dh]=g.last;
   assert.deepEqual([sy,w,h],[row*256,256,256]);
   near(dw/256,1/1.8);near(dx+dw/2,0);near(dy+240*dh/256,0);
  }
 }
});
test('시가지 주민과 아이의 모든 프레임이 시트 내부에 있다',()=>{
 const [width,height]=size('caldeon/avenue/neighbors');
 const rows=vm.runInNewContext(script('harbor').match(/const streetFrames=(\[[\s\S]*?\]);/)[1]);
 let top=0;
 for(const [i,[y,w,h,x,feet,n,cols]] of rows.entries()){
  assert.equal(y,top);assert(x>0&&x<w&&feet<=h&&w*cols<=width);
  if(i<4)assert(feet<85);else if(i!==12)assert(feet>=120);
  top+=Math.ceil((n+(cols===17?1:0))/cols)*h;
 }
 assert.equal(top,height);
});
test('동부 야영지의 턱과 발 위치, 부축 보행 시트 32칸',()=>{
 const cast=vm.runInNewContext(script('east-road')+';RabbitStory',{Image:class{
  set src(key){this.naturalWidth=size(key.slice(13,-5))[0]}
 }});
 for(const [name,w,h,body] of [['marien',173,365,89],['rowen',258,383,89],['theo',311,320,65],['hurt',345,856,86]]){
  assert.deepEqual(size('remorse/'+name),[w,h]);
  const calls=[];
  cast.person({drawImage:(...args)=>calls.push(args)},name,450);
  const [head,coat]=calls;
  near(head[6]+head[8],574-body);near(coat[6]+coat[8],574);
  near(head[8]*(1-({marien:11,rowen:43,theo:20,hurt:28})[name]/head[4]),31);
 }
 for(const pair of ['Kyle-Theo','Rowen-Marien'])assert.deepEqual(size('remorse/'+pair),[320*8,288*4]);
});
