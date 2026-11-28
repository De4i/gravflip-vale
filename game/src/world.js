// The block grid: a normal-gravity island below and an upside-down island above, both from a seed,
// with crystal veins, ember pockets and loose ash. Reading and writing cells, digging and placing,
// and the vale's restlessness: every loose block slides toward gravity, down or up as it points.
import { AIR, ASH, BASALT, BLOCKS, CRYSTAL, EMBER, FALL_EVERY, MOSS, SHALE, SILT, VOIDSTONE, WORLD } from './config.js';

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  const state = { cells, crystals: [], surface: new Int16Array(w), ceiling: new Int16Array(w), fallClock: 0, ashFell: 0 };

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (inside(x, y)) cells[index(x, y)] = id;
  };
  const solid = (x, y) => BLOCKS[get(x, y)].solid;
  const deadly = (x, y) => BLOCKS[get(x, y)].deadly;

  /** A small blob of `id`, replacing only cells that hold one of `replaceWith`. */
  function blob(cx, cy, radius, id, replace) {
    for (let dy = -radius; dy <= radius; dy += 1) {
      for (let dx = -radius; dx <= radius; dx += 1) {
        if (dx * dx + dy * dy > radius * radius + 0.5) continue;
        const x = cx + dx;
        const y = cy + dy;
        if (replace.includes(get(x, y))) set(x, y, id);
      }
    }
  }

  function generate() {
    cells.fill(AIR);
    state.crystals.length = 0;
    state.ashFell = 0;

    // The lower island: a rolling mossbed over silt and shale, ending in a ragged basalt keel.
    let ground = WORLD.lowSurface;
    for (let x = 0; x < w; x += 1) {
      ground += Math.round((random() - 0.5) * 1.8);
      ground = Math.max(WORLD.lowSurface - 2, Math.min(WORLD.lowSurface + 2, ground));
      state.surface[x] = ground;
      const edge = Math.min(x, w - 1 - x);
      if (edge < 3) continue;
      const bottom = 50 + Math.round((random() - 0.5) * 4);
      for (let y = ground; y <= bottom; y += 1) {
        const depth = y - ground;
        let id = SHALE;
        if (y >= bottom - 1) id = BASALT;
        else if (depth === 0) id = MOSS;
        else if (depth < 3) id = SILT;
        set(x, y, id);
      }
    }

    // The upside-down island: a solid shelf hanging from the sky, its mossbed on the underside.
    let top = WORLD.upTop;
    for (let x = 0; x < w; x += 1) {
      top += Math.round((random() - 0.5) * 1.2);
      top = Math.max(WORLD.upTop - 2, Math.min(WORLD.upTop + 3, top));
      const ceiling = 22 + Math.round(Math.sin(x * 0.13 + 0.7) * 2 + (random() - 0.5) * 1.4);
      state.ceiling[x] = ceiling;
      const edge = Math.min(x, w - 1 - x);
      if (edge < 5) continue;
      for (let y = top; y < ceiling; y += 1) {
        let id = VOIDSTONE;
        if (y >= ceiling - 1) id = MOSS;
        else if (y >= ceiling - 3) id = SILT;
        else if (random() < 0.16) id = SHALE;
        set(x, y, id);
      }
    }

    // Ash pockets near both crusts: harmless until nothing holds them, then they slide toward gravity.
    for (let pocket = 0; pocket < 14; pocket += 1) {
      const x = 8 + Math.floor(random() * (w - 16));
      const up = random() < 0.3;
      const y = up ? state.ceiling[x] - 1 - Math.floor(random() * 4) : state.surface[x] + 3 + Math.floor(random() * 5);
      blob(x, y, Math.floor(random() * 2), ASH, [SHALE, SILT]);
    }

    // Ember pockets: deep in the shale and along the dark underside of the hanging island.
    for (let pocket = 0; pocket < 4; pocket += 1) {
      const x = 8 + Math.floor(random() * (w - 16));
      const y = state.surface[x] + 6 + Math.floor(random() * 8);
      blob(x, y, 1 + Math.floor(random() * 2), EMBER, [SHALE, SILT, BASALT]);
    }
    for (let pocket = 0; pocket < 3; pocket += 1) {
      const x = 12 + Math.floor(random() * (w - 24));
      blob(x, state.ceiling[x] - 1, 1, EMBER, [VOIDSTONE, MOSS, SILT]);
    }

    // Three crystals buried in each island, kept inside rock and clear of ember.
    const rock = [SHALE, SILT, ASH, BASALT];
    const hangRock = [VOIDSTONE, SHALE, SILT, ASH];
    function crystalSite(cx, cy, allowed) {
      for (let r = 0; r < 5; r += 1) {
        for (let dy = -r; dy <= r; dy += 1) {
          for (let dx = -r; dx <= r; dx += 1) {
            const x = cx + dx;
            const y = cy + dy;
            if (!allowed.includes(get(x, y))) continue;
            let hot = false;
            for (let oy = -1; oy <= 1; oy += 1) for (let ox = -1; ox <= 1; ox += 1) if (get(x + ox, y + oy) === EMBER) hot = true;
            if (hot) continue;
            return [x, y];
          }
        }
      }
      return null;
    }
    for (let i = 0; i < 3; i += 1) {
      const x = Math.floor(((i + 0.5) / 3) * (w - 20)) + 10 + Math.floor((random() - 0.5) * 4);
      const surf = state.surface[x];
      let bottom = surf;
      while (bottom + 1 < h && solid(x, bottom + 1)) bottom += 1;
      const site = crystalSite(x, Math.min(bottom - 2, surf + 7 + Math.floor(random() * 5)), rock);
      if (site) {
        blob(site[0], site[1], 1, CRYSTAL, rock);
        state.crystals.push(site);
      }
    }
    for (let i = 0; i < 3; i += 1) {
      const x = Math.floor(((i + 0.5) / 3) * (w - 24)) + 12 + Math.floor((random() - 0.5) * 4);
      const site = crystalSite(x, state.ceiling[x] - 3, hangRock);
      if (site) {
        blob(site[0], site[1], 1, CRYSTAL, hangRock);
        state.crystals.push(site);
      }
    }
  }

  /** Dig the cell; returns the block that was there (moss digs out as silt), or AIR when nothing was dug. */
  function dig(x, y) {
    const id = get(x, y);
    if (id === AIR || id === BASALT || id === EMBER || !inside(x, y)) return AIR;
    set(x, y, AIR);
    return id === MOSS ? SILT : id;
  }

  /** Place block `id` in an empty cell; false when the cell is taken. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) return false;
    set(x, y, id);
    return true;
  }

  /** Loose blocks slide one tile toward gravity (dir 1 down, -1 up) when the cell there is empty. */
  function settle(dt, dir) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return 0;
    state.fallClock -= FALL_EVERY;
    let fell = 0;
    if (dir > 0) {
      for (let y = h - 2; y >= 0; y -= 1) {
        for (let x = 0; x < w; x += 1) if (BLOCKS[get(x, y)].loose && get(x, y + 1) === AIR) {
          set(x, y + 1, ASH);
          set(x, y, AIR);
          fell += 1;
        }
      }
    } else {
      for (let y = 1; y < h; y += 1) {
        for (let x = 0; x < w; x += 1) if (BLOCKS[get(x, y)].loose && get(x, y - 1) === AIR) {
          set(x, y - 1, ASH);
          set(x, y, AIR);
          fell += 1;
        }
      }
    }
    state.ashFell += fell;
    return fell;
  }

  /** The lower island's top cell in column x (ignoring the hanging island overhead). */
  function groundAt(x) {
    for (let y = 26; y < h; y += 1) if (solid(x, y)) return y;
    return h - 1;
  }

  /** The first solid cell in column x from the bottom up (the hanging island's underside). */
  function ceilingAt(x) {
    for (let y = h - 1; y >= 0; y -= 1) if (solid(x, y) && y < 32) return y + 1;
    return 0;
  }

  generate();
  return { state, get, set, solid, deadly, dig, place, settle, groundAt, ceilingAt, generate, width: w, height: h };
}
