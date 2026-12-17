'use strict';

const leafSound=(()=>{
 const defaults={master:10,music:10,effects:10,dialogue:10};
 let prefs={...defaults},ctx,master,music,effects,clock,step=0,next=0,theme='forest',fieldTheme=theme;
 let skillDialogue=true,dialogueBus,tanjiroAdvancedDialogueBus;
 const tanjiroAdvancedVoices=new Set(['basinVoice','whirlpoolVoice','seventhVoice','fluxStartVoice','fluxSeventhVoice','enbuJumpVoice','enbuDiveVoice']);
 let lastMusic=10;
 const level=n=>Math.max(0,Math.min(10,Math.round(n)));
 try{
  const saved=JSON.parse(localStorage.getItem('little-leaf-audio'));
  if(typeof saved?.skillDialogue==='boolean')skillDialogue=saved.skillDialogue;
  for(const key of Object.keys(defaults)){
   const value=saved?.[key];
   if(typeof value==='boolean')prefs[key]=value?10:0;
   else if(Number.isFinite(value))prefs[key]=level(value);
  }
  prefs.dialogue=Math.max(1,prefs.dialogue);
  lastMusic=prefs.music||(Number.isFinite(saved?.lastMusic)&&level(saved.lastMusic))||10;
 }catch{}
 const tunes={
  forest:[[72,76,79,76,74,77,81,77,76,79,84,79,74,77,79,null],[48,50,52,55],.34],
  night:[[69,72,76,null,67,71,74,null,65,69,72,76,67,71,74,null],[45,43,41,43],.42],
  training:[[72,74,76,79,77,76,74,72,69,72,74,76,74,72,67,null],[48,53,45,55],.29]
 };
 const titleMelody=[
  72,null,76,79,81,null,79,null,74,null,76,79,76,null,74,null,
  72,null,76,79,84,null,81,null,79,null,76,74,72,null,null,null
 ];
 const titleChords=[[48,55,64],[45,52,60],[41,48,60],[43,50,62]];
 const sounds={swing1:[78,65,53],swing2:[83,71,56],jump:[57,69,77],hit:[47,39],skill:[64,76,71],portal:[67,72,76,84]};
 function tone(note,at,length,volume,type,destination,attack=.015){
  const oscillator=ctx.createOscillator(),gain=ctx.createGain();
  // A scheduled source must never see GainNode's default unity gain before its envelope.
  gain.gain.value=0;
  oscillator.type=type;
  oscillator.frequency.value=440*2**((note-69)/12);
  gain.gain.setValueAtTime(.0001,at);
  gain.gain.exponentialRampToValueAtTime(volume,at+attack);
  gain.gain.exponentialRampToValueAtTime(.0001,at+length);
  oscillator.connect(gain);gain.connect(destination);
  oscillator.start(at);oscillator.stop(at+length+.02);
 }
 const fieldTracks={
  expedition:{file:'before-the-crown.mp3'},
  kingCourt:{file:'crown-in-motion.mp3'},
  warrior:{file:'ramparts-at-dusk.mp3'},
  fighter:{file:'bamboo-footwork.mp3'},
  archer:{file:'fern-and-feather.mp3'},
  water:{file:'wisteria-at-night.mp3'}
 };
 let fieldSource,synthBus;
 function stopFieldMusic(){
  if(!fieldSource)return;
  fieldSource.stop();
  fieldSource.disconnect();
  fieldSource=null;
 }
 function playFieldMusic(track){
  if(fieldSource||track.loading||ctx.currentTime<(track.retryAt||0))return;
  if(!track.buffer){
   track.loading=true;
   fetch('assets/music/'+track.file).then(response=>{
    if(!response.ok)throw Error('Music unavailable');
    return response.arrayBuffer();
   }).then(bytes=>ctx.decodeAudioData(bytes)).then(buffer=>{track.buffer=buffer;})
    .catch(()=>{track.retryAt=ctx.currentTime+5;})
    .finally(()=>{track.loading=false;tick();});
   return;
  }
  fieldSource=ctx.createBufferSource();
  fieldSource.buffer=track.buffer;
  fieldSource.loop=true;
  fieldSource.connect(music);
  fieldSource.start();
 }
 function tick(){
  if(theme==='opening')return;
  if(ctx.state!=='running'||document.hidden||!prefs.music){stopFieldMusic();return;}
  if(fieldTracks[theme]){playFieldMusic(fieldTracks[theme]);return;}
  const [melody,bass,beat]=tunes[theme]??[titleMelody,null,.31];
  if(next<ctx.currentTime)next=ctx.currentTime+.02;
  while(next<ctx.currentTime+.3){
   const note=melody[step%melody.length];
   if(theme==='title'){
    if(note!==null){
     tone(note,next,beat*2.4,.083,'triangle',synthBus);
     tone(note+12,next,beat*.67,.014,'sine',synthBus);
    }
    const chord=titleChords[Math.floor(step/8)%titleChords.length];
    if(step%8===0)chord.forEach((pitch,i)=>{
     tone(pitch,next+i*.045,beat*8.4,.038,'sine',synthBus,.27);
    });
    if(step%4===2)tone(chord[1]+12,next,beat*1.65,.024,'triangle',synthBus);
   }else if(note!==null)tone(note,next,beat*.92,.095,'triangle',synthBus);
   if(bass&&step%4===0){
    const root=bass[Math.floor(step/4)%4];
    tone(root,next,beat*2,.075,'sine',synthBus);
    tone(root+7,next+beat*.5,beat*1.3,.031,'triangle',synthBus);
   }
   step++;next+=beat;
  }
 }
 const waterClips=new Map();
 function loadWaterClip(part){
  if(!waterClips.has(part)){
   const loading=fetch('assets/audio/'+part+'.mp3')
    .then(response=>{if(!response.ok)throw Error('Missing water skill audio');return response.arrayBuffer();})
    .then(bytes=>ctx.decodeAudioData(bytes))
    .catch(()=>{waterClips.delete(part);return null;});
   waterClips.set(part,loading);
  }
  return waterClips.get(part);
 }
 function start(){
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{
   if(!ctx){
    ctx=new Audio();
    music=ctx.createGain();
    master=ctx.createGain();
    effects=ctx.createGain();
    master.gain.value=prefs.master/10;
    music.gain.value=.42*prefs.music/10;
    effects.gain.value=prefs.effects/10;
    duck=ctx.createGain();music.connect(duck);duck.connect(master);effects.connect(master);master.connect(ctx.destination);
    synthBus=ctx.createGain();
    synthBus.connect(music);
    dialogueBus=ctx.createGain();
    dialogueBus.gain.value=dialogueGain();
    dialogueBus.connect(effects);
    tanjiroAdvancedDialogueBus=ctx.createGain();
    tanjiroAdvancedDialogueBus.gain.value=.5;
    tanjiroAdvancedDialogueBus.connect(dialogueBus);
    for(const part of ['surface-dialogue','surface-splash','wheel-dialogue','wheel-splash','dance-dialogue','dance-splash','rain-dialogue','tide-dialogue','tide-splash','tide-wash','basin-dialogue','whirlpool-dialogue','seventh-dialogue','fluxStart-dialogue','fluxSeventh-dialogue','enbuJump-dialogue','enbuDive-dialogue','enbu-flame'])loadWaterClip(part);
    ctx.addEventListener('statechange',()=>document.dispatchEvent(new Event('leaf-audio-state')));
   }
   if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().then(tick).catch(()=>{});
   if(!clock)clock=setInterval(tick,150);
   tick();
  }catch{}
 }
 // One uninterrupted sound for the full volley, independent of damage ticks.
 let barrageBuffer,barrageSource;
 function stopBarrage(){
  if(barrageSource){barrageSource.stop();barrageSource=null;}
 }
 function prepareBarrage(){
  if(!barrageBuffer){
   const rate=ctx.sampleRate;
   barrageBuffer=ctx.createBuffer(1,rate*3,rate);
   const out=barrageBuffer.getChannelData(0),tau=2*Math.PI;
   let bass=0,mid=0;
   for(let i=0;i<out.length;i++){
    const t=i/rate,noise=Math.random()*2-1;
    bass+=.032*(noise-bass);mid+=.28*(noise-mid);
    const phase=t*29+.095*Math.sin(t*8),age=(phase%1)/29;
    const strike=Math.exp(-age*98)*Math.min(1,age*1100);
    const rotor=Math.sin(tau*(70*t+.14*Math.sin(t*12)));
    const thump=Math.sin(tau*(196*age-2150*age*age));
    const rush=.29*bass+.062*mid+.026*rotor;
    const shot=strike*(.072*thump+.095*mid+.046*noise);
    out[i]=Math.min(1,t*85,(3-t)*32)*(rush+shot);
   }
  }
 }
 function playBarrage(){
  stopBarrage();
  prepareBarrage();
  barrageSource=ctx.createBufferSource();
  barrageSource.buffer=barrageBuffer;barrageSource.connect(effects);
  barrageSource.start(ctx.currentTime);
 }
 let impactNoise;
 function noiseBurst(at,duration,frequency,volume,type,attack=.008,peakHz=frequency,endHz=frequency){
  if(!impactNoise){
   impactNoise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.5),ctx.sampleRate);
   const samples=impactNoise.getChannelData(0);
   for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  }
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  gain.gain.value=0;
  source.buffer=impactNoise;
  filter.type=type;
  filter.frequency.setValueAtTime(frequency,at);
  if(peakHz!==frequency)filter.frequency.exponentialRampToValueAtTime(peakHz,at+attack);
  if(endHz!==peakHz)filter.frequency.exponentialRampToValueAtTime(endHz,at+duration);
  gain.gain.setValueAtTime(.001,at);
  gain.gain.exponentialRampToValueAtTime(volume,at+attack);
  gain.gain.exponentialRampToValueAtTime(.001,at+duration);
  source.connect(filter);filter.connect(gain);gain.connect(effects);
  source.start(at);source.stop(at+duration);
 }
 function lowImpact(at,duration,from,to,volume){
  const wave=ctx.createOscillator(),gain=ctx.createGain();
  gain.gain.value=0;
  wave.type='triangle';
  wave.frequency.setValueAtTime(from,at);
  wave.frequency.exponentialRampToValueAtTime(to,at+duration*.55);
  gain.gain.setValueAtTime(.001,at);
  gain.gain.exponentialRampToValueAtTime(volume,at+.009);
  gain.gain.exponentialRampToValueAtTime(.001,at+duration);
  wave.connect(gain);gain.connect(effects);
  wave.start(at);wave.stop(at+duration);
 }
 function playImpact(name){
  const now=ctx.currentTime;
  if(name==='heavySlash'){
   noiseBurst(now,.10,1550,.21,'bandpass');
   const landing=now+.045;
   lowImpact(landing,.34,126,45,.39);
   noiseBurst(landing,.26,390,.27,'lowpass');
   noiseBurst(landing+.012,.09,2300,.12,'bandpass');
   return;
  }
  const last=name==='stoneFinal';
  lowImpact(now,last?.34:.17,last?123:145,last?42:63,last?.36:.20);
  noiseBurst(now,last?.30:.13,last?420:560,last?.29:.20,'lowpass');
  noiseBurst(now+.008,.065,1850,last?.13:.085,'bandpass');
 }
 let lastEmber=-1,lastCardImpact=-1,lastCyclonePulse=-1;
 let lastGlacierFall=-1,lastGlacierBreak=-1;
 let lastEarthGate=-Infinity,lastEarthLaunch=-Infinity,lastEarthImpact=-Infinity;
 let lastLightningCharge=-Infinity,lastLightningStrike=-Infinity,lastLightningShock=-Infinity;
 const vortexCueGap={vortexGate:.8,vortexRise:1.1,vortexGather:.7,vortexFall:.5,vortexImpact:.8};
 const lastVortexCue=Object.fromEntries(Object.keys(vortexCueGap).map(name=>[name,-Infinity]));
 const gardenCueGap={gardenSow:.10,gardenAbsorb:.06,gardenBloom:.08,gardenShot:.065};
 const lastGardenCue=Object.fromEntries(Object.keys(gardenCueGap).map(name=>[name,-Infinity]));
 const linkCueGap={linkFlowerSummon:.16,linkBeamPierce:.05,linkBeamLock:.06,linkBeamTick:.08,linkBeamFade:.12};
 const lastLinkCue=Object.fromEntries(Object.keys(linkCueGap).map(name=>[name,-Infinity]));
 let lastElementImpact=-1;
 function play(name){
  if(!ctx||ctx.state!=='running'||!prefs.effects||document.hidden)return;
  if(['heavySlash','stone','stoneFinal'].includes(name)){playImpact(name);return;}
  const at=ctx.currentTime;
  if(name==='enbuIgnite'){
   // Overlap short gusts as the flame catches and grows along the blade.
   for(let i=0;i<7;i++){
    const t=at+i*.205;
    noiseBurst(t,.40,430+i*105,.19+i*.036,'lowpass',.09,1450+i*170,610+i*90);
    noiseBurst(t+.065,.037,2400,.10+i*.012,'highpass',.003,3700,1500);
    noiseBurst(t+.13+(i%3)*.009,.055,1750,.085,'bandpass',.004,2900,950);
   }
   return;
  }
  if(name==='enbuFlameSlash'){
   lowImpact(at,.36,118,38,.29);
   noiseBurst(at,.49,580,.60,'lowpass',.026,4900,460);
   noiseBurst(at+.025,.34,1800,.31,'bandpass',.018,3700,440);
   for(let i=0;i<5;i++)noiseBurst(at+.13+i*.058,.056,2200,.17-i*.019,'highpass',.003,3400,1150);
   return;
  }
  if(name==='railHorn'||name==='railWhistle'){
   // A steam whistle's adjacent pitches rise together as pressure builds.
   const long=name==='railHorn',duration=long?1.12:.48;
   for(const hz of [311,393,464,622]){
    const osc=ctx.createOscillator(),gain=ctx.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(hz*.86,at);
    osc.frequency.exponentialRampToValueAtTime(hz,at+.11);
    osc.frequency.exponentialRampToValueAtTime(hz*.96,at+duration);
    gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.048,at+.09);
    gain.gain.setValueAtTime(.044,at+duration*.74);gain.gain.exponentialRampToValueAtTime(.001,at+duration);
    osc.connect(gain);gain.connect(effects);osc.start(at);osc.stop(at+duration);
   }
   noiseBurst(at,.43,2400,.085,'bandpass',.04,4200,1000);return;
  }
  if(name==='railClack'){
   for(const offset of [0,.079]){
    noiseBurst(at+offset,.052,1800,.082,'bandpass',.002,2800,630);
    tone(43,at+offset,.078,.063,'triangle',effects,.002);
   }
   noiseBurst(at+.10,.14,890,.057,'lowpass',.012,1930,380);return;
  }
  if(name==='railCrash'){
   tone(32,at,.9,.14,'sine',effects,.003);
   for(let i=0;i<4;i++)noiseBurst(at+i*.11,.46,670,.19/(1+i*.25),'lowpass',.004,3000,110);
   for(const [i,n] of [79,86,74,69].entries())tone(n,at+.2+i*.09,.32,.046,'triangle',effects,.003);
   return;
  }
  if(name==='mechanicBoltClick'||name==='mechanicBoltClack'){
   const heavy=name==='mechanicBoltClack';
   noiseBurst(at,.035,heavy?1350:3200,.09,'bandpass',.002);
   tone(heavy?65:88,at,.045,.06,'triangle',effects,.002);
   noiseBurst(at+(heavy?.042:.017),heavy?.095:.035,heavy?830:2400,heavy?.15:.065,'bandpass',.002);
   if(heavy)tone(48,at+.042,.115,.09,'triangle',effects,.003);
   return;
  }
  if(name==='clockBirdRelease'){
   tone(91,at,.06,.032,'sine',effects,.003);tone(98,at+.034,.07,.024,'sine',effects,.002);return;
  }
  if(name==='walkerPiston'){
   noiseBurst(at,.14,1400,.095,'bandpass',.012,2250,710);
   tone(46,at,.17,.09,'triangle',effects,.004);
   noiseBurst(at+.21,.1,1100,.06,'bandpass',.012,1700,800);
   tone(52,at+.21,.12,.055,'triangle',effects,.004);return;
  }
  if(name==='clockBirdPop'){
   noiseBurst(at,.085,1550,.07,'bandpass',.003);
   tone(57,at,.09,.045,'triangle',effects,.002);return;
  }
  if(name==='titanBuild'&&!barrageBuffer&&typeof requestIdleCallback==='function'){
   requestIdleCallback(prepareBarrage,{timeout:4000});
  }
  if(name==='titanBuild'||name==='titanWarp'){
   [48,55,60,67,79].forEach((n,i)=>{
    tone(n,at+.067*i,.24,.044,'triangle',effects,.004);
    noiseBurst(at+.067*i,.068,2400,.045,'bandpass',.002,3600,520);
   });return;
  }
  if(name==='titanVolley'){
   for(let i=0;i<3;i++)noiseBurst(at+.033*i,.19,1850,.039,'bandpass',.009,3900,540);
   return;
  }
  if(name==='titanBarrage'){playBarrage();return;}
  if(name==='titanGuns'){
   for(let i=0;i<3;i++){
    noiseBurst(at+i*.043,.058,1200,.054,'bandpass',.002,3200,430);
    tone(43+i*4,at+i*.043,.08,.036,'triangle',effects,.002);
   }
   return;
  }
  if(name==='titanBreak'||name==='titanLand'){
   const end=name==='titanBreak',len=end?.98:.55;
   noiseBurst(at,len,620,end?.26:.13,'lowpass',.004,2600,95);
   tone(35,at,len,.095,'sine',effects,.003);
   if(end)[84,79,72,67,76].forEach((n,i)=>tone(n,at+.14+i*.09,.36,.043,'sine',effects,.004));
   return;
  }
  if(name==='airshipSweep'){
   noiseBurst(at,.78,1650,.08,'bandpass',.05,3600,450);
   tone(71,at,.75,.055,'triangle',effects,.03);
   tone(78,at+.05,.68,.035,'triangle',effects,.05);return;
  }
  if(name==='mechanicLaser'){
   tone(92,at,.075,.048,'triangle',effects,.002);
   tone(76,at+.026,.075,.037,'sine',effects,.002);
   return;
  }
  if(name==='wrenchTurn'){
   noiseBurst(at,.105,1900,.045,'bandpass',.006,2700,990);
   for(let i=0;i<3;i++)tone(88+i,at+i*.032,.026,.026,'triangle',effects,.002);
   return;
  }
  if(name==='wrenchDrop'||name==='wrenchBounce'){
   const bounce=name==='wrenchBounce';
   const gain=bounce?.42:1;
   noiseBurst(at,.04,2200,.075*gain,'highpass');
   for(const [note,length,volume] of [[77,.17,.09],[88,.24,.054],[96,.31,.032],[104,.13,.019]])
    tone(note+(bounce?2:0),at,bounce?length*.65:length,volume*gain,'sine',effects,.002);
   return;
  }
  const gardenGap=gardenCueGap[name];
  if(gardenGap){
   if(at+.000001<lastGardenCue[name]+gardenGap)return;
   lastGardenCue[name]=at;
  }
  // Co-located contacts share a light pulse; each of the three launches remains independent.
  const linkGap=linkCueGap[name];
  if(linkGap){
   if(at+.000001<lastLinkCue[name]+linkGap)return;
   lastLinkCue[name]=at;
  }
  // One elemental sound belongs to the cast, independently of its target count.
  const vortexGap=vortexCueGap[name];
  if(vortexGap){
   if(at+.000001<lastVortexCue[name]+vortexGap)return;
   lastVortexCue[name]=at;
  }
  switch(name){
  case 'archCall':
  case 'archArrive':
   for(const [i,n] of [55,62,67,71,74,79].entries())tone(n,at+i*.068,.83,.028,'sine',effects,.045);
   return;
  case 'archSlash':
   noiseBurst(at,.24,1800,.10,'bandpass',.009,3700,780);
   tone(86,at+.03,.24,.037,'triangle',effects,.012);return;
  case 'archJudgment':
   lowImpact(at,.8,140,34,.23);
   for(const [i,n] of [55,62,67,74,79].entries())tone(n,at+i*.055,.88,.034,'triangle',effects,.035);
   return;
  case 'archRain':
   noiseBurst(at,.45,1450,.065,'bandpass',.07,3600,630);
   tone(79,at+.07,.32,.024,'sine',effects,.04);return;
  case 'archFade':
   for(const [i,n] of [86,79,74,67].entries())tone(n,at+i*.085,.60,.026,'sine',effects,.025);
   return;
  case 'revelationSummon':
   lowImpact(at,.38,145,62,.14);
   for(const [i,n] of [60,67,72,76,79,84,88,91].entries())tone(n,at+i*.055,.36,.040,'triangle',effects,.018);
   noiseBurst(at+.10,.40,900,.12,'bandpass',.07,3600,1400);return;
  case 'revelationLaunch':
   noiseBurst(at,.26,1400,.22,'bandpass',.03,6800,1750);
   for(let i=0;i<6;i++)tone(79+i*2,at+i*.032,.19,.027,'sine',effects,.007);return;
  case 'revelationCut':
   noiseBurst(at,.075,2900,.16,'bandpass',.008,5500,1250);
   lowImpact(at+.008,.085,240,108,.11);
   tone(91,at+.004,.09,.018,'triangle',effects,.004);return;
  case 'revelationGather':
   for(let i=0;i<8;i++)tone(55+i*4,at+i*.066,.30,.041,'triangle',effects,.015);
   noiseBurst(at,.48,500,.19,'bandpass',.16,3600,1850);return;
  case 'revelationWind':
   lowImpact(at,.47,125,45,.16);
   noiseBurst(at+.23,.42,380,.26,'bandpass',.12,3600,350);
   tone(72,at+.17,.40,.045,'sine',effects,.045);return;
  case 'revelationImpact':
   lowImpact(at,.68,190,29,.44);
   noiseBurst(at,.42,1400,.32,'lowpass',.007,6500,280);
   lowImpact(at+.035,.4,480,75,.18);
   for(const [i,n] of [55,62,67,74,79,86,91].entries())tone(n,at+i*.037,.75,.042,'triangle',effects,.014);
   for(let i=0;i<5;i++)noiseBurst(at+.15+i*.065,.045,2800+i*230,.065,'highpass');return;
  case 'gungnirCall':
   for(const [i,n] of [55,67,74,79].entries())tone(n,at+i*.047,.45,.034,'triangle',effects,.025);
   return;
  case 'gungnirFall':
   noiseBurst(at,.48,700,.18,'bandpass',.05,3300,660);
   lowImpact(at,.42,650,92,.15);
   tone(91,at+.06,.32,.035,'sine',effects,.035);return;
  case 'gungnirImpact':
   lowImpact(at,.69,160,34,.32);
   noiseBurst(at,.45,1350,.23,'lowpass',.006,5200,380);
   for(const [i,n] of [79,86,91].entries())tone(n,at+i*.055,.54,.047,'triangle',effects,.008);
   return;
  case 'gungnirPulse':
   noiseBurst(at,.25,2100,.035,'bandpass',.02,2500,950);
   tone(74,at,.27,.032,'sine',effects,.025);
   tone(86,at+.06,.28,.024,'sine',effects,.03);return;
  case 'dewLand':tone(87,at,.12,.014,'sine',effects,.014);return;
  case 'dewHeal':case 'dewBarrier':
   tone(79,at,.16,.032,'sine',effects,.015);tone(name==='dewBarrier'?98:91,at+.08,.26,.028,'sine',effects,.025);return;
  case 'growthShower':
   noiseBurst(at,1.25,1800,.07,'bandpass',.12,3400,900);
   for(const [i,n] of [76,81,86,93].entries())tone(n,at+i*.095,.34,.025,'sine',effects,.03);return;
  case 'sunAwaken':lowImpact(at,.7,140,65,.09);tone(67,at,.85,.045,'triangle',effects,.1);return;
  case 'sunStream':noiseBurst(at,.52,950,.06,'bandpass',.055,3200,1350);tone(74,at,.5,.035,'sine',effects,.035);return;
  case 'worldTreeGrow':
   lowImpact(at,.68,145,51,.12);noiseBurst(at,.72,700,.10,'lowpass',.05,2100,270);
   [48,55,60,64,67].forEach((n,i)=>tone(n,at+i*.10,.62,.028,'sine',effects,.04));return;
  case 'worldTreeSpike':
   lowImpact(at,.16,100,44,.08);noiseBurst(at,.22,900,.085,'bandpass',.015,2400,480);return;
  case 'worldTreeFlowerBurst':
   noiseBurst(at,.24,1800,.065,'bandpass',.004,4500,520);tone(79,at,.18,.027,'triangle',effects,.008);return;
  case 'worldTreeRootsRise':
   noiseBurst(at,.48,410,.12,'lowpass',.065,1100,190);lowImpact(at,.45,95,34,.14);return;
  case 'worldTreeRootSlam':
   lowImpact(at,.23,135,37,.19);noiseBurst(at,.22,640,.115,'lowpass',.003,2500,320);return;
  case 'worldTreeFinal':
   lowImpact(at,1.08,170,25,.32);noiseBurst(at,.8,630,.22,'lowpass',.004,5500,170);
   [43,50,55,62,67].forEach((n,i)=>tone(n,at+.05+i*.07,.85,.032,'triangle',effects,.027));return;
  case 'sunBurst':lowImpact(at,.85,190,38,.26);noiseBurst(at,.82,850,.18,'lowpass',.005,5000,280);tone(91,at+.12,.55,.035,'sine',effects,.03);return;
  case 'linkFlowerSummon':
   lowImpact(at,.32,110,55,.065);
   noiseBurst(at,.42,430,.052,'bandpass',.09,1500,650);
   for(const [i,note] of [72,79,84,91].entries())tone(note,at+i*.045,.34-i*.02,.032-i*.003,'sine',effects,.025);
   return;
  case 'linkBeamFire':
   lowImpact(at,.17,1600,430,.16);
   noiseBurst(at,.18,1900,.11,'bandpass',.006,4300,1200);
   tone(86,at+.008,.19,.052,'sine',effects,.005);
   tone(98,at+.018,.12,.021,'triangle',effects,.004);
   return;
  case 'linkBeamPierce':
   noiseBurst(at,.085,3200,.042,'highpass',.003,5000,2200);
   tone(103,at,.07,.018,'sine',effects,.003);
   lowImpact(at,.055,950,480,.035);
   return;
  case 'linkBeamLock':
   lowImpact(at,.08,740,330,.052);
   tone(84,at,.14,.036,'sine',effects,.004);
   tone(91,at+.018,.16,.022,'triangle',effects,.008);
   noiseBurst(at,.10,1700,.028,'bandpass',.006,2800,1000);
   return;
  case 'linkBeamTick':
   tone(88,at,.085,.014,'sine',effects,.007);
   tone(95,at+.012,.075,.009,'sine',effects,.008);
   noiseBurst(at,.055,2100,.012,'bandpass',.008,3000,1700);
   lowImpact(at,.07,620,420,.018);
   return;
  case 'linkBeamFade':
   noiseBurst(at,.26,2200,.026,'bandpass',.035,3200,600);
   tone(93,at,.18,.016,'sine',effects,.02);
   tone(86,at+.055,.20,.012,'sine',effects,.02);
   return;
  case 'gardenSow':
   lowImpact(at,.12,260,120,.04);
   noiseBurst(at,.10,500,.035,'lowpass',.012,800,340);
   tone(76,at+.025,.13,.026,'sine',effects,.014);
   return;
  case 'gardenAbsorb':
   noiseBurst(at,.20,600,.025,'bandpass',.025,1800,2400);
   tone(79,at,.18,.022,'sine',effects,.02);
   tone(86,at+.04,.16,.017,'sine',effects,.018);
   return;
  case 'gardenBloom':
   for(const [i,note] of [76,83,88].entries())tone(note,at+i*.035,.20,.022,'sine',effects,.018);
   noiseBurst(at,.18,1200,.018,'bandpass',.04,1900,800);
   return;
  case 'gardenShot':
   lowImpact(at,.08,1100,500,.06);
   tone(91,at+.006,.09,.03,'sine',effects,.008);
   noiseBurst(at,.06,2500,.025,'bandpass',.008,3400,1700);
   return;
  case 'druidSeedCast':
   noiseBurst(at,.20,620,.065,'bandpass',.035,1850,900);
   for(const [i,note] of [72,79,84].entries())tone(note,at+i*.045,.20,.045,'sine',effects,.018);
   return;
  case 'druidSeedShot':
   lowImpact(at,.10,1020,420,.105);
   tone(91,at+.008,.12,.055,'sine',effects,.008);
   noiseBurst(at,.075,2400,.055,'bandpass',.008,3600,1500);
   return;
  case 'druidSeedImpact':
   lowImpact(at,.095,370,180,.085);
   noiseBurst(at,.085,1350,.07,'bandpass',.009,2300,700);
   tone(79,at+.012,.12,.035,'sine',effects,.012);
   return;
  case 'druidFlowerWind':
   noiseBurst(at,.46,800,.035,'bandpass',.14,1700,520);
   tone(88,at+.12,.28,.018,'sine',effects,.05);
   tone(95,at+.25,.22,.014,'sine',effects,.04);
   return;
  case 'yokaiCharge':
   noiseBurst(at,.26,650,.04,'bandpass',.05,1450,2100);
   for(const [i,note] of [69,76,81].entries())tone(note,at+i*.06,.24,.03,'sine',effects,.035);
   return;
  case 'yokaiLaunch':
   lowImpact(at,.15,480,1150,.075);
   noiseBurst(at,.18,1900,.045,'bandpass',.025,3400,900);
   for(const [i,note] of [88,93,100].entries())tone(note,at+i*.025,.12,.026,'sine',effects,.01);
   return;
  case 'yokaiImpact':
   lowImpact(at,.10,420,150,.075);
   noiseBurst(at,.07,2300,.045,'bandpass',.008,3300,1000);
   tone(88,at+.01,.14,.025,'sine',effects,.012);
   return;
  case 'inkScroll':
   noiseBurst(at,.18,1600,.048,'bandpass',.016,2800,820);return;
  case 'inkMove':
   noiseBurst(at,.15,1400,.043,'bandpass',.02,720,2600);return;
  case 'inkSplash':
   noiseBurst(at,.10,720,.052,'lowpass',.004,2300,420);return;
  case 'inkPulse':
   tone(51,at,.085,.02,'sine',effects,.008);return;
  case 'crowFlutter':case 'crowWing':
   noiseBurst(at,.10,1300,name==='crowFlutter'?.012:.055,'bandpass',.014,1800,750);return;
  case 'crowPin':
   noiseBurst(at,.06,2300,.04,'bandpass',.002,3100,1100);return;
  case 'crowVolley':case 'crowVortex':
   for(let i=0;i<3;i++)noiseBurst(at+i*.055,.13,1450,.038,'bandpass',.014,950,3400);return;
  case 'paradeGate':
   noiseBurst(at,.46,230,.065,'lowpass',.02,500,75);tone(30,at,.54,.043,'triangle',effects,.05);return;
  case 'paradeBell':
   for(const [i,n] of [94,101,106].entries())tone(n,at+i*.035,.45,.022/(i+1),'sine',effects,.003);return;
  case 'paradeHorde':
   for(let i=0;i<5;i++){
    const t=at+i*.115,base=[84,210,112,360,145][i],voice=ctx.createOscillator(),throat=ctx.createBiquadFilter(),gain=ctx.createGain();
    voice.type='sawtooth';voice.frequency.setValueAtTime(base,t);voice.frequency.exponentialRampToValueAtTime(base*1.85,t+.08);voice.frequency.exponentialRampToValueAtTime(base*.65,t+.35);
    throat.type='bandpass';throat.Q.value=4;throat.frequency.setValueAtTime(700+i*220,t);throat.frequency.exponentialRampToValueAtTime(430+i*92,t+.35);
    gain.gain.setValueAtTime(.0001,t);gain.gain.exponentialRampToValueAtTime(.067,t+.046);gain.gain.exponentialRampToValueAtTime(.0001,t+.38);
    voice.connect(throat);throat.connect(gain);gain.connect(effects);voice.start(t);voice.stop(t+.39);
    noiseBurst(t,.075,180,.045,'lowpass',.003,510,80);
   }return;
  case 'crowThunder':
   noiseBurst(at,.23,1100,.065,'lowpass',.002,3800,360);
   tone(43,at+.012,.21,.045,'triangle',effects,.007);return;
  case 'crowCall':
   tone(78,at,.12,.035,'triangle',effects,.01);tone(92,at+.07,.14,.026,'sine',effects,.015);return;
  case 'crowZap':
   noiseBurst(at,.085,2100,.055,'bandpass',.002,5100,850);
   tone(69,at,.055,.024,'sawtooth',effects,.003);return;
  case 'foxArrival':
   [89,96,101].forEach((n,i)=>tone(n,at+i*.075,.24,.035,'sine',effects,.018));return;
  case 'gobArrival':case 'gobCrash':
   noiseBurst(at,.26,680,.13,'lowpass',.004,2300,180);
   tone(38,at,.26,.075,'triangle',effects,.005);return;
  case 'gobCloud':
   noiseBurst(at,.15,1200,.065,'bandpass',.012,1700,420);return;
  case 'gobCharge':
   [58,65,72].forEach((n,i)=>tone(n,at+i*.1,.17,.035,'triangle',effects,.03));return;
  case 'gobThump':
   noiseBurst(at,.085,680,.09,'lowpass',.002,1700,330);
   tone(46,at,.11,.05,'triangle',effects,.002);return;
  case 'weaselWind':
   noiseBurst(at,.24,1400,.07,'bandpass',.025,900,3800);
   tone(93,at+.04,.13,.02,'sine',effects,.012);return;
  case 'talismanPop':
   noiseBurst(at,.135,900,.09,'lowpass',.003,3400,420);
   tone(55,at,.085,.05,'triangle',effects,.003);return;
  case 'weaselCut':
   noiseBurst(at+.034,.055,3600,.045,'bandpass',.002,6100,1800);
   noiseBurst(at,.085,2600,.075,'bandpass',.004,5400,1350);
   tone(99,at+.015,.11,.026,'triangle',effects,.004);return;
  case 'foxScratchA': case 'foxScratchB':
   noiseBurst(at,.10,2400,.096,'bandpass',.004,name==='foxScratchA'?4400:5100,1150);
   tone(name==='foxScratchA'?89:94,at+.018,.06,.022,'triangle',effects,.005);
   return;
  case 'yokaiFox':
   for(const [i,note] of [88,95,100].entries())tone(note,at+i*.075,.23,.022,'sine',effects,.025);
   return;
  case 'vortexGate':
   lowImpact(at,.34,132,47,.19);
   noiseBurst(at,.29,430,.11,'bandpass',.055,1540,380);
   for(const [i,note] of [62,69,74,81].entries()){
    tone(note,at+i*.045,.30,.030-i*.003,'sine',effects,.008);
    noiseBurst(at+i*.045,.035,1900+i*560,.025,'highpass',.002);
   }
   return;
  case 'vortexRise':
   // A continuous rising rush is braided with fire, ice, stone and electric grains.
   for(let i=0;i<4;i++){
    noiseBurst(at+i*.18,.43,510+i*160,.115,'bandpass',.16,1800+i*650,2400+i*520);
    lowImpact(at+i*.20,.24,74+i*16,148+i*31,.042);
   }
   for(let i=0;i<9;i++){
    noiseBurst(at+.025+i*.091,.045,780+(i%4)*730,.041,'bandpass',.003);
    if(i%2===0)tone(88+(i%3)*5,at+.06+i*.091,.15,.018,'sine',effects,.003);
   }
   noiseBurst(at+.37,.032,4800,.055,'highpass',.001);
   noiseBurst(at+.69,.028,5600,.043,'highpass',.001);
   return;
  case 'vortexGather':
   lowImpact(at,.48,67,168,.095);
   noiseBurst(at,.40,1300,.09,'bandpass',.18,2900,4200);
   noiseBurst(at+.19,.26,3400,.045,'highpass',.06,5100,6200);
   for(const [i,note] of [79,86,91].entries()){
    tone(note,at+i*.065,.47-i*.035,.036-i*.006,'sine',effects,.045);
    tone(note+12,at+.035+i*.065,.23,.010,'triangle',effects,.008);
   }
   return;
  case 'vortexFall':
   noiseBurst(at,.33,4200,.22,'bandpass',.02,5100,390);
   noiseBurst(at+.055,.25,1700,.13,'lowpass',.025,2300,190);
   lowImpact(at,.34,320,66,.15);
   for(const delay of [.035,.12,.205])noiseBurst(at+delay,.026,3800,.045,'highpass',.001);
   return;
  case 'vortexImpact':
   // The initial fracture has a weighted bass body and four distinct debris tails.
   lowImpact(at,.56,164,31,.30);
   noiseBurst(at,.36,1400,.23,'lowpass',.006,2700,170);
   noiseBurst(at,.065,4600,.13,'highpass',.001);
   lowImpact(at+.18,.49,78,29,.11);
   for(const [i,delay] of [.055,.15,.26,.38].entries()){
    noiseBurst(at+delay,.105,1380-i*230,.09-i*.016,'bandpass',.002,2100-i*260,430-i*70);
    tone([94,102,89,97][i],at+delay,.25,.030-i*.004,'sine',effects,.003);
   }
   for(const [i,delay] of [.018,.071,.125,.21].entries())
    noiseBurst(at+delay,.025,5300-i*400,.055-i*.008,'highpass',.001);
   noiseBurst(at+.28,.35,860,.055,'bandpass',.025,1700,410);
   return;
  case 'elementMark':
   tone(79,at,.13,.07,'sine',effects);tone(86,at+.055,.16,.06,'triangle',effects);return;
  case 'element-fire':
   lowImpact(at,.24,158,48,.23);noiseBurst(at,.44,1600,.30,'bandpass',.014,2300,540);
   for(const delay of [.06,.14,.23])noiseBurst(at+delay,.04,3400,.12,'highpass');return;
  case 'element-earth':
   lowImpact(at,.28,126,36,.34);
   for(const delay of [0,.06,.11,.20])noiseBurst(at+delay,.09,840,.23,'bandpass',.001,1500,320);return;
  case 'earthGate':
   if(at+.000001<lastEarthGate+.8)return;
   lastEarthGate=at;
   lowImpact(at,.66,92,32,.24);
   noiseBurst(at,.48,285,.21,'lowpass',.09,700,180);
   noiseBurst(at+.27,.42,720,.11,'bandpass',.075,1250,320);
   tone(43,at+.08,.84,.027,'sine',effects,.12);
   tone(50,at+.13,.72,.019,'sine',effects,.11);
   for(const [i,delay] of [.07,.19,.32,.52].entries())
    noiseBurst(at+delay,.06,1450+i*180,.055-i*.009,'bandpass',.004);
   return;
  case 'earthLaunch':{
   // Many visible stones share a restrained, varied stream of launch sounds.
   if(at+.000001<lastEarthLaunch+.10)return;
   lastEarthLaunch=at;
   const weight=.88+Math.random()*.24;
   lowImpact(at,.115,136*weight,52*weight,.085);
   noiseBurst(at,.19,520*weight,.12,'bandpass',.018,1680*weight,500*weight);
   noiseBurst(at+.018,.155,1900*weight,.045,'highpass',.026,2600*weight,950*weight);
   noiseBurst(at+.035,.055,970*weight,.060,'bandpass',.002);
   return;
  }
  case 'earthImpact':{
   // The impact throttle is independent so launches cannot suppress contact feedback.
   if(at+.000001<lastEarthImpact+1/12)return;
   lastEarthImpact=at;
   const weight=.85+Math.random()*.30;
   lowImpact(at,.18,118*weight,41*weight,.14);
   noiseBurst(at,.048,2000*weight,.13,'bandpass',.001,2800*weight,900*weight);
   noiseBurst(at+.006,.18,580*weight,.10,'lowpass',.005,1100*weight,220*weight);
   for(const [i,delay] of [.05,.105,.17].entries())
    noiseBurst(at+delay+Math.random()*.012,.038,1300+Math.random()*1800,
     .055-i*.016,'bandpass',.002);
   return;
  }
  case 'lightningCharge':
   if(at+.000001<lastLightningCharge+.8)return;
   lastLightningCharge=at;
   // A rising electrical field belongs to the cast, not to each overhead circle.
   noiseBurst(at,.46,580,.10,'bandpass',.14,2400,4200);
   noiseBurst(at+.19,.25,3500,.035,'highpass',.04,4800,6200);
   lowImpact(at,.32,150,74,.055);
   for(const [i,n] of [79,86,91].entries())tone(n,at+.08+i*.105,.24,.020-i*.003,'sine',effects,.035);
   for(const delay of [.11,.24,.37])noiseBurst(at+delay,.036,4200,.035,'highpass',.001);
   return;
  case 'lightningStrike':
   if(at+.000001<lastLightningStrike+.65)return;
   lastLightningStrike=at;
   // One snap and a low thunder tail cover a simultaneous eight-target impact.
   noiseBurst(at,.038,5200,.22,'highpass',.001);
   lowImpact(at+.006,.48,124,31,.24);
   noiseBurst(at+.014,.19,1250,.15,'bandpass',.003,2350,330);
   noiseBurst(at+.075,.42,280,.14,'lowpass',.035,620,105);
   noiseBurst(at+.22,.33,180,.07,'lowpass',.04,260,80);
   noiseBurst(at+.095,.06,3100,.06,'highpass',.001);
   return;
  case 'lightningShock':{
   if(at+.000001<lastLightningShock+.45)return;
   lastLightningShock=at;
   // Short restrained crackles can repeat without masking the next attack.
   const pitch=.92+Math.random()*.16;
   noiseBurst(at,.032,3800*pitch,.065,'highpass',.001);
   noiseBurst(at+.058,.027,4900*pitch,.040,'highpass',.001);
   noiseBurst(at+.112,.035,2900*pitch,.028,'bandpass',.001,4600*pitch,1700*pitch);
   lowImpact(at,.09,740*pitch,170*pitch,.022);
   return;
  }
  case 'glacierWind':
   noiseBurst(at,.62,1750,.17,'bandpass',.09,740,3200);
   tone(91,at+.17,.35,.045,'sine',effects);return;
  case 'glacierFall':
   if(at-lastGlacierFall<.17)return;
   lastGlacierFall=at;
   noiseBurst(at,.44,1100,.10,'bandpass',.20,3100,1500);
   noiseBurst(at+.10,.24,4400,.023,'highpass',.035,6100,3500);
   tone(105+Math.random()*2,at+.14,.13,.012,'sine',effects,.006);return;
  case 'glacierBreak':
   if(at-lastGlacierBreak<.13)return;
   lastGlacierBreak=at;
   lowImpact(at,.11,125,53,.16);noiseBurst(at,.08,2750,.23,'highpass',.001);
   for(const [i,n] of [90,100,94].entries())tone(n+Math.random()*3,at+i*.036,.12,.048,'triangle',effects,.001);
   for(const [i,delay] of [.06,.14].entries())noiseBurst(at+delay,.085,4800,i?.025:.040,'highpass',.001,5200,2300);
   return;
  case 'element-ice':
   noiseBurst(at,.15,3800,.18,'highpass',.003);
   for(const [i,n] of [85,92,97,104].entries())tone(n,at+i*.039,.24,.095,'sine',effects,.002);return;
  case 'element-volt':case 'elementArc':
   for(const delay of [0,.023,.07])noiseBurst(at+delay,.038,3200,.18,'highpass',.001);
   lowImpact(at,.12,520,85,.12);return;
  case 'bloomKindle':
   noiseBurst(at,.48,750,.24,'bandpass',.15,650,2400);
   for(const delay of [0,.09,.18,.29])noiseBurst(at+delay,.035,3100,.11,'highpass');return;
  case 'bloomVolley':
   lowImpact(at,.32,180,48,.31);
   for(const delay of [0,.065,.13])noiseBurst(at+delay,.27,1250,.22,'bandpass',.024,2200,540);return;
  case 'elementSizzle':
   if(at-lastElementImpact<.055)return;
   lastElementImpact=at;lowImpact(at,.12,165,58,.16);
   noiseBurst(at,.22,2200,.20,'bandpass',.004,2900,850);return;
  case 'breakerClang':
  case 'breakerClangHeavy':{
   const heavy=name==='breakerClangHeavy';
   noiseBurst(at,.038,3300,.23,'highpass',.001);
   lowImpact(at,.11,heavy?148:185,68,.23);
   for(const [note,duration,gain] of [[86,.20,.12],[94,.14,.068],[101,.085,.042]])
    tone(note-(heavy?3:0),at+.003,duration*(heavy?1.35:1),gain,'sine',effects,.002);
   return;
  }
  case 'breakerDrive':
  case 'breakerJab':
   noiseBurst(at,.055,1500,.14,'bandpass',.002);
   lowImpact(at,.10,name==='breakerDrive'?177:223,68,.21);return;
  case 'redlinePin1':case 'redlinePin2':case 'redlinePin3':{
   const pin=Number(name.slice(-1));noiseBurst(at,.23,1800,.08+pin*.013,'bandpass',.018,2500+pin*300,1300);lowImpact(at,.09,140+18*pin,66,.17);
   noiseBurst(at,.055,2200,.12,'highpass',.002);
   tone(64+pin*5,at+.012,.09+pin*.03,.10,'triangle',effects,.002);
   if(pin===3)tone(90,at+.048,.17,.095,'sine',effects,.002);return;
  }
  case 'redlineSteam':
   noiseBurst(at,.32,1600,.14,'bandpass',.048,3200,1800);return;
  case 'twinPunchHit':
   lowImpact(at,.14,185,50,.32);noiseBurst(at,.045,1950,.19,'bandpass',.002);
   lowImpact(at+.085,.12,125,44,.22);noiseBurst(at+.085,.06,940,.13,'lowpass');return;
  case 'twinFinalBlast':
   noiseBurst(at,.06,3200,.29,'highpass',.002);lowImpact(at,.54,155,30,.44);
   noiseBurst(at+.025,.64,900,.30,'lowpass',.009,2300,160);
   for(let i=1;i<8;i++){lowImpact(at+.10*i,.115,115-i*5,37,.17-i*.012);noiseBurst(at+.10*i,.07,1200-i*70,.085,'bandpass');}
   return;
  case 'redlineBurst':
   noiseBurst(at,.07,2900,.30,'highpass',.002);lowImpact(at,.45,166,32,.48);
   noiseBurst(at+.02,.3,1200,.30,'lowpass',.012,2200,230);return;
  case 'redlineRubble':
   lowImpact(at,.23,103,40,.24);
   for(let i=0;i<4;i++)noiseBurst(at+i*.045,.07,1350-i*180,.10,'bandpass');return;
  case 'missileLaunch':
   noiseBurst(at,.048,2300,.13,'highpass',.002);lowImpact(at,.08,165,70,.12);return;
  case 'missileFlight':
   noiseBurst(at,.20,1450,.064,'bandpass',.019,2600,720);return;
  case 'missileImpact':
   lowImpact(at,.23,138,39,.22);noiseBurst(at,.16,1000,.16,'lowpass',.003,2600,280);return;
  case 'groundScrape':
   noiseBurst(at,.19,690,.22,'bandpass',.014,1700,520);
   noiseBurst(at+.018,.15,220,.19,'lowpass');
   for(let i=0;i<4;i++)noiseBurst(at+.029+i*.032,.022,1850-170*i,.075,'highpass',.002);
   return;
  case 'groundBurst':
   lowImpact(at,.45,158,32,.55);noiseBurst(at,.045,3150,.32,'highpass',.002);
   noiseBurst(at+.012,.40,1050,.36,'lowpass',.012,2450,160);
   lowImpact(at+.075,.28,94,43,.24);
   for(let i=0;i<5;i++){const delay=.13+i*.057;lowImpact(at+delay,.066,180-i*12,65,.095);noiseBurst(at+delay,.034,1600-i*170,.09,'bandpass');}
   return;
  case 'breakerDetonate':
   noiseBurst(at,.045,3600,.32,'highpass',.001);
   lowImpact(at,.32,172,34,.47);
   noiseBurst(at+.014,.26,900,.31,'lowpass',.004,2200,180);
   lowImpact(at+.055,.22,89,36,.19);
   for(let i=0;i<3;i++)noiseBurst(at+.07+i*.035,.025,2400-i*300,.065,'bandpass',.002);
   return;
  case 'cardSpinSweep':
   for(let i=0;i<3;i++)noiseBurst(at+.021*i,.095,1400+i*320,.12,'bandpass',.014,3500,750);
   return;
  case 'cardOrbitDeal':
   for(let i=0;i<5;i++)noiseBurst(at+i*.034,.042,1650+i*190,.13,'highpass');
   tone(74,at+.13,.18,.046,'triangle',effects);return;
  case 'cardWhistle':
   noiseBurst(at,.085,1450,.14,'bandpass',.014,2700,950);return;
  case 'cardSalvo':
   for(let i=0;i<4;i++)noiseBurst(at+i*.018,.095,1600,.14,'bandpass',.012,3500,680);
   lowImpact(at,.14,220,80,.14);return;
  case 'cardBurst':
   if(at-lastCardImpact<.055)return;
   lastCardImpact=at;
   noiseBurst(at,.12,2700,.24,'bandpass',.005,3200,550);
   lowImpact(at,.15,158,54,.20);return;
  case 'cardTempoReady':
   for(const [i,n] of [69,76,81].entries())tone(n,at+.045*i,.16,.065,'triangle',effects);
   return;
  case 'cardRicochet':
   tone(87,at,.075,.045,'triangle',effects);
   noiseBurst(at+.02,.08,3100,.075,'bandpass',.008,3700,1000);return;
  case 'cardCycloneThrow':
   for(let i=0;i<5;i++)noiseBurst(at+i*.019,.08,1050+i*340,.13,'bandpass',.012,3300,1350);
   return;
  case 'cardCycloneWind':
   if(at-lastCyclonePulse<.12)return;
   lastCyclonePulse=at;
   noiseBurst(at,.44,550,.19,'bandpass',.11,1600,480);
   noiseBurst(at+.17,.12,2100,.09,'highpass');return;
  case 'dragonGather':
   [50,57,62,69].forEach((n,i)=>tone(n,at+i*.068,.28,.042,'sine',effects,.08));
   noiseBurst(at,.43,380,.12,'bandpass',.31,2800,900);return;
  case 'dragonBreak':
   lowImpact(at,.41,181,36,.26);noiseBurst(at,.27,740,.20,'lowpass',.004,5200,220);
   for(let i=0;i<6;i++)noiseBurst(at+.09+i*.17,.19,490+i*100,.089,'bandpass',.032,2190,320);
   return;
  case 'dragonRise':
   for(let i=0;i<3;i++){const t=at+i*.24;noiseBurst(t,.27,300,.16,'bandpass',.062,2200,850);tone(43+i*5,t,.22,.055,'triangle',effects,.035);}
   return;
  case 'dragonBurst':
   lowImpact(at,.66,170,27,.35);noiseBurst(at,.58,750,.28,'lowpass',.004,6500,180);
   noiseBurst(at+.095,.21,2100,.12,'highpass',.003,6200,1000);
   [62,69,74,81].forEach((n,i)=>tone(n,at+i*.05,.45,.032,'sine',effects,.026));return;
  case 'spiritGather':
   // A low resonant fifth opens into bright overtones as the sphere fills.
   tone(38,at,1.15,.14,'sine',effects,.69);
   tone(45,at+.06,1.06,.085,'triangle',effects,.64);
   for(const [i,note] of [62,69,74,81].entries())
    tone(note,at+.20+i*.19,.35,.052,'sine',effects,.095);
   noiseBurst(at+.70,.45,420,.17,'bandpass',.36,2360,1540);
   return;
  case 'spiritThrow':
   lowImpact(at,.28,228,62,.31);
   noiseBurst(at,.42,760,.28,'bandpass',.048,3000,260);
   noiseBurst(at+.09,.19,2100,.13,'highpass',.025,3200,850);
   return;
  case 'spiritBlast':
   noiseBurst(at,.09,2900,.30,'bandpass',.004,4100,630);
   lowImpact(at+.012,.75,153,38,.44);
   noiseBurst(at+.018,.47,860,.38,'lowpass',.024,2600,130);
   for(const [i,pitch] of [99,77,58].entries()){
    const echo=at+.13+i*.19;
    lowImpact(echo,.28,pitch,37,.18-i*.035);
    noiseBurst(echo,.24,1400,.13-i*.029,'bandpass',.016,1800,310);
   }
   return;
  case 'energyPalmAwaken':
   noiseBurst(at,.065,2100,.22,'bandpass',.005,2800,800);
   lowImpact(at,.22,148,70,.22);
   noiseBurst(at+.05,.42,310,.17,'bandpass',.30,2400,970);
   for(const [i,note] of [60,67,74].entries())
    tone(note,at+.08+i*.095,.38,.074,'sine',effects,.026);
   return;
  case 'vortexCharge':
   noiseBurst(at,.35,330,.17,'bandpass',.27,1420,960);return;
  case 'vortexRelease':
   lowImpact(at,.14,510,130,.26);
   noiseBurst(at,.16,2600,.23,'bandpass',.009,3200,570);return;
  case 'vortexPull':
   for(let i=0;i<3;i++){
    noiseBurst(at+i*.32,.44,290+i*190,.16+i*.025,'bandpass',.30,1280+i*470,750+i*230);
   }
   lowImpact(at+.62,.43,74,230,.14);return;
  case 'vortexBlast':
   lowImpact(at,.48,174,40,.39);
   noiseBurst(at,.38,1700,.34,'lowpass',.012,3400,190);
   noiseBurst(at+.09,.38,2700,.13,'bandpass',.015,3100,510);return;
  case 'qiRelease':
  case 'qiHeavyRelease':{
   const heavy=name==='qiHeavyRelease';
   noiseBurst(at,heavy?.18:.10,1250,heavy?.20:.13,'bandpass',.008,2400,660);
   lowImpact(at,heavy?.19:.10,heavy?410:580,heavy?105:220,heavy?.22:.14);
   return;
  }
  case 'qiHit':
  case 'qiHeavyHit':{
   const heavy=name==='qiHeavyHit';
   lowImpact(at,heavy?.22:.10,heavy?176:280,heavy?53:108,heavy?.29:.19);
   noiseBurst(at,.06,2000,.12,'bandpass');
   tone(heavy?70:81,at+.01,heavy?.16:.09,.07,'sine',effects);
   return;
  }
  case 'kingSummon':
   lowImpact(at,.13,240,520,.11);
   lowImpact(at+.10,.16,305,620,.085);
   return;
  case 'kingVolley':
   noiseBurst(at,.09,950,.09,'bandpass');
   lowImpact(at+.015,.13,540,160,.16);
   return;
  case 'kingSplat':
   lowImpact(at,.095,310,86,.12);
   noiseBurst(at+.008,.075,1250,.09,'bandpass');
   return;
  case 'kingLanding':
   lowImpact(at,.38,125,38,.33);
   noiseBurst(at,.18,680,.20,'lowpass');
   lowImpact(at+.055,.20,290,78,.11);
   return;
  case 'blackBladeDraw':
   noiseBurst(at,.15,2700,.2,'bandpass',.007,4700,1100);
   noiseBurst(at+.018,.19,850,.27,'bandpass',.023,2400,550);
   return;
  case 'rainBlink':
   noiseBurst(at,.13,900,.23,'bandpass',.018,3100,450);
   return;
  case 'rainImpact':
   noiseBurst(at,.19,2900,.31,'bandpass',.005,3800,660);
   lowImpact(at,.115,230,81,.14);
   return;
  case 'rainVoice':
  case 'tideWash':
  case 'fluxStartVoice':
  case 'fluxSeventhVoice':
  case 'enbuJumpVoice':
  case 'enbuDiveVoice':
  case 'enbuFlameClip':
  case 'basinVoice':
  case 'whirlpoolVoice':
  case 'seventhVoice':
  case 'tideVoice':
  case 'tideSplash':
  case 'danceVoice':
  case 'danceSplash':
  case 'wheelVoice':
  case 'wheelSplash':
  case 'surfaceVoice':
  case 'surfaceSplash':{
   const spoken=name.endsWith('Voice');
   const skill=name.replace(/Voice$|Splash$|Wash$/,'');
   if(spoken&&!skillDialogue)return;
   const part=name==='enbuFlameClip'?'enbu-flame':skill+(spoken?'-dialogue':name==='tideWash'?'-wash':'-splash');
   loadWaterClip(part).then(buffer=>{
    if(!buffer||document.hidden||ctx.state!=='running')return;
    const elapsed=ctx.currentTime-at;
    if(elapsed>=buffer.duration)return;
    const source=ctx.createBufferSource();
    const voiceBus=tanjiroAdvancedVoices.has(name)?tanjiroAdvancedDialogueBus:dialogueBus;
    source.buffer=buffer;source.connect(spoken?voiceBus:effects);source.start(ctx.currentTime,elapsed);
   });
   return;
  }
  case 'level':
   noiseBurst(at+.05,.44,800,.105,'bandpass',.14,1750,3200);
   [72,76,79].forEach((note,i)=>tone(note,at+.12+i*.13,.18,.055,'sine',effects,.025));
   tone(84,at+.60,.42,.12,'sine',effects,.006);
   tone(96,at+.60,.19,.035,'sine',effects,.004);
   return;
  case 'meteorCast':
   tone(55,at,.22,.09,'triangle',effects);
   tone(74,at+.032,.18,.061,'sine',effects);
   tone(86,at+.066,.16,.041,'sine',effects);
   return;
  case 'meteorFall':
   noiseBurst(at,.42,2100,.12,'bandpass');
   noiseBurst(at+.15,.34,970,.22,'lowpass');
   lowImpact(at+.21,.28,245,71,.16);
   return;
  case 'meteorImpact':
   lowImpact(at,.46,155,38,.40);
   noiseBurst(at,.32,510,.35,'lowpass');
   noiseBurst(at+.012,.095,2500,.21,'bandpass');
   [0,.055,.14,.21].forEach((delay,i)=>noiseBurst(at+delay,.05,1750+i*310,.14-i*.023,'highpass'));
   return;
  case 'meteorCrackle':
   noiseBurst(at,.12,800,.053,'bandpass');
   noiseBurst(at+.06,.03,2600,.052,'highpass');
   return;
  case 'iceFreeze':
   noiseBurst(at,.31,1300,.10,'bandpass');
   [0,.038,.097,.12,.19,.265,.30].forEach((delay,i)=>{
    noiseBurst(at+delay,.034,1700+i*340,.16,'highpass');
    tone(78+i*2,at+delay,.085,.035,'triangle',effects,.003);
   });
   return;
  case 'iceBurst':
   lowImpact(at,.14,202,60,.26);
   noiseBurst(at,.15,2500,.34,'highpass');
   [0,.027,.064,.11,.17,.23].forEach((delay,i)=>{
    noiseBurst(at+delay,.048,4200-i*260,.14-i*.014,'bandpass');
    tone([97,105,89,101,95,86][i],at+delay,.15,.055-i*.006,'triangle',effects,.003);
   });
   return;
  case 'judgmentPortal':
   lowImpact(at,.65,122,31,.27);noiseBurst(at,.45,430,.19,'bandpass',.075,980,220);
   tone(31,at+.08,.52,.075,'sawtooth',effects,.06);return;
  case 'judgmentSweep':
   [72,79,86].forEach((note,i)=>tone(note,at+i*.029,.16,.042-i*.007,'triangle',effects,.003));
   noiseBurst(at+.038,.115,1300,.18,'highpass',.012,5100,2500);
   noiseBurst(at,.27,520,.27,'bandpass',.032,2380,690);
   lowImpact(at+.06,.21,156,53,.19);tone(69,at+.09,.19,.046,'triangle',effects,.004);return;
  case 'judgmentReturn':
   [87,80,68].forEach((note,i)=>tone(note,at+i*.035,.20,.043-i*.007,'triangle',effects,.003));
   noiseBurst(at+.025,.21,4200,.16,'bandpass',.009,5300,430);
   noiseBurst(at,.32,730,.25,'bandpass',.045,3100,1050);
   lowImpact(at+.06,.24,139,50,.22);tone(76,at+.10,.20,.05,'triangle',effects,.004);return;
  case 'judgmentFracture':
   [91,83,88,76,79,68].forEach((note,i)=>{
    const echo=at+.035+i*.055;
    tone(note,echo,.17,.047-i*.005,'triangle',effects,.002);
    noiseBurst(echo,.056,3800-i*320,.095-i*.01,'highpass');
   });
   lowImpact(at+.32,.38,74,27,.13);
   lowImpact(at,.58,191,29,.40);noiseBurst(at,.16,2200,.28,'bandpass');
   [0,.05,.13,.22,.34].forEach((delay,i)=>noiseBurst(at+delay,.14,1600-i*230,.15-i*.018,'bandpass'));
   lowImpact(at+.18,.44,93,33,.20);return;
  case 'cavalryPortal':
   noiseBurst(at,.52,560,.21,'bandpass',.08,1050,170);
   lowImpact(at+.10,.48,138,34,.24);tone(36,at,.49,.08,'sawtooth',effects,.08);return;
  case 'cavalryHooves':
   [0,.082].forEach((delay,i)=>{
    lowImpact(at+delay,.115,150-i*22,56,.16-i*.025);
    noiseBurst(at+delay,.043,1150+i*340,.11,'bandpass');
   });return;
  case 'cavalrySmoke':
   noiseBurst(at,.39,3300,.18,'bandpass',.012,3100,520);
   noiseBurst(at+.08,.32,960,.09,'lowpass');return;
  case 'deathRoar':
   lowImpact(at,.82,128,38,.30);
   noiseBurst(at,.56,520,.22,'bandpass');
   noiseBurst(at+.08,.42,1120,.13,'bandpass');
   [0,.16,.34].forEach((delay,i)=>{
    lowImpact(at+delay,.43,102-i*8,45,.17/(i+1));
    tone(41-i*2,at+delay,.46,.075/(i+1),'sawtooth',effects,.055);
   });
   return;
  case 'shadowPlant':
   lowImpact(at,.23,165,44,.32);noiseBurst(at,.09,1350,.22,'bandpass');
   tone(79,at+.01,.16,.065,'triangle',effects,.003);
   noiseBurst(at+.06,.19,540,.13,'lowpass');return;
  case 'shadowErupt':
   noiseBurst(at,.14,2600,.19,'highpass');lowImpact(at+.04,.13,134,57,.18);
   [70,78,86].forEach((n,i)=>tone(n,at+.023*i,.13,.044,'triangle',effects,.006));return;
  case 'graspRise':
   lowImpact(at,.28,130,46,.22);noiseBurst(at+.04,.24,880,.15,'lowpass');return;
  case 'graspClench':
   noiseBurst(at,.10,2400,.19,'bandpass');tone(153,at+.02,.15,.065,'triangle',effects,.004);return;
  case 'graspDrag':
   noiseBurst(at,.18,780,.11,'bandpass');lowImpact(at,.09,100,65,.10);return;
  case 'graspFinish':
   lowImpact(at,.24,142,40,.24);noiseBurst(at+.02,.14,1250,.11,'lowpass');return;
  case 'soulDrop':
   tone(700,at,.12,.06,'sine',effects,.006);
   tone(460,at+.065,.18,.045,'triangle',effects,.008);return;
  case 'soulAbsorb':
   noiseBurst(at,.12,1500,.04,'bandpass');
   [410,620,830].forEach((hz,i)=>tone(hz,at+i*.045,.17,.047,'sine',effects,.01));return;
  case 'crossfireRelease':
   noiseBurst(at,.26,820,.14,'lowpass');
   noiseBurst(at+.035,.18,1650,.075,'bandpass');
   noiseBurst(at+.12,.05,2500,.045,'highpass');
   return;
  case 'fireballLaunch':
   noiseBurst(at,.26,720,.27,'lowpass');
   noiseBurst(at+.025,.19,1550,.19,'bandpass');
   noiseBurst(at+.07,.16,2600,.11,'bandpass');
   lowImpact(at,.19,155,77,.14);
   return;
  case 'fireballImpact':
   lowImpact(at,.20,180,48,.26);
   noiseBurst(at,.29,1200,.33,'lowpass');
   noiseBurst(at+.015,.10,2500,.17,'bandpass');
   noiseBurst(at+.11,.05,3300,.09,'highpass');
   return;
  case 'fireballEmber':
   if(at-lastEmber<.18)return;
   lastEmber=at;
   noiseBurst(at,.28,840,.11,'lowpass');
   for(const delay of [.016,.081,.19])noiseBurst(at+delay,.024,1800+Math.random()*1800,.10,'bandpass');
   return;
  case 'magicBoltRelease':
   lowImpact(at,.15,260,660,.085);
   for(const [delay,hz,volume] of [[0,1800,.17],[.019,3100,.20],[.048,2200,.16],[.062,4300,.19],[.102,2900,.15],[.132,3700,.10]]){
    noiseBurst(at+delay,.027,hz,volume,'bandpass');
   }
   return;
  case 'magicBoltImpact':
   noiseBurst(at,.045,4300,.26,'highpass');
   lowImpact(at,.085,330,90,.19);
   noiseBurst(at+.018,.045,2400,.22,'bandpass');
   noiseBurst(at+.059,.022,3700,.11,'bandpass');
   return;
  case 'staffBoltCharge':
   lowImpact(at,.14,440,1047,.095);
   tone(90,at+.042,.10,.046,'sine',effects,.022);
   return;
  case 'scholarLift': case 'scholarLand':
   noiseBurst(at,.21,1150,.085,'bandpass');tone(71,at,.12,.075,'sine',effects);
   tone(name==='scholarLift'?83:64,at+.07,.16,.064,'sine',effects);return;
  case 'scholarMark':
   tone(90,at,.12,.065,'sine',effects,.005);return;
  case 'scholarLink':
   [76,83,88].forEach((n,i)=>tone(n,at+i*.045,.15,.08,'triangle',effects,.005));return;
  case 'wishRain':
   noiseBurst(at,.29,2600,.07,'bandpass');tone(93,at+.09,.19,.05,'sine',effects);return;
  case 'wishTouch':
   tone(96,at,.42,.085,'sine',effects);return;
  case 'wishDawn':
   lowImpact(at,.45,240,48,.19);[55,62,67,71].forEach((n,i)=>tone(n,at+i*.026,.72,.055,'sine',effects));return;
  case 'whaleSurface':
   tone(53,at,.55,.075,'sine',effects,.09);tone(65,at+.15,.63,.055,'sine',effects,.12);return;
  case 'whaleSplash':
   lowImpact(at,.35,168,43,.23);noiseBurst(at,.19,1900,.17,'bandpass');
   noiseBurst(at+.06,.46,940,.13,'lowpass');noiseBurst(at+.17,.34,3400,.065,'highpass');
   tone(34,at+.015,.26,.095,'sine',effects,.008);return;
  case 'fairySummon':
   [78,85,90,97].forEach((n,i)=>tone(n,at+i*.055,.24,.06,'sine',effects));return;
  case 'fairyWings':
   noiseBurst(at,.045,3200,.016,'bandpass');noiseBurst(at+.08,.04,3500,.013,'bandpass');return;
  case 'fairyWarp':
   [93,81,98].forEach((n,i)=>tone(n,at+i*.045,.12,.045,'sine',effects));return;
  case 'fairyDismiss':
   [90,85,78].forEach((n,i)=>tone(n,at+i*.055,.20,.04,'sine',effects));return;
  case 'chalkWrite':
   noiseBurst(at,.26,3200,.065,'bandpass');tone(90,at+.04,.22,.055,'sine',effects);return;
  case 'chalkChain':
   [81,85,88,93].forEach((n,i)=>{tone(n,at+i*.09,.10,.065,'triangle',effects);noiseBurst(at+i*.09,.045,2800,.035,'bandpass');});return;
  case 'giantWindup':
   [55,62,67].forEach((n,i)=>tone(n,at+i*.08,.21,.055,'triangle',effects));return;
  case 'giantThrow':
   lowImpact(at,.28,680,110,.16);noiseBurst(at,.22,1350,.085,'bandpass');return;
  case 'giantVolley':
   [88,93,97].forEach((n,i)=>tone(n,at+i*.025,.09,.036,'sine',effects));return;
  case 'giantContact':
   lowImpact(at,.075,480,190,.07);return;
  case 'giantHit':
   tone(94,at,.075,.035,'triangle',effects,.004);return;
  case 'tailGather':
   [81,88,93].forEach((n,i)=>tone(n,at+.05*i,.15,.055,'sine',effects));return;
  case 'tailLaunch':
   noiseBurst(at,.09,2600,.042,'bandpass');tone(88,at,.14,.055,'triangle',effects);return;
  case 'tailHit':
   tone(96,at,.11,.044,'sine',effects,.004);noiseBurst(at,.055,3300,.025,'bandpass');return;
  case 'scholarBurst':
   lowImpact(at,.17,680,120,.13);tone(95,at+.03,.34,.07,'sine',effects);return;
  case 'scholarStar':
   tone(88,at,.11,.13,'triangle',effects,.004);
   tone(95,at+.028,.18,.08,'sine',effects,.006);
   return;
  case 'staffBoltLaunch':
   lowImpact(at,.19,1340,280,.20);
   lowImpact(at+.013,.17,680,165,.105);
   noiseBurst(at,.10,2250,.060,'bandpass');
   return;
  case 'staffBoltImpact':
   lowImpact(at,.12,240,68,.24);
   noiseBurst(at,.065,1800,.15,'bandpass');
   tone(88,at+.008,.16,.077,'sine',effects,.003);
   tone(95,at+.021,.14,.032,'sine',effects,.004);
   return;
  case 'sharpEyes':{
   const cry=ctx.createOscillator(),vibrato=ctx.createOscillator();
   const depth=ctx.createGain(),envelope=ctx.createGain(),filter=ctx.createBiquadFilter();
   cry.type='sawtooth';filter.type='bandpass';filter.frequency.value=2550;filter.Q.value=.95;
   cry.frequency.setValueAtTime(1260,at);
   cry.frequency.exponentialRampToValueAtTime(2260,at+.065);
   cry.frequency.exponentialRampToValueAtTime(1830,at+.23);
   cry.frequency.exponentialRampToValueAtTime(980,at+.54);
   vibrato.frequency.value=33;depth.gain.value=48;
   vibrato.connect(depth);depth.connect(cry.frequency);
   envelope.gain.setValueAtTime(.001,at);
   envelope.gain.exponentialRampToValueAtTime(.25,at+.035);
   envelope.gain.exponentialRampToValueAtTime(.13,at+.26);
   envelope.gain.exponentialRampToValueAtTime(.001,at+.55);
   cry.connect(filter);filter.connect(envelope);envelope.connect(effects);
   vibrato.start(at);cry.start(at);cry.stop(at+.56);vibrato.stop(at+.56);
   noiseBurst(at+.03,.23,2900,.045,'bandpass');
   return;
  }
  case 'ironGuardCharge':
   tone(48,at,.24,.12,'sine',effects,.16);
   tone(60,at+.045,.21,.08,'triangle',effects,.15);
   tone(67,at+.105,.16,.05,'sine',effects,.09);
   return;
  case 'ironGuardShield':
   lowImpact(at,.14,127,63,.30);
   noiseBurst(at,.036,1750,.31,'bandpass');
   noiseBurst(at+.013,.064,490,.18,'lowpass');
   for(const [hz,length,volume] of [[289,.24,.14],[473,.20,.10],[746,.14,.065],[1119,.10,.048],[1677,.068,.025]]){
    tone(69+12*Math.log2(hz/440),at+.003,length,volume,'sine',effects,.002);
   }
   return;
  case 'megaCharge':
   tone(43,at,.24,.15,'sine',effects,.17);
   tone(55,at+.04,.19,.07,'triangle',effects,.12);
   return;
  case 'megaPing':
   tone(88,at,.13,.15,'sine',effects,.004);
   tone(100,at,.08,.052,'sine',effects,.003);
   return;
  case 'megaGround':
   lowImpact(at,.29,125,40,.38);
   noiseBurst(at,.18,660,.28,'lowpass');
   noiseBurst(at,.064,2350,.17,'bandpass');
   return;
  case 'doubleHitHigh':
   noiseBurst(at,.052,2400,.34,'bandpass');
   lowImpact(at,.065,195,94,.19);
   return;
  case 'doubleHitLow':
   noiseBurst(at,.064,1330,.34,'bandpass');
   lowImpact(at,.12,142,59,.30);
   return;
  case 'playerHurt':
   noiseBurst(at,.055,1450,.30,'bandpass');
   lowImpact(at+.006,.16,174,65,.27);
   noiseBurst(at+.012,.11,520,.20,'lowpass');
   return;
  case 'dualDoubleHigh':
   noiseBurst(at,.055,2260,.28,'bandpass');
   noiseBurst(at+.008,.044,1170,.13,'lowpass');
   return;
  case 'dualDoubleLow':
   noiseBurst(at,.062,1680,.31,'bandpass');
   noiseBurst(at+.012,.051,840,.17,'lowpass');
   return;
  case 'dualMegaCross':
   noiseBurst(at,.034,2650,.21,'bandpass');
   tone(82,at,.072,.065,'triangle',effects,.003);
   return;
  case 'dualMegaSlash':
   noiseBurst(at,.13,1660,.32,'bandpass');
   noiseBurst(at+.016,.087,2350,.21,'bandpass');
   lowImpact(at+.012,.10,122,67,.16);
   return;
  case 'shieldMegaCharge':
   tone(48,at,.29,.14,'sine',effects,.17);
   tone(62,at+.055,.235,.095,'triangle',effects,.14);
   tone(74,at+.13,.16,.074,'sine',effects,.09);
   return;
  case 'shieldMegaThrust':
   noiseBurst(at,.15,2150,.36,'bandpass');
   noiseBurst(at+.018,.11,950,.25,'lowpass');
   return;
  case 'shieldMegaHit':
   noiseBurst(at,.055,2450,.33,'bandpass');
   lowImpact(at+.004,.19,164,52,.38);
   return;
  case 'shieldDoubleSwing':
   noiseBurst(at,.069,1850,.24,'bandpass');
   noiseBurst(at+.007,.047,950,.10,'lowpass');
   return;
  case 'shieldDoubleReturn':
   noiseBurst(at,.091,1410,.28,'bandpass');
   noiseBurst(at+.011,.061,2340,.14,'bandpass');
   return;
  case 'shieldDoubleHit':
   noiseBurst(at,.038,2250,.23,'bandpass');
   lowImpact(at+.003,.082,183,81,.20);
   return;
  case 'swordShieldSwing':
   noiseBurst(at,.09,1380,.26,'bandpass');
   noiseBurst(at+.012,.056,2450,.14,'bandpass');
   return;
  case 'dualSlash':
   noiseBurst(at,.084,1550,.25,'bandpass');
   noiseBurst(at+.018,.065,820,.15,'lowpass');
   return;
  case 'dualThrust':
   noiseBurst(at,.045,2300,.22,'bandpass');
   noiseBurst(at+.009,.042,1080,.16,'lowpass');
   return;
  case 'dualContact':
   noiseBurst(at,.045,1950,.24,'bandpass');
   lowImpact(at+.005,.086,160,81,.23);
   return;
  case 'twinMoonSweep':
  case 'twinMoonFinishSweep':{
   const last=name==='twinMoonFinishSweep';
   // A low rush swells under the steel overtone as the blade picks up speed.
   noiseBurst(at,last?.30:.26,220,last?.43:.35,'lowpass',.10,last?1250:1050,330);
   lowImpact(at+.065,last?.24:.19,last?122:139,last?49:62,last?.20:.15);
   tone(last?64:67,at+.09,.13,.026,'triangle',effects,.035);
   return;
  }
  case 'twinMoonWind':
  case 'twinMoonFinishWind':{
   const last=name==='twinMoonFinishWind';
   noiseBurst(at,last?.27:.19,1400,last?.35:.28,'bandpass',.018,last?5400:4350,850);
   noiseBurst(at+.025,last?.34:.21,2100,last?.19:.14,'highpass',.026,3800,1600);
   return;
  }
  case 'greatswordSwing':
   noiseBurst(at,.16,560,.32,'bandpass');
   noiseBurst(at+.032,.17,910,.23,'lowpass');
   lowImpact(at+.048,.19,106,49,.16);
   return;
  case 'flashStepWind':
   noiseBurst(at,.17,1150,.36,'bandpass');
   noiseBurst(at+.022,.12,3400,.28,'bandpass');
   noiseBurst(at+.060,.13,1550,.20,'lowpass');
   return;
  case 'flashStepImpact':
   lowImpact(at,.16,215,66,.36);
   noiseBurst(at,.055,2550,.30,'bandpass');
   noiseBurst(at+.008,.09,850,.21,'lowpass');
   return;
  case 'skybreakerWind':
   noiseBurst(at,.22,700,.25,'bandpass');
   noiseBurst(at+.045,.22,1500,.26,'bandpass');
   noiseBurst(at+.10,.18,2800,.18,'bandpass');
   return;
  case 'skybreakerLanding':
   lowImpact(at,.38,158,43,.48);
   noiseBurst(at,.27,900,.34,'lowpass');
   noiseBurst(at+.01,.09,2400,.23,'bandpass');
   for(const [delay,pitch,volume] of [[.29,1850,.15],[.38,2550,.12],[.44,1580,.095],[.55,2350,.07]]){
    noiseBurst(at+delay,.042,pitch,volume,'bandpass');
    lowImpact(at+delay,.047,pitch*.24,pitch*.10,volume*.7);
   }
   return;
  case 'galeKickSwing':
   noiseBurst(at,.10,780,.18,'bandpass');
   noiseBurst(at+.026,.075,2100,.13,'bandpass');
   return;
  case 'galeKickImpact':
   lowImpact(at,.14,195,58,.34);
   noiseBurst(at,.042,2350,.24,'bandpass');
   noiseBurst(at+.007,.085,720,.16,'lowpass');
   return;
  case 'adventurerSwordSwing':
   noiseBurst(at,.105,1550,.18,'bandpass');
   noiseBurst(at+.012,.077,2900,.095,'bandpass');
   return;
  case 'adventurerPunch':
   noiseBurst(at,.135,1100,.17,'bandpass');
   noiseBurst(at+.045,.056,2150,.11,'bandpass');
   return;
  case 'adventurerPunchHit':
   lowImpact(at,.14,190,64,.28);
   noiseBurst(at,.07,1200,.19,'bandpass');
   return;
  case 'adventurerRock':
   noiseBurst(at,.115,1750,.20,'bandpass');
   lowImpact(at,.09,300,145,.11);
   return;
  case 'adventurerRockHit':
   lowImpact(at,.095,365,135,.18);
   noiseBurst(at,.045,2750,.20,'bandpass');
   return;
  case 'adventurerHighJump':
   noiseBurst(at,.16,950,.16,'bandpass');
   for(const [offset,note] of [[0,64],[.045,71],[.09,78]]){
    tone(note,at+offset,.14,.13,'triangle',effects);
   }
   return;
  }
  if(name==='cardSnap'){noiseBurst(at,.023,2500,.42,'highpass');lowImpact(at,.025,690,250,.21);return;}
  if(name==='fighterBasicSwing'){noiseBurst(at,.065,1450,.17,'bandpass');lowImpact(at+.012,.055,165,84,.12);return;}
  if(name==='fighterPunch'){noiseBurst(at,.056,1050,.17,'bandpass');lowImpact(at,.082,155,69,.22);return;}
  if(name==='crowCall'){
   const pitch=.86+Math.random()*.25;
   const voice=ctx.createOscillator(),beak=ctx.createBiquadFilter(),gain=ctx.createGain();
   voice.type='sawtooth';voice.frequency.setValueAtTime(370*pitch,at);
   voice.frequency.linearRampToValueAtTime(485*pitch,at+.045);
   voice.frequency.exponentialRampToValueAtTime(265*pitch,at+.23);
   beak.type='bandpass';beak.frequency.value=1420*pitch;beak.Q.value=1.6;
   gain.gain.setValueAtTime(.001,at);gain.gain.exponentialRampToValueAtTime(.19,at+.034);
   gain.gain.exponentialRampToValueAtTime(.001,at+.24);
   voice.connect(beak);beak.connect(gain);gain.connect(effects);
   voice.start(at);voice.stop(at+.25);
   noiseBurst(at,.19,1200,.09,'bandpass',.023,1900,900);return;
  }
  if(name==='crowWings'){
   noiseBurst(at,.17,750,.16,'bandpass',.035,2100,630);
   noiseBurst(at+.085,.12,650,.10,'bandpass',.025,1400,450);return;
  }
  if(name==='crowStrike'){
   noiseBurst(at,.09,1900,.16,'bandpass',.006,2600,650);
   lowImpact(at,.10,160+Math.random()*45,57,.17);return;
  }
  if(name==='bowRelease'){
   lowImpact(at,.075,510,160,.18);
   noiseBurst(at,.035,3200,.29,'highpass');
   noiseBurst(at+.021,.115,2200,.25,'bandpass');
   lowImpact(at+.026,.095,1590,780,.045);
   return;
  }
  if(name==='arrowImpact'){
   noiseBurst(at,.044,1850,.29,'bandpass');
   lowImpact(at,.105,178,62,.31);
   noiseBurst(at+.012,.06,680,.12,'lowpass');
   return;
  }
  if(name==='goldPierceCharge'){
   lowImpact(at,.53,145,790,.17);
   for(const [i,note] of [55,62,69,76].entries())tone(note,at+i*.12,.15,.065,'sine',effects);
   return;
  }
  if(name==='goldPierceFlight'){
   noiseBurst(at,.19,2600,.15,'bandpass');
   lowImpact(at,.20,1280,710,.06);
   return;
  }
  if(name==='marchSummon'){
   [52,59,64,71,76].forEach((note,i)=>tone(note,at+i*.078,.48,.055,'sine',effects));
   lowImpact(at,.70,74,149,.14);noiseBurst(at+.13,.45,450,.12,'bandpass',.16,2250,1200);return;
  }
  if(name==='marchRelease'){
   noiseBurst(at,.10,2950,.23,'highpass');lowImpact(at,.2,460,116,.17);
   tone(83,at+.04,.33,.065,'triangle',effects);return;
  }
  if(name==='marchRise'){
   lowImpact(at,.44,125,580,.13);noiseBurst(at,.46,580,.20,'bandpass',.36,3100,4200);return;
  }
  if(name==='marchBreak'){
   lowImpact(at,.58,161,37,.34);noiseBurst(at,.10,3400,.26,'highpass');
   noiseBurst(at+.035,.45,1850,.26,'bandpass',.035,2850,280);
   lowImpact(at+.14,.38,92,44,.18);noiseBurst(at+.24,.36,1140,.11,'bandpass',.015,1510,430);
   [88,83,78,71].forEach((note,i)=>tone(note,at+.06+i*.088,.47,.07/(1+i*.32),'sine',effects));return;
  }
  if(name==='pierceDraw'){
   lowImpact(at+.09,.46,128,412,.074);
   noiseBurst(at+.15,.23,1070,.085,'bandpass');return;
  }
  if(name==='bombCharge'){
   lowImpact(at,.10,620,940,.07);lowImpact(at+.07,.14,900,1460,.08);return;
  }
  if(name==='bombBurst'){
   noiseBurst(at,.065,2900,.32,'highpass');lowImpact(at,.32,170,43,.40);
   noiseBurst(at+.02,.31,850,.26,'lowpass');noiseBurst(at+.10,.15,2400,.10,'bandpass');return;
  }
  if(name==='heavyArrow'){
   noiseBurst(at,.035,3500,.34,'highpass');lowImpact(at,.16,365,82,.32);
   noiseBurst(at+.016,.20,1950,.30,'bandpass');lowImpact(at+.03,.16,1730,670,.055);return;
  }
  if(name==='pierceHit'){
   noiseBurst(at,.045,2440,.33,'bandpass');lowImpact(at,.14,175,51,.33);
   noiseBurst(at+.022,.085,980,.18,'lowpass');return;
  }
  if(name==='rainStrike'){noiseBurst(at,.13,1150,.18,'bandpass');lowImpact(at,.13,180,82,.16);return;}
  const notes=sounds[name];if(!notes)return;
  notes.forEach((note,i)=>tone(note,ctx.currentTime+i*.035,name==='hit'?.075:.14,.075,name==='hit'?'triangle':'sine',effects));
 }
 function switchTheme(chosen){
  if(chosen===theme)return;
  theme=chosen;step=0;
  if(ctx){
   stopFieldMusic();
   synthBus.disconnect();
   synthBus=ctx.createGain();
   synthBus.connect(music);
   next=ctx.currentTime+.02;
   tick();
  }
 }
 function setTheme(index,job){
  fieldTheme=fieldTracks[job]?job:index===2||index===4?'night':index>=5?'training':'forest';
  if(theme!=='title'&&theme!=='opening')switchTheme(fieldTheme);
 }
 function startTitle(){
  switchTheme('title');
  start();
 }
 function startOpening(clip){
  start();
  switchTheme('opening');
  clip.volume=.65*prefs.master*prefs.music/100;
 }
 function leaveTitle(){
  switchTheme(fieldTheme);
 }
 function savePreferences(){
  try{localStorage.setItem('little-leaf-audio',JSON.stringify({...prefs,lastMusic,skillDialogue}));}catch{}
 }
 function dialogueGain(){
  return skillDialogue?prefs.dialogue/10:0;
 }
 function setPreference(key,value){
  prefs[key]=Math.max(key==='dialogue'?1:0,level(value));
  if(key==='music'&&prefs.music)lastMusic=prefs.music;
  savePreferences();
  start();
  if(master){
   const bus={master,music,effects,dialogue:dialogueBus}[key];
   const gain=key==='dialogue'?dialogueGain():prefs[key]/10*(key==='music'?.42:1);
   bus.gain.setTargetAtTime(gain,ctx.currentTime,.012);
  }
  showLevel(key);
 }
 function showLevel(key){
  document.getElementById('sound-'+key).value=prefs[key];
  document.getElementById('volume-'+key).value=prefs[key];
 }
 function wireSettings(){
  const toggle=document.getElementById('skill-dialogue');
  toggle.checked=skillDialogue;
  toggle.onchange=()=>{
   skillDialogue=toggle.checked;
   if(dialogueBus)dialogueBus.gain.setTargetAtTime(dialogueGain(),ctx.currentTime,.012);
   savePreferences();
  };
  for(const key of Object.keys(defaults)){
   const input=document.getElementById('sound-'+key);
   input.disabled=!(window.AudioContext||window.webkitAudioContext);
   showLevel(key);
   input.oninput=()=>setPreference(key,Number(input.value));
   if(key==='effects')input.onchange=()=>play('portal');
  }
 }
 function resumeGameAudio(event){
  if(!event.isTrusted||!started||window.leafLoading||ctx?.state==='running')return;
  start();
 }
 window.addEventListener('pointerup',resumeGameAudio,true);
 window.addEventListener('touchend',resumeGameAudio,{capture:true,passive:true});
 window.addEventListener('keydown',resumeGameAudio,true);

 let cutinSource;
 function enableCutinAudio(clip){
  if(!ctx || ctx.state!=='running')return;
  try{
   if(!cutinSource){
    cutinSource=ctx.createMediaElementSource(clip);
    cutinSource.connect(effects);
   }
   clip.muted=false;
  }catch{clip.muted=true;}
 }
 let zeroClip,zeroTrack,zeroBuffer,duck;
 function prepareZero(){
  if(!ctx||zeroBuffer||zeroClip)return;
  zeroClip=fetch('assets/zero/impact.ogg').then(r=>r.arrayBuffer()).then(bytes=>ctx.decodeAudioData(bytes))
   .then(buffer=>{zeroBuffer=buffer;}).catch(()=>{zeroClip=null;});
 }
 function syncZero(a){
  if(!ctx)return;
  if(zeroTrack&&(!a||a!==zeroTrack.cast||Math.abs(ctx.currentTime-zeroTrack.origin-a.elapsed)>.14)){
   zeroTrack.source.stop();zeroTrack.source.disconnect();zeroTrack=null;
  }
  const mix=a?(a.elapsed>=3.34&&a.elapsed<3.87?0:.18):1;
  if(duck&&duck.level!==mix){duck.gain.setTargetAtTime(mix,ctx.currentTime,.009);duck.level=mix;}
  if(!a||zeroTrack||!zeroBuffer||ctx.state!=='running'||a.elapsed>=zeroBuffer.duration)return;
  const source=ctx.createBufferSource();source.buffer=zeroBuffer;source.connect(effects);
  source.start(0,a.elapsed);zeroTrack={cast:a,source,origin:ctx.currentTime-a.elapsed};
 }
 return {enableCutinAudio,start,play,prepareZero,syncZero,setTheme,wireSettings,startTitle,startOpening,leaveTitle,stopBarrage,musicEnabled:()=>prefs.music,
  setMusic:value=>setPreference('music',value?lastMusic:0),musicPlaying:()=>prefs.music&&ctx?.state==='running'};
})();
