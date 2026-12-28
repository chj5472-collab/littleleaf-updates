'use strict';
window.LeafFeastStage=(()=>{
 const C=x=>Math.min(1,Math.max(0,x)),E=x=>C(x)**2*(3-2*C(x)),R=Math.round;
 function sound(){
  const bus=typeof leafSound==='undefined'?null:leafSound.storyBus?.(),tracks={},nodes=new Set();
  const root='assets/story/feast/';
  const ac=bus?.ac;
  let old=bus?.music.gain.value,closed=false,birds=false;

  for(const name of ['reel','hearth','square','dusk','cheers','tomorrow']){
   const a=new Audio(root+name+'.ogg');
   a.preload='auto';a.volume=0;a.loop=!['cheers','tomorrow'].includes(name);
   const fx=['square','dusk','cheers'].includes(name);

   tracks[name]={a,fx,to:0,level:0};
  }
  function set(name,to){
   const r=tracks[name];r.to=to;
   if(to&&r.a.paused&&!document.hidden)r.a.play().catch(()=>{});
  }
  function mix(dt){
   if(birds)ElinaYard.birds(ac,bus.out,true);
   for(const r of Object.values(tracks)){
    if(!r.to&&!r.level)continue;
    r.level+=(r.to-r.level)*Math.min(1,dt*(r.fx?4:1.7));
    r.a.volume=C(r.level*(r.fx?(leafSound.storyEffectsVolume?.()??.35):(leafSound.sceneVolume?.()??.25)));
    if(!r.to&&r.level<.004){r.level=0;r.a.pause()}
   }
  }
  function visibility(){
   for(const [k,r] of Object.entries(tracks))if(document.hidden)r.a.pause();else if(r.to&&!r.a.ended)set(k,r.to)
  }
  document.addEventListener('visibilitychange',visibility);
  function cue(id){
   if(id==='morning'&&ac&&typeof ElinaYard!=='undefined')birds=true;
   if(id==='walk'){if(ac)bus.music.gain.setTargetAtTime(0,ac.currentTime,.4);set('dusk',.25)}
   if(id==='vista'){set('reel',.78);set('square',.21);set('dusk',.07)}
   if(['clap','defeat','victory'].includes(id)){tracks.cheers.a.currentTime=0;set('cheers',.39)}
   if(id==='echo'){set('square',.02);set('reel',0);set('dusk',.2)}
   if(id==='white'){set('hearth',.69);set('dusk',.08);set('square',0)}
   if(id==='back')set('square',.11);
   if(id==='tree'){set('hearth',.31);set('dusk',.15)}
   if(id==='look')set('hearth',.6);
   if(id==='smile'){set('hearth',0);set('reel',.78);set('square',.24)}
   if(id==='after'){set('reel',0);set('tomorrow',.85);set('square',.1)}
   if(id==='stars'){set('square',.035);set('dusk',.2)}
   if(id==='black')for(const name of Object.keys(tracks))set(name,0)
  }
  // Impact transients tied to visible contacts. Never schedule beyond the current shot.
  function hit(freq,len=.12,vol=.09,kind='wood'){
   if(!ac||closed||document.hidden)return;
   const o=ac.createOscillator(),a=ac.createGain(),t=ac.currentTime;
   o.type=kind==='bell'?'sine':'triangle';o.frequency.value=freq;
   if(kind!=='bell')o.frequency.exponentialRampToValueAtTime(freq*.55,t+len);
   a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0001,t+len);
   o.connect(a);a.connect(bus.out);nodes.add(o);o.onended=()=>{nodes.delete(o);o.disconnect();a.disconnect()};o.start();o.stop(t+len)
  }
  function stop(){
   if(birds)ElinaYard.birds(ac,bus.out,false);
   closed=true;document.removeEventListener('visibilitychange',visibility);
   for(const r of Object.values(tracks)){r.a.pause();r.a.removeAttribute('src');r.a.load()}
   for(const o of nodes)o.stop();
   if(ac)bus.music.gain.setTargetAtTime(old,ac.currentTime,.24)
  }
  return {mix,stop,cue,hit}
 }
 function open(){
  const screen=document.getElementById('leaf-scene'),canvas=document.createElement('canvas');
  canvas.width=1280;canvas.height=720;canvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#090b13;pointer-events:none';
  screen.prepend(canvas);
  const skip=screen.querySelector('.ls-skip'),original=skip.textContent;skip.textContent='건너뛰기　Esc  /  Enter 길게';
  const g=canvas.getContext('2d'),controller=new AbortController(),sex=custom.gender==='female'?'female':'male';
  const sprites=LeafFeastArt.make(sex),{art,prop}=sprites,audio=sound(),outfit=window.LeafFieldOutfit?.scene(controller.signal)??window.LeafFieldPreview?.sync(true);
  let id='',u=0,sub='',then=performance.now(),time=0,start=0,raf,prev=-1,ready=false,hold=0,foot=-1;
  sprites.ready.then(()=>{ready=true});
  function frame(next,t,line){
   if(id!==next){id=next;start=time;prev=-1;foot=-1;audio.cue(id)}
   u=t;sub=line
  }
  function veil(c,v=1){
   g.save();g.globalAlpha=C(v);g.fillStyle=c;g.fillRect(0,0,1280,720);g.restore()
  }
  function light(x,y,r,color='#ffac3f',a=.45){
   const f=g.createRadialGradient(x,y,0,x,y,r);f.addColorStop(0,color);f.addColorStop(1,color+'00');
   g.save();g.globalAlpha=C(a);g.globalCompositeOperation='screen';g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2);g.restore()
  }
  function draw(im,...args){if(im?.naturalWidth)g.drawImage(im,...args)}
  function caption(s,y,alpha){
   g.save();g.globalAlpha=C(alpha);g.font='bold 26px "Malgun Gothic",sans-serif';g.textAlign='center';g.shadowColor='#130b0b';g.shadowBlur=7;g.fillStyle='#fff5da';
   g.strokeStyle='#160f19bb';g.lineWidth=4;g.strokeText(s,640,y,1160);g.fillText(s,640,y,1160);g.restore()
  }
  function paint(){
   const t=time-start,z=E(u),sin=Math.sin,F=455;
   const is=(...keys)=>keys.includes(id);
   const tick=(v,hz,len,vol,type)=>{if(prev<v&&u>=v)audio.hit(hz,len,vol,type)};
   const memory=is('home','dust','door','window'),grove=is('tree','share','eat','talk','knights','rise','call','reason','smile');
   const day=is('welcome','walk','morning'),end=is('after','road','today','joy','join','together','stars','tomorrow','black');
   g.imageSmoothingEnabled=false;veil('#100d1e');
   if(!id)return;
   let zoom=1.68,pan=0,sky=0;
   if(is('vista','look','wish','cup')){zoom=1.02+.15*z;pan=110-220*z}
   if(is('toast','joke','clap','stack','kitchen','pause','serve','play','fall','victory'))zoom=1.38;
   if(is('sunset','lamps','morning','walk'))zoom=1;
   if(is('echo','white'))zoom=1.48+.63*z;
   if(is('back','homeward','apple'))zoom=id==='back'?2.11:id==='homeward'?2.11-.48*z:1.63;
   if(memory)zoom=id==='window'?1.63-.46*z:1.63;
   if(grove)zoom=1.64;
   if(end){
    zoom=id==='after'?1.68-.38*z:id==='road'?1.3-.3*z:1;
    sky=id==='stars'?z:is('tomorrow','black')?1:0
   }
   g.save();g.translate(640+pan,439+sky*370);g.scale(zoom,zoom);g.translate(-640,-F);
   const a=(who,x,dir=1,act='',value=0,y=F)=>{
    g.save();g.fillStyle='#25111e54';g.beginPath();g.ellipse(R(x),y,who==='lucy'||who==='theo'?17:26,4,0,0,7);g.fill();
    if(who==='hero'&&day&&!act&&outfit?.draw?.(g,StoryEvents.travelPose(0,false,time*1000),R(x),y,.7225,dir)){g.restore();return}
    if(who==='hero'&&act==='walk'){
     const m=StoryEvents.travelPose(Math.abs(value),true,time*1000);
     if(m.foot>=0&&foot!==m.foot){foot=m.foot;audio.hit(110,.08,.024)}
     if(id==='walk'&&outfit?.draw?.(g,m,R(x),y,.7225,dir)){g.restore();return}
    }
    sprites.actor(g,who,x,y,dir,time,act,value);g.restore()
   };
   if(memory){
    g.save();g.translate(791,0);g.scale(-1,1);draw(art.home,395,-122);g.restore();draw(art.home,395,-122);draw(art.oak,79,-97,612,552);
    g.fillStyle='#f29a3830';g.fillRect(0,-122,1280,720);
    light(900,205,330,'#ffad54',.57);
    const x=id==='home'?384+230*z:id==='door'?614+147*z:614;
    if(!is('window')){
     g.save();if(id==='door')g.globalAlpha=1-E((u-.62)/.36);
     a('hero',x,1,is('home','door')&&u<1?'walk':'',x-384);g.restore()
    }
    if(id==='window'){
     const l=E(u*2.7);g.save();g.globalAlpha=1-E(l*2-1);a('elina',688+73*l,1,'walk',73*l);g.restore();
     light(578,325,88,'#ffd050',l*.84);light(845,325,86,'#ffd050',l*.84);
     tick(.33,132,.18)
    }else{
     g.save();
     if(id==='dust'){
      const v=sin(Math.PI*u)**2;g.translate(681,F);g.rotate(-.15*v);g.translate(-681,-F);
      for(let j=0;j<15;j++){g.fillStyle='#ffe49e';g.fillRect(631-j*3,380+(j*17+u*50)%46,2,2)}
     }
     a('elina',id==='dust'?688-33*sin(Math.PI*u):688,-1);g.restore()
    }
   }else{
    const plate=grove?'evening':day?'boriyeoul':id==='sunset'?'farm':'festival';
    draw(art[plate],-196,-260);
    if(id==='sunset'||id==='lamps'){
     if(id==='lamps'){g.save();g.globalAlpha=1-z;draw(art.boriyeoul,-196,-260);g.restore()}
     g.fillStyle='rgba(239,104,39,'+(.36*(id==='lamps'?1-z:1))+')';g.fillRect(-200,-260,1700,960);
     if(id==='sunset'){
      light(725,82,470,'#ffe584',.78);
      const sunset=g.createLinearGradient(0,0,0,440);
      sunset.addColorStop(0,'#ef825597');sunset.addColorStop(.48,'#ffca6e5c');sunset.addColorStop(1,'#601e3d47');
      g.fillStyle=sunset;g.fillRect(0,0,1280,720)
     }
     else for(let i=0;i<9;i++)light(220+105*i,73+75*sin(i*.38),85,'#ffb648',C(10*u-i)*.54)
    }
    if(grove||day){
     g.save();if(grove)g.filter='brightness(.56)';draw(art.oak,day?-400:-241,-451,1080,925);g.restore()
    }
    if(!day&&!is('sunset','lamps')){
     for(let j=0;j<32;j++){
      const x=20+(j*173+time*9)%1240,y=230+(j*31)%186+sin(time*1.7+j)*9;
      g.fillStyle='#fff292';g.fillRect(R(x),R(y),2,2);
      if(j%4===0)light(x,y,9,'#ffe36a',.35+.28*sin(time+j))
     }
     const fire=grove?978:378;
     if(!grove){
      const jig=sin(time*5.8);
      a('guests',159+6*jig,1,'',7,423-R(Math.abs(jig)*6));a('guests',226,-1,'',8,423-R(Math.abs(jig)*2));
      a('betty',1020,-1,'front',0,414);a('rosie',939,1,'front',0,414);
      prop(g,2,1180,470,127);prop(g,0,984,492,252,219);
      prop(g,2,62,472,109)
     }
     prop(g,1,fire,449,95,98+R(4*sin(time*12)));light(fire,392,151,'#ff8021',.35+.07*sin(time*12));
     for(let j=0;j<14;j++){
      const h=(time*53+j*23)%114;g.fillStyle=j%2?'#ffcb53':'#ff7c26';g.fillRect(R(fire+sin(j+h*.08)*16),R(393-h),2,3)
     }
    }
    if(day){
     a('howard',717,-1);a('hero',580-(id==='walk'?223*z:0),id==='walk'?-1:1,id==='walk'?'walk':'',223*z);
     if(id==='morning'){prop(g,2,952,468,110);prop(g,5,288,491,176);a('emil',330+120*z,1,'walk',120*z)}
    }else if(is('toast','joke','clap','vista','look','wish','cup')||end){
     const cl=id==='clap',crowd=is('look','wish','cup')||end;
     a('howard',635,1,'toast',id==='toast'?.4+.18*sin(Math.min(u*6,6)*Math.PI):id==='cup'?E(u*2):.82,417);
     a('bruno',502,1,cl?'clap':'toast',cl?Math.abs(sin(11*t)):.6+.3*sin(time*3),426);
     a('emil',771,-1,cl?'clap':'plate',Math.abs(sin(11*t)),423);
     a('marta',846,-1,'',0,425);
     prop(g,0,642,494,250,208);
     if(!crowd){a('hero',454,1,'',0,485);a('kyle',834,-1,'',0,485)}
     else{
      const tr=(time*92)%370,dx=tr>185?370-tr:tr;
      a('theo',745+dx,tr>185?-1:1,'walk',tr,486);a('lucy',666+dx,tr>185?-1:1,'walk',tr,486);
      if(end){const j=id==='join'?z:is('together','stars','tomorrow','black')?1:0;
       a('hero',470+85*j,1,id==='join'?'walk':'back',85*j,488-R(j*20));a('kyle',325,1,'',0,477)}
     }
     if(id==='toast')for(const t of [.09,.36,.63])tick(t,311,.16,.2)
    }else if(is('baker','bite','bread')){
     a('hero',565-(id==='baker'?138*(1-z):0),1,id==='baker'&&u<1?'walk':'bite',id==='baker'&&u<1?138*z:id==='bite'?sin(Math.PI*u):0);
     a('bruno',710,-1,'plate');prop(g,0,826,507,186,178);
     if(id==='bread')for(let j=0;j<2;j++)a(j?'theo':'lucy',380+472*z-j*78,1,'walk',472*z,497)
    }else if(is('kitchen','pause','serve','stack','pile')){
     a('emil',787,-1,id==='pile'?'plate':'',0);
     if(id==='pile')for(let i=0;i<3;i++){const h=E(u*4-i);if(h>0)sprites.food(g,'bread',707+53*h,388-i*9-17*sin(Math.PI*h))}
     a('marta',687,id==='pile'?1:-1,'',0,F-(id==='pile'?R(3*sin(u*19)):0));
     if(id!=='pile')a('hero',571-(id==='kitchen'?145*(1-z):0),1,id==='kitchen'&&u<1?'walk':is('serve','stack')?'stack':'',145*z);
     if(id==='stack')a('kyle',335+148*z,1,u<1?'run':'',148*z);
     prop(g,0,830,515,195,171)
    }else if(is('kids','salute','medal','honor','chase','echo','white','back','homeward','apple')){
     const alone=is('echo','white','back','homeward','apple'),run=is('kids','chase')&&u<1;
     a('hero',alone?640:568,1,is('salute','medal','honor')?'salute':alone?'bite':'',id==='salute'?z:id==='apple'?sin(Math.PI*z):alone?0:1);
     if(!alone){
      const d=id==='kids'?245*(1-z):id==='chase'?270*z:0;
      for(let j=0;j<2;j++)a(j?'theo':'lucy',685+72*j+d,id==='chase'?1:-1,run?'walk':id==='honor'?'sword':'',run?d:.96-z);
     }
     if(id==='medal'){
      light(636,288,75,'#ffdb55',.67);prop(g,3,636,323,64);
      for(let i=0;i<16;i++){g.fillStyle='#fff1a1';g.fillRect(634+44*sin(i*3),311-(time*21+i*8)%72,2,2)}
      tick(.34,1210,.85,.09,'bell')
     }
    }else if(grove){
     prop(g,5,535,480,118,75);
     const run=id==='tree'||id==='call'||id==='reason',heroUp=id==='smile',kyUp=is('rise','call','reason');
     if(!heroUp)a('hero',542,1,id==='eat'?'eat':id==='tree'||id==='share'&&u<.88?'sitEmpty':'sit',id==='eat'?Math.abs(sin(u*6.28)):0);
     else a('hero',542,1,'salute',z);
     if(id!=='smile'){
      let x=id==='tree'?624+306*(1-z):id==='share'?624+97*E((u-.89)/.11):id==='call'?721+147*z:id==='reason'?868+255*z:721;
      a('kyle',x,is('call','reason')?1:-1,run&&u<1?'run':id==='tree'?'stick':id==='share'&&u<.89?'hand':kyUp?'':'rest',id==='tree'?306*z:id==='share'?E(u/.88):x-721);
      if(id==='share'&&u<.88){
       const k=E(u/.88);
       sprites.food(g,'stick',603-22*k,397+7*k-5*sin(k*Math.PI));
      }
     }
    }else if(is('duel','defeat')){
     const v=id==='duel'?.5+.12*sin(t*7)+.09*sin(t*4):.5+.5*E(u*3);
     a('marta',475,1,'front');a('emil',810,-1,'clap',Math.abs(sin(10*t)));
     a('bruno',602,1,'wrestle',v);a('kyle',678,-1,'wrestle',1-v);
     prop(g,5,640,515,211,162);if(id==='defeat')tick(.29,108,.27,.27)
    }else if(is('play','fall','victory','promise')){
     const beat=id==='play'?u*5:0,f=beat%1,slash=sin(Math.PI*f)**2;
     const down=id==='victory'||id==='fall';
     a('hero',640,beat%2<1?1:-1,down?'fall':id==='play'?'swing':'salute',down?id==='fall'?C(u*1.8):1:slash);
     for(let j=0;j<2;j++){
      const s=j?-1:1,hit=(Math.floor(beat)%2===j?0:slash);
      const hop=id==='victory'?Math.abs(sin(t*6+j))*19:0;
      a(j?'theo':'lucy',640-s*(114-24*hit),s,'sword',id==='victory'?sin(t*7)*.36:.5+hit*1.1,F-R(hop))
     }
     if(id==='play')for(let i=0;i<5;i++)tick(.1+i*.2,440,.08,.085);
     if(id==='fall')tick(.49,94,.2,.18)
    }
   }
   g.restore();
   if(sky>0){
    const y=R(sky*370);const grad=g.createLinearGradient(0,0,0,y+30);
    grad.addColorStop(0,'#080f32');grad.addColorStop(.75,'#122460');grad.addColorStop(1,'#16296700');g.fillStyle=grad;g.fillRect(0,0,1280,y+30);
    for(let j=0;j<114;j++){g.fillStyle=j%4?'#fff7db':'#99e2ff';g.fillRect((j*397)%1280,(j*79)%344+y-344,1+j%2,1+j%2)}
   }
   if(id==='white'||id==='window'||id==='back'||id==='home')veil('#fff5db',id==='white'?z:id==='window'?E((u-.81)/.19):1-E(u*3));
   if(id==='black'||id==='morning'||id==='walk'||id==='sunset')veil('#080710',id==='black'?z:id==='walk'?E(u*2-1):1-E(u*2));
   if(sub)caption(sub,id==='tomorrow'?324:565,Math.min(u*6,(1-u)*6));
   if(hold){
    const held=C((performance.now()-hold)/850);g.fillStyle='#ffdf82';g.fillRect(528,93,224*held,4)
   }
   if(id==='morning')caption('보리여울 마을  ·  다음 날 아침',555,Math.min(u*5,(1-u)*5));
   prev=u
  }
  function loop(now){
   const dt=C((now-then)/1000);then=now;
   if(!document.hidden){
    time+=Math.min(dt,.08);audio.mix(dt);
    if(ready||time>.8)paint();
    if(hold&&now-hold>=850){hold=0;screen.querySelector('.ls-skip').click()}
   }
   if(!controller.signal.aborted)raf=requestAnimationFrame(loop)
  }
  function key(e){if(e.code==='Enter'&&!e.repeat)hold=e.type==='keyup'?0:performance.now()}
  const clear=()=>{hold=0};
  // Capturing before the dialogue handler lets a held Enter skip from a dialogue too.
  window.LeafFeastStage.key=key;
  window.addEventListener('keyup',key,true);window.addEventListener('blur',clear);
  raf=requestAnimationFrame(loop);
  return {frame,close(){
   skip.textContent=original;controller.abort();cancelAnimationFrame(raf);sprites.clear();audio.stop();canvas.remove();
   window.removeEventListener('keyup',key,true);window.removeEventListener('blur',clear);window.LeafFeastStage.key=null
  }}
 }
 window.addEventListener('keydown',ev=>window.LeafFeastStage?.key?.(ev),true);
 return {open,key:null}
})();

