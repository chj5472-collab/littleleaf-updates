'use strict';
const hundredPrep = .48, hundredEnd = hundredPrep + 10;
const hundredAngles = [0, Math.PI, -.62, .72, -Math.PI/2];
function startHundred(a, rank) {
 const center = Math.min(WORLD-40, Math.max(40,p.x+a.dir*265));
 Object.assign(a,{hit:true, cutin:true, wait:0, duration:hundredEnd+.83, marks:[],
  cx:center, cy:p.y-102, strike:basicPower()*(.16+.04*rank), burst:basicPower()*(4+rank), lastSound:-1});
 p.vx=0;
 playUltimateCutin(a,'assets/blade-dancer/hundred-'+(custom.gender==='female'?'female':'male')+'.mp4');
}
function hundredDamage(a, power) {
 for(const m of mobs){
  if(!m.alive)continue;
  const h=monsterHitHeight(m);
  if(Math.abs(m.x-a.cx)>245+monsterHitHalfWidth(m,h)||Math.abs(m.y-h/2-a.cy)>120+h/2)continue;
  damageMob(m,'hundredFlash',0,power,0,false);
 }
}
function advanceHundred(a){
 if(a.elapsed<hundredPrep)return;
 const t=Math.min(1,(a.elapsed-hundredPrep)/10);
 // The first stroke lands on departure and the hundredth at exactly ten seconds.
 const due=1+Math.floor(99*t*t+1e-8);
 while(a.marks.length<due){
  const i=a.marks.length, row=i%5, angle=hundredAngles[row];
  const mark={row,angle,x:a.cx+(Math.random()-.5)*(row===4?440:190),
   y:a.cy+(Math.random()-.5)*(row<2?200:78),born:hundredPrep+10*Math.sqrt(i/99)};
  a.marks.push(mark);hundredDamage(a,a.strike);
  if(a.elapsed-a.lastSound>=.085){leafSound.play(i%2?'dualSlash':'dualThrust');a.lastSound=a.elapsed;}
 }
 if(due===100&&!a.exploded){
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
function drawHundredWorld(g,a){
 if(a.cutin||!a.marks.length)return;
 g.save();g.translate(a.cx,a.cy);g.scale(a.dir,1);
 if(!a.exploded){
  for(const m of a.marks){
   const age=a.elapsed-m.born;
   g.save();g.translate((m.x-a.cx)*a.dir,m.y-a.cy);g.rotate(m.angle);
   const length=m.row===4?198:m.row<2?292:235;
   g.strokeStyle='rgba(115,212,255,.55)';g.lineWidth=1.5;g.beginPath();
   g.moveTo(-length/2,0);g.lineTo(length/2,0);g.stroke();
   if(age<.25)hundredFrame(g,'slash',6,6,Math.min(5,Math.floor(age*24)),0,length,55);
   g.restore();
  }
  const m=a.marks[a.marks.length-1], phase=Math.min(1,(a.elapsed-m.born)/.21);
  if(phase<1){
   g.save();g.translate((m.x-a.cx)*a.dir+Math.cos(m.angle)*(phase-.5)*190,m.y-a.cy+Math.sin(m.angle)*(phase-.5)*150);
   if(m.row===1)g.scale(-1,1);
   hundredFrame(g,custom.gender==='female'?'female':'male',8,5,Math.floor(phase*8),m.row,110,116);g.restore();
  }
 }else{
  const t=a.elapsed-hundredEnd,f=Math.min(11,8+Math.floor(t*6));
  if(t>.55)g.globalAlpha*=Math.max(0,(.83-t)/.28);
  hundredFrame(g,'burst',4,3,f%4,Math.floor(f/4),560,320);
 }
 g.restore();
}
