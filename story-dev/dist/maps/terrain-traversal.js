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
   if(c.type==='ladder'&&Math.abs(p.x-c.x)<95&&p.y>=c.top-40&&p.y<=c.bottom+30&&!active.climbing)
    label(g,'사다리 · '+keys,c.x,clamp(p.y-145,c.top-30,c.bottom-30));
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
 // Four rear-view cels per equipped look. Distance drives the pose, so pausing
 // holds the current grip and descent traverses the same contacts in reverse.
 function rearCel(mask,female,k){
  const canvas=document.createElement('canvas');canvas.width=76;canvas.height=104;
  const g=canvas.getContext('2d'),ink='#311b20';
  g.translate(38,0);g.lineJoin=g.lineCap='round';
  const tier=bit=>!(mask&bit)?0:mask&(bit<<14)?3:mask&(bit<<7)?2:1;
  const hat=tier(2),cloak=tier(64);
  const shirt=['#877039','#efd2a0','#94502b','#39865b'][tier(4)];
  const trouser=['#66413a','#994f2b','#583528','#8b522d'][tier(8)];
  const boot=['#824025','#a4552c','#593022','#ad3533'][tier(32)];
  const hand=['#efac75','#ffdda8','#8b4526','#336b4d'][tier(16)];
  const weight=[-1,0,1,0][k],shift=weight*2,rise=weight?0:-2;
  function shape(fill,pts,width=0){
   g.beginPath();g.moveTo(pts[0],pts[1]);
   for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
   g.closePath();g.fillStyle=fill;g.fill();
   if(width){g.strokeStyle=ink;g.lineWidth=width;g.stroke()}
  }
  function oval(x,y,w,h,fill,border=0){
   g.beginPath();g.ellipse(x,y,w,h,0,0,Math.PI*2);g.fillStyle=fill;g.fill();
   if(border){g.strokeStyle=ink;g.lineWidth=border;g.stroke()}
  }
  function stroke(a,b,c,w){
   g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function joint(a,b,c,w){
   stroke(a,b,ink,w+3);stroke(a,b,c,w);
   stroke([a[0]-2,a[1]-1],[b[0]-2,b[1]-1],'#ffdd9170',2);
  }
  for(const side of [-1,1]){
   const reach=weight*side,release=(!weight&&side===(k===1?1:-1));
   const palm=[side*(release?12:4),reach===1?7:reach===-1?32:release?11:18];
   const elbow=[side*(reach===1?21:release?27:24),reach===1?25:release?32:43];
   joint([shift+side*10,49+rise],elbow,shirt,11);
   joint(elbow,palm,'#db905c',8);
   oval(...elbow,6,5,'#ffe6b9',1.5);
   oval(...palm,6,5,hand,1.8);
   stroke([palm[0]-3,palm[1]-2],[palm[0]+2,palm[1]-2],'#ffe4b1',1.5);
   const lift=reach===-1?13:reach===1?0:release?4:9;
   const hip=[shift+side*6,66+rise],knee=[side*(12+lift*.52),78-lift],heel=[side*(6+(lift>10?3:0)),91-lift];
   joint(hip,knee,trouser,12);joint(knee,heel,trouser,9);
   g.save();g.translate(...heel);g.rotate(side*(.18+lift*.016));
   shape(boot,[-6,-8,6,-8,7,2,5,6,-5,6,-6,2],1.8);
   shape('#462522',[-6,2,6,2,5,6,-5,6],1);
   stroke([-5,-6],[5,-6],'#fac479',2);stroke([-3,4],[2,4],'#936345',1.5);g.restore();
  }
  g.translate(shift,rise);
  shape(shirt,[-13,42,13,42,10,58,13,68,0,70,-13,68,-10,58],2);
  shape('#79422b',[-11,59,11,59,11,64,-11,64],1.5);
  stroke([-8,50],[-6,57],'#fff3c088',2);
  if(cloak){
   const [dark,base,lit,trim]=[null,['#814328','#c58948','#f5c57d','#ffe6a9'],['#29331d','#526132','#91a24e','#ffca59'],['#13255d','#2954ac','#608fef','#a6edff']][cloak];
   const sway=[2,5,-2,-5][k];
   shape(dark,[-12,42,12,42,19+sway,75,8+sway,73,sway,78,-9+sway,73,-19+sway,75],2);
   shape(base,[-10,44,10,44,16+sway,72,7+sway,70,sway,75,-8+sway,70,-16+sway,72]);
   for(const side of [-1,1]){
    shape(lit,[side*6,46,side*12+sway,69,side*7+sway,67]);
    stroke([side*14+sway,70],[side*8+sway,69],trim,1.5);
   }
   shape(trim,[0,51,3,56,0,62,-3,56]);oval(0,56,1,2,base);
  }
  // Layered hair covers the nape. Long hair trails the direction of the pull.
  if(female){
   shape('#773527',[-15,31,15,31,16,53,20-shift,62,8,59,3,65,-5,61,-15,64,-17,53],2);
   for(const i of [-12,-6,1,8,13])stroke([i,42],[i-shift,57-Math.abs(i)%4],'#bd6440',2);
  }
  shape('#76331f',[-17,25,-11,17,-3,16,-5,12,5,15,9,12,9,17,17,23,17,35,20,39,13,40,11,46,7,43,2,48,-3,45,-9,48,-11,43,-18,44,-16,39,-20,36,-16,34],2);
  oval(-1,29,15,12,'#a64c2c');
  for(const i of [-13,-7,0,7,13]){
   const y=32-(i%3);
   shape('#8a3926',[i-4,y,i+3,y-3,i+3,y+6,i-2,y+10,i,y+4]);
   stroke([i-2,y-4],[i+1,y-6],'#e88751',1.7);
  }
  if(hat===3){
   oval(0,26,21,12,'#72a526',2);oval(-3,23,16,8,'#acd640');
   oval(-11,22,4,2,'#eff994');stroke([0,16],[2,10],'#456b1a',3);
   shape('#90cf32',[1,13,-8,12,-12,6,-4,6,2,10,8,4,15,5,11,11],1.5);
  }else if(hat){
   const leather=hat===2;
   oval(0,31,26,7,leather?'#64331d':'#d88b3a',2);
   oval(0,29,24,6,leather?'#854a27':'#f0b85d');
   oval(0,24,16,11,leather?'#6a321d':'#efb554',2);
   for(let j=0;j<3;j++)for(let i=-11+j%2*2;i<=11;i+=4)
    stroke([i,19+j*3],[i+2,20+j*3],leather?'#ab6134':'#ffdf86',1.6);
   shape('#813720',[-16,25,-6,28,6,28,16,25,16,30,6,33,-6,33,-16,30],1);
   if(leather)shape('#ec8e38',[12,25,18,13,25,10,23,17,18,21,21,21],1.5);
   for(let i=-22;i<=22;i+=4)stroke([i,32],[i+1,34],leather?'#d08744':'#ffe3a1',1);
  }
  return canvas;
 }
 function climber(g,map,p,frame){
  if(climbing(map)?.type!=='rope'||!frame)return false;
  const mask=frame.mask||0,female=frame.sex==='female';
  if(active.look!==mask||active.female!==female){
   active.look=mask;active.female=female;active.cels=[];
  }
  const k=Math.round((active.startY-p.y)/18)&3;
  const cel=active.cels[k]??(active.cels[k]=rearCel(mask,female,k));
  g.save();g.imageSmoothingEnabled=false;
  g.drawImage(cel,Math.round(p.x)-46,Math.round(p.y)-119,92,126);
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
