# Void & Steel — Quest (offline) v0.2.0

Solo / co-op Quest mode for **Void & Steel** (Black Bunny Studios). 2–4 heroes explore a site room by room while a threat deck and a rule-based AI run the enemy. Heroes level up (1–5), pick skills, buy gear with Renown and roll for injuries when taken out.

It runs entirely in the browser and works with no internet once installed.

## Install on an iPad (do this before the trip, on Wi-Fi)
1. Open the site's HTTPS address in **Safari**.
2. Share → **Add to Home Screen**.
3. Open it **from the home-screen icon** once while still online; the badge top right turns green: **Offline-ready**.
4. Always play from the home-screen icon. Its saves are separate from Safari's.

Back up your company from **Company → Backup and data → Export backup** now and then.

## Files
| File | What it is |
|---|---|
| `index.html` | The whole game: data, rules, AI, UI |
| `sw.js` | Service worker that caches the app for offline play. Bump `VERSION` whenever a file changes |
| `manifest.webmanifest`, `icon-*.png` | Home-screen app metadata and icons |

All unit stats are the first-pass placeholders from the Faction & Unit Design Bible.

## Campaign (v0.2.0)
Company screen → **Campaign**: pick an enemy, a length (5, 8 or 12 missions) and a difficulty. Each mission takes about 30 minutes; between missions you choose one of two jobs and its reward (Renown, rare gear, resupply or intel). Losing a mission raises enemy pressure (+12% enemies per point) but the campaign goes on. It ends with a boss fight aboard the enemy flagship, which you can retry until you win.
