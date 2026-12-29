import type { Suspect } from '../../schema';

export const stationSuspects = [
  {
    id: 'min', name: 'Min', role: 'Radio presenter',
    appearance: { skin: '#ac785c', hair: '#272332', jacket: '#624653', shirt: '#d7b496', hairStyle: 'swept', build: 1.02 },
    questions: [
      { id: 'alibi', prompt: 'Where were you during the broadcast?', evidence: 'min-live' },
      { id: 'playback', prompt: 'What does the playback log tell you?', evidence: 'min-followup', requires: ['playback'] },
    ],
  },
  {
    id: 'aye', name: 'Aye', role: 'Producer',
    appearance: { skin: '#b68a6b', hair: '#26202a', jacket: '#345c62', shirt: '#d7d3b8', hairStyle: 'bob', accessory: 'glasses', build: .93 },
    questions: [
      { id: 'desk', prompt: 'Where were you during the broadcast?', evidence: 'aye-desk' },
      { id: 'credential', prompt: 'Who can use that archive credential?', evidence: 'aye-credential', requires: ['access'] },
    ],
  },
  {
    id: 'thura', name: 'Thura', role: 'Sound engineer',
    appearance: { skin: '#a16d52', hair: '#25282e', jacket: '#495665', shirt: '#b48258', hairStyle: 'crop', accessory: 'headphones', build: 1.09 },
    questions: [
      { id: 'desk', prompt: 'Where were you during the broadcast?', evidence: 'thura-desk' },
      { id: 'card', prompt: 'Can your ID open the archive?', evidence: 'thura-id', requires: ['card'] },
    ],
  },
  {
    id: 'su', name: 'Su', role: 'Guest',
    appearance: { skin: '#bd8e73', hair: '#34303e', jacket: '#755744', shirt: '#e0b78c', hairStyle: 'bun', build: .89 },
    questions: [
      { id: 'departure', prompt: 'When did you leave the station?', evidence: 'su-left' },
      { id: 'return', prompt: 'Why are you back at the station?', evidence: 'su-return', requires: ['departure'] },
    ],
  },
] satisfies Suspect[];
