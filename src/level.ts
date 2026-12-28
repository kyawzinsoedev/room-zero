import type { Glyph } from './mirror/mechanics';
import type { ObjectSound } from './soundDesign';
import type { CircuitSpec } from './circuit';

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

export type Inspectable = {
  room?: string;
  destination?: string;
  visibleWhen?: string;
  mechanism?: 'mirror' | 'order' | 'shadows' | 'compass';
  id: string;
  name: string;
  label?: string;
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
export const study: Level = {
  number: 1,
  victory: 'The keypad clicks and the study door swings open. You solved The Locked Study.',
  restartTitle: 'Restart the study?',
  name: 'The Locked Study',
  intro: 'The door is locked. Search the study, piece together the clues, and find your way out.',
  opening: 'You stepped into a quiet study and heard the door click shut behind you. A keypad guards the only exit. Whoever locked this room left clues among their belongings. Search the study, work out the code, and find your way out.',
  items: [
    { id: 'key', name: 'Brass key', description: 'A small brass key with a square bow. Its size suggests a piece of furniture.', icon: 'key' },
    { id: 'note', name: 'Folded note', description: '“Read the minute hand first. Then count the green books. Finish with the number of stars in the pictures.”', icon: 'note' },
  ],
  objects: [
    { id: 'rug', name: 'Persian rug', label: 'Rug', art: 'rug', description: 'One corner of the rug is curled. Something brass catches the light underneath.', reveal: { flag: 'key', description: 'The corner of the rug is bare. You already picked up the brass key.' }, option: { label: 'Take brass key', take: 'key', flag: 'key', sound: 'key' } },
    { id: 'drawer', name: 'Desk drawer', label: 'Desk', art: 'drawer', description: 'The drawer is locked. A small brass lock sits just beneath the handle.', reveal: { flag: 'drawer', description: 'You found a folded note inside. Open it from your inventory to read it again.' }, option: { label: 'Unlock with brass key', requires: 'key', flag: 'drawer', take: 'note', showItem: true, sound: 'drawer' } },
    { id: 'clock', name: 'Wall clock', label: 'Clock', art: 'clock', description: 'The clock has stopped. The long minute hand points to VIII. The short hour hand sits between IV and V.', onInspect: 'clock' },
    { id: 'books', name: 'Bookshelf', label: 'Bookshelf', art: 'books', description: 'Several books have plain spines. Exactly three are bound in green cloth.', onInspect: 'books' },
    { id: 'pictures', name: 'Wall pictures', label: 'Pictures', art: 'pictures', description: 'The two pictures share a night sky. There are two stars in the first and three in the second.', onInspect: 'pictures' },
    { id: 'exit', name: 'Door keypad', label: 'Keypad', art: 'keypad', description: 'A three-digit keypad controls the door lock.', keypad: { solution: '835', requires: ['drawer', 'clock', 'books', 'pictures'] } },
  ],
  goals: [
    { id: 'key', label: 'Find the hidden key', requires: ['key'], hint: 'Something glints under the curled corner of the rug.' },
    { id: 'drawer', label: 'Unlock the desk drawer', requires: ['drawer'], hint: 'Try the brass key on the locked desk drawer.' },
    { id: 'clues', label: 'Piece together the clues', requires: ['clock', 'books', 'pictures'], hint: 'Inspect the clock, the bookshelf, and both wall pictures. The folded note gives the order.' },
    { id: 'escape', label: 'Unlock the study door', requires: ['escape'], hint: 'Use the numeral the minute hand points to, then the number of green books, then the total stars.' },
  ],
};
export const meets = (flags: ReadonlySet<string>, requires: string[]) => requires.every((flag) => flags.has(flag));




