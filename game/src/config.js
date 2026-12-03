// Every tuning number, colour and layout measurement in one place. The playfield is a
// fixed 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const GAME = {
  seconds: 90,
  lives: 3,
  rackSize: 8,
  hintCost: 15,
  maxMultiplier: 5,
  /** A golden wild tile appears in the rack after this many correct forges in a row. */
  wildEvery: 3,
};

/** Points for a forged word: 20 per syllable, times the streak multiplier. */
export function wordPoints(syllables, multiplier) {
  return 20 * syllables * multiplier;
}

/** Streak multiplier: +1 every two consecutive correct forges, capped. */
export function streakMultiplier(streak) {
  return Math.min(1 + Math.floor(streak / 2), GAME.maxMultiplier);
}

export const WILD = '\u2605';

export const PALETTE = {
  backdrop: '#14101f',
  panel: '#221b33',
  panelEdge: '#3d3358',
  tile: '#f2e8c9',
  tileEdge: '#b09a5e',
  tileText: '#241d10',
  tileUsed: '#4a3f66',
  wild: '#f2c94c',
  wildEdge: '#d9a400',
  tray: '#1d1830',
  trayEdge: '#4a3f66',
  accent: '#f2c94c',
  accentSoft: '#8fd3a8',
  danger: '#e5534b',
  text: '#f4efe2',
  muted: '#a89ec4',
  button: '#3d3358',
  buttonEdge: '#6b5a94',
  forge: '#2e7d4f',
  forgeEdge: '#8fd3a8',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'lexiforge.best';

// ---- layout (shared by the renderer and the input hit-testing) ----
export const LAYOUT = {
  hudY: 0,
  hudH: 56,
  categoryY: 76,
  categoryH: 58,
  trayY: 158,
  trayH: 92,
  feedbackY: 268,
  rackY: 330,
  rackTileW: 118,
  rackTileH: 104,
  rackGap: 18,
  buttonsY: 478,
  buttonH: 56,
  forgedY: 566,
  forgedH: 120,
};

export function rackTileRect(index) {
  const total = GAME.rackSize * LAYOUT.rackTileW + (GAME.rackSize - 1) * LAYOUT.rackGap;
  const x0 = (FIELD.width - total) / 2;
  return {
    x: x0 + index * (LAYOUT.rackTileW + LAYOUT.rackGap),
    y: LAYOUT.rackY,
    w: LAYOUT.rackTileW,
    h: LAYOUT.rackTileH,
  };
}

export function traySlotRect(index, count) {
  const w = 104;
  const gap = 12;
  const total = Math.max(count, 1) * w + (Math.max(count, 1) - 1) * gap;
  const x0 = (FIELD.width - total) / 2;
  return { x: x0 + index * (w + gap), y: LAYOUT.trayY, w, h: LAYOUT.trayH };
}

export const BUTTONS = [
  { id: 'forge', label: 'FORGE  (Enter)', x: 440, w: 200 },
  { id: 'clear', label: 'CLEAR  (Bksp)', x: 660, w: 180 },
  { id: 'hint', label: 'HINT  (H)  −15', x: 860, w: 180 },
];

export function buttonRect(id) {
  const b = BUTTONS.find((item) => item.id === id);
  return { x: b.x, y: LAYOUT.buttonsY, w: b.w, h: LAYOUT.buttonH };
}

export function pointInRect(x, y, rect) {
  return x >= rect.x && x < rect.x + rect.w && y >= rect.y && y < rect.y + rect.h;
}
