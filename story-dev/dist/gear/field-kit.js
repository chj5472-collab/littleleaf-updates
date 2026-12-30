// Inlined by pack.cjs. A field bake never opens a studio, loads its UI or creates an equipment ledger.
'use strict';
window.LeafFieldKit=(()=>{
 const index={"male/idle.webp":["male-0.bin",0,290010],"male/idle-base.webp":["male-0.bin",290010,280262],"male/idle-cloth.webp":["male-0.bin",570272,26870],"male/idle-zones.png":["male-0.bin",597142,136597],"male/walk.webp":["male-0.bin",733739,261238],"male/walk-base.webp":["male-0.bin",994977,252188],"male/walk-cloth.webp":["male-0.bin",1247165,28102],"male/walk-zones.png":["male-0.bin",1275267,148578],"male/attack.webp":["male-0.bin",1423845,393476],"male/attack-base.webp":["male-0.bin",1817321,376014],"male/attack-cloth.webp":["male-0.bin",2193335,33572],"male/attack-zones.png":["male-1.bin",0,180302],"male/punch.webp":["male-1.bin",180302,345848],"male/punch-base.webp":["male-1.bin",526150,335336],"male/punch-cloth.webp":["male-1.bin",861486,34396],"male/punch-zones.png":["male-1.bin",895882,168736],"male/rock.webp":["male-1.bin",1064618,353102],"male/rock-base.webp":["male-1.bin",1417720,342988],"male/rock-cloth.webp":["male-1.bin",1760708,34356],"male/rock-zones.png":["male-1.bin",1795064,157834],"male/jump.webp":["male-2.bin",0,357720],"male/jump-base.webp":["male-2.bin",357720,347224],"male/jump-cloth.webp":["male-2.bin",704944,20418],"male/jump-zones.png":["male-2.bin",725362,179138],"male/hit.webp":["male-2.bin",904500,102340],"male/hit-base.webp":["male-2.bin",1006840,99520],"male/hit-cloth.webp":["male-2.bin",1106360,12304],"male/hit-zones.png":["male-2.bin",1118664,42600],"female/idle.webp":["female-0.bin",0,341660],"female/idle-base.webp":["female-0.bin",341660,330712],"female/idle-cloth.webp":["female-0.bin",672372,28492],"female/idle-zones.png":["female-0.bin",700864,183011],"female/walk.webp":["female-0.bin",883875,310314],"female/walk-base.webp":["female-0.bin",1194189,300642],"female/walk-cloth.webp":["female-0.bin",1494831,27424],"female/walk-zones.png":["female-0.bin",1522255,198974],"female/attack.webp":["female-0.bin",1721229,449036],"female/attack-base.webp":["female-1.bin",0,432910],"female/attack-cloth.webp":["female-1.bin",432910,33432],"female/attack-zones.png":["female-1.bin",466342,235636],"female/punch.webp":["female-1.bin",701978,405730],"female/punch-base.webp":["female-1.bin",1107708,395380],"female/punch-cloth.webp":["female-1.bin",1503088,32114],"female/punch-zones.png":["female-1.bin",1535202,222692],"female/rock.webp":["female-1.bin",1757894,400862],"female/rock-base.webp":["female-2.bin",0,390026],"female/rock-cloth.webp":["female-2.bin",390026,31870],"female/rock-zones.png":["female-2.bin",421896,200985],"female/jump.webp":["female-2.bin",622881,401264],"female/jump-base.webp":["female-2.bin",1024145,391266],"female/jump-cloth.webp":["female-2.bin",1415411,19662],"female/jump-zones.png":["female-2.bin",1435073,226991],"female/hit.webp":["female-2.bin",1662064,112810],"female/hit-base.webp":["female-2.bin",1774874,109072],"female/hit-cloth.webp":["female-2.bin",1883946,3920],"female/hit-zones.png":["female-2.bin",1887866,57572]};
 function renderer(load){
  const window={LeafEquipment:globalThis.PrologueParts};
  // Frame data sourced from ../wardrobe/{kit/anchors.json,rig.json,shoulders.json,rig.py}.
window.LeafPoses={"guards":{"male/idle":[[183.1,271.5,0.5248,63.8],[183,271.7,0.526,63.8],[182.7,272,0.5349,63.8],[182.6,272.2,0.536,63.8],[182.8,271.9,0.5364,63.8],[182.7,272.1,0.533,63.8]],"male/walk":[[148.8,246,0.5251,70],[162.3,247.3,0.4738,69.8],[157.5,246.9,0.5075,69],[147.7,246.5,0.5104,67.2],[160.2,247.6,0.4823,68],[171.6,252.7,0.4757,69.8]],"male/attack":[[170.2,281.8,0.81,65.1],[143.8,245.7,2.4796,69.7],[140.8,141.3,-2.2682,59.7],[294.6,189.8,-0.5325,75.5],[293.8,278.2,0.6583,71.2],[212.9,276,0.5932,68.4],[174.1,281.9,0.8299,67.9]],"male/punch":[[181.2,265.2,0.5972,66],[224,268.3,0.686,66.6],[172.7,269.4,0.7086,67.9],[182.5,269.9,0.62,68.4],[177.8,262.3,0.6207,67.2],[181.6,266.5,0.6783,64]],"male/rock":[[169.2,271.2,0.5556,66.6],[169.4,271,0.5564,66.6],[176.9,269.8,0.5304,71],[173.1,264.4,0.6487,73.2],[164.8,266.9,0.6646,72.8],[169.9,268.2,0.5713,69.3]],"male/jump":[[176.9,281.6,0.5533,60.5],[171.2,293.1,0.5969,61.6],[195.4,275.3,0.6216,64],[229.3,268.9,0.6049,60],[161.4,300.9,0.5999,57.7],[84.9,289.5,0.5974,61.6],[162.2,292.3,0.5953,61.2]],"male/hit":[[113.1,229.2,1.1939,36.8],[115.9,224.8,1.1618,32.3],[112.1,237.9,0.9298,31.6],[119.7,231.8,1.1135,36.8]],"female/idle":[[187.8,266.3,0.6058,64.4],[188,266.1,0.6042,64.4],[188,266,0.6108,64.4],[188.2,265.7,0.6123,64.4],[187.5,266.7,0.5942,64.4],[187.5,266.7,0.5989,64.4]],"female/walk":[[168.1,237.9,0.4805,68],[184,238.1,0.4366,67.1],[177,235.9,0.4786,68.9],[168,238,0.4941,68],[182,240,0.4659,68],[189.2,241.5,0.4111,69.8]],"female/attack":[[171.4,278.7,0.8417,66.5],[141.5,243.3,2.4597,69.7],[141.2,138.9,-2.2726,58.1],[296.7,189.9,-0.5114,75.5],[295.9,276.1,0.6666,74],[215.3,271.1,0.5693,70.5],[173.8,278.3,0.863,66.5]],"female/punch":[[181.6,262.6,0.626,66],[226.1,259.9,0.6804,68.1],[171.6,266.5,0.7114,68.1],[181.6,266.6,0.6061,68.8],[179.7,260.5,0.6251,64.4],[183.6,264.6,0.6194,64.4]],"female/rock":[[169.9,268.1,0.6048,67.7],[169.8,268.3,0.6145,66],[177.8,268.3,0.5517,71],[175.8,261.4,0.6628,73.2],[164.8,266.9,0.663,72.8],[171,266.4,0.5556,69.3]],"female/jump":[[177.8,280.3,0.5597,60.5],[172,292,0.6204,61.6],[198.5,273.9,0.6285,64],[231.7,265.7,0.6091,60],[165.6,300.6,0.586,57.7],[88.5,290,0.6247,60],[160.7,296.4,0.5876,60]],"female/hit":[[191.9,227.1,1.015,38.5],[205,219,0.8146,38.2],[191.8,230.2,0.8859,36.9],[188.5,227.7,0.9637,42.2]]},"head":{"male/idle":[[98,49,87,76,1],[98,49,87,76,1],[98,49,87,76,1],[98,49,87,76,1],[98,49,87,76,1],[98,49,87,76,1]],"male/walk":[[86,36,75,63,1],[83,36,72,63,1],[83,36,72,63,1],[85,36,74,63,1],[83,36,72,63,1],[82,37,71,64,1]],"male/attack":[[103,61,92,88,1],[114,65,103,92,1],[107,61,96,88,1],[110,66,99,93,1],[120,69,109,96,1],[115,67,104,94,1],[104,62,93,89,1]],"male/punch":[[103,49,92,76,1],[134,54,123,81,1],[109,59,98,86,1],[120,63,109,90,1],[116,60,105,87,1],[99,50,88,77,1]],"male/rock":[[99,53,88,80,1],[98,54,87,81,1],[84,57,88,84,1],[110,57,99,84,1],[113,60,102,87,1],[99,54,88,81,1]],"male/jump":[[98,59,87,86,1],[113,74,102,101,1],[129,65,118,92,1],[140,65,129,92,1],[106,88,95,115,1],[73,72,62,99,1],[109,77,98,104,1]],"male/hit":[[77,68,69.74,85.82,0.66],[69,68,61.74,85.82,0.66],[80,77,72.74,94.82,0.66],[76,69,68.74,86.82,0.66]],"female/idle":[[99,49,88,76,1],[99,49,88,76,1],[99,49,88,76,1],[99,49,88,76,1],[99,49,88,76,1],[99,49,88,76,1]],"female/walk":[[95,37,84,64,1],[92,37,81,64,1],[92,37,81,64,1],[94,37,83,64,1],[92,37,81,64,1],[91,38,80,65,1]],"female/attack":[[104,61,93,88,1],[115,65,104,92,1],[108,61,97,88,1],[111,66,100,93,1],[121,69,110,96,1],[116,67,105,94,1],[105,62,94,89,1]],"female/punch":[[104,49,93,76,1],[135,54,124,81,1],[110,59,99,86,1],[121,63,110,90,1],[117,60,106,87,1],[100,50,89,77,1]],"female/rock":[[100,53,89,80,1],[99,54,88,81,1],[85,57,89,84,1],[111,57,100,84,1],[114,60,103,87,1],[100,54,89,81,1]],"female/jump":[[99,59,88,86,1],[114,74,103,101,1],[130,65,119,92,1],[141,65,130,92,1],[107,88,96,115,1],[74,72,63,99,1],[110,77,99,104,1]],"female/hit":[[74,67,66.74,84.82,0.66],[62,68,54.74,85.82,0.66],[77,70,69.74,87.82,0.66],[74,68,66.74,85.82,0.66]]},"shoulders":{"male":[[91,91,11],[91,91,11],[91,91,11],[91,91,11],[91,91,11],[91,91,11],[74,77,10],[78,77,9],[77,77,10],[76,77,12],[78,77,9],[78,77,-4],[92,99,18],[96,99,45],[97,97,112,22],[103,99,-81,23],[116,107,-49,24],[99,98,8],[92,97,13],[91,90,15],[119,92,23],[95,93,28],[102,96,32],[95,90,20],[97,89,14],[90,92,18],[90,94,20],[85,98,0],[101,96,33],[101,96,34],[92,90,13],[91,96,11],[102,111,30],[113,103,32],[132,100,36],[94,120,36],[58,106,34],[92,106,35],[68,94,27,15],[68,93,31,15],[64,96,18,15],[67,95,19,15]],"female":[[94,88,10],[94,88,10],[94,88,10],[94,88,10],[94,88,10],[94,88,10],[87,74,12],[88,74,8],[88,74,11],[89,74,13],[89,74,9],[88,74,1],[95,97,19],[96,98,46],[97,96,111,21],[104,99,-81,23],[117,106,-49,24],[100,97,9],[93,96,12],[92,89,14],[120,91,22],[94,92,30],[101,95,32],[98,89,23],[97,88,15],[90,91,18],[90,93,20],[85,97,1],[101,95,35],[101,95,35],[92,89,13],[92,96,13],[103,110,30],[114,102,34],[133,99,36],[95,119,36],[60,105,34],[92,106,35],[65,94,30,15],[64,93,32,15],[64,96,19,15],[63,95,26,15]]},"boots":[[91,157,0,101,157,0],[91,157,0,101,157,0],[91,157,0,101,157,0],[91,157,0,101,157,0],[91,157,0,101,157,0],[91,157,0,101,157,0],[65,145,-15,101,143,26],[70,137,-65,88,147,0],[69,141,-28,76,147,0],[62,144,-16,101,144,24],[68,137,-62,80,147,0],[69,136,-61,86,147,0],[80,161,-22,117,159,0],[78,160,-24,121,158,-6],[78,157,-30,122,157,0],[81,157,-27,122,157,0],[80,157,-28,123,157,0],[84,158,-22,120,158,0],[85,159,-22,117,159,0],[85,158,-10,111,157,0],[106,156,-32,143,154,-8],[78,157,-37,125,156,0],[70,157,-38,134,156,-5],[79,157,-23,124,155,-5],[86,158,-8,111,157,0],[83,159,-15,111,158,0],[83,158,-15,111,158,0],[81,158,-18,121,159,0],[75,158,-30,119,158,0],[78,157,-29,115,158,0],[81,158,-12,110,158,0],[85,162,-5,109,161,0],[93,164,-24,118,163,-6],[95,157,-33,124,162,-31],[113,163,-42,151,143,-26],[91,164,-31,118,154,-32],[54,157,-32,90,165,27],[84,164,-30,119,161,-10],[67,129,-5,88,129,0],[65,126,-26,88,128,0],[63,129,-10,85,129,0],[65,128,0,85,129,0]]};

;
/* Little Leaf 2.0 — standard adventurer equipment. No save, job or combat changes. */
window.LeafGear = (() => {
'use strict';
const rig=window.LeafPoses;
const slots=[
 ['blade','무기','무쇠 단검',3, [55,745,170,170]],
 ['hat','투구','밀짚모자',1, [247,742,201,177]],
 ['shirt','상의','낡은 면 셔츠',1, [465,744,180,172]],
 ['pants','하의','농부의 작업 바지',1, [680,745,178,172]],
 ['gloves','장갑','면장갑',1, [883,741,186,177]],
 ['boots','신발','낡은 가죽 신발',1, [1091,742,178,176]],
 ['cape','망토','빛바랜 천 망토',2, [1297,740,196,177]]
].map(([id,label,name,level,icon],i)=>({id,label,name,level,icon,bit:1<<i}));
const campSlots=[
 ["강철 사냥칼",60,744,164,173],
 ["여행자의 가죽모자",248,757,195,143],
 ["단단한 가죽 조끼",466,742,184,177],
 ["사냥꾼의 가죽 바지",697,742,150,179],
 ["사냥용 가죽 장갑",885,775,186,130],
 ["여행자의 부츠",1098,744,172,176],
 ["숲길 망토",1292,737,201,184]
].map(([name,x,y,w,h],i)=>({...slots[i],name,level:null,camp:true,
 icon:[246+x-54-206*Math.floor(i/4)*4,y-736+Math.floor(i/4)*189,w,h]}));
const huntSlots=[
 ['자수정 송곳니','오염된 수정 동굴','타락한 수정방울'],
 ['풀방울 새싹모자','베론의 농장','풀방울'],
 ['바람잎 튜닉','바람이 머무는 숲','풀방울'],
 ['잎새 덧댄 바지','작은 언덕','풀방울'],
 ['비취 수련 장갑','레온의 수련장','풀방울'],
 ['빨간갓 장화','햇살 버섯숲','버섯방울'],
 ['별빛 수정 망토','별빛 수정숲','수정방울']
].map(([name,scene,mob],i)=>({...slots[i],name,scene,mob,level:null,hunt:true,
 icon:[i%4*128,Math.floor(i/4)*128,128,128]}));
const items=[...slots,...campSlots,...huntSlots];
const motions=[
 ['idle','대기',6,0,338,334,3,0],['walk','걷기',6,6,333,330,10,0],
 ['attack','기본 공격',7,12,310,310,9,3],['punch','정권지르기',6,19,333,332,9,3],
 ['rock','돌 던지기',6,25,324,322,9,2],['jump','점프',7,31,317,307,8,3],['hit','피격',4,38,206,206,9,1]
].map(([id,label,n,offset,male,female,fps,pose])=>({id,label,n,offset,male,female,fps,pose}));
const motionMap=Object.fromEntries(motions.map(m=>[m.id,m]));
const canvas=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
const url=path=>window.LeafPack?.[path]??path;
let shop,camp,hunt,starting;
const ready=()=>starting??=(async()=>{[shop,camp,hunt]=await Promise.all([load('shop.webp'),load('camp-atlas.webp'),load('hunt.webp')])})();
function icon(g,item){let [x,y,w,h]=item.icon,z=Math.max(w,h);g.drawImage(item.hunt?hunt:item.camp?camp:shop,x,y,w,h,(1-w/z)*48,(1-h/z)*48,96*w/z,96*h/z)}
// Keep two pairs of action sheets resident. Release superseded groups even during rapid scrubbing.
const sheets=new Map(),pending=new Map(),frames=new Map(),current=new Set();
function trim(){
 while(sheets.size>4){
  const evict=[...sheets.keys()].find(k=>!current.has(k));
  sheets.delete(evict)
 }
 while(frames.size>32)frames.delete(frames.keys().next().value);
}
async function prepare(sex,action){
 let key=sex+'/'+action;
 // A previously requested sheet may decode late. Never evict the latest request for each sex.
 for(const old of current)if(old.startsWith(sex+'/'))current.delete(old);
 current.add(key);
 if(sheets.has(key)){const src=sheets.get(key);sheets.delete(key);sheets.set(key,src);return src}
 if(!pending.has(key))pending.set(key,(async()=>{
  const data=await Promise.all(['.webp','-base.webp','-cloth.webp','-zones.png'].map(t=>load('../wardrobe/kit/'+key+t)));
  const w=data[0].naturalWidth/motionMap[action].n,h=data[0].naturalHeight;
  if(!Number.isInteger(w)||data.some(s=>s.naturalWidth!==w*motionMap[action].n||s.naturalHeight!==h))throw Error(key+' 시트 크기 오류');
  const rec={data,w,h,base:h===320?290:h===360?350:380};
  sheets.set(key,rec); trim();return rec;
 })().finally(()=>pending.delete(key)));
 return pending.get(key)
}
const source=canvas(400,400).getContext('2d',{willReadFrequently:true});
// Only one sprite is composited at a time. Keep the intermediate 400px surfaces reusable.
const layer=canvas(400,400),stencil=canvas(400,400),decor=canvas(400,400);
const ink='#4a291e';
function path(g,coords,color,edge='',w=1){
 g.beginPath();for(let i=0;i<coords.length;i+=2)g.lineTo(coords[i],coords[i+1]);g.closePath();g.fillStyle=color;g.fill();
 if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
}
function stroke(g,c,color,w=1){
 g.beginPath();for(let i=0;i<c.length;i+=2)g.lineTo(c[i],c[i+1]);g.lineWidth=w;g.strokeStyle=color;g.stroke()
}
// Sample the approved illustration for the crown and fastener. The brim is split so bangs stay visible.
const crown=new Path2D('M469 271 Q474 252 502 231 C488 178 529 144 567 133 Q601 119 623 136 L632 142 L639 154 Q694 139 703 158 L704 160 Q660 163 622 183 L583 203 L545 226 L507 250 L473 272Z');
const collar=new Path2D('M544 355 L542 340 Q547 324 576 316 Q591 312 611 317 L634 325 L645 332 L650 349 L646 352 L634 347 L593 355 Q570 363 549 387 L540 376Z');
// Keep the turned-up lip on top of the hair. The illustration below it
// contains a second face, so only sample the leather crown and feather.
const leatherHat=new Path2D('M470 229 Q467 211 516 184 Q537 127 579 133 Q609 135 626 149 Q635 120 666 123 Q691 123 699 149 Q679 137 663 151 L643 158 L649 171 Q686 151 692 176 Q669 167 640 178 Q587 202 547 188 Q507 190 470 229Z');
const rearBrim=new Path2D('M469 225 Q513 163 567 186 Q624 194 686 165 C696 184 675 201 626 202 Q524 201 479 236Z');
const frontBrim=new Path2D('M467 232 Q480 192 521 181 C562 168 592 205 655 172 Q692 152 693 175 Q677 169 656 187 C606 224 547 184 511 209 Q488 222 478 236 Q465 241 467 232Z');
const lip=new Path2D('M472 228 Q491 187 530 183 C572 178 595 209 657 175 Q679 163 687 169');
const leafPin=new Path2D('M535 341 L534 319 Q556 301 604 311 L633 321 L644 318 Q657 328 646 345 L637 347 L631 339 Q573 331 547 377 L531 372 L525 351Z');
function fabricPiece(g,shape,x,y,w,h,art=shop){
 g.save();g.clip(shape);g.drawImage(art,x-(art===camp?460:0),y-(art===camp?110:0),w,h,x,y,w,h);g.strokeStyle='#4c2818';g.lineWidth=3;g.stroke(shape);g.restore()
}
const tilts={idle:[0,0,0,0,0,0],walk:[.10,.09,.06,.10,.09,.06],attack:[.06,.14,.05,.11,.19,.1,.05],punch:[0,.12,.12,.18,.13,.06],rock:[0,.06,-.12,.24,.23,.05],jump:[.07,.13,.1,.1,.15,.08,.1],hit:[-.02,-.34,.24,.02]};
function hat(g,info,behind,leather=false,sprout=false){
 const fit=globalThis.LeafHatFit;
 if(fit&&!info.local){
  g.save();
  try{
   fit.starter(g,info,tilts[info.m][info.k]);
   return hat(g,{local:true,hx:0,hy:0,u:1,m:'idle',k:0},behind,leather,sprout);
  }finally{g.restore()}
 }
 const {hx,hy,u,m,k}=info;
 if(sprout){
  // Split at the lower edge of the gold piping in hunt.webp tile coordinates.
  // A small overlap inside the piping prevents a seam at fractional scales.
  g.save();g.translate(hx,hy+(m==="hit"?0:4)*u);g.rotate(tilts[m][k]-.10);
  g.scale(-.78*u,.87*u);g.translate(-46,-66);g.scale(92/128,70/128);
  g.beginPath();
  if(behind)g.moveTo(0,128);else g.moveTo(0,0);
  const inset=behind?-4:0;
  g.lineTo(0,107+inset);
  g.bezierCurveTo(19,91+inset,32,85+inset,51,94+inset);
  g.bezierCurveTo(72,104+inset,83,114+inset,104,106+inset);
  g.lineTo(128,103+inset);g.lineTo(128,behind?128:0);g.closePath();g.clip();
  g.drawImage(hunt,128,0,128,128,0,0,128,128);
  g.restore();return
 }
 if(leather){
  g.save();g.translate(hx+2*u,hy+(m==='hit'?-8:-4)*u);
  g.rotate(tilts[m][k]+.12);g.scale(.339*u,.438*u);g.translate(-596,-194);
  if(behind){
   g.fillStyle='#44241b';g.fill(rearBrim);
   g.strokeStyle='#301813';g.lineWidth=4;g.stroke(rearBrim);
  }else{
   fabricPiece(g,leatherHat,464,119,241,134,camp);
   const tone=g.createLinearGradient(474,0,690,0);
   tone.addColorStop(0,"#55291a");tone.addColorStop(.29,"#aa5d2b");tone.addColorStop(.66,"#783b21");tone.addColorStop(1,"#442019");
   g.fillStyle=tone;g.fill(frontBrim);g.lineWidth=3;g.strokeStyle='#361b14';g.stroke(frontBrim);
   g.strokeStyle='#be7641';g.lineWidth=4;g.stroke(lip);
  }
  g.restore();return
 }
 g.save();g.translate(hx+2*u,hy+(m==="hit"?4:9)*u);g.rotate(tilts[m][k]+.24); g.scale(.327*u,.327*u);g.translate(-605,-247);
 if(behind){
  g.save();g.translate(587,222);g.rotate(-.49);g.beginPath();g.ellipse(0,0,132,39,0,0,Math.PI*2);
  g.fillStyle='#b16a2b';g.fill();g.lineWidth=4;g.strokeStyle='#4b2418';g.stroke();g.clip();
  for(let i=-140;i<140;i+=11)stroke(g,[i,-45,i*1.45,50],'#854816',1.5);
  for(let i=-35;i<45;i+=12)stroke(g,[-140,i,0,i+6,140,i],'#96541f',2);
  g.restore()
 }else fabricPiece(g,crown,464,120,247,164);
 g.restore()
}
// Mantle in local shoulder space. Layers of cloth follow a trailing arc with a scalloped lower edge.
function cloak(g,o,forest=false,star=false){
 const {ax,ay,u,m,k,phase}=o;
 const pull={idle:0,walk:.52,attack:[.18,.56,.84,.96,.72,.5,.2][k],rock:[0,.25,.4,.96,.71,.32][k],jump:[.12,.2,.64,.91,.92,.75,.21][k],punch:[.1,.35,.7,.91,.64,.24][k],hit:[.15,.42,.55,.3][k]}[m];
 const lag=Math.sin(phase-.7);
 g.save();g.translate(ax,ay);g.scale(u,u);
 const curve=(t,v)=>{
  const r=t**1.45,wind=2.6+4*pull;
  let x=6-((19+pull*30)*r+9*t)+(v-.48)*(24+28*t)+wind*r*Math.sin(phase-3*t+.4*v);
  let y=2+(75-pull*20)*t+4*(v-.5)+t*(2+pull*5)*Math.cos(phase-4.5*t+v*2)-3*r*lag*pull;
  if(star)y+=t**7*(3.2*Math.cos(v*18)-3);
  else if(forest)y+=t**8*(1.5*Math.sin(v*14)-1.1);
  else y+=t**8*(1.1*Math.sin(v*32)+1.85*Math.sin(v*16)+1.2*Math.sin(v*85));
  return [x,y]
 };
 function panel(l,r,t,b,tone,border=0){
  let pts=[];
  for(let i=0;i<=17;i++)pts.push(...curve(t+(b-t)*i/17,l));
  for(let i=1;i<=40;i++)pts.push(...curve(b,l+(r-l)*i/40));
  for(let i=1;i<=17;i++)pts.push(...curve(b-(b-t)*i/17,r));
  for(let i=1;i<=18;i++)pts.push(...curve(t,r-(r-l)*i/18));
  path(g,pts,tone,border?ink:null,border)
 }
 if(star){
  panel(0,1,0,1,'#162154',2.8);
  panel(.02,.98,0,.977,'#224695');panel(.08,.42,0,.968,'#386cc2');
  panel(.14,.26,.15,.945,'#5c91e7');panel(.36,.54,.04,.956,'#172f79');
  panel(.57,.80,.03,.946,'#4883d1');panel(.66,.75,.21,.96,'#77b0ff');
  panel(.85,.90,.23,.927,'#142354');panel(.02,.98,.903,.95,'#a8f8ff');
  panel(.02,.98,.846,.867,'#5ed6ff');panel(.036,.067,.035,.91,'#94e9ff');
  for(const v of [.20,.47,.74]){
   const [x,y]=curve(.76,v);
   path(g,[x,y-4,x+2,y,x,y+4,x-2,y],'#d7ffff','#2182b6',.8);
  }
 }else if(forest){
  panel(0,1,0,1,'#242219',2.8);
  panel(.016,.98,0,.979,'#383925');panel(.03,.82,0,.962,'#52532b');
  panel(.08,.36,.02,.965,'#67672f');panel(.20,.29,.07,.96,'#81813a');
  panel(.39,.56,.03,.965,'#393d22');panel(.41,.49,.19,.966,'#292e1b');
  panel(.57,.70,.08,.968,'#61632d');panel(.72,.91,.03,.964,'#34371d');
  panel(.034,.058,.04,.95,'#d79433');panel(.04,.93,.927,.947,'#dda23a');
  for(let j=0;j<20;j++)panel(.10,.124,.05+j*.043,.074+j*.043,'#ffe388');
  for(let j=0;j<14;j++)panel(.05+j*.064,.088+j*.064,.882,.90,'#efbe52');
 }else{
 panel(0,1,0,1,'#956038',2.8);
 panel(.02,.92,0,.985,'#bb804a');panel(.045,.81,.02,.965,'#d9a568');
 panel(.12,.30,.09,.938,'#e6b579');panel(.31,.4,.27,.98,'#c8945a');
 panel(.44,.62,.24,.94,'#f0c78b');panel(.68,.75,.1,.98,'#aa6c42');
 panel(.04,.96,.91,.925,'#f5d4a0');
 for(let j=0;j<12;j++)panel(.02+j*.08,.05+j*.08,.947,.958,'#734025');
 }
 // Weave follows the material coordinates so it never crawls over the cloth.
 let seed=5337
 const roll=()=>((seed=seed*16807%2147483647)/2147483647);
 for(let q=0;q<480;q++){
  let t=roll()*.86+.1, v=roll()*.88+.06;
  let [x,y]=curve(t,v);g.fillStyle=q%2?'#ffffdc2c':'#59311124';
  g.fillRect(Math.floor(x),Math.floor(y),1,1)
 }
 g.restore()
}
// Trim in local joint coordinates, clipped to the visible material by both renderers.
function trimPiece(g,tag,x,y,rad,scale,wild=false){
 g.save();g.translate(x,y);g.rotate(rad);g.scale(scale,scale);
 const strap=(y,w,h)=>{
  stroke(g,[-17,y,0,y+1,17,y],'#3e1f17',h+2);
  stroke(g,[-17,y,0,y+1,17,y],'#97512b',h);
  stroke(g,[-17,y-h/2+1,0,y-h/2+2,17,y-h/2+1],'#d58a47',1);
  g.lineJoin='round';g.strokeStyle='#482512';g.lineWidth=3;g.strokeRect(-w/2,y-h/2+.5,w,h);
  g.strokeStyle='#edac42';g.lineWidth=1.6;g.strokeRect(-w/2,y-h/2+.5,w,h);
  stroke(g,[-w/2,y-.1,0,y-.1],'#ffe398',1.2)
 };
 if(wild){
  if(tag===8){
   path(g,[-8,2,-6,-4,1,-11,8,-3,6,4,0,10,-5,7],'#9cb535','#384321',1.7);
   path(g,[-6,1,1,-9,0,4,-3,6],'#dbde50');
   stroke(g,[-1,8,1,-5],'#5d761a',1.4);
   stroke(g,[0,2,5,-2],'#5d761a',1);
  }else if(tag===32){
   path(g,[-17,-7,18,-7,16,6,9,9,3,6,-4,10,-10,7,-17,8],'#c33524','#5e231d',1.6);
   stroke(g,[-17,6,-10,5,-5,8,3,4,9,7,17,4],'#ffe7b6',3.3);
   for(const [a,b] of [[-13,0],[-4,-3],[5,0],[13,-4]]){
    g.beginPath();g.arc(a,b,2.7,0,2*Math.PI);g.fillStyle='#fff0cd';g.fill();
   }
   g.translate(2,0);strap(17,10,6);
  }else if(tag===16){
   strap(-5,7,5);
   for(const j of [-6,-1,4]){
    path(g,[j-2,-1,j+1,-2,j+3,1,j+2,7,j-2,6],'#658135','#393723',1);
    stroke(g,[j-1,0,j+1,0,j+1,3],'#d1e271',1.25);
   }
  }else if(tag===4){
   path(g,[-22,-12,19,-14,16,-2,6,5,-5,7,-21,1],'#278689','#133b39',1.6);
   stroke(g,[-20,-2,-6,4,6,2,18,-7],'#ffce5c',2.1);
   stroke(g,[-15,15,4,2,20,-5],'#7a4121',4);
   stroke(g,[-15,14,4,1,20,-6],'#ffca4e',2);
   path(g,[-3,1,-6,-5,-5,-10,-1,-8,1,-4,4,-9,10,-10,8,-5,1,1],'#ffc946','#73421c',1.3);
   stroke(g,[1,-1,6,-7],'#fff5a7',1.4);
  }
 }else if(tag===8){
  stroke(g,[-17,0,17,0],'#42251b',9);
  stroke(g,[-17,0,17,0],'#91502d',6);
  path(g,[-9,-2,-7,-8,1,-11,8,-8,10,-1,7,7,1,10,-6,7],'#874222','#452316',1.7);
  path(g,[-8,-1,-6,-7,1,-10,7,-7,7,-4,-3,4,-6,4],'#b96932');
  stroke(g,[-7,-3,-5,-7,0,-9,5,-7],'#e4954e',1.4);
  for(const [a,b] of [[1,-7],[1,6],[-6,0],[7,0]]){
   g.fillStyle='#ffcf6b';g.fillRect(a-1,b-1,2,2)
  }
 }else if(tag===32){
  path(g,[-16,-1,16,-1,15,7,6,9,4,5,-5,5,-7,9,-16,7],'#a3552b','#492617',1.6);
  stroke(g,[-15,5,-8,7,-6,4,5,4,7,7,15,5],'#dc8945',1.3);
  stroke(g,[-2,6,-1,16],'#d88646',1.4);
  g.translate(3,0);strap(17,10,6.6)
 }else if(tag===16){
  strap(-3.8,6,4.5);
 }else if(tag===4){
  // A doubled leather shoulder guard and two brass rivets over the vest.
  path(g,[-17,-10,11,-11,16,-1,10,10,0,8,-12,12,-18,6],'#74351f','#49221a',1.7);
  stroke(g,[-15,8,-5,6,0,6,10,8,14,1],'#e8943e',1.6);
  path(g,[-19,-13,12,-15,18,-4,11,2,0,-1,-10,3,-17,4],'#9d5127','#502419',1.8);
  stroke(g,[-18,2,-10,1,0,-3,10,0,14,-2],'#ffc365',1.6);
  for(const a of [-8,8]){g.fillStyle='#ffd576';g.fillRect(a,3,2,2)}
 }
 g.restore()
}
function clasp(g,o,forest=false,star=false){
 const {ax,ay,u,m,k}=o;
 g.save();g.translate(ax+9*u,ay-2*u);g.rotate(tilts[m][k]*.62);
 const [dx,dy,s]=({
  'attack2':[-1,-2,.83],'attack3':[-5,-6,.78],'attack4':[-4,-4,.87],
  'rock2':[-5,0,.87],'rock3':[-2,-2,.92],'rock4':[-4,-2,.91],
  'punch1':[-4,-1,.94],'punch2':[-2,-2,.91],'punch3':[-3,-4,.9],'punch4':[-1,-3,.92],
  'jump1':[-5,-2,.92],'jump4':[-4,-2,.92],'jump5':[-5,-1,.87],
  'hit0':[-6,-2,1],'hit1':[-1,-1,.96],'hit2':[-7,-2,.95],'hit3':[-5,-2,.94]
 })[m+k]||[-2,-1,1];g.translate(dx*u,dy*u);g.scale(.413*u*s,.404*u*s);
 if(star){
  g.translate(-3,8);g.scale(.94,.89);
  path(g,[-59,14,-61,-6,-41,-15,-9,-4,18,-3,51,-11,57,1,30,15,4,19,-26,14,-46,34,-61,35],'#25478b','#172246',4);
  stroke(g,[-54,-4,-26,3,7,11,31,6,52,-3],'#85f1ff',5);
  stroke(g,[-57,26,-38,14,-15,7,13,12,48,6],'#f9c14f',4);
  path(g,[21,-6,38,9,21,28,4,9],'#ffcc52','#542f1b',3);
  path(g,[21,0,31,9,21,21,11,9],'#1ec4d1','#195d7c',2);
  path(g,[21,1,21,9,12,9],'#e6ffff');
 }else if(forest){
  g.translate(-589,-309);fabricPiece(g,leafPin,522,303,141,81,camp)
 }else{g.translate(-588,-311);fabricPiece(g,collar,533,308,124,86)}
 g.restore()
}
// Short broad iron blade local to the per-frame handle. The grip belongs to the source hand.
function knife(g,o,steel=false,crystal=false){
 let [x,y,a,L]=o.guard;
 g.save();g.translate(x/2,y/2);g.rotate(a);g.scale(L/64,L/64);
 if(crystal){
  path(g,[-1,-8,10,-11,28,-8,50,0,29,8,9,11,-1,8],'#64258f','#371b35',2.5);
  path(g,[3,-7,10,-10,30,-6,48,0,27,-1,10,-3],'#a24cdc');
  path(g,[3,-6,10,-10,14,-5,10,-1],'#fff1ff');
  path(g,[10,-10,28,-7,35,-4,17,-5],'#ecc1ff');
  path(g,[28,-1,48,0,20,6,10,3],'#3d245f');
  path(g,[10,2,19,5,10,10,3,7],'#a55cee');
  path(g,[10,10,22,5,46,0,29,7],'#dc91ff');
  stroke(g,[5,0,17,-1,43,0],'#ff65d2',1.7);
  path(g,[-4,-3,-7,-12,-4,-17,1,-13,4,-6,4,6,1,13,-4,17,-7,12,-4,3],'#c57221','#491e26',2);
  stroke(g,[-4,-15,0,-11,3,0,-1,12,-4,14],'#ffda66',2.4);
  path(g,[-6,0,0,-6,7,0,0,6],'#fb4e82','#66223a',1.5);
  stroke(g,[-3,0,0,-3,2,-1],'#ffe8ad',1.6);
  g.restore();return
 }
 if(steel){
  path(g,[0,-9,25,-9,35,-7,49,-5,44,0,35,5,23,9,0,9],'#918b90','#301e1a',2.3);
  path(g,[2,-8,25,-8,45,-5,27,-1,2,0],'#fff6e3');
  path(g,[3,-6,24,-6,43,-5,26,-2,2,0],'#c9ccd8');
  path(g,[2,1,26,-1,46,-5,32,2,21,6,2,6],'#69636e');
  path(g,[4,6,22,6,34,1,46,-5,37,2,24,8,4,8],'#ffecce');
  path(g,[14,-8,19,-8,14,0,10,0],'#ffffff');
  stroke(g,[5,0,24,-1,41,-4],'#fffdf1',1.2);
  path(g,[-5,-13,-1,-14,3,-10,5,-2,4,7,0,14,-5,13,-2,6,-2,-6],'#b96620','#422413',2);
  stroke(g,[-3,-12,0,-11,3,-4,2,7,-2,12],'#f9bb4c',2.6);
  stroke(g,[0,-10,2,-5,2,1],'#fff3a3',1.7);
  g.restore();return
 }
 path(g,[0,-7,24,-7,31,-5,41,0,31,5,23,7,0,7],'#b1b6bd','#361f19',2.4);
 path(g,[1,-6,24,-6,31,-4,39,0,2,0],'#fff7e4');
 path(g,[1,-4.6,24,-4.6,30,-3,38,0,1,0],'#dbe0df');
 path(g,[2,0,39,0,28,3,23,4,2,4],'#737781');
 path(g,[4,-6,8,-6,5,0,3,0],'#ffffff');path(g,[15,-6,20,-6,17,0,12,0],'#ffffff');
 path(g,[-4,-11,0,-12,3,-8,3,8,0,12,-4,11,-2,5,-2,-5],'#b66326','#4c2617',1.8);
 stroke(g,[-2,-10,1,-7,1,7,-2,10],'#ffc853',2);stroke(g,[-1,-7,0,-3],'#fff69a',1.6);
 g.restore()
}
const palettes=[
 [],[[45,24,28],[102,50,31],[147,79,43],[192,119,60],[236,167,92]],
 [[36,21,24],[62,31,27],[93,43,24],[151,75,38],[209,134,65]],
 [[118,72,40],[191,144,95],[236,203,154],[255,234,198],[255,250,232]],
 [[89,50,37],[174,117,77],[228,186,131],[252,225,188],[255,249,222]]
];
const leather=[
 [],[[34,21,24],[63,38,35],[95,58,43],[131,82,53],[188,128,79]],
 [[37,17,18],[78,37,23],[129,65,32],[177,91,40],[241,155,71]],
 [[35,20,20],[61,33,24],[97,54,35],[134,81,49],[186,119,68]],
 [[51,26,24],[102,46,26],[147,75,39],[190,110,54],[234,161,81]],
 [[29,32,19],[53,57,27],[85,86,41],[117,117,50],[167,157,76]]
];
const buildRamps=colors=>colors.map(p=>p.length?Array.from({length:256},(_,i)=>{
 const n=i/64,j=Math.floor(n);return p[j].map((v,c)=>Math.round(v+(n-j)*(p[j+1][c]-v)))
}):null);
const ramps=buildRamps(palettes),campRamps=buildRamps(leather);
const huntRamps=buildRamps([
 [],[[27,29,22],[49,61,27],[79,93,42],[129,142,56],[185,192,96]],
 [[60,19,24],[101,37,29],[154,59,31],[199,82,38],[255,180,75]],
 [[54,30,24],[86,42,30],[139,65,37],[177,93,44],[240,159,81]],
 [[15,41,44],[17,78,77],[24,123,118],[55,170,160],[149,227,201]],
 [[15,25,57],[20,47,109],[41,87,166],[76,143,224],[162,231,255]]
]);
// Each zone keeps the original highlights, edge alpha and occlusion by hands / blade.
// Legacy field sheets contain a crossguard even on the blade-free frame.
// Only the temporary render buffer is changed. Empty-handed story art skips this pass.
function coverLegacyGrip(rgba,w,h,o,zones) {
 const [cx,cy,rad,len]=o.guard, co=Math.cos(rad), si=Math.sin(rad);
 const {m,k,u}=o, air=(m==='attack'&&k>=1&&k<=4)||m==='hit';
 const exposed=air || (m==='jump' && [1,3,4,5,6].includes(k));
 const dst=new Uint32Array(rgba.buffer,rgba.byteOffset,w*h);
 const R=Math.ceil(len+24);
 const raw=dst.slice();
 const sx=Math.max(3,Math.floor(cx-R)),ex=Math.min(w-3,Math.ceil(cx+R));
 const sy=Math.max(3,Math.floor(cy-R)),ey=Math.min(h-3,Math.ceil(cy+R));
 for(let y=sy;y<ey;y++){
  for(let x=sx;x<ex;x++){
   const dx=x+.5-cx,dy=y+.5-cy;
   const a=(dx*co+dy*si)/u,b=(dy*co-dx*si)/u, i=y*w+x;
   if(a < -43 || Math.abs(b)>25)continue;
   if(air && a>=-5 && a<len/u+20 && Math.abs(b)<(a<9?21:17)){
    dst[i]=0;
   }else if(a>=-6 && a<7.5 && Math.abs(b)<21){
    if(exposed)dst[i]=0;
    else if(!exposed){
     const grabX=15+Math.max(0,-b)*.16;
     const tx=Math.round(x+(grabX-a)*co*u),ty=Math.round(y+(grabX-a)*si*u);
     if(tx>=0&&tx<w&&ty>=0&&ty<h)dst[i]=raw[ty*w+tx]
    }
   }
   // The edge of the hand guard sits across two fabrics in these poses.
   if(!air && a > -4 && a < 21 && Math.abs(b)<16 && rgba[i*4+3]>140 &&
      ((m==='rock' && k===4)||(m==='attack' && k===5)||m==='walk'||m==='punch')){
    const j=i*4;
    if(rgba[j+1]>113 || (rgba[j]>127&&rgba[j+2]<58)){
     rgba[j]=95;rgba[j+1]=60;rgba[j+2]=53
    }
   }
   // The original part masks stop at the old blade. Continue the trouser
   // palette under that area, including the clipping mask for the knee patch.
   const q=i*4;
   if(zones && !air && a>=-6 && a<=len+5 && Math.abs(b)<21 && rgba[q+3]>96 &&
      (!zones[q+3] || zones[q]===0 || zones[q]===1) && rgba[q]<198 && rgba[q+1]<128 && rgba[q+2]<118){
    zones[q]=1;zones[q+1]=Math.max(0,(rgba[q]-42)*1.78);zones[q+3]=255
   }
   // Hide the tiny brown end of the handle crossing the knuckles.
   if(a<-20 && a>-40 && Math.abs(b)<8 && rgba[i*4+3]>80){
    const j=i*4,r=rgba[j],g=rgba[j+1],bl=rgba[j+2];
    if(r>112&&r-g>25&&g-bl>46&&bl<112){
     if(a<-31)dst[i]=0;
     else {rgba[j]=177;rgba[j+1]=99;rgba[j+2]=68}
    }
   }
  }
 }
 // Remove isolated single-pixel specks in the old blade footprint and
 // give the edge of the revealed trousers a continuous dark outline.
 const solid=i=>(dst[i]>>>24)>110;
 for(let y=sy;y<ey;y++)for(let x=sx;x<ex;x++){
  const dx=x+.5-cx,dy=y+.5-cy,a=(dx*co+dy*si)/u,b=(dy*co-dx*si)/u;
  if(a < -6||a>len/u+18||Math.abs(b)>23)continue;
  let i=y*w+x;
  if(!dst[i])continue;
  if((dst[i]>>>24)<100&&a>3){dst[i]=0;continue}
  const count=+solid(i-w*3)+solid(i+w*3)+solid(i+3)+solid(i-3);
  if(!count||count===1&&!(solid(i-w)&&solid(i+w)||solid(i-1)&&solid(i+1)))dst[i]=0;
  else if(count<4&&solid(i)&&!air&&a>0&&(rgba[i*4]>71)){
   rgba[i*4]=66;rgba[i*4+1]=35;rgba[i*4+2]=29;
   if(zones)zones[i*4+3]=0
  }
 }
}
function closeFist(g,o,gloved,leather=false){
 const [x,y,angle]=o.guard;
 g.save();g.translate(x,y);g.rotate(angle);g.scale(o.u,o.u);
 const edge='#4a271d', mid=leather?'#6c3d2b':gloved?'#eed1a0':'#f6b788',lit=leather?'#9f5b35':gloved?'#fff2d4':'#ffd1ac';
 // Complete the outline along the former grip, following the hand, not the blade.
 g.beginPath();g.moveTo(-15,-13);g.lineTo(-8,-13);g.lineTo(-4,-11);
 g.lineTo(-2,-5);g.lineTo(-3,5);g.lineTo(-6,10);g.lineTo(-12,11);
 g.lineTo(-18,9);g.fillStyle=mid;g.fill();
 stroke(g,[-6,-12,-3,-9,-2,-4,-3,5,-6,10,-13,11,-17,9],edge,2.7);
 path(g,[-15,-12,-8,-11,-5,-7,-5,1,-9,4,-15,1],lit);
 if(o.m==='attack'&&o.k===2){
  g.beginPath();g.ellipse(-28,0,8,9,0,0,Math.PI*2);g.fillStyle=mid;g.fill();
  stroke(g,[-34,4,-29,6,-24,5,-22,2],edge,1.6);
 }
 stroke(g,[-10,8,-12,4],gloved?'#b68754':'#c47550',1.8);
 g.restore()
}
// New bare-hand sheets: draw the unmodified body at its native anchor. Each
// attachment reads the same loadout; only the weapon pass can be suppressed.
function drawStoryFrame(g,frame){
 const {image,k=0,cell=[400,400],root=[200,380],x=0,y=0,unit=1,dir=1,
   mask=0,drawBack,drawOutfit,drawWeapon}=frame;
 const [w,h]=cell,plan=window.LeafEquipment.appearance(mask,frame);
 g.save();
 try{
  g.translate(x,y);g.scale(dir*unit,unit);g.translate(-root[0],-root[1]);
  drawBack?.(g,plan);
  g.drawImage(image,k*w,0,w,h,0,0,w,h);
  drawOutfit?.(g,plan);
  if(plan.weaponVisible)drawWeapon?.(g,plan);
 }finally{g.restore()}
 return plan
}

function outfit(g,rec,o,mask,hidden=false){
 const {w,h,data}=rec,{k,boots,u}=o,high=mask&(mask>>7),wild=mask&(mask>>14);
 const sample=i=>{
  source.clearRect(0,0,w,h);source.drawImage(data[i],w*k,0,w,h,0,0,w,h);
  return source.getImageData(0,0,w,h)
 };
 const pixels=sample(hidden?1:mask&1),p=pixels.data;
 const z=mask&56?sample(3).data:null,t=mask&4?sample(2).data:null;
 if(hidden)coverLegacyGrip(p,w,h,o,z);
 const parts=[null,mask&8?g.createImageData(w,h):null,mask&32?g.createImageData(w,h):null,
  (high|wild)&16?g.createImageData(w,h):null,(high|wild)&4?g.createImageData(w,h):null];
 const grade=[0,8,32,16,4];
 for(let i=0;i<p.length;i+=4){
  if(!p[i+3])continue;
  let id=z&&z[i+3]?z[i]:0,v=z?z[i+1]:0;
  if(t&&t[i+3]){id=4;v=Math.min(255,Math.max(0,(.44*t[i]+.56*t[i+1]-39)*1.77))}
  else if(!id||id>3||!(mask&grade[id]))continue;
  if(id===3&&z[i+2])v=Math.max(32,v-45);
  let col=(wild&grade[id]?huntRamps:high&grade[id]?campRamps:ramps)[id][v|0];p[i]=col[0];p[i+1]=col[1];p[i+2]=col[2];
  if(parts[id])parts[id].data[i+3]=p[i+3]
 }

 g.putImageData(pixels,0,0);
 // Stitched knee patch and tied ankle laces follow actual shins and are clipped by their respective part masks.
 for(const id of [1,2,3,4]){
  if(!parts[id])continue;
  const d=stencil.getContext('2d');d.putImageData(parts[id],0,0);d.globalCompositeOperation='source-in';
  const b=decor.getContext('2d');b.setTransform(1,0,0,1,0,0);b.clearRect(0,0,400,400);b.scale(2,2);
  if(id===4){
   const [x,y,a]=o.shoulder;
   trimPiece(b,4,x,y,a*Math.PI/180,u,wild&4)
  }else if(id===3){
   const [x,y,a]=o.guard;
   trimPiece(b,16,x/2-7*u*Math.cos(a),y/2-7*u*Math.sin(a),a-.52,u,wild&16);
  }else for(let f=1;f>=0;f--){
   let [tx,ty,deg]=boots.slice(f*3,f*3+3);
   b.save();b.translate(tx,ty);b.rotate(-deg*Math.PI/180);b.scale(u,u);
   if((high|wild)&grade[id])trimPiece(b,grade[id],0,id===1?-10:0,0,1,wild&grade[id]);
   else if(id===1){
    b.rotate(f?.08:-.09);path(b,[-6,-14,7,-15,8,-3,-5,-2],'#d9a068','#6f3622',1.6);
    b.setLineDash([1.7,1.6]);b.strokeStyle='#794424';b.lineWidth=.9;b.strokeRect(-4.5,-13,10.5,9.2)
   }else{
    stroke(b,[-13,6,10,6],'#472620',2.5);stroke(b,[-13,4,10,4],'#b25d2f',1.9);
    for(let i=0;i<3;i++){
     let x=3+i*1.5,y=12+i*3.5;
     stroke(b,[x-4,y+1,x+4,y-1],'#542717',3.7);stroke(b,[x-4,y+1,x+4,y-1],'#f1ad54',1.75)
    }
    stroke(b,[3,12,-1,9,-2,11,4,13,10,9,10,12,4,13,2,17],'#da8e35',1.34)
   }
   b.restore()
  }
  d.drawImage(decor,0,0);g.drawImage(stencil,0,0,w,h,0,0,w,h)
 }
}
function infoFor(sex,m,k){
 const key=sex+'/'+m,[hx,hy,ax,ay,u]=rig.head[key][k],n=motionMap[m].offset+k;
 const boots=rig.boots[n].slice();if(sex==='female'&&m==='walk'){boots[0]+=6;boots[3]+=6;boots[1]--;boots[4]--}
 return {sex,hx,hy,ax,ay,u,boots,shoulder:rig.shoulders[sex][n],guard:rig.guards[key][k],phase:k*2*Math.PI/motionMap[m].n,m,k}
}
function sprite(sex,m,k,mask,frame={}){
 const {weaponVisible}=window.LeafEquipment.appearance(mask,frame);
 const high=mask&(mask>>7)&127,wild=mask&(mask>>14)&127;
 const key=sex+'/'+m,id=key+'/'+k+'/'+(weaponVisible?mask:'hidden-'+(mask&~16513));
 if(frames.has(id)){let c=frames.get(id);frames.delete(id);frames.set(id,c);return c}
 const rec=sheets.get(key);if(!rec||!shop)return;
 const {w,h,base,data}=rec;
 const c=canvas(560,520),g=c.getContext('2d'),o=infoFor(sex,m,k);
 g.translate(280-w/2,472-base);
 g.lineJoin='round';g.save();g.scale(2,2);
 if(mask&64)cloak(g,o,high&64,wild&64);
 // Recoil and falling share the hit sheet. Dialogue uses idle and walk.
 // Apply one brow transform to both passes without scaling the other slots.
 const fitted=(mask&2)&&['hit','idle','walk'].includes(m);
 const crown=fitted?{...o,u:o.u*(sex==='female' ? .84 : .87),
  hx:o.hx-o.u,hy:o.hy-((high&2)?6:1)*o.u}:o;
 if(mask&2)hat(g,crown,true,high&2,wild&2);
 g.restore();
 if(fitted){
  g.save();
  const angle=tilts[m][k],x=2*o.hx,y=2*o.hy;
  g.translate(x,y);g.rotate(angle);g.scale(o.u,o.u);
  g.beginPath();g.rect(-500,-500,1000,1000);
  g.moveTo(-64,-84);g.lineTo(60,-84);g.lineTo(60,-7);
  g.quadraticCurveTo(0,-26,-64,-7);g.closePath();g.clip('evenodd');
  g.scale(1/o.u,1/o.u);g.rotate(-angle);g.translate(-x,-y);
 }
 let body;
 if((mask&60)||!weaponVisible){
  body=layer;
  const ctx=body.getContext('2d');outfit(ctx,rec,o,mask,!weaponVisible);
  if(!weaponVisible)closeFist(ctx,o,!!(mask&16),(high|wild)&16);
  g.drawImage(body,0,0,w,h,0,0,w,h)
 }
 else g.drawImage(data[mask&1],w*k,0,w,h,0,0,w,h);
 if(fitted)g.restore();
 g.scale(2,2);
 if(mask&64)clasp(g,o,high&64,wild&64);
 if(mask&2)hat(g,crown,false,high&2,wild&2);
 // The stone / throwing hand passes in front of the rear brim.
 if((mask&2)&&m==='rock'&&k===2){
  g.save();g.beginPath();g.ellipse(41,68,15,14,0,0,Math.PI*2);g.clip();
  if(body)g.drawImage(body,0,0,w,h,0,0,w/2,h/2);else g.drawImage(data[mask&1],w*k,0,w,h,0,0,w/2,h/2);
  g.restore()
 }
 if(weaponVisible&&(mask&1))knife(g,o,high&1,wild&1);
 frames.set(id,c);trim();return c
}
function draw(g,sex,m,k,mask,x,y,height,dir=1,frame={}){
 const c=sprite(sex,m,k,mask,frame);if(!c)return false;
 const s=height/motionMap[m][sex];g.save();g.translate(x,y);g.scale(s*dir,s);
 g.drawImage(c,-280,-472);g.restore();return true
}
return Object.freeze({discard(){sheets.clear();frames.clear()},ready,prepare,sprite,draw,drawStoryFrame,slots,campSlots,huntSlots,items,motions,icon,infoFor,url})
})();

  return window.LeafGear;
 }
 const rest=()=>new Promise(done=>{
  if(window.requestIdleCallback)window.requestIdleCallback(()=>done(),{timeout:24});
  else setTimeout(done,0);
 });
 async function bake(sex,mask,copy,signal,portraitOnly=false,loan=false,select=null){
  if(!['male','female'].includes(sex))throw Error('잘못된 모험가');
  const packs=new Map();
  const check=()=>signal?.throwIfAborted();
  async function fetchPack(name){
   const response=await fetch('gear/'+name,{signal});
   if(!response.ok)throw Error(name+' '+response.status);
   return response.blob();
  }
  // The studio expects four equal-size inputs. Use the actual body for
  // unused inputs instead of decoding hidden layers. Only the loan with
  // a visible grip reads the original sword sheet.
  const bodies=new Map();
  function load(path){
   if(!path.startsWith('../wardrobe/kit/'))return decode(path);
   if((mask&4)&&path.endsWith('-cloth.webp'))return decode(path);
   if((mask&56)&&path.endsWith('-zones.png'))return decode(path);
   const body=path.replace(/(?:-base|-zones|-cloth)?\.(?:webp|png)$/,loan&&(mask&1)?'.webp':'-base.webp');
   if(!bodies.has(body))bodies.set(body,decode(body));
   return bodies.get(body);
  }
  async function decode(path){
   check();
   const img=new Image();
   if(path==='shop.webp'||path==='camp-atlas.webp'||path==='hunt.webp'){
    const high=mask>>7,wild=mask>>14;
    const needed=path==='hunt.webp'?wild&mask&2:(path==='shop.webp'?~high:high)&~wild&mask&66;
    if(!needed)return true;
    img.src='gear/'+(path==='shop.webp'?'village.webp':path);
   }else{
    const id=path.replace('../wardrobe/kit/','');
    if(!id.startsWith(sex+'/')||!index[id])throw Error('누락된 장비 시트 '+id);
    const [name,start,size]=index[id];
    if(!packs.has(name))packs.set(name,fetchPack(name));
    const pack=await packs.get(name);
    check();
    if(start+size>pack.size)throw Error('불완전한 장비 시트 '+id);
    const url=URL.createObjectURL(pack.slice(start,start+size,id.endsWith('.png')?'image/png':'image/webp'));
    try{img.src=url;await img.decode();check();return img}
    finally{URL.revokeObjectURL(url)}
   }
   await img.decode();check();
   return img;
  }
  try{
   const kit=renderer(load);
   await kit.ready();
   for(const m of kit.motions){
    if(select&&!Array.from({length:m.n},(_,k)=>select(m.id,k)).some(Boolean))continue;
    check();await kit.prepare(sex,m.id);
    for(let k=0;k<m.n;k++){
     if(select&&!select(m.id,k))continue;
     check();
     // The basic blade is already painted on the original body sheet.
     const bodyMask=loan?mask&~1:mask;
     const c=kit.sprite(sex,m.id,k,bodyMask,{weaponVisible:!!(mask&1)});
     const [x,y,angle,length]=kit.infoFor(sex,m.id,k).guard;
     const [cx,cy]=m.id==='walk'?[160,350]:m.id==='hit'?[150,290]:[200,380];
     copy(m.id,k,m[sex],c,280,472,{x:x-cx,y:y-cy,angle,length});
     if(portraitOnly)return;
     await rest();
    }
    kit.discard();bodies.clear();
   }
  }finally{
   bodies.clear();
   packs.clear();
  }
 }
 return Object.freeze({bake});
})();
