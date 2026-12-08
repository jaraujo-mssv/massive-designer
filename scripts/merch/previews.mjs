// The shirts' main previews for the Merch tab: a shirt's three photos worn (mockups/<shirt>-worn-<colour>.jpg, from
// `npm run merch:mockups -- --only=worn`, each the front and the back side by side) in one 3:2 picture,
// mockups/<shirt>-preview.jpg. On the left, large, the black shirt's front and back; on the right, one column of four:
// the white front and back, then the terracotta front and back, each cut square from the top of its half, round the
// print. merch:mockups remakes a shirt's preview after its photos; this remakes them by hand.
//
//   node scripts/merch/previews.mjs [<shirt>…]     (by default, every shirt with all three photos)
//
// The two large halves are cut narrower than the photos' (3:2 leaves them 0.62 wide for 1 tall), so arms can lose a
// little at the sides.
import { readdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const mockupDir = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "public", "merch-files", "mockups");

const WIDTH = 2400;
const HEIGHT = 1600;
const GAP = 12;
/** The share of a half's width a tile is cut from, round its middle, from the top */
const TILE_CUT = 0.86;

/** Where each panel sits in the picture: the black front and back, then the four tiles, top to bottom */
export function layout() {
  const tile = Math.floor((HEIGHT - 3 * GAP) / 4);
  const half = Math.floor((WIDTH - tile - 2 * GAP) / 2);
  const left = 2 * (half + GAP);
  return {
    front: { left: 0, top: 0, width: half, height: HEIGHT },
    back: { left: half + GAP, top: 0, width: half, height: HEIGHT },
    tiles: [0, 1, 2, 3].map((i) => ({ left, top: i * (tile + GAP), width: WIDTH - left, height: tile })),
  };
}

/** The shirts with all three photos, by their photos' names */
export function shirtsWithPhotos() {
  const files = readdirSync(mockupDir);
  return files
    .filter((f) => f.endsWith("-worn-black.jpg"))
    .map((f) => f.slice(0, -"-worn-black.jpg".length))
    .filter((shirt) => ["orange", "white"].every((c) => files.includes(`${shirt}-worn-${c}.jpg`)))
    .sort();
}

/** One half of a photo (0 the front, 1 the back), cut to a panel's shape and size */
async function cut(photo, side, panel, tile) {
  const { width, height } = await sharp(photo).metadata();
  const half = Math.floor(width / 2);
  // A tile: a square-ish cut round the middle of the half, from its top (just under the chin), where the prints are.
  // A large panel: the whole height, as wide as the panel's shape takes, round the half's middle.
  const w = tile ? Math.round(half * TILE_CUT) : Math.min(half, Math.round((height * panel.width) / panel.height));
  const h = tile ? Math.min(height, Math.round((w * panel.height) / panel.width)) : height;
  const left = side * half + Math.floor((half - w) / 2);
  return sharp(photo).extract({ left, top: 0, width: w, height: h }).resize(panel.width, panel.height).toBuffer();
}

/** Writes each shirt's preview; returns their paths */
export async function writePreviews(shirts = shirtsWithPhotos()) {
  const { front, back, tiles } = layout();
  const out = [];
  for (const shirt of shirts) {
    const photo = (colour) => resolve(mockupDir, `${shirt}-worn-${colour}.jpg`);
    const panels = [
      { input: await cut(photo("black"), 0, front), ...front },
      { input: await cut(photo("black"), 1, back), ...back },
      ...[
        ["white", 0],
        ["white", 1],
        ["orange", 0],
        ["orange", 1],
      ].map(async ([colour, side], i) => ({ input: await cut(photo(colour), side, tiles[i], true), ...tiles[i] })),
    ];
    const path = resolve(mockupDir, `${shirt}-preview.jpg`);
    await sharp({ create: { width: WIDTH, height: HEIGHT, channels: 3, background: "#ffffff" } })
      .composite((await Promise.all(panels)).map(({ input, left, top }) => ({ input, left, top })))
      .jpeg({ quality: 88 })
      .toFile(path);
    out.push(path);
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const asked = process.argv.slice(2);
  const known = shirtsWithPhotos();
  const missing = asked.filter((s) => !known.includes(s));
  if (missing.length) {
    console.error(`[previews] no three photos worn for ${missing.join(", ")}. Shirts: ${known.join(", ")}`);
    process.exit(1);
  }
  for (const path of await writePreviews(asked.length ? asked : known)) console.log(`  ✓ ${path}`);
  const { writeThumbs } = await import("./thumbs.mjs");
  console.log(`  ✓ ${await writeThumbs()} thumbnail(s)`);
}
