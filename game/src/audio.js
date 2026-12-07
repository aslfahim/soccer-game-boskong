// Dead-Ball Duel — all sound is synthesised with WebAudio: no audio files,
// no network, just oscillators and filtered noise shaped into a whistle,
// a kick, a save thud and a crowd that roars when the ball crosses the line.

export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    master: null,
  };

  function ensureContext() {
    if (audio.ctx) return audio.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audio.ctx = new AC();
    audio.master = audio.ctx.createGain();
    audio.master.gain.value = 0.5;
    audio.master.connect(audio.ctx.destination);
    return audio.ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (audio.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  }

  function noiseBurst(dur, vol, filterFreq) {
    if (audio.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(audio.master);
    source.start();
  }

  return {
    unlock() {
      ensureContext();
    },
    toggleMute() {
      audio.muted = !audio.muted;
      return audio.muted;
    },
    whistle(long = false) {
      tone(2100, long ? 0.9 : 0.28, 'sine', 0.25);
      tone(2350, long ? 0.9 : 0.28, 'sine', 0.12);
    },
    kickThump(power) {
      tone(120, 0.14, 'sine', 0.3 + power * 0.4, 55);
      noiseBurst(0.08, 0.25, 900);
    },
    crowdCheer() {
      noiseBurst(1.6, 0.5, 1200);
      noiseBurst(1.2, 0.3, 2400);
      tone(660, 0.5, 'triangle', 0.08, 880);
    },
    crowdGroan() {
      noiseBurst(0.9, 0.28, 500);
      tone(220, 0.6, 'sawtooth', 0.06, 160);
    },
    saveThud() {
      tone(90, 0.2, 'sine', 0.4, 45);
      noiseBurst(0.15, 0.3, 600);
    },
    clickLock() {
      tone(880, 0.06, 'square', 0.12);
    },
  };
}
