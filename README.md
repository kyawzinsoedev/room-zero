# Room Escape

A frontend-only puzzle game with Escape Room and Detective modes built with React, TypeScript, Vite, and Three.js. The main menu renders the study live in 3D. Level cards use previews captured from the game.

## Run locally

Use Node.js 22.12+ or 24 LTS.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. For a production build:

```sh
npm run build
npm run preview
```

## Detective Mode

From the main menu choose **Game Modes → Detective → Open case**. In **The Missing Diamond**, inspect the museum’s records, interview the suspects, and compare collected material in the Evidence Board. Reconstruct the removal time and submit a suspect, time, and supporting evidence.

Completing the museum case unlocks **Case 02: The Silent Broadcast**. Open it from **Case Selection**. Inspect the studio records, use the labeled door to reach the archive, and interview the four people in their rooms or from the interview list. Related evidence unlocks follow-up questions. Compare statements with verified events on the timeline, then submit a theft time, three findings, and supporting records. The evidence is readable with sound muted.

Detective progress is stored separately from room progress, with shared graphics, camera, and sound settings. **Continue** uses the most recently played mode with a saved attempt or completion. Case 02 restores the active room, evidence, interview records, accusation draft, and hint progress. Replaying a case keeps its completed status. **Reset Detective progress** and the Escape Room reset each require confirmation and affect their own mode.

## Escape Room

- **New Game** starts Level 1. If an attempt exists, confirm before clearing ongoing attempts. Already completed rooms stay unlocked.
- **Continue** resumes a saved attempt. If you have completed a room and have no ongoing attempt, it opens the next available room. **Select Level** shows difficulty, completion status, and lock requirements.
- In **The Locked Study**, find the key, open the drawer, and use the room clues at the keypad. Escaping unlocks **The Forgotten Archive**.
- In the archive, find and install the fuse. Inspect the desk, shelves, and storage cabinets, then review the records in Inventory to order the symbols at the powered exit. Escaping unlocks **The Secret Laboratory**.
- In the laboratory, connect all sixteen circuit tiles to power the vault keypad. Inspect the five trials, compare them in the Clue journal, open the vault, take the key, and unlock the exit. The final hint is an explicit reveal.
- Escaping the laboratory unlocks **The Mirror Chamber**. Compare the lamp survey and viewing marks to align the three mirrors. Record their inscriptions in Inventory, arrange the signs at the frieze, then align the three cast shadows with the wall targets. Once the hidden doorway opens, use the medallions and compass records from both rooms to unlock the final door. **Continue** restores your active room, collected evidence, and unfinished arrangements.
- Drag or swipe to look. Click or tap an object or its marker to inspect it. Focus the room to use the arrow keys and + or −, or scroll over the room to zoom. Tab to controls and use Enter or Space to activate them.
- **Pause** (or Escape during play) stops the timer. Use it to resume, change settings, restart, select a room, or return to the main menu. Returning to the menu preserves the attempt.
- Progress, collected items and clues, current timer, revealed hints, and unfinished panel entries and circuit rotations are stored locally. **Reset Progress** clears saved attempts and completed rooms after confirmation. It keeps your settings.

## Settings

Sound volume and mute control all effects and room ambience, and the preferences are saved locally. The game synthesizes its clicks, puzzle sounds, and room-specific ambient tones with Web Audio after the first interaction. Ambience fades out on pause, victory, muting, or leaving a room, and stops when the browser tab is hidden. Change graphics quality to adjust internal render resolution, shadow maps, and the menu’s dust and frame-rate budget. The camera sensitivity slider affects drag, swipe, arrow keys, and zoom. Hints can be hidden, and the interface and puzzle text can be switched between English and Myanmar. **Restore Defaults** only resets your settings.

The live backdrop respects the system’s reduced-motion setting and pauses in hidden tabs. Room gameplay is rendered on demand with brief animations for moving room elements. Medium and High render a live reflection in the silver mirror. Low uses reflective shading. All quality settings provide the same optical diagram, readable inscriptions, and silhouette comparison. If WebGL is unavailable, the text-based object markers remain playable.

## Test

Install Google Chrome and run:

```sh
npm test -- --workers=1
```

Playwright starts Vite and covers all four escape rooms and both detective cases on desktop and mobile Chrome profiles, including the main menu, migration of completed rooms, invalid-data fallback, settings, pause, refresh, save restoration, wrong answers, victory, and restart. Laboratory checks enumerate the circuit and code solutions. Mirror Chamber checks enumerate mirror bearings, shadow rotations, and both sign arrangements. The station tests verify a unique accusation and cover doors, interviews, follow-up questions, timeline, hints, and replay. The audio tests use the real Web Audio graph to check gesture initialization, persisted volume and mute, puzzle cues, and non-overlapping room ambience.

## Add a room or case

- Define puzzles, items, objects, goals, and hints with the types in `src/level.ts`.
- Build the scene with `RoomBuilder` and the shared geometry helpers. Keep scene target IDs in sync with puzzle objects.
- Register the room and its prerequisites in `src/levels.ts`, add a room preview, and translate user-facing strings in `src/i18n.ts`.




- Define a case in src/detective/case.ts’s data format and register it in src/detective/cases.ts. Detective cases use the shared room renderer, inventory, and settings with their own evidence, timeline, and accusation state.

