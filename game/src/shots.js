// The screenshot scenes behind ?shot=start|play|forge|end. Each one plays the real
// rules forward from a fresh world with a fixed seed, steered by a simple autopilot
// that forges the target word whenever it can, so every frame is what a short game
// really looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_GOOD, EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Forge the current target word: click its tiles in order, then FORGE. */
function forgeTarget(world) {
  const tiles = world.targetTiles();
  if (!tiles) return false;
  for (const index of tiles) world.selectTile(index);
  return world.forge() === EVENT_GOOD;
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Unknown names stage the title scene.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'start') {
    for (let i = 0; i < 3 / STEP; i += 1) world.step(STEP, true);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  if (name === 'play') {
    // Forge two words, then leave a third word half-built in the tray.
    forgeTarget(world);
    forgeTarget(world);
    const tiles = world.targetTiles();
    if (tiles) {
      for (let i = 0; i < tiles.length - 1; i += 1) world.selectTile(tiles[i]);
    }
    for (let i = 0; i < 2 / STEP; i += 1) world.step(STEP, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'forge') {
    // Build a streak first, then forge a long word for a big multiplier popup.
    forgeTarget(world);
    forgeTarget(world);
    forgeTarget(world);
    forgeTarget(world);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  // end: forge a couple of words first, so the game-over panel has a score and a
  // forged list to show, then burn the clock until the game is over.
  forgeTarget(world);
  forgeTarget(world);
  world.state.timeLeft = 4;
  for (let i = 0; i < 5 / STEP; i += 1) {
    if (world.step(STEP, false) & EVENT_OVER) break;
  }
  const over = world.state.over;
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
