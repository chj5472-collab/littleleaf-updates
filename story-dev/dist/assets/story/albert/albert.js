/* Little Leaf | 돌아오지 않는 아버지. Independent cutscene / battle visuals. Time in seconds. */
(function(root){
'use strict';
const files=['father','vampire','son','walk','story','boss'];
const ms=(seq,step=120,loop=false)=>({seq,step,loop,seconds:seq.length*step/1000});
const stride=(a,step=145,s='walk')=>ms([0,1,2,3].map(i=>s+':'+(a+i)),step,true);
const rest=(i=0)=>ms([i],1800,true);
const clips={
 father:{idle:rest(),smile:ms([0,1,1,1,1,0],260),walk:stride(0),tie:ms([0,4,2,2,2,4,0],320),inspect:rest(4),lantern:rest(3),lanternWalk:stride(8,160,'story'),pat:ms([0,'story:13','story:12','story:12','story:12','story:13',0],290),bite:ms([3,7,7,7,8],210),fallen:rest(8)},
 son:{idle:rest(),walk:stride(0,145,'story'),run:stride(12,105),wave:ms([0,1,1,1,1,0],220),tie:ms([4,2,2,2,4],390),scratch:ms([0,3,3,3,0],310),rope:rest(4),reach:ms([0,5,5,5],220),kneel:rest(6),harvest:rest(8)},
 vampire:{idle:rest(),walk:stride(4,166),run:stride(8,96),tie:ms([0,1,1,1,1,0],340),sack:rest(2),carry:stride(4,160,'story'),lift:ms([1,1,2,2],240),water:rest(7),fill:ms([7,7,7,7,7,7,7,7],240),lookBack:ms([0,8,8,8,0],320),pain:ms([0,3,3,3,3],265),kneel:ms([3,5,5,5],235),rest:rest(5),pat:ms([5,'story:15','story:14',6,6,6,'story:14','story:15'],360),farewell:ms(['story:15',6,6,6,6,6,6,6],500)},
 boss:{idle:rest(),appear:ms([4,4,4,7,6,6,0],140),claw:ms([0,1,1,1,2,2,0,1,3,3,3,0],100),bats:ms([0,4,4,4,4,4,4,4,4,5,5,2,2,3,0],120),drain:ms([0,4,1,6,6,6,6,6,6,6,6,6,6,1,0],200),humanity:ms([0,7,7,7,7,7,7,7,7,0],300),hit:ms([0,7,0],90),collapse:ms([7,7,8,8,8,8],190),down:rest(8)}
};
const impacts={claw:[.4,.8],bats:[1.32],drain:[.8,1.2,1.6,2,2.4],humanity:[]};
const sin=Math.sin,cos=Math.cos,pi=Math.PI,unit=x=>Math.min(1,Math.max(0,x)),rand=i=>Math.abs(sin(i*478.3+29)*4619)%1;
function pose(role,action,seconds){
 const c=clips[role][action],t=Math.max(0,seconds),a=c.loop?t%c.seconds:Math.min(c.seconds-.00001,t);
 const token=c.seq[Math.min(c.seq.length-1,Math.floor(a*1000/c.step))], [sheet,num]=typeof token==='string'?token.split(':'):[role,token];
 const wave=sin(2*pi*a/c.seconds);
 let dx=0,dy=0,fade=1,lean=0,squash=0;
 if(c.loop&&c.seq.length===1)squash=(role==='boss'?4:2)*(.5-.5*cos(2*pi*a/c.seconds));
 if(action==='tie'&&[1,2].includes(num))lean=.045*sin(a*14);
 if(action==='fill')lean=.21*sin(pi*a/c.seconds);
 if(action==='wave'&&num===1)lean=.035*sin(14*a);
 if(action==='pat')lean=.025*sin(11*a);
 if(['pain','humanity','hit','bite'].includes(action)){dx=2*sin(62*a)*sin(pi*a/c.seconds);lean=.028*sin(25*a)}
 if(action==='farewell')fade=unit((4-a)/2.25);
 if(action==='claw')dx=a<.4?-10*sin(a*7.85):a<.6?24:a<.8?0:22*unit((1.2-a)/.25);
 if(action==='bats'){fade=1-unit((a-.24)/.23)+unit((a-.99)/.16);dy=-24*unit((a-1)/.12)*unit((1.36-a)/.24)}
 if(action==='drain')dy=-8*Math.pow(sin(pi*a/3),2);
 if(action==='appear')fade=unit(a*3);
 return {sheet,num:Number(num),dx,dy,fade,lean,squash};
}
function sprite(g,art,role,action,t,x,y,dir=1){
 const p=pose(role,action,t),s=p.sheet==='boss'?288:176,n=['walk','story'].includes(p.sheet)?4:3;
 g.save();g.translate(Math.round(x+p.dx*dir),Math.round(y+p.dy));g.scale(dir,1);g.rotate(p.lean);g.globalAlpha*=p.fade;g.imageSmoothingEnabled=false;
 g.drawImage(art[p.sheet],p.num%n*s,Math.floor(p.num/n)*s,s,s,-s/2,12-s+Math.round(p.squash),s,s-Math.round(p.squash));g.restore();
}
function fx(g,action,t,x,y,dir=1,targetX=x+dir*145,back=false){
 g.save();g.translate(x,y);g.scale(dir,1);let aim=(targetX-x)*dir;
 function pixel(x,y,s,c){g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),s,s)}
 function path(points,c,w){g.beginPath();for(const [x,y]of points)g.lineTo(Math.round(x),Math.round(y));g.strokeStyle=c;g.lineWidth=w;g.stroke()}
 function spark(x,y,r,c){pixel(x-1,y-1,3,c);for(let i=2;i<r;i++){pixel(x,y-i,1,c);pixel(x,y+i,1,c);if(i<r*.68){pixel(x-i,y,1,c);pixel(x+i,y,1,c)}}}
 function bat(x,y,i){
  let flap=Math.round(sin(t*31+i)*8),s=.58+rand(i)*.9;
  g.save();g.translate(Math.round(x),Math.round(y));g.scale(s,s);
  for(let j=0;j<2;j++){
   g.scale(-1,1);g.beginPath();g.moveTo(0,-2);g.lineTo(5,flap-4);g.lineTo(14,flap-5);g.lineTo(10,flap+1);g.lineTo(8,flap);g.lineTo(5,4);g.lineTo(3,2);g.lineTo(0,6);g.fillStyle='#200e2c';g.fill();path([[0,-2],[5,flap-4],[14,flap-5]],'#7e2356',2)
  }pixel(-1,-2,2,'#fc4851');g.restore()
 }
 if(action==='claw'&&!back){
  for(const [j,at] of impacts.claw.entries()){
   let u=(t-at+.045)/.325;if(u<0||u>=1)continue;
   g.globalAlpha=unit((1-u)*2);
   for(let i=-1;i<=1;i++){
    let pts=[];for(let k=0;k<=30;k++){let a=unit(u*2.2-.83+k/34);pts.push([65+132*a+10*sin(pi*a),-55+i*14+(j?-1:1)*(-72+118*a*a)])}
    for(let [c,w] of [['#761233',10],['#ff334e',6],['#fff1cc',2]])path(pts,c,w)
   }
   for(let i=0;i<20;i++)spark(149+cos(i*7)*u*61,-68+sin(i*7)*u*73,3,'#ffc794')
  }
 }
 if(action==='bats'||action==='appear'){
  let u=action==='bats'?unit((t-.17)/1.37):unit(t/.9);
  g.globalAlpha=sin(pi*u);
  for(let i=back?1:0;i<38;i+=2){
   let a=i*3.77+u*6.28,r=(20+rand(i)*115)*sin(pi*u);
   bat(cos(a)*r+(action==='bats'?aim*.72*sin(pi*u):0),-85+sin(a)*r*.64,i)
  }
  if(!back&&action==='bats'&&t>=1.32&&t<1.61){g.globalAlpha=1-(t-1.32)/.29;for(let i=0;i<14;i++)path([[130,-60],[130+sin(i*3.9)*62,-60+cos(i*3.9)*58]],i%2?'#df2a60':'#ffd5a6',2)}
 }
 if(action==='drain'&&t<3){
  const u=unit(t/.62)*unit((3-t)/.4);
  if(back){
   g.globalAlpha=u;g.fillStyle='#a508395c';g.beginPath();g.ellipse(aim,0,103,17,0,0,2*pi);g.fill();
   for(let r of [103,84,60+12*sin(15*t)]){g.beginPath();g.ellipse(aim,0,r,17*r/103,0,0,2*pi);g.strokeStyle=r===103?'#ff345a':'#ff9780';g.lineWidth=2;g.stroke()}
   for(let i=0;i<16;i++)spark(aim+94*cos(i*pi/8+t),15*sin(i*pi/8+t),4,'#ffbd91')
  }else if(t>.6){
   g.globalAlpha=u;
   for(let i=0;i<39;i++){let f=(t*1.35+rand(i))%1,h=aim+85*sin(i*11);
    let pt=a=>[h*(1-a)+24*a,-3-112*a-42*sin(a*pi)*cos(i)];path([pt(f),pt(Math.max(0,f-.09))],'#b10d38',3);spark(...pt(f),4,'#ff796b')}
  }
 }
 if(action==='humanity'&&t<3&&!back){
  for(let j of [.3,1.34,2.38]){let u=(t-j)/.61;if(u>=0&&u<1){g.globalAlpha=1-u;g.beginPath();g.arc(0,-92,9+65*u,0,pi*2);g.strokeStyle='#ffdfa0';g.lineWidth=3;g.stroke()}}
  g.globalAlpha=sin(pi*t/3);for(let i=0;i<24;i++)spark(67*sin(21*i)+7*sin(i+t*3),-((t*53+191*rand(i))%176),2+Math.floor(rand(i)*4),'#ffe399')
 }
 if(action==='fill'&&!back&&t>.38&&t<1.68){for(let i=0;i<26;i++){const a=(t*2.2+rand(i))%1;pixel(-15+12*sin(16*i)*a,-21+a*a*23,2,i%2?'#b1f5ff':'#559cbb')}} 
 if(action==='farewell'&&!back&&t>1.3&&t<4){g.globalAlpha=sin(pi*(t-1.3)/2.7);for(let i=0;i<110;i++)spark(39*sin(i*4)+19*(t-2),-((t*58+157*rand(i))%166),2+i%4,'#fff2a1')}
 g.restore();
}
function draw(g,art,role,action,t,x,y,dir=1,targetX){
 fx(g,action,t,x,y,dir,targetX,true);sprite(g,art,role,action,t,x,y,dir);fx(g,action,t,x,y,dir,targetX,false)
}
async function load(base='assets/story/albert/'){
 const art={};await Promise.all(files.map(async k=>{const img=new Image();img.src=base+k+'.webp';await img.decode();art[k]=img}));return art
}
function sound(action,volume=.72,base='assets/story/albert/'){
 if(!impacts[action])return;
 const a=new Audio(base+action+'.ogg');a.volume=unit(volume);a.play().catch(()=>{});return a;
}
root.LeafAlbert={clips,files,impacts,pose,draw,sprite,fx,load,sound};
})(globalThis);
