# Void & Steel — Quest (offline) v0.5.0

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
| `quest3d.js` | The 3D view: three.js r187 bundled with `quest3d.src.js` (esbuild, minified). Rebuild: `npx esbuild quest3d.src.js --bundle --minify --format=iife --outfile=quest3d.js` |
| `quest3d.src.js` | Source of the 3D view |
| `sw.js` | Service worker that caches the app for offline play. Bump `VERSION` whenever a file changes |
| `manifest.webmanifest`, `icon-*.png` | Home-screen app metadata and icons |

All unit stats are the first-pass placeholders from the Faction & Unit Design Bible.

## Campaign (v0.5.0)
Company screen → **Campaign**: pick an enemy, a length (5, 8 or 12 missions) and a difficulty. Each mission takes about 30 minutes; between missions you choose one of two jobs and its reward (Renown, rare gear, resupply or intel). Losing a mission raises enemy pressure (+12% enemies per point) but the campaign goes on. It ends with a boss fight aboard the enemy flagship, which you can retry until you win.

## Vowguard Orders (v0.5.0)
A sixth faction: gene-forged knights in heavy plate — few, elite, and sworn to a foe. Faction skill **Sworn Vow** (once per round, every hero gets +1 to hit one enemy). Each Vowguard hero belongs to an **Order**, picked on the company screen, which grants one more skill: Order of the Bastion (Brace), Red Vow (Red Thirst), Grave Wardens (Unbroken), Pilgrim Blades (Vanguard), Hunt Vigil (Purge), Storm Riders (Outrider). Fighting the Vowguard, each quest draws one Order and its twist.

## 3D view (v0.5.0)
Tap **⬢ 3D view** under the map. The site is drawn as a tabletop: walls, crates, pillars, vents, the reactor core and the bridge console, with 3D miniatures for every hero and enemy. Drag to turn, two fingers to pan and zoom, tap a hex or figure to act exactly as on the 2D map, double-tap to look closer. **◎ Hero** centres on the selected hero; the camera follows enemies as they act. The choice is remembered.

## Dice tray (v0.6.0)
Every attack rolls its dice on screen: **to hit**, then the target's **block** (armour) roll, then any special saves (Regrowth, shields) and the **Grit** test against Shock. Colours: green = hit, gold = natural 6, grey = miss, blue = blocked/saved, red = wound, purple ⚡ = rending. ↻ marks a re-roll, ×N a burst weapon.
- Tap the tray to skip the rolls in progress.
- Side panel: **🎲 Dice** cycles Normal / Fast / Off; **🔊 Sound** toggles the dice clatter.
- Enemy turns wait for their dice to finish, so you can watch each one land.

## Home screen and saved companies (v0.7.0)
The game opens on a welcome screen. From there you can resume your quest, open your company, start a new company, import a backup or read how to play. Tap **⌂ Home** (or the title) from any screen to get back to it.
- **Start a new company** keeps your current one. It moves to *Saved companies* on the home screen, along with any quest in progress, and **Play ▶** switches back to it.
- **Delete** removes a saved company for good, after a confirmation.
- Export a backup covers the current company only. Switch to another company to back it up too.

