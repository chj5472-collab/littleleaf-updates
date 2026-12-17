const fluxRects=[[[1,1,8,11,-63,-1],[118,1,51,20,-60,-9],[235,1,81,26,-57,-15],[352,1,104,30,-55,-19],[1,40,110,34,-53,-23],[118,40,114,36,-52,-24],[235,40,115,37,-52,-24],[352,40,115,33,-52,-21],[1,79,115,33,-51,-20],[118,79,115,34,-50,-18],[235,79,115,33,-50,-16],[352,79,115,34,-49,-13]],[[1,1,9,19,-69,-7],[140,1,61,31,-68,-16],[279,1,89,41,-66,-24],[418,1,124,47,-65,-29],[1,58,132,51,-64,-32],[140,58,136,55,-63,-33],[279,58,137,55,-63,-33],[418,58,137,53,-63,-31],[1,115,137,51,-62,-28],[140,115,137,51,-61,-26],[279,115,137,52,-61,-24],[418,115,137,52,-60,-22]],[[1,1,11,27,-75,-11],[162,1,71,44,-76,-23],[323,1,103,56,-75,-32],[484,1,143,65,-74,-38],[1,80,153,71,-74,-42],[162,80,158,77,-74,-44],[323,80,159,77,-74,-43],[484,80,159,76,-74,-43],[1,159,159,73,-73,-39],[162,159,159,73,-72,-37],[323,159,159,72,-72,-34],[484,159,159,73,-71,-32]],[[1,1,12,29,-81,-13],[184,1,80,47,-83,-25],[367,1,127,62,-84,-35],[550,1,163,71,-84,-41],[1,87,174,77,-85,-45],[184,87,180,84,-85,-47],[367,87,181,83,-85,-46],[550,87,181,82,-85,-46],[1,173,181,81,-84,-44],[184,173,181,81,-83,-42],[367,173,181,79,-83,-37],[550,173,181,80,-82,-36]],[[1,1,13,32,-87,-14],[206,1,90,53,-91,-28],[411,1,142,67,-93,-38],[616,1,183,78,-94,-45],[1,95,195,85,-95,-49],[206,95,202,92,-96,-51],[411,95,203,91,-96,-50],[616,95,203,91,-96,-50],[1,189,203,88,-95,-48],[206,189,203,89,-94,-46],[411,189,203,84,-94,-40],[616,189,203,84,-93,-36]],[[1,1,16,39,-94,-18],[228,1,153,60,-99,-32],[455,1,179,78,-102,-44],[682,1,203,91,-104,-52],[1,110,216,98,-106,-56],[228,110,224,107,-107,-58],[455,110,225,106,-107,-57],[682,110,225,105,-107,-57],[1,219,225,102,-106,-55],[228,219,225,103,-105,-53],[455,219,225,94,-105,-46],[682,219,225,95,-104,-41]],[[1,1,17,40,-100,-19],[250,1,167,64,-106,-34],[499,1,196,85,-111,-48],[748,1,223,97,-114,-55],[1,118,237,106,-116,-60],[250,118,246,115,-118,-62],[499,118,247,114,-118,-61],[748,118,247,111,-118,-61],[1,235,247,109,-117,-59],[250,235,247,110,-116,-56],[499,235,247,100,-116,-49],[748,235,247,104,-115,-46]],[[1,1,18,43,-106,-21],[272,1,181,71,-114,-38],[543,1,213,91,-120,-51],[814,1,242,105,-124,-59],[1,126,258,115,-127,-65],[272,126,267,123,-129,-66],[543,126,269,123,-129,-65],[814,126,269,119,-129,-65],[1,251,269,120,-128,-64],[272,251,269,119,-127,-61],[543,251,269,108,-127,-53],[814,251,269,113,-126,-50]],[[1,1,20,49,-112,-24],[294,1,196,77,-122,-41],[587,1,230,100,-129,-56],[880,1,262,116,-134,-65],[1,140,279,127,-137,-71],[294,140,289,137,-140,-73],[587,140,291,137,-140,-72],[880,140,291,135,-140,-72],[1,279,291,131,-139,-70],[294,279,291,128,-138,-67],[587,279,291,120,-138,-61],[880,279,291,124,-137,-55]],[[1,1,21,55,-118,-28],[316,1,210,90,-129,-49],[631,1,247,117,-138,-65],[946,1,282,135,-144,-75],[1,161,301,145,-148,-80],[316,161,310,158,-150,-83],[631,161,313,158,-151,-82],[946,161,313,155,-151,-81],[1,321,313,152,-150,-79],[316,321,313,152,-149,-77],[631,321,313,149,-149,-71],[946,321,313,152,-148,-71]]];
const fluxFinisherGather=.42,fluxFinisherSlash=.08;
const fluxContacts=[.22,.72,1.17,1.57,1.92,2.22,2.47,2.67,2.82];
fluxContacts.push(fluxContacts[8]+fluxFinisherGather+fluxFinisherSlash);
function fluxLegPhase(hit,t,gatherEnd){
 if(hit!==9)return t;
 const split=fluxFinisherGather/(fluxFinisherGather+fluxFinisherSlash);
 return t<split?gatherEnd*t/split:gatherEnd+(1-gatherEnd)*(t-split)/(1-split);
}
function fluxTarget(){
 let nearest=null,distance=Infinity;
 for(const m of mobs){
  if(!m.alive)continue;
  const d=(m.x-p.x)**2+(m.y-p.y)**2;
  if(d<distance){distance=d;nearest=m;}
 }
 return nearest;
}
function fluxImage(id){return portraitLayer('flux-'+id,'water');}
function prepareFluxLeg(cast,target){
 cast.target=target;cast.fromX=p.x;cast.fromY=p.y;
 cast.dir=Math.sign(target.x-p.x)||p.dir;p.dir=cast.dir;
 cast.progress=0;cast.effect=null;cast.nextTrailStep=1;
}
function startWaterFlux(cast,target){
 Object.assign(cast,{hit:true,duration:fluxContacts[9]+.2,trail:[{x:p.x,y:p.y,hit:0,pose:0,dir:p.dir}],index:0,rank:p.jobSkills.waterFlux,power:basicPower()});
 prepareFluxLeg(cast,target);
 leafSound.play('fluxStartVoice');
}
function advanceWaterFlux(cast){
 while(cast.index<10){
  const i=cast.index,at=fluxContacts[i],start=i?fluxContacts[i-1]:0;
  const t=Math.min(1,Math.max(0,(cast.elapsed-start)/(at-start)));
  const u=fluxLegPhase(i,t,.12);
  const m=cast.target,dir=cast.dir;
  const dest=Math.max(35,Math.min(WORLD-35,m.x+dir*(m.king?58:35)));
  cast.progress=t;p.x=cast.fromX+(dest-cast.fromX)*u;
  p.y=cast.fromY+(m.y-cast.fromY)*u-4*(i===0?48:32)*u*(1-u);
  // Record fixed points on each leap even when one update spans several contacts.
  const steps=8;
  while(cast.nextTrailStep<=steps && cast.nextTrailStep/steps<=t+1e-8){
   const step=cast.nextTrailStep++,v=step/steps;
   const travel=fluxLegPhase(i,v,.12);
   cast.trail.push({x:cast.fromX+(dest-cast.fromX)*travel,
    y:cast.fromY+(m.y-cast.fromY)*travel-4*(i===0?48:32)*travel*(1-travel),
    hit:i,pose:Math.min(7,Math.floor(8*fluxLegPhase(i,v,.5))),dir});
  }
  p.vy=0;
  const pre=i===9?fluxFinisherGather+fluxFinisherSlash:Math.min(.20,(at-start)*.44);
  const post=i===9?.20:Math.min(.2,(fluxContacts[i+1]-at)*.44);
  if(cast.elapsed>=at-pre){
   if(!cast.effect){
    cast.effect={kind:'fluxWave',index:i,dir,pre,max:pre+post,life:Math.max(.001,at+post-cast.elapsed)};
    jobFX.push(cast.effect);
   }
   cast.effect.x=m.x;cast.effect.y=m.y-monsterHitHeight(m)*.55;
  }
  if(cast.elapsed+1e-8<at)return;
  if(m.alive){damageMob(m,'waterFlux',dir,cast.power*waterFluxDamage(cast.rank,i)/100,0,false);leafSound.play(i===9?'tideSplash':'danceSplash');}
  cast.index++;
  if(cast.index===10)return;
  const next=fluxTarget();
  if(!next){cast.index=10;cast.duration=cast.elapsed;return;}
  prepareFluxLeg(cast,next);
  if(cast.index===6)leafSound.play('fluxSeventhVoice');
 }
}
function drawFluxTrail(g,x,y,scale,cast){
 const points=cast.trail;
 if(!points||!points.length)return;
 const fade=Math.min(1,Math.max(0,(cast.duration-cast.elapsed)/.20));
 const unit=fieldArtScale.player;
 g.save();g.translate(x,y);g.scale(1/unit,1/unit);
 const baseAlpha=g.globalAlpha*fade;
 const water=fluxImage('leap-water');
 if(water.naturalWidth){
  for(let hit=0;hit<=Math.min(9,cast.index);hit++){
   const first=hit*8;
   const origin=points[first];
   if(!origin)break;
   const tip=points[Math.min(first+4,points.length-1)];
   const dir=points[first+1]?.dir ?? cast.dir;
   const wx=(origin.x+tip.x)*.5,wy=(origin.y+tip.y)*.5;
   if(wx<cam-150||wx>cam+W+150)continue;
   const start=hit?fluxContacts[hit-1]:0;
   const age=Math.max(0,cast.elapsed-start);
   const span=Math.min(.4,fluxContacts[hit]-start+.12);
   const frame=Math.min(7,Math.floor(8*age/span));
   g.save();g.translate(wx-p.x,wy-p.y);g.scale(dir,1);
   g.globalAlpha=baseAlpha*(.42+.5*Math.max(0,1-age/span));
   g.drawImage(water,(frame%4)*160,Math.floor(frame/4)*160,160,160,-24,-126,144,144);
   g.restore();
  }
 }
 for(let n=4;n<points.length;n+=8){
  const q=points[n];
  if(q.x<cam-120||q.x>cam+W+120)continue;
  const art=fluxImage('dash-'+q.hit);
  if(!art.naturalWidth)continue;
  g.save();g.translate(q.x-p.x,q.y-p.y);g.scale(q.dir*unit*scale/.85,unit*scale/.85);
  g.globalAlpha=baseAlpha*(.12+.23/(1+(points.length-n)/12));
  g.drawImage(art,q.pose%4*256,Math.floor(q.pose/4)*256,256,256,-128,-222,256,256);
  g.restore();
 }
 g.restore();
}
function drawFluxBody(g,x,y,scale,cast){
 drawFluxTrail(g,x,y,scale,cast);
 const hit=Math.min(9,cast.index),art=fluxImage('dash-'+hit);
 if(!art.naturalWidth)return false;
 const t=cast.progress;
 const phase=8*fluxLegPhase(hit,t,.5);
 const pose=cast.index===10?7:Math.min(7,Math.floor(phase));
 g.save();g.translate(x,y);g.scale(cast.dir*scale/.85,scale/.85);
 g.drawImage(art,pose%4*256,Math.floor(pose/4)*256,256,256,-128,-222,256,256);g.restore();return true;
}
function drawFluxWave(f){
 if(f.x<cam-420||f.x>cam+W+420)return;
 const image=fluxImage(f.index);if(!image.naturalWidth)return;
 const age=f.max-f.life;
 const frame=Math.max(0,Math.min(11,age<f.pre?Math.floor(6*age/f.pre):6+Math.floor(6*(age-f.pre)/(f.max-f.pre))));
 const [sx,sy,w,h,dx,dy]=fluxRects[f.index][frame];
 ctx.save();ctx.translate(f.x,f.y);ctx.scale(2*f.dir,2);
 ctx.drawImage(image,sx,sy,w,h,dx,dy,w,h);ctx.restore();
}
