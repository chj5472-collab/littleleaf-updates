'use strict';
// The live world and shards share a 1440 x 810 design canvas. No prerecorded battle footage.
const zeroImpactFX=(()=>{
const canvas=(w,h)=>{const el=document.createElement('canvas');el.width=w;el.height=h;return el};
const {sin,cos,PI,abs,min,max,pow,floor,sqrt,hypot}=Math,T=PI*2,W=1440,H=810,F=607;
const R=n=>{let z=sin(n*72.84+22.52)*42757.18;return z-floor(z)},sat=n=>max(0,min(1,n)),sm=n=>(n=sat(n),n*n*(3-2*n)),ramp=(t,a,b)=>sm((t-a)/(b-a)),mix=(a,b,t)=>a+(b-a)*t;

let srcDX=0,srcDY=0,c,art={},sex=0,scene,hold,ready=false;
let ice='#9fffff',blue='#15bfff',snow='#f6ffff',gold='#ffc25e',ink='#040b15';
const save=()=>c.save(),restore=()=>c.restore(),alpha=v=>c.globalAlpha*=sat(v),fill=(col,x=0,y=0,w=W,h=H)=>{c.fillStyle=col;c.fillRect(x,y,w,h)},poly=(pts,col,line,w=1)=>{c.beginPath();for(let [x,y] of pts)c.lineTo(x,y);if(col){c.closePath();c.fillStyle=col;c.fill()}if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}};
const glowmaps={};
function glow(x,y,r,color,a=1,ry=r){
 if(r<=0||ry<=0||a<=0)return;
 if(!glowmaps[color]){let m=canvas(256,256),mc=m.getContext('2d'),g=mc.createRadialGradient(128,128,0,128,128,128);for(let [p,o] of [[0,'ff'],[.12,'ca'],[.34,'66'],[.64,'1f'],[1,'00']])g.addColorStop(p,color+o);mc.fillStyle=g;mc.fillRect(0,0,256,256);glowmaps[color]=m}
 save();alpha(a);c.drawImage(glowmaps[color],x-r,y-ry,2*r,2*ry);restore()
}
function slash(x,y,a,l,w,col){let dx=cos(a),dy=sin(a);poly([[x-dx*l,y-dy*l],[x-dy*w,y+dx*w],[x+dx*l*.19,y+dy*l*.19],[x+dy*w,y-dx*w]],col)}
function star(x,y,r,col){glow(x,y,r,col,.8);for(let j=0;j<4;j++)slash(x,y,j*PI/2,r*(j%2?.61:1),r*.054,snow)}
function arc(x,y,r,a,len,w,col,flat=1,twist=0){
 let pts=[];for(let i=0;i<=48;i++){let u=i<=24?i/24:2-i/24,b=a+u*len,q=r+twist*u+(i<=24?1:-1)*w*pow(max(0,sin(PI*u)),.8);pts.push([x+q*cos(b),y+q*sin(b)*flat])}poly(pts,col)
}
function bolt(x,y,X,Y,n,d,sz,color){
 let dx=X-x,dy=Y-y,L=hypot(dx,dy)||1,q=[[x,y]];
 for(let j=1;j<17;j++){let v=j/17,s=(R(n+j)-.5)*d*sin(v*PI);q.push([x+dx*v+s*dy/L,y+dy*v-s*dx/L])}
 q.push([X,Y]);poly(q,null,color+'50',sz*4);poly(q,null,color,sz*1.7);poly(q,null,snow,sz*.6)
}
function rock(x,y,r,a,hue){save();c.translate(x,y);c.rotate(a);let p=[[-r,-.1*r],[-r*.5,-.8*r],[r*.8,-.42*r],[r,.3*r],[0,.77*r]];poly(p,'#10121c',hue,max(.5,r*.04));poly([p[0],p[1],p[2],[0,0]],'#524457');poly([p[0],p[1],p[2]],hue);restore()}
function mist(x,y,r,t,n,col){
 for(let i=0;i<11;i++){let a=n+i*2.4+t*.9,d=r*(.2+.7*R(n+i));glow(x+d*cos(a),y+d*.65*sin(a),r*(.34+R(i+n)*.58),col,.42)}
}

function cut(t){
 if(!art.art?.naturalWidth)return;let u=(t-.48)/.98;if(u<=0||u>=1)return;
 let k=ramp(u,0,.14)*ramp(u,1,.82),h=k*314;
 save();fill('#00000088');let q=[[0,448-h],[W,360-h],[W,360+h],[0,448+h]];
 poly(q,'#02050e');c.clip();let w=1450+u*170;let sy=sex?632:3;
 c.drawImage(art.art,3,sy,1247,615,720-w*.5-80+94*k,405-w*.246,w,w*.493);
 for(let i=0;i<120;i++){
 let x=((R(i)*2+u*3)*W)%(W+400)-100,y=R(i+500)*H;
 if(y>240&&y<480&&i%7)continue;
 slash(x,y,-.11,30+R(i-8)*400,R(i+42)*2,i%3?'#c5f7ff80':gold)
 }
 glow(1190,274,185,ice,.36,4);
 restore();for(let s of [-1,1]){poly([[0,448+s*h],[1440,360+s*h]],null,s<0?ice:gold,3);glow(1350*(s<0?u:1-u),405+s*h,320,ice,.95,10)}
 if(u<.13||u>.88){save();alpha((1-k)*.7);fill(ice);restore()}
}

function pose(t){
 if(t<.29)return 0;if(t<.51)return 1;if(t<1.39)return 2;if(t<1.65)return 3;if(t<1.94)return 4;if(t<3.065)return 5;if(t<3.16)return 6;if(t<3.195)return 7;if(t<4.98)return 8;if(t<5.24)return 9;if(t<5.49)return 10;if(t<5.94)return 11;if(t<6.19)return 1;return 0
}
function hero(t,x,k){
 let unit=1.06,b=[418,418,418,416,416,416,414,415][k]||284;
 if(sex&&k<8)b=[418,418,418,415,415,415,411,411][k];
 save();glow(x,F-2,128,'#040511',.85,19);c.translate(x,F);
 if(!art.stance?.naturalWidth||!art.punch?.naturalWidth){restore();return}
 if(k<8){
 let cx=sex&&k>2&&k<=5?270:256;
 c.drawImage(art.stance,k%3*512,floor(k/3)*512,512,512,-cx*unit,-b*unit,512*unit,512*unit)
 }else{
 let f=[3,2,6,7][k-8],u=1.06;
 c.drawImage(art.punch,f%4*320,floor(f/4)*320,320,320,-160*u,-284*u,320*u,320*u)
 }restore()
}
function charge(t,x,y){
 let u=ramp(t,1.25,3.02),fade=ramp(t,3.2,3.04),force=u*fade,spin=t*5+u*4;
 if(!force)return;
 save();alpha(fade);glow(x,y,210+70*u,'#0276ff',u*.57);
 for(let i=0;i<168;i++){
 let v=(t*(.42+R(i+39)*1.43)+R(i))%1,a=R(i+204)*T+v*v*2,r=(1-v)**2*(155+R(i+684)*640)+21;
 let X=x+r*cos(a),Y=y+r*sin(a)*.72;
 if(Y>F+2)continue;
 save();alpha(sin(PI*v)*u);slash(X,Y,a+PI-.4,8+r*.22,R(i)*2.2+.25,i%4?ice:gold);restore()
 }
 for(let i=0;i<26;i++){
 let q=i%2?1:-1,r=34+R(i+64)*(232-u*138),a=spin*q*(.6+R(i)*.63)+i*2.4;
 save();alpha(u*(.45+R(i)*.55));arc(x,y,r,a,q*(.7+R(i+2)*2.6),.65+R(i+3)*3.5,i%5===0?gold:i%2?ice:blue,.66,-r*.65);restore()
 }
 if(u>.33)for(let i=0;i<6;i++){let a=i*1.03+t*2,d=64+R(i+floor(t*24))*146;bolt(x,y,x+d*cos(a),y+d*.55*sin(a),i*33+floor(t*24)*231,53,1.45,blue)}
 glow(x,y,95,ice,u);glow(x,y,380,blue,u,7);star(x,y,28+37*u+6*sin(t*40),snow);
 restore()
}
const X=608,Y=469,cracks=[],pieces=[];
function makeGlass(){
 let rays=26,rows=[0,29,76,160,295,475,747,1230,1710],grid=rows.map((d,i)=>Array.from({length:rays},(_,j)=>{
 let a=(j+.45*R(123+j)+.41*(R(i*412+j)-.5))*T/rays,r=d*(.78+.4*R(1246+i*111+j));return [X+cos(a)*r,Y+sin(a)*r]
 }));
 for(let l=0;l<rows.length-1;l++)for(let j=0;j<rays;j++){
 let a=grid[l][j],b=grid[l+1][j],d=grid[l][(j+1)%rays],e=grid[l+1][(j+1)%rays];
 for(let p of (l?[[a,b,e],[a,e,d]]:[[a,b,e]])){
 let x=(p[0][0]+p[1][0]+p[2][0])/3,y=(p[0][1]+p[1][1]+p[2][1])/3,n=pieces.length;
 pieces.push({x,y,p,n,a:Math.atan2(y-Y,x-X),r:hypot(y-Y,x-X)})
 }
 cracks.push([a,b,1.9+R(j)*4.8,l]);if(l<5||R(l*4+j)>.44)cracks.push([b,e,.7+R(j+1)*1.9,l+.3]);if(R(l*72+j)>.65)cracks.push([a,e,1,l+.5])
 }
}
function glass(t){
 let q=ramp(t,3.2,3.37);if(!q)return;
 save();c.lineJoin='bevel';
 for(let [a,b,w,l] of cracks){
 let u=sat(q*8-l);if(!u)continue;
 let x=mix(a[0],b[0],u),y=mix(a[1],b[1],u);
 let width=w*(1.21-l*.073);
 poly([a,[x,y],[x+width*.8,y+width*1.85]],'#a5faff');
 let P=[a];for(let i=1;i<9;i++){let v=i/9,j=R(a[0]*43+i*91+b[1])-.5;P.push([mix(a[0],x,v)+(y-a[1])*.075*j,mix(a[1],y,v)-(x-a[0])*.075*j])}P.push([x,y]);poly(P,null,'#030713',width*1.2);
 poly([[a[0]+2,a[1]+1],[x+width,y+width*.5]],null,'#ddffff',.88)
 }
 for(let i=0;i<119;i++){let a=R(i+99)*T,r=(22+R(i+302)**2*620)*q;
 let x=X+r*cos(a),y=Y+r*sin(a);
 slash(x,y,a,4+R(i)*55,1+3*R(i*45),i%5?'#010818':ice)}
 glow(X,Y,108,blue,.72);star(X,Y,50,ice);
 restore()
}
function scatter(z){
 if(z<0||z>1.6)return;
 for(let {x,y,p,n,a,r} of pieces){
 let v=max(0,z-.00011*r),w=R(n+1),speed=445+w*1150,dist=v*speed,
 X1=x+cos(a)*dist+v*v*320,Y1=y+sin(a)*dist+v*v*850-170*v;
 if(X1+srcDX<-260||X1+srcDX>W+260||Y1+srcDY<-240||Y1+srcDY>H+260)continue;
 let sz=1+v*(w*1.65-.6);save();alpha(1-ramp(v,.022,.37+w*.44));c.translate(X1,Y1);c.rotate(v*(R(n+97)-.5)*10);c.scale(sz*cos(v*(3+R(n+2)*11)),sz);c.translate(-x,-y);
 poly(p,'#0c2336',ice,1.6);c.clip();
 let l=max(-srcDX,floor(min(...p.map(k=>k[0])))),top=max(-srcDY,floor(min(...p.map(k=>k[1])))),wi=min(W-srcDX,Math.ceil(max(...p.map(k=>k[0]))))-l,he=min(H-srcDY,Math.ceil(max(...p.map(k=>k[1]))))-top;
 if(wi>0&&he>0)c.drawImage(hold,l+srcDX,top+srcDY,wi,he,l,top,wi,he);
 if(sin(v*19+n)>.78)poly(p,'#aeffffa0');
 poly([p[0],p[1]],null,snow,1.6);restore()
 }
}
function speed(t,z){
 let u=z<0?ramp(t,3.01,3.19):ramp(z,1.3,.57);
 save();alpha(u);
 for(let j=0;j<103;j++){let a=R(j)*T,d=440+((R(j+558)+t*2)%1)*620;slash(X+cos(a)*d,Y+sin(a)*d,a,48+R(j+321)*354,.5+R(j+76)*3,j%5?'#d4ffff60':ink)}
 restore()
}
function wave(z){
 let u=ramp(z,1.44,.67),d=min(1600,z*2780),b=116+min(1,z*2.3)*180;
 if(!u||z<=0)return;
 save();alpha(u);
 let len=min(1130,d);
 glow(X+len*.43,Y,1.08*len,'#008aff',.98,b*1.68);
 for(let j=0;j<68;j++){
 let a=R(j*3+1)*2-1,q=R(j+233),phase=(R(j)+z*3.7)%1;
 let yy=a*b*1.6,ax=X+len*(.56+phase*.47);
 poly([[X,Y],[ax,Y+yy],[X+len*.5,Y+yy*.31]],j%3?'#0dccff50':'#e2ffffad');
 slash(ax,Y+yy*.73,Math.atan2(yy*.73,len),q*550,1+4*q,j%3?ice:snow);
 }
 for(let j=0;j<18;j++){
 let a=(j%2?1:-1)*(.08+.78*R(j+112)),r=R(j+397);
 bolt(X,Y,X+len,Y+a*b,Math.floor(z*44)*89+j*25,130*r,1+4*r,j%4?blue:ice)
 }
 for(let j=0;j<4;j++){
 let w=(z*1.78+j*.25)%1,rx=X+w*len,ry=b*(.32+1.3*w);
 save();alpha(sin(PI*w));c.translate(rx,Y);c.scale(.33,1);
 for(let i=0;i<13;i++)arc(0,0,ry*(.73+R(i)*.33),z*15+2.4*i,1.8+R(i+394),2+R(i+33)*13,i%3?snow:blue,1,-40);restore()
 }
 glow(X+len*.5,Y,len*.88,snow,1,b*.49);
 for(let s of [-1,1])for(let i=0;i<8;i++){
 let a=R(i+16)*.66+.28,q=R(i+floor(z*30)*33);
 let y=Y+s*a*b; c.beginPath();c.moveTo(X,Y);c.bezierCurveTo(X+230,Y+s*(a*230),X+len*.42,y*.87,X+len,y+s*q*142);c.bezierCurveTo(X+len*.54,y+s*26,X+95,Y+s*85,X,Y);c.fillStyle=i%3?'#cbffff94':'#03beff9e';c.fill();
 }
 for(let j=0;j<36;j++){let a=R(j+226)-.5,v=R(j+437);slash(X+len*(.75+v*.4),Y+a*153,Math.atan2(a*153,len),len*(.75+v*.4),R(j)*24+1,snow)}
 star(X,Y,123,ice);restore()
}
function ground(z){
 if(!art.fire?.naturalWidth)return;
 if(z<.06)return;
 for(let i=0;i<6;i++){
 let p=z-.09-i*.125;if(p<=0||p>.92)continue;
 let x=680+i*152,u=p/.92,k=min(11,floor(12*pow(u,.74))),h=(i===5?615:355+R(i+30)*126);
 save();alpha(ramp(u,1,.63));glow(x,F-25,285,'#ff5219',.9,h*.75);
 for(let j=0;j<26;j++){
 let a=R(j+i*7),b=R(j+233+i),l=h*b*sin(PI*min(1,u*1.5)),y=F-l,x1=x+(a-.48)*l*.83;
 slash(x1,y,Math.atan2(-l,x1-x),32+l*.81,1+5*b,j%2?'#fff9b1':'#ff8008')
 }
 c.drawImage(art.fire,k%4*256,floor(k/4)*256,256,256,x-h*.48,F-h*.72,h*.96,h);
 for(let j=0;j<36;j++){
 let a=R(j+i*192),v=R(j+311+i*16),px=x+(a-.4)*u*641,py=F-u*(180+v*1380)+u*u*1660;
 if(py>F+48)continue;
 if(j%3===0)rock(px,py,3+v*24,a+u*13,gold);else slash(px,py,Math.atan2(3320*u-180-v*1380,(a-.4)*641),14+32*v,1.5,gold)
 }
 restore()
 }
}

function prepare(){
 sex=custom.gender==='female'?1:0;
 art.art=portraitLayer('cut','zero');art.fire=portraitLayer('fire','zero');
 art.stance=fighterImage('breaker-redline');art.punch=fighterImage('breaker-deadBolt');
 if(!ready){makeGlass();ready=true}
 leafSound.prepareZero?.();
 return [art.art,art.fire,art.stance,art.punch];
}
function pass(g,x,y,scale,a){
 if(!art.stance?.naturalWidth||!art.punch?.naturalWidth)return false;
 c=g;save();c.translate(x,y);c.scale(a.dir*scale*124/206,scale*124/206);c.translate(0,-F);
 hero(a.elapsed,0,pose(a.elapsed));restore();return true
}
function draw(g,a,screenX,screenY){
 c=g;
 const t=a.elapsed,z=t-3.88,freeze=t>=3.38&&z<0,dir=a.dir;
 const px=screenX*W/1280,py=screenY*H/720;
 scene??=canvas(W,H);hold??=canvas(W,H);
 save();c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
 if(freeze&&a.captured){c.drawImage(hold,0,0);restore();return}
 const x=478,k=pose(t),u=ramp(t,1.27,3.01),mono=u*ramp(z,.36,0);
 const sh=z>=0?24*Math.exp(-5*z)+7*ramp(z,1.54,.64):t<3.2?2*u:0;
 const zoom=1+1.04*ramp(t,1.25,3)-.43*ramp(t,3.02,3.23)-.61*ramp(z,0,.57);
 const anchorX=dir>0?488:W-488;
 const dx=min(0,max(W-W*zoom,mix(px,anchorX,ramp(t,1.25,3)*ramp(z,.57,0))-px*zoom))+(R(floor(t*60))-.5)*sh*2;
 const dy=min(0,max(H-H*zoom,mix(py,615,ramp(t,1.25,3)*ramp(z,.57,0))-py*zoom))+(R(floor(t*60)+93)-.5)*sh*1.7;
 const ax=px*zoom+dx,ay=py*zoom+dy,unit=zoom*.576;
 const tipX=ax+dir*XOffset()*unit,tipY=ay-117*unit;
 function XOffset(){return (sex?112:124)*1.06}
 const bg=scene.getContext('2d');bg.drawImage(c.canvas,0,0,W,H);
 fill(ink);
 save();if(mono>.01)c.filter='grayscale('+mono+') brightness('+(1-.59*mono)+')';
 c.drawImage(scene,dx,dy,W*zoom,H*zoom);restore();
 if(mono>0){save();alpha(mono*.24);fill('#000922');restore()}
 save();c.translate(ax,ay);c.scale(dir*unit,unit);c.translate(-x,-F);
  if(z<0){
 let intensity=ramp(t,.18,1.79);
 for(let i=0;i<42;i++){
 let r=R(i+52),px=x+(R(i)-.5)*685,py=F-(18+290*r)*u*u+sin(i+7*t)*11;
 if(py<F&&intensity>0)rock(px,py,r*8+1,t*3+i,r<.65?'#e18d48':ice)
 }
 if(t>1.22)for(let i=0;i<18;i++){let a=i*2.4;arc(x,F-3,60+R(i)*201,a+t*4,2,R(i+4)*3.2, i%3?'#ffb54a':'#ffebc3',.088,-28)}
 }
 if(t>=3.05&&t<3.24){for(let j=0;j<70;j++)slash(x+R(j+228)*220,485+R(j)*184-72,.06,188+R(j+38)*366,R(j+6)*7,j%2?ice:gold)}

  if(t<3.22){
 let cx=x+[0,-44,-54,-51,-51,-54,13,102,129][k],cy=F-[100,99,101,105,105,105,89,106,117][k];
 charge(t,cx,cy)
 }

 restore();
 save();c.translate(tipX,tipY);c.scale(dir,1);c.translate(-X,-Y);
 if(z>=0){
  wave(z);
  save();c.translate(X,Y);c.scale(1.02,.95);c.translate(-X,-Y);c.translate(0,(ay-tipY)/.95-(F-Y));ground(z);restore();
  for(let i=0;i<345;i++){
 let h=R(i+991),a=R(i+75)*T,dx=cos(a)*746+390,dy=sin(a)*537-145,q=z*(.6+1.34*h);
 let px=X+dx*q,py=Y+dy*q+164*q*q;
 if(py>F+104||q>2.4)continue;
 save();alpha(ramp(q,2.4,.64));if(i%6===0)rock(px,py,2+8*h,a+q*13,ice);else slash(px,py,Math.atan2(dy+328*q,dx),2+29*h,1.35,i%3?gold:ice);restore()
 }

  if(z>1.05&&z<2.72){
   save();alpha(.49*sin((z-1.05)*PI/1.67));for(let i=0;i<3;i++){let v=((z-1.05)*.98+i/3)%1;mist(X-25-v*99,Y+9-v*155,23+32*v,t,i*56,'#fffaf0')}restore()
  }
 }
 if(t>=3.04&&z<1.3)speed(t,z);
 if(t>=3.2&&z<0)glass(t);
 restore();
 if(z>=0&&z<=1.6&&a.captured){save();srcDX=a.crackX-X;srcDY=a.crackY-Y;c.translate(srcDX,srcDY);scatter(z);restore()}
 if((t>=3.2&&t<3.28)||(z>=0&&z<.146)){save();alpha(z>=0?.94*ramp(z,.146,0):.92*ramp(t,3.28,3.2));fill('#e5ffff');restore()}
 if(t<1.5)cut(t);
 const bars=min(22+42*ramp(t,.18,.51)*ramp(z,.58,0),max(0,H-ay-4),max(0,ay-192))*ramp(t,0,.24)*ramp(t,6.8,6.36);
 fill('#030610',0,0,W,bars);fill('#030610',0,H-bars,W,bars);
 if(freeze){
  a.captured=true;a.crackX=tipX;a.crackY=tipY;
  const h=hold.getContext('2d');h.drawImage(c.canvas,0,0,W,H)
 }
 restore()
}
return {prepare,draw,pass}
})();
