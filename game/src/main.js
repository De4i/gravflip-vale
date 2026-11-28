// Boot and the one loop: input is read every frame, the game advances in fixed 1/60 s steps, events
// become sounds and the renderer paints what is there. Title, play, paused, won and lost screens.
//
// ?seed=N fixes the vale. ?shot=title|play|flip|end (with &seed=N) stages that scene instead of running
// the loop, paints it twice and sets window.__shotReady for a screenshot.
import { STEP, VIEW } from './config.js';
import { createRandom } from './random.js';
import { createAudio } from './audio.js';
import { createGame, MODE_LOST, MODE_PAUSED, MODE_PLAY, MODE_TITLE, MODE_WON } from './game.js';
import { ACTION_CONFIRM, ACTION_FLIP, ACTION_PAUSE, ACTION_RESTART, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const BEST_KEY = 'gravflip-vale-best';
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const game = createGame(createRandom(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function runShot(name) {
  const best = stageShot(name, game);
  const mouse = game.shotMouse ?? { x: VIEW.width / 2 + 40, y: VIEW.height / 2 + 30 };
  let painted = 0;
  function paint() {
    renderer.draw(game, mouse, best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, VIEW);
  const audio = createAudio();
  const unlock = () => audio.unlock();
  window.addEventListener('keydown', unlock, { once: true });
  window.addEventListener('pointerdown', unlock, { once: true });

  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  function finish() {
    const points = game.score();
    if (game.run.mode === MODE_WON && points > best) {
      best = points;
      try {
        window.localStorage.setItem(BEST_KEY, String(best));
      } catch {
        // Storage can be off: the best score then lasts this visit only.
      }
    }
  }

  function playSounds() {
    const events = game.run.events;
    for (const event of events) audio.play(event);
    events.length = 0;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const { run } = game;
    const fresh = run.mode === MODE_TITLE || run.mode === MODE_WON || run.mode === MODE_LOST;

    if (actions & ACTION_RESTART && !fresh) {
      game.reset();
      run.mode = MODE_PLAY;
      input.takeClicks();
    } else if (actions & ACTION_CONFIRM && fresh) {
      game.reset();
      run.mode = MODE_PLAY;
      input.takeClicks();
      audio.play('start');
    } else if (actions & ACTION_PAUSE && run.mode === MODE_PLAY) run.mode = MODE_PAUSED;
    else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && run.mode === MODE_PAUSED) run.mode = MODE_PLAY;
    else if (actions & ACTION_RESTART && run.mode === MODE_PAUSED) {
      game.reset();
      run.mode = MODE_PLAY;
    }
    if (actions & ACTION_FLIP && run.mode === MODE_PLAY) game.flip();

    while (accumulator >= STEP) {
      const clicks = input.takeClicks();
      const before = run.mode;
      game.step(STEP, { move: input.move(), jump: input.jump(), slot: input.takeSlot(), dig: clicks.dig, place: clicks.place, mouse: input.mouse });
      if (before === MODE_PLAY && run.mode !== MODE_PLAY && run.mode !== MODE_PAUSED) finish();
      accumulator -= STEP;
    }
    playSounds();
    renderer.draw(game, input.mouse, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.run.mode === MODE_PLAY) game.run.mode = MODE_PAUSED;
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
