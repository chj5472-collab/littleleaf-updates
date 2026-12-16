'use strict';
const hundredPrep = .48, hundredEnd = hundredPrep + 10;
const hundredEffectScale=1.5;
const hundredRadiusX=330*hundredEffectScale, hundredRadiusY=178*hundredEffectScale;
const hundredBurstAt=hundredEnd+.45, hundredBurstTime=1.12;
function hundredMark(index,offset){
 // A coprime stride visits all sixteen bearings before any bearing repeats.
 const angle=((offset+index*7)%16)*Math.PI/8;
 const dx=Math.cos(angle),dy=Math.sin(angle);
 const reach=1/Math.hypot(dx/hundredRadiusX,dy/hundredRadiusY);
 const shift=.48*Math.sin(index*2.39996);
 const x=-dy*reach*shift*hundredRadiusX/hundredRadiusY;
 const y= dx*reach*shift*hundredRadiusY/hundredRadiusX;
 return {angle,dx,dy,x,y,half:reach*Math.sqrt(1-shift*shift),row:index%5,
  born:hundredPrep+10*Math.sqrt(index/99)};
}
function startHundred(a, rank) {
 const center = Math.min(WORLD-40, Math.max(40,p.x+a.dir*320));
 Object.assign(a,{hit:true, cutin:true, wait:0, duration:hundredBurstAt+hundredBurstTime, marks:[], offset:Math.floor(Math.random()*16),
  cx:center, cy:p.y-118, strike:basicPower()*hundredStrikePercent/100, burst:basicPower()*hundredBurstPercent/100, lastSound:-1});
 p.vx=0;
 playUltimateCutin(a,'assets/blade-dancer/hundred-'+(custom.gender==='female'?'female':'male')+'.mp4');
}
function hundredDamage(a, power) {
 for(const m of mobs){
  if(!m.alive)continue;
  const h=monsterHitHeight(m);
  const dx=Math.max(0,Math.abs(m.x-a.cx)-monsterHitHalfWidth(m,h));
  const dy=Math.max(0,Math.abs(m.y-h/2-a.cy)-h/2);
  if((dx/hundredRadiusX)**2+(dy/hundredRadiusY)**2>1)continue;
  damageMob(m,'hundredFlash',0,power,0,false);
 }
}
function advanceHundred(a){
 if(a.elapsed<hundredPrep)return;
 const t=Math.min(1,(a.elapsed-hundredPrep)/10);
 // The first stroke lands on departure and the hundredth at exactly ten seconds.
 const due=1+Math.floor(99*t*t+1e-8);
 while(a.marks.length<due){
  const i=a.marks.length;
  a.marks.push(hundredMark(i,a.offset));hundredDamage(a,a.strike);
  if(a.elapsed-a.lastSound>=.085){leafSound.play(i%2?'dualSlash':'dualThrust');a.lastSound=a.elapsed;}
 }
 if(a.elapsed>=hundredBurstAt&&!a.exploded){
  a.exploded=true;hundredDamage(a,a.burst);leafSound.play('dualContact');leafSound.play('qiHeavyRelease');
 }
}
function hundredFrame(g,id,cols,rows,col,row,w,h){
 const img=portraitLayer('hundred-'+id,'blade-dancer');
 if(!img?.naturalWidth)return;
 const x=Math.round(col*img.naturalWidth/cols), y=Math.round(row*img.naturalHeight/rows);
 const sw=Math.round((col+1)*img.naturalWidth/cols)-x, sh=Math.round((row+1)*img.naturalHeight/rows)-y;
 g.drawImage(img,x,y,sw,sh,-w/2,-h/2,w,h);
}
function drawHundredBody(g,x,y,scale,a){
 const returning=a.elapsed>=hundredEnd;
 if(!returning&&a.elapsed>=hundredPrep)return;
 const gender=custom.gender==='female'?2:0;
 const t=returning?(a.elapsed-hundredEnd)/.64:a.elapsed/hundredPrep;
 g.save();g.translate(x,y-54*scale);g.scale(a.dir*scale,scale);
 hundredFrame(g,'blink',8,4,Math.min(7,Math.floor(t*8)),gender+Number(returning),128,123);
 g.restore();
}
// Pixel shards keep their launch vectors across all 32 explosion frames.
const hundredShards=Array.from({length:144},(_,i)=>{
 const angle=i*2.399963, radius=.28+.72*((i*43)%139)/138;
 return {dx:Math.cos(angle)*radius,dy:Math.sin(angle)*radius,size:2+i%4};
});
function drawHundredBurst(g,elapsed){
 const frame=Math.min(31,Math.floor(elapsed/hundredBurstTime*32));
 const t=frame/31,travel=1-(1-t)**2;
 const cell=8+Math.min(3,Math.floor(t*5));
 g.save();g.scale(hundredEffectScale,hundredEffectScale);g.globalAlpha*=Math.min(1,(1-t)*2.2);
 hundredFrame(g,'burst',4,3,cell%4,Math.floor(cell/4),660+120*travel,365+60*travel);
 for(const [layer,color] of ['#306edf','#63dcff','#efffff'].entries()){
  g.fillStyle=color;g.beginPath();
  for(let i=layer;i<hundredShards.length;i+=3){
   const s=hundredShards[i],r=.08+travel;
   const x=Math.round(s.dx*r*383),y=Math.round(s.dy*r*211+22*t*t);
   const tail=7+16*(1-t),w=s.size*(1-.55*t);
   g.moveTo(x+s.dx*tail,y+s.dy*tail);g.lineTo(x-s.dy*w,y+s.dx*w);
   g.lineTo(x-s.dx*tail,y-s.dy*tail);g.lineTo(x+s.dy*w,y-s.dx*w);g.closePath();
   g.rect(x+6,y-5,2,2);
  }
  g.fill();
 }
 g.restore();
}
function drawHundredWorld(g,a){
 if(a.cutin||!a.marks.length)return;
 g.save();g.translate(a.cx,a.cy);g.scale(a.dir,1);
 if(a.exploded){drawHundredBurst(g,a.elapsed-hundredBurstAt);g.restore();return;}
 const hold=Math.max(0,Math.min(1,(a.elapsed-hundredEnd)/.45));
 for(const m of a.marks){
  const age=Math.max(0,a.elapsed-m.born);
  g.save();g.translate(m.x,m.y);g.rotate(m.angle);
  // A tapered incision leaves open space between the retained trails.
  const width=(age<.18?3:1+hold)*hundredEffectScale;
  g.fillStyle=age<.18?'#efffff':('rgba(104,209,255,'+(.36+.49*hold)+')');
  g.beginPath();g.moveTo(-m.half,0);g.lineTo(m.half*.18,-width);
  g.lineTo(m.half,0);g.lineTo(-m.half*.23,width*.58);g.fill();
  if(age<.21)hundredFrame(g,'slash',6,6,Math.floor(age/.21*6),0,m.half*2,62*hundredEffectScale);
  g.restore();
 }
 const m=a.marks[a.marks.length-1],phase=Math.min(1,Math.max(0,(a.elapsed-m.born)/.21));
 if(phase<1){
  const d=(phase*2-1)*m.half;
  g.save();g.translate(m.x+d*m.dx,m.y+d*m.dy);
  if(m.dx<0)g.scale(-1,1);
  g.rotate(Math.atan2(m.dy,Math.abs(m.dx))*.58);
  hundredFrame(g,custom.gender==='female'?'female':'male',8,5,Math.floor(phase*8),m.row,117,124);
  g.restore();
 }
 g.restore();
}
