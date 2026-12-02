// KOMOREBI TERRACE — Deterministic Node 22 entrypoint for best-gardening-game-20261201-2200.
// Copies static offline game/ and 4 1280x720 screenshots/ into MAKEFUN_OUTPUT_DIR (default /output)
// with canonical 0755/0644 permissions, then writes canonical dossier.json via vendor/makefun-game.ts.

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const REPO_ROOT = fileURLToPath(new URL('.', import.meta.url));
const OUTPUT_ROOT = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const KOMOREBI_DOSSIER_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyDirectoryDeterministically(sourceDir: string, targetDir: string): void {
  mkdirSync(targetDir, { recursive: true, mode: 0o755 });
  const entries = readdirSync(sourceDir, { withFileTypes: true }).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  for (const entry of entries) {
    if (entry.name.startsWith('.')) continue;
    const srcPath = join(sourceDir, entry.name);
    const dstPath = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copyDirectoryDeterministically(srcPath, dstPath);
    } else if (entry.isFile()) {
      const bytes = readFileSync(srcPath);
      writeFileSync(dstPath, bytes, { mode: 0o644 });
    }
  }
}

function run(): void {
  if (!existsSync(OUTPUT_ROOT)) {
    mkdirSync(OUTPUT_ROOT, { recursive: true, mode: 0o755 });
  }

  const gameSource = join(REPO_ROOT, 'game');
  const shotsSource = join(REPO_ROOT, 'screenshots');

  copyDirectoryDeterministically(gameSource, join(OUTPUT_ROOT, 'game'));
  if (existsSync(shotsSource)) {
    copyDirectoryDeterministically(shotsSource, join(OUTPUT_ROOT, 'screenshots'));
  } else {
    mkdirSync(join(OUTPUT_ROOT, 'screenshots'), { recursive: true, mode: 0o755 });
  }

  try {
    const dossierBytes = buildDossier(OUTPUT_ROOT, KOMOREBI_DOSSIER_CAPS);
    writeFileSync(join(OUTPUT_ROOT, 'dossier.json'), dossierBytes, { mode: 0o644 });
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`KOMOREBI TERRACE dossier rejected (${err.limit ?? 'validation'}): ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

run();
