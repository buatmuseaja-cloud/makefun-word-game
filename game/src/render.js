// Everything the player sees: the title screen with its how-to-play panel, the forge
// table, and the game-over screen. The playfield is a fixed 1280x720 logical area
// scaled to the window; the same logical coordinates drive input hit-testing.
import { BUTTONS, FIELD, FONT, LAYOUT, PALETTE, WILD, buttonRect, pointInRect, rackTileRect, traySlotRect } from './config.js';
import { CATEGORIES } from './words.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function fitFont(ctx, text, maxWidth, startSize, weight) {
  let size = startSize;
  ctx.font = `${weight} ${size}px ${FONT}`;
  while (size > 12 && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = `${weight} ${size}px ${FONT}`;
  }
  return size;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawTile(ctx, rect, text, opts) {
  const { used = false, wild = false, hinted = false, selected = false } = opts || {};
  ctx.save();
  if (used) {
    ctx.fillStyle = PALETTE.tileUsed;
    ctx.globalAlpha = 0.45;
  } else if (wild) {
    ctx.fillStyle = PALETTE.wild;
  } else {
    ctx.fillStyle = PALETTE.tile;
  }
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 14);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = hinted ? 5 : 3;
  ctx.strokeStyle = hinted ? PALETTE.wild : wild ? PALETTE.wildEdge : PALETTE.tileEdge;
  ctx.stroke();
  if (selected) {
    ctx.lineWidth = 4;
    ctx.strokeStyle = PALETTE.accentSoft;
    roundRect(ctx, rect.x + 3, rect.y + 3, rect.w - 6, rect.h - 6, 11);
    ctx.stroke();
  }
  ctx.fillStyle = wild ? '#5c4300' : used ? PALETTE.muted : PALETTE.tileText;
  const size = fitFont(ctx, text, rect.w - 16, text.length > 4 ? 30 : 40, '800');
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, rect.x + rect.w / 2, rect.y + rect.h / 2 + 2);
  ctx.restore();
}

function drawHearts(ctx, lives, max, x, y) {
  ctx.save();
  ctx.font = `32px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  let text = '';
  for (let i = 0; i < max; i += 1) text += i < lives ? '\u2665' : '\u2661';
  ctx.fillStyle = PALETTE.danger;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawButton(ctx, rect, label, enabled, accent) {
  ctx.save();
  ctx.fillStyle = accent ? PALETTE.forge : PALETTE.button;
  ctx.globalAlpha = enabled ? 1 : 0.45;
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.lineWidth = 2;
  ctx.strokeStyle = accent ? PALETTE.forgeEdge : PALETTE.buttonEdge;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  const size = fitFont(ctx, label, rect.w - 20, 22, '700');
  ctx.font = `700 ${size}px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  ctx.restore();
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth;
    const h = window.innerHeight;
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  function toLogical(px, py) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    return { x: (px * dpr - offsetX) / scale, y: (py * dpr - offsetY) / scale };
  }

  function backdrop() {
    const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    g.addColorStop(0, '#1d1533');
    g.addColorStop(1, PALETTE.backdrop);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Faint anvil sparks: a scatter of dots, purely decorative.
    ctx.fillStyle = 'rgba(242, 201, 76, 0.05)';
    for (let i = 0; i < 40; i += 1) {
      const x = (i * 173) % FIELD.width;
      const y = (i * 311) % FIELD.height;
      ctx.beginPath();
      ctx.arc(x, y, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud(state) {
    ctx.save();
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, FIELD.width, LAYOUT.hudH);
    ctx.fillStyle = PALETTE.panelEdge;
    ctx.fillRect(0, LAYOUT.hudH - 2, FIELD.width, 2);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 18px ${FONT}`;
    ctx.fillText('SCORE', 24, 18);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 30px ${FONT}`;
    ctx.fillText(String(state.score), 24, 40);
    // Streak badge.
    if (state.streak >= 2) {
      const label = `STREAK x${Math.min(1 + Math.floor(state.streak / 2), 5)}  (${state.streak})`;
      ctx.font = `800 20px ${FONT}`;
      const w = ctx.measureText(label).width + 24;
      ctx.fillStyle = PALETTE.accent;
      roundRect(ctx, 190, 14, w, 30, 15);
      ctx.fill();
      ctx.fillStyle = '#241d10';
      ctx.textAlign = 'center';
      ctx.fillText(label, 190 + w / 2, 30);
      ctx.textAlign = 'left';
    }
    // Timer bar.
    const barW = 320;
    const barX = (FIELD.width - barW) / 2;
    ctx.fillStyle = '#0f0c1a';
    roundRect(ctx, barX, 14, barW, 14, 7);
    ctx.fill();
    const frac = Math.max(0, state.timeLeft / 90);
    ctx.fillStyle = frac < 0.2 ? PALETTE.danger : PALETTE.accentSoft;
    if (frac > 0) {
      roundRect(ctx, barX, 14, barW * frac, 14, 7);
      ctx.fill();
    }
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 22px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(`${Math.ceil(state.timeLeft)}s`, FIELD.width / 2, 44);
    drawHearts(ctx, state.lives, 3, FIELD.width - 130, 28);
    ctx.restore();
  }

  function drawCategory(state) {
    const cat = CATEGORIES[state.categoryIndex];
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText(`FORGE A WORD  ·  ${cat.name}`, FIELD.width / 2, LAYOUT.categoryY + 22);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 18px ${FONT}`;
    ctx.fillText(cat.hint, FIELD.width / 2, LAYOUT.categoryY + 48);
    ctx.restore();
  }

  function drawTray(state) {
    ctx.save();
    ctx.fillStyle = PALETTE.tray;
    roundRect(ctx, 240, LAYOUT.trayY - 8, FIELD.width - 480, LAYOUT.trayH + 16, 14);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.trayEdge;
    ctx.stroke();
    const count = Math.max(state.tray.length, 1);
    for (let i = 0; i < count; i += 1) {
      const rect = traySlotRect(i, count);
      if (i < state.tray.length) {
        const tile = state.rack[state.tray[i]];
        drawTile(ctx, rect, tile.text, { wild: tile.wild, selected: true });
      } else {
        ctx.strokeStyle = PALETTE.trayEdge;
        ctx.setLineDash([6, 6]);
        ctx.lineWidth = 2;
        roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }
    ctx.restore();
  }

  function drawFeedback(state) {
    if (!state.feedback || state.elapsed > state.feedback.until) return;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = `800 26px ${FONT}`;
    ctx.fillStyle =
      state.feedback.kind === 'good' ? PALETTE.accentSoft : state.feedback.kind === 'bad' ? PALETTE.danger : PALETTE.muted;
    ctx.fillText(state.feedback.text, FIELD.width / 2, LAYOUT.feedbackY + 22);
    ctx.restore();
  }

  function drawRack(state) {
    for (let i = 0; i < state.rack.length; i += 1) {
      const tile = state.rack[i];
      drawTile(ctx, rackTileRect(i), tile.text, { used: tile.used, wild: tile.wild, hinted: tile.hinted });
    }
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 16px ${FONT}`;
    ctx.fillText('Click tiles to build a word, then FORGE it. Backspace undoes a tile.', FIELD.width / 2, LAYOUT.rackY + LAYOUT.rackTileH + 26);
    ctx.restore();
  }

  function drawButtons(state) {
    drawButton(ctx, buttonRect('forge'), 'FORGE  (Enter)', state.tray.length > 0, true);
    drawButton(ctx, buttonRect('clear'), 'CLEAR  (Bksp)', state.tray.length > 0, false);
    drawButton(ctx, buttonRect('hint'), 'HINT  (H)  −15', state.score >= 15 && !state.hintUsed, false);
  }

  function drawForged(state) {
    ctx.save();
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `700 16px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('FORGED', 24, LAYOUT.forgedY + 16);
    const recent = state.forged.slice(-8);
    ctx.font = `700 22px ${FONT}`;
    let x = 24;
    for (const item of recent) {
      const label = `${item.word} +${item.points}`;
      const w = ctx.measureText(label).width;
      if (x + w > FIELD.width - 24) break;
      ctx.fillStyle = item.multiplier > 1 ? PALETTE.accent : PALETTE.text;
      ctx.fillText(label, x, LAYOUT.forgedY + 52);
      x += w + 28;
    }
    if (state.forged.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `400 18px ${FONT}`;
      ctx.fillText('No words forged yet — your words will line up here.', 24, LAYOUT.forgedY + 52);
    }
    if (state.wildPending) {
      ctx.fillStyle = PALETTE.wild;
      ctx.font = `800 20px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText(`${WILD} A golden wild tile joins your next rack!`, FIELD.width - 24, LAYOUT.forgedY + 16);
    }
    ctx.restore();
  }

  function drawTitle(state, best) {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 92px ${FONT}`;
    ctx.fillText('LEXIFORGE', FIELD.width / 2, 150);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 26px ${FONT}`;
    ctx.fillText('Forge words from syllables — not letters.', FIELD.width / 2, 196);
    // How-to-play panel.
    const px = 290;
    const py = 232;
    const pw = FIELD.width - 580;
    const ph = 300;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, px, py, pw, ph, 16);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 22px ${FONT}`;
    ctx.fillText('HOW TO PLAY', px + 28, py + 40);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 21px ${FONT}`;
    const lines = [
      '1.  A category appears — forge a word that belongs to it.',
      '2.  Click syllable tiles in order:  BA + NA + NA  makes  BANANA.',
      '3.  FORGE a real word to score: 20 points per syllable, times',
      '      your streak multiplier (up to x5). A wrong word costs a heart.',
      '4.  Every 3rd forge in a row deals a golden ★ wild tile — it stands',
      '      for any syllable. Hints cost 15 points. 90 seconds, 3 hearts.',
    ];
    lines.forEach((line, i) => ctx.fillText(line, px + 28, py + 78 + i * 30));
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 18px ${FONT}`;
    ctx.fillText('Click tiles or type — Enter forges, Backspace undoes, H hints, P pauses.', px + 28, py + 78 + 6 * 30);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accentSoft;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('Press Space or click to play', FIELD.width / 2, 592);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `400 20px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, FIELD.width / 2, 632);
    }
    ctx.restore();
  }

  function drawPaused() {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 18, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 56px ${FONT}`;
    ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `400 22px ${FONT}`;
    ctx.fillText('Press P or Space to keep forging', FIELD.width / 2, FIELD.height / 2 + 36);
    ctx.restore();
  }

  function drawOver(state, best) {
    ctx.save();
    ctx.fillStyle = 'rgba(10, 8, 18, 0.72)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // A solid panel holds every line, so no text ever collides with the board behind it.
    const px = 330;
    const py = 140;
    const pw = 620;
    const ph = 430;
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, px, py, pw, ph, 18);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.accent;
    ctx.font = `800 58px ${FONT}`;
    ctx.fillText(state.overReason || 'Game over', FIELD.width / 2, py + 78);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 40px ${FONT}`;
    ctx.fillText(`Final score: ${state.score}`, FIELD.width / 2, py + 148);
    ctx.font = `400 22px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText(
      `${state.forged.length} word${state.forged.length === 1 ? '' : 's'} forged  ·  best streak ${state.bestStreak}  ·  best score ${Math.max(best, state.score)}`,
      FIELD.width / 2,
      py + 196,
    );
    if (state.forged.length > 0) {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `700 22px ${FONT}`;
      ctx.fillText(state.forged.slice(-6).map((f) => f.word).join('  ·  '), FIELD.width / 2, py + 244);
    }
    ctx.fillStyle = PALETTE.accentSoft;
    ctx.font = `800 26px ${FONT}`;
    ctx.fillText('Press Space or R to forge again', FIELD.width / 2, py + 330);
    ctx.restore();
  }

  function draw(state, screen, best) {
    resize();
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    backdrop();
    if (screen === SCREEN_TITLE) {
      drawTitle(state, best);
      return;
    }
    drawHud(state);
    drawCategory(state);
    drawTray(state);
    drawFeedback(state);
    drawRack(state);
    drawButtons(state);
    drawForged(state);
    if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw, resize, toLogical };
}

// Hit-testing helpers shared with the main loop.
export function hitTile(x, y) {
  for (let i = 0; i < 8; i += 1) {
    if (pointInRect(x, y, rackTileRect(i))) return i;
  }
  return -1;
}

export function hitButton(x, y) {
  for (const b of BUTTONS) {
    if (pointInRect(x, y, buttonRect(b.id))) return b.id;
  }
  return null;
}
