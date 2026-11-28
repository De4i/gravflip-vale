// Every tuning number of Gravflip Vale in one place: the two islands, the blocks, the walker's body
// and speed, the gravity flip, the crystals and the score. Tiles are the unit of length; seconds the
// unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One tile on screen, in pixels. */
export const TILE = 32;
/** The world in tiles: one normal-gravity island below, one upside-down island above, void around. */
export const WORLD = { width: 90, height: 64, lowSurface: 36, upTop: 6, voidBelow: 61, voidAbove: 1 };
/** How many Grav Crystals a vale hides. */
export const CRYSTALS = 6;
/** Every this many seconds each loose block slides one tile toward gravity: the vale's restlessness. */
export const FALL_EVERY = 0.09;
/** What a crystal, a dug block and a placed block are worth. */
export const SCORE = { crystal: 250, dig: 5, place: 4 };

export const AIR = 0;
export const MOSS = 1;
export const SILT = 2;
export const SHALE = 3;
export const ASH = 4;
export const CRYSTAL = 5;
export const EMBER = 6;
export const BASALT = 7;
export const VOIDSTONE = 8;

/** Each block kind: its name, its colour, whether it is solid, loose (falls toward gravity) or deadly. */
export const BLOCKS = [
  { name: 'Air', color: null, solid: false, loose: false, deadly: false },
  { name: 'Mossbed', color: '#5ea94c', solid: true, loose: false, deadly: false },
  { name: 'Silt', color: '#8a5f3e', solid: true, loose: false, deadly: false },
  { name: 'Shale', color: '#6c7482', solid: true, loose: false, deadly: false },
  { name: 'Ash', color: '#cdbfa1', solid: true, loose: true, deadly: false },
  { name: 'Grav Crystal', color: '#5ce7ff', solid: true, loose: false, deadly: false },
  { name: 'Ember', color: '#ff5c22', solid: false, loose: false, deadly: true },
  { name: 'Basalt', color: '#35333f', solid: true, loose: false, deadly: false },
  { name: 'Voidstone', color: '#8079ab', solid: true, loose: false, deadly: false },
];

/** The blocks the player can place, in hotbar order (keys 1 to 4); moss digs out as silt. */
export const HOTBAR = [SILT, ASH, SHALE, VOIDSTONE];

export const PLAYER = { width: 0.8, height: 1.75, speed: 6.4, jump: 11.5, gravity: 30, reach: 4.6, maxFall: 26 };
