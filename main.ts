// Dead-Ball Duel — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ beside it into the
// output directory and writes /output/dossier.json with the vendored
// make.fun library, so the sealed scorer can read the entry. Outside the
// grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The program runs twice and both runs must write the same bytes.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the sealed scorer enforces: the dossier text cap, at most four
// screenshots of 256 KiB, and the game/ tree limits.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(src, dst) {
  mkdirSync(dst, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dst, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else if (entry.isFile()) cpSync(from, to);
    else throw new Error(`main.ts: ${from} is not a plain file or directory`);
  }
}

function describeTree(root, label) {
  const rows = [];
  const walk = (dir, rel) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(join(dir, entry.name), path);
      else if (entry.isFile()) rows.push(`${label}/${path} (${statSync(join(dir, entry.name)).size} bytes)`);
      else rows.push(`${label}/${path} is not a plain file`);
    }
  };
  walk(root, '');
  return rows;
}

mkdirSync(outDir, { recursive: true });
copyTree(join(here, 'game'), join(outDir, 'game'));
if (existsSync(join(here, 'screenshots'))) {
  copyTree(join(here, 'screenshots'), join(outDir, 'screenshots'));
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
  const dossierBytes = statSync(join(outDir, 'dossier.json')).size;
  const shotCount = existsSync(join(outDir, 'screenshots'))
    ? readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.')).length
    : 0;
  console.log(`main.ts: wrote ${outDir}/dossier.json (${dossierBytes} bytes) from game/ and ${shotCount} screenshots`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const problems = [
    ...describeTree(join(outDir, 'game'), 'game'),
    `dossier: ${err.message}`,
  ];
  console.error(`main.ts: no dossier.json written (${problems.length} notes):`);
  for (const line of problems) console.error(`  ${line}`);
  process.exitCode = 1;
}
