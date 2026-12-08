'use strict';

// Exercise the shipped synthesis functions and their real gain-node graph.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const marker=' return {enableCutinAudio,start,play,';
const setup=`
 ctx=__audioContext;master=ctx.createGain();effects=ctx.createGain();
 master.gain.value=prefs.master/10;effects.gain.value=prefs.effects/10;
 effects.connect(master);master.connect(ctx.destination);
`;
const tails={druidSeedCast:.35,druidSeedShot:.20,druidSeedImpact:.20,druidFlowerWind:.55,gardenSow:.20,gardenAbsorb:.25,gardenBloom:.32,gardenShot:.15,
 linkFlowerSummon:.50,linkBeamFire:.26,linkBeamPierce:.12,linkBeamLock:.23,linkBeamTick:.14,linkBeamFade:.32};

function schedulingCheck(source){
 assert.ok(source.includes(marker),'Find public audio API');
 function make({effects=10,master=10,state='running',hidden=false,at=3}={}){
  const nodes=[],starts=[],destination={kind:'destination',outputs:[]};
  const param=()=>({value:1,events:[],
   setValueAtTime(value,at){this.events.push({value,at});},
   exponentialRampToValueAtTime(value,at){this.events.push({value,at});},
   setTargetAtTime(value,at){this.events.push({value,at});}});
  const node=kind=>{
   const value={kind,outputs:[],gain:param(),frequency:param(),
    connect(other){this.outputs.push(other);return other;},disconnect(){},
    start(at){this.startAt=at;starts.push(this);},stop(at){this.stopAt=at;}};
   nodes.push(value);return value;
  };
  const context={currentTime:at,state,sampleRate:8000,destination,
   createGain:()=>node('gain'),createOscillator:()=>node('oscillator'),
   createBiquadFilter:()=>node('filter'),createBufferSource:()=>node('buffer'),
   createBuffer:(channels,count)=>({getChannelData:()=>new Float32Array(count)})};
  const sandbox=vm.createContext({window:{addEventListener(){}},document:{hidden},
   localStorage:{getItem:()=>JSON.stringify({effects,master,music:0})},__audioContext:context});
  vm.runInContext(source.replace(marker,setup+marker),sandbox);
  return {context,nodes,starts,play:cue=>vm.runInContext('leafSound.play('+JSON.stringify(cue)+')',sandbox)};
 }
 function checkGraph(sound,cue,at){
  assert.ok(sound.starts.length>0,cue+' must create audible sources');
  for(const source of sound.starts){
   assert.ok(Number.isFinite(source.startAt)&&source.startAt>=at,cue+' must not start early');
   assert.ok(source.stopAt>source.startAt&&source.stopAt<=at+tails[cue]+1e-8,cue+' must have a bounded tail');
   const route=[source];
   while(route.at(-1)!==sound.context.destination){
    const current=route.at(-1);
    assert.equal(current.outputs.length,1,cue+' must have one output path');
    const next=current.outputs[0];assert.ok(!route.includes(next),'No gain graph cycle');route.push(next);
   }
   const gains=route.filter(node=>node.kind==='gain');
   assert.equal(gains.length,3,cue+' must pass through envelope, effects and master gains');
   assert.equal(gains[1],sound.nodes[1],'Effects bus cannot be bypassed');
   assert.equal(gains[2],sound.nodes[0],'Master bus cannot be bypassed');
   assert.equal(gains[0].gain.value,0,cue+' envelope starts at zero rather than default unity');
   const events=gains[0].gain.events;
   assert.ok(events.length>=3&&events[0].at===source.startAt,'Envelope begins when its source starts');
   assert.ok(events.every(e=>Number.isFinite(e.value)&&e.value>0&&Number.isFinite(e.at)),'Finite positive exponential envelope');
   assert.ok(events.every((e,i)=>!i||e.at>=events[i-1].at),'Envelope times are ordered');
   assert.ok(events.at(-1).at<=source.stopAt&&events.at(-1).value<=.001,'Envelope decays before stopping');
  }
 }
 const voices={};
 for(const cue of Object.keys(tails)){
  const sound=make();sound.play(cue);checkGraph(sound,cue,3);voices[cue]=sound.starts.length;
  for(const settings of [{effects:0},{state:'suspended'},{state:'interrupted'},{state:'closed'},{hidden:true}]){
   const silent=make(settings);silent.play(cue);assert.equal(silent.starts.length,0,cue+' respects mute and inactive audio');
  }
  const muted=make({master:0});muted.play(cue);checkGraph(muted,cue,3);
  assert.equal(muted.nodes[0].gain.value,0,cue+' obeys master mute');
 }
 const volley=make();
 for(let i=0;i<4;i++){volley.context.currentTime=3+i*.2;volley.play('druidSeedShot');}
 assert.equal(volley.starts.length,voices.druidSeedShot*4,'All four 0.2-second seed shots remain audible');
 const garden=make();
 for(let i=0;i<6;i++)garden.play('gardenShot');
 assert.equal(garden.starts.length,voices.gardenShot,'Six simultaneous flowers coalesce their shot cue');
 garden.context.currentTime+=.2;garden.play('gardenShot');
 assert.equal(garden.starts.length,voices.gardenShot*2,'A later independent flower shot remains audible');
 const threeFires=make({at:0});
 for(let i=0;i<3;i++){
  threeFires.context.currentTime=i*.26;const before=threeFires.starts.length;
  threeFires.play('linkBeamFire');
  assert.equal(threeFires.starts.length-before,voices.linkBeamFire,'Each independent .26-second beam launch sounds');
  assert.ok(threeFires.starts.slice(before).some(source=>Math.abs(source.startAt-i*.26)<1e-8),'Each beam begins on its own launch');
 }
 assert.equal(threeFires.starts.length,voices.linkBeamFire*3,'All three launches remain audible from audio time zero');
 for(const cue of ['linkFlowerSummon','linkBeamPierce','linkBeamLock','linkBeamTick','linkBeamFade']){
  const pulse=make({at:0});
  for(let i=0;i<12;i++)pulse.play(cue);
  assert.equal(pulse.starts.length,voices[cue],cue+' coalesces simultaneous contacts');
  pulse.context.currentTime=.4;pulse.play(cue);
  assert.equal(pulse.starts.length,voices[cue]*2,cue+' preserves a later independent pulse');
 }
 const separateCues=make();
 for(const cue of ['linkBeamFire','linkBeamPierce','linkBeamLock','linkBeamTick'])separateCues.play(cue);
 assert.equal(separateCues.starts.length,['linkBeamFire','linkBeamPierce','linkBeamLock','linkBeamTick'].reduce((n,cue)=>n+voices[cue],0),
  'A contact or tick cannot suppress a different beam cue');
 const unavailable=vm.createContext({window:{addEventListener(){}},document:{hidden:false},localStorage:{getItem:()=>null}});
 vm.runInContext(source,unavailable);
 vm.runInContext('leafSound.start();'+JSON.stringify(Object.keys(tails))+'.forEach(leafSound.play)',unavailable);
 return {voices,zeroInitialEnvelopes:true,bothMuteBuses:true,fourShotSpacing:.2,linkShotSpacing:.26,linkTickSpacing:.4,linkContactCoalescing:true};
}

async function browserProbe(audioUrl){
 const response=await fetch(audioUrl,{cache:'no-store'});
 if(!response.ok)throw Error('Cannot load production audio source');
 const source=await response.text(),marker=' return {enableCutinAudio,start,play,';
 if(!source.includes(marker))throw Error('Audio API marker missing');
 const setup=`
 ctx=__audioContext;master=ctx.createGain();effects=ctx.createGain();
 master.gain.value=prefs.master/10;effects.gain.value=prefs.effects/10;
 effects.connect(master);master.connect(ctx.destination);
`;
 const create=new Function('window','document','localStorage','Math','__audioContext',
  source.replace(marker,setup+marker)+'\nreturn leafSound;');
 async function render(events,settings={},windows=[]){
  const rate=48000,length=Math.max(2,Math.ceil(Math.max(0,...events.map(event=>event.at))+1));
  const offline=new OfflineAudioContext(1,rate*length,rate);let now=0,seed=87115;
  const context=new Proxy(offline,{get(target,key){
   if(key==='state')return settings.state||'running';if(key==='currentTime')return now;
   const value=target[key];return typeof value==='function'?value.bind(target):value;
  }});
  const math=Object.create(Math);math.random=()=>{seed=seed*48271%2147483647;return seed/2147483647;};
  const sound=create({addEventListener(){}},{hidden:Boolean(settings.hidden)},
   {getItem:()=>JSON.stringify({master:10,effects:10,music:0,...settings})},math,context);
  for(const event of [...events].sort((a,b)=>a.at-b.at)){now=event.at;sound.play(event.cue);}
  const samples=(await offline.startRendering()).getChannelData(0);let peak=0,sum=0,first=-1,last=-1;
  for(let i=0;i<samples.length;i++){
   const magnitude=Math.abs(samples[i]);if(!Number.isFinite(magnitude))throw Error('Nonfinite druid audio');
   peak=Math.max(peak,magnitude);sum+=samples[i]*samples[i];
   if(magnitude>.0001){if(first<0)first=i;last=i;}
  }
  const value={peak,rms:Math.sqrt(sum/samples.length),first:first<0?null:first/rate,last:last<0?null:last/rate};
  if(windows.length)value.windows=Object.fromEntries(windows.map(window=>{
   const from=Math.floor(window.from*rate),to=Math.ceil(window.to*rate);let peak=0,sum=0;
   for(let i=from;i<to;i++){peak=Math.max(peak,Math.abs(samples[i]));sum+=samples[i]*samples[i];}
   return [window.name,{peak,rms:Math.sqrt(sum/(to-from))}];
  }));
  return value;
 }
 const tails={druidSeedCast:.35,druidSeedShot:.20,druidSeedImpact:.20,druidFlowerWind:.55,gardenSow:.20,gardenAbsorb:.25,gardenBloom:.32,gardenShot:.15,
  linkFlowerSummon:.50,linkBeamFire:.26,linkBeamPierce:.12,linkBeamLock:.23,linkBeamTick:.14,linkBeamFade:.32};
 const metrics={},failures=[];
 for(const [cue,tail] of Object.entries(tails)){
  const value=metrics[cue]=await render([{cue,at:.25}]);
  if(value.rms<.00005||value.peak>=.8)failures.push(cue+' is silent or clips');
  if(value.first===null||value.first<.249||value.first>.29)failures.push(cue+' onset is mistimed');
  if(value.last===null||value.last>.25+tail)failures.push(cue+' tail is too long');
 }
 const attack=[{cue:'druidSeedCast',at:.1},{cue:'druidFlowerWind',at:1.25}];
 for(let i=0;i<4;i++)attack.push({cue:'druidSeedShot',at:.35+i*.2},{cue:'druidSeedImpact',at:.39+i*.2});
 metrics.fullVolley=await render(attack);
 const gardenVolley=Array.from({length:6},()=>({cue:'gardenShot',at:.4}));
 metrics.sixFlowers=await render([...gardenVolley,{cue:'gardenAbsorb',at:.1},{cue:'gardenBloom',at:.22}]);
 if(metrics.sixFlowers.peak>=.8||metrics.sixFlowers.rms<.0001)failures.push('Six-flower volley is silent or clips');
 if(metrics.fullVolley.peak>=.8||metrics.fullVolley.rms<.0005)failures.push('Four-shot volley is silent or clips');
 const launches=Array.from({length:3},(_,i)=>({cue:'linkBeamFire',at:.2+i*.26}));
 const windows=launches.flatMap((event,i)=>[
  {name:'shot'+(i+1),from:event.at+.005,to:event.at+.20},
  {name:'before'+(i+1),from:event.at-.025,to:event.at-.002}
 ]);
 metrics.linkThreeFires=await render(launches,{},windows);
 for(let i=1;i<=3;i++){
  if(metrics.linkThreeFires.windows['shot'+i].rms<.0005)failures.push('Link beam launch '+i+' is missing');
  if(metrics.linkThreeFires.windows['before'+i].peak>.0001)failures.push('Link beam launch '+i+' starts early or overlaps its silent gap');
 }
 const linkAttack=[{cue:'linkFlowerSummon',at:.1}];
 for(let i=0;i<3;i++){
  const fire=.45+i*.26,lock=fire+.25;
  linkAttack.push({cue:'linkBeamFire',at:fire},{cue:'linkBeamPierce',at:fire+.12},{cue:'linkBeamLock',at:lock});
  for(let tick=1;tick<=5;tick++)linkAttack.push({cue:'linkBeamTick',at:lock+tick*.4});
  linkAttack.push({cue:'linkBeamFade',at:lock+2.1});
 }
 metrics.linkFullCast=await render(linkAttack);
 if(metrics.linkFullCast.peak>=.8||metrics.linkFullCast.rms<.0005)failures.push('Full linking flower cast is silent or clips');
 const crowded=[...launches,{cue:'linkFlowerSummon',at:.2},{cue:'gardenBloom',at:.2}];
 for(let i=0;i<12;i++)for(const cue of ['linkBeamPierce','linkBeamLock','linkBeamTick','linkBeamFade','gardenShot'])crowded.push({cue,at:.2});
 for(let tick=1;tick<=4;tick++)for(let tether=0;tether<3;tether++)crowded.push({cue:'linkBeamTick',at:.2+tick*.4});
 metrics.linkCrowded=await render(crowded);
 if(metrics.linkCrowded.peak>=.8||metrics.linkCrowded.rms<.0002)failures.push('Overlapping flower/link cues are silent or clip');
 const allDruid=[...attack,...linkAttack,...gardenVolley];
 for(const bus of ['master','effects']){
  const value=metrics[bus+'Muted']=await render(allDruid,{[bus]:0});
  if(value.peak!==0)failures.push(bus+' mute leaks druid audio');
 }
 for(const [label,settings]of Object.entries({hidden:{hidden:true},suspended:{state:'suspended'},interrupted:{state:'interrupted'}})){
  const value=metrics[label]=await render(allDruid,settings);
  if(value.peak!==0)failures.push(label+' audio schedules audible druid cues');
 }
 if(failures.length)throw Error('Druid PCM verification failed: '+JSON.stringify({failures,metrics}));
 return metrics;
}
function browserExpression(audioUrl='audio.js'){return '('+browserProbe.toString()+')('+JSON.stringify(audioUrl)+')';}
module.exports={schedulingCheck,browserExpression};
if(require.main===module){
 if(process.argv.includes('--browser'))process.stdout.write(browserExpression()+'\n');
 else console.log('PASS druid sound routing, envelopes, bounded tails, mute, seed volley and three linked-beam shots:',
  schedulingCheck(fs.readFileSync(process.argv[2]||path.join(__dirname,'..','overlay','dist','audio.js'),'utf8')));
}
