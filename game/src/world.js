// The game itself, with no browser in it: a pure state machine the renderer paints and
// the smoke test drives headlessly. LEXIFORGE: forge words from syllable tiles.
//
// Each round shows a category (ANIMAL, FRUIT, ...) and a rack of syllable tiles dealt
// around one target word from that category, so a word is always forgeable. Click tiles
// in order to build a word in the forge tray, then FORGE it: a word from the category
// scores 20 points per syllable times the streak multiplier (up to x5); anything else
// costs a heart. Three hearts, 90 seconds. Every third correct forge in a row deals a
// golden wild tile that stands for any syllable.
import { CATEGORIES } from './words.js';
import { GAME, STEP, WILD, streakMultiplier, wordPoints } from './config.js';

export const EVENT_NONE = 0;
export const EVENT_GOOD = 1;
export const EVENT_BAD = 2;
export const EVENT_OVER = 4;
export const EVENT_HINT = 8;

function pick(random, n) {
  return Math.floor(random() * n);
}

function shuffle(random, array) {
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = pick(random, i + 1);
    const tmp = array[i];
    array[i] = array[j];
    array[j] = tmp;
  }
  return array;
}

export function createWorld(random) {
  const state = {
    score: 0,
    lives: GAME.lives,
    timeLeft: GAME.seconds,
    streak: 0,
    bestStreak: 0,
    categoryIndex: 0,
    target: null,
    rack: [],
    tray: [],
    forged: [],
    feedback: { text: 'Forge a word from the category above!', kind: 'info', until: 0 },
    over: false,
    overReason: '',
    wildPending: false,
    hintUsed: false,
    elapsed: 0,
  };

  function category() {
    return CATEGORIES[state.categoryIndex];
  }

  function dealRack() {
    const cat = category();
    let target = cat.words[pick(random, cat.words.length)];
    if (state.target && cat.words.length > 1) {
      while (target.word === state.target.word) target = cat.words[pick(random, cat.words.length)];
    }
    state.target = target;
    const tiles = target.parts.map((text) => ({ text, used: false, wild: false, hinted: false }));
    // Distractors: syllables from other words in the same category.
    const pool = [];
    for (const w of cat.words) {
      if (w.word === target.word) continue;
      for (const part of w.parts) pool.push(part);
    }
    while (tiles.length < GAME.rackSize && pool.length > 0) {
      tiles.push({ text: pool.splice(pick(random, pool.length), 1)[0], used: false, wild: false, hinted: false });
    }
    if (state.wildPending) {
      tiles[tiles.length - 1] = { text: WILD, used: false, wild: true, hinted: false };
      state.wildPending = false;
    }
    shuffle(random, tiles);
    state.rack = tiles;
    state.tray = [];
    state.hintUsed = false;
  }

  function newCategory() {
    let next = pick(random, CATEGORIES.length);
    while (CATEGORIES.length > 1 && next === state.categoryIndex) next = pick(random, CATEGORIES.length);
    state.categoryIndex = next;
  }

  function setFeedback(text, kind, seconds) {
    state.feedback = { text, kind, until: state.elapsed + seconds };
  }

  function matchWord(parts) {
    for (const candidate of category().words) {
      if (candidate.parts.length !== parts.length) continue;
      let ok = true;
      for (let i = 0; i < parts.length; i += 1) {
        if (parts[i] !== WILD && parts[i] !== candidate.parts[i]) { ok = false; break; }
      }
      if (ok) return candidate;
    }
    return null;
  }

  /** Rack indices, in order, that spell the target word (for the screenshot autopilot). */
  function targetTiles() {
    const used = new Set();
    const out = [];
    for (const part of state.target.parts) {
      for (let i = 0; i < state.rack.length; i += 1) {
        if (used.has(i) || state.rack[i].used) continue;
        if (state.rack[i].text === part || state.rack[i].wild) {
          used.add(i);
          out.push(i);
          break;
        }
      }
    }
    return out.length === state.target.parts.length ? out : null;
  }

  const world = {
    state,

    reset() {
      state.score = 0;
      state.lives = GAME.lives;
      state.timeLeft = GAME.seconds;
      state.streak = 0;
      state.bestStreak = 0;
      state.categoryIndex = pick(random, CATEGORIES.length);
      state.target = null;
      state.forged = [];
      state.over = false;
      state.overReason = '';
      state.wildPending = false;
      state.elapsed = 0;
      state.feedback = { text: 'Forge a word from the category above!', kind: 'info', until: 0 };
      dealRack();
    },

    selectTile(index) {
      if (state.over || index < 0 || index >= state.rack.length) return false;
      const tile = state.rack[index];
      if (tile.used) return false;
      tile.used = true;
      state.tray.push(index);
      return true;
    },

    unselectLast() {
      const index = state.tray.pop();
      if (index === undefined) return false;
      state.rack[index].used = false;
      return true;
    },

    clearTray() {
      for (const index of state.tray) state.rack[index].used = false;
      state.tray = [];
    },

    hint() {
      if (state.over || state.hintUsed || state.score < GAME.hintCost) return EVENT_NONE;
      // Highlight the rack tile holding the next syllable of the target word.
      const inTray = new Set(state.tray);
      for (const part of state.target.parts) {
        let done = false;
        for (let i = 0; i < state.rack.length; i += 1) {
          if (inTray.has(i) || state.rack[i].used) continue;
          if (state.rack[i].text === part || state.rack[i].wild) {
            state.rack[i].hinted = true;
            done = true;
            break;
          }
        }
        if (done) break;
      }
      state.score = Math.max(0, state.score - GAME.hintCost);
      state.hintUsed = true;
      setFeedback(`Hint: the next syllable glows gold. (−${GAME.hintCost})`, 'info', 2.5);
      return EVENT_HINT;
    },

    forge() {
      if (state.over || state.tray.length === 0) return EVENT_NONE;
      const parts = state.tray.map((i) => state.rack[i].text);
      const word = parts.join('');
      const found = matchWord(parts);
      if (found) {
        const multiplier = streakMultiplier(state.streak);
        const points = wordPoints(found.parts.length, multiplier);
        state.score += points;
        state.streak += 1;
        state.bestStreak = Math.max(state.bestStreak, state.streak);
        state.forged.push({ word: found.word, points, multiplier });
        setFeedback(
          `${found.word}  +${points}${multiplier > 1 ? `  (x${multiplier} streak!)` : ''}`,
          'good',
          2.5,
        );
        if (state.streak % GAME.wildEvery === 0) state.wildPending = true;
        newCategory();
        dealRack();
        return EVENT_GOOD;
      }
      state.lives -= 1;
      state.streak = 0;
      setFeedback(`"${word}" is not a ${category().name} word. −1 heart.`, 'bad', 2.5);
      world.clearTray();
      if (state.lives <= 0) {
        state.over = true;
        state.overReason = 'Out of hearts!';
        return EVENT_BAD | EVENT_OVER;
      }
      return EVENT_BAD;
    },

    step(dt, paused) {
      if (state.over || paused) return EVENT_NONE;
      state.elapsed += dt;
      state.timeLeft -= dt;
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        state.over = true;
        state.overReason = 'Time up!';
        return EVENT_OVER;
      }
      return EVENT_NONE;
    },

    targetTiles,
    category,
  };

  world.reset();
  return world;
}

// Re-exported so the smoke test and shots can advance the world in fixed steps.
export { STEP };
