// Outlines the slanted letters of the T-shirt designs set over the logo's mountain, and cuts the gap round them out of
// the mountain, as plain paths, so the PDF that Chromium writes is vector and every viewer draws it the same (an SVG mask
// comes out as a raster soft mask that some viewers misplace or drop). For each design below, writes two paths into
// merch.html: #<id>-letters, the letters, and #<id>-mountain-shape, the logo's mountain less the letters grown by its
// gap, in the icon's own units so it keeps the logo gradient. A design with a ring and no icon (a jersey's number) gets
// #<id>-ring instead: its outline, the letters grown by the ring less the letters, so a halftone inside them shows the
// shirt between its dots. A halftone isn't cut here: merch.html clips it with real circles.
//
//   npm i --no-save clipper-lib && node scripts/merch/tees/outline-letters.mjs
//
// Run it after changing a design's lines, gap or placement below, which must match its group in merch.html. fontkit
// comes with hyperframes; the font is Outfit Black, or a design's own, the static file Google Fonts serves.
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const fontkit = require("fontkit");
const ClipperLib = require("clipper-lib");

const __dirname = dirname(fileURLToPath(import.meta.url));
const html = resolve(__dirname, "..", "merch.html");

// Each design in its own units, as its old <text> set the lines: centred on x, the baseline at y, slanted with
// skewX(SKEW) from the baseline (or the design's skew), a line's tracking added between its letters. font: its Google
// Fonts family, if not Outfit Black. icon: where #icon (viewBox 0 11.12 283.38 112.47) is drawn, its top-left and
// width. minPiece: the smallest piece of mountain kept, as a square's side (the solid designs; a halftone hides specks).
// ring: the outline's width, mitred as an SVG stroke is.
const DESIGNS = [
  {
    // #tee-back-404, in hundredths of an inch before its scale
    id: "tee-back-404",
    lines: [
      { text: "404", size: 300, x: -22, y: 300 },
      { text: "EXCUSE NOT FOUND", size: 96, x: -7, y: 450 },
    ],
    gap: 12,
    icon: { x: -450, y: 0, width: 900 },
  },
  {
    // #tee-itsmassive-front, in the print area's hundredths of an inch: MASSIVE the enamel tagline's × 7.2 and IT'S
    // two thirds of it, under a mountain 11 in wide
    id: "tee-itsmassive-front",
    lines: [
      { text: "IT’S", size: 122, x: 591.2, y: 431.7 },
      { text: "MASSIVE", size: 183.2, x: 585.9, y: 602.1 },
    ],
    gap: 8,
    minPiece: 16,
    icon: { x: 50, y: 100, width: 1100 },
  },
  {
    // #tee-askme-front: It's Massive's front without IT'S
    id: "tee-askme-front",
    lines: [{ text: "MASSIVE", size: 183.2, x: 585.9, y: 602.1 }],
    gap: 8,
    minPiece: 16,
    icon: { x: 50, y: 100, width: 1100 },
  },
  {
    // #tee-gains99-back, in the print area's hundredths of an inch: MASSIVE (Arvo Bold, tracked 0.06 em) and the 99
    // (Graduate, the digits drawn closer) each 11.9 in wide, the 99's ring included, from 0.05 in down
    id: "tee-gains99-back-name",
    font: "Arvo:wght@700",
    skew: 0,
    lines: [{ text: "MASSIVE", size: 229.7, x: 597.08, y: 180.1, tracking: 13.78 }],
  },
  {
    id: "tee-gains99-back-number",
    font: "Graduate",
    skew: 0,
    lines: [{ text: "99", size: 1096.5, x: 600, y: 1149, tracking: -88.2 }],
    ring: 36,
  },
];
const SKEW = -12;
const VIEWBOX = [0, 11.12, 283.38, 112.47];

const SCALE = 1000; // Clipper works in integers
const FLATNESS = 0.05; // the most a flattened curve strays, in a design's units

/** A Google Fonts family (as css2 names it: "Outfit:wght@900"), as fontkit reads its static TTF */
const fonts = new Map();
async function loadFont(family) {
  if (!fonts.has(family)) {
    const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family}`)).text();
    const url = /url\((https:[^)]+\.ttf)\)/.exec(css)?.[1];
    if (!url) throw new Error(`no TTF in Google Fonts' CSS for ${family}`);
    fonts.set(family, fontkit.create(Buffer.from(await (await fetch(url)).arrayBuffer())));
  }
  return fonts.get(family);
}

const fmt = (n) => (Math.round(n * 100) / 100).toString();

/** A cubic's points, flat to FLATNESS (each segment checked by its control points' distance from the chord). */
function flattenCubic(out, p0, p1, p2, p3, depth = 0) {
  const d = (p) => {
    const [dx, dy] = [p3[0] - p0[0], p3[1] - p0[1]];
    const len = Math.hypot(dx, dy) || 1;
    return Math.abs((p[0] - p0[0]) * dy - (p[1] - p0[1]) * dx) / len;
  };
  if (depth > 12 || Math.max(d(p1), d(p2)) <= FLATNESS) return out.push(p3);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const [a, b, c] = [mid(p0, p1), mid(p1, p2), mid(p2, p3)];
  const [e, f] = [mid(a, b), mid(b, c)];
  const g = mid(e, f);
  flattenCubic(out, p0, a, e, g, depth + 1);
  flattenCubic(out, g, f, c, p3, depth + 1);
}

/** Path commands ({ op, pts }) → the SVG d, and → closed polygons in Clipper's integer units. */
function toD(commands) {
  return commands
    .map(({ op, pts }) => op + pts.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join(" "))
    .join("");
}
function toPolygons(commands) {
  const polys = [];
  let poly = null;
  let at = [0, 0];
  for (const { op, pts } of commands) {
    if (op === "M") {
      poly = [pts[0]];
      polys.push(poly);
      at = pts[0];
    } else if (op === "L") {
      poly.push(pts[0]);
      at = pts[0];
    } else if (op === "Q") {
      const [c, end] = pts;
      const c1 = [at[0] + (2 / 3) * (c[0] - at[0]), at[1] + (2 / 3) * (c[1] - at[1])];
      const c2 = [end[0] + (2 / 3) * (c[0] - end[0]), end[1] + (2 / 3) * (c[1] - end[1])];
      flattenCubic(poly, at, c1, c2, end);
      at = end;
    } else if (op === "C") {
      flattenCubic(poly, at, pts[0], pts[1], pts[2]);
      at = pts[2];
    }
  }
  return polys.map((p) => p.map(([x, y]) => ({ X: Math.round(x * SCALE), Y: Math.round(y * SCALE) })));
}
const polygonsToD = (polys) =>
  polys.map((p) => "M" + p.map(({ X, Y }) => `${fmt(X / SCALE)} ${fmt(Y / SCALE)}`).join("L") + "Z").join("");

// The mountain, from #icon's path (absolute M L H V C Z), in the icon's units
const source = readFileSync(html, "utf8");
const iconD = /<symbol id="icon"[^>]*>\s*<path[^>]*\sd="([^"]+)"/.exec(source)?.[1];
if (!iconD) throw new Error("no #icon path in merch.html");
const mountain = [];
{
  const tokens = iconD.match(/[MLHVCZ]|-?\d*\.?\d+(?:e-?\d+)?/gi);
  let i = 0;
  let at = [0, 0];
  let start = [0, 0];
  let op = null;
  const num = () => Number(tokens[i++]);
  while (i < tokens.length) {
    if (/[A-Z]/i.test(tokens[i])) op = tokens[i++];
    if (op === "M") (at = start = [num(), num()]), mountain.push({ op: "M", pts: [at] }), (op = "L");
    else if (op === "L") (at = [num(), num()]), mountain.push({ op: "L", pts: [at] });
    else if (op === "H") (at = [num(), at[1]]), mountain.push({ op: "L", pts: [at] });
    else if (op === "V") (at = [at[0], num()]), mountain.push({ op: "L", pts: [at] });
    else if (op === "C") {
      const pts = [[num(), num()], [num(), num()], [num(), num()]];
      mountain.push({ op: "C", pts });
      at = pts[2];
    } else if (op === "Z") (mountain.push({ op: "Z", pts: [] }), (at = start), (op = null));
    else throw new Error(`#icon: unexpected ${op ?? tokens[i]} (absolute M L H V C Z only)`);
  }
}

const write = (id, d) => {
  const re = new RegExp(`(<path id="${id}"[^>]*\\sd=")[^"]*(")`);
  if (!re.test(updated)) throw new Error(`no <path id="${id}" d="…"> in merch.html`);
  updated = updated.replace(re, `$1${d}$2`);
};
let updated = source;

for (const { id, lines, gap, minPiece, icon, ring, font: family = "Outfit:wght@900", skew: slant = SKEW } of DESIGNS) {
  const font = await loadFont(family);
  const skew = Math.tan((slant * Math.PI) / 180);

  // The letters, laid out as Chromium sets a centred SVG <text> (kerned, the anchor half the advance)
  const letters = [];
  for (const line of lines) {
    const run = font.layout(line.text);
    const k = line.size / font.unitsPerEm;
    const tracking = (line.tracking ?? 0) / k;
    const advance = run.positions.reduce((sum, p) => sum + p.xAdvance, 0) + tracking * (run.glyphs.length - 1);
    let pen = -advance / 2;
    run.glyphs.forEach((glyph, i) => {
      const pos = run.positions[i];
      // Font units are y-up from the baseline; skewX slants x by y (SVG's y, down)
      const place = ([fx, fy]) => {
        const x = (pen + pos.xOffset + fx) * k;
        const y = -(pos.yOffset + fy) * k;
        return [line.x + x + skew * y, line.y + y];
      };
      for (const c of glyph.path.commands) {
        const map = { moveTo: "M", lineTo: "L", quadraticCurveTo: "Q", bezierCurveTo: "C", closePath: "Z" };
        const pts = [];
        for (let j = 0; j < c.args.length; j += 2) pts.push(place([c.args[j], c.args[j + 1]]));
        letters.push({ op: map[c.command], pts });
      }
      pen += pos.xAdvance + tracking;
    });
  }
  write(`${id}-letters`, toD(letters));

  // A ring round the letters (mitred, as an SVG stroke), in the design's own units
  if (ring) {
    const union = new ClipperLib.Paths();
    const c = new ClipperLib.Clipper();
    c.AddPaths(toPolygons(letters), ClipperLib.PolyType.ptSubject, true);
    c.Execute(ClipperLib.ClipType.ctUnion, union, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
    const grown = new ClipperLib.Paths();
    const o = new ClipperLib.ClipperOffset(4, FLATNESS * SCALE);
    o.AddPaths(union, ClipperLib.JoinType.jtMiter, ClipperLib.EndType.etClosedPolygon);
    o.Execute(grown, ring * SCALE);
    const band = new ClipperLib.Paths();
    const d = new ClipperLib.Clipper();
    d.AddPaths(grown, ClipperLib.PolyType.ptSubject, true);
    d.AddPaths(union, ClipperLib.PolyType.ptClip, true);
    d.Execute(ClipperLib.ClipType.ctDifference, band, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
    write(`${id}-ring`, polygonsToD(band));
    console.log(`✓ merch.html: #${id}'s letters (${letters.length} commands) and ring (${band.length} outlines)`);
  }
  if (!icon) continue;
  const iconScale = icon.width / VIEWBOX[2];

  // The letters into the icon's units, grown by the gap (round), and cut out of the mountain
  const toIcon = ({ X, Y }) => ({
    X: Math.round(((X / SCALE - icon.x) / iconScale + VIEWBOX[0]) * SCALE),
    Y: Math.round(((Y / SCALE - icon.y) / iconScale + VIEWBOX[1]) * SCALE),
  });
  const letterPolys = toPolygons(letters).map((p) => p.map(toIcon));
  const union = new ClipperLib.Paths();
  {
    const c = new ClipperLib.Clipper();
    c.AddPaths(letterPolys, ClipperLib.PolyType.ptSubject, true);
    c.Execute(ClipperLib.ClipType.ctUnion, union, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  }
  const grown = new ClipperLib.Paths();
  {
    const o = new ClipperLib.ClipperOffset(2, (FLATNESS / iconScale) * SCALE);
    o.AddPaths(union, ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon);
    o.Execute(grown, (gap / iconScale) * SCALE);
  }
  const cut = new ClipperLib.Paths();
  {
    const c = new ClipperLib.Clipper();
    c.AddPaths(toPolygons(mountain), ClipperLib.PolyType.ptSubject, true);
    c.AddPaths(grown, ClipperLib.PolyType.ptClip, true);
    c.Execute(ClipperLib.ClipType.ctDifference, cut, ClipperLib.PolyFillType.pftNonZero, ClipperLib.PolyFillType.pftNonZero);
  }
  // A speck of mountain left between a letter's arms, both gaps nearly meeting, would print as a dot: with minPiece,
  // drop any piece smaller than a square that wide
  const speck = ((minPiece ?? 0) / iconScale) ** 2 * SCALE * SCALE;
  const pieces = cut.filter((p) => Math.abs(ClipperLib.Clipper.Area(p)) >= speck);

  write(`${id}-mountain-shape`, polygonsToD(pieces));
  console.log(`✓ merch.html: #${id}'s letters (${letters.length} commands) and mountain (${pieces.length} outlines)`);
}
writeFileSync(html, updated);
