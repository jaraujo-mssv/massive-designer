// AI mockups of the merch: one top-down desk photo per product group, and each shirt on a body, made through
// ElevenLabs (GPT Image 2) from the design PNGs that `npm run merch` renders. It costs plan credits, so it isn't part
// of `npm run merch`.
//
//   npm run merch:mockups [-- --only=button,pin|worn|tee-default] [--colour=black,white] [--print] [--yes]
//
// A group's prompt is scripts/merch/mockups/<id>.txt. The script adds the list of its reference images, in the order
// they're attached (the API takes no text between images). Button and pin faces are sent cropped to the circle that
// shows on the front. The photo lands in public/merch-files/mockups/<id>.jpg, which the Merch tab shows.
// --print shows the prompts and makes the crops (in output/merch/mockup-refs/), free. Key: ELEVENLABS_IMAGE_API_KEY in
// .env, or ELEVENLABS_API_KEY when that one has the image_video_generation permission.
import { readdirSync, readFileSync, unlinkSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { createInterface } from "node:readline/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import * as elevenlabs from "../content/lib/elevenlabs-image.mjs";
import { cropFaces } from "./crop-faces.mjs";
import { shirtsWithPhotos, writePreviews } from "./previews.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(__dirname, "..", "..");
const pngDir = resolve(repoRoot, "public", "merch-files", "png");
const outDir = resolve(repoRoot, "public", "merch-files", "mockups");
const refsDir = resolve(repoRoot, "output", "merch", "mockup-refs");

// The groups, as the Merch tab's products name them. `art`: a round file's width in inches; its 1 in face is cropped.
const GROUPS = {
  button: { what: "the printed face of a 1-inch button", art: 1.31 },
  pin: { what: "the printed face of a 1-inch round pin", art: 1.125 },
  enamel: { what: "the design of an enamel pin, cut to its outline" },
  sticker: { what: "the design of a die-cut sticker, cut to its outline" },
};

// The shirts on a body (--only=worn for all of them): one photo per shirt and colour, <shirt>-worn-<colour>.jpg, the
// front and the back side by side, from mockups/worn.txt, then cropped below the chin (crop-faces.mjs). Each sends that colour's vector mockups (`flats`, where the
// prints sit) and its two prints (`front`, `back`), cut to the artwork and laid on the fabric's colour. A shirt with
// `back: null` has nothing on the back: it sends the front alone, and the photo shows the back plain.
const COLOURS = {
  black: { name: "black", ground: "#1b1b1c" },
  orange: { name: "terracotta, a warm soft coral orange", ground: "#ff9364" },
  white: { name: "white", ground: "#ffffff" },
};
const PLACEMENT = "the front centred on the chest, the back centred on the upper back, below the collar.";
const PLACEMENT_FRONT_ONLY =
  "the front centred on the chest. The back has no print at all: it is the plain fabric, with no text, logo, number or graphic.";
const SHIRTS = {
  "tee-mountain": {
    front: "tee-front",
    back: "tee-back-mountain",
    flats: ["tee-front", "tee-back-mountain"],
    person: "The model is a woman in her late twenties with shoulder-length dark curly hair and a calm, natural smile, standing relaxed with her arms by her sides, in plain dark blue jeans.",
  },
  "tee-404": {
    front: "tee-front",
    back: "tee-back-404",
    flats: ["tee-front", "tee-back-404"],
    person: "The model is a man in his early thirties with short brown hair and a short beard, standing relaxed with his arms by his sides, in plain black jeans.",
  },
  "tee-default": {
    front: "tee-default-front",
    back: "tee-default-back",
    flats: ["tee-default-back"],
    person: "The model is a man in his mid-twenties with short black hair, standing relaxed with his arms by his sides, in plain light grey chinos.",
  },
  "tee-ratelimit": {
    front: "tee-ratelimit-front",
    back: "tee-ratelimit-back",
    flats: ["tee-ratelimit-back"],
    person: "The model is a woman in her thirties with straight black hair tied back, standing relaxed with her arms by her sides, in plain dark blue jeans.",
  },
  "tee-gains": {
    front: "tee-gains-front",
    back: "tee-gains-back",
    flats: ["tee-gains-back"],
    person: "The model is a muscular man in his late twenties with a shaved head, a broad chest and shoulders and big, toned arms filling the sleeves, standing relaxed with his arms by his sides, in grey sweat shorts.",
  },
  "tee-itsmassive": {
    front: "tee-itsmassive-front",
    back: "tee-itsmassive-back",
    flats: ["tee-itsmassive-back"],
    person: "The model is a woman in her mid-twenties with long wavy auburn hair, standing relaxed with her arms by her sides, in plain black trousers.",
  },
  "tee-gains99": {
    front: "tee-gains-front",
    back: "tee-gains99-back",
    flats: ["tee-gains99-back"],
    person: "The model is an athletic woman in her late twenties with her hair in a high ponytail and toned shoulders and arms, standing relaxed with her arms by her sides, in black athletic shorts.",
  },
  "tee-default-front-only": {
    front: "tee-default-front",
    back: null,
    flats: ["tee-default-front"],
    person: "The model is a woman in her early thirties with short curly black hair, standing relaxed with her arms by her sides, in plain light blue jeans.",
  },
  "tee-askme": {
    front: "tee-askme-front",
    back: "tee-itsmassive-back",
    flats: ["tee-askme-back"],
    person: "The model is a man in his early forties with short salt-and-pepper hair and a trimmed grey beard, standing relaxed with his arms by his sides, in plain dark blue jeans.",
  },
  "tank-gains": {
    garment: "tank top",
    front: "tee-gains-front",
    back: "tee-gains-back",
    flats: ["tank-gains-back"],
    person: "The model is a muscular man in his thirties with short dark hair and toned arms, standing relaxed with his arms by his sides, in black athletic shorts.",
  },
  "tank-itsmassive": {
    garment: "tank top",
    front: "tee-itsmassive-front",
    back: "tee-itsmassive-back",
    flats: ["tank-itsmassive-back"],
    person: "The model is a woman in her late twenties with a short dark bob and athletic shoulders, standing relaxed with her arms by her sides, in grey athletic shorts.",
  },
  "tank-gains99": {
    garment: "tank top",
    front: "tee-gains-front",
    back: "tee-gains99-back",
    flats: ["tank-gains99-back"],
    person: "The model is a tall, muscular man in his mid-thirties with a short dark fade and a trimmed beard, broad shoulders and big arms, standing relaxed with his arms by his sides, in black basketball shorts.",
  },
};

const die = (msg) => {
  console.error(`[mockups] ${msg}`);
  process.exit(1);
};

const flags = {};
for (const arg of process.argv.slice(2)) {
  const m = /^--([\w-]+)(?:=(.*))?$/.exec(arg);
  if (!m) die(`unexpected argument: ${arg}`);
  flags[m[1]] = m[2] ?? true;
}
const NAMES = [...Object.keys(GROUPS), "worn", ...Object.keys(SHIRTS)];
const only = typeof flags.only === "string" ? flags.only.split(",").map((s) => s.trim()) : [...Object.keys(GROUPS), "worn"];
const unknown = only.filter((id) => !NAMES.includes(id));
if (unknown.length) die(`no group named ${unknown.join(", ")}. Groups: ${NAMES.join(", ")}`);
const colours = typeof flags.colour === "string" ? flags.colour.split(",").map((s) => s.trim()) : Object.keys(COLOURS);
const badColour = colours.filter((c) => !COLOURS[c]);
if (badColour.length) die(`no colour named ${badColour.join(", ")}. Colours: ${Object.keys(COLOURS).join(", ")}`);

/** "button-logo-dark" → "Logo · Dark" */
const designName = (file, id) =>
  file
    .slice(id.length + 1)
    .split("-")
    .map((word) => word[0].toUpperCase() + word.slice(1))
    .join(" · ");

/** The 1 in face of a round print file: a centred circle on a transparent ground. */
async function faceOf(src, out, art) {
  const { width } = await sharp(src).metadata();
  const face = Math.round(width / art);
  const inset = Math.round((width - face) / 2);
  const mask = Buffer.from(`<svg width="${face}" height="${face}"><circle cx="${face / 2}" cy="${face / 2}" r="${face / 2}"/></svg>`);
  await sharp(src)
    .extract({ left: inset, top: inset, width: face, height: face })
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toFile(out);
  return out;
}

/** A shirt print, cut to its artwork with a margin and laid on the fabric's colour, at most 1600 px. */
async function printOn(file, ground, out) {
  const { data, info } = await sharp(resolve(pngDir, `${file}.png`)).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  // sharp resizes before it extends, and flattens before it extends: the margin is the ground's colour, 8% of the side.
  const pad = Math.round((Math.min(1600, Math.max(info.width, info.height)) * 0.08));
  await sharp(data)
    .flatten({ background: ground })
    .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
    .extend({ top: pad, bottom: pad, left: pad, right: pad, background: ground })
    .png()
    .toFile(out);
  return out;
}

const jobs = [];
const shirts = Object.keys(SHIRTS).filter((id) => only.includes(id) || only.includes("worn"));
if (shirts.length) await mkdir(resolve(refsDir, "worn"), { recursive: true });
for (const id of shirts) {
  const shirt = SHIRTS[id];
  const garment = shirt.garment ?? "T-shirt";
  for (const colour of colours) {
    const { name, ground } = COLOURS[colour];
    const refs = shirt.flats.map((flat) => resolve(outDir, `${flat}-${colour}.jpg`));
    refs.push(await printOn(`${shirt.front}-${colour}`, ground, resolve(refsDir, "worn", `${shirt.front}-${colour}.png`)));
    if (shirt.back) refs.push(await printOn(`${shirt.back}-${colour}`, ground, resolve(refsDir, "worn", `${shirt.back}-${colour}.png`)));
    const list = [
      ...shirt.flats.map((flat, i) =>
        !shirt.back
          ? `Image ${i + 1}: the flat mockup of the ${garment}'s front, where its print sits. Its back is plain.`
          : shirt.flats.length > 1
            ? `Image ${i + 1}: the flat mockup of the ${garment}'s ${i ? "back" : "front"}, where its print sits.`
            : `Image ${i + 1}: the flat mockup of the ${garment}, front and back, where the prints sit.`,
      ),
      `Image ${shirt.flats.length + 1}: the front print, on the fabric's colour.`,
      ...(shirt.back ? [`Image ${shirt.flats.length + 2}: the back print, on the fabric's colour.`] : []),
    ].join("\n");
    const prompt = readFileSync(resolve(__dirname, "mockups", "worn.txt"), "utf8")
      .trim()
      .replaceAll("{garment}", garment)
      .replaceAll("{colour}", name)
      .replaceAll("{person}", shirt.person)
      .replaceAll("{placement}", shirt.back ? PLACEMENT : PLACEMENT_FRONT_ONLY);
    const jobId = `${id}-worn-${colour}`;
    jobs.push({ id: jobId, refs, prompt: `${prompt}\n\nThe reference images, in the order attached:\n${list}`, out: resolve(outDir, `${jobId}.jpg`), worn: true });
  }
}
for (const id of only.filter((id) => GROUPS[id])) {
  const group = GROUPS[id];
  const files = readdirSync(pngDir)
    .filter((f) => f.startsWith(`${id}-`) && f.endsWith(".png"))
    .sort()
    .map((f) => f.slice(0, -4));
  if (!files.length) die(`no ${id} designs in ${pngDir}: run npm run merch first`);
  if (group.art) await mkdir(resolve(refsDir, id), { recursive: true });
  const refs = [];
  for (const file of files) {
    const src = resolve(pngDir, `${file}.png`);
    refs.push(group.art ? await faceOf(src, resolve(refsDir, id, `${file}.png`), group.art) : src);
  }
  const list = files.map((file, i) => `Image ${i + 1}: ${group.what}, ${designName(file, id)}.`).join("\n");
  const prompt = `${readFileSync(resolve(__dirname, "mockups", `${id}.txt`), "utf8").trim()}\n\nThe reference images, in the order attached:\n${list}`;
  jobs.push({ id, refs, prompt, out: resolve(outDir, `${id}.jpg`) });
}

if (flags.print) {
  for (const j of jobs) console.log(`--- ${j.id} (${j.refs.length} refs: ${j.refs.join(", ")})\n${j.prompt}\n`);
  process.exit(0);
}

// The image key when .env has one (the general key may lack the image_video_generation permission), else the general.
const general = elevenlabs.apiKey(); // also loads .env
const key = process.env.ELEVENLABS_IMAGE_API_KEY || general;
if (!key) die(`no API key: set ELEVENLABS_IMAGE_API_KEY (or ${elevenlabs.KEY_NAME}) in the environment or in .env`);
const model = elevenlabs.DEFAULT_MODEL;
console.log(`[mockups] ${jobs.length} mockup(s) with ${model} at 2K, cost unknown (ElevenLabs bills in plan credits):`);
for (const j of jobs) console.log(`  ${j.id} (${j.refs.length} designs)`);
if (!flags.yes) {
  if (!process.stdin.isTTY) die("not a terminal: pass --yes to confirm");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await rl.question("Generate? [y/N] ");
  rl.close();
  if (!/^y(es)?$/i.test(answer.trim())) die("cancelled");
}

await mkdir(outDir, { recursive: true });
let failed = 0;
for (const j of jobs) {
  try {
    const { file } = await elevenlabs.generateImage({ prompt: j.prompt, refs: j.refs, model, aspect: "3:2", size: "2K", out: j.out, key });
    // The tab links .jpg: anything else the API returns is re-encoded.
    if (file !== j.out) {
      await sharp(file).jpeg({ quality: 88 }).toFile(j.out);
      unlinkSync(file);
    }
    console.log(`  ✓ ${j.id} → ${j.out}`);
    // The faces are cropped off (crop-faces.mjs), the photo as generated kept in output/merch/worn-originals/
    if (j.worn) console.log((await cropFaces([j.id], { fresh: true })).join("\n"));
  } catch (e) {
    failed++;
    console.log(`  ✗ ${j.id}: ${elevenlabs.redact(e.message)}`);
  }
}
// Each shirt with new photos worn gets its preview (previews.mjs) remade, once it has all three colours
const worn = new Set(jobs.filter((j) => j.worn).map((j) => j.id.replace(/-worn-[a-z]+$/, "")));
const previews = shirtsWithPhotos().filter((shirt) => worn.has(shirt));
for (const path of await writePreviews(previews)) console.log(`  ✓ ${path}`);
if (failed) process.exit(1);
