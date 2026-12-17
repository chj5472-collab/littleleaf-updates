<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>리틀리프 · 모험가 장비실</title>
<style>
*{box-sizing:border-box}body{margin:0;background:#0c171b;color:#f4edcf;font:16px system-ui,sans-serif}main{max-width:1230px;margin:4vh auto;padding:20px}small{color:#82d6af;font-weight:700;letter-spacing:3px}h1{margin:9px 0 20px;font-size:28px}nav,section,footer{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0}button,label{background:#1a3035;color:#bcd1cf;font:inherit;font-size:14px;border:1px solid #315054;padding:10px 14px;border-radius:8px;cursor:pointer}button.on{background:#ade5b9;color:#12392c;font-weight:700}button:hover,label:hover{border-color:#b5e8cb}article{background:radial-gradient(ellipse at center,#25464a,#152930 80%);border:1px solid #355255;border-radius:16px;padding:20px 0 0;overflow:hidden}header{display:flex;text-align:center}header>*{width:50%}header b{color:#aaf1c9}canvas{display:block;width:100%}p,output{font-size:14px;color:#a1beba;line-height:1.7}output{align-self:center;margin-left:auto}input[type=range]{width:100%;accent-color:#97e3b7}footer{align-items:center}#file{display:none}
strong{font-size:14px;width:50px;color:#b6dbca}nav{align-items:center}#items button{padding:8px 10px}.grid{display:grid;grid-template-columns:minmax(0,1.7fr) minmax(370px,1fr);gap:24px}aside{padding:8px 15px;background:#142629;border:1px solid #325052;border-radius:14px}aside nav{gap:5px}#tops button,#weapons button{padding:8px}h1{margin-bottom:12px}@media(max-width:930px){.grid{display:block}main{padding:10px;margin:10px auto}button{font-size:13px;padding:8px}aside{padding:5px}strong{width:38px}header{font-size:13px}}</style>
<main><small>LITTLE LEAF　 /　 EQUIPMENT 03</small><h1>모험가 장비실</h1>
<div class="grid"><div><nav id="gender"></nav><article><header><span>기본 외형</span><b id="title">왕실 수비대</b></header><canvas id="stage" width="900" height="435"></canvas></article>
<section id="moves"></section><input id="seek" type="range" min="0" value="0" max="6">
<footer><button id="play">일시 정지</button><button id="flip">방향 전환</button><button id="speed">속도 1×</button><button id="anchor">기준점</button><output id="count"></output></footer>
<nav id="sets"><button onclick="choose('plain')">전체 해제</button><button onclick="choose('royal')">왕실 수비대 세트</button><button onclick="choose('forest')">단풍 탐험대 세트</button></nav></div><aside><nav id="tops"><strong>상의</strong></nav><nav id="weapons"><strong>무기</strong></nav><div id="items"></div><footer><button id="reset">새잎 단검 복원</button><label>내 검 이미지 불러오기<input id="file" type="file" accept="image/png,image/webp"></label></footer></aside></div>
<p>왼쪽은 원본이고 오른쪽은 착용 모습이야. 각 부위를 따로 골라 봐. 상의만 보기에서는 나머지 장비가 숨겨져. 슬라이더를 움직이면 한 프레임씩 볼 수 있어.<br>교체용 이미지는 검끝이 오른쪽을 향하고 가드 중심이 가로 8%, 세로 50%에 있는 투명 PNG를 사용해 줘. 모션 속도는 비교용이야.</p></main>
<script>
const shoulders=SHOULDERS, data=ASSETDATA, map=ANCHORDATA,el=k=>document.getElementById(k),ctx=el('stage').getContext('2d'), names={idle:'대기',walk:'걷기',attack:'기본공격',punch:'정권지르기',rock:'돌 던지기',jump:'점프',hit:'피격'},cache={}
let topID='blue',weapon='leaf',sex='male',motion='idle',i=0,playing=true,facing=1,mark=false,rate=1,prev=0,blade
function img(path){if(!cache[path]){let im=new Image();im.src=data[path];cache[path]=im}return cache[path]}
blade=img('leaf.png')
function menu(id,opts,fn){for(let [k,v] of Object.entries(opts)){let b=document.createElement('button');b.textContent=v;b.dataset.key=k;b.onclick=()=>{fn(k);if(id==='moves')i=0;prev=performance.now();refresh()};el(id).append(b)}}
menu('gender',{male:'남성',female:'여성'},k=>sex=k);menu('moves',names,k=>motion=k)
const tops={standard:'기본 상의',blue:'왕실 수비대',red:'단풍 탐험복',parts:'상의만 보기'}
menu('tops',tops,k=>topID=k);menu('weapons',{basic:'기본 단검',leaf:'새잎 단검'},k=>weapon=k)
EQUIPJS
function refresh(){el('title').textContent=tops[topID]+(topID==='parts'?'':' · '+(weapon==='basic'?'기본 단검':blade===img('leaf.png')?'새잎 단검':'내 검'));for(let b of document.querySelectorAll('[data-key]'))b.className=[sex,motion,topID,weapon,...Object.entries(gear).map(([k,v])=>k+v)].includes(b.dataset.key)?'on':'';el('seek').max=map[sex+'/'+motion].length-1;el('play').textContent=playing?'일시 정지':'재생'}
function draw(g,key,n,x,y,unit,replace,dir=1){
 const equipped=replace&&weapon==='leaf',only=replace&&topID==='parts';let im=img(key+(equipped?'-base':'')+'.webp');if(!im.naturalWidth)return
 const [X,Y,t,L]=map[key][n],w=im.width/map[key].length,h=im.height,base=h===320?290:h===360?350:380
 g.save();g.translate(x,y);g.scale(dir*unit,unit);g.translate(-w/2,-base)
 if(replace&&!only&&gear.cape)cloak(g,key,n)
 if(!only)g.drawImage(im,n*w,0,w,h,0,0,w,h)
 if(replace&&!only)paint(g,key,n,w,h)
 if(replace&&topID!=='standard'){
  const fabric=img(key+'-'+(only?'cloth':topID)+'.webp')
  if(fabric.naturalWidth)g.drawImage(fabric,n*w,0,w,h,0,0,w,h)
  const [cx,cy,deg,s=28]=shoulders[key][n],pad=img('pauldron.png')
  g.save();g.translate(cx*2,cy*2);g.rotate(deg*Math.PI/180)
  if(topID==='blue'&&pad.naturalWidth)g.drawImage(pad,158,228,1132,678,-s,-s*.65,s*2,s*1.3)
  if(mark){g.fillStyle='#ff426a';g.beginPath();g.arc(0,0,5,0,7);g.fill()}
  g.restore()
 }
 if(replace&&!only&&gear.helmet)hat(g,key,n)
 if(equipped&&!only&&blade.naturalWidth){
  g.translate(X,Y);g.rotate(t);let length=L*1.29
  g.drawImage(blade,-length*.08,-length*.207,length,length*.414)
  if(mark){g.fillStyle='#ff426a';g.beginPath();g.arc(0,0,5,0,7);g.fill()}
 }
 g.restore()
}
function tick(now){
 const k=sex+'/'+motion,N=map[k].length,step=1000/({idle:3,walk:10,hit:9,jump:8}[motion]||9)/rate
 if(playing&&now-prev>=step){i=(i+1)%N;prev=now}
 el('seek').value=i;el('count').value=(i+1)+' / '+N
 ctx.clearRect(0,0,900,435);ctx.fillStyle='#466360';ctx.fillRect(450,24,1,360)
 for(let x of [225,675]){ctx.beginPath();ctx.ellipse(x,394,103,13,0,0,7);ctx.fillStyle='#0d202888';ctx.fill()
 const heights={idle:[338,334],walk:[333,330],attack:[310,310],jump:[317,307],rock:[324,322],punch:[333,332],hit:[206,206]}
 draw(ctx,k,i,x,393,314/heights[motion][+(sex==='female')],x===675,facing)}
 requestAnimationFrame(tick)
}
el('seek').oninput=e=>{playing=false;i=+e.target.value;refresh()}
el('play').onclick=()=>{playing=!playing;refresh()}
el('anchor').onclick=()=>{mark=!mark;el('anchor').classList.toggle('on',mark)}
el('flip').onclick=()=>facing*=-1
el('speed').onclick=()=>{rate=rate===1?.5:1;el('speed').textContent='속도 '+rate+'×'}
el('file').onchange=e=>{let f=e.target.files[0];if(!f)return;let im=new Image();im.onload=()=>{blade=im;weapon='leaf';refresh();URL.revokeObjectURL(im.src)};im.src=URL.createObjectURL(f)}
el('reset').onclick=()=>{blade=img('leaf.png');weapon='leaf';refresh();el('file').value=''}
refresh();requestAnimationFrame(tick)
</script></html>
