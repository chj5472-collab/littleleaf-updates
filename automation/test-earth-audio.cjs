'use strict';

// Node scheduling/mute check: node automation/test-earth-audio.cjs [audio.js]
// Browser PCM check: evaluate browserExpression() in the running game page.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const marker = ' return {enableCutinAudio,start,play,';
const attachContext = `
 ctx=__audioContext;master=ctx.createGain();effects=ctx.createGain();
 master.gain.value=prefs.master/10;effects.gain.value=prefs.effects/10;
 effects.connect(master);master.connect(ctx.destination);
`;

function schedulingCheck(source) {
  assert.ok(source.includes(marker), 'Find the public audio API');
  function make({ effects = 10, state = 'running', hidden = false } = {}) {
    const starts = [];
    const param = () => ({ value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} });
    const node = () => ({ connect() {}, disconnect() {}, gain: param(), frequency: param(),
      start(at) { starts.push(at); }, stop() {} });
    const context = { currentTime: 0, state, sampleRate: 8000, destination: {},
      createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node,
      createBuffer: (channels, count) => ({ getChannelData: () => new Float32Array(count) }),
    };
    const sandbox = vm.createContext({
      window: { addEventListener() {} }, document: { hidden },
      localStorage: { getItem: () => JSON.stringify({ effects, master: 10, music: 0 }) },
      __audioContext: context,
    });
    vm.runInContext(source.replace(marker, attachContext + marker), sandbox);
    return { context, starts, play: cue => vm.runInContext('leafSound.play(' + JSON.stringify(cue) + ')', sandbox) };
  }
  const cueLimit = { earthGate: 2, earthLaunch: 10, earthImpact: 12 };
  const voices = {};
  for (const [cue, maximum] of Object.entries(cueLimit)) {
    const single = make();single.play(cue);voices[cue] = single.starts.length;
    assert.ok(voices[cue] > 0, cue + ' creates audible nodes');
    const burst = make();
    for (let i = 0; i < 1000; i++) { burst.context.currentTime = i / 1000;burst.play(cue); }
    const accepted = burst.starts.length / voices[cue];
    assert.ok(Number.isInteger(accepted) && accepted >= maximum - 1 && accepted <= maximum,
      cue + ' bounds repeated requests to ' + maximum + ' audible groups in one second');
    for (const settings of [{ effects: 0 }, { state: 'suspended' }, { hidden: true }]) {
      const muted = make(settings);muted.play(cue);
      assert.equal(muted.starts.length, 0, cue + ' respects effects mute/context state/page visibility');
    }
  }
  const simultaneous = make();simultaneous.play('earthLaunch');simultaneous.play('earthImpact');
  assert.equal(simultaneous.starts.length, voices.earthLaunch + voices.earthImpact,
    'Launch throttling never suppresses the separate impact cue');
  const unavailable = vm.createContext({ window: { addEventListener() {} },
    document: { hidden: false }, localStorage: { getItem: () => null } });
  vm.runInContext(source, unavailable);
  vm.runInContext("leafSound.start();leafSound.play('earthGate');leafSound.play('earthLaunch');leafSound.play('earthImpact')", unavailable);
  return { voices, limitsPerSecond: cueLimit };
}

// This runs the actual production synthesis graph in Chromium/Electron. It does
// not replace the current game's sound object or attach listeners to its window.
async function browserProbe(audioUrl) {
  const response = await fetch(audioUrl, { cache: 'no-store' });
  if (!response.ok) throw new Error('Cannot read game audio source');
  const source = await response.text();
  const marker = ' return {enableCutinAudio,start,play,';
  if (!source.includes(marker)) throw new Error('Audio API marker missing');
  const setup = `
 ctx=__audioContext;master=ctx.createGain();effects=ctx.createGain();
 master.gain.value=prefs.master/10;effects.gain.value=prefs.effects/10;
 effects.connect(master);master.connect(ctx.destination);
`;
  const create = new Function('window', 'document', 'localStorage', 'Math', '__audioContext',
    source.replace(marker, setup + marker) + '\nreturn leafSound;');
  async function render(events, settings = {}) {
    const sampleRate = 48000, seconds = 3.5;
    const offline = new OfflineAudioContext(1, Math.ceil(sampleRate * seconds), sampleRate);
    let now = 0, seed = 48271;
    const context = new Proxy(offline, { get(target, key) {
      if (key === 'state') return 'running';
      if (key === 'currentTime') return now;
      const value = target[key];return typeof value === 'function' ? value.bind(target) : value;
    } });
    const math = Object.create(Math);
    math.random = () => { seed = (seed * 48271) % 2147483647;return seed / 2147483647; };
    const sound = create({ addEventListener() {} }, { hidden: false },
      { getItem: () => JSON.stringify({ master: 10, effects: 10, music: 0, ...settings }) }, math, context);
    for (const event of events.sort((a, b) => a.at - b.at)) { now = event.at;sound.play(event.cue); }
    const samples = (await offline.startRendering()).getChannelData(0);
    let peak = 0, sum = 0, first = -1, last = -1;
    for (let i = 0; i < samples.length; i++) {
      const magnitude = Math.abs(samples[i]);
      if (!Number.isFinite(magnitude)) throw new Error('Nonfinite audio sample');
      peak = Math.max(peak, magnitude);sum += samples[i] * samples[i];
      if (magnitude > .0001) { if (first < 0) first = i;last = i; }
    }
    return { peak, rms: Math.sqrt(sum / samples.length),
      first: first < 0 ? null : first / sampleRate, last: last < 0 ? null : last / sampleRate };
  }
  const metrics = {};
  for (const cue of ['earthGate', 'earthLaunch', 'earthImpact']) {
    const result = metrics[cue] = await render([{ cue, at: .1 }]);
    if (result.rms < .001 || result.peak >= .9) throw new Error(cue + ' is silent or too loud');
    if (result.first < .099 || result.first > .12) throw new Error(cue + ' onset is mistimed');
    if (result.last > (cue === 'earthGate' ? 1.1 : .45)) throw new Error(cue + ' tail is too long');
  }
  const barrage = [{ cue: 'earthGate', at: .1 }];
  for (let i = 0; i < 64; i++) {
    barrage.push({ cue: 'earthLaunch', at: .45 + i * .026 });
    barrage.push({ cue: 'earthImpact', at: .65 + i * .026 });
  }
  metrics.barrage64 = await render(barrage);
  if (metrics.barrage64.peak >= .9 || metrics.barrage64.rms < .005)
    throw new Error('Dense barrage is silent or clips');
  for (const key of ['master', 'effects']) {
    const silent = await render(barrage, { [key]: 0 });
    if (silent.peak !== 0) throw new Error(key + ' mute leaked audio');
    metrics[key + 'Muted'] = silent;
  }
  return metrics;
}
function browserExpression(audioUrl = 'audio.js') {
  return '(' + browserProbe.toString() + ')(' + JSON.stringify(audioUrl) + ')';
}
module.exports = { schedulingCheck, browserExpression };

if (require.main === module) {
  if (process.argv.includes('--browser')) process.stdout.write(browserExpression() + '\n');
  else {
    const file = process.argv[2] || path.join(__dirname, '..', 'overlay', 'dist', 'audio.js');
    console.log('PASS earth audio scheduling, independent polyphony limits, mute and unavailable-context fallback:',
      schedulingCheck(fs.readFileSync(file, 'utf8')));
  }
}
