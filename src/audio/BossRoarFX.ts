import { ROAR_ACCENT } from '../data/levelDefs/gargoyle';

export type BossRoarVariant = 'intro' | 'enraged';
export type VocalPhase = 'inhale' | 'roar';

const reflections = new WeakMap<AudioContext, AudioBuffer>();

// Respuesta estéreo de la prisión. Los primeros rebotes dan paso a una cola difusa.
function stoneHall(ctx: AudioContext): AudioBuffer {
  const cached = reflections.get(ctx);
  if (cached) return cached;
  const impulse = ctx.createBuffer(2, Math.ceil(ctx.sampleRate * 0.65), ctx.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = impulse.getChannelData(channel);
    let air = 0;
    for (let i = 0; i < samples.length; i++) {
      const t = i / ctx.sampleRate;
      if (t < 0.045) continue;
      air = 0.78 * air + 0.22 * (2 * Math.random() - 1);
      samples[i] = air * Math.exp(-9 * t);
    }
    for (const delay of [0.067, 0.118, 0.185]) {
      samples[Math.round((delay + channel * 0.009) * ctx.sampleRate)] += 2 * Math.exp(-7 * delay);
    }
  }
  reflections.set(ctx, impulse);
  return impulse;
}

// Pulsos irregulares de las cuerdas vocales y vibración más lenta de los pliegues falsos.
// El ruido de la espiración también se entrecorta al cerrarse la garganta.
function throat(ctx: AudioContext, duration: number, enraged: boolean): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  const pitch = enraged ? 0.82 : 1;
  let cycle = 0;
  let growl = 0;
  let jitter = 1;
  let air = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length;
    const accent = Math.max(0, 1 - Math.abs(t - ROAR_ACCENT - 0.06) * 6);
    const hz = 68 + 49 * Math.min(1, t * 10) - 61 * t + 35 * accent;
    cycle += hz * pitch * jitter / ctx.sampleRate;
    if (cycle >= 1) {
      cycle -= 1;
      jitter = 0.84 + Math.random() * 0.32;
    }
    growl += (hz * 0.34 + 5 * Math.sin(43 * t)) * jitter / ctx.sampleRate;
    const vibration = 0.68 + 0.32 * Math.sin(2 * Math.PI * growl);
    const pulse = cycle < 0.7 ? Math.sin(2 * Math.PI * Math.pow(cycle / 0.7, 2)) : 0;
    const noise = Math.random() * 2 - 1;
    air = 0.82 * air + 0.18 * noise;
    data[i] = vibration * (pulse + air * 2.8 + noise * 0.26);
  }
  return buffer;
}

function inhale(ctx: AudioContext, duration: number, out: AudioNode): AudioBufferSourceNode {
  const breath = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
  const data = breath.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = breath;
  const now = ctx.currentTime;
  const wind = ctx.createBiquadFilter();
  wind.type = 'bandpass';
  wind.frequency.setValueAtTime(220, now);
  wind.frequency.exponentialRampToValueAtTime(1150, now + duration * 0.85);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, now);
  env.gain.linearRampToValueAtTime(0.55, now + duration * 0.78);
  env.gain.linearRampToValueAtTime(0, now + duration * 0.96);
  source.connect(wind).connect(env).connect(out);
  source.start(now);
  return source;
}

function bellow(ctx: AudioContext, duration: number, enraged: boolean, out: AudioNode): AudioBufferSourceNode {
  const source = ctx.createBufferSource();
  source.buffer = throat(ctx, duration, enraged);
  const room = ctx.createConvolver();
  room.buffer = stoneHall(ctx);
  const wet = ctx.createGain();
  wet.gain.value = 0.36;
  const voice = ctx.createGain();
  const now = ctx.currentTime;
  const at = (fraction: number): number => now + duration * fraction;
  const hit = ROAR_ACCENT;
  voice.gain.setValueAtTime(0, now);
  voice.gain.linearRampToValueAtTime(1, at(0.055));
  voice.gain.linearRampToValueAtTime(0.78, at(0.45));
  voice.gain.linearRampToValueAtTime(0.42, at(hit - 0.025));
  voice.gain.linearRampToValueAtTime(1.2, at(hit + 0.035));
  voice.gain.linearRampToValueAtTime(0.74, at(0.85));
  voice.gain.linearRampToValueAtTime(0, at(1));
  voice.connect(out);
  voice.connect(room).connect(wet).connect(out);

  // Resonancias de pecho, garganta y boca. Los medios conservan la voz en altavoces pequeños.
  const bands = [
    { low: 95, open: 170, q: 1.2, level: 0.95 },
    { low: 260, open: 615, q: 3.2, level: 1.15 },
    { low: 610, open: 1100, q: 4.5, level: 0.85 },
    { low: 1500, open: 2370, q: 3, level: 0.48 }
  ];
  for (const { low, open, q, level } of bands) {
    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.Q.value = q;
    formant.frequency.setValueAtTime(low, now);
    formant.frequency.exponentialRampToValueAtTime(open, at(0.09));
    formant.frequency.exponentialRampToValueAtTime(open * 0.7, at(hit - 0.04));
    formant.frequency.exponentialRampToValueAtTime(open * 0.93, at(hit + 0.05));
    formant.frequency.exponentialRampToValueAtTime(low, at(1));
    const mix = ctx.createGain();
    mix.gain.value = level;
    source.connect(formant).connect(mix).connect(voice);
  }

  // Dos golpes de pecho, uno al abrir las alas y otro al bajar los brazos.
  for (const beat of [0, hit]) {
    const bass = ctx.createOscillator();
    const amp = ctx.createGain();
    bass.frequency.setValueAtTime(102, at(beat));
    bass.frequency.exponentialRampToValueAtTime(35, at(beat + 0.29));
    amp.gain.setValueAtTime(0, at(beat));
    amp.gain.linearRampToValueAtTime(0.76, at(beat) + 0.018);
    amp.gain.exponentialRampToValueAtTime(0.001, at(beat + 0.34));
    bass.connect(amp).connect(voice);
    bass.start(at(beat));
    bass.stop(at(beat + 0.34));
  }
  source.start(now);
  return source;
}

export function playBossRoarFX(
  ctx: AudioContext | null,
  variant: BossRoarVariant,
  phase: VocalPhase,
  durationMs: number
): (() => void) | undefined {
  if (!ctx || durationMs <= 0) return;
  const duration = durationMs / 1000;
  try {
    const master = ctx.createGain();
    master.gain.value = variant === 'intro' ? 0.66 : 0.71;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -12;
    limiter.knee.value = 10;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.13;
    const source = phase === 'inhale'
      ? inhale(ctx, duration, master)
      : bellow(ctx, duration, variant === 'enraged', master);
    master.connect(limiter).connect(ctx.destination);
    return () => {
      limiter.disconnect();
      source.stop();
    };
  } catch {
    // El juego también funciona sin Web Audio.
  }
}
