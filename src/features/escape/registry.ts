import { mirrorChamber } from './levels/level-04/level';
import { makeMirrorHall, makeMirrorInner } from './levels/level-04/scenes';
import { archive } from './levels/level-02/archive';
import { laboratory } from './levels/level-03/laboratory';
import { makeLaboratory } from './levels/level-03/laboratoryScene';
import { makeArchive } from './levels/level-02/archiveScene';
import type { Level } from './schema';
import { study } from './levels/level-01/level';
import type { RoomBuilder } from '../../engine/scene/roomGeometry';
import { makeStudy } from './levels/level-01/studyScene';
import type { RoomSound } from '../../engine/audio/soundDesign';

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



