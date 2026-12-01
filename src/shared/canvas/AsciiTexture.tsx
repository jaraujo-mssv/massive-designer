import { useEffect, useRef } from "react";

/**
 * The Minimal themes' texture: an ASCII-art gradient falling from the top of
 * the canvas, like the dark canvas's red glow drawn in characters. Characters
 * sit on a fixed grid and get denser and stronger towards the top edge, with
 * smooth noise so the end of the gradient breaks up instead of ending in a line.
 * An optional clearing fades it out around a mark that sits on it ("Presented
 * by", centred at the top), so the mark stays readable.
 *
 * Drawn in Outfit (mono is only for code) on a <canvas> at the export's 2×, in
 * the theme's accent (`--canvas-red`), under everything else on the canvas. The
 * pattern is seeded, so the preview and the JPG export always match.
 */

/** From faint to dense; a cell below the first step stays empty. */
const RAMP = ".·:-=+*#%";
/** Characters across the canvas, whatever its width, so the texture scales with it. */
const COLUMNS = 84;
/** A cell's height over its width, about a character's. */
const CELL_RATIO = 1.45;
/** The character's size, as a share of the cell's height. */
const GLYPH = 0.78;
/** How far down the canvas the texture reaches, as a share of its height: to the middle. */
const REACH = 0.5;
/** The faintest and strongest characters' opacity. */
const ALPHA_MIN = 0.12;
const ALPHA_MAX = 0.5;
/** How fast the gradient builds towards the top: higher keeps its lower part, behind content, sparser. */
const CURVE = 2.4;
/** Drawn at the JPG export's scale. */
const SCALE = 2;
const WEIGHT = 500;

/** A stable pseudo-random number in [0, 1) for a grid point. */
function hash(x: number, y: number): number {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Smooth value noise in [0, 1). */
function noise(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = hash(ix, iy) + (hash(ix + 1, iy) - hash(ix, iy)) * sx;
  const bottom = hash(ix, iy + 1) + (hash(ix + 1, iy + 1) - hash(ix, iy + 1)) * sx;
  return top + (bottom - top) * sy;
}

/** An ellipse, in canvas px, where the texture fades out. */
export interface TextureClearing {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

interface AsciiTextureProps {
  width: number;
  height: number;
  /** Redraws when the theme (and so the accent) changes. */
  theme: string;
  clearing?: TextureClearing;
}

const smoothstep = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function AsciiTexture({ width, height, theme, clearing }: AsciiTextureProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let cancelled = false;
    const draw = () => {
      const canvas = ref.current;
      const ctx = canvas?.getContext("2d");
      if (cancelled || !canvas || !ctx) return;
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = getComputedStyle(canvas).getPropertyValue("--canvas-red").trim() || "#d74939";
      const cellW = width / COLUMNS;
      const cellH = cellW * CELL_RATIO;
      const rows = Math.ceil((height * REACH) / cellH);
      ctx.font = `${WEIGHT} ${cellH * GLYPH}px Outfit, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      // Row 0 is the top one, so the grid starts exactly at the canvas's top edge.
      for (let r = 0; r < rows; r++) {
        const rise = 1 - r / rows;
        const y = (r + 0.5) * cellH;
        for (let c = 0; c < COLUMNS; c++) {
          const x = (c + 0.5) * cellW;
          // Broad swells, then a finer grain, on top of the build-up towards the top.
          let density = rise ** CURVE * 1.1 + (noise(c / 7, r / 3.5) - 0.5) * 0.5 + (noise(c / 2.2 + 50, r / 1.4 + 50) - 0.5) * 0.18;
          // Nothing right behind the clearing's mark, rising back to full over about half its size again.
          if (clearing) density *= smoothstep(0.8, 1.5, Math.hypot((x - clearing.x) / clearing.rx, (y - clearing.y) / clearing.ry));
          if (density < 0.06) continue;
          const d = Math.min(1, density);
          ctx.globalAlpha = ALPHA_MIN + (ALPHA_MAX - ALPHA_MIN) * d;
          ctx.fillText(RAMP[Math.min(RAMP.length - 1, Math.floor(d * RAMP.length))], x, y);
        }
      }
      ctx.globalAlpha = 1;
    };
    draw();
    // Again once Outfit has loaded, which the first pass may have missed.
    document.fonts?.load(`${WEIGHT} 20px Outfit`).then(draw, draw);
    return () => {
      cancelled = true;
    };
  }, [width, height, theme, clearing?.x, clearing?.y, clearing?.rx, clearing?.ry]);

  return (
    <canvas
      ref={ref}
      aria-hidden
      width={width * SCALE}
      height={height * SCALE}
      style={{ position: "absolute", left: 0, top: 0, width, height, zIndex: -1, pointerEvents: "none" }}
    />
  );
}
