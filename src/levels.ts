import { archive } from './archive';
import { laboratory } from './laboratory';
import { makeLaboratory } from './laboratoryScene';
import { makeArchive } from './archiveScene';
import { study, type Level } from './level';
import type { RoomBuilder } from './roomGeometry';
import { makeStudy } from './studyScene';
import type { RoomSound } from './soundDesign';

export type RoomLevel = { level: Level; buildRoom: RoomBuilder; preview: string; difficulty: string; ambience: RoomSound; unlockAfter?: number };

export const levels: readonly RoomLevel[] = [
  { level: study, buildRoom: makeStudy, preview: 'study.jpg', difficulty: 'Easy', ambience: 'study' },
  { level: archive, buildRoom: makeArchive, preview: 'archive.jpg', difficulty: 'Moderate', ambience: 'archive', unlockAfter: study.number },
  { level: laboratory, buildRoom: makeLaboratory, preview: 'laboratory.jpg', difficulty: 'Hard', ambience: 'lab', unlockAfter: archive.number },
];

export function levelUnlocked(entry: RoomLevel, completed: number[]) {
  return entry.unlockAfter === undefined || completed.includes(entry.unlockAfter) || completed.includes(entry.level.number);
}



