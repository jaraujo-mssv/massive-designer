import type { LegibleSizes } from '@/shared/canvas/legibility';
import type { Rect } from '@/shared/canvas/squarify';
import { textWidth } from '@/shared/canvas/measureText';

/**
 * The Minimal themes' List (themes.ts `minimal`): text only, like a printed
 * ranking. Each row is the rank in the accent, right-aligned in a gutter, then
 * the name, and the value (when the sheet has one) at the row's right in dim
 * text. No cards or rank styles, and no logos unless they're switched on: then
 * a logo, about as tall as the name, sits between the rank and the name.
 *
 * Rows fill each column top to bottom, ranked down the first column first, and
 * the columns are as many as gives the biggest names: up to MAX_COLUMNS, as
 * many as a hundred names need. Each column is as wide as its own longest row,
 * so one long name only widens its column. Every row shares one name size `f`;
 * only when that gains a lot does a name too long for its column shrink on its
 * own, never below MIN_NAME_SHARE of `f`. The block keeps its natural size and
 * is centred in the box, so the header can sit just above it (TileCanvas
 * reports the space).
 */

export const MINIMAL_NAME_WEIGHT = 400;
export const MINIMAL_NUMBER_WEIGHT = 700;
export const MINIMAL_VALUE_WEIGHT = 400;
export const MINIMAL_LINE_HEIGHT = 1.2;

/** A row's height, as a multiple of the name size: the reference list's spacing. */
const PITCH = 1.6;
/** Between the number and the name, as a multiple of the name size. */
const NUMBER_GAP = 0.45;
/** The logo's side and the gap after it, when logos are shown, as multiples of the name size. */
const LOGO_SCALE = 1.1;
const LOGO_GAP = 0.4;
/** The value's size, as a share of the name size, and the room before it. */
const VALUE_SCALE = 0.85;
const VALUE_GAP = 0.8;
/** Between columns, as multiples of the name size: at least this, and spread up to the most. */
const COLUMN_GAP_MIN = 1.4;
const COLUMN_GAP_MAX = 4;
/** Names grow up to this many times the phone-readable minimum. */
const MAX_NAME_SCALE = 2;
/** A long name shrinks on its own down to this share of the shared size, rather than shrinking every name. */
const MIN_NAME_SHARE = 0.8;
/** Shrinking long names is worth it only when it makes every other name at least this much bigger. */
const SHRINK_GAIN = 1.15;
/** Column counts whose name size is within this share of the best are compared by count: the fewest wins. */
const TIE = 0.02;
const MAX_COLUMNS = 5;
/** Widths are measured once at 100px and scaled; this covers the rounding. */
const WIDTH_SLACK = 1.02;

export interface MinimalListEntry {
  name: string;
  value: string | null;
  rank: number;
}

export interface MinimalListLayout {
  /** One row per entry, in order: down the first column, then the next. */
  rects: Rect[];
  /** Each entry's name size: the shared size, or smaller for a name too long for its column. */
  nameSizes: number[];
  /** The shared name size, which the numbers share too. */
  nameSize: number;
  valueSize: number;
  /** From the row's left edge to the logo (or the name): the widest number and the gap after it. */
  gutter: number;
  numberGap: number;
  /** The logo's side and the gap after it, or 0 when logos are hidden. */
  logoSize: number;
  logoGap: number;
  /** The room kept at the row's right for the value (0 when no entry has one), and the gap before it. */
  valueRoom: number;
  valueGap: number;
  columns: number;
  /** Some names are smaller than `legible.primary`. */
  shrunk: boolean;
}

interface Option {
  columns: number;
  rows: number;
  f: number;
  /** Each column's width at a name size of 1px. */
  units: number[];
}

/**
 * Lays out the Minimal List in `box`, or null when there's no room. See the
 * file comment for the rules; `logos` keeps room for a logo in every row.
 */
export function minimalListLayout(
  entries: MinimalListEntry[],
  box: { w: number; h: number },
  legible: LegibleSizes,
  logos = false,
): MinimalListLayout | null {
  const n = entries.length;
  if (n === 0 || box.w <= 0 || box.h <= 0) return null;

  // Widths at 100px; everything else scales with the name size.
  const nameW = entries.map((e) => textWidth(e.name, 100, MINIMAL_NAME_WEIGHT) * WIDTH_SLACK);
  const numberW = Math.max(...entries.map((e) => textWidth(String(e.rank), 100, MINIMAL_NUMBER_WEIGHT))) * WIDTH_SLACK;
  const values = entries.map((e) => e.value).filter((v): v is string => !!v);
  const valueW = values.length
    ? Math.max(...values.map((v) => textWidth(v, 100 * VALUE_SCALE, MINIMAL_VALUE_WEIGHT))) * WIDTH_SLACK
    : 0;
  // A row's width at a name size of 1px, less its name.
  const logoUnit = logos ? LOGO_SCALE + LOGO_GAP : 0;
  const chrome = numberW / 100 + NUMBER_GAP + logoUnit + (valueW ? VALUE_GAP + valueW / 100 : 0);
  const fMax = legible.primary * MAX_NAME_SCALE;

  const best = (nameShare: number): Option => {
    let pick: Option | null = null;
    for (let k = 1; k <= Math.min(MAX_COLUMNS, n); k++) {
      const rows = Math.ceil(n / k);
      // Every column filled but the last: a count that leaves a column empty is the same as one fewer.
      if (k > 1 && Math.ceil(n / rows) < k) continue;
      // Each column as wide as its longest name (at nameShare of the shared size) needs.
      const units = Array.from(
        { length: k },
        (_, c) => chrome + (Math.max(...nameW.slice(c * rows, (c + 1) * rows)) * nameShare) / 100,
      );
      const fH = box.h / (rows * PITCH);
      const fW = box.w / (units.reduce((a, b) => a + b, 0) + (k - 1) * COLUMN_GAP_MIN);
      const f = Math.min(fH, fW, fMax);
      if (!pick || f > pick.f * (1 + TIE)) pick = { columns: k, rows, f, units };
    }
    return pick!;
  };
  const full = best(1);
  const shrinking = best(MIN_NAME_SHARE);
  const o = shrinking.f > full.f * SHRINK_GAIN ? shrinking : full;
  const f = o.f;

  // Each column as wide as its rows need, spread over the width up to
  // COLUMN_GAP_MAX apart, and the block centred.
  const widths = o.units.map((u) => u * f);
  const used = widths.reduce((a, b) => a + b, 0);
  const gap = o.columns > 1 ? Math.max(0, Math.min(COLUMN_GAP_MAX * f, (box.w - used) / (o.columns - 1))) : 0;
  const blockW = used + (o.columns - 1) * gap;
  const rowH = f * PITCH;
  const blockH = o.rows * rowH;
  const lefts = widths.map((_, c) => (box.w - blockW) / 2 + widths.slice(0, c).reduce((a, b) => a + b, 0) + c * gap);
  const top = Math.max(0, (box.h - blockH) / 2);

  const gutter = (numberW / 100) * f + NUMBER_GAP * f;
  const valueRoom = valueW ? (valueW / 100) * f : 0;
  const valueGap = valueW ? VALUE_GAP * f : 0;

  const rects: Rect[] = [];
  const nameSizes: number[] = [];
  entries.forEach((_, i) => {
    const col = Math.floor(i / o.rows);
    const row = i % o.rows;
    rects.push({ x: lefts[col], y: top + row * rowH, w: widths[col], h: rowH });
    // A name wider than its room shrinks to fit, never below MIN_NAME_SHARE (the layout made room for that).
    const nameRoom = widths[col] - gutter - logoUnit * f - valueRoom - valueGap;
    const wide = (nameW[i] / 100) * f;
    nameSizes.push(wide <= nameRoom ? f : Math.max(f * MIN_NAME_SHARE, (f * nameRoom) / wide));
  });

  return {
    rects,
    nameSizes,
    nameSize: f,
    valueSize: f * VALUE_SCALE,
    gutter,
    numberGap: NUMBER_GAP * f,
    logoSize: logos ? LOGO_SCALE * f : 0,
    logoGap: logos ? LOGO_GAP * f : 0,
    valueRoom,
    valueGap,
    columns: o.columns,
    shrunk: nameSizes.some((s) => s < legible.primary),
  };
}
