import { mirrorChamber } from './mirror/level';
import { makeMirrorHall, makeMirrorInner } from './mirror/scenes';
import { archive } from './archive';
import { laboratory } from './laboratory';
import { makeLaboratory } from './laboratoryScene';
import { makeArchive } from './archiveScene';
import { study, type Level } from './level';
import type { RoomBuilder } from './roomGeometry';
import { makeStudy } from './studyScene';
import type { RoomSound } from './soundDesign';

export type LevelRoom = { name: string; buildRoom: RoomBuilder; ambience: RoomSound };
export type RoomLevel = { level: Level; buildRoom: RoomBuilder; preview: string; difficulty: string; ambience: RoomSound; unlockAfter?: number; rooms?: Record<string, LevelRoom> };

export const levels: readonly RoomLevel[] = [
  { level: study, buildRoom: makeStudy, preview: 'study.jpg', difficulty: 'Easy', ambience: 'study' },
  { level: archive, buildRoom: makeArchive, preview: 'archive.jpg', difficulty: 'Moderate', ambience: 'archive', unlockAfter: study.number },
  { level: laboratory, buildRoom: makeLaboratory, preview: 'laboratory.jpg', difficulty: 'Hard', ambience: 'lab', unlockAfter: archive.number },
  { level: mirrorChamber, buildRoom: makeMirrorHall, preview: 'mirror.jpg', difficulty: 'Expert', ambience: 'mirror-hall', unlockAfter: laboratory.number, rooms: {
    hall: { name: 'Hall of Glass', buildRoom: makeMirrorHall, ambience: 'mirror-hall' },
    inner: { name: 'Inner chamber', buildRoom: makeMirrorInner, ambience: 'mirror-inner' },
  } },
];

export function levelUnlocked(entry: RoomLevel, completed: number[]) {
  return entry.unlockAfter === undefined || completed.includes(entry.unlockAfter) || completed.includes(entry.level.number);
}



