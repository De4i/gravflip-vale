// The screenshot scenes behind ?shot=title|play|flip|end. Each one starts a fresh vale from the seed
// and plays the real rules forward (or, for end, finishes the crystal hunt), so the same seed always
// gives the same frame.
import { STEP, TILE, VIEW, WORLD } from './config.js';
import { MODE_PLAY, MODE_TITLE } from './game.js';

/** Hold the controls for `seconds` of play. */
function play(game, seconds, controls = {}) {
  const c = { move: 0, jump: false, slot: -1, dig: false, place: false, mouse: { x: 0, y: 0 }, ...controls };
  for (let t = 0; t < seconds; t += STEP) game.step(STEP, c);
}

/** Put the walker's box at a tile position without touching the world (staging only). */
function teleport(game, x, y) {
  const b = game.player.body;
  b.x = x;
  b.y = y;
  b.vx = 0;
  b.vy = 0;
  game.follow(1);
}

/** Aim the mouse at the middle of a cell, in screen pixels. */
function aimAt(game, x, y) {
  game.shotMouse = { x: x * TILE - game.camera.x + TILE / 2, y: y * TILE - game.camera.y + TILE / 2 };
}

/** Mine a crystal in the rock (staging teleports the walker within reach first). */
function mineCrystal(game, cell) {
  const [x, y] = cell;
  teleport(game, x + 0.1, y - 1.2);
  game.digAt(x, y);
}

/** Stand the walker on the lower island's surface at column x and let it settle. */
function standOnGround(game, x) {
  teleport(game, x + 0.1, game.world.groundAt(x) - 2);
  play(game, 0.5);
}

/** A walkable tunnel from one column to another at `floorY`, the walker left standing at the far end. */
function tunnel(game, fromX, toX, floorY) {
  const dir = toX >= fromX ? 1 : -1;
  for (let x = fromX; x !== toX + dir; x += dir) {
    game.world.dig(x, floorY - 1);
    game.world.dig(x, floorY - 2);
    if (!game.world.solid(x, floorY)) game.world.place(x, floorY, 3);
  }
  teleport(game, toX + 0.1, floorY - 1.76);
  play(game, 0.5);
}

/**
 * Set `game` to the named scene (title, play, flip or end; any other name is title), returning the
 * best score the screen shows.
 */
export function stageShot(name, game) {
  game.reset();
  if (name !== 'play' && name !== 'flip' && name !== 'end') {
    game.run.mode = MODE_TITLE;
    // Frame both islands: the hanging underside above, the lower mossbed below.
    game.camera.y = 19 * TILE;
    game.camera.x = Math.max(0, Math.min(WORLD.width * TILE - VIEW.width, game.player.body.x * TILE - 760));
    game.shotMouse = { x: VIEW.width / 2, y: VIEW.height / 2 };
    return 0;
  }

  game.run.mode = MODE_PLAY;
  play(game, 0.35);
  const lower = game.world.state.crystals.slice(0, 3);
  const upper = game.world.state.crystals.slice(3);

  if (name === 'play') {
    // An L-shaped mine in the lower island, one crystal still glowing in the rock above the tunnel.
    const [gx, gy] = lower[0];
    const shaftX = Math.max(8, Math.min(game.world.width - 9, gx - 6));
    const floorY = gy + 3;
    standOnGround(game, shaftX);
    const from = game.world.groundAt(shaftX);
    for (let depth = 0; depth < floorY - from; depth += 1) {
      const b = game.player.body;
      const y = Math.floor(b.y + 1.85);
      game.digAt(Math.floor(b.x), y);
      game.digAt(Math.floor(b.x + 0.79), y);
      play(game, 0.24);
    }
    tunnel(game, shaftX, gx - 2, floorY);
    game.run.slot = 1;
    game.placeAt(Math.floor(game.player.body.x) - 2, floorY - 1);
    play(game, 0.3);
    mineCrystal(game, lower[2]);
    teleport(game, gx - 2 + 0.1, floorY - 1.76);
    play(game, 0.5);
    aimAt(game, gx, gy);
    game.run.time = 47;
    game.run.message = 'Crystal 1 of 6';
    return 0;
  }

  if (name === 'flip') {
    // Two crystals mined below, then gravity flipped: both islands in frame, the walker rising between.
    mineCrystal(game, lower[1]);
    mineCrystal(game, lower[2]);
    standOnGround(game, lower[1][0] + 2);
    game.flip();
    play(game, 0.55);
    const b = game.player.body;
    game.camera.y = 17 * TILE;
    game.camera.x = Math.max(0, Math.min(WORLD.width * TILE - VIEW.width, b.x * TILE - VIEW.width / 2));
    game.shotMouse = { x: 0, y: 0 };
    game.run.time = 58;
    game.run.message = 'Falling up';
    return 0;
  }

  // end: a build in the rock, then the crystal hunt finished and the vale lifted.
  const [bx, by] = lower[0];
  mineCrystal(game, lower[0]);
  for (let dy = -1; dy <= 1; dy += 1) for (let dx = -1; dx <= 1; dx += 1) game.world.dig(bx + dx, by + dy);
  teleport(game, bx - 0.4, by + 1 - 1.76);
  game.run.slot = 2;
  game.placeAt(bx + 1, by + 1);
  game.placeAt(bx + 1, by);
  [...lower.slice(1), ...upper].forEach((cell) => mineCrystal(game, cell));
  game.run.time = 96;
  const best = game.score() + 180;
  teleport(game, game.world.width / 2 - 0.4, 26);
  return best;
}
