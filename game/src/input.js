// Keyboard and mouse input, in the playfield's logical coordinates. The game reads
// actions once a frame; clicks are queued with their logical position so the main loop
// can hit-test them against tiles and buttons.
export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_FORGE = 4;
export const ACTION_CLEAR = 8;
export const ACTION_HINT = 16;
export const ACTION_RESTART = 32;

export function createInput(canvas, toLogical) {
  let actions = 0;
  const clicks = [];

  function onKey(event) {
    const key = event.key;
    if (key === ' ' || key === 'Enter') actions |= ACTION_CONFIRM | ACTION_FORGE;
    else if (key === 'p' || key === 'P' || key === 'Escape') actions |= ACTION_PAUSE;
    else if (key === 'Backspace') actions |= ACTION_CLEAR;
    else if (key === 'h' || key === 'H') actions |= ACTION_HINT;
    else if (key === 'r' || key === 'R') actions |= ACTION_RESTART;
    else return;
    event.preventDefault();
  }

  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const logical = toLogical(event.clientX - rect.left, event.clientY - rect.top);
    clicks.push(logical);
  }

  window.addEventListener('keydown', onKey);
  canvas.addEventListener('pointerdown', onPointer);

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeClicks() {
      return clicks.splice(0, clicks.length);
    },
  };
}
