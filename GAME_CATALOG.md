# Room Zero catalog

## Playable content

Escape IDs and prerequisites live in [features/escape/registry.ts](src/features/escape/registry.ts). The directory column is relative to `src/features/escape/levels/`.

| Save ID | Level | Directory | Mechanics |
| --- | --- | --- | --- |
| `1` | The Locked Study | `level-01` | Key, drawer, visual clues, keypad |
| `2` | The Forgotten Archive | `level-02` | Fuse, evidence, ordered symbols |
| `3` | The Secret Laboratory | `level-03` | Rotatable circuit, journal, logic code, exit key |
| `4` | The Mirror Chamber | `level-04` | Mirror angles and inscriptions, shadows, two-room compass |

Case IDs and prerequisites live in [features/detective/registry.ts](src/features/detective/registry.ts). Case content lives under `src/features/detective/cases/`.

| Save ID | Case | Directory | Mechanics |
| --- | --- | --- | --- |
| `missing-diamond` | The Missing Diamond | `case-01` | Gallery evidence, interviews, visit timeline, accusation |
| `silent-broadcast` | The Silent Broadcast | `case-02` | Two rooms, animated suspects, follow-up interviews, evidence categories, timeline and findings |

## Reusable modules

| Capability | Entry point under `src/` |
| --- | --- |
| Escape definitions and prerequisites | `features/escape/schema.ts` and `features/escape/registry.ts` |
| Keypad, symbol order, circuit rotation and research journal | Keypad in `features/escape/Game.tsx`, other puzzles and journal in `features/escape/puzzles/` |
| Case, room, evidence, interview, timeline and solution schemas | `features/detective/schema.ts` |
| Shared Escape level and Detective case selection cards | `shared/ui/SelectionCard.tsx`, `shared/theme/menu.css` |
| Corridor of Doors main menu and entry animation | `engine/scene/menu/MenuScene.tsx`, `engine/scene/menu/corridor.ts`, `layouts/MenuLayout.tsx` |
| Evidence Board, interviews, timeline and accusation | `features/detective/investigation/` |
| Common scene, lights, targets, quality and disposal | `engine/scene/SceneViewport.tsx`, `roomGeometry.ts`, `rendering.ts` |
| Orbit movement, focus, raycasting and fallback controls | `engine/camera/orbit.ts`, `engine/interaction/SceneObject.ts`, viewport and `shared/ui/InteractionPrompt.tsx` |
| Classic and Immersive, toolbar, fullscreen, inventory, dialogs and sheets | `layouts/GameLayout.tsx`, `shared/ui/`, `shared/hooks/useFullscreen.ts`, `shared/theme/gameplay.css` |
| Procedural entry sound, room ambience, and object/UI cues | `engine/audio/` and `shared/hooks/useEntrySound.ts` |
| Versioned attempts, settings, language | `storage/` and `i18n/index.ts` |

Scene targets use the same IDs as the content objects. Menu room cards use images under `public/rooms/` or live procedural previews. Current audio, meshes and room textures are synthesized in code.
