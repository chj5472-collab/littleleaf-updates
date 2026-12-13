const marchFrames = [0,.12,.22,.34,.46,.58,.70,.81,.90,.98,1.04,1.10,1.18,1.29,1.45,1.65,1.88,2.10,2.31,2.47,2.56,2.61,2.64,2.67,2.70,2.74,2.79,2.84,2.90,2.97,3.05,3.17,3.35,3.55,3.78,4.07];
function drawMarchPose(g,x,y,scale,a){
 const next=marchFrames.findIndex(t=>t>a.elapsed);
 const frame=next<0?35:Math.max(0,next-1);
 const sheet=heavyArcherImage('march-'+Math.floor(frame/12));
 if(!sheet?.naturalWidth)return false;
 const unit=124/215*scale/.85/1.57;
 g.save();g.translate(x,y);g.scale(a.dir,1);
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
 const width=54+145*size*size*(3-2*size);
 return {tail:start+W*1.65*flight,width,y:a.originY-64};
}
function advanceMarch(a,prev){
 const now=a.elapsed;
 for(const [at,cue] of [[.12,'pierceDraw'],[1.04,'bowRelease'],[2.64,'heavyArrow']]){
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
  const d=(m.x-a.originX)*a.dir, band=now>=2.64?30:9;
  if(d+half<start||d-half>end||m.y<arrow.y-band||m.y-h>arrow.y+band)continue;
  a.targets.add(m);damageMob(m,'siegeMarch',a.dir,a.power,0,false);
 }
}
function drawMarchArrow(a){
 if(a.cutin||a.elapsed<1.04)return;
 const arrow=marchArrow(a,a.elapsed);
 if(arrow.tail>W*1.25)return;
 const art=portraitLayer('gilt-arrow','heavy-archer');
 if(!art?.naturalWidth)return;
 const height=arrow.width*art.naturalHeight/art.naturalWidth;
 ctx.save();ctx.translate(a.originX+a.dir*arrow.tail,arrow.y);ctx.scale(a.dir,1);
 ctx.shadowColor='#ffdb80';ctx.shadowBlur=a.elapsed>=2.64?12:3;
 ctx.drawImage(art,0,-height/2,arrow.width,height);ctx.restore();
}
