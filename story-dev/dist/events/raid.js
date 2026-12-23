'use strict';
// Everything runs on the development client's existing audio context and volume buses.
const StoryRaid=(()=>{
 const canvas=document.getElementById('world'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 let phase='',since=0,beat=0,crack=0,noise,channel,storyLine=-1,busy=false,title=0,elapsed=0,last=0;
 const bounded=x=>Math.max(0,Math.min(1,x));
 const chapter=document.createElement('div');
 chapter.id='leaf-chapter';chapter.hidden=true;
 chapter.innerHTML='<small>제 1 장　·　끝</small><strong>수프가 식기 전에</strong><span>◆</span>';
 document.getElementById('leaf-scene').append(chapter);
 function audio(next){
  const bus=leafSound.storyBus();
  if(!bus)return;
  const {ac,music,fx,out}=bus,now=ac.currentTime;
  if(!noise||noise.sampleRate!==ac.sampleRate){
   noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
   const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1
  }
  function pulse(delay,length,from,to,volume,kind='sine',rise=.012){
   const at=now+delay,g=ac.createGain(),src=kind==='air'?ac.createBufferSource():ac.createOscillator();
   if(kind==='air'){
    src.buffer=noise;
    const f=ac.createBiquadFilter();f.type='bandpass';f.Q.value=.78;
    f.frequency.setValueAtTime(from,at);f.frequency.exponentialRampToValueAtTime(to,at+length);
    src.connect(f);f.connect(g)
   }else{
    src.type=kind;src.frequency.setValueAtTime(from,at);src.frequency.exponentialRampToValueAtTime(to,at+length);src.connect(g)
   }
   g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(volume,at+rise);
   g.gain.exponentialRampToValueAtTime(.0001,at+length);g.connect(channel);
   src.start(at);src.stop(at+length+.01)
  }
  if(next!==phase||(!channel&&next&&next!=='silence')){
   // The grove falls quiet on the alarm. Let the score through in both villages.
   const level=({blast:0,fire:.82,heart:.45,silence:0,wind:.94})[next]??1;
   music.gain.setTargetAtTime(level,now,next==='blast'?.028:next==='wind'?.75:.28);
   fx.gain.setTargetAtTime(next==='silence'?0:1,now,next==='silence'?.045:.13);
   if(channel)channel.gain.setTargetAtTime(0,now,next==='heart'?.28:.06);
   channel=null;beat=crack=now;
   if(!next||next==='silence')return;
   channel=ac.createGain();channel.connect(out);
   if((next==='blast'||next==='fire')&&phase!=='heart'&&phase!=='silence'){
    pulse(0,1.75,135,30,.43);
    pulse(0,2.4,1500,68,.64,'air');
    for(let j=0;j<9;j++)pulse(.15+j*.107,.36,290+j*65,85,.21,'air');
    if(next==='fire'){
     // Distant falling cries behind the collapsing timbers.
     for(let k=0;k<3;k++)pulse(.48+k*.055,1.15,760+k*9,374+k*6,.013,'triangle',.27);
    }
   }
  }
  if(!channel||ac.state!=='running'||document.hidden)return;
  if(next==='heart'&&now>=beat){
   pulse(0,.26,84,39,.29);pulse(.19,.23,83,46,.17);
   beat=now+(storyLine>7?1.42:1.06);
  }
  if(now<crack)return;
  if(next==='grove'){
   for(let i=0;i<3;i++)pulse(.135*i,.115,2200+i*132,3380,.009);
   crack=now+3+Math.random()*3;
  }else if(next==='wind'){
   pulse(0,2.8,150+Math.random()*90,320+Math.random()*180,.043,'air',1.3);crack=now+2.2+Math.random()*4;
  }else if(next==='fire'||next==='blast'){
   if(now>=beat){
    pulse(0,2.8,155+Math.random()*50,83,next==='fire'?.095:.17,'air',.56);
    if(next==='fire'&&now>beat+.02&&Math.random()<.18)pulse(0,1.2,83,30,.15);
    beat=now+1.35+Math.random()*1.9;
   }
   pulse(0,.06+Math.random()*.11,1500+Math.random()*3400,380,.032,'air',.004);
   crack=now+.085+Math.random()*.32
  }
 }
 function mode(){
  if(!started||document.hidden||window.leafLoading)return '';
  const id=MAPS[p.map]?.storyId,a=p.story;
  if(id==='flowers'){
   if(a?.id==='flower'||(a?.actorCue==='alarm'&&![ 'wake','rise','standing'].includes(StoryEvents.art?.()?.id)))return 'grove';
   if(a?.id==='alarm'||a?.id==='farewell')return 'blast'
  }
  if(id==='fire'){
   if(storyLine>=11||a?.id==='ash')return 'silence';
   return storyLine>=0?'heart':'fire'
  }
  return id==='ruins'?'wind':''
 }
 function sync(){
  const next=mode();
  if(next||phase)audio(next);
  if(next!==phase){since=elapsed;phase=next}
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&channel)channel.gain.setTargetAtTime(0,channel.context.currentTime,.025);else if(channel)channel.gain.setTargetAtTime(1,channel.context.currentTime,.08)});
 function line(i){
  storyLine=i;
  sync()
 }
 function arrival(){
  if(busy||Story.paused||menuOpen||action||p.vy||window.leafLoading||!started)return;
  const state=p.story,place=MAPS[p.map]?.storyId;
  if(!state)return;
  const intro=place==='fire'&&state.id==='farewell'&&!state.seenFire;
  const end=place==='fire'&&state.raidEnd==='farewell';
  const epilogue=place==='ruins'&&state.raidEnd==='ash';
  if(!intro&&!end&&!epilogue)return;
  const aftermath=()=>{
   if(state!==p.story||p.map!==Story.ids.fire)return;
   const x=p.x;
   loadMap(Story.ids.ruins);
   p.x=x;p.dir=1;cam=cameraForPlayer();
   delete state.raidEnd;
  };
  // Start at the eastern edge, keeping the portal arrival and the spring on screen.
  // Pan across the entire street before tightening on Elina.
  const width=typeof W==='number'?W:1280;
  if(intro){
   cam=Math.max(0,WORLD-width);
   MAPS[p.map].villageArt?.beginPan?.();
  }
  const steps=intro?[
   {type:'face',dir:p.x>(Story.marker()??480)?-1:1},
   {type:'wait',ms:850},
   {type:'focus',x:WORLD/2,y:360,zoom:1,ms:1450},
   {type:'wait',ms:320},
   {type:'focus',x:width/2,y:360,zoom:1,ms:1450},
   {type:'wait',ms:350},
   {type:'focus',x:Story.marker()??480,y:510,zoom:1.24,ms:750},
   {type:'wait',ms:350},
   {type:'say',who:'player',expression:'worried',line:'저기, 저 앞치마… 아주머니!',minMs:700},
   {type:'focus',x:cameraForPlayer()+width/2,zoom:1,ms:1450}
  ]:end?[
   {type:'wait',ms:680},{type:'fade',opacity:1,ms:1450},{type:'wait',ms:1950,transfer:aftermath},
   {type:'fade',opacity:0,ms:880}
  ]:[
   {type:'fade',opacity:1,ms:900},
   {type:'actor',ms:3200,update(t){title=Math.min(1,t*5,(1-t)*5);chapter.hidden=false;chapter.style.opacity=title}},
   {type:'fade',opacity:0,ms:780}
  ];
  busy=true;
  StoryEvents.play(steps).then(result=>{
   busy=false;chapter.hidden=true;title=0;
   if(state!==p.story||!['complete','skip'].includes(result))return;
   if(intro)state.seenFire=true;else if(end)aftermath();else delete state.raidEnd;
   save()
  })
 }
 function tick(){
  const t=performance.now();elapsed+=Math.min(80,t-last)*.001;last=t;
  sync();arrival()
 }
 // Anchors on the 2050-wide village plate. Keep debris and smoke behind the actors.
 const roofs=[[330,254,169],[1003,272,217],[1620,246,158]];
 function village(g,view,t,ruin){
  const {sin,cos,round}=Math;
  const rnd=i=>Math.abs(sin(i*341.71)*9876)%1;
  const shade=g.createLinearGradient(0,0,0,720);
  shade.addColorStop(0,ruin?'#19182bea':'#390f1ace');
  shade.addColorStop(.65,ruin?'#241930b5':'#53122072');
  shade.addColorStop(.8,ruin?'#43334490':'#50162433');
  shade.addColorStop(1,'#160f21c9');
  g.fillStyle=shade;g.fillRect(view,0,W,720);
  for(const [x,y,w] of roofs){
   if(x+w+280<view||x-w-90>view+W)continue;
   g.save();g.translate(x,y);
   // Broken beams, slate and soot stay put as the camera moves.
   for(let i=0;i<(ruin?68:32);i++){
    const dx=round((rnd(i+x)*2-1)*w),dy=round(rnd(i+x+22)*34);
    g.save();g.translate(dx,GROUND-y-19-dy);
    g.rotate((rnd(i+x+4)-.5)*1.4);
    const len=round(10+rnd(i)*48);
    g.fillStyle=i%2?'#211929':'#3d2932';g.fillRect(0,0,len,10);
    g.fillStyle=ruin?'#755453':'#d25a29';g.fillRect(0,0,len-4,2);
    g.restore();
   }
   if(ruin){
    for(let j=0;j<4;j++){
     g.save();g.translate((j-1.5)*w*.43,GROUND-y-62-rnd(j+x)*65);
     g.rotate((rnd(j+15+x)-.5)*2.6);g.scale(.8,.48+rnd(j+x+1)*.57);
     g.fillStyle='#191521';g.fillRect(-9,-102,18,202);
     g.fillStyle='#644552';g.fillRect(-8,-94,3,181);
     g.fillStyle='#392934';g.fillRect(-48,-73,88,13);
     g.restore();
    }
   }
   for(let i=0;i<28;i++){
    const u=(i/28+t*(ruin ? .059:.155))%1;
    const dx=(rnd(i+x)-.5)*w*1.6+u*138+sin(t+i)*14;
    const r=(ruin?15:31)+u*70;
    g.globalAlpha=(ruin ? .27:.52)*sin(Math.PI*u);
    ellipse(g,dx,68-u*360,r,r*.83,i%2?'#302531':'#17152a');
   }
   g.globalAlpha=1;
   if(!ruin){
    g.globalCompositeOperation='screen';
    const halo=g.createRadialGradient(0,0,15,0,0,250);
    halo.addColorStop(0,'#ff941bca');halo.addColorStop(1,'#ff3c0000');
    g.fillStyle=halo;g.fillRect(-250,-250,500,500);
    g.globalCompositeOperation='source-over';
    for(let i=-10;i<=10;i++){
     const dx=round(i*w/10),base=round(Math.abs(i)*10-11+sin(i*19+x)*21);
     const h=round(65+sin(i*3+t*6+x)*22+cos(i*2-t*4)*20+rnd(i+x)*65+sin(i*.7+x)*22);
     for(let k=0;k<3;k++){
      g.fillStyle=['#bd2e18','#ff7716','#ffe672'][k];
      const height=h*(1-.31*k);
      for(let j=0;j<height;j+=6){
       const u=j/height,b=round((1-u)*(26-k*6));
       g.fillRect(dx-b+round(u*(14+13*sin(i+x+t*7+u*4))),base-j,2*b,7);
      }
     }
    }
   }
   for(let i=0;i<37;i++){
    const u=(i*.618+t*(ruin ? .12:.42))%1;
    g.globalAlpha=sin(Math.PI*u);
    g.fillStyle=ruin?'#db9777':'#ffed82';
    g.fillRect(round((rnd(i+x)-.5)*w*2+u*47),round((ruin?GROUND-y-30:35)-u*(ruin?90:245)),3,4);
   }
   g.restore();
  }
 }
 function house(x,ruin){
  if(x+270<cam||x-270>cam+W)return;
  const random=i=>Math.abs(Math.sin(i*417.31+x)*9827)%1;
  const wood='#412330',burnt='#241b29';
  ctx.save();ctx.translate(x,GROUND);
  const rect=(x,y,w,h,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),w,h)};
  function plank(ax,ay,bx,by,w,c){
   ctx.save();ctx.translate(ax,ay);ctx.rotate(Math.atan2(by-ay,bx-ax));
   const n=Math.hypot(by-ay,bx-ax);
   rect(0,-w/2,n,w,c);rect(0,-w/2,n,2,ruin?'#58414a':'#d0733c');
   for(let i=0;i<7;i++)rect(n*random(i+ay)*.74,random(i+ax)*w-w*.5,n*.22,2,'#20152890');
   ctx.restore()
  }
  if(!ruin){
   for(let j=0;j<12;j++)for(let i=0;i<10;i++){
    rect(-150+i*30,-174+j*14,30,14,['#99553d','#9b583e','#a56341','#965139'][Math.floor(random(i+j*11)*4)]);
   }
   for(let i=-2;i<=2;i++)plank(i*71,-181,i*71,0,15,wood);
   for(const s of [-1,1]){
    plank(s*142,-99,s*62,-178,13,wood);
    const b=s*103;
    rect(b-31,-136,62,81,burnt);
    for(let i=0;i<2;i++)for(let j=0;j<3;j++)
     rect(b-24+26*i,-129+j*23,21,19,['#f8771e','#ffad37','#ffe587'][Math.floor(random(j+i+s)*3)]);
    rect(b-36,-58,72,8,wood);
    plank(b-28,-112,b+35,-82,10,burnt)
   }
   rect(-43,-120,86,120,wood);rect(-34,-112,68,112,'#341424');
   for(let i=0;i<4;i++)rect(-30+15*i,-107,13,106,'#582733');
   rect(-28,-67,56,6,burnt);rect(-28,-25,56,6,burnt);rect(17,-58,6,7,'#dda149');
   for(let j=0;j<12;j++){
    const w=165-j*10;
    for(let i=-w;i<w;i+=18)rect(i,-185-j*8,17,8,['#592031','#823039','#a53f2f'][Math.floor(random(8*i+j)*3)])
   }
   plank(-170,-169,170,-169,17,burnt);
  }else{
   rect(-156,-109,312,109,'#1e1726');
   for(let j=0;j<5;j++)for(let i=0;i<12;i++){
    const u=random(i+12*j);
    if(j>u*7+1)continue;
    rect(-159+i*26+(j%2)*9,-19-j*19,24,17,['#60454a','#513d46','#372739'][Math.floor(u*3)])
   }
   for(let i=-2;i<3;i++){
    const ax=i*67,ay=-125-random(i+6)*124;
    plank(ax,0,ax+random(i)*40-20,ay,17,burnt);
    plank(ax,ay+36,ax+62,ay+58,10,wood);
   }
   plank(-178,-32,-48,-178,21,burnt);plank(-57,-165,175,-28,25,burnt);
   plank(-145,-80,104,-36,14,wood)
  }
  for(let i=0;i<(ruin?72:28);i++){
   const u=random(342+i),a=365*random(78+i)-182;
   rect(a,-u*(ruin?47:19),9+Math.floor(u*19),7+Math.floor(u*8),i%3?burnt:wood)
  }
  ctx.restore()
 }
 function flames(x){
  if(x+270<cam||x-270>cam+W)return;
  const t=elapsed;
  ctx.save();
  const glow=ctx.createRadialGradient(x,343,15,x,343,262);
  glow.addColorStop(0,'#ffb532a8');glow.addColorStop(1,'#ff461000');
  ctx.fillStyle=glow;ctx.fillRect(x-265,78,530,530);
  for(let j=0;j<17;j++){
   const u=(t*.24+j*.157)%1;
   ctx.fillStyle='rgba(37,22,37,'+(.38*(1-u))+')';
   const w=37+u*100;
   ctx.beginPath();ctx.arc(x+Math.cos(j*4)*87+u*126,314-u*352,w,0,Math.PI*2);ctx.fill()
  }
  for(let j=-15;j<=15;j++){
   const base=GROUND-159-(15-Math.abs(j))*5+Math.round(Math.sin(j+t*4)*10);
   const height=72+37*Math.sin(j*.72+t*3)+22*Math.cos(j*1.7-t*4)+28*Math.sin(t*4+j*.28)**2;
   for(let k=0;k<3;k++){
    const h=height*(1-k*.31),w=18-k*4;
    ctx.fillStyle=['#e73918','#ff8a18','#ffe576'][k];
    for(let y=0;y<h;y+=6){
     const u=y/h,d=(1-u)*w;
     const px=x+j*11+u*(14+17*Math.sin(t*4+j*.28+y*.052)+8*Math.sin(t*8+j+y*.09));
     ctx.fillRect(Math.round((px-d)/3)*3,base-y,Math.ceil(d*2/3)*3,7)
    }
   }
  }
  ctx.restore()
 }
 function draw(){
  const dt=elapsed-since,fire=['fire','silence','heart'].includes(phase),blast=phase==='blast';
  const shake=(blast||phase==='fire')&&!reduce.matches?bounded(1-dt/.86):0;
  canvas.style.translate=shake?Math.round(Math.sin(dt*79)*shake*9)+'px '+Math.round(Math.sin(dt*115)*shake*6)+'px':'';
  const gray=phase==='silence'?1:phase==='heart'?Math.min(.9,.12+storyLine*.073):phase==='wind'?.63:0;
  canvas.style.filter=gray?'grayscale('+gray+')':'';
  if(!fire&&!blast&&phase!=='wind')return;
  ctx.save();
  if(fire||blast){
   const wash=ctx.createLinearGradient(0,0,0,H);
   wash.addColorStop(0,fire?'#290e1ac9':'#62102182');wash.addColorStop(.65,fire?'#b52b081f':'#b124060b');wash.addColorStop(1,'#1b0b1a87');
   ctx.fillStyle=wash;ctx.fillRect(0,0,W,H);
   if(shake){ctx.fillStyle='rgba(255,105,56,'+(.38*shake**3)+')';ctx.fillRect(0,0,W,H)}
  }
  if(blast&&dt<3.8){
   for(let i=0;i<14;i++){
    const u=dt-i*.037;if(u<0)continue;
    const x=110+(i*173)%685+u*247,y=370-(i*29)%157-u*154;
    const wing=8*Math.sin(u*23+i);
    ctx.strokeStyle='#261523';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(x-10,y-wing);ctx.lineTo(x,y);ctx.lineTo(x+10,y-wing);ctx.stroke()
   }
  }
  for(let i=0;i<(fire?120:46);i++){
   const x=(i*317+elapsed*(32+i%71)+Math.sin(elapsed*2+i)*18+W)%W;
   const y=(i*191+elapsed*(phase==='wind'?31:-44-i%68))%H;
   ctx.fillStyle=fire&&i%3===0?'#ffca55':i%2?'#251827aa':'#d8c4a28c';
   ctx.fillRect(Math.floor(x),Math.floor((y+H)%H),i%4+2,3)
  }
  ctx.restore()
 }
 return {tick,draw,village,house,flames,line,sync,phase:()=>phase};
})();
