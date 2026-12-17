// Her speech bubbles, drawn as a single inked outline so the tail has no seam.
window.Comic = (() => {
  const INK = "#231c45";

  /** box: [left, top, width, height]. tail: [where it leaves the bottom edge, tip x, tip y]. Returns SVG markup. */
  function bubble({ box: [x, y, w, h], tail: [tx, tipX, tipY], lines }) {
    const r = h / 2.1;
    const b = y + h;
    const R = x + w;
    const d = `M ${x + r} ${y} L ${R - r} ${y} Q ${R} ${y} ${R} ${y + r} Q ${R} ${b} ${R - r} ${b}
      L ${tx + 26} ${b} Q ${tx + 22} ${(b + tipY) / 2} ${tipX} ${tipY} Q ${tx - 22} ${(b + tipY) / 2} ${tx - 26} ${b}
      L ${x + r} ${b} Q ${x} ${b} ${x} ${y + r} Q ${x} ${y} ${x + r} ${y} Z`;
    const step = 62;
    const first = y + h / 2 - ((lines.length - 1) * step) / 2 + 17;
    return `<path d="${d}" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
      ${lines.map((t, i) => `<text x="${x + w / 2}" y="${first + i * step}">${t}</text>`).join("")}`;
  }

  return { bubble };
})();
