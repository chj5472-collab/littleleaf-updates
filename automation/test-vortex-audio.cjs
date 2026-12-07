'use strict';

// Production cue scheduling locally; actual PCM and embedded cut-in tracks in Electron.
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
const cues=['vortexGate','vortexRise','vortexGather','vortexFall','vortexImpact'];

function schedulingCheck(source){
 assert.ok(source.includes(marker),'Find public audio API');
 function make({effects=10,state='running',hidden=false}={}){
  const starts=[];
  const param=()=>({value:1,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
  const node=()=>({connect(){},disconnect(){},gain:param(),frequency:param(),start(at){starts.push(at);},stop(){}});
  const context={currentTime:0,state,sampleRate:8000,destination:{},
   createGain:node,createOscillator:node,createBiquadFilter:node,createBufferSource:node,
   createBuffer:(channels,count)=>({getChannelData:()=>new Float32Array(count)})};
  const sandbox=vm.createContext({window:{addEventListener(){}},document:{hidden},
   localStorage:{getItem:()=>JSON.stringify({effects,master:10,music:0})},__audioContext:context});
  vm.runInContext(source.replace(marker,setup+marker),sandbox);
  return {context,starts,play:cue=>vm.runInContext('leafSound.play('+JSON.stringify(cue)+')',sandbox)};
 }
 const maximums={vortexGate:2,vortexRise:1,vortexGather:2,vortexFall:2,vortexImpact:2},voices={};
 for(const cue of cues){
  const single=make();single.play(cue);voices[cue]=single.starts.length;
  assert.ok(voices[cue]>=5,cue+' uses a layered sound');
  const twelve=make();for(let i=0;i<12;i++)twelve.play(cue);
  assert.equal(twelve.starts.length,voices[cue],cue+' coalesces simultaneous target requests');
  const dense=make();
  for(let i=0;i<1000;i++){dense.context.currentTime=i/1000;dense.play(cue);}
  assert.equal(dense.starts.length/voices[cue],maximums[cue],cue+' has bounded independent polyphony');
  for(const settings of [{effects:0},{state:'suspended'},{hidden:true}]){
   const silent=make(settings);silent.play(cue);
   assert.equal(silent.starts.length,0,cue+' respects effects mute, suspended audio and hidden document');
  }
 }
 const together=make();for(const cue of cues)together.play(cue);
 assert.equal(together.starts.length,Object.values(voices).reduce((sum,n)=>sum+n,0),
  'Summoning and gathering do not suppress the final impact');
 const unavailable=vm.createContext({window:{addEventListener(){}},document:{hidden:false},localStorage:{getItem:()=>null}});
 vm.runInContext(source,unavailable);
 vm.runInContext("leafSound.start();['vortexGate','vortexRise','vortexGather','vortexFall','vortexImpact'].forEach(leafSound.play)",unavailable);
 return {voices,maximumGroupsPerSecond:maximums,twelveTargetRequestsCoalesced:true};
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
 function measure(samples,sampleRate){
  let peak=0,sum=0,first=-1,last=-1,peakAt=-1;
  for(let i=0;i<samples.length;i++){
   const v=samples[i],m=Math.abs(v);if(!Number.isFinite(m))throw Error('Nonfinite vortex audio');
   if(m>peak){peak=m;peakAt=i;}sum+=v*v;
   if(m>.0001){if(first<0)first=i;last=i;}
  }
  return {peak,rms:Math.sqrt(sum/samples.length),first:first<0?null:first/sampleRate,last:last<0?null:last/sampleRate,peakAt:peakAt<0?null:peakAt/sampleRate};
 }
 async function render(events,settings={}){
  const sampleRate=48000,seconds=7;
  const offline=new OfflineAudioContext(1,sampleRate*seconds,sampleRate);
  let now=0,seed=87115;
  const context=new Proxy(offline,{get(target,key){
   if(key==='state')return 'running';if(key==='currentTime')return now;
   const value=target[key];return typeof value==='function'?value.bind(target):value;
  }});
  const math=Object.create(Math);math.random=()=>{seed=seed*48271%2147483647;return seed/2147483647;};
  const sound=create({addEventListener(){}},{hidden:false},{getItem:()=>JSON.stringify({master:10,effects:10,music:0,...settings})},math,context);
  for(const event of [...events].sort((a,b)=>a.at-b.at)){now=event.at;sound.play(event.cue);}
  return measure((await offline.startRendering()).getChannelData(0),sampleRate);
 }
 const metrics={},failures=[],tail={vortexGate:.49,vortexRise:1.12,vortexGather:.63,vortexFall:.39,vortexImpact:.78};
 for(const cue of ['vortexGate','vortexRise','vortexGather','vortexFall','vortexImpact']){
  const result=metrics[cue]=await render([{cue,at:.1}]);
  if(result.rms<.0007||result.peak>=.85)failures.push(cue+' is silent or too loud (min RMS .0007, max peak .85)');
  if(result.first<.099||result.first>.125)failures.push(cue+' onset is mistimed');
  if(result.last===null||result.last>.1+tail[cue])failures.push(cue+' tail is too long (max '+(.1+tail[cue])+')');
  const duplicate=metrics[cue+'TwelveTargets']=await render(Array.from({length:12},()=>({cue,at:.1})));
  if(Math.abs(duplicate.peak-result.peak)>.000001||Math.abs(duplicate.rms-result.rms)>.000001)
   failures.push(cue+' multiplies simultaneous target volume');
 }
 const attack=[{cue:'vortexGate',at:0},{cue:'vortexRise',at:5/12},{cue:'vortexGather',at:14/12},
  {cue:'vortexFall',at:19/12},{cue:'vortexImpact',at:23/12}];
 for(let i=0;i<7;i++)attack.push({cue:'hit',at:(5+2*i)/12});
 attack.push({cue:'hit',at:23/12});
 for(let at=5/12+.16;at<23/12+4;at+=.5)for(let target=0;target<12;target++)attack.push({cue:'lightningShock',at});
 metrics.fullCast=await render(attack);
 if(metrics.fullCast.peak>=.9||metrics.fullCast.rms<.004)failures.push('Ultimate, hit feedback and twelve-target shock clip or are silent (min RMS .004, max peak .9)');
 for(const key of ['master','effects']){
  metrics[key+'Muted']=await render(attack,{[key]:0});
  if(metrics[key+'Muted'].peak!==0)failures.push(key+' mute leaked ultimate audio');
 }
 const decoder=new OfflineAudioContext(2,1,48000);
 for(const gender of ['male','female']){
  try{
  const clip=await fetch('assets/elemental-master/'+gender+'-vortex-cutin.mp4',{cache:'no-store'});
  if(!clip.ok)throw Error('Missing '+gender+' ultimate cut-in');
  const buffer=await decoder.decodeAudioData(await clip.arrayBuffer());
  const channels=[];for(let c=0;c<buffer.numberOfChannels;c++)channels.push(measure(buffer.getChannelData(c),buffer.sampleRate));
  if(buffer.numberOfChannels!==2||buffer.duration<3||buffer.duration>3.1)failures.push(gender+' cut-in audio format/duration mismatch');
  for(const c of channels)if(c.peak>=.88||c.rms<.04)failures.push(gender+' cut-in audio is quiet or clips (min RMS .04, max peak .88)');
  metrics[gender+'Cutin']={duration:buffer.duration,sampleRate:buffer.sampleRate,channels};
  }catch(error){failures.push(gender+' cut-in decode: '+error.message);}
 }
 if(failures.length)throw Error('Vortex audio PCM verification failed: '+JSON.stringify({failures,metrics}));
 return metrics;
}
function browserExpression(audioUrl='audio.js'){return '('+browserProbe.toString()+')('+JSON.stringify(audioUrl)+')';}
module.exports={schedulingCheck,browserExpression};
if(require.main===module){
 if(process.argv.includes('--browser'))process.stdout.write(browserExpression()+'\n');
 else console.log('PASS vortex audio scheduling, twelve-target coalescing, independent throttles and silent fallback:',
  schedulingCheck(fs.readFileSync(process.argv[2]||path.join(__dirname,'..','overlay','dist','audio.js'),'utf8')));
}
