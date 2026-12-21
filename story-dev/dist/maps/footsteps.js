'use strict';
// Six walk frames at 10 fps, two contacts per cycle at 260 world units/s.
window.LeafFootsteps=(()=>{
 const floors={
  home:'wood',leafHarbor:'wood',camp:'wood',training:'wood',windhaven:'stone',ruins:'stone',
  crystal:'stone',trial:'stone',darkSanctum:'stone',cave:'stone',
  mistVale:'wet',mapleDusk:'leaves',whisperWood:'leaves'
 };
 let distance=0,side=1,cool=0;
 function reset(){distance=0;side=1;cool=0}
 function emit(kind,map,level){
  leafSound.play('fieldMovement',{kind,level,side,floor:floors[map.storyId]||(map.room?'stone':'grass')});
 }
 function launch(kind){
  distance=0;
  emit(kind,MAPS[p.map],1);
 }
 function tick(map,dt,dx,grounded,impact){
  cool=Math.max(0,cool-dt);
  if(!grounded){distance=0;return}
  if(impact>0){
   emit('land',map,Math.min(1.25,.43+impact/1160));
   distance=0;cool=.14;return;
  }
  if(dx<.001){distance=0;return}
  // First contact follows the push-off. Keep the cooldown on quick reversals.
  if(!distance)distance=54;
  distance+=dx;
  if(distance<78||cool>0)return;
  distance=Math.max(.001,distance%78);
  emit('step',map,1);side=-side;cool=.14;
 }
 function render(cue,at,noise,thump,tone,out){
  const {kind,floor,level,side}=cue;
  if(kind==='winch'){
   for(let i=0;i<8;i++){
    const t=at+i*.164;
    thump(t,.085,240+i*10,95,.061);noise(t,.10,860,.056,'bandpass');
   }
   return;
  }
  if(kind==='bell'){
   for(const n of [76,88,95])tone(n,at,n===76?1.6:.74,n===76?.091:.032,'sine',out,.005);
   return;
  }
  if(kind==='surf'){noise(at,1.9,710,.12,'lowpass',.47,1800,330);return}
  const high=kind==='high',rope=kind==='rope',land=kind==='land',step=kind==='step';
  const pitch=(1+.046*side)*(.975+.05*Math.random());
  const v=level*(step?.57:land?1:.74)*(1+.04*side);
  if(!step&&!land){
   // A short lift, with a longer air trail on high jumps.
   noise(at+.014,high?.34:.211,rope?560:380,high?.17:.138,'bandpass',.053,high?2710:1880,680);
   tone(rope?64:62,at+.019,.105,.042,'sine',out,.008);
   tone(high?74:rope?71:69,at+.059,.155,.031,'sine',out,.012);
   if(high)tone(81,at+.116,.218,.026,'sine',out,.022);
   if(rope){noise(at,.09,2450,.129,'highpass');thump(at,.09,410,180,.099);return}
  }
  thump(at,land?.18:.094,(land?152:187)*pitch,(land?56:83)*pitch,.165*v);
  if(land)noise(at+.023,.19,530,.175*v,'lowpass',.014,1020,265);
  const t=at+(land?.033:.014);
  switch(floor){
   case 'wood':
    thump(t,.107,325*pitch,181*pitch,.132*v);
    noise(at,.069,1320,.185*v,'bandpass');
    tone(side>0?53:51,t,.125,.051*v,'triangle',out,.003);break;
   case 'stone':
    noise(at,.05,2280,.227*v,'bandpass',.003);
    thump(t,.066,475*pitch,210*pitch,.082*v);
    noise(t+.016,.057,950,.116*v,'highpass');break;
   case 'wet':
    noise(t,.128,700,.21*v,'bandpass',.016,2760,960);
    thump(t+.022,.079,820*pitch,478*pitch,.062*v);
    tone(side>0?84:81,t+.044,.075,.031*v,'sine',out,.003);break;
   case 'leaves':
    noise(at,.093,2540,.15*v,'highpass');
    noise(t+.019,.105,3400,.176*v,'bandpass',.016,4200,1470);
    noise(t+.048,.054,1750,.107*v,'bandpass');break;
   default:
    noise(at,.08,620,.208*v,'lowpass',.006,1600,540);
    noise(t,.113,2380,.135*v,'bandpass',.019,2920,1160);
  }
 }
 return Object.freeze({tick,launch,render,reset});
})();
