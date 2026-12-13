const marchFrames = [0,.12,.22,.34,.46,.58,.70,.81,.90,.98,1.04,1.10,1.18,1.29,1.45,1.65,1.88,2.10,2.31,2.47,2.56,2.61,2.64,2.67,2.70,2.74,2.79,2.84,2.90,2.97,3.05,3.17,3.35,3.55,3.78,4.07];
function drawMarchPose(g,x,y,scale,a){
 const next=marchFrames.findIndex(t=>t>a.elapsed);
 const frame=next<0?35:Math.max(0,next-1);
 const sheet=heavyArcherImage('march-'+Math.floor(frame/12));
 if(!sheet?.naturalWidth)return false;
 const unit=124/215*scale/.85/1.57;
 g.save();g.translate(x,y);g.scale(a.dir,1);
 const bow=portraitLayer('march-bow','heavy-archer');
 if(bow?.naturalWidth){
  const fade=Math.max(0,Math.min(1,(a.elapsed-.2)/.5,(3.98-a.elapsed)/.88));
  g.save();g.globalAlpha*=fade*fade*(3-2*fade);
  // Center the enlarged bow on the same grip as the original pose.
  const k=unit*1.57;
  g.drawImage(bow,(207.5-253.5)*k,(-110-370)*k,494*k,740*k);
  g.restore();
 }
 g.drawImage(sheet,frame%4*600,Math.floor(frame%12/4)*338,600,338,
  -(135*1.57+8)*unit,-(450+110*1.57)*unit,1600*unit,900*unit);
 g.restore();return true;
}
function marchArrow(a,t){
 const u=Math.max(0,Math.min(1,(t-1.04)/1.6));
 const age=Math.max(0,t-2.64);
 const start=17+94*(1-(1-u)**2);
 const flight=age-.045*(1-Math.exp(-age/.045));
 const size=Math.min(1,age/.12);
 const width=3*(54+145*size*size*(3-2*size));
 return {tail:start+W*1.65*flight,width,y:a.originY-64};
}
function advanceMarch(a,prev){
 const now=a.elapsed;
 for(const [at,cue] of [[.12,'marchSummon'],[1.04,'marchRelease'],[2.15,'marchRise'],[2.64,'marchBreak']]){
  if(prev<at&&now>=at)leafSound.play(cue);
 }
 if(now<1.04)return;
 const arrow=marchArrow(a,now), prior=marchArrow(a,prev);
 const end=Math.min(W*1.25,arrow.tail+arrow.width);
 const start=prior.tail;
 if(start>end)return;
 for(const m of mobs){
  if(!m.alive||a.targets.has(m))continue;
  const h=monsterHitHeight(m),half=monsterHitHalfWidth(m,h);
  const d=(m.x-a.originX)*a.dir, band=now>=2.64?56:16;
  if(d+half<start||d-half>end||m.y<arrow.y-band||m.y-h>arrow.y+band)continue;
  a.targets.add(m);damageMob(m,'siegeMarch',a.dir,a.power,0,false);
 }
}
function drawMarchArrow(a){
 if(a.cutin||a.elapsed<1.04)return;
 const arrow=marchArrow(a,a.elapsed);
 const age=a.elapsed-2.64;
 if(age>=0&&age<1.2){
  const frame=Math.min(35,Math.floor(age*30));
  const wave=portraitLayer('march-wave-'+Math.floor(frame/9),'heavy-archer');
  if(wave?.naturalWidth){
   ctx.save();ctx.translate(a.originX+a.dir*120,arrow.y);ctx.scale(a.dir,1);
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(wave,frame%3*896,Math.floor(frame%9/3)*896,896,896,-232.8,-268.8,537.6,537.6);
   ctx.restore();
  }
 }
 if(arrow.tail>W*1.25)return;
 const art=portraitLayer('gilt-arrow','heavy-archer');
 if(!art?.naturalWidth)return;
 const height=arrow.width*art.naturalHeight/art.naturalWidth;
 ctx.save();ctx.translate(a.originX+a.dir*arrow.tail,arrow.y);ctx.scale(a.dir,1);
 drawMarchWake(ctx,arrow.width,a.elapsed);
 ctx.shadowColor='#ffdb80';ctx.shadowBlur=a.elapsed>=2.64?12:3;
 ctx.drawImage(art,0,-height/2,arrow.width,height);ctx.restore();
}

function drawMarchWake(g,width,time){
 const power=Math.min(1,Math.max(0,(time-2.64)/.12));
 const length=width*(.75+.22*power);
 const height=width*.085;
 g.save();g.globalCompositeOperation='lighter';
 const ribbon=g.createLinearGradient(-length,0,width*.84,0);
 ribbon.addColorStop(0,'rgba(29,198,207,0)');
 ribbon.addColorStop(.43,'rgba(49,217,218,.55)');
 ribbon.addColorStop(.78,'rgba(255,207,99,.82)');
 ribbon.addColorStop(1,'rgba(255,242,178,0)');
 g.strokeStyle=ribbon;
 for(let strand=0;strand<5;strand++){
  g.lineWidth=1.2+(strand%3)*(1+power);
  g.beginPath();
  for(let i=0;i<=36;i++){
   const u=i/36, x=-length+u*(length+width*.84);
   const y=height*Math.sin(Math.PI*u)*Math.sin(10*u-time*17+strand*Math.PI*2/5);
   if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
  }
  g.stroke();
 }
 for(let i=0;i<52;i++){
  const u=(i*.618034+time*(.73+i%5*.055))%1;
  const x=width*.7-u*(length+width*.7);
  const y=Math.sin(i*4.17+time*6)*height*(.35+u*1.8);
  const size=(1-u)*(1.5+i%3)*(1+.6*power);
  g.globalAlpha=(1-u)*.8;g.fillStyle=i%3?'#ffe496':'#70fcef';
  g.fillRect(x,y,size*(1+i%4),size);
 }
 g.restore();
}
