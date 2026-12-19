# galaxy-grown-games
A repository for hosting mini games for the galaxy grown campaign. 

## First playable slice

Asteroid Field / Pilot, Gunner, Bomber, and Life Support, Space Battle / Pilot, Gunner, Bomber, and Life Support, plus Boarding Party / Pilot, Gunner, Bomber, and Life Support, are implemented as **prototypes awaiting score calibration**. All twelve station combinations are now available. Players enter their GM-requested final skill-check total and a separate Natural 1 flag, play independently, and manually share their rating or score. Flight Deck has no live multiplayer service. The Galaxy Map prototype stores GM-authored campaigns locally in the browser.

Player link: [play.drakesfood.com](https://play.drakesfood.com/). The player link opens **Home** on ChatGPT Sites. Choose **Join a Room**, **Browse Games**, or **Open Galaxy Map**. The standalone build opens Home with Games and Galaxy Map.

## Games

Open **Games** in the main navigation to find **Ship Encounters** (Flight Deck), **Tanks** (Hillside Tanks), **Casino Games**, and **Aquarium Games**. Use `#/flight` to link directly to Flight Deck. Shared encounter links, assigned Room seat links, and Hillside Tanks bookmarks still open their game.

### Galactiquarium

Open **Games → Aquarium Games → Galactiquarium** or `#/games/galactiquarium` for a solo visit to Starlight Reef. Tap near hungry Star Guppies to feed them for five credits. Collect gold stars, raise four adults over the course of the run and assemble the Nova Incubator. Keep enough credits for food. Each aquarium starts with three active pellet slots. Upgrade to five slots for 150 credits, then eight for another 300 (playtest prices). Extra slots reset each run and do not change food quality. Upgrade coral Space Flakes to solid teal Galactic Pellets and then two-tone green Nova capsules for faster growth and longer fullness.

Use touch or mouse, or focus the aquarium and move with arrows/WASD, then press Space or Enter. Use Mute for music and effects, Tab for the shop and P or Escape for pause, instructions and restart. Watch the incubator take shape on the reef floor. Switching away pauses play. Active tanks last for this page only and require WebGL 2. No campaign setup or sign-in is needed.

Feed pale green fish with drooping fins before they starve. The first five-second warning comes once 90 seconds have passed and an adult is in the tank. During defense, hold on the purple Void Snapper or aim with the keyboard and hold Space. Shots are free. Watch the Snapper open its jaws before it lunges; it can only eat a fish its jaws reach. Feeding, shopping, hunger and income pause until the Snapper leaves. Choose **Peaceful mode** before starting to skip invasions.

Completing Starlight Reef saves the clear in this browser and unlocks **Prism Grotto**. Choose **Next aquarium** when ready. Prism Grotto starts with a fresh tank, and its final part lights the **Prism Beacon**. Its first invader is a Credit Thief that goes after loose stars and prisms. Collect them before it reaches them, or shoot the thief before it escapes to recover what it took. Over the tank, the mouse shows a droplet during regular play and a targeting reticle during invasions.

Void Barracudas earn pink crystals and eat other fish. Watch for red eyes and two quick tail beats and buy a younger Guppy before contact to divert a hunt. Without Guppies or Idols, hunters turn on each other. Outside Peaceful mode, buy Rapid laser for faster shots and Plasma laser for double damage. [See feeding, payouts and defense](docs/galactiquarium-game-design.md#void-barracuda-and-lasers).

On Sites, the signed-in GM can choose **Playtest Prism Grotto** directly from the Galactiquarium screen. Playtest runs have fresh resources and leave saved progression alone.

See the [game design](docs/galactiquarium-game-design.md), [five-phase roadmap](docs/galactiquarium-roadmap.md) and [browser playtest](docs/galactiquarium-playtest.md).

### Casino Corrupt Blackjack

Open **Games → Casino Games → Casino Corrupt — Blackjack** with at least 10 gp in campaign gold. Enter a whole-gp wager, deal, then hit or stand. **Cash out** resolves an active hand by standing and shows starting gold, final gold, and net winnings or losses for manual GM settlement. Refresh or return to the game in the same tab to resume the hand or retrieve the report.

### Casino Corrupt High-Stakes Texas Hold’em

Open **Games → Casino Games → Casino Corrupt — High-Stakes Texas Hold’em** to play one all-in hand against Corrupt Cory and two other high rollers. Each seat buys in for 1,000 pp (10,000 gp). Reveal the community cards at your own pace and take the full pot if you win. A draw among tied seats settles identical best hands. The current tab remembers the deal and shows a copyable report for manual GM settlement.

### Casino Corrupt Roulette

Start with at least 10 gp and place one whole-gold bet on a number, color, or odd/even before each spin. The wheel shows the winning pocket and payout. **Cash out** settles a spin in progress before opening the GM report, including at zero gold.

### Casino Coolio

Open **Games → Casino Games → Casino Coolio** with at least 5 gp in campaign gold. Choose an affordable wager from 1–5 gp and pull or activate the lever to spin the reels. **Cash out** settles after the current spin, and running out of gold opens the same settlement report. Share starting gold, final gold, and net winnings or losses with the GM. The current session and report recover after refresh or navigation in the same tab.

### Send casino settlements to the DM

On Sites, join a Room, open **Casino games** on your seat card, and choose any of the four games. When the session ends, select **Send to DM**. The signed-in DM opens **Casino reports** in Rooms and can refresh it as needed. The inbox shows up to 100 reports from the past seven days. Campaign gold is settled manually. **Copy report** is also available for games played directly from Games and on standalone Pages.

## Hillside Tanks

Open **Games → Hillside Tanks** for a shared-screen match with 2–8 named players. The DM shares the browser window and operates the controls as each player calls their drive, direction, elevation and power. Each turn allows up to two tank lengths of movement and one shot. When the volley resolves, the next survivor takes over automatically. Each seat keeps its last fired elevation and power until rematch. The DM is a rival with two heavy energy shells and one starburst. The last surviving tank wins. The game runs locally in the browser on the same static site. Closing or refreshing the tab ends the match. Pick the original Hillside, low-gravity Moon Basin, or Planet Skirmish. On Planet Skirmish, drive clockwise or counterclockwise and aim away from the local surface while three gravity wells bend shots. Lower-power starbursts have time to split when they stop moving away from the launch planet. Damage, movement, gravity and special ammo counts are provisional playtest values.

## Galaxy Map V1

Open **Galaxy Map** from Home or the main navigation to plot connected courses, advance travel under GM control, and pause for random or deliberate encounters. Encounter cards can provide Asteroid Field / Space Battle / Boarding Party player links or pause for your already-open Maps VTT. The fictional demo includes planets, a ship, a station and a point of interest.

Run Galaxy Map privately on the DM screen and use separate player map images for projector or VTT reveals. **Manage crew** starts an independent crew from a Codex-authored pack, switches crews, exports progress or restores a revised backup. Each linked map retains its own journey. Active encounters show the DM notes and player prompt together. Optional private cloud saves are available on Sites.

See [Galaxy Map setup, saves, and playtest checklist](docs/galaxy-map-v1.md) for setup and device checks.

### Asteroid Field rolls

Roll once before starting your Asteroid Field challenge:

| Role | Roll |
| --- | --- |
| Pilot | 1d20 + Dexterity (Acrobatics) modifier |
| Gunner | 1d20 + the character’s Dexterity-based ranged attack modifier |
| Bomber | 1d20 + Intelligence (Investigation) modifier |
| Life Support | 1d20 + Intelligence (Arcana) modifier |

Use your character’s relevant modifier, including applicable proficiency only once. Enter the final total, including modifiers; negative totals are allowed. Separately select **I rolled a natural 1** if the d20 shows 1, regardless of the modified total. Space Battle and Boarding Party use the check requested by the GM. Difficulty bands, Natural-1 impairments, and provisional scoring are unchanged; players report their rating and band, and the GM decides campaign consequences.

### Remaining designs and final acceptance

[Issue #11](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/11) tracks the approved Space Battle Gunner and Boarding Party designs. [Boarding Party — repel boarders](docs/boarding-party-design.md) introduced Gunner carrier damage/interception, Bomber aft mines, and Life Support rifle/airlock defense. The [first-person Pilot course](docs/boarding-pilot-cockpit.md) sends the player through 15 required rings through a randomized field of asteroids and wreckage, with optional bonus and repair rings. A miss triggers a dodgeable missile or probe. Only hull loss ends the run early. The [first-person Gunner turret](docs/boarding-gunner-turret.md) shows probes and shuttles growing as they approach the canopy, with launch and imminent breach markers. The [first-person Bomber station](docs/boarding-bomber-aft.md) looks aft through a rear window and shows where mines will land and the area they cover. Natural 1 slows Pilot movement to 60%, halves Gunner fire rate, halves Bomber blast area, and doubles Life Support airlock recharge. All rounds remain independent. Destroying the carrier ends the Gunner or Bomber round immediately, with a 500-point victory bonus plus points for unused round time. The [clarity follow-up](docs/boarding-party-clarity.md) adds mostly probes and occasional armored shuttles, gentler Gunner/Bomber launch windows, diagonal pursuits, and first-person Life Support with advancing boarders and visible lasers. The [cargo and airlock follow-up](docs/boarding-cargo-airlocks.md) replaces vent buttons with shootable door targets and adds six layered cargo stacks, at most two boarders, recessed animated airlocks and nonverbal combat cues. See the follow-up records for engineering evidence and remaining owner checks.

[Final owner validation #39](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/39) tracks all 12 situation/role combinations. Each requires Drake's explicit approval of gameplay, all difficulty bands and Natural 1, score/rating balance, real iPhone/iPad Safari, and applicable desktop controls before being marked final. Earlier prototype playtests support that review but do not automatically complete it. Drake accepted and closed the related implementation issues; the tracker remains open for its separate final validation matrix.

### Run locally

Requires Node 22.12+.

```sh
npm ci
npm run dev
npm test
npm run build
```

Open the local URL printed by Vite, including `/galaxy-grown-games/`. If network-interface discovery is restricted in the environment, run `npm run dev -- --host 127.0.0.1`.

### Rules and provisional balance

Each finished run now shows a provisional **0–100 rating** and GM advisory band: 0–24 Setback, 25–49 Mixed, 50–74 Success, and 75–100 Exceptional. A hull, integrity, or fuel failure caps the band at Success while retaining the earned rating and raw points. The modified check and Natural 1 affect gameplay and appear in the report, but do not adjust the rating again. Raw points remain in the manual report. The GM alone determines campaign consequences. See [scoring calibration](docs/scoring-calibration.md) for the reproducible synthetic samples, mode-specific anchors, version, and real-playtest review still needed before thresholds are final.

- Modified totals: <=5 Hard, 6–10 Medium, 11–15 Easy, >=16 Very Easy.
- Natural 1 is an additional impairment, independent of the modified total.
- Pilot engine impairment: **60% normal movement speed**.
- Pilot round: 60 seconds, 3 hull points, and 1.25-second collision grace. Score is rounded survival seconds × 10, plus 100 per remaining hull point; maximum 900.
- Pilot controls: Arrow keys/WASD steer; holding/dragging on the playfield steers toward a destination at the same speed cap. Touch never teleports the ship.
- Gunner impairment: an overheated gun has **double the selected difficulty's cooldown**, producing half its normal sustained rate of fire.
- Gunner round: destroy incoming asteroids before they cross the defense line. Each impact costs one of 3 hull points. Armored asteroids take two hits and are introduced more often on harder difficulties.
- Gunner flies automatically, with scrolling scenery and a weaving ship-mounted turret. Players control only the weapon. Crossing the defense line still costs hull.
- Gunner controls: tap, hold, or drag on touch screens; move the mouse to aim and click or hold to fire on computers. Both use the same Pointer Events path, direct reticle placement, and weapon cooldown; Gunner intentionally does not use keyboard reticle movement.
- Gunner raw score: 100 per destroyed asteroid, rounded survival seconds × 5, and 100 per remaining hull point. Its points are converted to the common rating; raw totals are not directly comparable across modes.
- Asteroid Bomber follows an automatic flight course while pursuing asteroids travel upward. It uses the same aimed aft launcher as Space Battle: rear 180° targeting, 0–100px from the rack 34px behind the ship, defaulting to straight aft at 100px. Touch tap/drag-release and mouse primary release launch; hover previews. Left/Right or A/D rotates at 120°/second; Down/S selects straight aft while retaining range. Space/Enter or **Launch mine** makes one attempt per press; holds never repeat, and cooldown attempts, forward releases and cancelled gestures are discarded.
- On narrow portrait screens, Bomber places Launch mine below the playfield. Wider screens use the side rail. Short landscape screens put the window beside the HUD and controls. The display scales proportionally as needed to keep the playfield and buttons visible together.
- Asteroid Bomber mines travel at 500px/second, detonate on contact during travel and otherwise arm upon landing; selecting the rack arms immediately. Mines remain at their landing position, expire five seconds after launch and share a 0.65-second cooldown. The path, landing cross and exact 66px blast circle preview the selected destination. Pause retains aim/range and freezes simulation, clearing gestures and queued launches; retry resets aim/range and flight.
- Bomber Natural 1 reduces the mine blast radius by `sqrt(0.5)`, so both the drawn target and collision target have exactly half their normal area. The trigger remains a close-contact fuse.
- Bomber score: 100 per destroyed asteroid, rounded survival seconds × 5, and 100 per remaining hull point. Only direct asteroid–ship collisions cost hull; asteroids that escape off the top are removed without damage or points. Each damaging collision removes one hull point and grants 1.25 seconds of collision grace, including protection from simultaneous hits. The round ends after 60 seconds or when collisions deplete three hull points.
- Life Support routes falling packets through a three-way switch to matching Thrusters, Shields, or Guns bays. Arrow Left/Right or A/D cycles the switch; 1/2/3 selects a bay directly; tap a bay in the playfield or its labeled button to select it.
- Ordinary power packets match their bay's color and symbol. Heart packets route to Shields and restore one system-integrity point up to a maximum of 5. Overload packets route to Guns and cost two integrity when misrouted; every other mistake costs one.
- Each complete 12-packet cycle normally contains two hearts and one overload. A Natural 1 changes the cycle to one heart and two overloads, exactly halving hearts and adding one overload; an incomplete final cycle is truncated rather than rounded up.
- Life Support score: 100 per correct route, a 50-point bonus for each correctly routed heart or overload, and 100 per remaining integrity point. The run ends after 60 seconds or when integrity reaches zero.
- Space Battle / Pilot starts with 18 seconds of fuel. Fuel drains at one second per second; each collected cell restores 8 seconds, up to a 30-second tank.
- Space Battle enemies cross the field and fire shots aimed at the ship's position when fired. Contact with a ship or shot removes one of 3 hull points, with 1.25 seconds of collision grace.
- Space Battle / Pilot ends after 60 seconds, at zero hull, or when fuel is depleted. Its score is rounded survival seconds × 10, plus 100 per remaining hull point and 50 per fuel cell collected.
- Space Battle / Pilot uses the shared keyboard/touch steering path. A Natural 1 applies the same overloaded-engine impairment: 60% of the selected difficulty's normal movement speed.
- Space Battle / Bomber weaves automatically along the eight-second course in the upper quarter of the playfield (140 of 560 logical pixels down), leaving more approach space for aimed aft mines. Pursuers enter from behind on straight columns chosen to intercept the ship's predicted position at arrival. A bottom-edge arrow marks each new approach for 0.8 seconds. Pursuers never home, fire, or change lanes; there are no missiles or ship steering. Clean crossings of the ship’s horizontal flight line become harmless, fading cyan peel-away outlines for 0.3 seconds. Collisions are swept up to the crossing instant; moving and stationary mine contacts resolve first.
- Aim within the rear 180° from the aft rack (34px behind the ship). Click/tap distance selects placement up to 100px; farther targets clamp to maximum range. Touch: tap behind it, or drag to preview and release. Mouse: hover previews; primary-button release launches. Releases ahead of the rack and pointer cancellations are discarded. Left/Right or A/D rotates aim at 120°/second; Down/S selects straight aft. Space/Enter or **Launch mine** fires once per press using the previewed direction and distance. Holding never repeats; cooldown attempts are discarded.
- The path, landing cross, and exact blast circle preview the selected landing point. Mines travel at 500px/second (50px takes 0.1s, 100px takes 0.2s). Contact during travel detonates at the impact point and destroys ships inside the blast circle. Otherwise mines arm upon landing and stay there as the ship weaves; selecting the rack places an immediately armed mine. Mines expire 4.5 seconds after launch, and share a 0.85-second cooldown. Default aim is straight aft at 100px. Keyboard rotation and Down/S retain the selected distance. Pause freezes flight, cooldown, enemies and peel-away animation while retaining direction and range; resume clears gestures/queued launches, and retry resets everything. Aft amber lights, cooldown dial and button text show readiness.
- Natural 1 multiplies mine radius by `sqrt(0.5)`, giving the rendered and collision target half normal area. Ship collisions cost one of 3 hull points with 1.25 seconds of grace; escaping pursuers cause no damage or points.
- Space Battle / Bomber score is 100 per destroyed ship, rounded survival seconds × 5, and 100 per remaining hull point. The run ends after 60 seconds or when hull reaches zero.
- Space Battle / Life Support is a fixed-screen ship-interior platformer. Move with Left/Right or A/D; jump with Up/W/Space. Touch uses Left, Right, and Jump, including simultaneous movement/jump. Land on orange fires from above to stomp them out. Stand grounded within 35px of a blue panel on the same platform for 1.5 seconds to repair it automatically. Its overhead bar fills; moving away or jumping pauses progress without erasing it. Only the nearest eligible panel advances (lowest ID breaks ties). The hazard deadline continues; a completion exactly at the deadline wins. There is no Repair button or repair key.
- Ordinary flames hurt on side/rising contact after a 0.6-second spawn warning; the full valid descending stomp approach stays safe. Electrical panels warn for 0.8 seconds before shooting left/right sparks, first firing one second after appearing. Repair stops future bursts; launched sparks remain dangerous. Sparks, flame contact and overloads share one-integrity damage and 1.25-second grace. Jump or dodge sparks and repair panels while grounded nearby. All new timing values are provisional.
- Uncontained fires cost one of five system-integrity points when their timer expires. Heart pickups restore one integrity, up to five; touching an overload icon costs one, with 1.25 seconds of contact grace. Icon opportunities occur every five seconds: a full 12-opportunity cycle has two hearts and one overload normally, or one heart and two overloads on Natural 1. Other opportunities spawn no icon. The run ends at 60 seconds or zero integrity.
- Space Battle / Life Support raw score is 100 per ordinary fire stomped, 150 per electrical repair, survival seconds × 5 rounded to the nearest point, and 100 per remaining integrity point. Fire spawn interval and lifetime vary by difficulty; all values are provisional playtest tuning.

| Space Battle / Life Support difficulty | Fire spawn interval (s) | Time to contain each fire (s) | Panel burst interval (s) | Spark speed (px/s) |
| --- | ---: | ---: | ---: | ---: |
| Very Easy | 5.2 | 11 | 3.2 | 105 |
| Easy | 4.5 | 10 | 2.8 | 125 |
| Medium | 3.8 | 9 | 2.4 | 145 |
| Hard | 3.2 | 8 | 2.0 | 165 |

- Space Battle / Gunner defends a visible line from attacking ships and their projectiles. Ships fly automatically; Arrow keys/WASD aims at a normalized 225 logical px/s, while touch/mouse aims directly. Tap to shoot. Hold and drag to keep firing. **Fire** also shoots at the retained aim point. Boarding Party Gunner and Life Support use the same gesture. Mouse primary click/hold or Space/Enter also fires. All sources share the same cooldown; released aim is retained, and pause clears held/queued actions.
- Each attacker fires one telegraphed projectile. Armored attackers take two hits; projectiles take one. A turret shot hits the closest target within its tolerance, preferring projectiles then lower entity IDs on exact ties. Destroying the source leaves an already launched projectile intact. Breaches lose at most one hull per step, with 1.25 seconds of protection; runs end at three hull lost or 60 seconds. Natural 1 doubles only the selected band's cooldown.
- Space Battle / Gunner raw points are 100 per attacker destroyed, 25 per projectile intercepted, `round(elapsed seconds × 5)`, and 100 per remaining hull. Its provisional v0.5 rating anchors are 37–5,000 from 288 synthetic runs; older modes retain their anchors. The Fire rail stacks below the full canvas through 632px, allowing for desktop scrollbars at the transition. All tuning and real-device acceptance remain provisional.

- Pause or Escape stops the round. Switching away automatically pauses; resumption is explicit.
- Final reports include the selected role, check total, difficulty, natural-1 impairment, role-specific statistics, raw points, rating, and advisory band. Clipboard failure selects the report for manual copying. GM decides all outcomes.
- All art is original code-drawn geometry. No commercial game assets or GM-only lore are included.

### Architecture

`src/game/rules.ts` owns simulation and scoring. `scene.ts` renders it with Phaser. `input.ts` maps touch and keyboard to shared actions. `main.ts` owns HTML setup, HUD, pause and reporting. Boarding Party / Pilot defaults to the **3D cockpit**, with **Classic (Phaser)** available in setup. Both use the same rules. After a standalone run, **Same course** replays the layout in the other view. Three.js loads only when the player starts a 3D run. See the [3D architecture and playtest record](docs/boarding-pilot-3d.md).

### ChatGPT Sites and GitHub Pages

ChatGPT Sites is the primary development and release target. GitHub holds the reviewed source. Build the Sites Worker and root-mounted client with `npm run build:sites`. The player link uses the public Sites release, which also hosts checked pre-merge playtest builds between play sessions. GitHub Pages provides the standalone fallback. The release guide covers playtesting, verifying the Pages deployment after merge, and recovering standalone play. [Sites release guide and roadmap](docs/chatgpt-sites-pilot.md)

#### GitHub Pages fallback

The build targets `/galaxy-grown-games/`. The check workflow runs tests and builds on pushes and pull requests. After a reviewed pull request is merged, the **Deploy game hub** workflow runs on `main`. Its build job repeats `npm test` and `npm run build`, uploads one Pages artifact, and then a separate dependent job deploys that artifact. Keeping deployment separate means retrying a transient deploy failure does not upload a duplicate artifact. The workflow can also be run manually from `main` when Drake explicitly approves that deployment. GitHub Actions must be selected as the Pages source in repository Settings → Pages.

The canonical player-facing shortlink is `https://play.drakesfood.com/`; Drake's Food OpenTofu manages its redirect independently of this Pages workflow.

### Validation status

- Automated tests cover all eight modes, including Space Battle / Life Support platforming, repair actions, icon mix, integrity, scoring, startup, pause, and retry. Run `npm test` for the current count.
- TypeScript check and Vite production build pass. The setup screen defers Phaser until Start challenge. The existing Vite large-chunk advisory remains; see the [measured performance decision](docs/performance-decisions.md).
- A prior desktop in-app Chromium playtest reached results in the original six playable modes, including narrow viewport checks at 390px and 320px. A fixed-height report box clipped wrapped lines; reports now grow to show their full text and reflow on resize. Drake subsequently completed the cross-device playtest and reported that those six modes looked good. See the [issue #12 playtest record](docs/issue-12-playtest.md).
- The detailed score report remains readable, screenshot-friendly, and optionally copyable. Players may report the final rating and band without pasting every statistic; raw points and details remain available for the GM. Cross-mode anchors and bands are provisional pending further real-sample review after [issue #33](https://github.com/drakejrobert-sudo/galaxy-grown-games/issues/33).

There are eight playable prototypes. Space Battle Gunner adds turret defense to the seven previously implemented modes; its acceptance record is [issue #38 playtesting](docs/issue-38-playtest.md). Shared setup, controls, manual reporting, and issue #12's cross-device acceptance evidence apply to the original six modes. See the [issue #10 playtest record](docs/issue-10-playtest.md) for historical engineering and device evidence.

### Arcade polish review

[Issue #42 review and first-pass evidence](docs/issue-42-review.md) audits all eight modes and records the Space Battle Gunner/Life Support visual enhancements, desktop timing samples, and pending real-device acceptance. Graphics changes preserve logical dimensions, controls, mechanics, and provisional scoring.

### Development context and review

Drake reviews and merges feature branches. A reviewed merge authorizes release of tested main to the designated Site with its existing audience and the automatic Pages deployment. See the [repository instructions](AGENTS.md), [campaign context](docs/campaign-context.md) and [ChatGPT project setup](docs/chatgpt-project-setup.md).

For player-facing game changes, publish the checked PR head to the live Sites project for Drake’s playtest between play sessions. After Drake merges, verify the changes deployed on Pages.

Completed engineering work can be ready for PR review with owner playtesting still pending. Drafts are for incomplete work or unresolved engineering blockers. Game-change PRs identify linked issues, engineering validation, remaining owner checks, and a short playtest checklist. Use `Closes #N` for issues completed by the PR; use `Refs #N` for broader issues only partially addressed. Record unfinished playtests or other work in a follow-up issue before merge.

GitHub closes completed issues when Drake merges. Record actual acceptance, tested revisions and device/control coverage when known; a merge or automated test does not establish physical Safari coverage. Preserve historical validation evidence.

### Proposed pilot balance update

All four difficulties now have faster, more frequent asteroids, inward diagonal drift, and occasional side-entry hazards with a 1.1-second edge warning. Harder settings add more cross-traffic and modestly reduce steering speed. Natural 1 still multiplies the selected speed by 0.6.

| Difficulty | Asteroid base speed (px/s) | Spawn interval (s) | Ship speed (px/s) | Side-entry chance |
| --- | ---: | ---: | ---: | ---: |
| Very Easy | 115 | 0.74 | 260 | 10% |
| Easy | 150 | 0.56 | 250 | 20% |
| Medium | 190 | 0.40 | 235 | 32% |
| Hard | 235 | 0.28 | 220 | 45% |

Visual additions use original procedural geometry: layered nebulae, parallax stars, a distant planet, rotating cratered asteroids with trails, a paneled ship with twin animated engines, and a collision-grace shield ring. Current balance still needs human playtesting, especially Hard with Natural 1 on touch screens.

### Proposed gunner balance

Harder checks send faster, more frequent hazards and introduce more two-hit armored asteroids. Easier bands also provide a shorter base weapon cooldown. Natural 1 doubles the listed cooldown without changing the selected difficulty.

| Difficulty | Asteroid base speed (px/s) | Spawn interval (s) | Fire cooldown (s) | Armored chance |
| --- | ---: | ---: | ---: | ---: |
| Very Easy | 110 | 1.10 | 0.28 | 0% |
| Easy | 135 | 0.90 | 0.32 | 10% |
| Medium | 160 | 0.72 | 0.36 | 18% |
| Hard | 190 | 0.55 | 0.42 | 30% |

Gunner balance, scoring, target tolerance, and armor frequency are provisional playtest values. Visual feedback includes an aim reticle, weapon-ready color, laser pulse, armored-health pips, a defense line, and impact flash.

### Proposed Space Battle pilot balance

Harder checks send faster, more frequent enemy ships; shorten their firing interval; speed up their shots; and provide fuel less often. Harder settings also modestly reduce steering speed. Natural 1 still multiplies the selected speed by 0.6.

| Difficulty | Enemy speed (px/s) | Enemy spawn (s) | Fire interval (s) | Shot speed (px/s) | Fuel spawn (s) | Ship speed (px/s) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Very Easy | 85 | 2.20 | 1.80 | 155 | 2.6 | 255 |
| Easy | 105 | 1.80 | 1.50 | 180 | 3.0 | 240 |
| Medium | 125 | 1.45 | 1.25 | 205 | 3.4 | 225 |
| Hard | 145 | 1.15 | 1.00 | 230 | 3.8 | 210 |

Space Battle fuel timing, enemy pressure, collision tolerance, and scoring are provisional playtest values. The mode still needs human playtesting on touch and desktop controls, especially Hard with Natural 1.

### Proposed Space Battle bomber balance

Harder checks send faster pursuing ships more frequently and retain the same automatic flight course. Mine cooldown stays consistent across difficulty bands; Natural 1 independently halves the mine blast target area.

| Difficulty | Enemy speed (px/s) | Pursuer spawn (s) |
| --- | ---: | ---: |
| Very Easy | 105 | 1.90 |
| Easy | 130 | 1.55 |
| Medium | 155 | 1.28 |
| Hard | 180 | 1.05 |

Enemy pressure, 58px mine radius, weapon cadence, collision tolerance, and scoring are provisional playtest values. The 100px maximum range, 500px/s launch speed and 0.3-second peel-away are provisional too. Real-device testing should confirm reachable tap/drag launches, readable paths, landing/blast previews and approach markers on narrow iPhone screens. Owner gameplay acceptance and fresh human rating calibration remain separate gates.

### Proposed Asteroid Field bomber balance

Harder checks send faster, more frequent pursuing asteroids with stronger inward drift. Bomber automatic course and mine cadence stay consistent across difficulties, while a Natural 1 halves the mine target area independently of the selected difficulty.

| Difficulty | Asteroid speed (px/s) | Spawn interval (s) | Inward drift |
| --- | ---: | ---: | ---: |
| Very Easy | 115 | 1.12 | 0.28 |
| Easy | 140 | 0.92 | 0.38 |
| Medium | 170 | 0.74 | 0.48 |
| Hard | 200 | 0.58 | 0.58 |

Bomber hazard pressure, blast radius, mine cadence, scoring, collision tolerance, and the 1.25-second collision grace are provisional playtest values. Tap/drag-release behind the rack, or press Space/Enter or Launch mine, to launch one mine using the previewed direction and range. Mine lifetime dials, ready lights on the ship’s mine racks, and a cyan collision-grace ring provide feedback. All five playable modes share corner hardware and consistent HUD/playfield widths (Bomber includes its reserved control rail on wide screens). The mode still needs human playtesting on touch and desktop controls, especially mine timing as the ship sweeps across the field.

### Proposed Asteroid Field Life Support balance

Harder checks shorten the time between packets and move each packet down the conduit faster. Packet type cycles, integrity effects, and scoring stay consistent across difficulties; Natural 1 changes the special-packet mix independently of the selected difficulty.

| Difficulty | Packet speed (px/s) | Spawn interval (s) |
| --- | ---: | ---: |
| Very Easy | 96 | 1.28 |
| Easy | 110 | 1.06 |
| Medium | 126 | 0.88 |
| Hard | 142 | 0.72 |

Life Support packet timing, five-point integrity pool, two-damage overload mistakes, special-packet bonuses, and scoring are provisional playtest values. The mode still needs human playtesting on touch and desktop controls, especially symbol readability and switch timing at Hard with Natural 1.

### Bomber refinement playtest checklist

Automated regression coverage verifies safe escapes and near misses in all four bands with/without Natural 1, simultaneous collision protection, grace expiry, and later damaging hits. `npm test` passes 37 tests; `npm run build` passes with the existing Phaser bundle-size advisory. The connected preview browser returned `net::ERR_BLOCKED_BY_CLIENT` for the local Vite address; rendered appearance, console health, and real-device interactions are not verified for this refinement.

- On iPhone/iPad Safari and desktop, aim and launch mines with discrete presses while the ship flies automatically, let asteroids escape, and confirm only ship collisions reduce hull.
- Check the protection ring after a hit, mine lifetime dials, and the smaller Natural-1 blast circle; confirm pause freezes their timing and explicit resume continues it.
- Check all five playable modes in portrait/landscape: aligned HUD and canvas, readable scores/fuel, reachable Pause, and unobstructed mine/routing controls. Include widths around 616px for the Bomber rail transition.
- Complete a run, inspect/copy the result report, and retry. Assess whether collision-only damage is now too forgiving before adjusting hazard pressure or score values.

### Automatic flight for weapon stations

Bomber and Gunner players operate weapons; Pilot players steer. Scrolling scenery represents forward travel. Weapon-station ships weave predictably by `120 * sin(elapsed * PI / 4)` pixels around center, without reacting to targeting input. The course now completes a full cycle in eight seconds (formerly about 50 seconds), and weapon-station stars pass at 110–200px/s with light streaks. The course is provisional playtest tuning. Difficulty bands, weapon cooldowns, hazard pressure, natural-1 effects, hull rules, and GM reporting remain unchanged.

- Asteroid Bomber shows an amber aft path, landing cross and exact blast preview up to 100px behind the rack. Mines launch toward that fixed destination and detonate on contact during travel or after landing. Its hazard patterns, 66px blast radius, 0.65-second cooldown and five-second lifetime retain asteroid-specific tuning.
- Space Battle Bomber shows an amber aft launch path and blast preview at its selected landing point up to 100px away, plus brief bottom-edge pursuit markers. The blast preview uses the exact same natural-1 radius as damage.
- Gunner retains direct touch/mouse firing, armor, and defense-line mechanics. Its enlarged armored ship has vented engine pods, twin rotating barrels, cooling bands, recoil, muzzle flashes and impact sparks. Extra detail uses bounded procedural drawing without new assets.
- Pause freezes the course, targets, projectiles, and cooldowns. Resume clears held/queued actions while retaining the simulation’s target. Retry resets the flight and targets.

For current validation of the simplified Space Battle stations, see [station simplification playtest](docs/space-battle-stations-playtest.md). Older playtest records describe the controls at the time of those runs. Owner acceptance still requires iPhone/iPad Safari and gameplay/rating review; successful builds and desktop fixtures do not establish those gates.

The [Life Support hazard pass](docs/issue-42-life-support-hazards.md) records sparks/fire-contact behavior and its historical validation. A rating of 100 reaches a provisional points threshold; it does not certify a flawless run.

The aimed aft-launcher follow-up is documented in [Space Bomber engineering playtest](docs/space-bomber-aft-launcher-playtest.md); real Safari and owner acceptance remain pending.

The shorter-placement and in-flight contact follow-up is recorded in [short-launch engineering validation](docs/space-bomber-short-launch-playtest.md).

Asteroid Bomber launcher engineering validation and remaining device checks are recorded in [Asteroid Bomber launcher playtest](docs/asteroid-bomber-launcher-playtest.md).

### Illustrated polish and development skills

Flight Deck and schematic Galaxy Maps use compact original illustrated artwork with procedural fallbacks. Gameplay geometry, controls, balance and save formats are unchanged. Map selections preserve keyboard focus and horizontal scroll; linked views remember their scroll positions until the page reloads. Uploaded map backgrounds still take precedence. See [artwork provenance and rendering contract](docs/illustrated-artwork.md).

Four portable, automatically discoverable Codex skills live in `.agents/skills/`: `galaxy-game-development`, `galaxy-map-development`, `galaxy-sites-development` and `galaxy-playtest`. They provide focused entry points, relevant tests and evidence requirements for Sol, Terra or other coding models, without requiring personal plugins. Invoke a skill by name or let Codex select it for matching work. `AGENTS.md` remains the workflow authority.

With Playwright available, run `node scripts/browser-polish-check.cjs` against a running local server. `BASE_URL` overrides its default `http://127.0.0.1:5187/galaxy-grown-games/`; `PLAYWRIGHT_MODULE` can point to an existing installation, and `QA_OUTPUT` selects an artifact directory outside the repository. Browser automation is optional tooling, not an application dependency. See [illustrated polish validation](docs/illustrated-polish-playtest.md) for evidence and outstanding owner checks. Run `node scripts/browser-flight-layout-check.cjs` with the same environment variables to check all twelve stations at compact portrait, landscape, and desktop sizes.

### Room shopfronts

In **Rooms → DM rooms → Shop library**, choose **New shop**, or choose a saved shop and **Edit shop**. Add items directly, or ask Codex to prepare a file using the [fictional armorer example](docs/examples/shopfront.json). Each version 1 file has a shop name, a theme (`armorer`, `wizard`, or `weapons`), and items with unique IDs, prices, currency labels and whole-number quantities. Descriptions are optional. **Download example** and **Export JSON** are available in the editor.

Importing previews the whole replacement inventory, including any removed items. **Save shop** applies it. In a hosted Room, select the shop under **Player storefront** and choose **Apply to room**. Joined players see updates on the next Rooms refresh. Choose **Shop closed** to withdraw it. Purchases happen at the table. Saved stock is shared across Rooms showing the same shop. **Duplicate shop** and save the copy for an independent inventory.

**Load demo shops** adds Lantern Dock Armory, The Violet Orbit and Comet’s Edge to your private library with editable stock priced in gp. Loading again preserves your edits. Players use **Shop** beside **Rooms** to browse the storefront shared with their seat. If multiple joined Rooms have an open shop, the Room shop picker switches between them. The shuttered storefront appears when no joined Room is sharing.
