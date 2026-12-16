'use strict';
// Each contact is tied to the start of a visible stroke. The three strokes repeat once.
const flurryTimes=[0,.055,.110,.180,.260,.330,.410,.485,.560,.635,.710,.790,.860,.940];
const flurryPoses=[0,1,2,3,4,5,6,1,2,3,4,5,6,7];
const flurryFxScale=1.5*1.5;
const flurryUnit=124/176;
const flurryPivot={x:124,y:144};
const flurryFeetY=232;

// Opaque parts of the three contact sprites, measured in eight-pixel strips.
const flurryStrips={"2":[[141,66,144,68],[144,66,152,72],[152,68,160,90],[160,67,168,111],[168,67,176,122],[176,73,184,123],[184,75,192,135],[192,83,200,136],[200,121,208,141],[208,122,216,146],[216,130,224,151],[224,134,232,156],[232,150,240,165],[240,155,248,166],[248,160,256,173],[256,164,264,176],[264,168,272,178],[272,168,280,177],[280,169,288,180],[288,172,296,182],[296,180,304,184],[304,182,307,184]],"4":[[145,167,152,170],[152,164,160,168],[160,162,168,167],[168,152,176,166],[176,148,184,167],[184,147,192,166],[192,142,200,159],[200,139,208,161],[208,137,216,158],[216,138,224,151],[224,132,232,148],[232,127,240,144],[240,122,248,141],[248,116,256,137],[256,92,264,134],[264,90,272,134],[272,84,280,129],[280,58,288,122],[288,57,296,114],[296,54,304,113],[304,53,312,99],[312,48,318,85]],"6":[[152,133,160,136],[160,129,168,138],[168,125,176,144],[176,125,184,144],[184,128,192,145],[192,128,200,145],[200,135,208,142],[208,135,216,148],[216,134,224,148],[224,133,232,150],[232,132,240,150],[240,131,248,149],[248,130,256,149],[256,125,264,149],[264,125,272,148],[272,120,280,147],[280,120,288,147],[288,122,296,146],[296,114,304,145],[304,113,312,143],[312,113,320,141],[320,113,328,138],[328,110,336,134],[336,105,344,128]]};

function drawBladeFlurry(g,x,y,scale,cast){
 const index=flurryTimes.filter(t=>cast.elapsed>=t).length-1;
 const frame=flurryPoses[Math.max(0,index)];
 const sx=frame%4*384,sy=Math.floor(frame/4)*256;
 const body=bladeDancerImage('flurry'),effect=portraitLayer('flurry-fx','blade-dancer');
 const unit=flurryUnit*scale/.85;
 g.save();
 g.translate(x,y);
 g.scale(cast.dir*unit,unit);
 g.imageSmoothingEnabled=false;
 if(body?.naturalWidth)g.drawImage(body,sx,sy,384,256,-flurryPivot.x,-flurryFeetY,384,256);
 g.translate(0,flurryPivot.y-flurryFeetY);
 g.scale(flurryFxScale,flurryFxScale);
 if(effect?.naturalWidth)g.drawImage(effect,sx,sy,384,256,-flurryPivot.x,-flurryPivot.y,384,256);
 g.restore();
}

function advanceBladeFlurry(cast,previous){
 const unit=flurryUnit*fieldArtScale.player;
 const fxUnit=unit*flurryFxScale;
 const pivotY=p.y+(flurryPivot.y-flurryFeetY)*unit;
 for(let i=0;i<flurryTimes.length;i++){
  const strips=flurryStrips[flurryPoses[i]];
  if(!strips||previous>=flurryTimes[i]||cast.elapsed<flurryTimes[i])continue;
  leafSound.play('dualSlash');
  let contact=false;
  for(const m of mobs){
   if(!m.alive)continue;
   const height=monsterHitHeight(m),half=monsterHitHalfWidth(m,height);
   const mx=(m.x-p.x)*cast.dir/fxUnit+flurryPivot.x;
   const top=(m.y-height-pivotY)/fxUnit+flurryPivot.y;
   const bottom=(m.y-pivotY)/fxUnit+flurryPivot.y;
   if(strips.some(([l,t,r,b])=>mx+half/fxUnit>=l&&mx-half/fxUnit<=r&&bottom>=t&&top<=b)){
    damageMob(m,'bladeFlurry',cast.dir,cast.power,0,false);
    contact=true;
   }
  }
  if(contact)leafSound.play('dualContact');
 }
}
