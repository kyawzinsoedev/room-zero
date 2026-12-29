import type { CaseFile } from '../../schema';
import { stationSuspects } from './stationSuspects';
import { makeArchiveRoom, makeBroadcastStudio } from './stationScenes';

export const silentBroadcast: CaseFile = {
  id: 'silent-broadcast',
  number: 2,
  title: 'The Silent Broadcast',
  location: 'Radio station',
  summary: 'A confidential recording vanishes during an apparent live broadcast. Follow the records between the studio and archive.',
  opening: 'A confidential recording disappeared from the station archive during tonight’s broadcast. The station secured both rooms after the removal alarm. The four people connected to the broadcast are back on site for interviews. Compare the records before deciding what happened.',
  ambience: 'studio',
  unlockAfter: 'missing-diamond',
  rooms: [
    {
      id: 'studio', name: 'Broadcast Studio', buildRoom: makeBroadcastStudio, ambience: 'studio',
      objects: [
        { id: 'schedule', name: 'Schedule board', label: 'Schedule', description: 'The public schedule lists the broadcast slot as 20:40–20:50.', evidence: 'schedule' },
        { id: 'playback', name: 'Broadcast monitor', label: 'Playback log', description: 'The automation display retains the session and playback times.', evidence: 'playback' },
        { id: 'studio-cctv', name: 'Studio CCTV records', label: 'Studio CCTV', description: 'An uninterrupted studio camera view covers the mixing desk.', evidence: 'studio-cctv' },
        { id: 'departure', name: 'Lobby records', label: 'Lobby records', description: 'The reception sign-out is matched to the lobby footage.', evidence: 'departure' },
        { id: 'min', name: 'Min', description: 'Radio presenter', suspect: 'min' },
        { id: 'aye', name: 'Aye', description: 'Producer', suspect: 'aye' },
        { id: 'archive-door', name: 'Door to Recording Archive', label: 'To archive', description: 'Recording Archive', door: { room: 'archive', entrance: 'left' } },
      ],
    },
    {
      id: 'archive', name: 'Recording Archive', buildRoom: makeArchiveRoom, ambience: 'recording-archive',
      objects: [
        { id: 'archive-door', name: 'Door to Broadcast Studio', label: 'To studio', description: 'Broadcast Studio', door: { room: 'studio', entrance: 'right' } },
        { id: 'sensor', name: 'Recording terminal', label: 'Recording sensor', description: 'The recording’s inventory sensor logged its removal.', evidence: 'sensor' },
        { id: 'access', name: 'Archive access log', label: 'Access log', description: 'The door controller retained the complete access window.', evidence: 'access' },
        { id: 'card', name: 'Evidence cabinet', label: 'Cabinet and ID', description: 'The recording bay is empty. An employee ID lies beside it.', evidence: 'card' },
        { id: 'photo', name: 'Security photographs', label: 'Security photos', description: 'The audit photograph has a verified timestamp and shows the cabinet floor.', evidence: 'photo' },
        { id: 'transcript', name: 'Backup transcript', label: 'Transcript', description: 'The paper transcript is a backup of the missing recording.', evidence: 'transcript' },
        { id: 'thura', name: 'Thura', description: 'Sound engineer', suspect: 'thura' },
        { id: 'su', name: 'Su', description: 'Guest', suspect: 'su' },
      ],
    },
  ],
  suspects: stationSuspects,
  evidence: [
    { id: 'schedule', name: 'Public broadcast schedule', category: 'Documents', kind: 'Programme listing', stamp: '20:40–20:50', body: 'The broadcast is listed for 20:40–20:50. The schedule records the slot and does not certify that the broadcast was live.' },
    { id: 'playback', name: 'Studio playback log', category: 'Timeline', kind: 'Automation history', stamp: '20:40–20:50', body: 'The programme was recorded at 19:10. The automation system played that recording from 20:40 to 20:50.' },
    { id: 'studio-cctv', name: 'Continuous studio CCTV', category: 'Timeline', kind: 'Verified footage', stamp: '20:43–20:49', body: 'Continuous footage places Aye and Thura together at the studio mixing desk from 20:43 to 20:49. Neither leaves the desk in that interval.' },
    { id: 'departure', name: 'Guest departure record', category: 'Timeline', kind: 'Sign-out and lobby footage', stamp: '20:41', body: 'Su signed out and crossed the lobby exit at 20:41. The lobby footage shows no return before the station secured the rooms.' },
    { id: 'sensor', name: 'Archive recording sensor', category: 'Timeline', kind: 'Verified inventory events', stamp: '20:46', body: 'A 20:40 inventory check confirmed the confidential recording was present. The synchronized archive sensor logged its removal at exactly 20:46.' },
    { id: 'access', name: 'Archive door record', category: 'Timeline', kind: 'Authenticated entry and exit', stamp: '20:45–20:48', body: 'Between the 20:40 audit and lockdown, the only visit began at 20:45 and ended at 20:48. It used the protected studio credential assigned only to Min and Aye. The archive has a single entrance.' },
    { id: 'card', name: 'Thura’s ID card', category: 'Physical evidence', kind: 'Recovered beside the cabinet', body: 'Thura’s employee ID was found beside the empty recording cabinet, clipped face-up to an inspection tag. The ID is distinct from the credential used to open the archive.' },
    { id: 'photo', name: '20:40 cabinet photograph', category: 'Physical evidence', kind: 'Timestamped audit photograph', stamp: '20:40', body: 'The photograph shows the recording in its bay. The floor beside the cabinet, where the ID was later recovered, is clear.' },
    { id: 'transcript', name: 'Backup recording transcript', category: 'Documents', kind: 'Verified transcription', body: 'The missing recording documented Min changing the station’s listener contest results. The backup transcript preserves the exchange.' },
    { id: 'min-live', name: 'Min’s live-broadcast claim', category: 'Statements', kind: 'Interview', body: 'I was presenting live from 20:40 to 20:50. I stayed in the presenter’s booth.' },
    { id: 'min-followup', name: 'Min’s playback follow-up', category: 'Statements', kind: 'Interview', body: 'I can see the automation entry. I still say I was in the booth.' },
    { id: 'aye-desk', name: 'Aye’s desk account', category: 'Statements', kind: 'Interview', body: 'I was at the mixing desk with Thura while the show went out.' },
    { id: 'aye-credential', name: 'Aye’s credential follow-up', category: 'Statements', kind: 'Interview', body: 'Min and I are the only ones assigned that credential type. The ordinary staff ID cards are separate.' },
    { id: 'thura-desk', name: 'Thura’s desk account', category: 'Statements', kind: 'Interview', body: 'I stayed at the mixing desk with Aye. I noticed my ID was missing after the show.' },
    { id: 'thura-id', name: 'Thura’s ID follow-up', category: 'Statements', kind: 'Interview', body: 'That is my employee ID. It cannot open the recording archive.' },
    { id: 'su-left', name: 'Su’s departure account', category: 'Statements', kind: 'Interview', body: 'I signed out and left through the lobby at 20:41.' },
    { id: 'su-return', name: 'Su’s departure follow-up', category: 'Statements', kind: 'Interview', body: 'I came back later, after the station called me in to give this statement.' },
  ],
  timeline: {
    window: { start: '20:40', end: '20:50' },
    events: [
      { id: 'audit', label: 'Recording confirmed present', start: '20:40', evidence: 'sensor' },
      { id: 'photo', label: 'Cabinet floor photographed', start: '20:40', evidence: 'photo' },
      { id: 'claim', label: 'Min claims live presentation', start: '20:40', end: '20:50', evidence: 'min-live' },
      { id: 'automatic', label: 'Automatic playback', start: '20:40', end: '20:50', evidence: 'playback' },
      { id: 'departure', label: 'Su leaves the lobby', start: '20:41', evidence: 'departure' },
      { id: 'desk', label: 'Aye and Thura on studio CCTV', start: '20:43', end: '20:49', evidence: 'studio-cctv' },
      { id: 'visit', label: 'Only archive visit', start: '20:45', end: '20:48', evidence: 'access' },
      { id: 'removal', label: 'Recording removed', start: '20:46', evidence: 'sensor' },
    ],
  },
  findings: [
    { id: 'alibi', label: 'What makes the broadcast alibi false?', options: [
      { id: 'scheduled-live', label: 'The public schedule proves a live session.' },
      { id: 'automatic', label: 'Automation aired a recording made earlier.' },
      { id: 'clock', label: 'The removal sensor used a different clock.' },
    ] },
    { id: 'plant', label: 'How did the ID card become evidence?', options: [
      { id: 'credential', label: 'The card opened the archive door.' },
      { id: 'audit', label: 'The card was already there at the audit.' },
      { id: 'planted', label: 'The only archive visitor left the card after the audit.' },
    ] },
    { id: 'motive', label: 'What was the motive?', options: [
      { id: 'contest', label: 'Conceal changes to the listener contest results.' },
      { id: 'schedule', label: 'Correct the public programme schedule.' },
      { id: 'guest', label: 'Remove a routine guest sign-out record.' },
    ] },
  ],
  hints: [
    'Start with a fixed event. Compare the inventory sensor with the actual broadcast history.',
    'Compare who could open the archive with who had a verified location during the only visit.',
    'Read the audit photograph and the recovered object together. Then ask what the missing recording contained.',
  ],
  solution: {
    suspect: 'min', time: '20:46',
    support: ['sensor', 'playback', 'studio-cctv', 'departure', 'access', 'card', 'photo', 'transcript', 'min-live'],
    findings: { alibi: 'automatic', plant: 'planted', motive: 'contest' },
    verdict: 'Your reconstruction accounts for the recording, the broadcast, and the recovered card. The station has accepted your case file.',
  },
};
