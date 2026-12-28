import { caseRooms, timePattern, type CaseAttempt, type CaseFile } from './case';
import { cases } from './cases';

export type Mode = 'escape' | 'detective';
export type DetectiveSave = { version: 1; currentCase: string; completed: string[]; attempts: Record<string, CaseAttempt> };

const caseKey = 'room-escape-detective';
const modeKey = 'room-escape-last-mode';
const record = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const list = (value: unknown): string[] => Array.isArray(value) ? value.filter((item) => typeof item === 'string') : [];

export const emptyDetectiveSave = (): DetectiveSave => ({ version: 1, currentCase: cases[0].id, completed: [], attempts: {} });
export const caseUnlocked = (file: CaseFile, completed: string[]) =>
  !file.unlockAfter || completed.includes(file.unlockAfter) || completed.includes(file.id);

export function loadDetectiveSave(): DetectiveSave {
  const fresh = emptyDetectiveSave();
  try {
    const data = record(JSON.parse(localStorage.getItem(caseKey) ?? 'null'));
    if (data.version !== 1) return fresh;
    const completed = list(data.completed);
    fresh.completed = cases.filter((file) => completed.includes(file.id)).map((file) => file.id);
    for (const file of cases) {
      if (!caseUnlocked(file, fresh.completed)) continue;
      if (file.id === data.currentCase) fresh.currentCase = file.id;
      const attempt = record(record(data.attempts)[file.id]);
      if (!Array.isArray(attempt.found)) continue;
      const savedFound = list(attempt.found);
      const found = file.evidence.filter(({ id }) => savedFound.includes(id)).map(({ id }) => id);
      const findings = record(attempt.findings);
      fresh.attempts[file.id] = {
        room: caseRooms(file).find(({ id }) => id === attempt.room)?.id ?? caseRooms(file)[0].id,
        hints: typeof attempt.hints === 'number' && Number.isFinite(attempt.hints) ? Math.max(0, Math.min((file.hints ?? []).length, Math.floor(attempt.hints))) : 0,
        findings: Object.fromEntries((file.findings ?? []).flatMap(({ id, options }) => {
          const option = options.find((candidate) => candidate.id === findings[id]);
          return option ? [[id, option.id]] : [];
        })),
        found,
        support: [...new Set(list(attempt.support).filter((id) => found.includes(id)))],
        suspect: file.suspects.find(({ id }) => id === attempt.suspect)?.id ?? '',
        time: typeof attempt.time === 'string' && timePattern.test(attempt.time) ? attempt.time : '',
      };
    }
  } catch { /* Keep the game usable if local storage is unavailable or damaged. */ }
  return fresh;
}

export function storeDetectiveSave(value: DetectiveSave) {
  try { localStorage.setItem(caseKey, JSON.stringify(value)); }
  catch { /* Progress remains available in the active tab. */ }
}

export function loadMode(): Mode {
  try { return localStorage.getItem(modeKey) === 'detective' ? 'detective' : 'escape'; }
  catch { return 'escape'; }
}
export function storeMode(mode: Mode) {
  try { localStorage.setItem(modeKey, mode); }
  catch { /* Mode selection still works in the active tab. */ }
}
