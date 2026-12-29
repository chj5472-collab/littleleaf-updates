'use strict';
// World-space traversal. Static map terrain is never mutated; moving decks
// enter the collision list only for the currently active map.
const TerrainTraversal=(()=>{
 const configs=Object.freeze({
  training:Object.freeze({
   climbs:[
    {id:'training-ladder',type:'ladder',x:2600,top:366,bottom:574},
    {id:'training-rope',type:'rope',x:2085,top:158,bottom:366}
   ],
   movers:[
    {id:'training-ferry',type:'horizontal',x:1622,y:457,toX:2236,toY:457,w:220,seconds:6.8},
    {id:'training-lift',type:'vertical',x:2784,y:536,toX:2784,toY:54,w:160,seconds:6}
   ]
  })
 });
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const inside=(p,b)=>p.x>b.x-12&&p.x<b.x+b.w+12;
 const pause=.85;
 let active=null;
 function install(map,config=configs[map?.storyId]){
  if(!map||!config)return;
  // Copy definitions so future maps can reuse the same templates.
  map.traversal={climbs:config.climbs.map(c=>({...c})),movers:config.movers.map(m=>({...m}))};
 }
 function enter(map){
  active=null;
  if(!map?.traversal)return map.platforms;
  const movers=map.traversal.movers.map(m=>({...m,movingTerrain:true,elapsed:0,prevX:m.x,prevY:m.y,startX:m.x,startY:m.y}));
  if(map.traversal.climbs.some(c=>c.type==='rope')){prepareRear();if(typeof window!=='undefined')warmWardrobe()}
  active={map,climbs:map.traversal.climbs,movers,climbing:null,ropeGrace:0};
  active.surfaces=[...map.platforms,...movers];
  return active.surfaces;
 }
 function surfaces(ledges){
  return active&&active.map.platforms===ledges?active.surfaces:ledges;
 }
 function phase(b){
  const period=2*(b.seconds+pause),t=b.elapsed%period;
  if(t<pause)return 0;
  if(t<pause+b.seconds)return (t-pause)/b.seconds;
  if(t<2*pause+b.seconds)return 1;
  return 1-(t-2*pause-b.seconds)/b.seconds;
 }
 function advance(map,p,dt,canCarry=true){
  if(active?.map!==map)return;
  // A platform can catch the player between the direction and jump events.
  if(active.ropeGrace>0)active.ropeGrace=canCarry&&p.vy>=0?Math.max(0,active.ropeGrace-dt):0;
  const rider=canCarry&&!active.climbing&&Math.abs(p.vy)<.01?
   active.movers.find(b=>Math.abs(p.y-b.y)<.02&&inside(p,b)):null;
  for(const b of active.movers){
   b.carried=b===rider;
   b.prevX=b.x;b.prevY=b.y;b.elapsed+= Math.max(0,Math.min(.1,dt));
   const f=phase(b);
   b.x=b.startX+(b.toX-b.startX)*f;
   b.y=b.startY+(b.toY-b.startY)*f;
  }
  if(rider){
   p.x=clamp(p.x+rider.x-rider.prevX,35,map.width-35);
   p.y=rider.y;
  }
 }
 function valid(c,p,dir){
  return Math.abs(p.x-c.x)<= (c.type==='rope'?30:28)&&p.y>=c.top-7&&p.y<=c.bottom+9&&
   (dir<0?p.y>c.top+1:p.y<c.bottom-1);
 }
 function attach(map,p,dir,horizontal=0){
  if(active?.map!==map)return false;
  if(active.climbing){
   if(!horizontal||active.climbing.type==='rope'&&dir<0)return true;
   detach();return false;
  }
  const c=active.climbs.find(c=>valid(c,p,dir));
  if(!c)return false;
  const aerial=c.type==='rope'&&dir<0&&(Math.abs(p.vy)>.01||
   (p.y!==574&&!active.surfaces.some(b=>p.x>=b.x-12&&p.x<=b.x+b.w+12&&Math.abs(p.y-b.y)<.01)));
  if(horizontal&&!aerial)return false;
  active.released=false;
  active.ropeGrace=0;
  active.climbing=c;
  active.carryInput=aerial?horizontal:0;
  active.startY=p.y;
  p.x=c.x;p.y=clamp(p.y,c.top,c.bottom);p.vx=p.vy=0;
  return true;
 }
 function withinClimb(c,p){
  return Math.abs(p.x-c.x)<=32&&p.y>=c.top-8&&p.y<=c.bottom+10;
 }
 function jumpOff(map,p,direction){
  if(active?.map!==map||(direction!==1&&direction!==-1))return false;
  const c=active.climbing;
  if(c){
   if(c.type!=='rope'||!withinClimb(c,p))return false;
  }else if(!active.ropeGrace||p.vy<0)return false;
  detach();
  active.released=true; // Holding jump must not grab the rope again.
  p.dir=direction;p.vy=-650;
  return true;
 }
 function stepClimb(map,p,dt,{up=false,down=false,horizontal=0,blocked=false,onRopeJump}={}){
  if(active?.map!==map)return false;
  if(blocked){detach();return false}
  if(!up)active.released=false;
  if(active.released)return false;
  // Do not let a teleport trigger a jump or snap the hero back.
  if(active.climbing&&!withinClimb(active.climbing,p)){detach();return false}
  if(horizontal!==active.carryInput)active.carryInput=0;
  if(active.climbing&&horizontal&&!active.carryInput){
   if(up&&!down&&jumpOff(map,p,horizontal)){onRopeJump?.();return false}
   const rope=active.climbing.type==='rope';
   active.released=up&&rope;
   detach();
   // A direction key can arrive a few frames before the jump key.
   if(rope&&!up&&!down)active.ropeGrace=.18;
   return false;
  }
  const dir=Number(down)-Number(up);
  if(!active.climbing&&(!dir||!attach(map,p,dir,horizontal)))return false;
  const c=active.climbing;
  p.x=c.x;p.vx=p.vy=0;
  const next=p.y+dir*(c.type==='rope'?145:170)*Math.max(0,Math.min(.1,dt));
  p.y=clamp(next,c.top,c.bottom);
  if(dir<0&&p.y===c.top||dir>0&&p.y===c.bottom)active.climbing=null;
  // This frame has already resolved vertical movement, even at an endpoint.
  return true;
 }
 function detach(){if(active){active.climbing=null;active.ropeGrace=0}}
 function climbing(map){return active?.map===map?active.climbing:null}
 // A rising lift can cross a falling hero between ticks. Use the previous
 // deck top for the approach test; a deliberate down-jump starts below it.
 function landed(b,x,old,y,vy){
  if(vy<0||!inside({x},b)||y<b.y)return false;
  const was=b.movingTerrain?b.prevY:b.y;
  // A descending deck can move exactly the two pixels of a down-jump.
  // Only a rider carried this tick may use the new top as the previous height.
  return old<=was+1||b.carried===true&&Math.abs(old-b.y)<.02;
 }
 function rect(g,x,y,w,h,color){g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function rope(g,x,top,bottom,thick=6){
  rect(g,x-thick/2,top,thick,bottom-top,'#473426');
  rect(g,x-thick/2+1,top,2,bottom-top,'#b69a61');
  for(let y=top+4;y<bottom;y+=10)rect(g,x-1,y,thick/2+1,2,'#e0c08c');
 }
 function ladder(g,c){
  const {x,top,bottom}=c;
  for(const dx of [-23,17]){
   rect(g,x+dx-2,top-8,10,bottom-top+8,'#38271c');
   rect(g,x+dx,top-8,6,bottom-top+8,'#9a6334');
   rect(g,x+dx,top-8,2,bottom-top+8,'#d2a45e');
  }
  for(let y=top+8;y<bottom;y+=19){
   rect(g,x-22,y,44,7,'#3f2c20');
   rect(g,x-22,y,44,4,'#b88046');rect(g,x-20,y,40,1,'#e1b36d');
   rect(g,x-19,y+3,3,3,'#78604c');rect(g,x+17,y+3,3,3,'#78604c');
  }
 }
 // Golden hemp. Repeat the twist at native size and space knots by length.
 const hemp={
  peg:[
   '..........0132222220..........',
   '.........012876677740.........',
   '........00687667777540........',
   '........01877788766760........',
   '........00598777888940........',
   '........00457988995430........',
   '........00447777774330........',
   '........00447555444330........',
   '........01547555444330........',
   '........01547555444330........',
   '........01557355444330........',
   '........01556554444220........',
   '.......0014464544442200.......',
   '.....00441446445443220200.....',
   '....0276404464443432204310....',
   '...014674034544433322055310...',
   '..00599840334444333220654410..',
   '.0158998403334444332216666210.',
   '.0479876403344444332215887410.',
   '005853443033244433322169975000',
   '024346523023243333322169965100',
   '002799743023242223322168863100',
   '013999631023242222321067743510',
   '058998530022232222211054378520',
   '058886510012222111111044778420',
   '057765300011122111110016997420',
   '056654440011000000000179985420',
   '045526951001442024410499875420',
   '044359964015863288851899675310',
   '033269985147734899871799654320',
   '.0337898615633699997079654330.',
   '.0125688624349999985057544200.',
   '.0024587620489999773055333100.',
   '..00345552079999965102233310..',
   '...024453139988875322244310...',
   '....0334205787876325413310....',
   '.....02420668676436641200.....',
   '......011165655425864000......',
   '.......0015465427975300.......',
   '........01445433986430........',
   '........01444337786430........',
   '........01443138886430........',
   '........00442579886430........',
   '........00323699875420........',
   '........00016999855410........',
   '........02048999754200........'
  ],
  strand:[
   '02078988643210',
   '00478876523430',
   '01568675425530',
   '01567665168530',
   '01456553599640',
   '01445544988630',
   '01445458987430',
   '01444238987430',
   '01332589986430',
   '01313599976420',
   '01005999875400',
   '02048999864300'
  ],
  knot:[
   '......00257677522430......',
   '......00457565324410......',
   '.....0204565310000000.....',
   '...05520443227788864400...',
   '..0666100005889999986300..',
   '.066200264133799999966200.',
   '.053015999875448998766420.',
   '07301889999986247777654300',
   '06138899888766624556543300',
   '01157987886554312333333300',
   '01256977644421122332102200',
   '.024566554311379999973100.',
   '..0445532100479999997540..',
   '.023321249976246888876420.',
   '.002212899999873467765330.',
   '06100799999999863466433400',
   '04046789889887654233333300',
   '00145775887764434123333300',
   '00255654655433210000023110',
   '.024543443433100111012200.',
   '.023454323100122222022010.',
   '..0333331001013333200010..',
   '...03321002213565320020...',
   '....021002213557533030....',
   '.....0202213577864200.....',
   '......00112689885420......'
  ],
  tip:[
   '......00116677644100......',
   '....021001100111110330....',
   '..0046740058999999356510..',
   '.013678743589999988645410.',
   '.034589998346899998754420.',
   '.033577898955678887653320.',
   '.023456899985347877643320.',
   '.013345566655413455433200.',
   '..0123344444431123322100..',
   '..0032211133444341044410..',
   '.013588324799999884566300.',
   '.034588547899998864365420.',
   '.034558975889988655324320.',
   '.033345789767765554233310.',
   '.023334556775554541233300.',
   '..0133333334433331233300..',
   '...00001000011110000000...',
   '.....0011111110122100.....',
   '.....0033331120333200.....',
   '....001345422304443100....',
   '....042575424414554200....',
   '....032796425513674300....',
   '....013797535633787400....',
   '...03158975478427894210...',
   '...03299974589416895300...',
   '...03399952798724897300...',
   '..0314997417988239974210..',
   '..0307886317988126874300..',
   '..0103786207887114773400..',
   '..0003755117876204551200..',
   '..0001421016575203230020..',
   '...05002300455420002040...',
   '....002422314430113200....',
   '.....0141320331051310.....',
   '.......015522104430.......',
   '.........04311240.........'
  ],
 };
 const gold=['#251520','#46201a','#693219','#914718','#b1621d','#cd8125','#e49e2b','#f7bc42','#ffda67','#fff3ad'];
 const wood=['#24151a','#432617','#59341f','#734526','#925f32','#a87340','#c18c51','#dfab67','#f3cd8a','#ffe6b2'];
 const ropes=new Map();
 function paintHemp(g,x,y,h){
  function stamp(rows,offset,count=rows.length){
   for(let j=0;j<count;j++){
    const row=rows[j],palette=rows===hemp.peg&&j<27?wood:gold;
    for(let i=0;i<row.length;i++){
     if(row[i]==='.')continue;
     const color=palette[row[i]];
     rect(g,x+i-row.length/2,y+offset+j,1,1,color);
    }
   }
  }
  stamp(hemp.peg,0);
  const end=h-hemp.tip.length;
  for(let i=hemp.peg.length;i<end;i+=hemp.strand.length)
   stamp(hemp.strand,i,Math.min(hemp.strand.length,end-i));
  const gap=end-hemp.peg.length,n=Math.max(0,Math.round(gap/104));
  for(let i=1;i<=n;i++)stamp(hemp.knot,hemp.peg.length+Math.round(gap*i/(n+1))-13);
  stamp(hemp.tip,end);
 }
 function climbingRope(g,c){
  const x=Math.round(c.x),y=Math.round(c.top)-7,h=Math.round(c.bottom)-y-1;
  let art=ropes.get(h);
  if(!art){
   if(typeof document==='undefined')return paintHemp(g,x,y,h);
   art=document.createElement('canvas');art.width=30;art.height=h;
   paintHemp(art.getContext('2d'),15,0,h);
   ropes.set(h,art);
  }
  g.drawImage(art,x-15,y);
 }
 function deck(g,b){
  const {x,y,w}=b;
  // The top edge equals the collision plane (y), not the ornament.
  rect(g,x,y,w,23,'#3d2a1b');
  rect(g,x+3,y,w-6,5,'#d6ad64');
  rect(g,x+3,y+5,w-6,12,'#9a6333');
  rect(g,x+4,y+17,w-8,4,'#614029');
  for(let k=x+17;k<x+w-10;k+=25){
   rect(g,k,y+6,2,11,'#57391f');rect(g,k+3,y+7,12,1,'#c58d47');
  }
  for(const k of [x+3,x+w-13]){
   rect(g,k,y+1,10,19,'#65666a');rect(g,k+1,y+1,3,17,'#d8b47b');
   rect(g,k+4,y+7,3,3,'#eed9a5');
  }
  rect(g,x+w/2-12,y+11,24,8,'#41352c');
  rect(g,x+w/2-9,y+12,18,4,b.type==='vertical'?'#75d5d2':'#ffd785');
 }
 function label(g,s,x,y){
  g.font='bold 14px system-ui';g.textAlign='center';g.textBaseline='middle';
  const w=g.measureText(s).width+16;
  rect(g,x-w/2,y-12,w,24,'#18352de8');rect(g,x-w/2,y-12,w,1,'#cdae71');
  g.fillStyle='#fff0b4';g.fillText(s,Math.round(x),Math.round(y));
 }
 function draw(g,map,p,view,span,lift,keys){
  if(active?.map!==map)return;
  const visible=(x,w)=>x+w>=view-30&&x<=view+span+30;
  const shown=(a,b)=>b+lift>=-40&&a+lift<=760;
  g.save();g.imageSmoothingEnabled=false;
  for(const c of active.climbs){
   if(!visible(c.x-25,50)||!shown(c.top,c.bottom))continue;
   if(c.type==='ladder')ladder(g,c);else climbingRope(g,c);
   if(c.type==='ladder'&&Math.abs(p.x-c.x)<95&&p.y>=c.top-40&&p.y<=c.bottom+30&&!active.climbing){
    // Keep the hint on the ladder shaft, below the deck when the hero steps off.
    const y=p.y<c.top+115?p.y+65:p.y-145;
    label(g,'사다리 · '+keys,c.x,y);
   }
  }
  for(const b of active.movers){
   const lo=Math.min(b.startX,b.toX),hi=Math.max(b.startX,b.toX)+b.w;
   const top=Math.min(b.startY,b.toY),bottom=Math.max(b.startY,b.toY);
   if(!visible(lo,hi-lo)||!shown(top,bottom))continue;
   if(b.type==='vertical'){
    for(const x of [b.x+8,b.x+b.w-8])rope(g,x,top-12,b.y,4);
    rect(g,b.x,top-12,b.w,8,'#493423');rect(g,b.x+4,top-12,b.w-8,2,'#b28d54');
   }else{
    // Subtle timber guide marks define the horizontal travel path.
    for(let x=b.startX+10;x<b.toX+b.w-10;x+=28)rect(g,x,b.y+15,15,2,'#b99963a0');
   }
   if(visible(b.x,b.w)&&shown(b.y,b.y+26))deck(g,b);
   if(Math.abs(p.x-(b.x+b.w/2))<b.w/2+70&&Math.abs(p.y-b.y)<100)
    label(g,b.type==='vertical'?'승강 발판':'이동 발판',b.x+b.w/2,b.y+39);
  }
  g.restore();
 }
 // Four painted rear poses per sex. Alternate the leading side at the next
 // handhold. Rows 1–12 are slot-specific overlays shaded with the field palettes.
 let rearArt;
 function prepareRear(){
  if(!rearArt&&typeof Image!=='undefined'){
   rearArt=new Image();
   rearArt.src='assets/story/ascent/climb.webp';
  }
  return rearArt;
 }
 // The climb sheet has separate alpha masks for the four moving garments.
 // Tint the original folds rather than painting over the hands or hair.
 const colors=[
  ['d1af82','613e58','534954','483934','a1a2b4'],
  ['955730','62361e','a18c78','756960','afb2c5'],
  ['805233','dfbf9b','8f7566','79625a','9b9cb2'],
  ['894727','c48438','6c789f','375644','b8b9ca']
 ].map(row=>row.map(h=>h.match(/../g).map(n=>parseInt(n,16))));
 let weaponReady=false,loadingWeapons,warriorArt,loading,sharedReady=false,loadingShared,profiles,loadingProfiles;
 function warmWardrobe(){
  if(!loadingWeapons&&window.LeafFirstJob?.weaponIcons)
   loadingWeapons=window.LeafFirstJob.weaponIcons().then(()=>{weaponReady=true},()=>{loadingWeapons=null});
  if(!loadingProfiles&&window.LeafFieldOutfit?.loadProfiles)
   loadingProfiles=window.LeafFieldOutfit.loadProfiles().then(img=>{profiles=img},()=>{loadingProfiles=null});
  if(!loadingShared&&window.LeafSharedArmor?.ready)
   loadingShared=window.LeafSharedArmor.ready.then(()=>{sharedReady=true},()=>{loadingShared=null});
  if(!loading&&window.LeafFirstJob?.basicIcons)
   loading=window.LeafFirstJob.basicIcons().then(img=>{warriorArt=img},()=>{loading=null});
 }
 function garment(g,art,frame,i,item){
  const cell=document.createElement('canvas');cell.width=80;cell.height=144;
  const c=cell.getContext('2d');
  c.drawImage(art,frame*80,(i*3+1)*144,80,144,0,0,80,144);
  const px=c.getImageData(0,0,80,144),d=px.data,rgb=item.rgb||colors[i][item.tier];
  for(let j=0;j<d.length;j+=4){
   if(!d[j+3])continue;
   const lum=(d[j]*3+d[j+1]*5+d[j+2]*2)/10;
   const light=Math.min(1,lum/(i===3||i===2?185:114));
   for(let n=0;n<3;n++)d[j+n]=rgb[n]*light+Math.max(0,lum-176)*.65;
  }
  c.putImageData(px,0,0);g.drawImage(cell,0,0);
 }
 function stamp(g,item,x,y,w,h,cut=96){
  if(item.warriorBasic){
   if(warriorArt)g.drawImage(warriorArt,item.rect[0],item.rect[1],96,cut,x,y,w,h);
  }else window.LeafSharedArmor.stamp(g,item,x,y,w,h,cut);
 }
 function backWeapon(g,item,dagger,kit,x,y){
  if(!item&&!dagger&&!kit)return;
  g.save();g.translate(x,y);
  if(item&&warriorArt&&(item.warriorBasic||weaponReady)){
   const size=item.kit==="greatsword"?63:50;
   window.LeafFirstJob.draw(g,item,-size/2,-size/2,size);
  }else if(['hoe','broom','staff','distanceStaff'].includes(kit)){
   g.rotate(.72);
   rect(g,-3,-38,6,78,'#41221c');rect(g,-2,-37,3,76,'#c58c49');
   if(kit==='hoe'){
    rect(g,-10,-35,21,6,'#332934');rect(g,5,-34,7,15,'#bcbacc');
   }else if(kit==='broom'){
    for(let i=0;i<18;i++)rect(g,-5-i/3,22+i,10+2*i/3,1,i<4?'#84292a':i%4?'#de9c49':'#97552c');
   }else{
    rect(g,-8,-40,16,16,'#c18a47');rect(g,-6,-38,12,12,kit==='staff'?'#7062c4':'#459ec3');rect(g,-4,-36,5,4,'#dbfaff');
   }
  }else if(['shortbow','longbow','crossbow'].includes(kit)){
   g.rotate(.76);
   const h=kit==='longbow'?43:30;
   g.beginPath();g.moveTo(12,-h);g.lineTo(12,h);g.strokeStyle='#f8ead0';g.lineWidth=1;g.stroke();
   g.beginPath();g.moveTo(12,-h);g.quadraticCurveTo(-26,0,12,h);
   g.strokeStyle='#36202b';g.lineWidth=7;g.stroke();g.strokeStyle='#c38540';g.lineWidth=4;g.stroke();
   rect(g,-10,-8,6,16,'#743921');
   if(kit==='crossbow'){rect(g,-20,-4,45,8,'#54291c');rect(g,-20,-3,42,3,'#bd946e')}
  }else if(kit==='orb'||kit==='spellbook'){
   if(kit==='orb'){g.beginPath();g.arc(0,0,12,0,Math.PI*2);g.fillStyle='#744bb4';g.fill();g.strokeStyle='#f7be55';g.lineWidth=3;g.stroke();rect(g,-6,-6,5,5,'#fff')}
   else{g.rotate(.3);rect(g,-12,-15,24,30,'#512838');rect(g,-10,-13,20,26,'#993947');rect(g,-7,-10,2,20,'#f8c361');rect(g,-1,-3,6,6,'#ffda80')}
  }else if(dagger||['greatsword','dualBlades','swordShield'].includes(kit)){
   const edge=dagger===3?'#de9aff':'#eee7dc',metal=dagger===3?'#7921ab':'#978688';
   function sword(){
    g.save();g.rotate(.76);
    const w=dagger?4:5,h=dagger?19:34;
    rect(g,-3,-h-1,6,15,'#321a16');rect(g,-2,-h,4,12,dagger===3?'#5a135a':'#925339');
    g.beginPath();g.moveTo(-w,10-h);g.lineTo(w,10-h);g.lineTo(w,h-4);g.lineTo(0,h+3);g.lineTo(-w,h-4);g.closePath();
    g.fillStyle=metal;g.fill();g.lineWidth=2;g.strokeStyle='#30202b';g.stroke();
    rect(g,0,11-h,w-1,2*h-15,edge);
    rect(g,-10,8-h,20,6,'#422121');rect(g,-9,9-h,18,4,dagger===2?'#e9e5ef':'#d99232');rect(g,-8,9-h,16,1,'#ffeaa8');g.restore();
   }
   sword();
   if(kit==='dualBlades'){g.scale(-1,1);sword()}
   if(kit==='swordShield'){
    g.beginPath();g.arc(5,1,16,0,Math.PI*2);g.fillStyle='#824732';g.fill();g.strokeStyle='#d3b772';g.lineWidth=3;g.stroke();
   }
  }
  g.restore();
 }
 // Back panels are built once per climbing cel. The yoke stays on the
 // shoulders while the hem lags behind the hand change.
 const mantleTones=[
  '241b19 392b20 59482d 796542 9a8357 c0a371 9a7740',
  '281527 511c30 782637 a5383f d35045 f57956 eeb453',
  '16162d 19284e 284273 43649a 658cc0 99bbe0 dbe5ed',
  '181b1b 242b24 364335 475d42 647958 91a176 b88b4c',
  '281522 491628 702134 98303a c84343 eb6452 f3d496',
  '1d1126 341530 571c40 81284c a7395c d96272 e5a950',
  '2d1425 551324 821928 b72832 df4141 ff6854 ffc452'
 ].map(line=>line.split(' ').map(c=>'#'+c));
 function rearMantle(g,item,x,y,k){
  const n=item.warriorBasic?item.tier:item.set==='vampire'?5:6;
  const p=mantleTones[n],length=[54,55,57,54,58,60,59][n];
  const drift=[-1,2,4,2][k],lift=[0,1,3,1][k];
  g.save();g.translate(x,y-20);
  for(let j=0;j<=length;j++){
   const t=j/length,mid=Math.round(drift*t*t);
   const w=Math.round(15+14*t+Math.min(0,j-4)+Math.sin(t*6)*1.2);
   for(let i=-w;i<=w;i++){
    const u=i/w,a=Math.abs(u),fold=Math.cos(u*12+.45*Math.sin(4*t)+.15*k);
    const scallop=n===0?(i*13+301)%7+Math.round(3*Math.sin(i*.8)):
     n===5?Math.round(9*Math.abs(Math.sin(u*6.28))):Math.round(2+fold*1.8+2*a);
    const h=length-j-scallop-lift-Math.round(u*drift*.65);
    if(h<0)continue;
    let v=3+Math.round(1.28*fold-.6*a-.32*u+.3*Math.sin(t*8));
    if(j<10-6*a)v=1;
    if(n!==0&&(w-Math.abs(i)===2||h===3||n===6&&h===5))v=6;
    if(n===1&&h<5)v=i%3?6:1;
    if(n===2&&h===6+Math.round(1.6*Math.cos(i*.75)))v=6;
    if(n===4&&Math.abs(i)===1)v=6;
    if(n===6&&h===9&&i%6===0)v=6;
    if(n===0&&h<5&&i%5===0)continue;
    if(j===0||Math.abs(i)===w||h===0)v=0;
    rect(g,mid+i,j,1,1,p[v]);
   }
  }
  for(let i=-16;i<=16;i++){
   const a=Math.abs(i),v=Math.round(6-a*.34);
   if(n===2){
    const h=6+(a*7%5);
    rect(g,i,v-2,1,h+2,'#493749');rect(g,i,v-1,1,h,'#bba9ac');
    rect(g,i,v-1,1,h-2,'#eee2ce');rect(g,i,v,1,2,'#fffbed');
   }else{
    rect(g,i,v,1,7,p[0]);rect(g,i,v+1,1,4,p[3]);rect(g,i,v+2,1,1,p[5]);
    rect(g,i,v+5,1,1,n?p[6]:p[2]);
   }
  }
  g.restore();
 }
 const climbingGloves={handWrap:[229,207,167],leatherFist:[151,81,44],ironFist:[149,162,187]};
 // Row 13 includes a few shirt and raised-knee pixels below the hair.
 // Trace the tips in the four source poses, before the stride is mirrored.
 const hairHem=[
  [22,77,27,78,30,76,32,81,39,83,42,85,45,85,48,80,53,79,59,77],
  [24,74,29,77,34,78,40,80,42,82,46,82,49,77,54,76,60,75],
  [19,75,26,77,30,80,35,82,42,82,46,79,50,79,48,75,54,75],
  [21,73,26,74,30,76,35,78,40,77,45,76,49,74,54,72]
 ];
 function rearCel(mask,female,phase,items,kit){
  if(items){
   items={...items};
   for(const [slot,it] of Object.entries(items))if(it?.starter){
    mask|=(1<<(it.index%7))|(1<<it.index);
    delete items[slot];
   }
  }
  const k=phase&3;
  const canvas=document.createElement('canvas');canvas.width=112;canvas.height=168;
  const g=canvas.getContext('2d'),art=prepareRear();
  g.imageSmoothingEnabled=false;
  g.translate(16,24);
  if(phase>=4){g.translate(80,0);g.scale(-1,1)}
  const tier=bit=>!(mask&bit)?0:mask&(bit<<14)?3:mask&(bit<<7)?2:1;
  const hat=tier(2),cape=tier(64),hand=tier(16);
  const frame=k+(female?4:0);
  const gear=items||{},backX=[40,41,37,36][k],backY=[72,71,74,72][k];
  const gauntlet=Object.hasOwn(climbingGloves,kit)?{rgb:climbingGloves[kit]}:gear.gloves;
  const layer=row=>g.drawImage(art,frame*80,row*144,80,144,0,0,80,144);
  const hx=(female?[40,41,33,34]:[40,39,34,35])[k],hy=[24,22,26,23][k];
  const accessory=(i,x,y,w,h,dw=w,dh=h)=>g.drawImage(art,i*80,2016,w,h,x,y,dw,dh);
  if(k>=2){
   // The far arm passes behind the head. A closed fist stays on the rope axis.
   const top=k===2?1:9;
   const grip=[
    ['45202a','874031','cb7447','f1aa72','ffd599'],
    ['512f24','926339','cd965f','ebce9d','fff2c5'],
    ['291825','552623','884129','b86a32','ffc263'],
    ['3c1b25','723524','b75524','ee9834','ffdd84']
   ][hand].map(c=>'#'+c);
   if(gauntlet){
    const tone=gauntlet.rgb||colors[2][gauntlet.tier];
    for(let i=1;i<=4;i++)grip[i]='rgb('+tone.map(n=>Math.min(255,Math.round(n*(i+1)*.32))).join(',')+')';
   }
   const length=(k===2?40:34)-top-8;
   for(let j=0;j<length;j++){
    const cx=40+Math.round((k===2?10:12)*j/length);
    const w=j>length-3?3:4;
    for(let x=-w;x<=w;x++)rect(g,cx+x,top+8+j,1,1,['#401e21','#853d2a','#d47948','#ef9d66','#ffca89'][Math.abs(x)===w?0:x<=-w+1?1:x>=w-2?2:x<0?4:3]);
   }
   const fist=['...000000...','..04342430..','.0344344340.','043432342430','043333333320','032332222220','023244432120','.0123432210.','..01222210..','..01111110..','...000000...'];
   fist.forEach((line,y)=>[...line].forEach((c,x)=>{if(c!=='.')rect(g,34+x,top+y,1,1,grip[c])}));
  }
  layer(0);
  for(const [i,bit] of [8,32,16,4].entries()){
   const style=tier(bit);
   const item=i===2?gauntlet:gear[['pants','boots','gloves','shirt'][i]];
   if(item)garment(g,art,frame,i,item);
   else if(style)layer(i*3+style);
  }
  if(gear.cape){
   rearMantle(g,gear.cape,backX,backY,k);
  }else if(cape){
   accessory(cape+2,[15,16,12,11][k],[53,53,55,53][k],50,47);
  }
  if(female&&(gear.cape||cape)){
   const hem=hairHem[k];
   g.save();g.beginPath();g.moveTo(0,0);g.lineTo(0,hem[1]);
   for(let i=0;i<hem.length;i+=2)g.lineTo(hem[i],hem[i+1]);
   g.lineTo(80,hem[hem.length-1]);g.lineTo(80,0);g.closePath();g.clip();
   layer(13);g.restore();
  }
  g.save();
  if(phase>=4){g.translate(backX*2,0);g.scale(-1,1)}
  backWeapon(g,gear.weapon,tier(1),kit,backX,backY+4);
  g.restore();
  if(gear.hat||hat){
   // Pivot at the skull, not the visible tip of the feather or horns.
   // Mirror the body only: the feather stays on the same side in both strides.
   const h=gear.hat;
   const [size,dy]=h?.warriorBasic?[[.72,4],[.74,3],[.73,1],[.73,0],[.72,0]][h.tier]:
    !h?[[.82,0],[.80,0],[.77,0]][hat-1]:
    h.set==='rabbit'?[.74,0]:h.set==='rage'?[.77,2]:[.72,0];
   const scale=size*(female ? .94 : 1);
   g.save();g.translate(hx,hy+9+dy);g.scale(phase>=4?-scale:scale,scale);
   if(h&&!window.LeafFieldOutfit?.rearHat?.(g,h,0,0)){
    const basic=h.warriorBasic;
    const w=basic?[53,55,63,63,53][h.tier]:53;
    const height=basic?[30,31,35,31,40][h.tier]:h.set==='rabbit'||h.set==='fairy'?47:32;
    const cut=basic?[54,57,65,49,60][h.tier]:86;
    stamp(g,h,-w/2,11-height,w,height,cut);
   }else if(!h){
    if(hat===1)accessory(0,-28,-13,65,30,57,28);
    if(hat===2)accessory(1,-29,-15,65,33,59,31);
    if(hat===3)accessory(2,-23,-24,51,41,47,38);
   }
   g.restore();
  }
  return canvas;
 }
 function climber(g,map,p,frame){
  if(climbing(map)?.type!=='rope'||!frame||!prepareRear()?.naturalWidth)return false;
  const mask=frame.mask||0,female=frame.sex==='female',items=frame.items||null,kit=frame.kit;
  if(items&&(!weaponReady||!warriorArt||!sharedReady||!profiles))warmWardrobe();
  if(active.look!==mask||active.female!==female||active.items!==items||active.kit!==kit||active.weaponReady!==weaponReady||active.atlas!==warriorArt||active.sharedReady!==sharedReady||active.profiles!==profiles){
   Object.assign(active,{look:mask,female,items,kit,atlas:warriorArt,weaponReady,sharedReady,profiles,cels:[]});
  }
  const phase=Math.round((active.startY-p.y)/10)&7;
  const cel=active.cels[phase]??(active.cels[phase]=rearCel(mask,female,phase,items,kit));
  g.save();g.imageSmoothingEnabled=false;
  g.translate(Math.round(p.x),Math.round(p.y));
  g.drawImage(cel,-56,-162);
  g.restore();return true;
 }
 function minimap(g,map,xPos,yPos){
  if(active?.map!==map)return;
  g.save();
  for(const c of active.climbs){
   g.fillStyle=c.type==='ladder'?'#d4a869':'#ccb082';
   g.fillRect(xPos(c.x)-.7,yPos(c.top),1.4,Math.max(2,yPos(c.bottom)-yPos(c.top)));
  }
  for(const b of active.movers){
   g.fillStyle='#71d8d1';
   g.fillRect(xPos(b.x),yPos(b.y),Math.max(2,xPos(b.x+b.w)-xPos(b.x)),2);
  }
  g.restore();
 }
 return Object.freeze({install,enter,surfaces,advance,attach,jumpOff,stepClimb,detach,climbing,climber,landed,draw,minimap});
})();
