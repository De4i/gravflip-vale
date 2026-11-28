// The walker: a box that walks, jumps and falls through the block grid under whichever way gravity
// points, stopped by solid cells on each axis in turn, plus the reach test for the aimed cell and the
// check for embers, the void and a completed crystal hunt.
import { PLAYER, WORLD } from './config.js';

export function createPlayer(world) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, dir: 1, onGround: false, facing: 1 };

  function spawn(x) {
    body.dir = 1;
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.groundAt(x) - PLAYER.height - 0.01;
    body.vx = 0;
    body.vy = 0;
    body.onGround = true;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.solid(cx, cy)) return true;
    return false;
  }

  /** Turn gravity around; the walker lets go of whatever it stood on. */
  function flip() {
    body.dir *= -1;
    body.vy = 0;
    body.onGround = false;
  }

  /** Advance one step; returns 'ember', 'void' or null when the run should end. */
  function update(dt, move, jump) {
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onGround) body.vy = -body.dir * PLAYER.jump;
    body.vy += PLAYER.gravity * body.dir * dt;
    body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) body.x = nx;
    else body.vx = 0;

    const ny = body.y + body.vy * dt;
    body.onGround = false;
    if (!blocked(body.x, ny)) body.y = ny;
    else {
      if (body.vy * body.dir > 0) {
        // Landed: the feet meet the ground the direction gravity pulls.
        body.y = body.dir > 0 ? Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001 : Math.ceil(ny) + 0.001;
        body.onGround = true;
      } else body.y = body.dir > 0 ? Math.ceil(ny) - 1e-3 : Math.floor(ny + PLAYER.height) - PLAYER.height + 1e-3;
      body.vy = 0;
    }
    // A block slid onto the walker: give it a nudge out of the way.
    if (blocked(body.x, body.y)) body.y -= body.dir * 0.25;

    const x0 = Math.floor(body.x + 0.1);
    const x1 = Math.floor(body.x + PLAYER.width - 0.1);
    const y0 = Math.floor(body.y + 0.1);
    const y1 = Math.floor(body.y + PLAYER.height - 0.1);
    for (let cy = y0; cy <= y1; cy += 1) for (let cx = x0; cx <= x1; cx += 1) if (world.deadly(cx, cy)) return 'ember';
    if (body.y > WORLD.voidBelow || body.y + PLAYER.height < WORLD.voidAbove) return 'void';
    if (body.x < -1.2 || body.x > world.width + 0.2) return 'void';
    return null;
  }

  /** Whether a cell is within reach of the walker's middle. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the walker's box (no placing a block inside yourself). */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  return { body, spawn, update, flip, reaches, overlaps };
}
