# LEXIFORGE — forge words from syllables

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/buatmuseaja-cloud/makefun-word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/buatmuseaja-cloud/makefun-word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game people want to play — with a twist: **you forge words from syllable
tiles, not letters.**

## The wordplay

Each round shows a category — ANIMAL, FRUIT, SPACE, MUSIC, OCEAN or FOOD — and a
rack of eight syllable tiles dealt around one word from that category, so a word is
always forgeable. Click tiles in order to build a word in the forge tray
(`BA + NA + NA` makes `BANANA`), then hit **FORGE**.

- A real word from the category scores **20 points per syllable, times your streak
  multiplier** (up to ×5 — the multiplier grows every two correct forges in a row).
- A wrong word costs **one heart**. Three hearts, **90 seconds** on the clock.
- Every **3rd correct forge in a row** deals a golden ★ **wild tile** into your next
  rack — it stands for any syllable.
- **H** buys a hint (the next syllable glows gold) for 15 points.

## Controls

- **Click** tiles to build a word · **Enter** forges · **Backspace** undoes a tile
- **H** hint (−15) · **P** pause · **R** restart · **Space** start / play again
- Mouse and keyboard both work; no install, no network, runs from static files.

## Play

```sh
node serve.ts   # then open http://localhost:8080
```

`main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and
writes `/output/dossier.json` with the vendored make.fun library.

## Files

- `game/index.html` — the page; `game/src/` — the game, one module per concern:
  `config.js` (tuning, palette, layout), `words.js` (60 words in 6 categories,
  split into syllables), `random.js` (seeded RNG), `world.js` (rules, pure),
  `input.js`, `render.js`, `sound.js` (WebAudio synth, no audio files),
  `shots.js` (the four screenshot scenes), `main.js` (boot and loop).
- `screenshots/` — four real renders of the game in desktop Chrome.
- `main.ts`, `serve.ts`, `shots.json`, `LICENSE` (MIT).

Built from scratch for the make.fun word-game bounty.

---

<sub>Entered on [make.fun](https://make.fun/?ref=39f143c3&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
