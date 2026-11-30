// The social media kit banners. Load it before image-kit.js. After every field change it:
// - keeps each line of the headline from wrapping (lines break only where the headline field has a line break): it
//   starts the headline at --headline-size and shrinks it until its longest line fits --headline-max (both set on
//   #canvas in banner.css), so an edited headline gets smaller instead of wrapping;
// - scales the two windows alike, each from its corner, until they fill the height between the insets but for
//   --windows-gap, or up to --windows-max-scale;
// - draws the ASCII gradient on the left, into a <canvas class="ascii"> it adds behind everything but the background.

// The gradient is the Minimal themes' texture (src/shared/canvas/AsciiTexture.tsx) turned on its side: characters on a
// fixed grid, denser and stronger towards the left edge, with smooth noise so its end breaks up instead of ending in a
// line. In Outfit (mono is only for code), in --m-red, drawn at the render's 2×. Seeded, so every render matches.
const RAMP = ".·:-=+*#%"; // from faint to dense; a cell below the first step stays empty
const CELL_RATIO = 1.45; // a cell's height over its width, about a character's
const GLYPH = 0.78; // the character's size, as a share of the cell's height
const ALPHA_MIN = 0.12;
const ALPHA_MAX = 0.42;
const CURVE = 1.7; // how fast it builds towards the edge: higher keeps the inner part, nearer the headline, sparser
const SCALE = 2;
const WEIGHT = 500;

function hash(x, y) {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y) {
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

function drawAscii(canvas, styles) {
  let el = canvas.querySelector("canvas.ascii");
  if (!el) {
    el = document.createElement("canvas");
    el.className = "ascii";
    el.setAttribute("aria-hidden", "true");
    const bg = canvas.querySelector(".m-bg-dark");
    bg ? bg.after(el) : canvas.prepend(el);
  }
  const width = canvas.offsetWidth;
  const height = canvas.offsetHeight;
  el.width = width * SCALE;
  el.height = height * SCALE;
  el.style.width = `${width}px`;
  el.style.height = `${height}px`;
  const ctx = el.getContext("2d");
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = styles.getPropertyValue("--m-red").trim() || "#d74939";
  const cellW = parseFloat(styles.getPropertyValue("--ascii-cell"));
  const cellH = cellW * CELL_RATIO;
  const columns = Math.ceil((width * parseFloat(styles.getPropertyValue("--ascii-reach"))) / cellW);
  const rows = Math.ceil(height / cellH);
  ctx.font = `${WEIGHT} ${cellH * GLYPH}px Outfit, sans-serif`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  // Column 0 is the left one, so the grid starts exactly at the canvas's left edge.
  for (let r = 0; r < rows; r++) {
    const y = (r + 0.5) * cellH;
    // How far in this row reaches, between half and all of the columns: broad swells down the edge, so the gradient
    // doesn't stand in a straight band.
    const reach = columns * (0.5 + 0.5 * noise(r / 5, 7.3));
    for (let c = 0; c < columns; c++) {
      const x = (c + 0.5) * cellW;
      const rise = Math.max(0, 1 - c / reach);
      // Then a medium and a finer grain on top of the build-up towards the edge.
      const density = rise ** CURVE + (noise(r / 3, c / 4) - 0.5) * 0.4 + (noise(r / 1.6 + 50, c / 1.6 + 50) - 0.5) * 0.2;
      if (density < 0.06) continue;
      const d = Math.min(1, density);
      ctx.globalAlpha = ALPHA_MIN + (ALPHA_MAX - ALPHA_MIN) * d;
      ctx.fillText(RAMP[Math.min(RAMP.length - 1, Math.floor(d * RAMP.length))], x, y);
    }
  }
  ctx.globalAlpha = 1;
}

function fitWindows(canvas, styles) {
  const area = canvas.querySelector(".windows");
  // offsetHeight is the layout height, before any scale.
  const natural = area.querySelector(".window").offsetHeight + area.querySelector(".prompt").offsetHeight;
  const gap = parseFloat(styles.getPropertyValue("--windows-gap"));
  const max = parseFloat(styles.getPropertyValue("--windows-max-scale"));
  canvas.style.setProperty("--windows-scale", String(Math.min(max, (area.clientHeight - gap) / natural)));
}

window.onFields = async () => {
  const canvas = document.getElementById("canvas");
  const headline = canvas.querySelector(".headline");
  const line = headline.querySelector(".line");
  const styles = getComputedStyle(canvas);
  const max = parseFloat(styles.getPropertyValue("--headline-size"));
  const maxWidth = parseFloat(styles.getPropertyValue("--headline-max"));
  let size = max;
  headline.style.fontSize = `${size}px`;
  while (line.offsetWidth > maxWidth && size > max * 0.4) {
    size -= 0.5;
    headline.style.fontSize = `${size}px`;
  }
  // The texture's weight isn't on the page as text, so fonts.ready doesn't wait for it.
  await document.fonts.load(`${WEIGHT} 20px Outfit`);
  fitWindows(canvas, styles);
  drawAscii(canvas, styles);
};
