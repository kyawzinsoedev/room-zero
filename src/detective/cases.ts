import { makeMuseum } from './museumScene';
import { silentBroadcast } from './silentBroadcast';
import type { CaseFile } from './case';

export const missingDiamond: CaseFile = {
  id: 'missing-diamond',
  number: 1,
  title: 'The Missing Diamond',
  location: 'Museum gallery',
  summary: 'A jewel has vanished from a sealed gallery. Reconcile the clock, the access records, and three accounts of the evening.',
  opening: 'The museum’s diamond is gone. The display logged the moment it was removed, but its clock may be wrong. The gallery had controlled access all evening. Inspect the records and interview the three employees before making an accusation.',
  ambience: 'museum',
  buildRoom: makeMuseum,
  objects: [
    { id: 'display', name: 'Empty display', label: 'Display', description: 'The velvet mount is empty. The display sensor logged the moment the diamond was lifted.' },
    { id: 'clock', name: 'Display clock', label: 'Display clock', description: 'The clock has preserved the removal event.', evidence: 'clock' },
    { id: 'calibration', name: 'Maintenance console', label: 'Calibration', description: 'The technician saved a clock comparison before the gallery closed.', evidence: 'calibration' },
    { id: 'access', name: 'Security terminal', label: 'Access records', description: 'The terminal holds the authenticated gallery records.', evidence: 'access' },
    { id: 'roster', name: 'Staff desk', label: 'Staff roster', description: 'A verified badge roster is clipped to the desk.', evidence: 'roster' },
  ],
  evidence: [
    { id: 'clock', name: 'Removal log', kind: 'Display sensor', stamp: '21:16', body: 'The display clock recorded the diamond’s removal at 21:16.' },
    { id: 'calibration', name: 'Clock calibration', kind: 'Maintenance record', stamp: '+4 min', body: 'The display clock is four minutes fast. The access records use the verified time.' },
    { id: 'access', name: 'Gallery access log', kind: 'Authenticated record', body: 'Only one person can be inside at a time. There is no other entrance.' },
    { id: 'roster', name: 'Employee roster', kind: 'Verified credentials', stamp: 'A12 · B17 · C23', body: 'A12 belongs to Aye. B17 belongs to Htet. C23 belongs to Thiri.' },
    { id: 'aye-statement', name: 'Aye’s statement', kind: 'Interview', body: 'I went through the gallery earlier to check a display label.' },
    { id: 'htet-statement', name: 'Htet’s statement', kind: 'Interview', body: 'I did not enter the gallery after 21:00.' },
    { id: 'thiri-statement', name: 'Thiri’s statement', kind: 'Interview', body: 'I checked the gallery later in the evening.' },
  ],
  suspects: [
    { id: 'aye', name: 'Aye', role: 'Exhibit curator', evidence: 'aye-statement' },
    { id: 'htet', name: 'Htet', role: 'Gallery attendant', evidence: 'htet-statement' },
    { id: 'thiri', name: 'Thiri', role: 'Collections assistant', evidence: 'thiri-statement' },
  ],
  timeline: {
    record: 'access',
    visits: [
      { badge: 'A12', start: '21:04', end: '21:09' },
      { badge: 'B17', start: '21:10', end: '21:16' },
      { badge: 'C23', start: '21:17', end: '21:19' },
    ],
  },
  solution: {
    suspect: 'htet', time: '21:12',
    support: ['clock', 'calibration', 'access', 'roster', 'htet-statement'],
    verdict: 'The corrected removal time falls inside a single authenticated visit. The badge roster identifies its holder, and the log contradicts the interview.',
  },
};

export const cases: readonly CaseFile[] = [missingDiamond, silentBroadcast];

