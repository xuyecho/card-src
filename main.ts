// Emberfall: Duel of the Last Lantern — the hand-in program.
//
// Node 22, standard library only. It takes this folder's game/ and
// screenshots/ and lays them out under /output (or $MAKEFUN_OUTPUT_DIR when
// run outside the grader), then writes /output/dossier.json with the kit's
// vendored buildDossier helper, so the judge reads exactly what is handed in.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The two grader runs must produce identical bytes: this program only copies
// files and derives the dossier from them, so it does.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });

const shotsDir = join(outputDir, 'screenshots');
mkdirSync(shotsDir, { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), shotsDir, { recursive: true });
}

// The caps mirror the gate: at most 4 screenshots of 256 KiB, game/ under
// 993 entries and 48 MiB, paths under 1000 bytes, dossier text capped at
// 160 KiB. Anything over them is refused here before the gate ever sees it.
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
console.log(`Emberfall handed in to ${outputDir}`);
