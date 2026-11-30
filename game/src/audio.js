// audio.js — every sound is synthesised with WebAudio: no audio files,
// no network. A cannon boom is filtered noise with a long tail, a coin
// is two bright sine pings, a splash is a short noise wash, and the
// sea itself is a very slow, quiet swell under everything.

export function createAudio() {
  let ctx = null;
  let master = null;
  let seaNode = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    startSea();
    return true;
  }

  function noiseBuffer(seconds) {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  function startSea() {
    seaNode = ctx.createBufferSource();
    seaNode.buffer = noiseBuffer(3);
    seaNode.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0.035;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.018;
    lfo.connect(lfoGain).connect(gain.gain);
    seaNode.connect(filter).connect(gain).connect(master);
    seaNode.start();
    lfo.start();
  }

  function boom(big = false) {
    if (!ensure()) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.7);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(big ? 900 : 700, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.6);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(big ? 0.9 : 0.6, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);
    src.connect(filter).connect(gain).connect(master);
    src.start();
  }

  function splash() {
    if (!ensure()) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(0.35);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.33);
    src.connect(filter).connect(gain).connect(master);
    src.start();
  }

  function ping(freq, delay, length = 0.16, volume = 0.2) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    const t = ctx.currentTime + delay;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(gain).connect(master);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  function coin() { if (ensure()) { ping(1320, 0); ping(1760, 0.07); } }
  function bell() { if (ensure()) { ping(880, 0, 0.5, 0.16); ping(1318, 0.02, 0.4, 0.08); } }
  function hurt() { if (ensure()) { ping(140, 0, 0.3, 0.3); boom(false); } }
  function cheer() { if (ensure()) { ping(660, 0); ping(880, 0.09); ping(1108, 0.18, 0.3); } }

  return { ensure, boom, splash, coin, bell, hurt, cheer };
}
