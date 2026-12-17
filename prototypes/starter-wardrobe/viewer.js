(() => {
'use strict';
const $=id=>document.getElementById(id),G=window.LeafGear;
const body=$('stage'),cv=$('scene'),g=cv.getContext('2d'),progress=$('seek');
const state={view:'both',mask:127,motion:0,k:0,auto:false,running:!matchMedia('(prefers-reduced-motion: reduce)').matches,dir:1,bg:0,compare:false};
const selected=()=>G.motions[state.motion];
const E=window.LeafEquipment;
// Preview numbers only. The starter equipment model has no live balance values.
function preview(mask,practice=false){
 const model=E.create({trial:true});
 for(const id of E.allIds)if(id!==E.ids[0]||!practice)model.receive(id);
 model.select(mask);
 if(practice)model.grantOnce({slot:0,rewardKey:'story.knife',quantity:1});
 return model
}
const sandbox=preview(127);
const names=['일반','고급','사냥'],flags=[1,129,16385];
const gradeAt=(mask,bit)=>mask&(bit<<14)?2:mask&(bit<<7)?1:0;
let tier=0,restoreGrade=0;
const whole=()=>127*flags[tier];
let lab=sandbox,restoreVisibility=true,practiceComplete=false,fromBag=false;
const display={weaponVisible:true};
function weaponPanel(){
 const practice=lab!==sandbox,iron=!!(state.mask&1);
 const {attackFlat,attackPct}=lab.getBonuses(0);
 const hidden=!display.weaponVisible;
 $('weaponName').textContent=(iron?G.items[gradeAt(state.mask,1)*7].name:E.defaultBlade.name)+(hidden?' · 숨김':'');
 $('power').textContent=fromBag&&!practice?'실험실 착용 외형':'무기 +'+attackFlat+' · 도감 21종 +'+attackPct+'%';
 $('weapon').dataset.training=practice&&!practiceComplete?'waiting':'off';
 pressed($('hideWeapon'),hidden);
 $('hideWeapon').textContent=hidden?'무기 보이기':'무기 숨기기';
 pressed($('practice'),practice);
 $('practice').textContent=practice?'실습 종료':'Lv.3 실습';
 $('guidance').textContent=fromBag&&!practice?'능력치는 실험실에서 확인하세요.':!practice?'목록에서 부위를 골라 섞어 입으세요.':
  practiceComplete?'직접 착용 성공! 실습을 종료하면 이전 조합으로 돌아가요.':
  '무쇠 단검을 받았어요. 아래 목록에서 눌러 착용하세요.'
}
function toggleWeapon(){
 display.weaponVisible=!display.weaponVisible;
 weaponPanel();paint();warm()
}
function togglePractice(){
 if(lab===sandbox){
  restoreVisibility=display.weaponVisible;display.weaponVisible=true;
  restoreGrade=tier;tier=0;
  lab=preview(state.mask&~16513,true);practiceComplete=false;
 }else{
  lab=sandbox;tier=restoreGrade;display.weaponVisible=restoreVisibility;practiceComplete=false
 }
 state.mask=lab.visualMask();
 syncGear();paint();warm()
}
const all=(selector)=>Array.from(document.querySelectorAll(selector));
const pressed=(b,on)=>b.setAttribute('aria-pressed',String(!!on));
let token=0,active=false,clock=0,elapsed=0,thumbs,warmId=0;
const sexes=()=>state.view==='both'?['male','female']:[state.view];
const pad=n=>String(n).padStart(2,'0');
function play(on){
 state.running=on;clock=0;elapsed=0;
 $('play').firstElementChild.firstElementChild.setAttribute('href',on?'#i-pause':'#i-play');
 let label=on?'일시 정지':'재생';
 $('play').title=label+' (Space)';$('play').setAttribute('aria-label',label)
}
function syncGear(){
 let n=0;
 for(const b of all('.piece')){
  const bit=+b.dataset.bit,i=+b.dataset.index;
  const item=G.items[tier*7+i],worn=!!(state.mask&bit);
  const checked=worn&&tier===gradeAt(state.mask,bit);
  pressed(b,checked);n+=+worn;
  if(b.dataset.item!==item.name){
   b.dataset.item=item.name;
   const icon=b.firstElementChild.getContext('2d');
   icon.clearRect(0,0,96,96);G.icon(icon,item);
   b.querySelector('b').textContent=item.name;
  }
  const alternate=names[gradeAt(state.mask,bit)];
  b.querySelector('small').textContent=item.label+' · '+(worn&&!checked?alternate+' 착용 중':tier===2?item.scene:tier===1?'고급':'Lv.'+item.level);
  b.title=item.name+(checked?' 해제':worn?' 교체':' 착용')
 }
 $('count').textContent=n+' / 7';
 for(const [i,key] of ['standard','premium','hunting'].entries()){
  pressed($(key),tier===i);$(key).disabled=i>0&&lab!==sandbox;
 }
 $('all').textContent=names[tier]+' 전체 착용';
 $('none').disabled=!n;$('all').disabled=state.mask===whole()||(lab!==sandbox&&!practiceComplete);
 weaponPanel();
}
function dress(mask,manualBit=0,copy=false){
 fromBag=copy;
 if(lab!==sandbox&&!practiceComplete){
  if(manualBit===1 && (mask&1) && !(mask&16512))practiceComplete=true;
  else mask&=~16513;
 }
 lab.select(mask);state.mask=lab.visualMask();syncGear();paint()
}
function updateFrame(){
 const m=selected();progress.value=state.k+1;
 progress.style.setProperty('--fill',state.k/(m.n-1)*100+'%');
 $('readout').textContent=pad(state.k+1)+' / '+pad(m.n);
 progress.setAttribute('aria-valuetext',m.label+' '+m.n+'프레임 중 '+(state.k+1));
 Array.from($('ticks').children).forEach((n,i)=>n.classList.toggle('current',i===state.k))
}
function tags(){
 const names={male:'남성',female:'여성'};
 const list=sexes().flatMap(sex=>state.compare?[[sex,false],[sex,true]]:[[sex,true]]);
 const layers=list.map(([sex,on],i)=>{
  const label=state.compare?(list.length===4?names[sex]+' ':'')+(on?'착용':'기본'):names[sex]+' 모험가';
  const x=list.length===1 ? .5 : list.length===2 ? [.329,.671][i]:[.155,.385,.615,.845][i];
  return {label,x,sex,on}
 });
 body.toggleAttribute('data-four',layers.length===4);
 $('tags').replaceChildren(...layers.map(({label,x,on})=>{
  const e=document.createElement('span');e.className=on?'plate':'plate off';e.textContent=label;e.style.left=x*100+'%';return e
 }));
 return layers
}
let views=tags();
function paint(){
 if(!active)return;
 const W=cv.width,H=cv.height,dpr=W/Math.max(1,cv.clientWidth);
 const m=selected(),k=state.k;
 const ground=H*(cv.clientWidth<600 ? .813 : .832);
 let height=Math.min(.584*H,(ground-$('stage').querySelector('.tools').getBoundingClientRect().bottom*dpr+body.getBoundingClientRect().top*dpr-5*dpr)/1.226);
 height=Math.max(1,Math.min(height,W*(views.length===4 ? .198 : views.length===2 ? .297 : .729)));
 let lift=m.id==='jump'?[0,0,.044,.105,.082,.045,0][k]*height:0;
 g.clearRect(0,0,W,H);
 for(const {x,sex,on} of views){
  const cx=Math.round(W*x),cy=Math.round(ground);
  const size=height*.24-lift*.42;
  g.save();g.translate(cx,cy);g.scale(size,size*.165);
  const shade=g.createRadialGradient(0,0,.12,0,0,1);shade.addColorStop(0,'#200e0995');shade.addColorStop(.68,'#31180958');shade.addColorStop(1,'#3b191000');g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
  g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  G.draw(g,sex,m.id,k,on?state.mask:0,cx,cy-lift,height,state.dir,display)
 }
 cv.dataset.pose=m.id+'-'+k;cv.dataset.gear=state.mask;cv.dataset.weaponVisible=String(display.weaponVisible);
 updateFrame()
}
function resize(){
 const scale=Math.min(2.5,Math.max(1.25,devicePixelRatio||1));
 const w=Math.round(cv.clientWidth*scale),h=Math.round(cv.clientHeight*scale);
 if(!w||!h)return;
 if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}
 paint()
}
new ResizeObserver(resize).observe(body);
function warm(){
 // Warm only the remaining frames for the currently selected equipment, one pair at a time.
 const version=token,mask=state.mask,m=selected(),compare=state.compare,task=++warmId;
 let n=0;
 function next(){
  if(!active||task!==warmId||version!==token||mask!==state.mask||compare!==state.compare||n>=m.n||document.hidden)return;
  for(const {sex,on} of views)G.sprite(sex,m.id,n,on?mask:0,display);
  n++;if(n<m.n)setTimeout(next,36)
 }
 setTimeout(next,75)
}
function fail(err){
 active=false;console.error(err);
 $('status').hidden=false;
 $('status').textContent='자료를 열 수 없어요. 독립 실행 HTML을 브라우저에서 열어 주세요.'
}
async function action(i,user=false){
 if(user)cycle(false);
 let version=++token;const m=G.motions[i];
 active=false;state.motion=i;state.k=0;
 all('.motion').forEach((b,j)=>pressed(b,j===i));
 progress.max=m.n;$('ticks').replaceChildren(...Array.from({length:m.n},()=>document.createElement('i')));
 updateFrame();let notice=setTimeout(()=>{if(version===token&&!active){$('status').hidden=false;$('status').textContent=m.label+' 준비 중…'}},180);
 try{
  await G.ready();
  if(version!==token)return;
  await Promise.all(['male','female'].map(s=>G.prepare(s,m.id)));
  if(version!==token)return;
  active=true;elapsed=0;clock=0;$('status').hidden=true;paint();warm()
 }catch(e){if(version===token)fail(e)}
 finally{clearTimeout(notice)}
}
function drawThumbs(){
 if(!thumbs)return;
 all('.motion').forEach((b,i)=>{
  const g=b.firstElementChild.getContext('2d');g.clearRect(0,0,184,150);
  g.drawImage(thumbs,184*i,state.view==='female'?150:0,184,150,0,0,184,150)
 })
}
function setView(view){
 state.view=view;
 all('[data-view]').forEach(b=>pressed(b,b.dataset.view===view));
 views=tags();paint();drawThumbs();warm()
}
function seek(n){
 play(false);let N=selected().n;state.k=(n+N)%N;updateFrame();paint()
}
function cycle(v){
 state.auto=v;pressed($('cycle'),v)
}
function flip(){
 state.dir*=-1;pressed($('flip'),state.dir===-1);paint()
}
function compare(){
 state.compare=!state.compare;pressed($('compare'),state.compare);
 views=tags();paint();warm()
}
function backdrop(){
 state.bg=(state.bg+1)%3;body.dataset.bg=state.bg;
 $('bg').setAttribute('aria-label','배경 전환 · '+['숲','단색','체크무늬'][state.bg])
}
function autoPlay(){
 cycle(!state.auto);if(state.auto)play(true)
}
function loop(t){
 if(active&&state.running&&!document.hidden&&!$('manual').open&&!$('lab').open){
  if(clock)elapsed+=Math.min(180,t-clock)*Number($('speed').value);
  const m=selected(),limit=1000/m.fps;
  if(elapsed>=limit){
   elapsed%=limit;
   if(state.k===m.n-1&&state.auto)action((state.motion+1)%G.motions.length);
   else{state.k=(state.k+1)%m.n;paint()}
  }
 }
 clock=t;requestAnimationFrame(loop)
}
async function init(){
 await G.ready();
 G.slots.forEach((item,i)=>{
  const b=document.createElement('button');b.className='piece';b.dataset.bit=item.bit;b.dataset.index=i;
  b.innerHTML='<canvas width="96" height="96" aria-hidden="true"></canvas><span><small>'+item.label+' · Lv.'+item.level+'</small><b>'+item.name+'</b></span><span class="check"><svg><use href="#i-tick"/></svg></span>';
  b.onclick=()=>{
   const bit=item.bit,clear=state.mask&~(bit*16513);
   dress(b.getAttribute('aria-pressed')==='true'?clear:clear|bit*flags[tier],bit);warm()
  };
  $('items').appendChild(b)
 });
 G.motions.forEach((m,i)=>{
  const b=document.createElement('button');b.className='motion';b.dataset.motion=m.id;b.title=m.label+' · '+m.n+'프레임 ('+(i+1)+')';
  b.innerHTML='<canvas width="184" height="150" aria-hidden="true"></canvas><span>'+m.label.replace('정권지르기','정권<wbr>지르기')+'</span>';
  b.onclick=()=>action(i,true);$('motions').appendChild(b)
 });
 const img=new Image();img.src=G.url('motions.webp');img.decode().then(()=>{thumbs=img;drawThumbs()}).catch(console.warn);
 all('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
 for(const [i,key] of ['standard','premium','hunting'].entries())
  $(key).onclick=()=>{tier=i;syncGear()};
 $('all').onclick=()=>{dress(whole());warm()};$('none').onclick=()=>{dress(0);warm()};
 $('flip').onclick=flip;$('compare').onclick=compare;$('bg').onclick=backdrop;
 $('cycle').onclick=autoPlay;
 $('hideWeapon').onclick=toggleWeapon;$('practice').onclick=togglePractice;
 $('play').onclick=()=>play(!state.running);
 $('prev').onclick=()=>seek(state.k-1);$('next').onclick=()=>seek(state.k+1);
 progress.onpointerdown=()=>play(false);progress.oninput=()=>seek(+progress.value-1);
 $('speed').onchange=()=>{clock=0;elapsed=0;$('speed').blur()};
 $('lab').addEventListener('preview-outfit',e=>{
  if(lab!==sandbox)return;
  display.weaponVisible=true;
  if(state.compare)compare();
  tier=e.detail>>14?2:e.detail>>7?1:0;setView('both');dress(e.detail,0,true);warm()
 });
 $('help').onclick=()=>$('manual').showModal();
 $('manual').addEventListener('click',e=>{if(e.target===$('manual'))$('manual').close()});
 if(!document.fullscreenEnabled)$('full').hidden=true;
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('full').hidden=true}};
 document.addEventListener('fullscreenchange',()=>{$('full').title=document.fullscreenElement?'전체 화면 닫기':'전체 화면';$('full').setAttribute('aria-label',$('full').title);resize()});
 document.addEventListener('visibilitychange',()=>clock=0);
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||$('manual').open||$('lab').open||e.target.tagName==='SELECT')return;
  if(e.repeat&&!['ArrowLeft','ArrowRight'].includes(e.code))return;
  const command={Space:()=>play(!state.running),ArrowLeft:()=>seek(state.k-1),ArrowRight:()=>seek(state.k+1),KeyF:flip,KeyB:backdrop,KeyC:compare,KeyA:autoPlay,KeyH:toggleWeapon}[e.code];
  if(command){e.preventDefault();command()}
  else if(/^[1-7]$/.test(e.key)){e.preventDefault();action(Number(e.key)-1,true)}
 });
 syncGear();play(state.running);resize();await action(0);
 requestAnimationFrame(loop)
}
init().catch(fail)
})();
