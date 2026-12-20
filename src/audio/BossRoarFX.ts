/**
 * Procedural Web Audio synthesizer for an organic, animal-like boss roar
 * (lion / bear / gorilla chest rumble + dual-formant snout + stone echo).
 * Safe in headless browsers and zero external audio files required.
 */
export type BossRoarVariant = 'intro' | 'enraged';

interface RoarPreset {
  tailSec: number;
  fStart: number;
  fPeak: number;
  fHold: number;
  fEnd: number;
  flutterHz: number;
  fmDepth: number;
  drive: number;
  gain: number;
  echoWet: number;
  formant1Peak: number;
  formant2Peak: number;
  breathPeak: number;
}

const ROAR_PRESETS: Record<BossRoarVariant, RoarPreset> = {
  intro: {
    tailSec: 0.42,
    fStart: 96, fPeak: 148, fHold: 122, fEnd: 46,
    flutterHz: 31, fmDepth: 15, drive: 2.6, gain: 0.34, echoWet: 0.24,
    formant1Peak: 460, formant2Peak: 1280, breathPeak: 1120
  },
  enraged: {
    tailSec: 0.48,
    fStart: 80, fPeak: 132, fHold: 104, fEnd: 38,
    flutterHz: 37, fmDepth: 19, drive: 3.4, gain: 0.38, echoWet: 0.28,
    formant1Peak: 420, formant2Peak: 1380, breathPeak: 1220
  }
};

type RoarEnvelope = RoarPreset & { inhaleSec: number; roarSec: number };
const cachedNoise = new WeakMap<AudioContext, AudioBuffer>();
const cachedCurves = new Map<number, Float32Array<ArrayBuffer>>();

function getBreathNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const existing = cachedNoise.get(ctx);
  if (existing) return existing;

  const durationSec = 2.2;
  const sampleRate = ctx.sampleRate;
  const length = Math.max(1, Math.floor(sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, sampleRate);
  const data = buffer.getChannelData(0);

  // Deterministic pseudo-random pink/brown hybrid for warm mammalian breath.
  let seed = 0x51a7c3;
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let brown = 0;
  for (let i = 0; i < length; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const white = (seed / 0xffffffff) * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    brown = (brown + white * 0.02) / 1.02;
    const pink = (b0 + b1 + b2 + white * 0.04) * 2.1;
    data[i] = Math.max(-1, Math.min(1, pink * 0.55 + brown * 1.9));
  }
  cachedNoise.set(ctx, buffer);
  return buffer;
}

function getSaturationCurve(drive: number): Float32Array<ArrayBuffer> {
  const existing = cachedCurves.get(drive);
  if (existing) return existing;

  const samples = 256;
  const curve = new Float32Array(new ArrayBuffer(samples * Float32Array.BYTES_PER_ELEMENT));
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / (samples - 1) - 1;
    // Slight asymmetry gives warmer, throatier even harmonics.
    const biased = x + 0.14 * x * x;
    curve[i] = Math.tanh(biased * drive);
  }
  cachedCurves.set(drive, curve);
  return curve;
}

function buildMasterBus(
  ctx: AudioContext,
  now: number,
  preset: RoarPreset,
  totalSec: number
): { master: AudioNode; stop: () => void } {
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-12, now);
  compressor.knee.setValueAtTime(16, now);
  compressor.ratio.setValueAtTime(6, now);
  compressor.attack.setValueAtTime(0.008, now);
  compressor.release.setValueAtTime(0.18, now);
  compressor.connect(ctx.destination);

  const master = ctx.createGain();
  master.gain.setValueAtTime(preset.gain, now);
  master.gain.setValueAtTime(preset.gain, now + totalSec);
  master.gain.exponentialRampToValueAtTime(0.001, now + totalSec + 0.45);
  master.connect(compressor);

  // Short stone-hall echo tail.
  const delay = ctx.createDelay(0.5);
  delay.delayTime.setValueAtTime(0.115, now);
  const echoFilter = ctx.createBiquadFilter();
  echoFilter.type = 'lowpass';
  echoFilter.frequency.setValueAtTime(920, now);
  const wet = ctx.createGain();
  wet.gain.setValueAtTime(preset.echoWet, now);

  master.connect(delay);
  delay.connect(echoFilter);
  echoFilter.connect(wet);
  wet.connect(compressor);

  return { master, stop: () => compressor.disconnect() };
}

function scheduleInhaleAndBreath(
  ctx: AudioContext,
  dest: AudioNode,
  noiseBuffer: AudioBuffer,
  now: number,
  p: RoarEnvelope
): void {
  const totalSec = p.inhaleSec + p.roarSec + p.tailSec;
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = noiseBuffer;
  noiseSrc.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.setValueAtTime(1.4, now);
  filter.frequency.setValueAtTime(130, now);
  filter.frequency.exponentialRampToValueAtTime(380, now + p.inhaleSec * 0.92);
  filter.frequency.exponentialRampToValueAtTime(p.breathPeak, now + p.inhaleSec + 0.14);
  filter.frequency.exponentialRampToValueAtTime(760, now + p.inhaleSec + p.roarSec * 0.72);
  filter.frequency.exponentialRampToValueAtTime(290, now + totalSec);

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.001, now);
  env.gain.exponentialRampToValueAtTime(0.24, now + p.inhaleSec * 0.78);
  env.gain.exponentialRampToValueAtTime(0.06, now + p.inhaleSec);
  env.gain.exponentialRampToValueAtTime(0.72, now + p.inhaleSec + 0.12);
  env.gain.exponentialRampToValueAtTime(0.46, now + p.inhaleSec + p.roarSec * 0.72);
  env.gain.exponentialRampToValueAtTime(0.001, now + totalSec);

  noiseSrc.connect(filter);
  filter.connect(env);
  env.connect(dest);
  noiseSrc.start(now);
  noiseSrc.stop(now + totalSec + 0.05);
}

function scheduleVocalGrowl(
  ctx: AudioContext,
  dest: AudioNode,
  now: number,
  p: RoarEnvelope
): void {
  const start = now + Math.max(0.04, p.inhaleSec - 0.04);
  const peakAt = start + 0.14;
  const holdEnd = start + p.roarSec * 0.68;
  const end = now + p.inhaleSec + p.roarSec + p.tailSec;

  const shaper = ctx.createWaveShaper();
  shaper.curve = getSaturationCurve(p.drive);
  shaper.oversample = '2x';

  // Tremolo carrier for throat flutter (lion/bear guttural rasp).
  const flutterAmp = ctx.createGain();
  flutterAmp.gain.setValueAtTime(0.72, start);

  const oscA = ctx.createOscillator();
  const oscB = ctx.createOscillator();
  const sub = ctx.createOscillator();
  oscA.type = 'sawtooth';
  oscB.type = 'sawtooth';
  sub.type = 'triangle';

  const applyContour = (param: AudioParam, ratio: number): void => {
    param.setValueAtTime(Math.max(22, p.fStart * ratio), start);
    param.exponentialRampToValueAtTime(Math.max(24, p.fPeak * ratio), peakAt);
    param.exponentialRampToValueAtTime(Math.max(24, p.fHold * ratio), holdEnd);
    param.exponentialRampToValueAtTime(Math.max(20, p.fEnd * ratio), end);
  };
  applyContour(oscA.frequency, 1.0);
  applyContour(oscB.frequency, 1.045);
  applyContour(sub.frequency, 0.5);

  // Primary vocal-cord flutter LFO + slow organic intensity wobble.
  const lfo = ctx.createOscillator();
  lfo.type = 'triangle';
  lfo.frequency.setValueAtTime(p.flutterHz * 0.85, start);
  lfo.frequency.linearRampToValueAtTime(p.flutterHz * 1.12, peakAt);
  lfo.frequency.linearRampToValueAtTime(p.flutterHz * 0.72, end);

  const wobble = ctx.createOscillator();
  wobble.type = 'sine';
  wobble.frequency.setValueAtTime(5.6, start);
  const wobbleDepth = ctx.createGain();
  wobbleDepth.gain.setValueAtTime(p.fmDepth * 0.3, start);

  const fmGain = ctx.createGain();
  fmGain.gain.setValueAtTime(p.fmDepth, start);
  wobble.connect(wobbleDepth);
  wobbleDepth.connect(fmGain.gain);

  const amGain = ctx.createGain();
  amGain.gain.setValueAtTime(0.28, start);
  lfo.connect(fmGain);
  fmGain.connect(oscA.frequency);
  fmGain.connect(oscB.frequency);
  lfo.connect(amGain);
  amGain.connect(flutterAmp.gain);

  const mixA = ctx.createGain();
  const mixB = ctx.createGain();
  const mixSub = ctx.createGain();
  mixA.gain.setValueAtTime(0.5, start);
  mixB.gain.setValueAtTime(0.42, start);
  mixSub.gain.setValueAtTime(0.68, start);
  oscA.connect(mixA).connect(shaper);
  oscB.connect(mixB).connect(shaper);
  sub.connect(mixSub).connect(shaper);
  shaper.connect(flutterAmp);

  // Parallel chest + throat formants + warm lowpass body.
  const formants: Array<{ type: BiquadFilterType; q: number; f0: number; f1: number; f2: number; gain: number }> = [
    { type: 'lowpass', q: 1.1, f0: 320, f1: 720, f2: 200, gain: 0.75 },
    { type: 'bandpass', q: 2.0, f0: 270, f1: p.formant1Peak, f2: 240, gain: 0.95 },
    { type: 'bandpass', q: 2.8, f0: 760, f1: p.formant2Peak, f2: 520, gain: 0.65 }
  ];

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.001, start);
  env.gain.exponentialRampToValueAtTime(0.95, peakAt);
  env.gain.setValueAtTime(0.84, holdEnd);
  env.gain.exponentialRampToValueAtTime(0.001, end);

  for (const spec of formants) {
    const flt = ctx.createBiquadFilter();
    flt.type = spec.type;
    flt.Q.setValueAtTime(spec.q, start);
    flt.frequency.setValueAtTime(spec.f0, start);
    flt.frequency.exponentialRampToValueAtTime(spec.f1, peakAt);
    flt.frequency.exponentialRampToValueAtTime(spec.f1 * 0.86, holdEnd);
    flt.frequency.exponentialRampToValueAtTime(spec.f2, end);

    const g = ctx.createGain();
    g.gain.setValueAtTime(spec.gain, start);
    flutterAmp.connect(flt).connect(g).connect(env);
  }

  env.connect(dest);
  for (const osc of [oscA, oscB, sub, lfo, wobble]) {
    osc.start(start);
    osc.stop(end + 0.05);
  }
}

export function playBossRoarFX(
  ctx: AudioContext | null,
  variant: BossRoarVariant,
  inhaleMs: number,
  roarMs: number
): (() => void) | undefined {
  if (!ctx) return;
  try {
    const preset = { ...ROAR_PRESETS[variant], inhaleSec: inhaleMs / 1000, roarSec: roarMs / 1000 };
    const now = ctx.currentTime;
    const totalSec = preset.inhaleSec + preset.roarSec + preset.tailSec;
    const { master, stop } = buildMasterBus(ctx, now, preset, totalSec);
    const noiseBuffer = getBreathNoiseBuffer(ctx);
    scheduleInhaleAndBreath(ctx, master, noiseBuffer, now, preset);
    scheduleVocalGrowl(ctx, master, now, preset);
    return stop;
  } catch {
    // Ignore audio errors in restricted/headless contexts
  }
}
