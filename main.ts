// The Gravflip Vale hand-in (Node 22, standard library only). The game is the static game/ folder
// beside this file: index.html and plain ES modules, no library and no network request. This program
// copies game/ and screenshots/ into the output directory and writes dossier.json, the summary the
// judge reads, using the kit's vendored library unchanged.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//   node serve.ts   (then open http://localhost:8080 to play)
//
// Gravflip Vale: two islands in one world — a mossbed vale below and its upside-down twin hanging
// overhead. G flips gravity, so the walker falls up to the far island to mine its crystals. Six Grav
// Crystals win; ember or the open void ends the run; R restarts.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** Copy one directory of the entry into the output, if it exists. */
function handOver(name) {
  const from = join(repoRoot, name);
  if (!existsSync(from)) return;
  cpSync(from, join(outputDir, name), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
handOver('game');
handOver('screenshots');

// The scorer's own caps (reference/gate.json). The text cap shapes the dossier's bytes; the rest refuse
// an entry the scorer would refuse: at most 4 screenshots of 256 KiB, at most 993 files or 48 MiB under
// game/, and no path under game/ over 1000 bytes.
writeFileSync(
  join(outputDir, 'dossier.json'),
  buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
