# Galactiquarium

A free, single-player aquarium game for short, repeatable sessions. Start with two tiny fish and a window onto space. Learn their rhythms, decide when to expand, and bring an unfamiliar egg to life. No knowledge of Galaxy Grown, account, room, payments, ads, runtime AI or external service is required.

## Starlight Reef

The first tank is an orbital nursery. A cool blue planet and distant lights beyond the glass contrast with a warm living foreground. Soft beams fall across the floor, fans of alien kelp and glowing crystals. Keep open water clear for interaction. Star Guppies have bright eyes, a forked, waving tail, speckles that become a constellation and a broader silhouette with each stage. Basic food falls as small coral flakes, income is a golden star, and a fish that urgently needs food turns pale green and droops its fins. Movement, shape and text supplement color.

Tap open water near fish to drop food, then collect falling stars before they disappear. One action buys at most one pellet. Arrow keys or WASD move a cursor, Space or Enter acts, Tab reaches purchases, P or Escape pauses. Switching away freezes time. No offline starvation. Restart discards this run. How to play opens a separate guide from the start or pause screen. Returning from the guide leaves the tank paused until Resume.

| Provisional tuning | Purpose |
| --- | --- |
| 200 credits, two babies, 100 per extra fish, 12 slots | Grow early or keep a feeding reserve |
| 5 per pellet, three active at first, 12 seconds of life | Aim near hungry fish and avoid waste |
| Juvenile at two nutrition, adult at five | Show early change before the first payoff |
| Galactic food costs 250; Nova food costs 500 after Galactic | Increase growth and stretch the feeding window |
| Adult drops 20 every 9–11 seconds, 15 seconds to collect | Balance attention between fish and the floor |
| Shell 300 after two adults, core 600 after three, matrix 1,000 after four | Spend income on a larger school and complete the Nova Incubator |

Count each adult once even if it later dies. A mature fish earns roughly two credits per second before costs. Four produce about eight. At 75% collection, 1,900 credits takes over five minutes at that rate, plus growth, food and purchases. Measure first adulthood, missed stars, extra purchases and completion time before tuning. Target 5–10 minutes for a new player. Each purchase builds on the tank floor. The glass shell appears first. The stellar core lights the reef, then the hatching matrix crowns the core with a constellation. Victory preserves a picture of the completed reef with a mystery silhouette. Defeat requires no remaining path to income or victory, including cash on the floor and food in the water. Explain the loss and offer immediate replay.

### Food upgrades

A new run starts with coral **Space Flakes** (1 nutrition, 12 seconds in the water). Pay 250 credits for solid teal **Galactic Pellets** (2 nutrition, 12 seconds). Then pay 500 credits for two-tone green capsule **Nova Pellets** (3 nutrition, 18 seconds). Each pellet costs 5 credits. Both tanks start with three active slots. Upgrade to five for 150 credits, then eight for another 300. Capacity resets each run and is independent of food quality. More nutrition grows immature fish faster and delays their next hungry window. Upgrades affect new drops only; existing pellets keep their shape, nutrition and timer. Space Flakes flutter as they fall and fade at expiration; this does not alter the feeding rules. The shop previews the next shape and the footer identifies the current food.

## Defend the Reef · Phase 2A

Fish seek pellets from nine hunger seconds, without an overhead indicator. At 30 seconds the guppy goes pale green, droops its fins and slows its tail beat. Actual swimming speed stays unchanged. A bite at the 60-second limit saves it. A starved guppy immediately leaves the school and rolls belly-up with X eyes for two seconds. Loss presentation waits for the farewell. An eaten fish disappears in bubbles instead.

Invasions default on. The Peaceful switch lasts through restart. The following values are provisional. Wait at least 90 seconds from launch or the previous encounter's end and require a living adult. Warn for five seconds while the tank runs normally. The Void Snapper enters from the far side and uses the run seed to choose a living fish. Guppies initially keep their normal movement. The predator closes the gap, opens its jaws over 0.85 seconds, then lunges in a committed direction and snaps shut. Only jaw contact with its chosen fish during the lunge causes a loss. There is no prey marker or bite countdown. The Snapper recoils after a hit or miss before selecting another target. It withdraws after 25 seconds or if no fish remain and takes eight hits to defeat. A lethal shot on the contact tick saves the prey.

During combat only swimming, combat and visual effects continue. Aim directly with mouse or touch and hold or drag to sustain fire. Use arrows or WASD with Space or Enter for keyboard play. Standard shots share a 0.2-second cooldown, cost nothing and grant no currency. Hunger, drops, pellets and shopping resume on exit. The existing recovery budget still decides defeat.

The original procedural Snapper uses the same orthographic view as the school. The warning plays a three-pulse cue. On entry the reef score crossfades to **Void Rush**, the approved original 166 BPM arcade breakbeat. The eight-bar MP3 is the first cycle of the listening draft, prepared on the warning and played locally at reduced game-mix gain. On exit the reef track returns. Shots bloom where the player aims: cool cyan for a miss, and a larger warm ring for a hit. Alert, plasma, impact and victory cues use original oscillator envelopes. Mute and pause affect the entire mix. Only explicit Unmute requests a playback audio session where supported. On iPhone test Silent Mode both ways, including a fresh visit.

## Nebula Idol · Phase 2 prototype

The **Nebula Idol** is an original Moorish idol–inspired fish: an ivory-and-ink wedge, violet edges and a long gold orbital pennant. Its faster hunger and higher growth requirement are the tradeoff for bigger drops, not a replacement for the cheaper starter. It eats the same food and counts toward the same adult goals. Star Guppy values, the 12-slot tank limit and combat timing are unchanged.

| Provisional tuning | Star Guppy | Nebula Idol |
| --- | ---: | ---: |
| Purchase price | 100 | 165, unlocked after the first adult |
| Nutrition to adulthood | 5 | 7 |
| Urgent hunger / starvation | 30s / 60s | 23s / 44s |
| Adult drop value | 20 (star) | 44 (prism) |
| Drop interval | 9–11s | 10–12s |

Try both in Peaceful first to compare feeding and payoff; the Idol is also ordinary prey during an invasion. Prisms use the same credits and collection rules as gold stars, not a separate currency account.

## Void Barracuda and lasers

Both tanks share these run-only offers. Prices, rewards and upgraded firing speeds are playtest values. A Barracuda costs 1,000 credits and occupies one of the 12 fish slots. It arrives full, never eats pellets and does not count toward adults raised.

- **Feeding cycle.** At 10 and 20 seconds of feeding time it releases a pink Void Crystal worth 100 credits. Collect it like a star. The Credit Thief can only carry 88 credits, so it leaves crystals alone. At 30 seconds the hunter stops producing crystals. If no prey is available, restock within 15 seconds. A purchase just before starvation still gets the full warning.
- **Hunt.** The hunter’s eyes turn red two seconds before launch. It lines up, sweeps its tail twice and bursts in a straight line toward the moving prey. It can correct course after the burst. There is no countdown or target overlay. A hunter chooses the cheapest species first and the most recently purchased fish within that species. A Guppy bought before contact can save an Idol. Redirecting an active chase keeps the original timer. Until all Guppies and Idols are gone, other Barracudas are safe. Then the youngest other Barracuda is fair game.
- **Bite.** Each meal immediately pays 50 credits and restarts the cycle. Two hunters cannot claim the same meal. Keep a slot and 100 credits free for emergency restocking. Losing the last prey fish can still leave a path to recovery through loose or upcoming crystals. The game checks for a possible finish before declaring a loss.
- **Defense.** Invasions pause hunts and hunger while shopping is locked. The free laser fires five shots per second. Rapid costs 500 credits and fires seven. Plasma costs another 1,500 and deals two damage per hit at the same speed. It defeats a full-health Snapper in four hits and a Thief in three. Peaceful mode omits laser purchases and still allows predators.

## Species proposals

Future definitions may add purchase price, hunger rate, food preferences, growth thresholds, swim speed, drop interval and value, health, ability, biome affinity and predator/prey relationships as each system arrives.

| Species | Role and visual hook |
| --- | --- |
| Star Guppy | Affordable starter with a constellation flank |
| Solar Goldfish | Radiant mane, valuable but slower drops |
| Crystalfin | Faceted dorsal sails grow harvestable crystals |
| Neon Minnow | Fast schools pulse in synchrony when fed together |
| Moon Puffer | Inflates into a temporary shield, suspending production |
| Rocket Koi | Costly, high-output comet tail and a big appetite |
| Cyber Angler | Deep-sea specialist lights up a feeding area |
| Prism Ray | Rare glider rewards mixed schools |
| Celestial Dragonfish | Late-game producer requiring an elaborate habitat, earned through play |

## Companion proposals

Bring up to three distinct companions. Make collection, feeding, income and survival compete for slots. Cap stacked slowdowns and avoid self-sustaining combinations that remove every decision. Compare equally funded tanks with and without each combination.

| Companion | Ability and tradeoff |
| --- | --- |
| Astro Snail | Gathers fallen stars slowly along the floor |
| Nebula Jelly | Makes energy crystals at long intervals |
| Robo Crab | Distributes food from a limited budget |
| Void Shark | Hunts invaders, leaving gaps between patrols |
| Chrono Turtle | Slows hunger within a moving radius |
| Cosmic Clam | Produces a valuable pearl that needs prompt collection |
| Medic Axolotl | Heals one injured fish at a time |
| Gravity Eel | Groups currency for manual collection |
| Phantom Octopus | Briefly conceals threatened fish, interrupting their production |
| Star Dragon | Generates valuable drops after a sustained feeding streak |
| Orbit Moth | Marks the next invader entry point early in exchange for a support slot |

## Beyond the reef

Alternate calm growth with clearly warned incursions. Introduce one enemy and a generous recovery interval before enemy mixes or bosses. Teach upgrades through level goals. Reward discovery with an encyclopedia and new team choices. Keep a permanent aquarium independent of survival and timed challenges.

Candidate environments include Tropical Alien Reef (schooling), Orbital Space Station (nursery), Bioluminescent Deep Sea (light), Frozen Moon (slow currents), Volcanic Ocean (thermal vents), Crystal Caverns (refraction), Abandoned Research Facility (salvage), Mechanical Ocean (moving structures), Cosmic Void (gravity pockets) and Royal Fantasia Aquarium (display collections). These are design proposals. Check campaign sources and publication clearance before adopting canon. Keep private lore out of game assets.

Phase 1 artwork is original code-authored geometry, vector artwork and procedural textures. Starlight Reef uses **Window Seat**, an original eight-bar, 72 BPM score synthesized in `src/galactiquarium/audio.ts`. Piano-like chords, bass, brush noise and echoed bell tones loop on the Web Audio clock. A descending plop marks a purchased pellet. A short rising pair marks consumption. All sound is generated from original note data, oscillators and seeded noise, with no samples or third-party licenses. The level selects its track. Start unlocks playback, Mute covers music and effects for this visit, and pause suspends the mix. Browsers without audio support can play silently.

See the [delivery roadmap](galactiquarium-roadmap.md).


## Prism Grotto · Aquarium 2

Finish the Nova Incubator to unlock Prism Grotto. The first clear and its active play time are stored in a versioned browser record. The results offer a free **Next aquarium** action. Refreshing before advancing restores the saved result and the same action. Advancement is recorded after the new tank opens. Each run starts from the tank’s own stock, food and budget. Active tanks and victory pictures stay in the current visit. Sites and Pages store progress separately. If the browser cannot store progress, the current visit still supports advancing and replaying.

A faceted arch frames a distant planet above the Prism Beacon. The Credit Thief is a copper masked wrasse whose belly pouch glows mint while it carries loot. **Starlight Through Glass** is an original 16-bar theme in 6/8 with glass tones, soft pads and a low pulse. Void Rush fades in for combat and gives way to the current aquarium’s theme as the raid ends.

Prism Grotto opens with two young Star Guppies and 240 credits. Raise any combination of fish and assemble the Prism Beacon. The Anchor Frame costs 350 after two adults, the Prism Array costs 650 after three and the Beacon Lens costs 1,050 after four. The lens purchase lights the beacon and ends the run.

The Credit Thief appears first. A timed warning identifies its interest in loose pickups. Later raids alternate one Snapper and one thief, with recovery time between waves. During a theft attempt, adult fish keep producing drops and players can bank those drops. Feeding and purchases pause. The thief carries at most 88 credits, circles for up to two seconds when there are no available drops, and has a 15-second overall search budget before it heads out. Six hits stop it and return carried stars and prisms once. It takes only its current haul on escape. Peaceful mode disables the encounters. These costs, durations and hit counts are provisional playtest tuning.
