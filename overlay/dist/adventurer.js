'use strict';

// The resting silhouette fits a 32 × 48 frame, with its origin at the feet.
const ADVENTURER_HEAD=[
 '......ooooooo.....',
 '....ooHHHHhhhoo...',
 '...oHHhhHHhhhdho..',
 '..oHHhhhHhhhdhdho.',
 '..oHhhhhhhdhhddho.',
 '.oHhhhhhhdsssddho.',
 '.ohhhddhdslsssdo..',
 '.ohhdssdsllsssdo..',
 '..odssllslessseo..',
 '..odssllslelsseo..',
 '...osssssslsrrro..',
 '...ossrsssssssso..',
 '....otssssssmso...',
 '.....ootssssso....',
 '.......ooooo......'
];
const ADVENTURER_TUNIC=[
 '...ooooooo...',
 '..ocllcllco..',
 '.olcslllscco.',
 '.olccslsccdo.',
 '.occllslcddo.',
 '.occlllscddo.',
 '.occlccssddo.',
 '.occlcccsddo.',
 '.odddcccsddo.',
 '.obbbbbbbbbo.',
 '.obbbggbbbbo.',
 '.olccggccddo.',
 '.occccccdddo.',
 '..ooooooooo..'
];
const ADVENTURER_BOOT=[
 '.ooo.',
 '.opp.',
 '.opl.',
 '.opl.',
 '.opd.',
 '.opd.',
 'oopdo',
 'obboo',
 'ooooo'
];

function drawAdventurerHairpin(pixel,x,y,unit){
 pixel(x,y+unit,4*unit,2*unit,'#34473c');
 pixel(x+unit,y,3*unit,2*unit,'#a7cc78');
 pixel(x+2*unit,y,2*unit,unit,'#e9efb1');
}

function drawAdventurer(g,x,y,scale,walk,pose){
 const facing=pose?.dir??(g===ctx?p.dir:1);
 const unit=g===ctx?3*scale/.85:Math.min(3*scale/.85,(y-4)/46);
 const stride=walk?Math.sin(walk):0;
 const front=Math.round(stride*2),step=walk?Math.round(Math.abs(stride)*2):0;
 const airborne=g===ctx&&Math.abs(p.vy)>40;
 const progress=pose?Math.min(1,pose.elapsed/pose.duration):0;
 const swing=pose?Math.sin(progress*Math.PI):0;
 const punch=pose?.kind==='punch';
 const throwing=pose?.kind==='rock';
 const coat=custom.outfit,hair=custom.hair;
 const line='#32323c',skin='#efbf99',shadow='#c78972',shine='#ffe0b1';
 const skinPalette={o:line,s:skin,l:shine,t:shadow,r:'#dc957f',e:'#34333f',m:'#a46d5c'};
 const headPalette={...skinPalette,h:hair,H:shade(hair,37),d:shade(hair,-25)};
 const tunicPalette={o:line,c:coat,l:shade(coat,32),d:shade(coat,-25),s:'#ecdebd',b:'#756053',g:'#e7ba74'};
 const bootPalette={o:line,p:'#586277',l:'#7b8790',d:'#444b63',b:'#8f6b5d'};

 g.save();
 g.translate(Math.round(x/2)*2,Math.round(y/2)*2);
 g.scale(facing*unit,unit);
 const pixel=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
 if(!airborne)pixel(-8,-1,16,1,'#38554855');

 const bob=airborne?-1:-step;
 if(Number(custom.style)===2){
  pixel(-10,-34+bob,5,20,line);pixel(-9,-32+bob,4,16,hair);
  pixel(6,-33+bob,4,18,line);pixel(6,-32+bob,3,13,shade(hair,-18));
  pixel(-8,-28+bob,1,9,shade(hair,30));
 }
 const tuck=airborne?2:0;
 sprite(g,ADVENTURER_BOOT,-6-front,-10-tuck,1,bootPalette);
 sprite(g,ADVENTURER_BOOT,1+front,-9-tuck-Math.max(0,-front),1,bootPalette);

 // Far sleeve and hand move opposite the forward leg.
 pixel(-8-front,-20+bob,4,8,line);
 pixel(-7-front,-19+bob,3,4,shade(coat,-20));
 pixel(-7-front,-15+bob,2,2,shadow);
 sprite(g,ADVENTURER_TUNIC,-6,-24+bob,1,tunicPalette);
 pixel(-2,-27+bob,6,4,line);
 pixel(-1,-27+bob,4,3,shadow);

 const handX=Math.round(7+front+(pose?swing*(punch?11:5):0));
 const handY=Math.round(-14+bob-(pose?swing*(throwing?8:punch?3:4):0));
 for(let i=0;i<=5;i++){
  const t=i/5,xx=Math.round(4+(handX-4)*t),yy=Math.round(-20+bob+(handY+20-bob)*t);
  pixel(xx,yy,4,4,line);
  pixel(xx+1,yy+1,2,2,t<.65?coat:skin);
 }
 pixel(handX,handY,4,4,line);
 pixel(handX+1,handY+1,2,2,shine);
 if(throwing&&progress<.34){
  pixel(handX+3,handY-4,5,5,'#59656b');
  pixel(handX+4,handY-4,2,2,'#bdc3ae');
 }
 if(pose?.kind==='basic'){
  g.save();
  g.translate(handX+2,handY+1);
  g.rotate(-.43+progress*1.95);
  pixel(0,-10,3,9,line);pixel(1,-11,1,9,'#bfe1db');
  pixel(2,-8,1,6,'#8fb9b3');pixel(-1,-2,5,1,'#d2aa70');
  g.restore();
 }

 sprite(g,ADVENTURER_HEAD,-9,-41+bob,1,headPalette);
 if(custom.gender==='female')drawAdventurerHairpin(pixel,-6,-34+bob,1);
 if(Number(custom.style)===1){
  pixel(-5,-42+bob,2,4,hair);pixel(-1,-43+bob,2,4,shade(hair,26));
  pixel(2,-42+bob,2,4,hair);
 }
 g.restore();
}

// Full-resolution layers share a 611 × 1507 canvas and the same foot anchor.
const ADVENTURER_LAYERS=typeof Image==='undefined'?null:Object.fromEntries(
 ['head','leg-back','leg-front','torso','sword-arm','sword'].map(part=>{
  const asset=new Image();
  asset.src='assets/adventurer/'+part+'.png';
  return [part,asset];
 })
);

// Sword angles are relative to its downward resting grip direction.
const ADVENTURER_SWING=[
 [0,0,0,0,0], [.23,.36,-.10,-20,.62], [.36,-.54,.10,12,-.94],
 [.55,-.83,.14,22,-1.06], [.72,-.45,.055,10,-.55], [1,0,0,0,0]
];

function adventurerSwing(progress){
 const index=ADVENTURER_SWING.findIndex(frame=>frame[0]>=progress);
 if(index<=0)return ADVENTURER_SWING[index===0?0:ADVENTURER_SWING.length-1].slice(1);
 const from=ADVENTURER_SWING[index-1],to=ADVENTURER_SWING[index];
 const t=(progress-from[0])/(to[0]-from[0]);
 return from.slice(1).map((value,i)=>value+(to[i+1]-value)*t);
}

function adventurerLayerPose(walk,pose,airborne,clock){
 const stride=walk?Math.sin(walk):0;
 const progress=pose?Math.min(1,pose.elapsed/pose.duration):0;
 const punch=pose?.kind==='punch',throwing=pose?.kind==='rock';
 const strike=pose?Math.sin(progress*Math.PI):0;
 const [sword,lean,reach,arm]=pose?.kind==='basic'?adventurerSwing(progress):[
  stride*.07,punch?strike*.15:0,punch?strike*58:0,
  punch?-strike*1.35:throwing?(progress<.45?1.8:-1.3)*strike:stride*.17
 ];
 return {
  bob:airborne?-28:walk?-Math.abs(stride)*19:-6*(1+Math.sin(clock*4)),
  lean:lean+(walk ? .075 : 0),
  backLeg:airborne ? .24 :stride*.30,
  frontLeg:airborne ? -.24 :-stride*.30,
  sword,
  arm,
  reach,
  showSword:pose?.kind!=='punch'&&pose?.kind!=='rock'
 };
}

const ADVENTURER_VARIANTS=new Map();

function adventurerVariantImage(base,key){
 if(!key)return ADVENTURER_LAYERS[base];
 const id=base+'-'+key;
 if(!ADVENTURER_VARIANTS.has(id)){
  const image=new Image();
  image.src='assets/adventurer/'+id+'.png';
  ADVENTURER_VARIANTS.set(id,image);
 }
 return ADVENTURER_VARIANTS.get(id);
}

function adventurerVariant(base,key){
 const image=adventurerVariantImage(base,key);
 return image.complete&&image.naturalWidth?image:ADVENTURER_LAYERS[base];
}

function adventurerAppearance({style,hair,outfit}){
 const shape=[0,1,2].includes(Number(style))?Number(style):0;
 const color=Math.max(0,['#654b49','#e5be7b','#9b778f','#4a6572'].indexOf(hair));
 const cloth=Math.max(0,['#7c9f83','#cf8a91','#7b9bb6','#b49ac7'].indexOf(outfit));
 return {head:shape||color?shape+'-'+color:null,tunic:cloth||null};
}

function drawLayeredAdventurer(g,x,y,scale,walk,pose){
 if(!ADVENTURER_LAYERS||!Object.values(ADVENTURER_LAYERS).every(img=>img.complete&&img.naturalWidth))return false;
 const facing=pose?.dir??(g===ctx?p.dir:1);
 const height=g===ctx?124*scale/.85:Math.min(y-4,124*scale/.85);
 const unit=height/1507;
 const frame=adventurerLayerPose(walk,pose,g===ctx&&Math.abs(p.vy)>40,time);
 const {sword}=ADVENTURER_LAYERS;
 const appearance=adventurerAppearance(custom);
 const head=adventurerVariant('head',appearance.head);
 const torso=adventurerVariant('torso',appearance.tunic);
 const arm=adventurerVariant('sword-arm',appearance.tunic);
 g.save();
 g.imageSmoothingEnabled=true;
 g.imageSmoothingQuality='medium';
 g.translate(x,y);
 if(g===ctx&&!pose&&!walk&&!p.vy&&!adventurerLandingTime&&adventurerHitTime>0)g.rotate(-facing*adventurerHitTime*.65);
 g.scale(facing*unit,unit);
 g.translate(-295,-1507);
 for(const [part,pivot,angle] of [['leg-back',232,frame.backLeg],['leg-front',353,frame.frontLeg]]){
  g.save();
  g.translate(pivot,1045);g.rotate(angle);g.translate(-pivot,-1045);
  g.drawImage(ADVENTURER_LAYERS[part],0,0);
  g.restore();
 }
 g.translate(287+frame.reach,1054+frame.bob);g.rotate(frame.lean);g.translate(-287,-1054);
 g.drawImage(torso,0,0);
 g.save();
 g.translate(428,671);g.rotate(frame.arm);g.translate(-428,-671);
 if(frame.showSword){
  g.save();
  g.translate(490,988);g.rotate(frame.sword);g.translate(-490,-988);
  g.drawImage(sword,0,0);
  g.restore();
 }
 g.drawImage(arm,0,0);
 g.restore();
 g.drawImage(head,0,0);
 if(custom.gender==='female')drawAdventurerHairpin((x,y,w,h,color)=>block(g,x,y,w,h,color),136,231,14);
 g.restore();
 return true;
}


const adventurerActionHeights={attack:[310,310],jump:[317,307],punch:[333,332],rock:[324,322],idle:[338,334]};
function adventurerClipVersion(state,fallback){
 if(['punch','rock','idle'].includes(state))return '?v=novice-side-six';
 return adventurerActionHeights[state]?'?v=novice-action-2':state==='walk'?'?v=novice-six':fallback;
}
const ADVENTURER_CLIPS=typeof Image==='undefined'?null:Object.fromEntries(
 ['idle','hit','walk','attack','jump','punch','rock'].map(state=>{
  const image=new Image();
  image.src='assets/adventurer/motion/'+state+'.webp'+adventurerClipVersion(state,'?v=male-rework');
  return [state,image];
 })
);
const FEMALE_ADVENTURER_CLIPS=typeof Image==='undefined'?null:Object.fromEntries(
 Object.keys(ADVENTURER_CLIPS).map(state=>{
  const image=new Image();
  image.src='assets/adventurer/motion/female/'+state+'.webp'+adventurerClipVersion(state,'?v=entry');
  return [state,image];
 })
);
let adventurerHitTime=0;
let adventurerLandingTime=0;

let playerHitFlashUntil=0;
function recordAdventurerHit(amount){
 if(!(amount>0))return;
 playerHitFlashUntil=time+.48;
 leafSound.play('playerHurt');
 if(!action&&!p.vx&&!p.vy&&!adventurerLandingTime&&(!p.job||p.job==='fighter'))adventurerHitTime=.32;
}

function adventurerMotionFrame(walk,attack,vertical,hit,clock,airborne=false,landing=false,female=false){
 if(attack){
  const impact=attack.impactAt??.12;
  const state=attack.kind==='basic'?'attack':attack.kind;
  const contact=3;
  const count=state==='attack'?7:6;
  const index=attack.elapsed<impact?Math.floor(contact*attack.elapsed/impact):
   Math.min(count-1,contact+Math.floor((count-contact)*(attack.elapsed-impact)/(attack.duration-impact)));
  return {state,index};
 }
 if(airborne||vertical<-45)return {state:'jump',index:vertical<-580?0:vertical<-400?1:vertical<-140?2:vertical<140?3:vertical<380?4:5};
 if(landing)return {state:'jump',index:6};
 if(walk)return {state:'walk',index:Math.floor(clock*10)%6};
 if(hit>0)return {state:'hit',index:female?(hit>.24?1:hit>.12?2:3):(hit>.24?0:hit>.15?1:hit>.07?2:3)};
 return {state:'idle',index:Math.floor(clock*3)%6};
}

function drawApprovedAdventurer(g,x,y,scale,walk,attack){
 const appearance=adventurerAppearance(custom);
 const female=custom.gender==='female';
 const clips=female?FEMALE_ADVENTURER_CLIPS:ADVENTURER_CLIPS;
 // The full-frame art represents the default appearance. Layered art supports custom variants.
 const defaultHead=female?'2-0':null;
 if(!clips||appearance.head!==defaultHead||appearance.tunic||
  (attack&&!['basic','punch','rock'].includes(attack.kind)))return false;
 const inWorld=g===ctx;
 const airborne=inWorld&&p.y<GROUND-.01&&!platforms.some(b=>
  Math.abs(p.y-b.y)<.01&&p.x>b.x-12&&p.x<b.x+b.w+12);
 const pose=adventurerMotionFrame(walk,attack,inWorld?p.vy:0,inWorld?adventurerHitTime:0,time,airborne,inWorld&&adventurerLandingTime>0,female);
 const clip=clips[pose.state];
 if(!clip.complete||!clip.naturalWidth)return pose.state==='walk';
 const heights=adventurerActionHeights[pose.state];
 const [width,height,anchorX,anchorY,artHeight]=heights?[400,400,200,380,heights[female?1:0]]:pose.state==='walk'?[320,360,160,350,female?330:333]:[300,320,150,290,206];
 const unit=Math.min(124*scale/.85,inWorld?Infinity:y-4)/artHeight;
 const facing=inWorld?(attack?.dir??p.dir):1;
 g.save();
 g.imageSmoothingEnabled=false;
 g.imageSmoothingQuality='medium';
 g.translate(x,y);
 g.scale(facing,1);
 g.drawImage(clip,width*pose.index,0,width,height,
  -anchorX*unit,-anchorY*unit,width*unit,height*unit);
 g.restore();
 return true;
}

const frontArt=new Map();

function portraitLayer(id,folder='adventurer/portrait'){
 const path='assets/'+folder+'/'+id+'.webp';
 if(!frontArt.has(path)){
  const image=new Image();
  const newStaffMotion=folder==='mage'&&/^(male|female)-staff-(walk|jump|punch|rock)$/.test(id);
  const distanceMotion=folder==='mage'&&/^(male|female)-distanceStaff-(walk|jump|rock|punch)$/.test(id);
  const bookMotion=folder==='mage'&&/^(male|female)-spellbook-(walk|jump|rock|punch)$/.test(id);
  image.src=path+(folder==='water'&&['walk','rock','punch','jump'].includes(id)?'?v=frames-2':bookMotion?'?v=spellbook-actions':distanceMotion?'?v=distance-arm-motion':newStaffMotion?'?v=staff-motion-v4':path==='assets/adventurer/portrait/female-front.webp'?'?v=novice':path==='assets/warrior/female-greatsword-walk.webp'?'?v=2':'');
  frontArt.set(path,image);
 }
 return frontArt.get(path);
}

function adventurerPortraitImages(){
 if(typeof Image==='undefined')return [];
 const {head,tunic}=adventurerAppearance(custom);
 return [portraitLayer('outfit-'+(tunic??0)),portraitLayer('head-'+(head??'0-0'))];
}

function drawAdventurerPortrait(g,x,y,height=232){
 const layers=adventurerPortraitImages();
 if(!layers.length)return false;
 // Keep the frontal preview while a newly selected variation loads.
 const defaults=defaultPortraitImages();
 if(!defaults.every(image=>image.complete&&image.naturalWidth))return false;
 const width=height*692/1400;
 g.save();
 g.imageSmoothingEnabled=true;
 g.imageSmoothingQuality='medium';
 layers.forEach((image,i)=>{
  const ready=image.complete&&image.naturalWidth?image:defaults[i];
  g.drawImage(ready,x-width/2,y-height,width,height);
 });
 if(custom.gender==='female'){
  drawAdventurerHairpin((x,y,w,h,color)=>block(g,x,y,w,h,color),
   x-width/2+width*.36,y-height+height*.14,height*.01);
 }
 g.restore();
 return true;
}


function noviceFrontPortrait(){
 if(typeof Image==='undefined'||p.job)return null;
 const appearance=adventurerAppearance(custom);
 const female=custom.gender==='female';
 return appearance.head===(female?'2-0':null)&&!appearance.tunic?portraitLayer(female?'female-front':'male-front'):null;
}

function equippedFrontImage(){
 if(isMechanic())return typeof Image==='undefined'?null:portraitLayer(custom.gender+'-front','mechanic');
 if(isHeavyArcher())return heavyArcherImage('front');
 if(isShadowArcher())return shadowArcherImage('front');
 if(isPaladin())return paladinImage("front");
 if(isBladeDancer())return bladeDancerImage("front");
 if(isDarkKnight())return darkKnightImage("front");
 if(p.job==='water')return typeof Image==='undefined'?null:portraitLayer('front','water');
 if(p.job==='mage')return mageAppearanceImage('front');
 if(isBreaker())return fighterImage('breaker-front');
 if(isWildcard())return fighterImage('wild-front');
 if(isQiMaster())return fighterImage('qi-front');
 if(p.job==='fighter')return fighterEquipmentArt(true)??fighterImage('front');
 if(p.job==='archer'){
  const weapon=p.equipment?.weapon;
  if(typeof Image==='undefined'||!Object.hasOwn(JOB_ITEMS.archer,weapon))return null;
  const gender=custom.gender==='female'?'female':'male';
  return portraitLayer(gender+'-'+weapon,'archer');
 }
 if(p.job!=='warrior')return noviceFrontPortrait();
 return warriorImage(false);
}

function warriorImage(side){
 const weapon=p.equipment?.weapon;
 if(typeof Image==='undefined')return null;
 const stance=['greatsword','dualBlades','swordShield'].includes(weapon)?weapon:'unarmed';
 const gender=custom.gender==='female'?'female':'male';
 return portraitLayer(gender+'-'+stance+(side&&stance!=='unarmed'?'-side':''),'warrior');
}

function unarmedBasicFrame(pose){
 const impact=pose.impactAt??.12;
 return pose.elapsed<impact?Math.min(2,Math.floor(pose.elapsed/impact*3)):
  3+Math.min(2,Math.floor((pose.elapsed-impact)/(pose.duration-impact)*3));
}

function drawUnarmedWarrior(g,x,y,scale,walk,pose){
 if(typeof Image==='undefined')return false;
 let motion,frame;
 if(pose?.kind==='basic'){
  motion='basic';
  frame=unarmedBasicFrame(pose);
 }else if(pose)return false;
 else if(p.vy||adventurerLandingTime){
  motion='jump';
  frame=p.vy<-590?0:p.vy<-410?1:p.vy<-130?2:p.vy<150&&p.vy!==0?3:p.vy!==0?4:5;
 }else if(walk){
  motion='walk';frame=Math.floor(time*12)%8;
 }else return false;
 const image=portraitLayer((custom.gender==='female'?'female':'male')+'-unarmed-'+motion,'warrior');
 if(!image.complete||!image.naturalWidth)return false;
 const columns=motion==='walk'?4:3;
 const unit=124*scale/(.85*(motion==='walk'?415:460));
 g.save();g.translate(x,y);g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,(frame%columns)*512,Math.floor(frame/columns)*512,512,512,-256*unit,-492*unit,512*unit,512*unit);
 g.restore();
 return true;
}

const greatswordBodyHeight={
 male:{walk:348,jump:365,down:310,up:310,rock:450,punch:416,doubleAttack:295,megaSlash:290,ironGuard:440},
 female:{walk:310,jump:405,down:316,up:316,rock:443,punch:416,doubleAttack:340,megaSlash:300,ironGuard:418}
};

const megaSlashFrames=[0,.10,.22,.33,.48,.60,.68,.80];
const megaChargeStart=.33,megaPingAt=.56;
const greatswordDoubleFrames=[0,.11,.20,.295,.36,.43,.495,.56];
const greatswordFrameStarts=[0,.27,.49,.68,.80,.88];

const greatswordSwingStart={down:.72,up:.67};
function drawGreatswordTrail(g,pose,scale){
 const trail=portraitLayer('greatsword-trail','warrior');
 const motion=pose.greatswordMotion;
 const progress=pose.elapsed/pose.duration;
 const start=greatswordSwingStart[motion];
 if(!trail.complete||!trail.naturalWidth||progress<start)return;
 const phase=(progress-start)/(1-start);
 const column=phase<.22?0:phase<.72?1:2;
 const size=178*scale/.85;
 g.globalAlpha=.65*(column===2?Math.min(1,(1-phase)*4):1);
 g.drawImage(trail,column*512,motion==='up'?512:0,512,512,-size*.39,-size*.90,size,size);
 g.globalAlpha=1;
}

function drawGreatswordMotion(g,x,y,scale,walk,pose){
 let motion,frame;
 if(pose?.kind==='basic'){
  motion=pose.greatswordMotion||'down';
  frame=greatswordFrameStarts.filter(start=>pose.elapsed>=start*pose.duration).length-1;
 }else if(pose?.kind==='ironGuard'){
  motion='ironGuard';
  frame=ironGuardFrames.filter(start=>pose.elapsed>=start).length-1;
 }else if(pose?.greatswordMega){
  motion='megaSlash';
  frame=megaSlashFrames.filter(start=>pose.elapsed>=start).length-1;
 }else if(pose?.greatswordDouble){
  motion='doubleAttack';
  frame=greatswordDoubleFrames.filter(start=>pose.elapsed>=start).length-1;
 }else if(pose?.kind==='rock'||pose?.kind==='punch'){
  motion=pose.kind;
  frame=Math.min(5,Math.floor(6*pose.elapsed/pose.duration+1e-8));
 }else if(pose)return false;
 else if(p.vy||adventurerLandingTime){
  motion='jump';
  frame=p.vy<-590?0:p.vy<-410?1:p.vy<-130?2:p.vy<150&&p.vy!==0?3:p.vy!==0?4:5;
 }else if(walk){
  motion='walk';
  frame=Math.floor(time*9)%6;
 }else return false;
 if(typeof Image==='undefined')return true;
 const gender=custom.gender==='female'?'female':'male';
 const image=isDarkKnight()?darkKnightImage(motion):portraitLayer(gender+'-greatsword-'+motion+(pose?.kind==='basic'?'-v2':''),'warrior');
 if(!image.complete||!image.naturalWidth)return true;
 const unit=124*scale/(.85*greatswordBodyHeight[gender][motion]);
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 if(pose?.greatswordDouble){
  const trail=portraitLayer('double-trail','warrior');
  if(frame>=3&&trail.complete&&trail.naturalWidth){
   const col=Math.min(3,frame-3),sw=trail.naturalWidth/4,sh=trail.naturalHeight;
   const size=156*scale/.85;
   g.save();
   g.globalAlpha*=frame===7?.30:.86;
   g.drawImage(trail,col*sw,0,sw,sh,-size*.32,-size*1.05,size,size*1.1);
   g.restore();
  }
 }
 if(pose?.greatswordMotion)drawGreatswordTrail(g,pose,scale);
 const columns=(motion==='doubleAttack'||motion==='megaSlash')?4:3;
 if(isDarkKnight())drawDarkKnightFrame(g,image,motion==='ironGuard'?Math.min(7,Math.floor(8*pose.elapsed/pose.duration)):frame,124*scale/.85);
 else g.drawImage(image,frame%columns*1024,Math.floor(frame/columns)*640,1024,640,-512*unit,-620*unit,1024*unit,640*unit);
 if(pose?.greatswordMega&&pose.elapsed>=megaChargeStart&&pose.elapsed<megaSlashFrames[5]){
  const charge=portraitLayer('mega-charge-v2','warrior');
  if(charge.complete&&charge.naturalWidth){
   const column=pose.elapsed>=megaPingAt?3:pose.elapsed>=.50?2:pose.elapsed>=.41?1:0;
   const tipX=(gender==='female'?-239:-243)*unit;
   const tipY=(gender==='female'?-168:-151)*unit;
   const width=charge.naturalWidth/4;
   g.drawImage(charge,column*width,0,width,charge.naturalHeight,tipX-74,tipY-74,148,148);
  }
 }
 g.restore();
 return true;
}

const dualBladeAttacks=['leftSlash','rightSlash','leftThrust','rightThrust'];
const dualBladeImpactFrame=3;
const dualMegaFrames=[0,.08,.16,.25,.36,.42,.49,.57];
const dualDoubleFrames=[0,.07,.125,.17,.215,.255,.315,.38];
const dualBladeBodyHeight={
 male:{walk:405,slash:322,thrust:332,double:414,mega:414,ironGuard:403,jump:259,rock:254,punch:265},
 female:{walk:413,slash:323,thrust:325,double:408,mega:407,ironGuard:402,jump:258,rock:260,punch:260}
};

function drawDualBladeMotion(g,x,y,scale,walk,pose){
 const variant=pose?.dualBladeAttack;
 const guarding=pose?.kind==='ironGuard';
 const skill=pose?.dualBladeSkill?pose.kind:null;
 const jumping=!pose&&(p.vy||adventurerLandingTime);
 if(!guarding&&!pose?.dualMega&&!skill&&!jumping&&!pose?.dualDouble&&variant===undefined&&(!walk||pose))return false;
 if(typeof Image==='undefined')return false;
 const gender=custom.gender==='female'?'female':'male';
 const motion=guarding?'ironGuard':pose?.dualMega?'mega':skill||(jumping?'jump':pose?.dualDouble?'double':variant===undefined?'walk':variant.endsWith('Slash')?'slash':'thrust');
 const classArt=isBladeDancer()&&(variant!==undefined||guarding||pose?.dualDouble||pose?.dualMega);
 const image=classArt?bladeDancerImage(motion):portraitLayer(gender+'-dualBlades-'+motion,'warrior');
 if(!image.complete||!image.naturalWidth)return true;
 const unit=124*scale/(.85*dualBladeBodyHeight[gender][motion]);
 let column,row;
 if(jumping){
  column=p.vy<-610?0:p.vy<-485?1:p.vy<-210?2:p.vy<95&&p.vy!==0?3:p.vy!==0?4:5;
  row=0;
 }else if(skill){
  column=Math.min(5,Math.floor(pose.elapsed/pose.duration*6+1e-8));
  row=0;
 }else if(guarding){
  const frame=[0,.075,.145,ironGuardFrames[4],.45,.525].filter(start=>pose.elapsed>=start).length-1;
  column=frame%3;
  row=Math.floor(frame/3);
 }else if(motion==='mega'){
  const frame=dualMegaFrames.filter(start=>pose.elapsed>=start).length-1;
  column=frame%4;row=Math.floor(frame/4);
 }else if(motion==='walk'||motion==='double'){
  const frame=pose?.dualDouble?dualDoubleFrames.filter(start=>pose.elapsed>=start).length-1:Math.floor(time*12)%8;
  column=frame%4;
  row=Math.floor(frame/4);
 }else{
  column=Math.min(5,Math.floor(pose.elapsed/pose.duration*6+1e-8));
  row=variant.startsWith('right')?1:0;
 }
 g.save();
 g.translate(x,y);g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 const cell=classArt&&variant===undefined?256:512;
 g.drawImage(image,column*cell,row*cell,cell,cell,-256*unit,-492*unit,512*unit,512*unit);
 g.restore();
 return true;
}

const swordShieldSlashPhase=.5;
const swordShieldGuardFrames=[0,.075,.145,.215,.4,.49];
const swordShieldGuardHeight={male:452,female:449};
const shieldMegaFrames=[0,.08,.16,.29,.46,.52,.58,.68];
const shieldDoubleFrames=[0,.065,.13,.175,.215,.255,.315,.38];

function drawSwordShieldMotion(g,x,y,scale,walk,pose){
 if(typeof Image==='undefined')return false;
 const guarding=pose?.kind==='ironGuard';
 const motion=guarding?'ironGuard':pose?.shieldMega?'mega':pose?.shieldDouble?'double':pose?.swordShieldBasic?'slash':pose?.swordShieldSkill?pose.kind:pose?null:
  p.vy||adventurerLandingTime?'jump':walk?'walk':null;
 if(!motion)return false;
 const gender=custom.gender==='female'?'female':'male';
 const paladin=isPaladin()&&(guarding||pose?.shieldDouble||pose?.shieldMega);
 const image=paladin?paladinImage(motion):portraitLayer(gender+'-swordShield-'+motion,'warrior');
 if(!image.complete||!image.naturalWidth)return false;
 const height=guarding?swordShieldGuardHeight[gender]:motion==='mega'?414:motion==='double'?(gender==='male'?430:416):motion==='slash'?392:motion==='walk'?414:gender==='female'?273:276;
 const unit=124*scale/(.85*height);
 let frame;
 if(guarding)frame=swordShieldGuardFrames.filter(start=>pose.elapsed>=start).length-1;
 else if(motion==='mega')frame=shieldMegaFrames.filter(start=>pose.elapsed>=start).length-1;
 else if(motion==='double')frame=shieldDoubleFrames.filter(start=>pose.elapsed>=start).length-1;
 else if(motion==='walk')frame=Math.floor(time*12)%8;
 else if(motion==='jump')frame=p.vy<-610?0:p.vy<-485?1:p.vy<-210?2:p.vy<95&&p.vy!==0?3:p.vy!==0?4:5;
 else frame=Math.min(5,Math.floor(pose.elapsed/pose.duration*6+1e-8));
 const columns=motion==='walk'||motion==='double'||motion==='mega'?4:guarding||motion==='slash'?3:6;
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 if(paladin)drawPaladinSkillFrame(g,image,frame,columns,scale);
 else g.drawImage(image,frame%columns*512,Math.floor(frame/columns)*512,512,512,-256*unit,-492*unit,512*unit,512*unit);
 if(motion==='mega'&&frame>=2&&frame<4){
  const charge=portraitLayer('shield-mega-charge','warrior');
  if(charge.complete&&charge.naturalWidth){
   const progress=(pose.elapsed-shieldMegaFrames[2])/(shieldMegaFrames[4]-shieldMegaFrames[2]);
   const stage=Math.min(3,Math.floor(progress*4));
   g.drawImage(charge,stage%2*640,Math.floor(stage/2)*640,640,640,-41*scale/.85,-93*scale/.85,65*scale/.85,65*scale/.85);
  }
 }
 if(motion==='slash'){
  const progress=pose.elapsed/pose.duration-swordShieldSlashPhase;
  if(progress>=0&&progress<.27){
   g.globalAlpha*=.78*(1-progress/.27);
   g.fillStyle='#dfedf0';
   const ratio=scale/.85;
   g.scale(ratio,ratio);
   g.beginPath();
   g.moveTo(45,-86);
   g.quadraticCurveTo(88,-66,72,-35);
   g.quadraticCurveTo(79,-62,45,-86);
   g.fill();
  }
 }
 g.restore();
 return true;
}

const paladinBasicViews=['basic-slash','basic-rise','basic-thrust'];
let nextPaladinBasic=0;
let heavyBasicIndex=0;
const heavyRestTimes=[0,.18,.36,.56,1.18,2.25,2.6,2.82];
const heavySkillViews=['twinShot','keenEye','piercingShot','windStep','arrowRain'];
const heavyViews=['front','side','walk','rock','punch','jump','basic','finish','rest','siege','five','bloom','charge-eight','charge-hold-1','charge-hold-2','charge-hold-3','sky-bomb','march-0','march-1','march-2',...heavySkillViews];
const paladinPrayerDuration=2.4;
const idleStillDuration=5;
const weaponIdleMotionDuration=1;
const warriorIdleFrames=[0,.13,.29,.46,.63,.82];
const warriorIdleHeight={
 male:{greatsword:648,dualBlades:444,swordShield:609},
 female:{greatsword:647,dualBlades:464,swordShield:467}
};
let weaponIdleTime=0;
let idleWeapon=null;

function updateWeaponIdle(dt){
 const weapon=p.job==='warrior'||(p.job==='mage'&&['staff','distanceStaff','spellbook','orb','broom'].includes(p.equipment?.weapon))||(p.job==='archer'&&['shortbow','longbow','crossbow'].includes(p.equipment?.weapon))?p.equipment?.weapon:null;
 if(weapon!==idleWeapon||!weapon||action||p.vx||p.vy||
    adventurerLandingTime>0||time<playerHitFlashUntil){
  weaponIdleTime=0;
 }else if(weapon==='crossbow'&&isMechanic()){
  const previous=weaponIdleTime;
  const duration=idleStillDuration+mechanicIdleDuration;
  weaponIdleTime=(previous+dt)%duration;
  for(const [at,cue] of [[.42,'wrenchTurn'],[.84,'wrenchTurn'],[1.82,'wrenchDrop'],[2.01,'wrenchBounce']]){
   const eventTime=idleStillDuration+at;
   if(previous<eventTime&&previous+dt>=eventTime)leafSound.play(cue);
  }
 }else{
  weaponIdleTime=(weaponIdleTime+dt)%(idleStillDuration+(weapon==='shortbow'&&isShadowArcher()?shadowIdleCycle-idleStillDuration:weapon==='swordShield'&&isPaladin()?paladinPrayerDuration:weapon==='broom'?2.4:weapon==='orb'?orbIdleDuration:weapon==='spellbook'?spellbookIdleDuration:weapon==='staff'?staffIdleDuration:weapon==='longbow'?(isHeavyArcher()?3.05:longbowIdleDuration):weaponIdleMotionDuration));
 }
 idleWeapon=weapon;
}

function drawWarriorIdle(g,x,y,scale,weapon){
 if(!weapon||typeof Image==='undefined')return false;
 const gender=custom.gender==='female'?'female':'male';
 const bodyHeight=warriorIdleHeight[gender][weapon];
 if(!bodyHeight)return false;
 const image=portraitLayer(gender+'-'+weapon+'-idle','warrior');
 if(weapon!==idleWeapon||weaponIdleTime<idleStillDuration||
    !image.complete||!image.naturalWidth)return false;
 const elapsed=weaponIdleTime-idleStillDuration;
 const frame=warriorIdleFrames.filter(start=>elapsed>=start).length-1;
 const width=image.naturalWidth/3,height=image.naturalHeight/2;
 const unit=124*scale/(.85*bodyHeight);
 g.save();
 g.translate(x,y);
 g.scale(p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,frame%3*width,Math.floor(frame/3)*height,width,height,
  -width*unit/2,-(height-12)*unit,width*unit,height*unit);
 g.restore();
 return true;
}

// Exposure times and the foot anchor come from the approved 18-frame animation.
const twinMoonFrames=[0,.14,.27,.39,.47,.54,.60,.66,.73,.79,.85,.90,.96,1.01,1.06,1.11,1.16,1.24];
const shortBladeSpinFrames=[0,.27,.60,.66,.73,.79,.85,.96,1.06,1.11,1.16,1.24];
const twinMoonDuration=1.60;
function drawTwinMoon(g,x,y,scale,pose){
 if(typeof Image==='undefined')return false;
 const gender=custom.gender==='female'?'female':'male';
 const weapon=pose.spinWeapon??p.equipment?.weapon;
 const great=weapon==='greatsword';
 const dancer=isBladeDancer()&&weapon==='dualBlades';
 const paladin=isPaladin()&&weapon==='swordShield';
 const image=paladin?paladinImage('twinMoon'):dancer?bladeDancerImage('twinMoon'):isDarkKnight()?darkKnightImage('earthQuake'):portraitLayer(gender+'-'+weapon+(great?'-twinMoon-v2':'-twinMoon'),'warrior');
 if(!image.complete||!image.naturalWidth)return false;
 const frame=(great?twinMoonFrames:shortBladeSpinFrames).filter(start=>pose.elapsed>=start).length-1;
 const shield=weapon==='swordShield';
 const bodyHeight=shield?(gender==='female'?220:232):(gender==='female'?203:211);
 const unit=(124*scale/.85)*(great?(gender==='female'?1.02:.99)/248:1/bodyHeight);
 const anchor=great?251:shield?248:243;
 const width=image.naturalWidth/6,height=image.naturalHeight/(great?3:2);
 const drawWidth=dancer?width*2:width,drawHeight=dancer?height*2:height;
 g.save();
 g.translate(x,y);
 g.scale(pose.dir,1);
 g.imageSmoothingEnabled=false;
 if(paladin)drawPaladinSkillFrame(g,image,frame,6,scale);
 else if(isDarkKnight())drawDarkKnightFrame(g,image,Math.min(7,Math.floor(frame*8/twinMoonFrames.length)),124*scale/.85);
 else g.drawImage(image,frame%6*width,Math.floor(frame/6)*height,width,height,
  -drawWidth/2*unit,-anchor*unit,drawWidth*unit,drawHeight*unit);
 g.restore();
 return true;
}

function darkKnightImage(view){
 if(typeof Image==='undefined')return null;
 return portraitLayer((custom.gender==='female'?'female':'male')+'-'+view,'dark-knight');
}

function drawDarkKnightFrame(g,image,frame,height){
 const unit=height/164;
 g.drawImage(image,256*frame,0,256,224,-128*unit,-204*unit,256*unit,224*unit);
}

function drawDarkKnight(g,x,y,scale,walk,pose){
 let motion='side', frame=0;
 if(pose?.kind==='rock'||pose?.kind==='punch'){
  motion=pose.kind;
  frame=Math.min(5,Math.floor(6*pose.elapsed/pose.duration));
 }else if(pose?.kind==='abyssJudgment'){
  motion='judgment';
  frame=pose.cutin||pose.elapsed<.9?0:pose.elapsed<1.16?1:pose.elapsed<1.5?2:pose.elapsed<1.99?3:pose.elapsed<2.3?4:5;
 }else if(pose?.kind==='spectralCavalry'){
  motion='cavalry';frame=Math.min(3,Math.floor(pose.elapsed/.14));
 }else if(pose?.kind==='deathRoar'){
  motion='roar';frame=Math.min(7,Math.floor(pose.elapsed/.14));
 }else if(pose?.kind==='shadowBlade'){
  motion='shadow-blade';frame=Math.min(7,Math.floor(pose.elapsed/.14));
 }else if(pose?.kind==='abyssGrasp'){
  motion='grasp';frame=graspFrame(pose.elapsed);
 }else if(pose?.kind==='crossfire'){
  motion='crossfire';frame=Math.min(11,Math.floor(pose.elapsed/pose.duration*12));
 }else if(pose?.darkCut!=null){
  motion=darkKnightCuts[pose.darkCut];
  frame=Math.min(7,Math.floor(8*pose.elapsed/pose.duration));
 }else if(!pose&&(p.vy||adventurerLandingTime)){
  motion=fighterHighJump?'high-jump':'jump';
  const speed=p.vy/(fighterHighJump?1000:650);
  frame=p.vy===0?5:speed<-.78?0:speed<-.35?1:speed<0?2:speed<.34?3:4;
 }else if(walk&&!pose){
  motion='walk';
  frame=Math.floor(time*9)%6;
 }else if(weaponIdleTime>=idleStillDuration){
  motion='idle';frame=Math.min(7,Math.floor(8*(weaponIdleTime-idleStillDuration)/weaponIdleMotionDuration));
 }
 const image=darkKnightImage(motion);
 if(!image?.naturalWidth)return;
 const height=124*scale/.85;
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 if(motion==='side'){
  const unit=height/164,bodyHeight=170*unit,width=bodyHeight*image.naturalWidth/image.naturalHeight;
  g.drawImage(image,35*unit-width,3*unit-bodyHeight,width,bodyHeight);
 }else drawDarkKnightFrame(g,image,frame,height);
 if(pose?.darkCut!=null){
  const trail=portraitLayer('slash-trails','dark-knight');
  const phase=(pose.elapsed-pose.impactAt)/pose.duration;
  const col=Math.floor((phase+.16)*16);
  if(col>=0&&col<6&&trail.naturalWidth){
   const spin=pose.darkCut===3;
   const trailScale=darkCutScale*1.5;
   // Enlarge around the trail center, then pull forward slashes toward the sword.
   const centerX=spin?0:height*.47;
   g.translate(centerX*darkCutScale-(spin?0:height*.14),-height*.5);
   g.scale(trailScale,trailScale);
   g.translate(-centerX,0);
   g.translate(0,height*.5);
   g.drawImage(trail,col*192,pose.darkCut*192,192,192,
    height*(spin?-.87:-.04),-height*1.03,height*(spin?1.74:1.02),height*1.1);
  }
 }
 g.restore();
}

function bladeDancerImage(view){
 if(typeof Image==='undefined')return null;
 return portraitLayer((custom.gender==='female'?'female':'male')+'-'+view,'blade-dancer');
}

function drawBladeDancer(g,x,y,scale,walk){
 const moving=Boolean(walk)&&!p.vy;
 const image=bladeDancerImage(moving?'walk':'side');
 if(!image?.naturalWidth)return;
 const width=image.naturalWidth/(moving?8:1),height=image.naturalHeight;
 const frame=moving?Math.floor(Math.abs(walk))%8:0;
 const unit=124*scale/(.85*(moving?196:height));
 g.save();
 g.translate(x,y);
 g.scale(p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,frame*width,0,width,height,-width*unit/2,-height*unit,width*unit,height*unit);
 g.restore();
}

function drawBladeDancerBasicMotion(g,x,y,scale,pose){
 const view=pose?.kind??'jump';
 const image=bladeDancerImage(view);
 if(!image?.naturalWidth)return;
 let frame;
 if(pose){
  const impact=pose.impactAt??pose.duration*2/3;
  frame=pose.elapsed<impact/2?0:pose.elapsed<impact?1:pose.elapsed<(impact+pose.duration)/2?2:3;
 }else{
  frame=adventurerLandingTime>0&&!p.vy?3:p.vy<-600?0:p.vy<-180?1:2;
 }
 const unit=124*scale/(.85*200);
 g.save();
 g.translate(x,y);
 g.scale(pose?.dir??p.dir,1);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,frame*256,0,256,256,-128*unit,-248*unit,256*unit,256*unit);
 g.restore();
}

function drawPaladinSkillFrame(g,image,frame,columns,scale){
 const unit=124*scale/(.85*192);
 g.drawImage(image,frame%columns*256,Math.floor(frame/columns)*256,256,256,-128*unit,-238*unit,256*unit,256*unit);
}
function heavyArcherImage(view){
 return typeof Image==='undefined'?null:portraitLayer((custom.gender==='female'?'female':'male')+'-'+view,'heavy-archer');
}
function drawHeavyArcher(g,x,y,scale,walk,pose){
 let view='side',frame=0;
 if(pose){
  const phase=pose.elapsed/pose.duration;
  if(pose.kind==='siegeMode'||pose.kind==='fiveVolley'||pose.kind==='lockOn'||pose.kind==='fragmentBloom'){
   const volley=pose.kind!=='siegeMode';
   const image=heavyArcherImage(pose.kind==='fragmentBloom'?'bloom':volley?'five':'siege');
   if(!image?.naturalWidth)return false;
   const frame=volley?(pose.elapsed<.12?0:pose.elapsed<.26?1:pose.elapsed<pose.impactAt?2:3):pose.elapsed<.28?0:pose.elapsed<.82?1:pose.elapsed<1.5?2:3;
   const unit=124*scale/(.85*218);
   g.save();g.translate(x,y);g.scale(pose.dir,1);g.imageSmoothingEnabled=false;
   g.drawImage(image,frame*384,0,384,256,-139*unit,-248*unit,384*unit,256*unit);
   g.restore();return true;
  }
  if(pose.kind==='siegeMarch')return drawMarchPose(g,x,y,scale,pose);
  if(pose.kind==='skyBomb'){
   const image=heavyArcherImage('sky-bomb');
   if(!image?.naturalWidth)return false;
   const t=pose.elapsed;
   const i=pose.released?24+Math.min(7,Math.floor(t*8/.48)):t<.65?Math.min(19,Math.floor(t*20/.65)):16+Math.floor((t-.65)*12)%8;
   const unit=scale*.93;
   g.save();g.translate(x,y);g.scale(pose.dir,1);g.imageSmoothingEnabled=true;
   g.drawImage(image,(i%8)*256,Math.floor(i/8)*256,256,256,-128*unit,-232*unit,256*unit,256*unit);
   g.restore();return true;
  }
  if(pose.kind==='chargeShot'){
   view='charge-eight';
   if(pose.released){
    const releaseStart=pose.stage===3?6:8+(pose.stage-1)*2;
    frame=releaseStart+Number(phase>=.45);
   }else{
    const age=Math.max(pose.elapsed,(performance.now()-pose.startedAt)/1000);
    const stage=chargeStage(age);
    view='charge-hold-'+stage;
    frame=Math.floor((age-(stage-1)*1.5)*8/1.5)%8;
   }
  }else if(pose.heavyShot!=null){
   view=pose.heavyShot===2?'finish':'basic';
   frame=view==='finish'?Math.min(7,Math.floor(phase*8)):pose.heavyShot*4+Math.min(3,Math.floor(phase*4));
  }else{
   if(!heavySkillViews.includes(pose.kind)&&pose.kind!=='rock'&&pose.kind!=='punch')return false;
   view=pose.kind;frame=Math.min(7,Math.floor(phase*8));
  }
 }else if(p.vy||adventurerLandingTime){
  view='jump';
  frame=p.vy===0?(adventurerLandingTime>.05?6:7):p.vy<-630?1:p.vy<-420?2:p.vy<-120?3:p.vy<140?4:5;
 }else if(walk){
  view='walk';frame=Math.floor(Math.abs(walk))%8;
 }else if(idleWeapon==='longbow'&&weaponIdleTime>=idleStillDuration){
  view='rest';frame=heavyRestTimes.findLastIndex(t=>t<=weaponIdleTime-idleStillDuration);
 }
 if(view==='finish')y-=[0,12,29,32,21,13,9,3][frame]*scale/.85;
 const image=heavyArcherImage(view);
 if(!image?.naturalWidth)return false;
 const still=view==='side',w=still?image.naturalWidth:256,h=still?image.naturalHeight:256;
 const charge=pose?.kind==='chargeShot';
 const age=charge?Math.max(pose.elapsed,(performance.now()-pose.startedAt)/1000):0;
 const stage=charge?(pose.released?pose.stage:chargeStage(age)):0;
 // Pixel landmarks in the atlases: sole baseline and crown-to-sole height.
 const female=custom.gender==='female';
 const baseline=charge?(pose.released?244:(female?[247,246,250]:[248,244,244])[stage-1]):(still?h:248);
 const referenceHeight=female?198:192;
 const chargeHeight=pose?.released?(female?141:142):(female?[149,148,145]:[144,140,141])[stage-1];
 const unit=124*scale/(.85*218)*(charge?referenceHeight/chargeHeight:1);
 g.save();g.translate(x,y);g.scale(pose?.dir??p.dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(image,frame*w,0,w,h,-w*unit/2,-baseline*unit,w*unit,h*unit);
 if(charge&&!pose.released){
  g.scale(unit,unit);
  const tipX=(female?[208,214,210]:[199,207,213])[stage-1]-128;
  const tipY=(female?145:146)-baseline;
  drawBowCharge(g,age,stage,tipX,tipY);
 }
 g.restore();return true;
}

function drawBowCharge(g,age,stage,x,y){
 const color=['','#ffdf56','#ff8b2a','#ff374d'][stage];
 const cycle=age*(1.2+stage*.24);
 g.save();g.translate(x,y);
 g.globalCompositeOperation='lighter';
 g.lineCap='round';
 // Each packet accelerates down a fixed path aimed at the arrowhead.
 for(let i=0;i<6+stage*3;i++){
  const t=(cycle+i*.61803)%1;
  const angle=i*2.39996;
  const dx=Math.cos(angle)*(50+stage*14+i%4*8);
  const dy=Math.sin(angle)*(28+stage*9);
  const head=1-t*t,tail=Math.min(1,head+.08+.20*t);
  const bend=(i%2?1:-1)*(5+stage*2);
  g.globalAlpha=Math.sin(t*Math.PI)*.85;
  g.strokeStyle=color;g.lineWidth=1.3+stage*.45;
  g.beginPath();g.moveTo(dx*tail,dy*tail+bend*Math.sin(tail*Math.PI));
  g.lineTo(dx*head,dy*head+bend*Math.sin(head*Math.PI));g.stroke();
  g.fillStyle='#fff3cc';
  g.fillRect(dx*head-1,dy*head+bend*Math.sin(head*Math.PI)-1,2,2);
 }
 const beat=.5+.5*Math.cos(cycle*2*Math.PI);
 const entry=age-(stage-1)*1.5;
 const flash=stage>1?Math.max(0,1-entry/.22):0;
 const radius=4+stage*1.6+beat*2+flash*8;
 const glow=g.createRadialGradient(0,0,0,0,0,radius*2.2);
 glow.addColorStop(0,'#fffbe5');glow.addColorStop(.28,color);glow.addColorStop(1,color+'00');
 g.globalAlpha=.82;g.fillStyle=glow;
 g.fillRect(-radius*2.2,-radius*2.2,radius*4.4,radius*4.4);
 g.fillStyle='#fff6d5';g.beginPath();
 g.moveTo(-radius*1.8,0);g.lineTo(-1.6,-1.6);g.lineTo(0,-radius);
 g.lineTo(1.6,-1.6);g.lineTo(radius*1.8,0);g.lineTo(1.6,1.6);
 g.lineTo(0,radius);g.lineTo(-1.6,1.6);g.closePath();g.fill();g.restore();
 g.fillStyle='#caab83';
 for(let i=0;i<4+stage*3;i++){
  const t=(age*1.4+i*.414)%1;
  g.globalAlpha=Math.sin(Math.PI*t)*.85;
  g.fillRect((i%2?1:-1)*(12+t*(27+stage*8)),-2-Math.sin(Math.PI*t)*(6+i%9),4+i%3,2);
 }
}

const shadowCrowDuration=2.6;
const shadowIdleCycle=idleStillDuration*2+shadowCrowDuration+1;
const shadowViews=['front','side','walk','jump','rock','punch','crow','apple','triple','air-triple','focus','pierce','rain','backstep','twin','step','enchant','greatbow','flock','hunt','hunt-extra'];
function shadowArcherImage(view){
 return typeof Image==='undefined'?null:portraitLayer((custom.gender==='female'?'female':'male')+'-'+view,'shadow-archer');
}
function drawShadowArcher(g,x,y,scale,walk,pose){
 let motion='side',frame=0;
 if(pose){
  const t=pose.elapsed;
  switch(pose.kind){
   case 'spiralVolley':
    motion='air-triple';frame=Math.min(7,Math.floor(volleyTurns(t)*24)%8);break;
   case 'moonHunt':
    if(t>=.96&&t<1.51){
     motion='hunt-extra';const fifth=t>=1.28;
     frame=(fifth?4:0)+Math.min(3,Math.floor((t-(fifth?1.28:.96)+.00001)/.06));
    }else{
     motion='hunt';frame=[0,.12,.23,.49,.68,.77,1.51,2.01].filter(at=>t>=at).length-1;
    }
    break;
   case 'crowStrike':motion='flock';frame=Math.min(7,Math.floor(t*8/pose.duration));break;
   case 'abyssPiercer':motion='greatbow';frame=Math.min(7,Math.floor(t*8/pose.duration));break;
   case 'shadowEnchant':motion='enchant';frame=Math.min(3,Math.floor(t*4/pose.duration));break;
   case 'basic':
    if(pose.shadowShots==null)return false;
    motion=pose.airVolley?'air-triple':'triple';
    frame=Math.min(7,Math.floor(t*8/pose.duration));break;
   case 'rock':case 'punch':
    motion=pose.kind;frame=Math.min(7,Math.floor(t*8/pose.duration));break;
   case 'keenEye':case 'piercingShot':case 'twinShot': {
    motion={keenEye:'focus',piercingShot:'pierce',twinShot:'twin'}[pose.kind];
    const twin=pose.kind==='twinShot',cycle=pose.duration/(twin?2:1);
    const elapsed=twin?Math.min(t,pose.duration-.00001)%cycle:t;
    frame=shortbowMotions[twin?'basic':pose.kind].frames.filter(v=>elapsed>=cycle*v).length-1;
    break;
   }
   case 'windStep':
    motion='backstep';frame=[0,.06,pose.impactAt,.19,.32,.38].filter(v=>t>=v).length-1;break;
   case 'arrowRain':
    motion='rain';frame=rainTimeline.findLast(([at])=>t>=at)[1];break;
   default:return false;
  }
 }else if(shadowPad&&time-shadowPad.start<.39){
  motion='step';frame=shadowStepFrame();
 }else if(p.vy||adventurerLandingTime){
  motion='jump';
  frame=p.vy===0?(adventurerLandingTime>.05?6:7):p.vy<-630?1:p.vy<-420?2:p.vy<-120?3:p.vy<140?4:5;
 }else if(walk){motion='walk';frame=Math.floor(Math.abs(walk))%8;}
 else if(idleWeapon==='shortbow'&&weaponIdleTime>=idleStillDuration){
  const elapsed=weaponIdleTime-idleStillDuration;
  if(elapsed<shadowCrowDuration){
   motion='crow';frame=[0,.13,.28,.43,.58,.72,.88,1.14,1.58,1.87,2.05,2.32].filter(v=>elapsed>=v).length-1;
  }else if(elapsed>=shadowCrowDuration+idleStillDuration){
   motion='apple';frame=[0,.1,.29,.52,.73,.91].filter(v=>elapsed-shadowCrowDuration-idleStillDuration>=v).length-1;
  }
 }
 const image=shadowArcherImage(motion);
 if(!image?.naturalWidth)return false;
 const still=motion==='side',w=still?image.naturalWidth:256,h=still?198:256;
 const unit=124*scale/(.85*198);
 g.save();g.translate(x,y);g.scale(pose?.dir??p.dir,1);g.imageSmoothingEnabled=false;
 if(pose?.kind==='spiralVolley'){
  const center=96*unit;
  g.translate(0,-center);g.rotate(volleyTurns(pose.elapsed)*Math.PI*2);g.translate(0,center);
 }
 g.drawImage(image,frame*w,0,w,h,-w*unit/2,-(still?198:237)*unit,w*unit,h*unit);
 if(motion==='pierce'&&pose.elapsed<pose.impactAt)drawPierceCharge(g,pose,unit,'green',55,-112);
 g.restore();return true;
}
function paladinImage(view){
 return typeof Image==='undefined'?null:portraitLayer((custom.gender==='female'?'female':'male')+'-'+view,'paladin');
}
function drawPaladin(g,x,y,scale,walk,pose){
 let view='side',frame=0;
 if(pose){
  view=pose.paladinAttack??pose.kind;
  frame=Math.min(5,Math.floor(pose.elapsed/pose.duration*6));
 }else if(p.vy||adventurerLandingTime){
  view='jump';
  frame=p.vy<-610?0:p.vy<-485?1:p.vy<-210?2:p.vy!==0&&p.vy<95?3:p.vy!==0?4:5;
 }else if(walk){
  view='walk';frame=Math.floor(Math.abs(walk))%8;
 }else if(idleWeapon==='swordShield'&&weaponIdleTime>=idleStillDuration&&time>=playerHitFlashUntil){
  view='prayer';frame=Math.min(11,Math.floor((weaponIdleTime-idleStillDuration)*12/paladinPrayerDuration));
 }
 const img=paladinImage(view);
 if(!img?.naturalWidth)return false;
 const idle=view==='side';
 const unit=124*scale/(.85*(idle?img.naturalHeight:198));
 const width=idle?img.naturalWidth:256,height=idle?img.naturalHeight:256;
 g.save();g.translate(x,y);g.scale(pose?.dir??p.dir,1);g.imageSmoothingEnabled=false;
 g.drawImage(img,frame*width,0,width,height,-width*unit/2,-(idle?height:240)*unit,width*unit,height*unit);
 g.restore();return true;
}
function drawFieldWarrior(g,x,y,scale,walk,pose){
 if(isPaladin()&&drawArchangel(g,x,y,scale,pose))return;
 if(isPaladin()&&(pose?.kind==='holyRevelation'||pose?.kind==='holyRevelationSlam'||pose?.kind==='holyRevelationGather')&&drawRevelationPose(g,x,y,scale,pose))return;
 if((pose?.kind==='holySword'||pose?.kind==='holyShield'||pose?.kind==='holyOrb'||pose?.kind==='gungnir')&&drawHolyPose(g,x,y,scale,pose))return;
 if(isPaladin()&&(!pose||pose.paladinAttack||pose.kind==='punch'||pose.kind==='rock')&&drawPaladin(g,x,y,scale,walk,pose))return;
 if(pose?.kind==='hundredFlash'){drawHundredBody(g,x,y,scale,pose);return;}
 if(pose?.kind==='moonGlaive'){drawGlaivePose(g,x,y,scale,pose);return;}
 if(pose?.kind==='bladeStep'){drawBladeStep(g,x,y,scale,pose);return;}
 if(pose?.kind==='bladeRing'){drawBladeRing(g,x,y,scale,pose);return;}
 if(pose?.kind==='spiralDash'){drawSpiral(g,x,y,scale,pose);return;}
 if(isBladeDancer()&&pose?.kind==='bladeFlurry'){drawBladeFlurry(g,x,y,scale,pose);return;}
 if(isBladeDancer()){
  if((!pose&&(p.vy||adventurerLandingTime))||pose?.kind==='rock'||pose?.kind==='punch'){
   drawBladeDancerBasicMotion(g,x,y,scale,pose);return;
  }
  if(!pose){drawBladeDancer(g,x,y,scale,walk);return;}
 }
 if(isDarkKnight()&&(!pose||pose.kind==='abyssJudgment'||pose.kind==='spectralCavalry'||pose.kind==='deathRoar'||pose.kind==='shadowBlade'||pose.kind==='abyssGrasp'||pose.kind==='crossfire'||pose.darkCut!=null||pose.kind==='rock'||pose.kind==='punch')){
  drawDarkKnight(g,x,y,scale,walk,pose);return;
 }
 if(pose?.kind==='earthQuake'){
  if(drawTwinMoon(g,x,y,scale,pose))return;
  pose=null;
 }
 if(p.equipment?.weapon==='swordShield'&&drawSwordShieldMotion(g,x,y,scale,walk,pose))return;
 if(p.equipment?.weapon==='dualBlades'&&drawDualBladeMotion(g,x,y,scale,walk,pose))return;
 if(p.equipment?.weapon==='greatsword'&&drawGreatswordMotion(g,x,y,scale,walk,pose))return;
 if(!p.equipment?.weapon&&drawUnarmedWarrior(g,x,y,scale,walk,pose))return;
 if(!pose&&!walk&&!p.vy&&!adventurerLandingTime&&time>=playerHitFlashUntil&&
    drawWarriorIdle(g,x,y,scale,p.equipment?.weapon))return;
 const image=warriorImage(true);
 if(!image?.complete||!image.naturalWidth)return;
 const height=124*scale/.85,width=height*image.naturalWidth/image.naturalHeight;
 const waitingForShieldMotion=p.equipment?.weapon==='swordShield'&&pose?.kind==='ironGuard';
 const swing=pose&&!waitingForShieldMotion?Math.sin(Math.PI*Math.min(1,pose.elapsed/pose.duration)):0;
 g.save();
 g.translate(x,y-(walk?Math.abs(Math.sin(walk))*3:0));
 g.scale(pose?.dir??p.dir,1);
 g.rotate(swing*.12);
 g.imageSmoothingEnabled=false;
 g.drawImage(image,-width/2,-height,width,height);
 g.restore();
}

function drawCharacterFront(g,x,y,scale){
 if(isYokai()){drawYokaiFront(g,x,y,scale);return;}
 const image=equippedFrontImage();
 const height=124*scale/.85;
 if(image?.complete&&image.naturalWidth){
  const width=height*image.naturalWidth/image.naturalHeight;
  g.drawImage(image,x-width/2,y-height,width,height);
  return;
 }
 if(image||p.job==='mage'||p.job==='warrior'||p.job==='fighter')return;
 if(!p.job&&drawAdventurerPortrait(g,x,y,height))return;
 hero(g,x,y,scale,0,null,false,true);
}

function characterFrontImages(){
 const image=equippedFrontImage();
 if(image)return [image];
 if(p.job)return [];
 return [...new Set([...adventurerPortraitImages(),...defaultPortraitImages()])];
}

function defaultPortraitImages(){
 if(typeof Image==='undefined')return [];
 return [portraitLayer('outfit-0'),portraitLayer('head-0-0')];
}
