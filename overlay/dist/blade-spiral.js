'use strict';
const spiralSpeedMultiplier=1.3;
const spiralFrameEnds=[.055,.095,.135,.175,.215,.255,.30,.365].map(end=>end/spiralSpeedMultiplier);
function startSpiral(a){
 const held=(key,raw)=>keys.has(bindings[key])||keys.has(raw)||touchActions.has(key);
 let x=Number(held('right','ArrowRight'))-Number(held('left','ArrowLeft'));
 const y=Number(held('dropThrough','ArrowDown'))-Number(held('jump','ArrowUp'));
 if(!x&&!y)x=p.dir;
 const length=Math.hypot(x,y);
 Object.assign(a,{dx:x/length,dy:y/length,dir:x||p.dir,hit:true,duration:spiralFrameEnds[7],struck:new Set()});
 p.dir=a.dir;p.vy=0;p.spiralDebt=(p.spiralDebt||0)+spiralRechargeSeconds;
 leafSound.play('dualThrust');
}
function advanceSpiral(a,previous){
 const distance=720*spiralSpeedMultiplier*(Math.min(a.elapsed,a.duration)-previous);
 const x=p.x,y=p.y;
 p.x=Math.max(35,Math.min(WORLD-35,x+a.dx*distance));
 p.y=Math.max(55,Math.min(GROUND,y+a.dy*distance));
 if(a.dy>0)for(const b of platforms)if(p.x>b.x-12&&p.x<b.x+b.w+12&&y<=b.y&&p.y>=b.y)p.y=b.y;
 const dx=p.x-x,dy=p.y-y;
 if(previous<spiralFrameEnds[2]&&a.elapsed>=spiralFrameEnds[2])leafSound.play('twinMoonWind');
 for(const m of mobs){
  if(!m.alive||a.struck.has(m))continue;
  const h=monsterHitHeight(m),mx=m.x-x,my=m.y-h/2-(y-45);
  const t=Math.max(0,Math.min(1,(mx*dx+my*dy)/(dx*dx+dy*dy||1)));
  if(Math.abs(mx-t*dx)>monsterHitHalfWidth(m,h)+55||Math.abs(my-t*dy)>h/2+25)continue;
  a.struck.add(m);damageMob(m,'spiralDash',a.dir,basicPower()*1.5,0,false);leafSound.play('dualContact');
 }
}
function drawSpiral(g,x,y,scale,a){
 let i=spiralFrameEnds.findIndex(end=>a.elapsed<end);if(i<0)i=7;
 const row=i>>2,col=i%4,body=portraitLayer('spiral-body','blade-dancer'),fx=portraitLayer('spiral-effect','blade-dancer');
 g.save();g.translate(x,y-50*scale);g.scale(a.dir*scale,scale);g.rotate(Math.atan2(a.dy,Math.abs(a.dx)));
 if(body?.naturalWidth)g.drawImage(body,col*160,(row+(custom.gender==='female'?2:0))*160,160,160,-82,-82,164,164);
 if(fx?.naturalWidth){g.globalAlpha*=.76;g.drawImage(fx,col*192,row*192,192,192,-99,-72,198,144);}
 g.restore();
}

const bladeRingWidth=310;
const bladeRingHeight=155;
const bladeRingCenterY=-76;
// Each stroke sweeps a different plane through the same waist-high ellipse.
const bladeRingStrokes=[
 {width:12,tilt:.19,speed:2.2,phase:.4,reach:151,color:'#2068ed'},
 {width:8,tilt:-.28,speed:-2.6,phase:2.3,reach:148,color:'#28efc2'},
 {width:7,tilt:.70,speed:1.8,phase:4.7,reach:105,color:'#238cff'},
 {width:5,tilt:-.88,speed:-2.2,phase:.9,reach:100,color:'#50ffd5'},
 {width:3,tilt:.07,speed:3,phase:3.5,reach:155,color:'#94ffe5'}
];
function drawBladeRingTrails(g,elapsed,front){
 g.save();
 g.translate(0,bladeRingCenterY);
 for(const stroke of bladeRingStrokes){
  const head=elapsed*stroke.speed*Math.PI*2+stroke.phase;
  const tilt=stroke.tilt+.12*Math.sin(elapsed*2*Math.PI+stroke.phase);
  const cos=Math.cos(tilt),sin=Math.sin(tilt);
  let previous;
  for(let i=0;i<=32;i++){
   const t=i/32,angle=head-(1-t)*3.85*Math.sign(stroke.speed);
   const radial=stroke.reach*Math.cos(angle),depth=Math.sin(angle);
   const vertical=depth*24;
   const x=radial*cos-vertical*sin,y=radial*sin+vertical*cos;
   const width=stroke.width*Math.sin(Math.PI*t)**.75*(.38+.62*t);
   const point={x,y,width,depth};
   if(previous&&(previous.depth+depth>=0)===front){
    const dx=x-previous.x,dy=y-previous.y,length=Math.hypot(dx,dy)||1;
    const nx=-dy/length,ny=dx/length;
    g.fillStyle=stroke.color;
    g.beginPath();
    g.moveTo(previous.x+nx*previous.width,previous.y+ny*previous.width);
    g.lineTo(x+nx*width,y+ny*width);
    g.lineTo(x-nx*width,y-ny*width);
    g.lineTo(previous.x-nx*previous.width,previous.y-ny*previous.width);
    g.closePath();g.fill();
    if(t>.55){
     g.strokeStyle='#baffec';g.lineWidth=Math.max(.65,width*.23);
     g.beginPath();g.moveTo(previous.x+nx*previous.width*.68,previous.y+ny*previous.width*.68);
     g.lineTo(x+nx*width*.68,y+ny*width*.68);g.stroke();
    }
   }
   previous=point;
  }
 }
 g.restore();
}
function drawBladeRing(g,x,y,scale,cast){
 const frame=Math.floor(cast.elapsed*32)%16;
 const sx=(frame%4)*160,sy=Math.floor(frame/4)*160;
 const body=portraitLayer(custom.gender==='female'?'ring-female':'ring-male','blade-dancer');
 g.save();
 g.translate(x,y);
 g.scale(scale*p.dir,scale);
 drawBladeRingTrails(g,cast.elapsed,false);
 if(body?.naturalWidth)g.drawImage(body,sx,sy,160,160,-80,-150,160,160);
 drawBladeRingTrails(g,cast.elapsed,true);
 g.restore();
}
function tickBladeRing(cast){
 const due=Math.min(50,Math.floor((cast.elapsed+.000001)*10));
 const scale=.85*fieldArtScale.player;
 const cy=p.y+bladeRingCenterY*scale;
 while(cast.ticks<due){
  cast.ticks++;
  if(cast.ticks%4===1)leafSound.play('dualSlash');
  let connected=false;
  for(const m of mobs){
   if(!m.alive)continue;
   const height=monsterHitHeight(m);
   const dx=Math.max(0,Math.abs(m.x-p.x)-monsterHitHalfWidth(m,height))/(bladeRingWidth*.5*scale);
   const dy=Math.max(0,m.y-height-cy,cy-m.y)/(bladeRingHeight*.27*scale);
   if(dx*dx+dy*dy>1)continue;
   damageMob(m,'bladeRing',Math.sign(m.x-p.x)||p.dir,cast.power,0,false);
   m.knock=0;
   connected=true;
  }
  if(connected&&cast.ticks%2===1)leafSound.play('dualContact');
 }
}
