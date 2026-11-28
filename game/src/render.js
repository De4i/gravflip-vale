// Drawing: a dusk sky, both islands in flat colours with block detail, the walker (upside down when
// gravity is), the aimed cell, the HUD (crystals, score, gravity, hotbar) and the title, pause, win and
// lost cards over the vale.
import { BLOCKS, CRYSTAL, EMBER, HOTBAR, PLAYER, TILE, VIEW } from './config.js';
import { MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
const MUTED = '#b9afd4';
const ACCENT = '#5ce7ff';

export function formatScore(n) {
  return String(Math.floor(n)).padStart(4, '0');
}

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** A cheap stable hash of a cell, for dithering blocks. */
function shade(x, y, seed) {
  let n = (x * 374761393 + y * 668265263 + seed * 2147483647) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  function roundRect(x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  function drawSky(time) {
    const sky = g.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#0c0a1d');
    sky.addColorStop(0.45, '#241a3c');
    sky.addColorStop(0.8, '#432f56');
    sky.addColorStop(1, '#6a4058');
    g.fillStyle = sky;
    g.fillRect(0, 0, VIEW.width, VIEW.height);

    for (let i = 0; i < 130; i += 1) {
      const x = (shade(i, 1, 7) * VIEW.width * 1.2 - (time * 3) % VIEW.width + VIEW.width) % VIEW.width;
      const y = shade(i, 2, 9) * VIEW.height * 0.72;
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time * 1.3 + i));
      g.fillStyle = `rgba(220,214,255,${(0.18 + shade(i, 3, 4) * 0.5) * twinkle})`;
      const size = shade(i, 4, 5) < 0.9 ? 1.4 : 2.4;
      g.fillRect(x, y, size, size);
    }

    // A ringed planet low in the sky, and drifting mist between the islands.
    const px = 1010;
    const py = 135;
    g.save();
    g.translate(px, py);
    g.rotate(-0.25);
    g.strokeStyle = 'rgba(226,190,255,0.28)';
    g.lineWidth = 9;
    g.beginPath();
    g.ellipse(0, 0, 128, 30, 0, 0, Math.PI * 2);
    g.stroke();
    g.restore();
    g.fillStyle = 'rgba(232,196,255,0.2)';
    g.beginPath();
    g.arc(px, py, 74, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(160,210,255,0.12)';
    for (let i = 0; i < 3; i += 1) {
      g.beginPath();
      g.ellipse(px + i * 8 - 12, py + i * 14 - 14, 60 - i * 12, 12, 0.15, 0, Math.PI * 2);
      g.fill();
    }
  }

  function blockColor(id, x, y, wx, wy) {
    const base = BLOCKS[id].color;
    const n = shade(wx, wy, 11);
    const lift = n < 0.2 ? -18 : n > 0.82 ? 14 : 0;
    return shift(base, lift);
  }

  function shift(hex, amount) {
    const value = Number.parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, ((value >> 16) & 255) + amount));
    const gr = Math.max(0, Math.min(255, ((value >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (value & 255) + amount));
    return `rgb(${r},${gr},${b})`;
  }

  function drawTiles(game, time) {
    const { world, camera } = game;
    const x0 = Math.floor(camera.x / TILE) - 1;
    const y0 = Math.floor(camera.y / TILE) - 1;
    for (let y = y0; y <= y0 + VIEW.height / TILE + 2; y += 1) {
      for (let x = x0; x <= x0 + VIEW.width / TILE + 2; x += 1) {
        const id = world.get(x, y);
        if (!BLOCKS[id] || !BLOCKS[id].solid && id !== EMBER) continue;
        const sx = Math.round(x * TILE - camera.x);
        const sy = Math.round(y * TILE - camera.y);

        if (id === EMBER) {
          const pulse = 0.6 + 0.4 * Math.sin(time * 6 + x);
          g.fillStyle = 'rgba(255,92,34,0.22)';
          g.fillRect(sx - 6, sy - 6, TILE + 12, TILE + 12);
          g.fillStyle = `rgba(255,${120 + Math.round(60 * pulse)},60,0.95)`;
          g.fillRect(sx + 3, sy + 3, TILE - 6, TILE - 6);
          g.fillStyle = 'rgba(255,232,150,0.9)';
          g.beginPath();
          g.arc(sx + TILE / 2, sy + TILE / 2, 4 + pulse * 3, 0, Math.PI * 2);
          g.fill();
          continue;
        }

        if (id === CRYSTAL) {
          const pulse = 0.65 + 0.35 * Math.sin(time * 3.4 + x * 0.7);
          const glow = g.createRadialGradient(sx + TILE / 2, sy + TILE / 2, 2, sx + TILE / 2, sy + TILE / 2, TILE * 1.6);
          glow.addColorStop(0, `rgba(92,231,255,${0.38 * pulse})`);
          glow.addColorStop(1, 'rgba(92,231,255,0)');
          g.fillStyle = glow;
          g.fillRect(sx - TILE, sy - TILE, TILE * 3, TILE * 3);
          g.fillStyle = '#2b2a45';
          g.fillRect(sx, sy, TILE, TILE);
          g.save();
          g.translate(sx + TILE / 2, sy + TILE / 2);
          g.rotate(Math.PI / 4);
          g.fillStyle = '#8bf4ff';
          g.fillRect(-8, -8, 16, 16);
          g.fillStyle = '#e8ffff';
          g.fillRect(-3, -3, 6, 6);
          g.restore();
          continue;
        }

        g.fillStyle = blockColor(id, x, y, x, y);
        g.fillRect(sx, sy, TILE, TILE);

        // Lit edge where sky meets a block, and a dark lip on the far side.
        const above = world.get(x, y - 1);
        const below = world.get(x, y + 1);
        if (!BLOCKS[above].solid) {
          g.fillStyle = 'rgba(255,255,255,0.10)';
          g.fillRect(sx, sy, TILE, 4);
        }
        if (!BLOCKS[below].solid) {
          g.fillStyle = 'rgba(0,0,0,0.22)';
          g.fillRect(sx, sy + TILE - 5, TILE, 5);
        }
        if (id === 1) {
          // Moss: tufts on whichever side faces the sky.
          g.fillStyle = '#86d466';
          const face = !BLOCKS[above].solid ? sy : sy + TILE - 6;
          for (let i = 0; i < 5; i += 1) {
            const tx = sx + 3 + i * 6 + Math.round(shade(x, y, i) * 2);
            g.fillRect(tx, face, 3, 5);
          }
        }
        if (id === 4) {
          g.fillStyle = 'rgba(255,255,255,0.18)';
          for (let i = 0; i < 4; i += 1) g.fillRect(sx + shade(x, y, i) * 26, sy + shade(y, x, i) * 26, 3, 3);
        }
        if (id === 3 || id === 8) {
          g.strokeStyle = 'rgba(0,0,0,0.14)';
          g.lineWidth = 1;
          g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
        }
      }
    }
  }

  function drawAim(game, mouse) {
    const cell = game.cellAt(mouse.x, mouse.y);
    if (!game.player.reaches(cell.x, cell.y)) return;
    const sx = cell.x * TILE - game.camera.x;
    const sy = cell.y * TILE - game.camera.y;
    const id = game.world.get(cell.x, cell.y);
    g.strokeStyle = id === CRYSTAL ? '#eaffff' : 'rgba(255,255,255,0.85)';
    g.lineWidth = 2;
    g.strokeRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
    g.fillStyle = 'rgba(255,255,255,0.14)';
    g.fillRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
  }

  function drawPlayer(game) {
    const b = game.player.body;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const cx = (b.x + PLAYER.width / 2) * TILE - game.camera.x;
    const cy = (b.y + PLAYER.height / 2) * TILE - game.camera.y;

    // A trail of flipped light behind a walker falling toward the far island.
    if (b.dir < 0 && Math.abs(b.vy) > 2) {
      for (let i = 1; i <= 4; i += 1) {
        const streak = Math.min(1, Math.abs(b.vy) / 16);
        g.fillStyle = `rgba(92,231,255,${(0.3 - i * 0.06) * streak})`;
        g.fillRect(cx - 7 + i * 2, cy + h / 2 + 6 + i * 13, 14 - i * 2, 7);
      }
    }

    g.save();
    g.translate(cx, cy);
    if (b.dir < 0) g.rotate(Math.PI);
    // Scarf, body and visor. Legs face the ground.
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.beginPath();
    g.ellipse(0, h / 2 + 2, w * 0.5, 4, 0, 0, Math.PI * 2);
    g.fill();
    const coat = g.createLinearGradient(0, -h / 2, 0, h / 2);
    coat.addColorStop(0, '#ffd95e');
    coat.addColorStop(1, '#e8a13d');
    g.fillStyle = coat;
    roundRect(-w / 2, -h / 2, w, h, 6);
    g.fill();
    g.fillStyle = '#c9773a';
    g.fillRect(-w / 2 + 2, h / 2 - 12, w - 4, 9);
    // Scarf
    g.fillStyle = '#ff5f7a';
    g.fillRect(-w / 2 - 2, -h / 2 + 12, w + 4, 8);
    g.beginPath();
    g.moveTo(b.facing > 0 ? w / 2 : -w / 2, -h / 2 + 12);
    g.lineTo(b.facing > 0 ? w / 2 + 14 : -w / 2 - 14, -h / 2 + 4);
    g.lineTo(b.facing > 0 ? w / 2 + 10 : -w / 2 - 10, -h / 2 + 22);
    g.closePath();
    g.fill();
    // Visor
    g.fillStyle = '#26343f';
    g.fillRect(b.facing > 0 ? -2 : -w / 2 + 3, -h / 2 + 22, w / 2 - 1, 10);
    g.fillStyle = ACCENT;
    g.fillRect(b.facing > 0 ? w / 2 - 8 : -w / 2 + 5, -h / 2 + 24, 5, 6);
    g.restore();
  }

  function drawHud(game) {
    const { run } = game;
    g.textAlign = 'left';
    g.fillStyle = 'rgba(12,9,28,0.62)';
    roundRect(20, 18, 330, 104, 12);
    g.fill();
    g.strokeStyle = 'rgba(180,160,255,0.22)';
    g.lineWidth = 1;
    g.stroke();

    g.fillStyle = MUTED;
    g.font = `600 11px ${FONT}`;
    g.fillText('GRAVFLIP VALE', 38, 40);
    g.fillStyle = '#ffffff';
    g.font = `bold 26px ${FONT}`;
    g.fillText(formatScore(game.score()), 38, 72);
    g.fillStyle = MUTED;
    g.font = `13px ${FONT}`;
    g.fillText('SCORE', 122, 72);
    g.fillText(`TIME ${formatTime(run.time)}`, 188, 72);

    g.font = `600 11px ${FONT}`;
    g.fillText('CRYSTALS', 38, 96);
    for (let i = 0; i < 6; i += 1) {
      const cx = 108 + i * 24;
      const cy = 92;
      g.save();
      g.translate(cx, cy);
      g.rotate(Math.PI / 4);
      g.fillStyle = i < run.crystals ? ACCENT : 'rgba(255,255,255,0.12)';
      g.fillRect(-6, -6, 12, 12);
      g.restore();
    }

    // Gravity badge.
    const up = run.gravity < 0;
    const pulse = up ? 0.72 + 0.28 * Math.sin(run.time * 5) : 1;
    g.fillStyle = up ? `rgba(92,231,255,${0.16 * pulse})` : 'rgba(12,9,28,0.62)';
    roundRect(VIEW.width - 226, 18, 206, 62, 12);
    g.fill();
    g.strokeStyle = up ? 'rgba(92,231,255,0.7)' : 'rgba(180,160,255,0.22)';
    g.stroke();
    g.fillStyle = up ? ACCENT : MUTED;
    g.font = `600 11px ${FONT}`;
    g.fillText('GRAVITY', VIEW.width - 208, 40);
    g.font = `bold 21px ${FONT}`;
    g.fillStyle = up ? '#ffffff' : '#ddd6f5';
    g.fillText(up ? '↑  UP' : '↓  DOWN', VIEW.width - 208, 66);
    g.fillStyle = MUTED;
    g.font = `11px ${FONT}`;
    g.fillText('[G] flip', VIEW.width - 86, 66);

    // Hotbar.
    const total = HOTBAR.length * 68;
    const startX = VIEW.width / 2 - total / 2;
    HOTBAR.forEach((id, i) => {
      const x = startX + i * 68;
      const y = VIEW.height - 82;
      g.fillStyle = 'rgba(12,9,28,0.7)';
      roundRect(x, y, 60, 64, 8);
      g.fill();
      g.strokeStyle = i === run.slot ? ACCENT : 'rgba(255,255,255,0.15)';
      g.lineWidth = i === run.slot ? 3 : 1;
      g.stroke();
      g.fillStyle = BLOCKS[id].color;
      g.fillRect(x + 14, y + 8, 32, 32);
      g.fillStyle = 'rgba(255,255,255,0.12)';
      g.fillRect(x + 14, y + 8, 32, 4);
      g.fillStyle = '#ffffff';
      g.font = `bold 11px ${FONT}`;
      g.textAlign = 'center';
      g.fillText(String(run.carried[id] ?? 0), x + 30, y + 57);
      g.fillStyle = MUTED;
      g.font = `10px ${FONT}`;
      g.fillText(String(i + 1), x + 8, y + 14);
      g.textAlign = 'left';
    });

    if (run.message) {
      g.textAlign = 'center';
      g.font = `bold 17px ${FONT}`;
      g.fillStyle = 'rgba(12,9,28,0.6)';
      const width = g.measureText(run.message).width + 30;
      roundRect(VIEW.width / 2 - width / 2, 96, width, 32, 16);
      g.fill();
      g.fillStyle = '#eefbff';
      g.fillText(run.message, VIEW.width / 2, 118);
      g.textAlign = 'left';
    }
  }

  function scrim(alpha) {
    g.fillStyle = `rgba(8,6,20,${alpha})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
  }

  function drawTitle(game) {
    scrim(0.4);
    const x = 78;
    const y = 92;
    g.fillStyle = 'rgba(14,10,32,0.82)';
    roundRect(x, y, 660, 600, 20);
    g.fill();
    g.strokeStyle = 'rgba(92,231,255,0.35)';
    g.lineWidth = 2;
    g.stroke();

    g.textAlign = 'left';
    g.fillStyle = MUTED;
    g.font = `600 12px ${FONT}`;
    g.fillText('A TWO-ISLAND VOXEL SANDBOX', x + 44, y + 54);

    g.save();
    g.shadowColor = 'rgba(92,231,255,0.6)';
    g.shadowBlur = 26;
    g.fillStyle = '#f4f0ff';
    g.font = `bold 76px ${FONT}`;
    g.fillText('GRAVFLIP', x + 40, y + 138);
    g.fillStyle = ACCENT;
    g.fillText('VALE', x + 40, y + 214);
    g.restore();

    g.fillStyle = '#ded7f2';
    g.font = `19px ${FONT}`;
    g.fillText('Mine both islands. Gather six Grav Crystals.', x + 44, y + 266);
    g.fillStyle = MUTED;
    g.font = `16px ${FONT}`;
    g.fillText('The vale hangs upside-down above you.', x + 44, y + 294);

    const rows = [
      ['A / D  or  ← →', 'walk'],
      ['W / Space', 'jump'],
      ['G', 'flip gravity — fall up to the far island'],
      ['Left click / X', 'mine a block'],
      ['Right click / C', 'place a block'],
      ['1 - 4', 'choose silt, ash, shale or voidstone'],
      ['R', 'restart the vale'],
    ];
    rows.forEach(([key, what], i) => {
      const ry = y + 342 + i * 26;
      g.fillStyle = ACCENT;
      g.font = `600 14px ${FONT}`;
      g.fillText(key, x + 44, ry);
      g.fillStyle = '#cfc6e6';
      g.font = `14px ${FONT}`;
      g.fillText(what, x + 236, ry);
    });

    g.fillStyle = 'rgba(92,231,255,0.85)';
    g.font = `600 15px ${FONT}`;
    g.fillText('Beware the ember and the open void.', x + 44, y + 528);
    const blink = 0.72 + 0.28 * Math.sin(game.run.time * 2.6);
    g.fillStyle = `rgba(255,255,255,${blink})`;
    g.font = `bold 21px ${FONT}`;
    g.fillText('Press Space to descend', x + 44, y + 570);
  }

  function drawCard(title, lines, accent) {
    scrim(0.62);
    g.fillStyle = 'rgba(14,10,32,0.9)';
    roundRect(VIEW.width / 2 - 330, VIEW.height / 2 - 190, 660, 380, 18);
    g.fill();
    g.strokeStyle = accent;
    g.lineWidth = 2;
    g.stroke();
    g.textAlign = 'center';
    g.fillStyle = '#f6f3ff';
    g.font = `bold 54px ${FONT}`;
    g.fillText(title, VIEW.width / 2, VIEW.height / 2 - 96);
    lines.forEach(([text, size, color], i) => {
      g.fillStyle = color;
      g.font = `${size >= 26 ? 'bold ' : ''}${size}px ${FONT}`;
      g.fillText(text, VIEW.width / 2, VIEW.height / 2 - 26 + i * 46);
    });
    g.textAlign = 'left';
  }

  function drawOverlay(game, best) {
    const { run } = game;
    if (run.mode === MODE_TITLE) drawTitle(game);
    else if (run.mode === MODE_PAUSED) {
      drawHud(game);
      drawCard('Held in orbit', [['Press P or Space to go on', 22, '#ffffff']], 'rgba(180,160,255,0.5)');
    } else if (run.mode === MODE_WON) {
      drawCard('Vale lifted', [
        [`All six crystals in ${formatTime(run.time)}`, 24, ACCENT],
        [`Score ${formatScore(game.score())}  ·  ${run.dug} blocks mined  ·  ${run.placed} placed`, 19, '#ded7f2'],
        [best > 0 ? `Best score ${formatScore(best)}` : '', 17, MUTED],
        ['Press R or Space to flip a new vale', 21, '#ffffff'],
      ], ACCENT);
    } else if (run.mode === MODE_LOST) {
      drawCard(run.message || 'The vale took you', [
        [`${run.crystals} of 6 crystals  ·  score ${formatScore(game.score())}`, 22, '#ded7f2'],
        ['G falls up. R restarts.', 19, MUTED],
        ['Press R or Space to try again', 21, '#ffffff'],
      ], '#ff7a59');
    }
  }

  /** Paint the whole frame for `game` in its mode, `best` the best score kept (0 for none). */
  function draw(game, mouse, best) {
    const time = game.run.time;
    drawSky(time);
    drawTiles(game, time);
    if (game.run.mode === MODE_PLAY || game.run.mode === MODE_PAUSED) drawAim(game, mouse);
    drawPlayer(game);
    if (game.run.mode === MODE_PLAY) drawHud(game);
    drawOverlay(game, best);
  }

  return { draw };
}
