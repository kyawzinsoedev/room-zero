import type { SceneObject } from '../../engine/interaction/SceneObject';
import type { Glyph } from './levels/level-04/mechanics';
import type { ObjectSound } from '../../engine/audio/soundDesign';
import type { CircuitSpec } from './puzzles/circuit';

export type Trial = { digits: string; present: number; exact: number };
export type Item = { id: string; name: string; icon: 'key' | 'note' | 'fuse' | 'sign'; glyph?: Glyph } &
  ({ description: string; note?: never } | { note: Trial; description?: never });
type Option = { label: string; requires?: string; take?: string; flag?: string; consume?: boolean; showItem?: boolean; sound?: ObjectSound; requiresFlags?: string[]; complete?: boolean };
export type SymbolName = 'Triangle' | 'Circle' | 'Star' | 'Square';
export type SymbolPuzzle = {
  choices: SymbolName[];
  solution: SymbolName[];
  poweredBy: string;
  requires: string[];
};

export type Inspectable = SceneObject & {
  room?: string;
  destination?: string;
  visibleWhen?: string;
  mechanism?: 'mirror' | 'order' | 'shadows' | 'compass';
  description: string;
  reveal?: { flag: string; description: string };
  availableDescription?: { flag: string; description: string };
  onInspect?: string;
  clue?: string;
  art?: 'rug' | 'drawer' | 'clock' | 'books' | 'pictures' | 'keypad' | 'fuse' | 'breaker';
  option?: Option;
  keypad?: { solution: string; requires: string[]; poweredBy?: string; solvedFlag?: string };
  circuit?: CircuitSpec;
  symbols?: SymbolPuzzle;
};
export type Level = {
  mirrorChamber?: boolean;
  number: number;
  name: string;
  intro: string;
  opening: string;
  victory: string;
  restartTitle: string;
  objects: Inspectable[];
  items: Item[];
  goals: { id: string; label: string; requires: string[]; hint: string; moreHints?: string[]; finalHint?: string }[];
};
export const meets = (flags: ReadonlySet<string>, requires: string[]) => requires.every((flag) => flags.has(flag));




