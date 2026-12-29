import type { Level } from '../../schema';

export const archive: Level = {
  number: 2,
  name: 'The Forgotten Archive',
  intro: 'Restore power to the exit and decipher the archivist’s four-symbol lock.',
  opening: 'Beyond the study, rows of old records disappear into the shadows. The archive’s exit controller is dark. Someone has pulled its fuse and left instructions for the lock among the records. Restore power, recover the instructions, and open the steel door.',
  victory: 'The controller accepts your sequence and the steel door slides open. You escaped The Forgotten Archive.',
  restartTitle: 'Restart the archive?',
  items: [
    { id: 'fuse', name: 'Ceramic fuse', description: 'A spare cartridge fuse stamped EXIT CONTROL. It fits the empty socket in the electrical panel.', icon: 'fuse' },
    { id: 'log', name: 'Desk log', description: 'Triangle is immediately before Circle.', icon: 'note' },
    { id: 'index', name: 'Shelf index', description: 'Square is last.', icon: 'note' },
    { id: 'memo', name: 'Cabinet memo', description: 'Star is not first.', icon: 'note' },
  ],
  objects: [
    {
      id: 'crate', name: 'Maintenance crate', label: 'Crate', art: 'fuse',
      description: 'A spare ceramic fuse is tucked into the padding inside the crate.',
      reveal: { flag: 'found-fuse', description: 'The padding has an empty slot where the spare fuse was stored.' },
      option: { label: 'Take fuse', take: 'fuse', flag: 'found-fuse', sound: 'fuse' },
    },
    {
      id: 'log', name: 'Archivist’s desk', label: 'Desk', clue: 'log',
      description: 'The log beneath the desk lamp has a handwritten entry.',
    },
    {
      id: 'index', name: 'Archive shelves', label: 'Shelves', clue: 'index',
      description: 'An index card sticks out from between two file boxes.',
    },
    {
      id: 'memo', name: 'Storage cabinets', label: 'Cabinets', clue: 'memo',
      description: 'A typed memo is clipped to the front of a cabinet drawer.',
    },
    {
      id: 'breaker', name: 'Electrical panel', label: 'Electrical panel', art: 'breaker',
      description: 'The exit circuit has an empty fuse socket.',
      reveal: { flag: 'power', description: 'The replacement fuse is seated. The exit controller has power.' },
      option: { label: 'Install fuse', requires: 'fuse', consume: true, flag: 'power', sound: 'fuse' },
    },
    {
      id: 'exit', name: 'Exit control panel', label: 'Exit controls',
      description: 'Enter each symbol once in the order given by the archive records.',
      symbols: { choices: ['Circle', 'Square', 'Triangle', 'Star'], solution: ['Triangle', 'Circle', 'Star', 'Square'], poweredBy: 'power', requires: ['log', 'index', 'memo'] },
    },
  ],
  goals: [
    { id: 'fuse', label: 'Find a replacement fuse', requires: ['found-fuse'], hint: 'Look for supplies a maintenance worker might have left behind.', moreHints: ['Inspect the low maintenance crate in front of the shelves.'] },
    { id: 'power', label: 'Restore power to the exit', requires: ['power'], hint: 'Trace the conduit from the exit controls to the electrical panel.', moreHints: ['Open the electrical panel and use Install fuse.'] },
    { id: 'records', label: 'Recover the three records', requires: ['log', 'index', 'memo'], hint: 'Look for scraps of writing among the archive furniture.', moreHints: ['Inspect the desk, the shelves, and the storage cabinets. Collected records stay in your inventory.'] },
    { id: 'exit', label: 'Unlock the archive door', requires: ['escape'], hint: 'Review the records and start with the clue that fixes a position.', moreHints: ['Treat the two adjacent symbols as one block. Test where that block fits against the clue about the first position.'] },
  ],
};

