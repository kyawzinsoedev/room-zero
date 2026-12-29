# Repository guide

Room Zero is a frontend React, TypeScript and Three.js game. Start with [GAME_CATALOG.md](GAME_CATALOG.md), then read only the registry, content, and tests relevant to your change. Read [ARCHITECTURE.md](ARCHITECTURE.md) for cross-cutting work.

- Preserve existing puzzle solutions, object and evidence IDs, localStorage keys, unlock rules, accessibility, and menu behavior unless the task explicitly changes them.
- Create content in the relevant level or case directory and register it once. Extend shared systems only for behavior used across content.
- Keep the renderer independent of level and case definitions. Dispose of Three.js resources and respect graphics, reduced motion, and sound preferences.
- Use frontend-only storage and original or authorized assets. Avoid unnecessary dependencies.
- Run targeted Playwright coverage during a change and `npm run build` before review. Check both modes for changes to shared gameplay or storage. Update the catalog when a reusable feature or content path changes.
