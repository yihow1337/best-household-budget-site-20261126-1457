// Hands the Hearthwise household budget site in (Node 22, standard library only).
//
// The site itself is app/: plain static files a browser opens at app/index.html, no build step, nothing fetched over
// the network. This program copies app/ and screenshots/ from beside this file into /output and writes
// /output/dossier.json with buildDossier from the kit's vendored library, which is what the scorer compares its own
// copy against byte for byte.
//
// Serve the site locally with `node serve.ts` (http://localhost:8080). Outside the grader, MAKEFUN_OUTPUT_DIR stands
// in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The caps the sealed scorer builds the dossier under (reference/gate.json). */
const dossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
};

function handInDirectory(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  mkdirSync(to, { recursive: true });
  if (existsSync(from)) cpSync(from, to, { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
handInDirectory('app');
handInDirectory('screenshots');
writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, dossierCaps));
