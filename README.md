# RIVER ATLAS — 5 Fishing Spots, 15 Fish, 6 Lures, 1 Boss Catfish

[![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/berkahmuse/fishing-river-atlas-1213/rank.svg)](https://make.fun/c/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/berkahmuse/fishing-river-atlas-1213/reward.svg)](https://make.fun/c/best-fishing-game-20261213-1200)

Entry for the make.fun bounty [Make the best fishing game](https://make.fun/c/best-fishing-game-20261213-1200).

A complete, original, offline fishing game in static files (`game/index.html`, no network, keyboard + mouse):

- **Top-down river map** with 5 spots — Kite Rapids, Lantern Deep Pool, Firefly Marsh, Veil Falls, Amber River Mouth — each with its own species, weather, flow and depth band.
- **6 lures + 4 rods** in a coin shop; every species has a favourite lure and preferred depth.
- **Visible underwater fish AI**: fish cruise, notice a well-matched lure, chase it, nibble, then bite — strike in the window.
- **Stamina duel**: hooked fish run left / right / deep in telegraphed patterns; lean against the run, manage drag and tension (green zone tires it, red snaps the line).
- **15 species + OLD LANTERN, the boss catfish**, a 16-slot species journal, sell/release, a day log that shows what the day was worth, and 5 daily quests.
- Procedural WebAudio (river, marimba, cast/plop/bite/reel/catch) with mute, pause, new-day restart and a help panel.

## Run

```sh
node serve.ts            # serves game/ on http://localhost:8112
MAKEFUN_OUTPUT_DIR=out node main.ts   # writes out/dossier.json + copies game/ and screenshots/
```

Screenshots in `screenshots/` are real browser renders of the game (`?shot=map|chase|catch|shop&seed=7`, see `shots.json`).

MIT licensed. Original art, names and sounds — drawn and synthesized in code, no assets.
