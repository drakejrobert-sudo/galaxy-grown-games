---
name: galaxy-playtest
description: Verify Galaxy Grown games and maps in a browser, compare visual/performance evidence, and prepare an honest PR playtest record after player-facing changes.
---

# Engineering playtest

Read [AGENTS.md](../../../AGENTS.md) for acceptance and mobile-access constraints. Use Node matching `package.json`. Run `npm test` and `npm run build`; these are not browser QA.

## Setup

Use available Playwright, browser tools or manual control. Serve with `npm run dev -- --host 127.0.0.1`; use `npm run preview -- --host 127.0.0.1` for the production build. Open the printed URL including `/galaxy-grown-games/`. Report unreachable browsers; do not repeat the known mobile-to-local failure path.

Capture baseline screenshots before visual edits. Use isolated contexts so QA never overwrites a real GM save. When Playwright is installed, run `node scripts/browser-polish-check.cjs`. Optional `PLAYWRIGHT_MODULE` points to an existing installation; `BASE_URL` and `QA_OUTPUT` override URL/output. No personal path is hard-coded.

## Galactiquarium

- Run `node scripts/browser-galactiquarium-check.cjs` for layout, audio graph, lifecycle and fallback. Set `FULL_RUN=1` for a real-time peaceful win. Run `node scripts/browser-reef-defense.cjs` for the invasion and starvation checks. This second script accelerates the animation clock. Report it separately from real-time reaction and frame pacing.
- Set `BASE_URL` to the served Pages base ending in `/galaxy-grown-games/` or the Sites root ending in `/`. Use separate `QA_OUTPUT` directories. Inspect captures at phone size. Verify warning and target readability, shop lock, free misses and returning to feeding without a stray purchase. Check audio and Silent Mode on physical Safari separately.

## Affected flows

- Shared game changes: all eight combinations; actual applicable controls, pause/resume, resize, retry, results and copy. For mechanics, include all bands with/without Natural 1. Synthetic state fixtures test rendering, not earned scores or balance.
- Map: pointer/keyboard selection, scroll/focus through updates, connected course, explicit advance, encounter pause/resolution and arrival. Visit linked maps without altering travel. Check reference markers, presentation privacy, background precedence/failure, reload, export/import and campaign isolation.
- Layout: desktop and 320/390px, plus around 616px for Bomber controls. Check overflow, clipped controls, warnings, console errors and framework overlays. Canvas work requires screenshot inspection. Label emulated touch separately from actual iPhone/iPad Safari.
- Performance: same mode/browser/viewport/sample duration before and after. Measure asset transfers and frame intervals separately from simulation time. Do not profile during builds/tests. Record pauses/stalls; desktop traces are not device performance evidence. Consult [performance decisions](../../../docs/performance-decisions.md) before speculative optimization.

## Evidence

Record revision, environment, exact flows, screenshots, failures and skipped checks. Include limitations and a short owner checklist in the PR, with `Closes #N` for completed issues and `Refs #N` for broader issues only partially addressed. Track remaining checks in a follow-up issue. Do not conflate engineering results with owner acceptance or physical-device coverage; do not merge or deploy except as authorized by the repository release workflow.
