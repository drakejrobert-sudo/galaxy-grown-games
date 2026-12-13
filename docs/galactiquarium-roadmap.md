# Galactiquarium delivery roadmap

[Roadmap #153](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/153) · [Game design](galactiquarium-game-design.md)

Build a free standalone aquarium where feeding leads to growth, collecting leads to strategic purchases, and each objective opens new ways to play. Protect the quiet intervals between bursts of activity. Keep the experience independent of Rooms, campaign knowledge and additional hosting.

## Milestones

Phase 1 is implemented for review. See the [engineering playtest](galactiquarium-playtest.md). Owner acceptance is pending in #155. Phases 2–5 remain future work. The starter aquarium already includes a single original music loop and feeding sounds.

| Phase | Work | Depends on | Acceptance |
| --- | --- | --- | --- |
| 1 | [Build the playable Starlight Reef aquarium](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/154) — Launch from Games, feed and grow two Star Guppies, collect credits, buy fish and enhanced food, and finish the Nova Incubator. Include pause, loss, retry, responsive original Three.js art and roadmap. | — | Test deterministic outcomes, lifecycle, mouse and emulated touch, lazy loading and both production builds. Record browser evidence and leave device acceptance separate. |
| 1 | [Playtest Starlight Reef on desktop and iPhone/iPad Safari](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/155) — Record the hosted revision, devices, orientation, time to first adult and victory, missed taps, clarity of hunger, and whether reinvestment feels rewarding. | #154 | Complete a win and a neglect loss. Check interruption, recovery and sustained frame pacing on physical devices. Record Drake’s verdict and follow-ups. |
| 2 | [Introduce alien invasions and aquarium defenses](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/156) — Give players warning and time to react to two distinct threats with direct laser controls and clear damage feedback. Preserve peaceful intervals. | #155 | Test warning timing, targeting, pause and simultaneous deaths. Verify first invasion is survivable on touch. |
| 2 | [Diversify species and currency](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/157) — Add distinct producers, tiered drops and a predator with clear dietary needs to encourage viable mixed tanks. | #155 | Test prey availability, starvation and income curves against the starter economy. |
| 2 | [Expand food and defense upgrades](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/158) — Offer food quality, pellet capacity and laser upgrades with visible tradeoffs. | #156, #157 | Test caps, prices, multiple upgrade paths and touch shop usability. |
| 3 | [Build level progression and versioned local saves](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/159) — Add level selection, objectives, difficulty changes, unlocks and notifications. Isolate local progress from campaign storage. | #158 | Test reload, migrations, corrupt or unavailable storage, and repeated completion on both origins. |
| 3 | [Add companion selection and passive abilities](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/160) — Choose up to three unlocked companions with complementary skills before play. | #159 | Test stacking limits, no duplicates, control groups without companions and viable alternative combinations. |
| 3 | [Introduce bosses, guided play and the creature encyclopedia](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/161) — Teach new species through play and telegraph boss encounters. Record discovered species in a browsable guide. | #159, #160 | Check first-run hints, replay, discovery persistence and fair boss warnings. |
| 4 | [Create planet-themed aquarium environments](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/162) — Introduce data-driven biome art and environment interactions using player-safe themes. | #161 | Verify readable hazards, species compatibility, mobile frame time and environment switching. |
| 4 | [Build survival, timed and seeded challenges](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/163) — Offer replayable goals with locally generated seeds and no external service. | #161 | Test identical seed replay, timer interruption and separation from campaign rewards. |
| 4 | [Create a permanent aquarium and sandbox](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/164) — Let players arrange decorations, collect creatures and earn achievements independently from challenge runs. | #162 | Test save upgrades, placement bounds, inventory recovery and sandbox isolation. |
| 5 | [Polish underwater lighting and creature reactions](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/165) — Enhance animated plants, fins, expression, caustics, particles and transitions while preserving contrast. | #162 | Compare matched scenes for readability and frame cost at different quality settings. |
| 5 | [Create original music and soundscapes](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/166) — Expand the starter score and feeding cues to environment-specific music, ambience and other events. Document provenance for every sound. | #162 | Check mute, interruption, cleanup, licensing and silent play. |
| 5 | [Expand accessibility and mobile graphics options](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/167) — Add reduced motion, scalable effects, contrast and accessible settings across modes. | #165, #166 | Verify keyboard, touch, reduced motion and sustained physical Safari performance across biomes. |

## Engineering gates

- Use the hash-routed Vite shell, scoped HTML controls and lazy Three.js runtime. Keep species, shop and level tuning outside seeded fixed-step rules. Render a planar simulation through an orthographic camera. Keep visual randomness independent. Extend definitions as mechanics ship.
- Compare deterministic traces including same-tick events, full wins and losses. Run the repository suite, TypeScript, both builds and asset checks. Exercise the live input path, retries, context loss and navigation at both base paths. Capture screenshots and separate desktop, emulated and physical evidence.
- Aim for 60 FPS with a usable 30 FPS floor on lower-powered phones. Limit pixel ratio to 1.5, reduce toward 0.85 under load, batch scenery, pool effects and cap populations. Measure frame intervals, transfer size and draw counts at matched loads. Keep HUD outside open water, support short landscape and 320px portrait, and verify Safari with physical devices.
- Ship checked GitHub heads to the existing Site between sessions. Record version and rollback point. Preserve Pages compatibility and Drake’s merge decision.

## Risks and decisions

- Early overspending can strand a tank. Test recovery with uncollected stars, babies, pending food and same-tick purchases. Compare careful and wasteful feeding before balancing new enemies.
- First decide whether growth is legible and four adults feel manageable. Tune prices and hunger using #155. Prototype one warned encounter before adding enemy mixes. Decide the final companion limit and stacking rules with comparative playtests.
- Keep Phase 1 ephemeral. In Phase 3 store a namespaced, versioned local record of unlocked content, completed levels and preferences using stable IDs. Validate on load, migrate sequentially, preserve unreadable or newer records and offer recovery. Handle quota denial with an explicit session-only mode. Sites and Pages use separate origins. Consider explicit export before introducing long-lived collections.
- Validate unlocks independently from sandbox play, and keep daily seeds local. Review environment proposals for originality, clarity and campaign safety. Track asset rights in the design record.
