'use strict';
// Ground movement is silent. Keep jump, landing and harbor cues.
window.LeafFootsteps=(()=>{
 const floors={
  home:'wood',leafHarbor:'wood',camp:'wood',training:'wood',windhaven:'stone',ruins:'stone',
  crystal:'stone',trial:'stone',darkSanctum:'stone',cave:'stone',
  mistVale:'wet',mapleDusk:'leaves',whisperWood:'leaves'
 };
 function reset(){} // Existing map loaders call this hook.
 function emit(kind,map,level){
  leafSound.play('fieldMovement',{kind,level,side:1,floor:floors[map.storyId]||(map.room?'stone':'grass')});
 }
 function launch(kind){
  if(kind!=='step')emit(kind,MAPS[p.map],1);
 }
 function tick(map,dt,dx,grounded,impact){
  if(grounded&&impact>0)emit('land',map,Math.min(1.25,.43+impact/1160));
 }
 function render(cue,at,noise,thump,tone,out){
  const {kind,floor,level,side}=cue;
  if(kind==='step')return;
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
  const high=kind==='high',rope=kind==='rope',land=kind==='land';
  const pitch=(1+.046*side)*(.975+.05*Math.random());
  const v=level*(1+.04*side);
  if(!land){
   // A single springy rise. Keep the floor impact for landing only.
   const start=rope?365:315,end=high?690:rope?600:545;
   thump(at,high?.138:.105,start*pitch,end*pitch,.085*v);
   tone(high?77:rope?75:74,at+(high?.066:.049),high?.114:.087,.032*v,'sine',out,.006);
   noise(at+.006,high?.168:.098,900,.052*v,'bandpass',.018,high?2700:2050,1250);
   if(rope)noise(at,.058,2450,.064*v,'highpass');
   return;
  }
  thump(at,.118,178*pitch,97*pitch,.108*v);
  noise(at+.015,.116,640,.106*v,'lowpass',.01,1070,420);
  const t=at+.023;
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
