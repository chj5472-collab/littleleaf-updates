'use strict';

const assert=require('node:assert/strict');

// Runs in the installed Electron game, with its real PNG/WebP/video decoders,
// canvas renderer, skill menu, cinematic player and combat loop.
async function verifyElementalVortex(page){
 const result=await page.evaluate(async()=>{
  const slot=characterSlotKey(activeCharacterSlot),saved=localStorage.getItem(slot),gender=custom.gender;
  const originalSound=leafSound.play,originalDamage=damageMob;
  const expect=(ok,message)=>{if(!ok)throw Error(message);};
  const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  async function until(check,message,limit=8000){const deadline=performance.now()+limit;while(!check()){if(performance.now()>deadline)throw Error(typeof message==='function'?message():message);await delay(20);}}
  function mediaState(clip){
   const ranges=value=>Array.from({length:value.length},(_,i)=>[value.start(i),value.end(i)]);
   return {src:clip.currentSrc||clip.src,currentTime:clip.currentTime,duration:clip.duration,
    readyState:clip.readyState,networkState:clip.networkState,paused:clip.paused,ended:clip.ended,seeking:clip.seeking,
    buffered:ranges(clip.buffered),seekable:ranges(clip.seekable),decodedFrames:clip.getVideoPlaybackQuality?.().totalVideoFrames??null,
    error:clip.error?{code:clip.error.code,message:clip.error.message}:null};
  }
  const hold='vortex-native-test';
  try{
   if(menuOpen)closeMenu();
   p.job='mage';p.secondJob='elementalMaster';p.level=60;p.equipment={weapon:'distanceStaff',armor:true};p.jobSkills={elementalVortex:1};
   initializeCharacterState();loadMap(2);menuOpen=hold;
   const atlases=elementalVortexAssets();await Promise.all(atlases.map(image=>image.decode()));
   for(const image of atlases)expect(image.naturalWidth===4096&&image.naturalHeight===1024,'Vortex atlas dimensions');
   const motionCanvas=document.createElement('canvas');motionCanvas.width=360;motionCanvas.height=360;
   const g=motionCanvas.getContext('2d');let motionFrames=0;
   const poseHashes={};
   function fingerprint(pixels){let visible=0,hash=2166136261;for(let i=3;i<pixels.length;i+=4){if(pixels[i]>8)visible++;hash=Math.imul(hash^pixels[i],16777619);hash=Math.imul(hash^pixels[i-3],16777619);}return {visible,hash:hash>>>0};}
   for(const sex of ['male','female']){
    custom.gender=sex;await Promise.all(playerEntryImages().map(image=>image.decode()));
    const sheet=mageAppearanceImage('elementalVortex');expect(sheet.naturalWidth===3072&&sheet.naturalHeight===384,'Vortex '+sex+' motion dimensions');
    for(const dir of [-1,1]){
     const hashes=new Set();
     for(let frame=0;frame<30;frame++){
      g.clearRect(0,0,360,360);
      expect(drawMageMotion(g,180,330,.85,0,{kind:'elementalVortex',elapsed:(frame+.1)/12,duration:2.5,dir}),'Missing native vortex motion');
      const fp=fingerprint(g.getImageData(0,0,360,360).data);expect(fp.visible>1000,'Blank native vortex character pose');hashes.add(fp.hash);motionFrames++;
     }
     expect(hashes.size===8,'Every '+sex+' keypose must be distinct and reachable');poseHashes[sex+dir]=hashes.size;
    }
   }
   await until(()=>!window.leafLoading,'Vortex scene loading did not complete',20000);
   const media=[];
   for(const sex of ['male','female']){
    const url='assets/elemental-master/'+sex+'-vortex-cutin.mp4';
    const clip=document.createElement('video');clip.muted=true;clip.playsInline=true;clip.preload='auto';
    // Decode a real, composited video through ordinary linear playback. The
    // game's custom asset protocol is not required to support arbitrary seeks.
    clip.style.cssText='position:fixed;left:8px;top:8px;width:160px;height:90px;z-index:2147483647;pointer-events:none';
    document.body.append(clip);clip.src=url;clip.load();
    const audio=new AudioContext();
    try{
     const diagnostic=message=>()=>message+': '+sex+' '+JSON.stringify(mediaState(clip));
     await until(()=>clip.readyState>=2,diagnostic('Cut-in video did not decode'));
     expect(clip.videoWidth===910&&clip.videoHeight===512,'Cut-in source picture dimensions were changed');
     expect(clip.duration>3&&clip.duration<3.1,'Cut-in source duration was changed');
     let playSettled=false,playError=null;
     clip.play().then(()=>{playSettled=true;},error=>{playError=String(error);playSettled=true;});
     await until(()=>playSettled,diagnostic('Cut-in muted playback did not start'));
     expect(!playError,'Cut-in muted playback rejected: '+sex+' '+playError+' '+JSON.stringify(mediaState(clip)));
     await until(()=>clip.currentTime>=1.5&&clip.readyState>=2,diagnostic('Cut-in linear playback did not decode a later frame'));
     clip.pause();
     const decodedFrames=clip.getVideoPlaybackQuality?.().totalVideoFrames;
     expect(decodedFrames==null||decodedFrames>5,'Cut-in did not decode successive frames: '+sex+' '+JSON.stringify(mediaState(clip)));
     const sample=document.createElement('canvas');sample.width=160;sample.height=90;
     const sampleContext=sample.getContext('2d');sampleContext.drawImage(clip,0,0,160,90);
     const rgba=sampleContext.getImageData(0,0,160,90).data,fp=fingerprint(rgba),colors=new Set();let light=0;
     for(let i=0;i<rgba.length;i+=4){light+=rgba[i]+rgba[i+1]+rgba[i+2];colors.add((rgba[i]>>4)*256+(rgba[i+1]>>4)*16+(rgba[i+2]>>4));}
     expect(fp.visible>14000&&light/14400>20&&colors.size>32,'Cut-in decoded a blank video frame');
     const response=await fetch(url);expect(response.ok,'Missing cut-in media: '+sex);
     const track=await audio.decodeAudioData(await response.arrayBuffer());
     const pcm=track.getChannelData(0);let peak=0,sum=0;
     for(const v of pcm){expect(Number.isFinite(v),'Nonfinite cinematic audio sample');peak=Math.max(peak,Math.abs(v));sum+=v*v;}
     const rms=Math.sqrt(sum/pcm.length);
     expect(track.duration>3&&track.duration<3.15&&rms>.002&&peak<.99,'Cinematic audio is missing, clipped or has a wrong duration');
     media.push({gender:sex,width:clip.videoWidth,height:clip.videoHeight,duration:clip.duration,audioDuration:track.duration,channels:track.numberOfChannels,peak,rms,videoPixels:fp.visible,sampledAt:clip.currentTime,decodedFrames});
    }finally{clip.pause();clip.removeAttribute('src');clip.load();clip.remove();await audio.close();}
   }
   // Register through the visible skill window, exercising the actual icon and binding UI.
   menuOpen=null;openMenu('skills');showSkillTab('advancement');
   const icon=document.querySelector('#jobcard-elementalVortex img');expect(icon,'Ultimate missing from skill window');await icon.decode();
   expect(icon.naturalWidth===240&&icon.naturalHeight===240,'Ultimate skill icon dimensions');
   icon.click();const key=document.querySelector('#bindingRows [data-code="KeyU"]');expect(key,'Ultimate binding key missing');key.click();
   const control=keyboardControl('elementalVortex');expect(controlOnKey('KeyU')===control&&typeof ACTIONS[control]==='function','Ultimate menu binding failed');closeMenu();menuOpen=hold;
   const hits=[],cues=[];
   leafSound.play=name=>cues.push(name);
   damageMob=function(m,kind,dir,amount,...rest){const before=m.hp,result=originalDamage(m,kind,dir,amount,...rest);if(kind==='elementalVortex'&&before>0){hits.push({m,amount,before,after:m.hp,hurt:m.hurt});m.knock=0;m.recoil=0;}return result;};
   function advance(seconds){while(seconds>1e-8){const dt=Math.min(.01,seconds);update(dt);seconds-=dt;}}
   const target=x=>({...spawn(x),x,home:x,y:GROUND,base:GROUND,hp:1e8,maxHP:1e8,alive:true,stun:100,knock:0});
   let effectFrames=0;const gameplay=[];
   for(const sex of ['male','female']){
    custom.gender=sex;p.x=1000;p.y=GROUND;p.vx=p.vy=0;p.dir=sex==='male'?1:-1;p.mp=maxMP();p.hp=maxHP();
    cam=cameraForPlayer();action=null;cool=0;jobCooldowns={};immune=9999;menuOpen=null;p.crownMask=0;p.crownOrder=[];p.crownBoostRemaining=0;
    const victims=Array.from({length:14},(_,i)=>target(p.x+p.dir*(90+i*20))),outside=target(p.x-p.dir*250);mobs=[...victims,outside];
    hits.length=0;cues.length=0;const beforeMP=p.mp,startX=p.x;
    ACTIONS[controlOnKey('KeyU')]();const cast=action;
    expect(cast?.kind==='elementalVortex'&&cast.cutin,'Bound ultimate did not start its cinematic');expect(p.mp===beforeMP-150&&jobCooldowns.elementalVortex===60,'Native ultimate costs');
    const clip=$('spiritCutin');expect(clip.src.includes('/'+sex+'-vortex-cutin.mp4'),'Wrong gender cinematic');
    menuOpen=hold;
    const diagnostic=message=>()=>message+': '+sex+' '+JSON.stringify({...mediaState(clip),castActive:action===cast,cutin:cast.cutin,elapsed:cast.elapsed,wait:cast.wait,clipFailed:cast.clipFailed??false});
    await until(()=>clip.readyState>=2&&!clip.paused,diagnostic('Native cinematic did not play'));
    const firstTime=clip.currentTime;await delay(120);
    expect(clip.currentTime>firstTime&&action===cast&&cast.cutin&&cast.elapsed===0&&hits.length===0,'Cinematic must advance while combat remains frozen');
    expect(p.x===startX&&skillLocksMovement(),'Cinematic movement lock');
    // Let the complete source clip play naturally, exactly as it does for a
    // player. Only the genuine ended signal can satisfy this media assertion.
    await until(()=>clip.ended,diagnostic('Native cinematic did not finish linear playback'));update(0);
    expect(!cast.cutin&&clip.hidden,'Cut-in did not close at its real end');
    // Sample every shipped effect cell through the production draw function.
    const rendered=new Set(),b=elementalVortexArtBounds(cast),view=cameraForPlayer();
    expect(Math.abs(cast.elementalVortex.centerX-p.x-cast.dir*160)<.01,'Native ultimate center is not close to the caster');
    expect(b.left-view>=10&&b.right-view<=W-10&&b.top>=12&&b.bottom<=H-12,'Native ultimate extends outside the viewport');
    for(let frame=0;frame<36;frame++){
     cast.elapsed=elementalVortexFrameTime(frame);ctx.save();ctx.resetTransform();ctx.globalAlpha=1;ctx.clearRect(0,0,c.width,c.height);ctx.translate(-Math.floor(view/2)*2,elementalVortexCameraShift(cast));
     expect(drawElementalVortex(cast),'Native effect frame was not drawn');
     const fp=fingerprint(ctx.getImageData(0,0,W,H).data);ctx.restore();expect(fp.visible>50,'Blank native vortex effect frame '+frame);rendered.add(fp.hash);effectFrames++;
    }
    expect(rendered.size===36,'Native effect must contain thirty-six unique frames');
    for(const frame of [3,11,19,27,31]){
     cast.elapsed=(elementalVortexFrameTime(frame)+elementalVortexFrameTime(frame+1))/2;
     ctx.save();ctx.resetTransform();ctx.globalAlpha=1;ctx.clearRect(0,0,c.width,c.height);ctx.translate(-Math.floor(view/2)*2,0);
     expect(drawElementalVortex(cast),'Crossfade draw failed');
     expect(fingerprint(ctx.getImageData(0,0,W,H).data).visible>50,'Crossfade went blank');ctx.restore();
    }
    cast.elapsed=0;
    menuOpen=null;advance(.41);expect(hits.length===0,'Vortex damage occurred before the first visible rising fragment');
    advance(.02);expect(hits.length===12,'Native rising target cap');
    expect(hits.every(h=>h.hurt>0&&h.before>h.after),'Native hit flash or HP loss missing');advance(2.08);
    const struck=[...new Set(hits.map(h=>h.m))];
    expect(action===null&&struck.length===12&&hits.length===96,'Native seven rising attacks plus final slam did not finish exactly once');
    expect(struck.every(m=>hits.filter(h=>h.m===m).length===8&&activeElementalElements(m).length===4),'Native all-four-state application or repeated impacts missing');
    expect(outside.hp===1e8&&p.crownMask===0,'Native ultimate hit behind or charged the crown without an explosion');
    for(const cue of ['vortexGate','vortexRise','vortexGather','vortexFall','vortexImpact'])expect(cues.filter(c=>c===cue).length===1,'Native cue repeated or missing: '+cue);
    gameplay.push({gender:sex,facing:p.dir,targets:struck.length,directHits:hits.length,statuses:activeElementalElements(struck[0]).length,uniqueEffectFrames:rendered.size});menuOpen=hold;
   }
   return {media,motionFrames,poseHashes,effectFrames,gameplay,icon:'240x240',binding:'KeyU'};
  }finally{
   closeSpiritCutin();leafSound.play=originalSound;damageMob=originalDamage;
   if(menuOpen&&menuOpen!==hold)closeMenu();menuOpen=null;custom.gender=gender;
   if(saved===null)localStorage.removeItem(slot);else localStorage.setItem(slot,saved);
   restoreCharacterSlot(activeCharacterSlot);initializeCharacterState();restoreCharacterQuickbar();loadMap(p.map);hud();
  }
 });
 assert.equal(result.media.length,2);assert.equal(result.motionFrames,120);assert.equal(result.effectFrames,72);
 assert.ok(result.gameplay.every(g=>g.targets===12&&g.directHits===96&&g.statuses===4&&g.uniqueEffectFrames===36));
 console.log('PASS installed elemental vortex: gender videos and audible tracks, native motion/effect frames, skill binding, cut-in gate, seven rises, final slam and four statuses:',JSON.stringify(result));
 await page.waitForFunction(()=>!window.leafLoading);
 return result;
}

module.exports={verifyElementalVortex};
