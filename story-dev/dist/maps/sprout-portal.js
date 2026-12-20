'use strict';
// Common open travel gate. Everything is anchored at the existing ground point.
// The map owns travel, visibility, interaction hints and minimap markers.
const SproutPortal=(()=>{
 const {sin,cos,PI}=Math,turn=2*PI;
 const reduced=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)');
 let glass,blade,bead,glow;
 function plate(w,h,scale,paint){
  const c=document.createElement('canvas');
  c.width=w*scale;c.height=h*scale;
  const g=c.getContext('2d');
  g.scale(scale,scale);g.translate(w/2,h/2);paint(g);
  return c;
 }
 function ramp(gr,stops){
  for(const [u,col] of stops)gr.addColorStop(u,col);
  return gr;
 }
 function oval(g,x,y,w,h,ink){
  g.fillStyle=ink;g.beginPath();g.ellipse(x,y,w,h,0,0,turn);g.fill();
 }
 // Only these small, invariant details are rasterized. No scene readback,
 // external textures or animation sheets. One cache shared by all maps.
 function prepare(){
  glow=plate(64,64,1,g=>{
   g.fillStyle=ramp(g.createRadialGradient(0,0,0,0,0,32),[
    [0,'#fffffb'],[.19,'#d3fff9ed'],[.41,'#7effe599'],[.72,'#60ffcd36'],[1,'#52ffce00']]);
   g.fillRect(-32,-32,64,64);
  });
  glass=plate(120,156,2,g=>{
   g.translate(0,65);
   const edge=ramp(g.createRadialGradient(0,0,0,0,0,1),[
    [0,'#46cdde2e'],[.54,'#2bbda64d'],[.68,'#047f8768'],[.75,'#51fbd789'],
    [.81,'#adffdf58'],[.94,'#70f7db11'],[1,'#2efdc400']]);
   g.save();g.translate(0,-62);g.scale(56,76);g.fillStyle=edge;g.fillRect(-1,-1,2,2);g.restore();
   const veil=ramp(g.createLinearGradient(0,-122,0,1),[
    [0,'#b1f5ff60'],[.36,'#509fce29'],[.67,'#8effdb18'],[1,'#70ffe998']]);
   g.beginPath();g.moveTo(-13,0);g.bezierCurveTo(-65,-48,-38,-122,0,-122);
   g.bezierCurveTo(38,-122,65,-48,13,0);g.fillStyle=veil;g.fill();
   oval(g,0,0,42,5.9,'#137d7755');
   g.drawImage(glow,-53,-12,106,24);
  });
  bead=plate(10,10,4,g=>{
   oval(g,0,0,4.6,4.6,'#1b988da6');
   oval(g,0,0,4.15,4.15,ramp(g.createLinearGradient(0,-4,0,4),[
    [0,'#ffffff'],[.22,'#bff8fa'],[.5,'#138f9ebd'],[.78,'#62eab7de'],[1,'#fdffcc']]));
   g.lineWidth=.73;g.strokeStyle='#efffff';g.stroke();
   oval(g,-1.42,-1.8,1.48,1.34,'#fff');oval(g,1.12,2,1.66,.82,'#f7ffef');
  });
  blade=plate(24,18,5,g=>{
   g.translate(-9,3);
   g.lineJoin=g.lineCap='round';
   g.beginPath();g.moveTo(0,0);g.bezierCurveTo(.5,-7.3,6,-10.4,12.2,-10.1);
   g.quadraticCurveTo(15.3,-10.2,17.4,-11.1);g.bezierCurveTo(16,-8.9,16.8,-3.9,11.6,-1.2);
   g.bezierCurveTo(7.3,1.3,3,-.7,0,0);
   g.fillStyle=ramp(g.createLinearGradient(7,-10,10,1),[
    [0,'#edff55'],[.32,'#b7ef16'],[.63,'#6adb0a'],[.88,'#32b513'],[1,'#259012']]);
   g.strokeStyle='#266b18';g.lineWidth=1.55;g.stroke();g.fill();
   g.save();g.clip();
   g.fillStyle='#ffff89db';g.beginPath();g.moveTo(-1,-1);
   g.bezierCurveTo(3,-1,10,-8,18,-12);g.lineTo(8,-12);g.lineTo(-1,-6);g.fill();
   g.strokeStyle='#fffddb';g.lineWidth=.8;g.beginPath();g.moveTo(3,-6);
   g.bezierCurveTo(7,-10.9,11,-8.9,17,-11);g.stroke();
   g.strokeStyle='#519c17';g.lineWidth=.5;g.beginPath();
   for(let j=0;j<3;j++){
    const x=4+j*3.3,y=-2.6-j*1.95;
    g.moveTo(x,y);g.quadraticCurveTo(x+2,y+.65,x+4,y-.05);
    g.moveTo(x,y);g.quadraticCurveTo(x+.8,y-2,x+2.2,y-3.5);
   }
   g.stroke();g.restore();
   g.beginPath();g.moveTo(-1,.8);g.bezierCurveTo(4,-4,10,-4.4,16.8,-10.6);
   g.strokeStyle='#387c10';g.lineWidth=.85;g.stroke();
   g.beginPath();g.moveTo(-1,.16);g.bezierCurveTo(4,-4.64,10,-5,16.8,-11.24);g.strokeStyle='#faff91';g.lineWidth=.48;g.stroke();
   oval(g,6,-6.7,1.2,.74,'#fff');oval(g,8.3,-7.5,.54,.55,'#fff');
  });
 }
 function leaf(g,x,y,dir,angle,size,tilt,dew){
  g.save();g.translate(x,y);g.scale(dir,1);g.rotate(angle);g.scale(size,size*tilt);
  g.drawImage(blade,-3,-12,24,18);
  if(dew)g.drawImage(bead,5.6,-12.6,5.5,5.5);
  g.restore();
 }
 function star(g,x,y,r){
  g.drawImage(glow,x-2*r,y-2*r,4*r,4*r);
  g.beginPath();g.moveTo(x,y-r);g.quadraticCurveTo(x,y,x+r*.82,y);
  g.quadraticCurveTo(x,y,x,y+r);g.quadraticCurveTo(x,y,x-r*.82,y);
  g.quadraticCurveTo(x,y,x,y-r);g.fillStyle='#fff';g.fill();
 }
 // Two currents pass through one another on each side of the opening.
 // Reuse one arc sample table and one strip of scratch space for all four.
 const steps=42,arc=[],strip=new Float32Array(4*(steps+1));
 for(let i=0;i<=steps;i++){
  const u=i/steps,a=.395+(PI-.395)*u;
  arc.push({u,s:sin(a),c:cos(a),taper:sin(PI*u)});
 }
 function ribbon(g,side,t,back,crown){
  const theta=2*t+side*.9+(back?PI:0),foot=8.2*sin(theta)-5.4;
  for(let i=0;i<=steps;i++){
   const {s,c,u,taper}=arc[i],k=i*4;
   const wave=sin(7.4*u-theta),spread=cos(9*u-theta);
   const offset=(back?-1.9:0)+wave*(3.55-1.6*u)+1.1*cos(11*u-3*t+side);
   const x=side*((42+offset)*s+foot*(1-u)**3)+crown*u*u;
   const y=-59.68+64*c+c*offset*(.48*taper)+u*(back?4:0);
   const w=(.14+2.82*(.5+.5*spread))*(.54+.46*taper);
   strip[k]=x+side*w*s;strip[k+1]=y+w*c;
   strip[k+2]=x-side*w*s;strip[k+3]=y-w*c;
  }
  g.beginPath();g.moveTo(strip[0],strip[1]);
  for(let k=4;k<strip.length;k+=4)g.lineTo(strip[k],strip[k+1]);
  for(let k=strip.length-2;k>=2;k-=4)g.lineTo(strip[k],strip[k+1]);
  g.closePath();g.fillStyle=back?'#90ffe379':'#e0fff28c';g.fill();
  g.lineWidth=back ? .5 : .8;g.strokeStyle=back?'#ebfff5ac':'#f7fffedf';g.stroke();
  g.beginPath();g.moveTo(strip[0],strip[1]);
  for(let k=4;k<strip.length;k+=4)g.lineTo(strip[k],strip[k+1]);
  g.lineWidth=back?1.45:2.9;g.strokeStyle=back?'#a1ffec44':'#b4fff74d';g.stroke();
  g.lineWidth=back ? .78 : 1.14;g.strokeStyle=back?'#ccffe7c9':'#ffffffdb';g.stroke();
  if(!back){
   const u=(t*3/turn+(side<0 ? .5 : 0))%1;
   const i=u*steps,k=Math.floor(i)*4,f=i-Math.floor(i);
   const x=strip[k]+(strip[k+4]-strip[k])*f,y=strip[k+1]+(strip[k+5]-strip[k+1])*f;
   const r=8*sin(PI*u);
   g.drawImage(glow,x-r,y-r,2*r,2*r);
  }
 }
 function water(g,t,alpha){
  g.drawImage(glow,-45,-8,90,17);
  for(let k=0;k<3;k++){
   const u=(t*4/turn+k/3)%1;
   const r=10+34*u;
   g.globalAlpha=alpha*sin(PI*u)**.8;
   g.beginPath();g.ellipse(0,0,r,r*.137,0,0,turn);
   g.lineWidth=3;g.strokeStyle='#3bffdc85';g.stroke();
   g.lineWidth=.84;g.strokeStyle='#fbffff';g.stroke();
  }
  g.globalAlpha=alpha;g.lineWidth=.68;g.strokeStyle='#edfff9';
  g.beginPath();g.ellipse(0,0,33+2.25*sin(3*t),4.7,0,0,turn);g.stroke();
 }
 function draw(g,x,ground,height,seconds){
  if(!glass)prepare();
  const t=(reduced.matches?0:seconds%12)*turn/12+(x*.016)%turn;
  const scale=height/140,alpha=g.globalAlpha;
  const crown=1.5*sin(2*t)+.38*sin(5*t+.3);
  g.save();g.translate(x,ground);g.scale(scale,scale);
  g.imageSmoothingEnabled=true;g.lineCap='round';g.lineJoin='round';
  g.drawImage(glass,-60,-143,120,156);
  water(g,t,alpha);
  ribbon(g,-1,t,true,crown);ribbon(g,1,t,true,crown);
  ribbon(g,-1,t,false,crown);ribbon(g,1,t,false,crown);
  // Each bead fades at the ends of its arc and glints independently.
  for(let i=0;i<10;i++){
   const side=i%2===0?-1:1,u=(t/turn*(i%3===0?3:2)+i*.382)%1;
   const a=PI*(.075+.87*u),r=(i%4===0?2.3:1.72)+.23*sin(t*5+i);
   const px=side*(42*sin(a)+8*sin(2*t+i*4.7+u*4));
   const py=-62+62*cos(a);
   g.globalAlpha=alpha*Math.min(1,4*u,4*(1-u));
   g.drawImage(bead,px-r,py-r,r*2,r*2);
   if(i%3===0)star(g,px-r*.6,py-r*.66,1.85+1.55*cos(t*5+i));
  }
  for(let i=0;i<14;i++){
   const a=(i*2.4+.52*sin(t+i)),r=40+5*cos(3*t+i);
   g.globalAlpha=alpha*(.5+.5*cos(t*(3+i%3)+i*2.3))**2;
   star(g,r*sin(a),-63+58*cos(a),i%4?1.2:2.65);
  }
  g.globalAlpha=alpha;
  // Lift and twist are deliberately out of phase, like two leaves on a breeze.
  const sway=sin(2*t+.5),lift=sin(t*3-.7);
  leaf(g,-18+5*sway,-30+6*lift,-1,-.025+.21*cos(2*t+.8),.825,.95+.18*sin(4*t),false);
  leaf(g,32+4*cos(3*t),-90+8*sin(2*t),-1,.03+.22*cos(2*t-1),.73,.96+.15*sin(3*t),false);
  g.translate(crown,-124+.65*sin(3*t));
  g.drawImage(glow,-13,-11,26,25);
  g.beginPath();g.moveTo(-10,5);g.quadraticCurveTo(-2,3,0,-1);g.quadraticCurveTo(2,3,10,5);
  g.strokeStyle='#fff';g.lineWidth=.86;g.stroke();
  g.rotate(.072*sin(2*t-.55)+.025*sin(5*t));
  g.beginPath();g.moveTo(0,.7);g.quadraticCurveTo(0,-3,-4,-5);
  g.moveTo(0,.7);g.quadraticCurveTo(0,-3,4,-5);
  g.lineWidth=1.52;g.strokeStyle='#417f19';g.stroke();
  g.lineWidth=.7;g.strokeStyle='#e8ff5e';g.stroke();
  leaf(g,-1.25,-2,-1,-.06+.082*cos(3*t),.81,1.06+.06*cos(t*3-.4),true);
  leaf(g,1.25,-2,1,-.09+.088*cos(3*t-1.1),.84,1.09+.05*cos(t*3-.9),true);
  g.restore();
 }
 // Prepare during the title / intro when possible. Drawing first or a late
 // idle callback must never allocate a second set.
 if(typeof requestIdleCallback==='function')requestIdleCallback(()=>{if(!glass)prepare()});
 return Object.freeze({draw});
})();
