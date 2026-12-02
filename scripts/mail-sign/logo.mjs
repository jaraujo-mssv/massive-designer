// The Email Signature tab's logo: the ink wordmark (public/logo-positive.svg) as a PNG, since Gmail and most
// mail apps drop SVG. The signature links it from the live site (SITE_URL + /email-signature/massive-logo.png).
//
//   node scripts/mail-sign/logo.mjs
//
// Drawn at 3× its size in the signature (132 × 45), on a white tile with rounded corners: on a white message the
// tile doesn't show, and in a dark-mode mail app it keeps the ink wordmark from vanishing on the dark ground.
// Keep DISPLAY in step with LOGO in src/tools/mail-sign/app/signature.ts.
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCE = path.join(ROOT, 'public/logo-positive.svg');
const OUT = path.join(ROOT, 'public/email-signature/massive-logo.png');

const SCALE = 3;
const DISPLAY = { width: 132, height: 45 };
const MARGIN = 6; // around the wordmark, in display px
const RADIUS = 6;

const width = DISPLAY.width * SCALE;
const height = DISPLAY.height * SCALE;
const logoWidth = (DISPLAY.width - 2 * MARGIN) * SCALE;
const logoHeight = (logoWidth * 79) / 290; // the source's viewBox
const logo = readFileSync(SOURCE, 'utf8').replace(
  /<svg width="290" height="79"/,
  `<svg x="${MARGIN * SCALE}" y="${(height - logoHeight) / 2}" width="${logoWidth}" height="${logoHeight}"`,
);
if (!logo.includes(`width="${logoWidth}"`)) throw new Error(`Unexpected <svg> in ${SOURCE}: expected 290 × 79.`);

const tile = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <rect width="${width}" height="${height}" rx="${RADIUS * SCALE}" fill="#ffffff"/>
  ${logo}
</svg>`;

mkdirSync(path.dirname(OUT), { recursive: true });
const info = await sharp(Buffer.from(tile)).png({ compressionLevel: 9 }).toFile(OUT);
console.log(`${path.relative(ROOT, OUT)}: ${info.width} × ${info.height}, ${(info.size / 1024).toFixed(1)} KB`);
