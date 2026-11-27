// Doppio poster entry for make.fun (Node 22, standard library only).
//
// Running this program renders the entry's poster and hands in the X post:
//   - it writes the poster to /output/entry.png (the 1200x675 PNG this
//     repository ships as poster.png, rendered in-session by render_poster.py
//     with Pillow from the brief's facts and the official Doppio logo SVG);
//   - it copies POST.json from the repository root to /output/POST.json,
//     where the gate reads the X post's address.
// Both runs write the same bytes: the poster is copied verbatim and the
// program refuses to run when either file is missing or malformed.
//
// Run it locally the way the grader does:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function renderPoster(): void {
  const posterPath = join(BOT_DIR, 'poster.png');
  const poster = readFileSync(posterPath);
  if (!poster.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error(`poster.png at ${posterPath} is not a PNG file`);
  }
  if (poster.length === 0 || poster.length > 1024 * 1024) {
    throw new Error(`poster.png at ${posterPath} has an unexpected size (${poster.length} bytes)`);
  }
  // The poster's IHDR chunk states its pixel size: refuse a poster that is
  // not the 1200x675 landscape the entry was designed for.
  const width = poster.readUInt32BE(16);
  const height = poster.readUInt32BE(20);
  if (width !== 1200 || height !== 675) {
    throw new Error(`poster.png at ${posterPath} is ${width}x${height}, not the 1200x675 poster`);
  }
  writeFileSync(join(OUTPUT_DIR, 'entry.png'), poster);
}

function handInPost(): void {
  const postPath = join(BOT_DIR, 'POST.json');
  const raw = readFileSync(postPath, 'utf8');
  const post = JSON.parse(raw) as unknown;
  if (typeof post !== 'object' || post === null || typeof (post as { url?: unknown }).url !== 'string') {
    throw new Error(`POST.json at ${postPath} does not hold {"url": "<x post address>"}`);
  }
  copyFileSync(postPath, join(OUTPUT_DIR, 'POST.json'));
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  renderPoster();
  handInPost();
} catch (err) {
  console.error(`main.ts failed: ${(err as Error).message}`);
  process.exit(1);
}
