// Glass Reef GP hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json with the kit's buildDossier, byte for
// byte the way the sealed gate rebuilds it. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function copyTree(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) {
    throw new Error(`missing ${name}/ beside main.ts — the entry is incomplete`);
  }
  cpSync(from, join(outDir, name), { recursive: true });
}

mkdirSync(outDir, { recursive: true });
copyTree('game');
copyTree('screenshots');

// The dossier is built from the output tree itself (game/ + screenshots/
// side by side), under this bounty's caps: 160 KiB of source text and at
// most four screenshots of 256 KiB each.
const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
});
writeFileSync(join(outDir, 'dossier.json'), dossier);

console.log(`glass-reef-gp: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${outDir}`);
