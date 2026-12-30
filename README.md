# Project X-15

A desktop browser flight simulator of the X-15 research flights: captive carry under the NB-52, drop, XLR99 ignition and boost, ballistic apex, re-entry, and landing on Rogers Dry Lake.

- Site: [projectx15.com](https://projectx15.com)
- Contact: contact@projectx15.com
- Plan: [docs/PLAN.md](docs/PLAN.md)

## Status

**M1 — physics core** (in progress). Flyable greybox build:

- 6-DOF rigid body, fixed 120 Hz RK4 in a Web Worker, flat Earth with altitude-dependent gravity
- US Standard Atmosphere 1976 (0–86 km) with an exponential tail above
- XLR99: ignition delay, 50–100 % throttle, altitude-dependent thrust, ~88 s burn
- H2O2 reaction controls, stability augmentation (pitch/roll/yaw dampers)
- Aero coefficients by Mach in `src/data/x15-aero.json` — **approximate placeholders**, to be replaced with NASA data
- Greybox X-15 and B-52, text HUD, chase / cockpit / side cameras

Magenta guide boxes (toggle with G, switch profile with J) mark the ideal flight path; the next box is yellow. Paths are recorded from the autopilot profile flights (`npm run gen-profiles`).

Headless tests check the M1 gate against real profiles: an altitude flight peaking at 320,000–380,000 ft (cf. flight 91, 354,200 ft) and a speed flight reaching Mach 5.2–6.5.

## Clean view

Every panel is hidden on load. The view shows only speed and altitude (not in the cockpit, which has gauges) and one line of text when the pilot must act: release, ignite, a warning, gear, paused (`src/ui/prompt.ts`). The menu button (or **Esc**) shows or hides the flight guide, controls, flight data, speed and altitude, and records; it fades out when the mouse is still. Panels reset to hidden on each visit, except a flight guide the pilot turned on.

## Record challenge

A panel (menu → Records and totals) tracks two goals on every full flight from the B-52, with best-ever marks saved in the browser:

- **Altitude — 354,200 ft** (Joe Walker, flight 91, 22 Aug 1963). Fly the altitude profile.
- **Speed — Mach 6.04** (Bob White, 9 Nov 1961, the standard X-15's best). Fly the speed profile: pull up to 25°, ease into a 3° climb at 82,000 ft, full throttle to burnout. A near-perfect flight only just makes it.
- **Mach 6.70** (Pete Knight, flight 188, 3 Oct 1967) is shown locked: it needs the X-15A-2 with drop tanks.

`record_matched` fires to GA4 when a record is matched. Practice scenarios do not count.

## Collective flight stats

The panel above the record challenge shows totals across **all players**, refreshed every minute and on each flight end:

- **Flights** — counted once the X-15 leaves the B-52 (or a practice scenario starts free)
- **Landings** — clean landings on the gear; belly landings are listed separately as damaged
- **Crashes** — total, broken down by type: airframe overload, hard landing, sideways touchdown, off the lakebed, gear-up impact, ventral fin strike, flown into the ground
- **Landed %** — clean landings per flight

Stored in Cloudflare D1 behind a Pages Function (`functions/api/stats.ts`; `GET` returns totals, `POST {"event": …}` adds one). One-time setup:

```bash
npx wrangler d1 create projectx15-stats
npx wrangler d1 execute projectx15-stats --remote --file migrations/0001_stats.sql
```

Then in the Cloudflare dashboard: Pages project → Settings → Bindings → add a D1 binding named `DB` pointing at `projectx15-stats`, and redeploy. Until then the panel shows "Loading flight totals…".
## Scoring and leaderboard

Every flight is graded out of 1,000 when it ends (`src/scoring/score.ts`), and the score screen shows the breakdown and letter grade (S ≥ 900, A ≥ 800, B ≥ 650, C ≥ 500, D ≥ 300, F):

| Part | Max | How |
| --- | --- | --- |
| Performance | 350 | Best of peak altitude vs 354,200 ft or peak Mach vs 6.04 |
| Records matched | 100 | 50 per X-15 record matched |
| Profile tracking | 200 | RMS distance from the closer guide-box profile (0 km = full, 20 km = none) |
| G limits | 50 | Full to 5 g, zero at 8 g |
| Landing | 300 | 120 for landing intact + sink rate, touchdown speed (~195 kt) and landing on the lakebed. Belly landing: 40. |

A crash halves the total. The homepage shows the top 10 pilots; name entry is on the same screen. Practice scenarios are graded but not ranked.

The global board is `functions/api/leaderboard.ts` (Cloudflare Pages Function). **One-time setup:** create a KV namespace and bind it to the Pages project as `LEADERBOARD`. The server recomputes each score from the submitted flight stats and rejects impossible values, but stats come from the browser, so treat it as a casual board, not tamper-proof. Without the binding (or on `npm run dev`) scores fall back to this browser's localStorage.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm test         # physics + profile tests
npm run build    # production build in dist/
```

## Controls

| Input | Action |
| --- | --- |
| W / S or ↑ / ↓ | Pitch (S = nose up) |
| A / D or ← / → | Roll |
| Q / E | Yaw |
| X / Z | Throttle up / down |
| Space | Release from the B-52 |
| I / O | Ignite / shut down the XLR99 |
| R / F | Reaction controls / stability augmentation on-off |
| L / K | Landing gear down · jettison ventral fin (both one-way, do both before landing) |
| C | Camera: chase, cockpit, pilot view (no cockpit drawn), side |
| G / J | Guide boxes on/off · switch guide profile (altitude / speed) |
| B | Flight guide on/off (step-by-step help, Enter to continue) |
| T / P / N | Time scale, pause, new flight |
| H / U / Esc | Controls list, flight data, menu |
| Y | Highlights replay (in replay: [ / ] skip, P pause, T speed, C camera) |
| Gamepad | Sticks fly, triggers throttle, A ignite, Y release |

## Layout

```
src/physics/   atmosphere, aircraft data, engine, 6-DOF sim, autopilot
src/data/      aero coefficient tables, recorded guide profiles (JSON)
src/worker/    fixed-step physics loop and message protocol
src/render/    Three.js scene (floating origin) and greybox models
src/input/     keyboard + Gamepad API
src/ui/        HUD
tests/         unit tests and headless flight profiles
```

## Flight guide

A step-by-step coach for first-time pilots, modelled on the lessons in Fly Kai Tak (`src/ui/coach.ts`). It is off by default; **B** turns it on or off (remembered), **Skip guide** hides it for the current flight, `?guide=0` / `?guide=1` override it. Thirteen steps follow the active guide-box profile: drop, ignite, throttle, pull-up, boost, coast, re-entry, glide to the lake, ventral fin, gear, flare, rollout. Each step shows a live meter with its target zone, amber warnings in plain words, and moves on when the aircraft does what it asked. It picks up at the matching step in a practice scenario, and a crash shows a tip for what went wrong.

## Practice scenarios

Add `?scenario=landing`, `landing-gear-up`, `highalt` or `dive` to the URL to start somewhere other than the B-52. `M` mutes sound; `U` shows the flight data.

## History pages (SEO)

Static pages at `/history/` (overview, origins, aircraft, flight profile, pilots, records, accidents, legacy, timeline, FAQ) with a menu on the homepage. Content lives in `scripts/history/content.ts` (pages, timeline milestones, FAQ); `npm run gen-history` renders `history/**/index.html` and `public/sitemap.xml`. Commit the output: `tests/history.test.ts` fails if it is stale, and also checks titles, descriptions, canonical URLs, JSON-LD and internal links. Vite builds them as extra entry points. Bump `LASTMOD` when content changes.

## Analytics

GA4 (`G-36Q83P4LEH`, via Google tag gateway on Cloudflare). Events are fired from telemetry changes in `src/analytics.ts`, once per flight:

| Event | When | Key params |
| --- | --- | --- |
| `flight_start` | Page load or new flight (N) | `flight_number`, `scenario` |
| `b52_release` | Drop from the B-52 | `altitude_ft`, `mach`, `flight_time_s` |
| `engine_ignition` / `engine_shutdown` / `engine_burnout` | XLR99 state change | as above (+ `propellant_kg` on shutdown) |
| `mach_milestone` | Mach 1–6 first reached | `milestone` |
| `altitude_milestone` | 100k, 200k, 264k (astronaut wings), 300k, 350k ft | `milestone_ft` |
| `gear_down`, `ventral_jettison` | Landing prep | as above |
| `flight_end` | Landed or crashed | `outcome`, `max_mach`, `max_altitude_ft`, `max_g`, `crash_reason`, `touchdown_kt`, `sink_fps` |
| `camera_change` | C key | `camera` |
| `history_menu_click` | Homepage history menu link | `page` |
| `panel_toggle` | Panel shown or hidden from the menu or by key | `panel`, `on` |
| `record_matched` | Altitude or speed record matched | `record`, `value` |
| `guide_start` / `guide_step` / `guide_complete` / `guide_skip` / `guide_crash` | Flight guide progress | `step`, `index`, `reason` |
