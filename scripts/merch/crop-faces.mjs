// Crops the faces off the photos of the shirts worn (public/merch-files/mockups/<shirt>-worn-<colour>.jpg, from
// `npm run merch:mockups -- --only=worn`, which runs this after each one). The photo is two shots side by side, the
// front and the back: each half is cut just below the chin, at the face Vision finds in the front, and kept as wide as
// 3:2 allows round the person in it, so the Merch tab's 3:2 frame shows the whole shirt. macOS only: Vision finds the
// face (scripts/content/lib/faces.swift) and the people (cutout.swift).
//
//   node scripts/merch/crop-faces.mjs [<shirt>-worn-<colour>…] [--print]
//
// The photo as generated is kept in output/merch/worn-originals/ (not committed) and each crop starts from it, so
// running this again redoes the crop instead of cutting twice. A photo with a face in it is taken as a new original.
// --print shows the crops without writing them.
import { execFileSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");
const photoDir = resolve(repoRoot, "public", "merch-files", "mockups");
const originalDir = resolve(repoRoot, "output", "merch", "worn-originals");
const maskDir = resolve(repoRoot, "output", "merch", "worn-masks");
const FACES_SWIFT = resolve(repoRoot, "scripts", "content", "lib", "faces.swift");
const CUTOUT_SWIFT = resolve(repoRoot, "scripts", "content", "lib", "cutout.swift");

/** Below the face box's bottom, which sits at the chin, by this share of its height: through the neck, above the collar. */
const BELOW_CHIN = 0.2;

/** One JSON line per image from a Vision script. */
const vision = (script, args) =>
  execFileSync("swift", [script, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], maxBuffer: 1 << 24 })
    .trim()
    .split("\n")
    .map((l) => JSON.parse(l));

/** The lowest face's bottom and height, or null. */
const faceOf = (result) => {
  const face = (result.faces ?? []).sort((a, b) => b.y + b.h - (a.y + a.h))[0];
  return face ? { bottom: face.y + face.h, h: face.h } : null;
};

/**
 * Crops each photo named (all the worn ones by default); returns what it did, one line each. `fresh`: the photos are
 * just generated, so each is the new original, face or not (mockups.mjs).
 */
export async function cropFaces(ids, { print = false, fresh = false } = {}) {
  const names = ids?.length ? ids : readdirSync(photoDir).filter((f) => /-worn-.*\.jpg$/.test(f)).map((f) => f.slice(0, -4));
  if (!names.length) return [];
  await mkdir(originalDir, { recursive: true });
  await mkdir(maskDir, { recursive: true });

  // A photo with a face is uncropped: it becomes the original.
  const photos = names.map((id) => resolve(photoDir, `${id}.jpg`));
  const inPhotos = fresh ? [] : vision(FACES_SWIFT, photos);
  names.forEach((id, i) => {
    if (fresh || faceOf(inPhotos[i])) copyFileSync(photos[i], resolve(originalDir, `${id}.jpg`));
  });
  const report = [];
  const todo = names.filter((id) => {
    if (existsSync(resolve(originalDir, `${id}.jpg`))) return true;
    report.push(`  ✗ ${id}: no face found and no original in ${originalDir}, left as it is`);
    return false;
  });
  if (!todo.length) return report;

  const originals = todo.map((id) => resolve(originalDir, `${id}.jpg`));
  const faces = vision(FACES_SWIFT, originals);
  const masks = vision(CUTOUT_SWIFT, todo.flatMap((id, i) => [originals[i], resolve(maskDir, `${id}.gray`)]));

  for (const [i, id] of todo.entries()) {
    const face = faceOf(faces[i]);
    const mask = masks[i];
    if (!face || mask.error) {
      report.push(`  ✗ ${id}: ${face ? `no people found (${mask.error})` : "no face found in the original"}`);
      continue;
    }
    const { width: W, height: H } = mask;
    const bytes = readFileSync(mask.mask);
    const top = Math.round(face.bottom + face.h * BELOW_CHIN);
    const h = H - top;
    // Each half's width: the two side by side are 3:2
    const w = Math.min(Math.floor(W / 2), Math.round(h * 0.75));
    const halves = [];
    for (const x0 of [0, Math.floor(W / 2)]) {
      // The person's extent across this half, below the cut
      let min = Infinity;
      let max = -Infinity;
      for (let y = top; y < H; y += 2) {
        for (let x = x0; x < x0 + W / 2; x++) {
          if (bytes[y * W + x] > 127) {
            if (x < min) min = x;
            if (x > max) max = x;
          }
        }
      }
      const centre = Number.isFinite(min) ? (min + max) / 2 : x0 + W / 4;
      const left = Math.round(Math.max(x0, Math.min(x0 + W / 2 - w, centre - w / 2)));
      const lost = Number.isFinite(min) ? Math.max(0, left - min) + Math.max(0, max - (left + w - 1)) : 0;
      halves.push({ left, lost });
    }
    const lost = halves.map((half) => half.lost).filter(Boolean);
    report.push(
      `  ✓ ${id}: cut at y ${top}, ${2 * w} × ${h}` +
        (lost.length ? ` (the arms lose ${lost.join(" and ")} px at the sides)` : ", the whole person in each half"),
    );
    if (print) continue;
    const parts = await Promise.all(
      halves.map(({ left }) => sharp(originals[i]).extract({ left, top, width: w, height: h }).toBuffer()),
    );
    await sharp({ create: { width: 2 * w, height: h, channels: 3, background: "#ffffff" } })
      .composite(parts.map((input, n) => ({ input, left: n * w, top: 0 })))
      .jpeg({ quality: 88 })
      .toFile(resolve(photoDir, `${id}.jpg`));
  }
  return report;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const report = await cropFaces(args.filter((a) => !a.startsWith("--")), { print: args.includes("--print") });
  console.log(report.join("\n") || "  no worn photos to crop");
}
