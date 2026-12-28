import type { Inspectable } from '../level';
import type { RoomBuilder } from '../roomGeometry';
import type { RoomSound } from '../soundDesign';

export const evidenceCategories = ['Physical evidence', 'Documents', 'Timeline', 'Statements'] as const;
export type Evidence = { id: string; name: string; kind: string; body: string; stamp?: string; category?: (typeof evidenceCategories)[number] };
export type Appearance = { skin: string; hair: string; jacket: string; shirt: string; hairStyle: 'crop' | 'bob' | 'swept' | 'bun'; accessory?: 'glasses' | 'headphones'; build?: number };
export type Question = { id: string; prompt: string; evidence: string; requires?: string[] };
export type Suspect = { id: string; name: string; role: string; evidence?: string; appearance?: Appearance; questions?: Question[] };
export type Visit = { badge: string; start: string; end: string };
export type TimelineEvent = { id: string; label: string; start: string; end?: string; evidence: string };
export type CaseObject = Inspectable & {
  evidence?: string;
  suspect?: string;
  door?: { room: string; entrance: 'left' | 'right' };
};
export type CaseRoom = { id: string; name: string; buildRoom: RoomBuilder; objects: CaseObject[]; ambience?: RoomSound };
export type Finding = { id: string; label: string; options: { id: string; label: string }[] };
export type CaseAttempt = { found: string[]; time: string; suspect: string; support: string[]; room: string; findings: Record<string, string>; hints: number };

type Dossier = {
  id: string;
  number: number;
  title: string;
  location: string;
  summary: string;
  opening: string;
  evidence: Evidence[];
  suspects: Suspect[];
  timeline: { record?: string; visits?: Visit[]; events?: TimelineEvent[]; window?: { start: string; end: string } };
  findings?: Finding[];
  hints?: string[];
  solution: { suspect: string; time: string; support: string[]; findings?: Record<string, string>; verdict: string };
  ambience: RoomSound;
  unlockAfter?: string;
};

export type CaseFile = Dossier & (
  { objects: CaseObject[]; buildRoom: RoomBuilder; rooms?: never } |
  { rooms: CaseRoom[]; objects?: never; buildRoom?: never }
);

export function caseRooms(file: CaseFile): CaseRoom[] {
  return file.rooms ?? [{ id: 'main', name: file.location, buildRoom: file.buildRoom!, objects: file.objects! }];
}

export const freshCase = (file: CaseFile): CaseAttempt => ({
  found: [], time: '', suspect: '', support: [], room: caseRooms(file)[0].id, findings: {}, hints: 0,
});
export const timePattern = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
export const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
export const solvedCase = (file: CaseFile, attempt: CaseAttempt) =>
  attempt.suspect === file.solution.suspect && attempt.time === file.solution.time &&
  new Set(attempt.support).size === file.solution.support.length &&
  file.solution.support.every((id) => attempt.found.includes(id) && attempt.support.includes(id)) &&
  Object.entries(file.solution.findings ?? {}).every(([id, value]) => attempt.findings[id] === value);

