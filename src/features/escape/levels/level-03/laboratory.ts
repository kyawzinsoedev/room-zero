import type { CircuitSpec } from '../../puzzles/circuit';
import type { Level } from '../../schema';

export const labCircuit: CircuitSpec = {
  size: 4,
  tiles: [12, 12, 9, 9, 6, 10, 10, 9, 6, 6, 9, 9, 12, 10, 5, 12],
  source: { tile: 4, port: 8 },
  terminal: { tile: 7, port: 2 },
  flag: 'lab-power',
};

export const laboratory: Level = {
  number: 3,
  name: 'The Secret Laboratory',
  intro: 'Route power to the vault, cross-check the research notes, and recover the exit key.',
  opening: 'The archive opens into a shuttered laboratory. The emergency exit is locked, and its key is sealed in a steel vault. Restore the circuit, then compare the researchers’ trial codes to work out the vault combination.',
  victory: 'The key turns and the laboratory exit opens. You escaped The Secret Laboratory.',
  restartTitle: 'Restart the laboratory?',
  items: [
    { id: 'trial-a', name: 'Bench trial', icon: 'note', note: { digits: '1234', present: 1, exact: 1 } },
    { id: 'trial-b', name: 'Locker trial', icon: 'note', note: { digits: '9831', present: 1, exact: 0 } },
    { id: 'trial-c', name: 'Monitor trial', icon: 'note', note: { digits: '5678', present: 2, exact: 1 } },
    { id: 'trial-d', name: 'Whiteboard trial', icon: 'note', note: { digits: '2409', present: 2, exact: 1 } },
    { id: 'trial-e', name: 'Cart trial', icon: 'note', note: { digits: '6532', present: 3, exact: 0 } },
    { id: 'exit-key', name: 'Laboratory exit key', description: 'A steel key stamped EMERGENCY EXIT.', icon: 'key' },
  ],
  objects: [
    {
      id: 'circuit', name: 'Circuit panel', label: 'Circuit', circuit: labCircuit,
      description: 'Rotate each tile to join the source and terminal. Every tile must carry power, with no open traces.',
    },
    {
      id: 'bench-note', name: 'Research bench', label: 'Bench note', clue: 'trial-a',
      description: 'A test slip is clipped to the bench.',
    },
    {
      id: 'locker-note', name: 'Sample lockers', label: 'Locker note', clue: 'trial-b',
      description: 'A test slip is taped to a locker door.',
    },
    {
      id: 'monitor-note', name: 'Diagnostic monitors', label: 'Monitor note', clue: 'trial-c',
      description: 'A printed test slip sits below the monitors.',
    },
    {
      id: 'board-note', name: 'Research whiteboard', label: 'Whiteboard', clue: 'trial-d',
      description: 'A test slip is pinned to the board.',
    },
    {
      id: 'cart-note', name: 'Instrument cart', label: 'Cart note', clue: 'trial-e',
      description: 'A test slip sits in the cart’s upper tray.',
    },
    {
      id: 'vault-panel', name: 'Vault keypad', label: 'Keypad', art: 'keypad',
      description: 'Enter four distinct digits. “Present” includes digits in the correct position.',
      keypad: {
        solution: '5269', poweredBy: labCircuit.flag, solvedFlag: 'vault-open',
        requires: ['trial-a', 'trial-b', 'trial-c', 'trial-d', 'trial-e'],
      },
    },
    {
      id: 'vault', name: 'Steel vault', label: 'Vault',
      description: 'The vault is locked. Its keypad is mounted to the right.',
      availableDescription: { flag: 'vault-open', description: 'The vault is open. The laboratory exit key is on the shelf inside.' },
      reveal: { flag: 'exit-key', description: 'The vault is empty. You already collected the exit key.' },
      option: { label: 'Take exit key', requiresFlags: ['vault-open'], take: 'exit-key', flag: 'exit-key', sound: 'key' },
    },
    {
      id: 'exit', name: 'Laboratory exit', label: 'Exit',
      description: 'The emergency exit takes a physical key. The lock is beside the handle.',
      option: { label: 'Unlock the exit', requires: 'exit-key', complete: true },
    },
  ],
  goals: [
    {
      id: 'circuit', label: 'Route power to the vault', requires: [labCircuit.flag],
      hint: 'Start at the source and look at the edges. Only the source and terminal can have outward-facing traces.',
      moreHints: ['The top-left elbow can only point right and down. Use the same edge rule at each corner, then follow the live path.'],
    },
    {
      id: 'notes', label: 'Collect all five research notes', requires: ['trial-a', 'trial-b', 'trial-c', 'trial-d', 'trial-e'],
      hint: 'Check the bench, lockers, monitors, whiteboard, and cart. Compare the trials in the clue journal.',
    },
    {
      id: 'code', label: 'Deduce the vault code', requires: ['vault-open'],
      hint: 'Count which digits are present first. Only then work out their positions.',
      moreHints: ['Compare the two trials with zero correctly positioned digits. Any digit they contain is ruled out of the slot it occupies in that trial.'],
      finalHint: 'The vault code is 5269.',
    },
    {
      id: 'key', label: 'Recover the exit key', requires: ['exit-key'],
      hint: 'Inspect the open vault to take the key from its shelf.',
    },
    {
      id: 'escape', label: 'Unlock the laboratory exit', requires: ['escape'],
      hint: 'Use the key on the emergency exit at the right of the room.',
    },
  ],
};
