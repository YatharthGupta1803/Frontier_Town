/**
 * audio.js
 * Lightweight procedural sound design using the Web Audio API.
 * Mirrors the "existing audio system" described in the spec:
 *   - audioCtx (AudioContext)
 *   - ytPlayer (stubbed background-music player)
 *   - playChurchBell(), playWhipCrackSound(), playGunshotSound(), playTickSound()
 * Plus two additions needed by the cutscene: wind loop + spurs/leather jingle.
 */

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

// Master bus so we can duck/fade everything uniformly if needed.
const masterGain = audioCtx.createGain();
masterGain.gain.value = 0.9;
masterGain.connect(audioCtx.destination);

/** Resume on first user gesture (required by browser autoplay policies). */
function unlockAudio() {
  if (audioCtx.state === 'suspended') audioCtx.resume();
}
window.addEventListener('pointerdown', unlockAudio, { once: true });
window.addEventListener('keydown', unlockAudio, { once: true });

/* ----------------------------------------------------------------------- */
/* Stubbed YouTube-style background music player                           */
/* ----------------------------------------------------------------------- */
const ytPlayer = {
  _gain: audioCtx.createGain(),
  _osc: null,
  _started: false,

  _ensureSource() {
    if (this._started) return;
    this._gain.gain.value = 0;
    this._gain.connect(masterGain);

    // Simple two-voice drone to stand in for licensed background music.
    const osc1 = audioCtx.createOscillator();
    osc1.type = 'sawtooth';
    osc1.frequency.value = 110;
    const osc2 = audioCtx.createOscillator();
    osc2.type = 'triangle';
    osc2.frequency.value = 164.81;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(this._gain);

    osc1.start();
    osc2.start();
    this._osc = [osc1, osc2];
    this._started = true;
  },

  /** plays/fades in the "video" track */
  playVideo(fadeSeconds = 1.5) {
    this._ensureSource();
    const now = audioCtx.currentTime;
    this._gain.gain.cancelScheduledValues(now);
    this._gain.gain.setValueAtTime(this._gain.gain.value, now);
    this._gain.gain.linearRampToValueAtTime(0.25, now + fadeSeconds);
  },

  stopVideo(fadeSeconds = 1.0) {
    if (!this._started) return;
    const now = audioCtx.currentTime;
    this._gain.gain.cancelScheduledValues(now);
    this._gain.gain.setValueAtTime(this._gain.gain.value, now);
    this._gain.gain.linearRampToValueAtTime(0, now + fadeSeconds);
  }
};

/* ----------------------------------------------------------------------- */
/* Helper: simple noise buffer generator (used for wind + gunshot)         */
/* ----------------------------------------------------------------------- */
function createNoiseBuffer(duration = 2) {
  const sampleRate = audioCtx.sampleRate;
  const buffer = audioCtx.createBuffer(1, sampleRate * duration, sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/* ----------------------------------------------------------------------- */
/* Ambient howling wind loop                                                */
/* ----------------------------------------------------------------------- */
let windNodes = null;

function startWindLoop() {
  if (windNodes) return;

  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = createNoiseBuffer(4);
  noiseSource.loop = true;

  const bandpass = audioCtx.createBiquadFilter();
  bandpass.type = 'bandpass';
  bandpass.frequency.value = 420;
  bandpass.Q.value = 0.6;

  const windGain = audioCtx.createGain();
  windGain.gain.value = 0;

  // Slow LFO modulating filter frequency to create a "howling" character.
  const lfo = audioCtx.createOscillator();
  lfo.type = 'sine';
  lfo.frequency.value = 0.12;
  const lfoGain = audioCtx.createGain();
  lfoGain.gain.value = 180;
  lfo.connect(lfoGain);
  lfoGain.connect(bandpass.frequency);

  noiseSource.connect(bandpass);
  bandpass.connect(windGain);
  windGain.connect(masterGain);

  noiseSource.start();
  lfo.start();

  // Fade in gently.
  const now = audioCtx.currentTime;
  windGain.gain.linearRampToValueAtTime(0.18, now + 1.5);

  windNodes = { noiseSource, bandpass, windGain, lfo, lfoGain };
}

function stopWindLoop(fadeSeconds = 1.0) {
  if (!windNodes) return;
  const { noiseSource, windGain, lfo } = windNodes;
  const now = audioCtx.currentTime;
  windGain.gain.cancelScheduledValues(now);
  windGain.gain.setValueAtTime(windGain.gain.value, now);
  windGain.gain.linearRampToValueAtTime(0, now + fadeSeconds);
  setTimeout(() => {
    try { noiseSource.stop(); lfo.stop(); } catch (e) {}
    windNodes = null;
  }, fadeSeconds * 1000 + 50);
}

/* ----------------------------------------------------------------------- */
/* Metallic spurs / leather clinking                                       */
/* ----------------------------------------------------------------------- */
function playSpursJingle() {
  const now = audioCtx.currentTime;
  const clinkCount = 3;

  for (let i = 0; i < clinkCount; i++) {
    const t = now + i * 0.14;
    const osc = audioCtx.createOscillator();
    osc.type = 'square';
    const baseFreq = 1800 + Math.random() * 600;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.6, t + 0.08);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.12, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  // Leather creak undertone.
  const creak = audioCtx.createOscillator();
  creak.type = 'sine';
  creak.frequency.setValueAtTime(140, now);
  creak.frequency.exponentialRampToValueAtTime(90, now + 0.4);
  const creakGain = audioCtx.createGain();
  creakGain.gain.setValueAtTime(0.05, now);
  creakGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
  creak.connect(creakGain);
  creakGain.connect(masterGain);
  creak.start(now);
  creak.stop(now + 0.4);
}

/* ----------------------------------------------------------------------- */
/* Church bell                                                              */
/* ----------------------------------------------------------------------- */
function playChurchBell() {
  const now = audioCtx.currentTime;
  // A real bell is a stack of inharmonic partials — approximate with a few.
  const partials = [
    { freq: 440, gain: 0.5 },
    { freq: 660, gain: 0.3 },
    { freq: 880, gain: 0.22 },
    { freq: 1320, gain: 0.12 },
    { freq: 1760, gain: 0.08 }
  ];

  partials.forEach(p => {
    const osc = audioCtx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = p.freq;

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(p.gain, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);

    osc.connect(gain);
    gain.connect(masterGain);
    osc.start(now);
    osc.stop(now + 3.3);
  });
}

/* ----------------------------------------------------------------------- */
/* Whip crack                                                              */
/* ----------------------------------------------------------------------- */
function playWhipCrackSound() {
  const now = audioCtx.currentTime;

  // Sharp noise transient for the "crack".
  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = createNoiseBuffer(0.3);
  const noiseFilter = audioCtx.createBiquadFilter();
  noiseFilter.type = 'highpass';
  noiseFilter.frequency.value = 1500;
  const noiseGain = audioCtx.createGain();
  noiseGain.gain.setValueAtTime(0.6, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

  noiseSource.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(masterGain);
  noiseSource.start(now);
  noiseSource.stop(now + 0.1);

  // Pitched "whip whoosh" before the crack.
  const osc = audioCtx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(2200, now);
  osc.frequency.exponentialRampToValueAtTime(180, now + 0.09);
  const oscGain = audioCtx.createGain();
  oscGain.gain.setValueAtTime(0.25, now);
  oscGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
  osc.connect(oscGain);
  oscGain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.1);
}

/* ----------------------------------------------------------------------- */
/* Gunshot                                                                  */
/* ----------------------------------------------------------------------- */
function playGunshotSound() {
  const now = audioCtx.currentTime;

  const noiseSource = audioCtx.createBufferSource();
  noiseSource.buffer = createNoiseBuffer(0.5);
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 3500;

  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.9, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

  noiseSource.connect(filter);
  filter.connect(gain);
  gain.connect(masterGain);
  noiseSource.start(now);
  noiseSource.stop(now + 0.4);

  // Low-end "thump" for body.
  const thump = audioCtx.createOscillator();
  thump.type = 'sine';
  thump.frequency.setValueAtTime(120, now);
  thump.frequency.exponentialRampToValueAtTime(40, now + 0.15);
  const thumpGain = audioCtx.createGain();
  thumpGain.gain.setValueAtTime(0.7, now);
  thumpGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
  thump.connect(thumpGain);
  thumpGain.connect(masterGain);
  thump.start(now);
  thump.stop(now + 0.2);
}

/* ----------------------------------------------------------------------- */
/* Clock tick (suspense beat during the standoff)                          */
/* ----------------------------------------------------------------------- */
function playTickSound() {
  const now = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  osc.type = 'square';
  osc.frequency.value = 1000;
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.15, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
  osc.connect(gain);
  gain.connect(masterGain);
  osc.start(now);
  osc.stop(now + 0.05);
}
