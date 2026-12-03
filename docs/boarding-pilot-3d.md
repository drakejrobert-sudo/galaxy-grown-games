# Boarding Party Pilot in Three.js

**3D cockpit** is selected by default in Boarding Party / Pilot, including assigned Room launches. Choose **Classic (Phaser)** from the same menu for comparison or fallback. After a standalone run, choose **Same course in Classic** or **Same course in 3D** to reuse that course's seed and check. **Retry** generates a new field. The renderer does not affect the GM report, rating, Room assignment, or campaign outcome.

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

## Engineering evidence

Checked implementation `7c77fcc` against baseline `0ad70b7`. The unit suite passed 447 tests. An existing attack-only test now clears randomized debris from its fixture so debris cannot consume collision grace before the missile or probe arrives. TypeScript, both Vite production targets, and the Sites Worker package checks passed. The portable skill passed the skill validator. The two npm audit findings for existing build tooling appeared in both the baseline and prototype.

- Desktop Chrome 158 on an Apple M5 ran both views at 1000 × 950 using the same seed and scripted pointer steering through the live input handlers. Both cleared 15/15 rings with 3/3 hull, scored 1,500 points, and produced identical copied GM reports. The browser also exercised keyboard steering, pause/resume, blur, retry, comparison and engine switches.
- Emulated 390 × 844 touch and 844 × 390 landscape launched and played on both the Pages artifact and local Sites Worker. The desktop regression checked all twelve Phaser stations at five viewport sizes. Games, Galaxy Map and Casino Coolio loaded after switching away. The regression harness suppressed the existing missing favicon request.
- Chrome forced WebGL context loss and confirmed that leaving releases the context and removes the Three.js canvas. Blocking the 3D chunk or WebGL 2 reached the Classic fallback. A fixture-backed Room player run produced one start and one submitted GM report. A renderer startup failure produced no Room start. The Room checks used synthetic data.

| Pages JavaScript phase | Baseline minified / gzip | Prototype minified / gzip |
| --- | ---: | ---: |
| Flight Deck setup | 94.39 / 30.17 kB | 96.95 / 31.08 kB |
| Additional Phaser launch | 1,272.44 / 351.03 kB | 1,272.38 / 351.00 kB |
| Additional 3D launch | — | 564.14 / 142.13 kB |

Network inspection confirmed that setup loads the shell only. Each renderer launch downloads its own engine. The Sites 3D chunk is also about 142.13 kB gzip. The packaged Sites Worker measured 2.31 MB gzip against the existing 3 MB check. Vite reports a large-chunk advisory for each deferred engine.

The 60-second desktop samples used the same 480 × 560 logical playfield. Both ran near 60 FPS. The 3D median was 16.7 ms and the 95th percentile was 16.7–16.8 ms, with about 62 WebGL draws per frame at the median. Classic measured 16.7 ms at the median and 16.7–16.8 ms at the 95th percentile. Neither sample had a frame interval above 33.4 ms. The sample measures desktop browser frame intervals. Safari frame pacing still needs a device measurement.

**Acceptance pending.** Public Sites publication requires separate approval. WebGL 2 failure returns the player to setup to start in Classic. The interrupted run does not carry its score across renderers. Physical iPhone and iPad Safari input, readability, and sustained frame pacing remain open. [Owner playtest issue #145](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/145)

## Owner playtest

1. On iPhone Safari, open Boarding Party / Pilot, choose **3D cockpit**, enter a valid check, and launch. Try touch drag in portrait and landscape and verify Pause is reachable.
2. Clear a teal ring, deliberately miss another, then dodge the incoming attack. Check the amber debris warning, a bonus or repair detour, and hull loss feedback.
3. Pause, switch apps, and resume explicitly. Complete or fail a run and copy the report. Try **Retry** and **Same course in Classic**.
4. Record the Sites version, device and OS, control behavior, readability and slowdowns. Repeat the same pass on iPad Safari after the iPhone pass.

## Follow-up candidates

Asteroid Field Pilot is the closest next experiment. It can reuse the camera, starfield and debris visuals and needs its own adaptation for its existing course. Space Battle Pilot and a first-person Gunner need more work on spatial cues, aiming and balance validation. The Galaxy Map, planetary exploration, 3D tanks, racing and social spaces warrant separate prototypes.

Keep future work small by reusing the lifecycle, rules and playtest flow. Add geometry only as a scene needs it. Start related renderer work from the [galaxy-3d-development skill](../.agents/skills/galaxy-3d-development/SKILL.md).
