'use strict';
window.LeafFinaleView=(()=>{
 // A small pixel stage. No frames or sound buffers live beyond this scene.
 function draw(g,v,t){
  const {art,r,key,keys,detail,mask}=v;
  const fire=art==='fire',dark=art==='shade',night=art==='star',trace=art==='trace';
  const day=art==='end'||art==='dawn',coast=key==='nightpine',snow=key==='dawnwall';
  const colors=fire?['#170f20','#a53026','#ffc05d']:dark?['#080818','#35203e','#b14247']:
   day?['#425782','#ed9275','#ffe9a2']:night||trace?['#090f2c','#224263','#599c9a']:
   ['#211f4a','#714167',r.color];
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  function line(x,y,a,b,c){
   const n=Math.max(1,Math.ceil(Math.max(Math.abs(a-x),Math.abs(b-y))));
   for(let i=0;i<=n;i++)rect(x+(a-x)*i/n,y+(b-y)*i/n,1,1,c);
  }
  function disk(x,y,r,c){
   for(let i=-r;i<=r;i++){const w=Math.floor(Math.sqrt(r*r-i*i));rect(x-w,y+i,2*w+1,1,c)}
  }
  function star(x,y,c){rect(x-2,y,5,1,c);rect(x,y-2,1,5,c);rect(x,y,1,1,'#fffbe3')}
  const rand=i=>{const f=Math.sin(i*19.73+7.2)*9287.31;return f-Math.floor(f)};
  const sky=g.createLinearGradient(0,0,0,94);
  colors.forEach((c,i)=>sky.addColorStop(i/2,c));rect(0,0,384,120,sky);
  for(let i=0;i<100;i++){
   const x=rand(i)*384,y=rand(3*i)*59;
   g.globalAlpha=.5+.32*Math.sin(i+2*t);
   if(i%17===0)star(x,y,'#fbddae');else rect(x,y,1,1,'#ffeac4');
  }
  g.globalAlpha=1;
  const sun=day?236:dark?192:116;
  disk(sun,day?65:36,dark?28:16,dark?'#b75055':'#ffdfae');
  if(!day&&!dark)disk(sun+6,31,14,colors[0]);
  for(let i=0;i<26;i++)rect((rand(i+21)*445+t*1.5)%445-60,23+rand(i+75)*51,8+rand(i+15)*45,1+i%2,'#ffddb326');
  for(let layer=0;layer<3;layer++){
   for(let x=0;x<384;x+=2){
    const y=67+layer*9+9*Math.sin(x*.045+layer*3)+Math.sin(x*.13)*3+rand(x)*3-Math.abs(x-192)*.09;
    rect(x,y,2,120-y,[fire?'#852633':'#41405e',fire?'#531e2c':'#282e4a','#171e34'][layer]);
    if(snow&&!layer)rect(x,y,2,2,'#dccbd0');
   }
  }
  if(coast||day||night){
   rect(0,85,384,35,'#20324c');
   for(let i=0;i<154;i++){
    const x=rand(i)*384+Math.sin(t+i)*3;
    rect(x,85+rand(2*i+31)*30,1+i%9,1,Math.abs(x-sun)<20?colors[2]:'#465678');
   }
  }
  function house(x,y,w,tower){
   const h=tower?29:10;
   rect(x-w,y-h,w*2,h,'#19162b');rect(x-w+2,y-h,w-2,h,'#33253a');
   for(let i=0;i<w+4;i++){
    const z=Math.floor(i*(tower?1.7:.83));
    rect(x-w-3+i,y-h-z,2*(w+3-i),tower?2:1,'#130f25');
    rect(x-w-3+i,y-h-z,2,1,fire?'#ff912f':'#976474');
   }
   for(let i=-w+3;i<w-1;i+=5)rect(x+i,y-h+3,2,4,fire?'#fff2a5':'#ffb461');
   if(tower)line(x,y-47,x,y-54,'#eab380');
  }
  if(!dark&&!trace){
   for(let i=0;i<14;i++){
    const x=57+21*i,y=91+Math.sin(i)*4;
    if((coast||night)&&i>4&&i<10)continue;
    if(fire)for(let k=0;k<11;k++){
     const h=16+12*Math.sin(k*3+t*4+i)+rand(i+k)*12;
     rect(x-11+2*k,y-h,3,h,'#ed5120');rect(x-11+2*k,y-h*.73,2,h*.73,'#ffba31');
    }
    house(x,y,8+i%4,!fire&&(i===3||i===10)&&(key==='vowelspring'||snow));
   }
  }
  for(const side of [0,1])for(let i=0;i<29;i++){
   const x=side?384-3*i:3*i,h=(1-i/36)*(28+rand(i+side*27)*68),y=102+i/2;
   rect(x-1,y-h,3,h,'#101326');
   for(let k=1;k<8;k++){
    const w=2+k*h/49;
    for(let j=0;j<=w;j++)rect(x-j,y-h+k*h*.106+j,2*j+1,3,'#101326');
   }
  }
  for(let x=0;x<384;x+=2){
   const y=111+5*Math.sin(x*.06)-Math.abs(x-192)*.065;
   rect(x,y,2,120-y,'#0a0f20');
   if((night||day)&&rand(x)>.88)star(x,y-2,'#ffe6a7');
  }
  const cy=54+Math.sin(t*1.5)*2;
  function orbit(rad,col){
   for(let i=0;i<256;i++){
    const a=i*Math.PI/128;
    rect(192+rad*Math.cos(a),cy+rad*Math.sin(a),1,1,col);
   }
  }
  if(trace||art==='seal'||art==='end'){
   disk(192,cy,43,'#0c1128d9');orbit(42,'#cfad6d');orbit(38,'#665573');
   for(let i=0;i<8;i++)star(192+42*Math.cos(i*Math.PI/4),cy+42*Math.sin(i*Math.PI/4),'#ffdb89');
   const shine=day?'#91d7ae':'#443453';
   for(let y=-26;y<=23;y++){
    const w=Math.round(Math.sin((y+26)/49*Math.PI)*16),x=192-y*.28;
    rect(x-w,cy+y,w*2+1,1,'#100e23');rect(x-w,cy+y,w,1,shine);
    rect(x-w,cy+y,1,1,'#cab99a');rect(x+w,cy+y,1,1,'#cab99a');
   }
   line(183,cy+30,199,cy-26,'#ffdc94');
   keys.forEach((name,i)=>{
    const s=i%2?1:-1,k=i<2?-1:1;
    const on=day||(trace?mask&(1<<i):name===key),col=on?v.routes[name].color:'#736586';
    const x=192+s*58,y=cy+k*21;
    line(192-k*2,cy+k*7,192+s*15,cy+k*15,col);
    line(192+s*15,cy+k*15,x,y,col);
    disk(x,y,8,col);disk(x,y,7,'#13192b');
    if(on)star(x,y,col);else rect(x-1,y-1,3,3,col);
    if(i===detail&&trace)star(x,y-12,col);
   });
  }
  if(dark){
   for(const side of [-1,1]){
    for(let y=0;y<92;y++){
     const w=y<15?7+y:y<44?21+Math.floor((y-15)*.19):26+Math.floor((y-44)*.98);
     rect(192+(side<0?-w:0),29+y,w,1,side<0?'#251831':'#120f22');
     rect(192+side*w,29+y,2,1,side<0?'#e79a68':'#814658');
     if(y>39)rect(192+side*(y-39)*.54,y+29,2,1,'#a46543');
    }
    line(192,39,192+side*17,57,'#da9a61');
    line(192+side*6,89,192+side*38,71,'#c08250');
   }
   for(let y=0;y<34;y++){const w=Math.min(16,y+1,34-y);rect(192-w,40+y,2*w,1,'#080915')}
   for(const side of [-1,1])line(192+side*4,57,192+side*10,55,'#f96753');
   disk(192,85,6,'#cb9553');disk(192,85,5,'#331730');star(192,85,'#f48063');
  }
  for(let i=0;i<38;i++){
   const x=(rand(i*7)*384+t*(fire?8:2))%384,y=120-(rand(i+90)*120+t*(fire?14:3))%120;
   rect(x,y,1,i%2+1,fire?'#ffac56':i%3?'#e9c788':'#ffffd4');
  }
 }
 function chime(art,detail){
  const bus=typeof leafSound!=='undefined'?leafSound.storyBus?.():null;
  if(!bus)return;
  const {ac,fx}=bus,notes=detail>=0?[[294,370,440,588][detail]]:({shade:[110,116],star:[392,493,587],end:[294,370,440,587],dusk:[294,440],fire:[146,110],trace:[220,330]})[art];
  notes?.forEach((freq,i)=>{
   const o=ac.createOscillator(),v=ac.createGain(),a=ac.currentTime+i*.17;
   o.type='sine';o.frequency.value=freq;v.gain.setValueAtTime(0,a);
   v.gain.linearRampToValueAtTime(.055,a+.04);v.gain.exponentialRampToValueAtTime(.0001,a+1.5);
   o.connect(v);v.connect(fx);o.start(a);o.stop(a+1.51);
  });
 }
 function create(act,valid){
  const box=document.createElement('dialog');
  box.id='leaf-finale';box.setAttribute('aria-labelledby','lf-title');
  box.innerHTML='<header><b></b><span></span></header><canvas width="384" height="120" aria-hidden="true"></canvas><section aria-live="polite"><small></small><h2 id="lf-title"></h2><p></p><nav></nav></section><footer></footer>';
  document.body.append(box);
  const get=s=>box.querySelector(s),g=get('canvas').getContext('2d');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let state,frame,prev=-100;
  function animate(now){
   if(!valid())return act('exit');
   if(!reduced&&now-prev>=65){draw(g,state,now/1000);prev=now}
   frame=requestAnimationFrame(animate);
  }
  function key(e){
   if(e.code==='F11')return;
   e.stopImmediatePropagation();
   if(e.type!=='keydown'||e.code==='Tab')return;
   e.preventDefault();if(e.repeat)return;
   if(e.code==='Escape')act('exit');
   else if(e.code==='ArrowLeft')act('back');
   else if(e.code==='ArrowRight')act('next');
   else if(/^Digit[1-4]$/.test(e.code))act(Number(e.code.at(-1))-1);
   else if(['Enter','NumpadEnter','Space'].includes(e.code)){
    const b=document.activeElement;
    if(box.contains(b)&&b.tagName==='BUTTON')b.click();else act('next');
   }
  }
  const button=(parent,name,action)=>{
   const b=document.createElement('button');b.type='button';b.textContent=name;
   b.onclick=()=>act(action);get(parent).append(b);return b;
  };
  function show(v){
   const first=!state,{r,art,page,who,line,keys,routes,mask,detail,replay,last}=v;
   const trace=art==='trace',end=page===last;
   if(first||art!==state.art||trace&&detail>=0)chime(art,detail);
   state=v;box.style.setProperty('--tone',art==='shade'?'#ff9b88':r.color);
   get('b').textContent=page<2?'제2장  /  '+r.name+'의 끝맺음':'네 갈래의 잎맥';
   get('span').textContent=(replay?'다시 보기　':'')+(page+1)+' / '+(last+1);
   get('small').textContent=trace?'기록 대조　'+keys.filter((k,i)=>mask&(1<<i)).length+' / 4':end?'다음 이야기':page<2?'직업 이야기 완료':'검은 잎의 기억';
   get('h2').textContent=trace&&detail>=0?routes[keys[detail]].item:who;
   get('p').textContent=trace&&detail>=0?routes[keys[detail]].report:line;
   get('nav').replaceChildren();get('footer').replaceChildren();
   let focus;
   if(trace)keys.forEach((name,i)=>{
    const clue=routes[name],read=!!(mask&(1<<i));
    const b=button('nav',(read?'✓ ':i+1+' ')+clue.item,i);
    b.dataset.read=read;b.setAttribute('aria-pressed',i===detail);
    if(!read&&!focus)focus=b;
   });
   if(end)get('p').textContent+=replay?'　·　보상 수령 완료':'　·　완료 보상 100코인';
   button('footer',replay?'닫기':'나중에','exit');
   if(page)button('footer','이전','back');
   const next=button('footer',end?(replay?'마치기':'100코인 받기'):trace?'잎의 기억 읽기':'다음　›','next');
   next.disabled=trace&&mask!==15;
   draw(g,v,reduced?0:performance.now()/1000);
   if(first){
    box.oncancel=e=>{e.preventDefault();act('exit')};box.showModal();
    window.addEventListener('keydown',key,true);window.addEventListener('keyup',key,true);
    frame=requestAnimationFrame(animate);
   }
   (focus||next).focus({preventScroll:true});
  }
  function close(){
   cancelAnimationFrame(frame);window.removeEventListener('keydown',key,true);window.removeEventListener('keyup',key,true);
   box.close();box.remove();
  }
  return {show,close};
 }
 return Object.freeze({create});
})();
