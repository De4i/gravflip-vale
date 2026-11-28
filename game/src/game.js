// The rules of a run: the vale and the walker, gravity's direction, the crystals dug, the score, the
// clock, and how a run ends (all six crystals, an ember touch, or the void). One step slides the loose
// blocks, advances the body and carries out the dig or place the mouse asked for.
import { AIR, BLOCKS, CRYSTAL, CRYSTALS, HOTBAR, SCORE, TILE, VIEW } from './config.js';
import { createWorld } from './world.js';
import { createPlayer } from './player.js';

export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_PAUSED = 'paused';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export function createGame(random) {
  const world = createWorld(random);
  const player = createPlayer(world);
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE,
    time: 0,
    crystals: 0,
    slot: 0,
    carried: {},
    dug: 0,
    placed: 0,
    message: '',
    gravity: 1,
    events: [],
  };

  function fillPockets() {
    run.carried = { 2: 20, 4: 6, 3: 8, 8: 0 };
  }

  function reset() {
    world.generate();
    player.spawn(Math.floor(world.width / 2));
    Object.assign(run, {
      mode: MODE_TITLE,
      time: 0,
      crystals: 0,
      slot: 0,
      dug: 0,
      placed: 0,
      message: '',
      gravity: 1,
      events: [],
    });
    fillPockets();
    camera.x = 0;
    camera.y = 0;
    follow(1);
  }

  /** Ease the camera toward the walker, kept inside the vale. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + 0.4) * TILE - VIEW.width / 2;
    const ty = (b.y + 0.8) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  function cellAt(px, py) {
    return { x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) };
  }

  function score() {
    return run.crystals * SCORE.crystal + run.dug * SCORE.dig + run.placed * SCORE.place;
  }

  function digAt(cx, cy) {
    if (!player.reaches(cx, cy)) return false;
    const id = world.dig(cx, cy);
    if (id === AIR) return false;
    run.dug += 1;
    if (id === CRYSTAL) {
      run.crystals += 1;
      run.events.push('crystal');
      run.message = run.crystals === CRYSTALS ? 'The vale lifts!' : `Crystal ${run.crystals} of ${CRYSTALS}`;
      if (run.crystals === CRYSTALS) {
        run.mode = MODE_WON;
        run.events.push('win');
      }
    } else {
      run.events.push('dig');
      if (id in run.carried) run.carried[id] += 1;
    }
    return true;
  }

  function placeAt(cx, cy) {
    const id = HOTBAR[run.slot];
    if (run.carried[id] <= 0 || !player.reaches(cx, cy) || player.overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.carried[id] -= 1;
    run.placed += 1;
    run.events.push('place');
    return true;
  }

  /** Turn gravity around; only meaningful while a run is on. */
  function flip() {
    if (run.mode !== MODE_PLAY) return false;
    player.flip();
    run.gravity = player.body.dir;
    run.events.push('flip');
    run.message = run.gravity < 0 ? 'Gravity flipped: falling up' : 'Gravity restored';
    return true;
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    world.settle(dt, player.body.dir);
    const end = player.update(dt, controls.move, controls.jump);
    if (end) {
      run.mode = MODE_LOST;
      run.message = end === 'ember' ? 'Scorched by ember' : 'Lost to the void';
      run.events.push('lose');
      return;
    }
    if (controls.slot >= 0) run.slot = controls.slot;
    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.dig) digAt(cell.x, cell.y);
    if (controls.place) placeAt(cell.x, cell.y);
    follow(0.14);
  }

  reset();
  return {
    world,
    player,
    run,
    camera,
    reset,
    step,
    flip,
    follow,
    cellAt,
    digAt,
    placeAt,
    score,
    blockName: (id) => BLOCKS[id].name,
  };
}
