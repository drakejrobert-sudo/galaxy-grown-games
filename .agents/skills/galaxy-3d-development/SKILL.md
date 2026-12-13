---
name: galaxy-3d-development
description: Build or review Three.js games including Galactiquarium and optional 3D renderers in Galaxy Grown Games. Use for real perspective, depth cues, or 3D spaces. Use galaxy-game-development for Phaser modes and galaxy-map-development for the existing schematic map.
---

# Galaxy Grown 3D development

Read [AGENTS.md](../../../AGENTS.md) first. Identify which game owns the simulation before choosing a renderer or test harness.

## Galactiquarium

- Read the [aquarium design](../../../docs/galactiquarium-game-design.md) and [playtest record](../../../docs/galactiquarium-playtest.md). Work under `src/galactiquarium/`. Keep tuning in definitions and deterministic gameplay in rules. Preserve the standalone lazy Three.js runtime and orthographic tank coordinates.
- Share immutable meshes and materials. Isolate per-fish tint, pose and visibility, and reset pooled models when the school changes. Check adjacent healthy and sick fish, removal, restart and WebGL recovery. Keep render-only farewells out of the living population.
- Follow [Galaxy playtest](../galaxy-playtest/SKILL.md) for the two aquarium checks and release evidence.

## Flight Deck

Read [AGENTS.md](../../../AGENTS.md) and the [3D architecture and playtest record](../../../docs/boarding-pilot-3d.md). Use Phaser for existing 2D stations or when depth would add little to play. Start 3D work from Boarding Party Pilot when a spatial view helps players make decisions.

- Keep simulation, collision dimensions, timers, difficulty and scoring in `src/game/rules.ts`. Map the simulation into scene coordinates. Use the existing input, Flight Deck HUD, pause, and reports. Keep camera positions and effects out of the rules.
- Put reusable WebGL setup, resize, quality, and cleanup in `src/game/three/viewport.ts`. Use `boarding-pilot.ts` as a reference for a small lifecycle adapter. Keep scene assets and animation in a separate view module. Add a dynamic import at the game entry point. Verify network requests before and after launch.
- Build with original low-poly procedural geometry first. Reuse materials and meshes, bound entity and particle counts, and add imported glTF assets only when a scene needs them. Keep render-only randomness separate from course generation so identical seeds and inputs can replay the rules.
- Use WebGL 2 with an accessible fallback. Start with low draw counts, capped pixel ratio, simple lighting and small effects. Check portrait and landscape, near-plane visibility, and touch mapping when the canvas resizes. Measure frame time on a fixed scene before adding fidelity.
- Each mounted game owns its animation callback, resize observer, listeners and GPU resources. On exit, result, switch or startup failure, stop scheduling frames, detach the canvas, dispose the owned resources and release the graphics context. Handle context loss without continuing a hidden simulation.
- Follow the [Galaxy playtest skill](../galaxy-playtest/SKILL.md). Test matching seeded runs, controls, interruption, retries, fallback, and multiple renderer switches. Run tests and both production builds. Confirm lazy chunks load at Sites `/` and Pages `/galaxy-grown-games/`. Record minified/gzip bytes, browser and viewport, frame time, and real device coverage separately. Follow the [release guide](../../../docs/chatgpt-sites-pilot.md) and the task's publication authorization.
