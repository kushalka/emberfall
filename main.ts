// Emberfall's hand-in program (Node 22, standard library only). The game is the static game/
// folder beside this file: index.html and its ES modules, loaded offline by a desktop browser.
// This program copies game/ and screenshots/ into the folder the grader reads, then writes
// dossier.json there with the kit's vendored builder, so the judge reads a summary of the tree.
//
// Local run, outside the grader (the output folder stands in for /output):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game while developing it:
//   node serve.ts   (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const root = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own limits (reference/gate.json). Passing them here makes a local run report the
// same refusals the grader would: four screenshots of at most 256 KiB, 993 entries in game/,
// 48 MiB of game files, and a path of at most 1,000 bytes under game/.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(join(output, 'game'), { recursive: true });
cpSync(join(root, 'game'), join(output, 'game'), { recursive: true });

mkdirSync(join(output, 'screenshots'), { recursive: true });
const shots = join(root, 'screenshots');
if (existsSync(shots)) cpSync(shots, join(output, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(output, 'dossier.json'), buildDossier(output, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: no dossier.json: ${error.message}`);
  process.exitCode = 1;
}
