export const glyphs = ['Crown', 'Wave', 'Eye', 'Flame'] as const;
export type Glyph = typeof glyphs[number];
type Rules = { first: Glyph; second: Glyph; kind: 'immediately-before' | 'before' } | { first: Glyph; kind: 'last' };
type Point = readonly [number, number];

export const mirrorDegrees = [-40, -30, -20, -10, 0, 10, 20, 30, 40] as const;
export const mirrors = [
  { id: 'brass', name: 'Brass mirror', ray: -30, eye: 10, note: 'brass-inscription',
    mark: 'The crown comes immediately before the wave.', icons: ['Crown', 'Wave'] as Glyph[],
    rule: { first: 'Crown', second: 'Wave', kind: 'immediately-before' } },
  { id: 'silver', name: 'Silver mirror', ray: 5, eye: 35, note: 'silver-inscription',
    mark: 'The eye comes after the wave.', icons: ['Wave', 'Eye'] as Glyph[],
    rule: { first: 'Wave', second: 'Eye', kind: 'before' } },
  { id: 'onyx', name: 'Onyx mirror', ray: -25, eye: 25, note: 'onyx-inscription',
    mark: 'The flame comes last.', icons: ['Flame'] as Glyph[],
    rule: { first: 'Flame', kind: 'last' } },
] as const satisfies readonly {
  id: string; name: string; ray: number; eye: number; note: string; mark: string; icons: Glyph[]; rule: Rules;
}[];

export const casters = [
  { id: 'spear', name: 'Split spear', target: 3, points: [[0, .9], [.34, .27], [.19, .24], [.2, -.63], [-.25, -.63], [-.21, .09], [-.56, .05], [-.39, .38]] },
  { id: 'hook', name: 'Bent hook', target: 5, points: [[.85, .09], [.56, .37], [.21, .39], [.21, -.51], [-.38, -.73], [-.64, -.4], [-.28, -.32], [-.27, .66], [.39, .62]] },
  { id: 'wing', name: 'Broken wing', target: 1, points: [[.79, .41], [.33, .51], [.12, .2], [-.17, .61], [-.52, .52], [-.72, -.18], [-.35, -.38], [-.06, -.15], [.24, -.67], [.57, -.46]] },
] as const satisfies readonly { id: string; name: string; target: number; points: readonly Point[] }[];

export const mirrorFlags = ['reflection-solved', 'shadow-solved'] as const;
export const raysRequired = ['lamp-survey', 'viewing-marks'];
export const finalRecords = ['hall-foil', 'vault-tablet'];
export const directions = ['North', 'East', 'South', 'West'] as const;
export const glyphItem = (glyph: Glyph) => 'sign-' + glyph.toLowerCase();
export const glyphItems = glyphs.map(glyphItem);
export const mirrorNotes = mirrors.map(({ note }) => note);

export type MirrorProgress = {
  angles: number[];
  order: (Glyph | '')[];
  shadows: number[];
  compass: (Glyph | '')[];
};

export const freshMirror = (): MirrorProgress => ({ angles: [4, 4, 5], order: ['', '', '', ''], shadows: [0, 0, 0], compass: ['', '', '', ''] });

export function loadMirrorProgress(value: unknown): MirrorProgress {
  const raw = value && typeof value === 'object' ? value as Record<string, unknown> : {};
  const initial = freshMirror();
  function states(field: string, defaults: number[], size: number) {
    const values = raw[field];
    return defaults.map((fallback, i) => {
      const state = Array.isArray(values) ? values[i] : undefined;
      return typeof state === 'number' && Number.isInteger(state) && state >= 0 && state < size ? state : fallback;
    });
  }
  function slots(field: string) {
    const values = raw[field];
    const found = new Set<Glyph>();
    return Array.from({ length: 4 }, (_, i): Glyph | '' => {
      const glyph = Array.isArray(values) ? glyphs.find((candidate) => candidate === values[i]) : undefined;
      if (!glyph || found.has(glyph)) return '';
      found.add(glyph);
      return glyph;
    });
  }
  return { angles: states('angles', initial.angles, mirrorDegrees.length), shadows: states('shadows', initial.shadows, 8), order: slots('order'), compass: slots('compass') };
}

export const changeStep = (current: number, delta: number, size: number) => (current + size + delta) % size;
export const aligned = (index: number, position: number) => 2 * mirrorDegrees[position] === mirrors[index].ray + mirrors[index].eye;
const usesEachGlyph = (slots: readonly (Glyph | '')[]) => slots.length === 4 && glyphs.every((glyph) => slots.includes(glyph));

export function placeGlyph(slots: readonly (Glyph | '')[], position: number, glyph: Glyph | '') {
  return slots.map((value, index) => index === position ? glyph : value === glyph ? '' : value);
}

export function reflectionMatches(order: readonly (Glyph | '')[]) {
  return usesEachGlyph(order) && mirrors.every(({ rule }) => {
    const first = order.indexOf(rule.first);
    if (rule.kind === 'last') return first === order.length - 1;
    const second = order.indexOf(rule.second);
    return rule.kind === 'before' ? first < second : second === first + 1;
  });
}

export function rotateShape(points: readonly Point[], value: number): Point[] {
  const angle = -value * Math.PI / 4;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return points.map(([x, y]) => [x * cos - y * sin, x * sin + y * cos]);
}

export function silhouette(points: readonly Point[], value: number) {
  return rotateShape(points, value).map(([x, y]) => [Math.round(x * 1000), Math.round(y * 1000)].join(',')).sort().join('|');
}

export const shadowsMatch = (positions: readonly number[]) => casters.every(({ points, target }, index) =>
  silhouette(points, positions[index]) === silhouette(points, target));

export function compassMatches(order: readonly (Glyph | '')[], slots: readonly (Glyph | '')[]) {
  if (!reflectionMatches(order) || !usesEachGlyph(slots)) return false;
  const [first, second, third, fourth] = order.map((glyph) => slots.indexOf(glyph));
  const sweep = (from: number, to: number) => (to - from + 4) % 4;
  return third === 2 && sweep(third, first) === 2 && sweep(second, fourth) === 2 &&
    sweep(second, first) < sweep(second, fourth);
}
