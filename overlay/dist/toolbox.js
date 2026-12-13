// The toolbox follows a short history of the player's motion, including platform jumps.
let toolbox=null;
function updateToolbox(dt){
 if(!isMechanic()){toolbox=null;return;}
 const behind=(distance,dir,x)=>Math.max(20,Math.min(WORLD-20,x-dir*distance));
 if(!toolbox||toolbox.map!==p.map){
  toolbox={map:p.map,x:behind(65,p.dir,p.x),y:p.y,dir:p.dir,trail:[],clock:0,stride:0,row:0,frame:0};
 }
 const pet=toolbox;
 pet.clock+=dt;
 pet.trail.push({t:pet.clock,x:p.x,y:p.y,vy:p.vy,dir:p.dir});
 while(pet.trail.length>1&&pet.trail[1].t<=pet.clock-.18)pet.trail.shift();
 const lead=pet.trail[0];
 const idle=weaponIdleTime-idleStillDuration;
 const catching=idleWeapon==='crossbow'&&idle>=1.36&&idle<2.42&&!action&&!p.vx&&!p.vy;
 const actor=catching?p:lead;
 let goal=behind(catching?48:65,actor.dir,actor.x);
 const ledge=platforms.find(b=>Math.abs(actor.y-b.y)<1&&actor.x>=b.x-12&&actor.x<=b.x+b.w+12);
 if(ledge)goal=Math.max(ledge.x+4,Math.min(ledge.x+ledge.w-4,goal));
 const dx=goal-pet.x;
 const step=dx*(1-Math.exp(-(catching?16:10)*dt));
 pet.x+=step;pet.y=actor.y;
 pet.dir=catching?actor.dir:Math.abs(dx)>4?Math.sign(dx):actor.dir;
 pet.stride+=Math.abs(step);
 pet.row=0;pet.frame=Math.abs(step)>.015?Math.floor(pet.stride/6)%6:0;
 if(catching){
  pet.row=2;pet.frame=[1.36,1.44,1.54,1.68,1.82,2.01].filter(t=>idle>=t).length-1;
 }else if(lead.vy!==0){
  pet.row=1;pet.frame=lead.vy<-480?2:lead.vy<-100?2:lead.vy<130?3:4;
  pet.landing=.09;
 }else if(pet.landing>0){
  pet.row=1;pet.frame=5;pet.landing-=dt;
 }else if(p.vy<0&&lead.vy===0){
  pet.row=1;pet.frame=1;
 }
}
function drawToolbox(){
 if(!toolbox||!isMechanic())return;
 const pet=toolbox,image=portraitLayer('toolbox','mechanic');
 if(!image.naturalWidth)return;
 ctx.save();ctx.translate(pet.x,pet.y);ctx.scale(pet.dir,1);ctx.imageSmoothingEnabled=false;
 ctx.drawImage(image,pet.frame*128,pet.row*128,128,128,-26,-118*52/128,52,52);
 ctx.restore();
 const phase=(weaponIdleTime-idleStillDuration-1.48)/.34;
 if(pet.row!==2||phase<0||phase>=1)return;
 const wrench=portraitLayer('toolbox-wrench','mechanic');
 if(!wrench.naturalWidth)return;
 const x0=p.x-p.dir*33,y0=p.y-76;
 ctx.save();ctx.translate(x0+(pet.x-x0)*phase,y0+(pet.y-24-y0)*phase-19*Math.sin(Math.PI*phase));
 ctx.rotate(p.dir*phase*4);ctx.drawImage(wrench,-7,-10,14,20);ctx.restore();
}
