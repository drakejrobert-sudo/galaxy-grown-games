# Starlight Reef engineering playtest

Implementation 2dca55e based on GitHub main efdaafd. [Engineering #154](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/154) · [Owner playtest #155](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/155)

## Reproduce

Use Node 22.12+ and npm ci. Run npm test, npm run build, then the Pages and Sites commands from the check workflow. Serve dist/pages at /galaxy-grown-games/ and dist/sites at /. Use separate browser contexts.

```sh
BASE_URL=http://127.0.0.1:5194/galaxy-grown-games/ CHROME_CHANNEL=chrome node scripts/browser-galactiquarium-check.cjs
```

PLAYWRIGHT_MODULE can point at an installed Playwright module. QA_OUTPUT selects the screenshot directory. FULL_RUN=1 adds a real-time mouse playthrough using visible markers and buttons. The script intercepts the existing missing favicon and checks console errors during normal gameplay. The intentional WebGL failure has a separate context.

## Evidence

- Node 22.19.0 passed 457 tests including ten new aquarium tests. TypeScript, Vite, both base-path asset checks and the packaged Sites Worker checks passed. The large lazy chunks still trigger Vite size advisories.
- Chrome 158 on macOS exercised desktop 1180×800 and emulated touch 320×568, 390×844, 844×390 and 568×320. Checks include the Games link, lazy startup, one pellet per tap, keyboard cursor and Space, pause, blur, rotation, restart, overspending defeat, replay, forced context loss and recovery, return to Games and reentry. Disabling WebGL 2 offers retry and exit. A separate restart probe confirmed release of the old WebGL context.
- A real-time Pages mouse run reached Nova activation in 6m 37s with four adults and 2,720 credits collected. It fed near visible meal cues, bought two fish and enhanced food, picked up stars and installed all three parts without editing state. This used the initial HUD before text and layout refinements. Rules were unchanged. A separate final Sites-client run bought a third baby and lost through neglect at 51 seconds. The starting babies are already hungry. Human completion time remains open.
- The existing browser polish check passed map and eight station flows. The Flight Deck layout check passed all twelve stations at five sizes including Boarding Party Pilot. These are browser checks, not device acceptance.

## Performance

The Sites game view was 15.49 kB minified / 7.14 kB gzip. Starting the tank added a 4.47 / 2.22 kB runtime and the shared 564.44 / 140.07 kB Three.js viewport. No Phaser launch is required.

Apple M5, Chrome 158 with Metal, initial two-fish scene, 360 animation intervals per viewport. Desktop 1180×800 median 16.7 ms, p95 16.8 ms. Resized 390×844 median 16.7 ms, p95 16.7 ms. Both measured 36 median WebGL draws per frame. These short samples do not establish sustained frame time in a full aquarium or on mobile Safari.

## Owner checks

Record revision, hardware, OS, orientation and controls in #155. Time first adult and first win without assistance. Try missing stars and overspending. Check the pale-green and drooping-fin urgency cue, upgrade value and whether raising four adults feels rewarding. Rotate while playing, switch apps and resume. Assess a crowded tank on iPhone and iPad Safari. Keep balance provisional until these runs.

## Starlight Reef polish follow-up

Local only, following the original v33 preview. No publication requested.

- In Chrome, open Home → Games → Galactiquarium. With seed 4321, place a pellet across the tank from the first fish at six seconds. Sampling the rendered pose over two reversals, the largest one-step fan rotation change fell from 1.076 to 0.115 radians and body yaw from 0.697 to 0.133 radians. A fixed-step test repeats a reversal late in a run.
- The 459-test suite, TypeScript, Pages and Sites builds, assets and Worker checks passed. The browser check observes the live music loop, one drop tone, two bite tones and mute/pause/resume. A Web Audio capture on emulated touch recorded the plop with the pellet visible, then the two ascending notes 75 ms apart when the pellet disappeared and the heart appeared. Device output and subjective mix remain owner checks.
- Using ordinary mouse controls with an accelerated animation clock on the local Sites build, raise four adults and buy all three parts. Screenshots show the dome, powered side rails and finished egg with a constellation. The victory photo stays visible after WebGL teardown. The accelerated run measures behavior, not human pacing.
- On physical iPhone/iPad Safari, check repeated reversals, loop comfort over several minutes, drop versus bite, mute, app switching and visibility of each component in both orientations.

## Phase 2A · Defend the Reef · December 13, 2026

Based on main 5f713a7. Run the checks above and `node scripts/browser-reef-defense.cjs` with the same environment on each base path. FULL_RUN selects Peaceful for the long baseline. The defense check accelerates frame timestamps and uses rendered cues to feed, collect and defend. It never sets aquarium state.

- Node 22.19.0 passed 466 tests. Both production builds, both entry checks and the Worker verification passed using a clean source copy without untracked Finder metadata. The Sites aquarium view is 24.88 kB (10.92 kB gzip). The shared lazy viewport remains 564.44 kB (141.12 kB gzip), above the default chunk advisory.
- Chrome 158 passed navigation, lazy loading, feeding, mute, pause, rotation, retry, WebGL recovery and unavailable fallback at desktop 1180×800 and emulated touch 320×568, 390×844, 844×390 and 568×320 on both builds.
- The accelerated check passed at 1180×800, 390×844 and 568×320 on both builds. It covered the warning, free miss, disabled shop, successful mouse hold or touch taps, two loop durations, mute and pause during combat, battle loop ending, sickness and last-school farewell. A separate five-second real-time Peaceful sample on the Sites build at emulated 390×844 recorded 301 frame callbacks, median and p95 16.7 ms. This is a short desktop sample.
- Physical iPhone and iPad Safari, sustained pacing, human listening, actual reaction time, a full real-time playthrough and balance remain open in #155 and #156. Compare Peaceful with invasions. Check Silent Mode on and off on a fresh visit, then Mute, Unmute, pause and resume. Check the transition from Window Seat to Riptide and back on defeat of the Snapper and on retreat.

### Phase 2A polish on top of v35 (local only)

- Removed the overhead hunger dots. The urgent green tint, drooping fins and hunger timings are unchanged. Feed by watching the fish or dropping a pellet within the tank; the browser checks no longer rely on a marker to find a feeding point.
- Plasma feedback is centered on the aim point, with a short cyan miss and a warmer hit ring. Tap, held fire, the shared cooldown, free misses and invasion behavior are unchanged.
- Riptide retains its 144 BPM loop and adds a stronger kick, snare and hats, a gated bass riff and a sharper lead. The warning gives synthesis a head start. The calm track still returns after combat.
- Owner check: compare the pre-fight and combat mix on iPhone Safari (including Mute, Unmute and Silent Mode), and check shot readability in both orientations. Snapper animation and contact-based pursuit are separate refinements and are not included here.


### Snapper pursuit and Void Rush

- The five-second invasion warning remains. Follow the Snapper’s open jaws rather than a prey marker or timer. Let one lunge land, then try saving the fish. Compare a missed lunge, the jaw recoil, and clearing the threat before contact. Check readability at phone size.
- Void Rush uses the first eight bars of the approved original listening draft, exported from the source recording at 166 BPM. The game preloads it during the warning, starts it when the Snapper enters, and returns to Window Seat on defeat or retreat. Check the transition, mute and Silent Mode on physical iPhone Safari; simulated touch checks do not cover its speaker.
- A synthetic 80-seed, two-fish test with no defensive fire put first contact 2.37–7.53 seconds after arrival (median about 3.7 seconds). This measures the simulation only; reaction time and fairness are still owner playtest checks.

## Void Barracuda and laser upgrades · #157 and #158

Combined branch from de5aef0. The PR records the tested commit and hosted release. Prices and payouts are provisional.

- Node 22.19 passed 494 tests, including 44 aquarium rules tests. The clean Pages and Sites builds passed the base-path checks and the Worker check. Build from tracked files to exclude Finder metadata.
- Chromium 147 passed the Pages layout, lifecycle, audio graph and WebGL fallback checks at desktop 1180×800 and emulated touch 320×568, 390×844, 844×390 and 568×320. The accelerated Sites invasion checks passed for both aquariums at 390×844, 1180×800 and 568×320 during development.
- A local fixture supplied credits and advanced hunger. Touch purchases upgraded both lasers and added a Barracuda. A Guppy bought during the warning diverted the hunter, both original fish survived, and the upgraded plasma effect appeared. Checked 390×844, 1180×800 and 568×320. These checks do not measure human reaction time.
- The Sites view was 40.48 kB minified and 16.57 kB gzip. The aquarium runtime was 19.95 kB and 8.73 kB. On desktop Chromium emulating 390×844, 120 frame intervals in a fresh two-fish tank had a median of 8.3 ms and a 95th percentile of 9.6 ms. This sample does not cover a full tank or physical devices.

### Income comparison

A 180-second simulation used seed 157, Peaceful mode, two adult Guppies and 3,000 starting credits. Every quarter second it collected drops, fed hungry Guppies when the tank had no pellet, and bought up to one replacement Guppy to keep one spare per active hunter. The time columns measure available cash against the two laser thresholds, without spending it. This checks a managed midgame tank, not a fresh run.

| Barracudas | Meals | Time to 500 | Time to 2,000 | Ending credits |
| --- | --- | --- | --- | --- |
| 0 | 0 | 0 s | 0 s | 3,500 |
| 1 | 5 | 0 s | 9.25 s | 3,325 |
| 3 | 15 | 20 s | 117.75 s | 3,005 |

### Owner playtest

On iPhone and iPad Safari, check the shop in both orientations. Buy a hunter, watch the pink drops, divert a chase during the two-second warning and try two hunters with no Guppies or Idols. Compare the time to afford both upgrades against buying the next part. Test held fire against both enemies, pause, restart and check Peaceful mode. Record reaction time, readability and sound with Silent Mode on and off.

### Barracuda charge refinement after v51

Watch the eyes, body and tail without a timer, prey brackets or hunting message. Check that the two beats read on a phone, the initial lunge follows a straight line and a Guppy bought mid-strike still diverts the hunter. The two-second warning remains.

Chromium 147 with a local credit and hunger fixture verified the unmarked hunt and touch redirect after launch at 390×844, 1180×800 and 568×320. A 60 Hz pose check observed two full tail strokes followed by a tucked glide. Repeating the managed tank simulation above gave 3,500, 3,305 and 3,005 credits with zero, one and three hunters. Physical Safari and owner feedback remain pending.
