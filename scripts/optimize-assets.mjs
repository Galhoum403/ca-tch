/**
 * Build-time asset optimization for dist/ (web + Capacitor APK share it).
 * Runs after `vite build` via the npm "build" script.
 *
 * - Deletes assets that nothing references (verified by grep over
 *   client/, server/, shared/, manifest): they only bloat the APK.
 * - Resizes logo / stickers / avatars to display-size thumbnails
 *   (they render at <=260px / <=48px / <=96px) and recompresses PNGs.
 * - Cards are NEVER resized or quantized: original artwork stays
 *   pixel-identical, only lossless PNG recompression (level 9).
 * - Uses ImageMagick (`magick` or `convert`) when available — present on
 *   GitHub ubuntu runners and installed in the Dockerfile builder stage.
 *   Without it, unused-asset pruning still runs and compression is
 *   skipped with a warning (local dev builds keep working).
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
if (!existsSync(dist)) {
  console.log('[optimize] no dist/ yet, skipping');
  process.exit(0);
}

const UNUSED = [
  'app_icon.png', // 1.6MB; manifest/icon use app_icon_192/512
  'table_board.png',
  'chameleon_peeking.jpg',
  'cards/badl_edain2.png',
  'cards/badl_edain_info.png',
  'cards/card_number_template.png',
  'cards/deck_overview.png',
  'cards/sayad2.png'
];

let freed = 0;
for (const rel of UNUSED) {
  const file = path.join(dist, rel);
  if (existsSync(file)) {
    freed += statSync(file).size;
    rmSync(file);
    console.log(`[optimize] removed unused ${rel}`);
  }
}

function findMagick() {
  for (const cmd of ['magick', 'convert']) {
    try {
      execFileSync(cmd, ['-version'], { stdio: 'ignore' });
      return cmd;
    } catch {}
  }
  return null;
}

const magick = findMagick();
if (!magick) {
  console.warn('[optimize] ImageMagick not found — skipping image compression (pruning only)');
  console.log(`[optimize] freed ${(freed / 1024 / 1024).toFixed(2)}MB by pruning`);
  process.exit(0);
}

// maxWidth 0 = keep dimensions (lossless recompress only)
const JOBS = [
  { file: 'catch_logo.png', maxWidth: 640 },
  { file: 'app_icon_512.png', maxWidth: 0 },
  { file: 'app_icon_192.png', maxWidth: 0 },
  { dir: 'stickers', maxWidth: 320 },
  { dir: 'avatars', maxWidth: 256 },
  { dir: 'cards', maxWidth: 0 } // originals preserved, lossless only
];

let before = 0;
let after = 0;
function optimizeFile(file, maxWidth) {
  if (!existsSync(file)) return;
  const sizeBefore = statSync(file).size;
  const tmp = `${file}.opt.png`;
  const args = [file, '-strip'];
  if (maxWidth > 0) args.push('-resize', `${maxWidth}x>`);
  args.push('-define', 'png:compression-level=9', tmp);
  try {
    execFileSync(magick, args, { stdio: 'ignore' });
    const sizeAfter = statSync(tmp).size;
    before += sizeBefore;
    if (sizeAfter < sizeBefore) {
      rmSync(file);
      execFileSync('mv', [tmp, file]);
      after += sizeAfter;
    } else {
      rmSync(tmp);
      after += sizeBefore;
    }
  } catch {
    if (existsSync(tmp)) rmSync(tmp);
    console.warn(`[optimize] failed on ${path.relative(dist, file)}, kept original`);
  }
}

for (const job of JOBS) {
  if (job.file) {
    optimizeFile(path.join(dist, job.file), job.maxWidth);
  } else {
    const dir = path.join(dist, job.dir);
    if (!existsSync(dir)) continue;
    for (const name of readdirSync(dir)) {
      if (/\.png$/i.test(name)) optimizeFile(path.join(dir, name), job.maxWidth);
    }
  }
}

console.log(
  `[optimize] images ${(before / 1024 / 1024).toFixed(2)}MB -> ${(after / 1024 / 1024).toFixed(2)}MB, ` +
  `pruned ${(freed / 1024 / 1024).toFixed(2)}MB unused`
);
