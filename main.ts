// DealCheck: a Black Friday deal finder entry for make.fun.
// The site is plain static files in app/ (index.html, CSS, ES modules and
// the deals in data.js) with no build step and no network request at all:
// it opens in desktop Chrome and on a phone straight from app/.
// This program hands it in. It copies app/ and screenshots/ from beside
// this file into the output directory and writes dossier.json there, the
// summary the judge reads, using the vendored make.fun library.
// The grader runs it with no network; outside the grader, the
// MAKEFUN_OUTPUT_DIR environment variable stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'app'), join(outputDir, 'app'), { recursive: true });

const shotsDir = join(outputDir, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), shotsDir, { recursive: true });
}

// The caps match the gate: at most 4 screenshots of 256 KiB, app/ within
// 993 files and 16 MiB, and the dossier text within 160 KiB.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`Wrote ${join(outputDir, 'dossier.json')}`);
