# Galaxy Map DM console

Keep the console on the DM device. Show the corresponding player image through Maps VTT reveals or on the projector. The console contains encounter notes and upcoming schedules.

## Run a crew

Open **Manage crew**, choose a map pack, enter a crew name and select **Start crew from pack**. Each crew gets independent travel state. The last selected crew resumes when the console reopens. Use **Resume crew** to switch.

Select **Plot course**, choose connected destinations, and confirm. Advance one step at a time. Under **Encounter control**, insert an encounter now or schedule one for a specific leg and step of the confirmed course. An encounter pauses travel and shows the prompt, DM notes and any challenge link together. Resolve it to continue. At an intermediate stop you can end the journey and replot. Browsing another map leaves travel on the first map paused until you return.

## Make and revise packs with Codex

Deliver a v2 Galaxy Map JSON archive and a separate PNG for each player map. Use the destination names and positions from the pack to label each image. Include only geography approved for the players. Keep DM notes, risk, encounter tables and spoilers in the private pack. Reveal geography during play using the VTT. Keep campaign-specific packs and images outside this games repository.

Use the archive and campaign types in `src/galaxy/model.ts` and validate with `parseArchive` in `src/galaxy/storage.ts`. Use stable IDs for maps, destinations, routes and encounters. Link regional destinations to detail maps, mark reference-only landmarks non-navigable and supply artwork inside the JSON when desired. Preserve provisional routes and source uncertainty. Exercise a known route and compare the names on both outputs.

For a mid-campaign revision, **Export crew backup**, have Codex edit a copy and **Restore backup as a separate crew**. Keep the active map, location, journey, scheduled events and log when revising. Starting from a pack resets that progress. Restores preserve it. Local saves belong to this browser and origin. Sites also offers private cloud backups for the signed-in DM.

## Historical validation

Earlier release records below describe the interfaces available at the time.

## Engineering validation and owner checklist

Work items: Refs #60, Refs #61, Refs #62, Refs #63, Refs #64. PR merge does not close them. No campaign canon, actual coordinates, GM secrets or party discoveries ship with the demo. No fuel, ship capability calculations, automatic rewards/damage, moving destinations, cloud saves, multiplayer state or Maps API integration is included.

Automated regression coverage includes connected/bidirectional courses, multi-leg travel, exact risk boundaries, weighted draws, scheduled precedence and duplicate/past rejection, repeated route occurrences, immediate VTT pauses, encounter-gated arrival, save round trips and campaign isolation, invalid imports and storage failures, and private-data-free challenge links. Run `npm test` and `npm run build`; the pre-existing Phaser large-chunk advisory remains.

Desktop Chromium engineering checks passed against local Vite development and production-preview builds at 1440×1000 and an emulated 390×844 viewport. Browser plugin was unavailable; existing Playwright was used. These are not actual Safari/device checks. Temporary scripts, screenshots and exports remain outside the repository. The browser walkthrough exercises map and library creation, coordinate placement, weighted-table/route creation, disconnected plotting, multi-leg confirmation, random and scheduled encounters, minigame links, VTT pause, explicit resume, arrival/reload, separate saves, export/import, rejected imports, and Flight Deck prefill/launch/pause. It checks app identity, meaningful content, absent framework overlays, no runtime errors and no page-level horizontal overflow. An additional browser pass verifies edit/delete reference integrity, missing-table warnings, quota failure with an exportable in-memory save, corrupt-save preservation/explicit recovery, invalid situation fallback and hash navigation. All 246 tests passed; the production build passed with the existing bundle-size advisory.

The linked-map follow-up passes 255 tests and the production build (the same Phaser bundle-size advisory remains). Desktop Chromium at 1440×1000 and emulated touch at 390×844 verified private-file import, detail/back navigation, reference-only markers, preserved paused encounters across views/reload, shared-library locks, a completed journey, metadata editing, referenced-map deletion rejection, export/reimport isolation, rejected malformed imports, and a destination list that stays open across selections. Page identity, meaningful content, absent framework overlays, console/runtime health, screenshots and page-width containment passed. Browser plugin was not available; existing Playwright was used. Private fixtures, screenshots and exports remain outside this checkout; the public diff/build were checked for campaign-specific content. Actual iPhone/iPad Safari remains untested.

The optional-background proof passes 260 tests and the production build, retaining the existing Phaser bundle advisory. Desktop Chromium (1440×1000) and emulated touch (390×844) verified PNG/JPEG/WebP normalization, unchanged saves after unsupported/unreadable replacements, vector layering and keyboard/touch selection, per-map image isolation, travel-time upload locks, reload/arrival, embedded export/reimport and removal. An isolated deliberate corrupt-image check recovered to the schematic; an injected quota failure retained an exportable image-bearing campaign. Main-flow console/runtime, page identity, content, overlays, screenshots and page-width checks passed. Private artwork/proof data and QA artifacts stay outside the checkout. The proof does not establish actual Safari/device acceptance. Refs #67.

Before acceptance, Drake should:

- [ ] Review and merge the PR; verify successful automatic deployment and the deployed revision.
- [ ] On actual iPhone/iPad Safari and desktop, inspect/select stops, pan the map, plot/replan, and use the editors without clipped controls.
- [ ] Upload/remove a background, check readable labels and target alignment, then export/reimport the image-bearing campaign on actual Safari devices.
- [ ] Import a multi-map backup, open a linked detail map and return, verify reference markers cannot be travel stops, and reload a paused journey after switching views. Export/reimport both maps without changing the original campaign.
- [ ] Schedule a surprise without exposing preparation; trigger random and immediate encounters and verify pause, final-step arrival and explicit resume.
- [ ] Have the crew open Asteroid Field, Space Battle and Boarding Party links on their devices; confirm role selection, roll entry and manual GM reporting.
- [ ] Run a Maps encounter, reload a paused journey, switch between party saves, and restore an exported backup.
- [ ] Assess travel length, risk probabilities and table weights as provisional playtest values. Record acceptance with revision and device/control coverage when available; track remaining checks separately.

## Illustrated polish

Schematic maps now use original bundled scenery and destination illustrations, with schematic fallback if an asset fails. Uploaded map images still suppress bundled scenery and object icons. Selection brackets and pressed-state destination buttons distinguish selection from the current-position ring; reference markers remain dashed and labeled in the destination list. The legend explains these states. Paused encounter cards retain leg/step progress.

Selecting destinations and performing same-map actions preserves keyboard focus and horizontal scroll. If an action removes the focused control, focus moves to its surviving section heading or the map heading without scrolling. Browsing linked maps remembers horizontal positions independently by campaign/map until reload. These view preferences are memory-only and do not alter exports or saved journeys. This pass does not add per-object uploads, zoom, size/layer editors or an expanded presentation mode from #67.

## Boarding Party encounters

New demos include **Boarding Party — repel boarders** alongside Asteroid Field, Space Battle, narrative and VTT cards, all at weight one. Existing saves retain their own libraries. End active journeys to unlock shared-library editing, create a **minigame** card with situation **Boarding Party**, then include it at a positive weight in tables assigned to routes. It supports random, scheduled and inserted pauses with the same explicit GM resolution. Challenge links preselect Boarding Party only; players choose their own station and requested roll. There is no automatic score return or campaign damage.

Archive versions 1/2 and the storage key are unchanged. This build accepts `boarding-party` in encounter situations; older builds cannot import cards containing that new value. Keep JSON backups when moving between revisions. See the [station design](boarding-party-design.md) and [remaining owner checks](boarding-party-playtest.md).

## Optional Sites cloud saves

Sites adds explicit private save/restore in GM preparation. Restoring creates an independent local copy. Portable backups embed artwork and still open on Pages; local save formats and travel behavior are unchanged. See [private cloud saves and recovery](campaign-cloud-saves.md) for account isolation, limits, conflict handling, and owner checks.
