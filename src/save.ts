import { loadMirrorProgress, mirrorFlags, mirrorNotes, type MirrorProgress } from './mirror/mechanics';
import { levels, levelUnlocked } from './levels';

export type Quality = 'low' | 'medium' | 'high';
export type Language = 'en' | 'my';
export type Settings = {
  volume: number;
  muted: boolean;
  quality: Quality;
  sensitivity: number;
  hints: boolean;
  language: Language;
};
export type Attempt = {
  flags: string[];
  items: string[];
  elapsed: number;
  hints: Record<string, number>;
  hint: string | null;
  entry: string[];
  circuits: Record<string, number[]>;
  room?: string;
  mirror?: MirrorProgress;
};
export type Save = { version: 1; currentLevel: number; completed: number[]; attempts: Record<number, Attempt> };

const progressKey = 'room-escape-save';
const settingsKey = 'room-escape-settings';
const legacyKey = 'room-escape-completions';
export const defaults: Settings = { volume: 60, muted: false, quality: 'medium', sensitivity: 100, hints: true, language: 'en' };
export const freshAttempt = (): Attempt => ({ flags: [], items: [], elapsed: 0, hints: {}, hint: null, entry: [], circuits: {} });

const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const strings = (value: unknown): string[] => Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];
const clamp = (value: unknown, min: number, max: number, fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, Math.round(value))) : fallback;
function read(key: string): unknown {
  try { return JSON.parse(localStorage.getItem(key) ?? 'null'); }
  catch { return null; }
}
function write(key: string, value: unknown) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { /* Keep the current tab playable when storage is unavailable. */ }
}

export function loadSettings(): Settings {
  const saved = record(read(settingsKey));
  return {
    volume: clamp(saved.volume, 0, 100, defaults.volume),
    muted: saved.muted === true,
    quality: saved.quality === 'low' || saved.quality === 'high' ? saved.quality : 'medium',
    sensitivity: clamp(saved.sensitivity, 40, 180, defaults.sensitivity),
    hints: saved.hints !== false,
    language: saved.language === 'my' ? 'my' : 'en',
  };
}
export const storeSettings = (settings: Settings) => write(settingsKey, settings);

export function loadSave(): Save {
  const saved = record(read(progressKey));
  const prior = saved.version === 1 ? saved.completed : read(legacyKey);
  const completed = levels.map(({ level }) => level.number).filter((number) => Array.isArray(prior) && prior.includes(number));
  const fresh: Save = { version: 1, currentLevel: levels[0].level.number, completed, attempts: {} };
  if (saved.version !== 1) return fresh;
  if (levels.some((entry) => levelUnlocked(entry, completed) && entry.level.number === saved.currentLevel)) {
    fresh.currentLevel = saved.currentLevel as number;
  }
  for (const entry of levels) {
    if (!levelUnlocked(entry, completed)) continue;
    const { level } = entry;
    const data = record(record(saved.attempts)[level.number]);
    if (typeof data.elapsed !== 'number' || !Array.isArray(data.flags) || !Array.isArray(data.items)) continue;
    const allowed = level.objects.flatMap((object) => [object.onInspect, object.clue, object.option?.flag, object.keypad?.solvedFlag, object.circuit?.flag]);
    if (level.mirrorChamber) allowed.push(...mirrorFlags, ...mirrorNotes);
    const flags = [...new Set(strings(data.flags).filter((flag) => allowed.includes(flag)))];
    const items = [...new Set(strings(data.items).filter((id) => level.items.some((item) => item.id === id)))];
    const hintOptions = level.goals.flatMap((goal) => [goal.hint, ...(goal.moreHints ?? []), ...(goal.finalHint ? [goal.finalHint] : [])]);
    const hints = Object.fromEntries(level.goals.map((goal) => [goal.id, clamp(record(data.hints)[goal.id], 0, 1 + (goal.moreHints?.length ?? 0) + Number(Boolean(goal.finalHint)), 0)]));
    const keypad = level.objects.find((object) => object.keypad)?.keypad;
    const symbols = level.objects.find((object) => object.symbols)?.symbols;
    const input = strings(data.entry);
    const savedCircuits = record(data.circuits);
    const circuits: Record<string, number[]> = {};
    for (const object of level.objects) {
      const angles = savedCircuits[object.id];
      if (object.circuit && Array.isArray(angles)) {
        circuits[object.id] = object.circuit.tiles.map((_, index) => clamp(angles[index], 0, 3, 0));
      }
    }
    fresh.attempts[level.number] = {
      flags, items, hints, circuits,
      ...(level.mirrorChamber && {
        room: data.room === 'inner' && flags.includes('shadow-solved') ? 'inner' : 'hall',
        mirror: loadMirrorProgress(data.mirror),
      }),
      elapsed: clamp(data.elapsed, 0, 359999, 0),
      hint: typeof data.hint === 'string' && hintOptions.includes(data.hint) ? data.hint : null,
      entry: keypad ? input.filter((part) => /^[0-9]$/.test(part)).slice(0, keypad.solution.length)
        : symbols ? [...new Set(input.filter((part) => symbols.choices.some((symbol) => part === symbol)))].slice(0, symbols.solution.length) : [],
    };
  }
  return fresh;
}

export function storeSave(save: Save) {
  write(progressKey, save);
}

export function clearLegacySave() {
  try { localStorage.removeItem(legacyKey); }
  catch { /* Storage can be unavailable. */ }
}

