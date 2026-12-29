# Architecture

```text
src/
  app/                     React entry, routing and save coordination
  layouts/                 MenuLayout and shared GameLayout
  engine/{scene,camera,interaction,audio}/
  shared/{ui,hooks,theme}/
  features/
    escape/{levels,puzzles}/
    detective/{cases,investigation}/
  storage/
  i18n/
public/rooms/              Existing room card captures
tests/                     Desktop and mobile Playwright projects
```

Each feature owns a schema and registry. Each level or case owns its configuration and room builders. Feature code calls engine and shared UI modules. Engine modules accept room builders, scene object descriptors and quality values without importing playable content. The menu supplies its existing preview builders. Gameplay screens are lazy-loaded. Registries remain available synchronously for menu metadata and save validation.

The main menu uses the standalone Corridor of Doors scene. Navigation starts its short transition after a valid launch or confirmation, then hands off to gameplay. Room and case card previews are separate from the corridor.

The app owns navigation, settings and the latest saved snapshots. The mode screen owns its current attempt and active dialog. `GameLayout` renders a stable scene slot, mode toolbar actions and panel content. View, panel and fullscreen changes resize the existing viewport. Camera, drag and raycast state live with that viewport. A room transition still selects the target room's builder.

Storage remains local and version 1. `room-escape-save` holds numeric level IDs, completions and attempts. `room-escape-detective` holds case IDs, completions and evidence/accusation drafts. `room-escape-last-mode` selects the preferred mode for Continue. `room-escape-settings` adds `view` and `markers`, defaulting to Classic and visible markers. Legacy `room-escape-completions` is still read. Source file moves require no changes to saved IDs. Audio is synthesized after a trusted gesture. The entry cue is scoped to a started attempt, with shared mix and ambience scheduling.

## Add content

Create one content directory and register it in the corresponding `registry.ts`. Keep scene target IDs, evidence IDs and progression IDs stable. Add translations and a targeted puzzle test. These examples use existing meshes and show the minimum wiring. They are documentation only.

An Escape registration entry, using the existing study door mesh as the marked practice exit:

```ts
// src/features/escape/levels/level-05/level.ts
import type { RoomLevel } from '../../registry';
import { makeStudy } from '../level-01/studyScene';

export const practiceExit: RoomLevel = {
  level: {
    number: 5, name: 'Practice Exit', intro: 'Find the marked exit.',
    opening: 'Inspect the door to leave.', victory: 'You found the exit.',
    restartTitle: 'Restart this room?', items: [],
    objects: [{ id: 'exit', name: 'Exit', description: 'The door is open.',
      option: { label: 'Leave', complete: true } }],
    goals: [{ id: 'escape', label: 'Leave', requires: ['escape'], hint: 'Inspect the door.' }],
  },
  buildRoom: makeStudy, preview: 'study.jpg', difficulty: 'Easy',
  ambience: 'study', unlockAfter: 4,
};
```

A Detective registration entry, using the museum display as the evidence target:

```ts
// src/features/detective/cases/case-03/case.ts
import type { CaseFile } from '../../schema';
import { makeMuseum } from '../case-01/museumScene';

export const practiceLog: CaseFile = {
  id: 'practice-log', number: 3, title: 'Practice Log', location: 'Museum',
  summary: 'Verify a removal.', opening: 'Read the display record.',
  buildRoom: makeMuseum, ambience: 'museum', unlockAfter: 'silent-broadcast',
  objects: [{ id: 'display', name: 'Display record', description: 'A signed record.', evidence: 'log' }],
  evidence: [{ id: 'log', name: 'Display record', kind: 'Record', body: 'Lin removed the item at 21:12.' }],
  suspects: [{ id: 'lin', name: 'Lin', role: 'Curator' }],
  timeline: { window: { start: '21:00', end: '21:30' },
    events: [{ id: 'removal', label: 'Removal', start: '21:12', evidence: 'log' }] },
  solution: { suspect: 'lin', time: '21:12', support: ['log'], verdict: 'The record confirms the removal.' },
};
```
