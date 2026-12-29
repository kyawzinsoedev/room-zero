export type RoomSound = 'study' | 'archive' | 'lab' | 'museum' | 'studio' | 'recording-archive' | 'mirror-hall' | 'mirror-inner';

type Layer = {
  at?: number;
  duration: number;
  level: number;
  attack?: number;
  decay?: number;
  flutter?: number;
} & (
  { noise: [lowCut: number, highCut: number] } |
  { ring: [frequency: number, endFrequency?: number] }
);

const effects = {
  click: [
    { duration: .038, level: .18, noise: [300, 4400], decay: 3 },
    { duration: .027, level: .046, ring: [420, 250], decay: 4 },
  ],
  key: [
    { duration: .14, level: .12, ring: [1750, 1690], decay: 4 },
    { at: .016, duration: .17, level: .068, ring: [2560, 2540], decay: 5 },
    { at: .078, duration: .105, level: .085, noise: [870, 5900], decay: 4 },
    { at: .093, duration: .104, level: .071, ring: [2090, 2050], decay: 5 },
  ],
  drawer: [
    { duration: .077, level: .28, noise: [100, 2700], decay: 3 },
    { at: .031, duration: .42, level: .31, noise: [75, 1100], attack: .069, flutter: 21 },
    { at: .131, duration: .31, level: .055, ring: [209, 136], attack: .068, flutter: 31 },
    { at: .369, duration: .11, level: .17, ring: [93, 53], decay: 5 },
  ],
  fuse: [
    { duration: .063, level: .24, noise: [360, 4900], decay: 3 },
    { at: .032, duration: .105, level: .1, ring: [880, 580], decay: 4 },
    { at: .074, duration: .115, level: .14, noise: [110, 1240], decay: 4 },
  ],
  keypad: [
    { duration: .065, level: .092, ring: [1240, 1030], attack: .004, decay: 4 },
    { duration: .041, level: .12, noise: [340, 3600], decay: 4 },
  ],
  incorrect: [
    { duration: .22, level: .14, ring: [137, 111], attack: .009, decay: 1.8, flutter: 44 },
    { duration: .2, level: .06, ring: [248, 187], attack: .008, decay: 2, flutter: 44 },
    { at: .14, duration: .14, level: .18, noise: [90, 1300], decay: 3 },
  ],
  correct: [
    { duration: .061, level: .19, noise: [420, 5100], decay: 3 },
    { at: .026, duration: .145, level: .105, ring: [790, 734], decay: 4 },
    { at: .032, duration: .146, level: .07, ring: [1321, 1282], decay: 4 },
  ],
  'door-study': [
    { duration: .11, level: .2, noise: [100, 2400], decay: 3 },
    { at: .075, duration: .54, level: .093, ring: [106, 203], attack: .12, decay: 1.8, flutter: 23 },
    { at: .114, duration: .63, level: .24, noise: [67, 960], attack: .12, decay: 1.6, flutter: 14 },
    { at: .592, duration: .21, level: .16, ring: [77, 48], decay: 4 },
  ],
  'door-archive': [
    { duration: .115, level: .22, noise: [130, 3100], decay: 2 },
    { at: .091, duration: .64, level: .29, noise: [81, 1900], attack: .095, decay: 1.45, flutter: 28 },
    { at: .101, duration: .61, level: .078, ring: [143, 88], attack: .066, decay: 2, flutter: 29 },
    { at: .646, duration: .25, level: .105, ring: [113, 54], decay: 3 },
  ],
  entry: [
    { duration: 2.55, level: .20, noise: [43, 240], attack: .41, decay: 1.65 },
    { at: .12, duration: 1.94, level: .112, noise: [125, 1120], attack: .43, decay: 2.25 },
    { at: .49, duration: 1.29, level: .022, ring: [151, 82], attack: .13, decay: 2.55 },
    { at: .51, duration: 1.1, level: .011, ring: [237, 201], attack: .12, decay: 3.1 },
  ],
  complete: [
    { duration: .49, level: .26, noise: [115, 1450], attack: .09, decay: 2 },
    { at: .014, duration: .41, level: .086, ring: [129, 54], attack: .028, decay: 2.7 },
    { at: .082, duration: .31, level: .11, noise: [670, 4900], attack: .045, decay: 2.8 },
  ],
} satisfies Record<string, Layer[]>;

export type SoundEffect = keyof typeof effects;
export type ObjectSound = Extract<SoundEffect, 'key' | 'drawer' | 'fuse'>;

const rate = 22050;
const turn = Math.PI * 2;

function randomNoise(seed: number) {
  let state = seed;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 2147483648 - 1;
  };
}

function band(lowCut: number, highCut: number) {
  const lowAlpha = 1 - Math.exp(-turn * lowCut / rate);
  const highAlpha = 1 - Math.exp(-turn * highCut / rate);
  let low = 0;
  let high = 0;
  return (sample: number) => {
    low += (sample - low) * lowAlpha;
    high += (sample - high) * highAlpha;
    return high - low;
  };
}

export function makeEffect(context: BaseAudioContext, effect: SoundEffect) {
  const layers: Layer[] = effects[effect];
  const length = Math.ceil(Math.max(...layers.map(({ duration, at = 0 }) => at + duration)) * rate);
  const buffer = context.createBuffer(1, length, rate);
  const samples = buffer.getChannelData(0);

  layers.forEach((layer, index) => {
    const start = Math.round((layer.at ?? 0) * rate);
    const count = Math.round(layer.duration * rate);
    const attack = layer.attack ?? .003;
    const decay = layer.decay ?? 2;
    const randomness = randomNoise(index * 37 + effect.length * 531);
    const filtered = 'noise' in layer ? band(...layer.noise) : undefined;
    let phase = 0;
    for (let i = 0; i < count && start + i < length; i++) {
      const time = i / rate;
      const fraction = i / count;
      let sample: number;
      if ('ring' in layer) {
        const [frequency, end = frequency] = layer.ring;
        phase += turn * (frequency + (end - frequency) * fraction) / rate;
        sample = Math.sin(phase);
      } else {
        sample = filtered!(randomness());
      }
      const envelope = Math.min(time / attack, 1) * (1 - fraction) ** decay;
      const flutter = layer.flutter ? .73 + .27 * Math.sin(turn * time * layer.flutter) : 1;
      samples[start + i] += sample * envelope * flutter * layer.level;
    }
  });
  return buffer;
}

export function makeAmbience(context: BaseAudioContext, room: RoomSound) {
  const archive = room === 'archive';
  const lab = room === 'lab';
  const museum = room === 'museum';
  const studio = room === 'studio';
  const recording = room === 'recording-archive';
  const hall = room === 'mirror-hall';
  const inner = room === 'mirror-inner';
  const frames = rate * (inner ? 15 : hall ? 14 : recording ? 13 : studio ? 12 : museum ? 11 : lab ? 10 : archive ? 9 : 8);
  const seam = Math.round(rate * .5);
  const buffer = context.createBuffer(1, frames, rate);
  const samples = buffer.getChannelData(0);
  const opening = new Float32Array(seam);
  const noise = randomNoise(inner ? 5939 : hall ? 8539 : studio ? 4033 : recording ? 7199 : museum ? 1641 : lab ? 3123 : archive ? 8543 : 1979);
  const air = band(inner ? 66 : hall ? 105 : archive ? 72 : 140, inner ? 285 : hall ? 385 : studio ? 295 : recording ? 505 : museum ? 410 : lab ? 450 : archive ? 345 : 590);
  const distant = band(38, lab ? 173 : archive ? 156 : 119);
  const texture = band(lab ? 580 : archive ? 410 : 790, archive ? 830 : 1800);

  for (let i = 0; i < frames + seam; i++) {
    const input = noise();
    const drift = .83 + .17 * Math.sin(turn * i / frames);
    const sample = drift * (air(input) * .124 + distant(input) * .071 + texture(input) * .012);
    if (i < seam) opening[i] = sample;
    if (i < frames) samples[i] = sample;
    else {
      const offset = i - frames;
      const blend = .5 - .5 * Math.cos(Math.PI * offset / (seam - 1));
      samples[offset] = sample * (1 - blend) + opening[offset] * blend;
    }
  }
  return buffer;
}


