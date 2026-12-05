'use strict';

// Node checks cue coalescing and muted/unavailable output. browserExpression()
// renders the actual production Web Audio graph in the installed Electron app.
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
const cues=['lightningCharge','lightningStrike','lightningShock'];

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
 const maximums={lightningCharge:2,lightningStrike:2,lightningShock:3},voices={};
 for(const cue of cues){
  const single=make();single.play(cue);voices[cue]=single.starts.length;
  assert.ok(voices[cue]>0,cue+' produces sound');
  const eight=make();for(let i=0;i<8;i++)eight.play(cue);
  assert.equal(eight.starts.length,voices[cue],cue+' coalesces simultaneous eight-target requests');
  const dense=make();
  for(let i=0;i<1000;i++){dense.context.currentTime=i/1000;dense.play(cue);}
  const accepted=dense.starts.length/voices[cue];
  assert.equal(accepted,maximums[cue],cue+' has a bounded independent repeat rate');
  for(const settings of [{effects:0},{state:'suspended'},{hidden:true}]){
   const silent=make(settings);silent.play(cue);
   assert.equal(silent.starts.length,0,cue+' respects effects mute, suspended context and background visibility');
  }
 }
 const together=make();for(const cue of cues)together.play(cue);
 assert.equal(together.starts.length,Object.values(voices).reduce((sum,n)=>sum+n,0),
  'Charge and shock throttles never suppress the main lightning strike');
 const unavailable=vm.createContext({window:{addEventListener(){}},document:{hidden:false},localStorage:{getItem:()=>null}});
 vm.runInContext(source,unavailable);
 vm.runInContext("leafSound.start();['lightningCharge','lightningStrike','lightningShock'].forEach(leafSound.play)",unavailable);
 return {voices,maximumGroupsPerSecond:maximums,eightTargetRequestsCoalesced:true};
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
 async function render(events,settings={}){
  const sampleRate=48000,seconds=6;
  const offline=new OfflineAudioContext(1,sampleRate*seconds,sampleRate);
  let now=0,seed=58271;
  const context=new Proxy(offline,{get(target,key){
   if(key==='state')return 'running';if(key==='currentTime')return now;
   const value=target[key];return typeof value==='function'?value.bind(target):value;
  }});
  const math=Object.create(Math);math.random=()=>{seed=seed*48271%2147483647;return seed/2147483647;};
  const sound=create({addEventListener(){}},{hidden:false},{getItem:()=>JSON.stringify({master:10,effects:10,music:0,...settings})},math,context);
  for(const event of [...events].sort((a,b)=>a.at-b.at)){now=event.at;sound.play(event.cue);}
  const samples=(await offline.startRendering()).getChannelData(0);
  let peak=0,sum=0,first=-1,last=-1;
  for(let i=0;i<samples.length;i++){
   const v=samples[i],m=Math.abs(v);if(!Number.isFinite(m))throw Error('Nonfinite lightning audio');
   peak=Math.max(peak,m);sum+=v*v;
   if(m>.0001){if(first<0)first=i;last=i;}
  }
  return {peak,rms:Math.sqrt(sum/samples.length),first:first<0?null:first/sampleRate,last:last<0?null:last/sampleRate};
 }
 const metrics={},tailLimit={lightningCharge:.7,lightningStrike:.75,lightningShock:.30};
 for(const cue of ['lightningCharge','lightningStrike','lightningShock']){
  const result=metrics[cue]=await render([{cue,at:.1}]);
  if(result.rms<.0005||result.peak>=.8)throw Error(cue+' is silent or too loud');
  if(result.first<.099||result.first>.125)throw Error(cue+' onset is mistimed');
  if(result.last===null||result.last>tailLimit[cue])throw Error(cue+' tail is too long');
  const duplicate=metrics[cue+'EightTargets']=await render(Array.from({length:8},()=>({cue,at:.1})));
  if(Math.abs(duplicate.peak-result.peak)>.000001||Math.abs(duplicate.rms-result.rms)>.000001)
   throw Error(cue+' multiplies simultaneous target volume');
 }
 const attack=[{cue:'lightningCharge',at:.38},{cue:'lightningStrike',at:1.29},{cue:'hit',at:1.29}];
 for(let at=1.45;at<5.29;at+=.5)for(let target=0;target<8;target++)attack.push({cue:'lightningShock',at});
 metrics.eightTargetCast=await render(attack);
 if(metrics.eightTargetCast.peak>=.9||metrics.eightTargetCast.rms<.002)
  throw Error('Eight-target lightning, hit feedback and shock repetition clip or are silent');
 for(const key of ['master','effects']){
  metrics[key+'Muted']=await render(attack,{[key]:0});
  if(metrics[key+'Muted'].peak!==0)throw Error(key+' mute leaked lightning audio');
 }
 return metrics;
}
function browserExpression(audioUrl='audio.js'){return '('+browserProbe.toString()+')('+JSON.stringify(audioUrl)+')';}
module.exports={schedulingCheck,browserExpression};
if(require.main===module){
 if(process.argv.includes('--browser'))process.stdout.write(browserExpression()+'\n');
 else console.log('PASS lightning audio scheduling, eight-target coalescing, independent throttles and silent fallback:',
  schedulingCheck(fs.readFileSync(process.argv[2]||path.join(__dirname,'..','overlay','dist','audio.js'),'utf8')));
}
