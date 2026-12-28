import type { Inspectable } from '../level';
import type { RoomBuilder } from '../roomGeometry';
import type { RoomSound } from '../soundDesign';

export type Evidence = { id: string; name: string; kind: string; body: string; stamp?: string };
export type Suspect = { id: string; name: string; role: string; evidence: string };
export type Visit = { badge: string; start: string; end: string };
export type CaseAttempt = { found: string[]; time: string; suspect: string; support: string[] };

export type CaseFile = {
  id: string;
  number: number;
  title: string;
  location: string;
  summary: string;
  opening: string;
  objects: (Inspectable & { evidence?: string })[];
  evidence: Evidence[];
  suspects: Suspect[];
  timeline: { record: string; visits: Visit[] };
  solution: { suspect: string; time: string; support: string[]; verdict: string };
  ambience: RoomSound;
  buildRoom: RoomBuilder;
  unlockAfter?: string;
};

export const freshCase = (): CaseAttempt => ({ found: [], time: '', suspect: '', support: [] });
export const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const solvedCase = (file: CaseFile, attempt: CaseAttempt) =>
  attempt.suspect === file.solution.suspect && attempt.time === file.solution.time &&
  new Set(attempt.support).size === file.solution.support.length &&
  file.solution.support.every((id) => attempt.found.includes(id) && attempt.support.includes(id));

