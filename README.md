# CINDERBOUND — a roguelike deckbuilder (27 cards · 15 floors · 12 enemies · 3 energy)

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zelucian/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/zelucian/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600

Climb a burning spire one room at a time. Every enemy shows its **intent** before it
strikes; every card you draft bends the next fight. On floor 15, **THE ASHEN KING**
ends the run — one way or the other.

## The numbers

- **27 distinct cards** — 3 starter + 10 common + 9 uncommon + 5 rare; attacks, skills
  and powers, costs 0–3, every card upgradeable (+), exhaust and multi-hit included.
- **15-floor branching map**, 3–4 rooms per floor (~50 rooms a run): fights, elites,
  rests, shops, events, treasure — and the boss room that ends the run.
- **12 enemies** — 8 regulars, 3 elites, 1 boss (132 HP) — each with a weighted move
  list shown as an intent badge: attack ×N, block, buff, debuff, smolder, heal.
- **3 energy per turn**, draw 5, hand limit 10, draw/discard/exhaust piles on screen.
- **6 statuses**: Block, Vulnerable (+50% taken), Weak (−25% dealt), Smolder (burning
  damage over time), Strength, Dexterity — plus Thorns.
- **12 relics** (elites, treasure, shop, events), **6 potions** (3 slots), gold economy.
- **Card rewards**: draft 1 of 3 after every fight, or skip to keep the deck lean.
- **Shop**: 5 cards, a relic, a potion, and card removal. **Rest**: heal 30% or upgrade.
  **4 events** with real choices. Win/lose screens with 8 run statistics.
- Starting deck 10 cards, HP 80, gold 99. **Seeded RNG**: `?seed=N` replays a run exactly.
- A greedy autopilot simulation of 300 full runs wins 6% and reaches floor 10.1 on
  average without using shops, potions or upgrades — hard, but beatable with planning.

## How to run

No build step, no network requests, no external assets (art is CSS/emoji, sound is
synthesized WebAudio). Serve the folder and open the game:

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in desktop Chrome. Screenshot scenes: `?shot=cover|map|shop|boss`.

## Controls

- **Mouse**: click a card to play it; targeted cards then glow every enemy — click one.
  Click potions to use them, glowing map rooms to enter, End Turn to pass.
- **Keyboard**: `1`–`9` select/play hand cards, `Enter`/`Space` ends the turn (or starts
  a run), `D` views your deck, `Esc` cancels targeting / closes panels.

## Files

- `game/index.html` — page shell; loads `game/src/main.js` and `game/src/style.css`.
- `game/src/cards.js` — 27 cards, 12 relics, 6 potions as data; rules text is generated
  from the same effect lists the engine executes.
- `game/src/enemies.js` — 12 enemies and their intent move lists; encounter tables.
- `game/src/map.js` — 15-floor branching room map generation.
- `game/src/engine.js` — pure run/combat/reward/shop/rest/event logic (no DOM).
- `game/src/render.js` — DOM rendering of every screen from engine state.
- `game/src/main.js` — mouse + keyboard input wiring.
- `game/src/shots.js` — deterministic staged screenshot scenes.
- `game/src/audio.js` — WebAudio synth sound effects. `game/src/random.js` — seeded RNG.
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`.
- `serve.ts` — tiny static server for local play. `shots.json` — screenshot list.
- `screenshots/` — 4 real 1280×720 renders (cover = mid-combat). `vendor/makefun-game.ts`
  is the kit library, unchanged. `LICENSE` — MIT.

---

Built for the make.fun bounty: https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?ref=182mp9cr
