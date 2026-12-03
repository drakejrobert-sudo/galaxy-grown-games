# Boarding Party Pilot in Three.js

Choose **3D cockpit (experimental)** in Boarding Party / Pilot. **Classic (Phaser)** is selected by default. After a standalone run, choose **Same course in Classic** or **Same course in 3D** to reuse that course's seed and check. **Retry** generates a new field. The renderer does not affect the GM report, rating, Room assignment, or campaign outcome.

## Architecture

| Module | Responsibility |
| --- | --- |
| `src/game/rules.ts` | Original Pilot course, collision, check bands, Natural 1, hull, score, report, and shared simulation frame steps |
| `src/game/input.ts` and `src/main.ts` | Shared keyboard and drag steering, pause, setup, HUD, Room and result handling |
| `src/game/three/viewport.ts` | WebGL 2 renderer, fitted canvas, adaptive pixel ratio, resize observer, resource ownership and disposal |
| `src/game/three/boarding-pilot.ts` | Pilot frame scheduling, rendering, and delivery of state and interruptions to Flight Deck |
| `src/game/three/pilot-scene.ts` and `pilot-cockpit.ts` | Perspective camera, original procedural canopy, gates, debris, stars and event effects |

Data flows from the simulation to each view. The 3D scene puts a gate at a depth of `(gate.time - elapsed) × forward speed`, converts screen-down Y to world-up Y, and uses a camera setback so the gate stays visible through the scoring plane. The gate opening follows the simulation radius. The caution outline marks nearby debris on the player's current line. Collisions use the same swept rules, regardless of graphics quality. The room launch verifies 3D rendering before it starts the server-side run. Failed startup or lost WebGL returns the player to setup with Classic selected and their check preserved.

The Flight Deck has a game-specific dynamic import for each renderer. The 3D world reuses low-poly geometry and materials and uses simple lighting, a single star draw call and small effect pools. Render resolution caps at 1.5× device pixels and steps down after sustained slow frames, to a minimum cap of 0.85×. A 3D session owns its canvas, frame loop, resources and observers. Ending or leaving the run detaches the canvas and releases the WebGL context. The Phaser canvas is retired when switching an existing Flight Deck session to Three.js.

## Verification

Run `npm test`, `npm run build -- --outDir dist/pages`, and `npm run build:sites -- --outDir dist/sites`. Verify the production routes at both base paths and launch 3D on each. The asset checker covers entry references, so launching the game is needed to check lazy chunk URLs.

For comparison, use the same seed, check total, effective control inputs, viewport and sample duration. Record initial and lazy network requests, bundle sizes and frame intervals separately. Treat desktop Chromium and emulated touch as engineering checks. Sustained iPhone and iPad Safari performance must be measured on those devices.

## Owner playtest

1. On iPhone Safari, open Boarding Party / Pilot, choose **3D cockpit**, enter a valid check, and launch. Try touch drag in portrait and landscape and verify Pause is reachable.
2. Clear a teal ring, deliberately miss another, then dodge the incoming attack. Check the amber debris warning, a bonus or repair detour, and hull loss feedback.
3. Pause, switch apps, and resume explicitly. Complete or fail a run and copy the report. Try **Retry** and **Same course in Classic**.
4. Record the Sites version, device and OS, control behavior, readability and slowdowns. Repeat the same pass on iPad Safari after the iPhone pass.

## Follow-up candidates

Asteroid Field Pilot is the closest next experiment. It can reuse the camera, starfield and debris visuals and needs its own adaptation for its existing course. Space Battle Pilot and a first-person Gunner need more work on spatial cues, aiming and balance validation. The Galaxy Map, planetary exploration, 3D tanks, racing and social spaces warrant separate prototypes.

Keep future work small by reusing the lifecycle, rules and playtest flow. Add geometry only as a scene needs it. Start related renderer work from the [galaxy-3d-development skill](../.agents/skills/galaxy-3d-development/SKILL.md).
