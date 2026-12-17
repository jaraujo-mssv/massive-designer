// The storyboard's cartoon kit: flat SVG characters in a stick-figure webcomic style (round heads, dot
// eyes, thick ink lines, no boxes round the dialogue). Every character's origin is the floor between its
// feet, so a scene places one with x, y and scale. Each part keeps a class (.head, .arm-l, .eyes…) so a
// later animation pass can move it.
window.Toon = (() => {
  const INK = "#151515";
  const SKIN = "#f7cfa4";
  const HAIR_HIM = "#3a2f2f";
  const HAIR_HER = "#7a4029";
  const BLUE = "#4f8df5";
  const PINK = "#f07fa5";
  const GREEN = "#7df0b4";
  const SCREEN = "#1e2f3d";
  const SHELL = "#f4f6f3";

  const line = (d, w = 6, extra = "") =>
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
  const shape = (d, fill, w = 6) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;

  /** An arm: an inked tube from shoulder to hand through an elbow, with a round hand. */
  function arm(cls, [sx, sy], [ex, ey], [hx, hy], sleeve, hand) {
    const d = `M ${sx} ${sy} Q ${ex} ${ey} ${hx} ${hy}`;
    return `<g class="${cls}">
      <path d="${d}" fill="none" stroke="${INK}" stroke-width="40" stroke-linecap="butt"/>
      <circle cx="${sx}" cy="${sy}" r="20" fill="${INK}"/>
      <path d="${d}" fill="none" stroke="${sleeve}" stroke-width="28" stroke-linecap="butt"/>
      <circle cx="${sx}" cy="${sy}" r="14" fill="${sleeve}"/>
      <circle cx="${hx}" cy="${hy}" r="21" fill="${hand}" stroke="${INK}" stroke-width="6"/>
    </g>`;
  }

  const EYES = {
    dots: (x, y) => [-32, 32].map((e) => `<ellipse cx="${e + x}" cy="${-428 + y}" rx="8" ry="11" fill="${INK}"/>`).join(""),
    wide: (x, y) =>
      [-34, 34]
        .map(
          (e) => `<circle cx="${e}" cy="-432" r="25" fill="#fff" stroke="${INK}" stroke-width="5"/>
            <circle cx="${e + x}" cy="${-432 + y}" r="7" fill="${INK}"/>`,
        )
        .join(""),
    happy: () => line("M -46 -422 Q -32 -444 -18 -422") + line("M 18 -422 Q 32 -444 46 -422"),
  };
  const MOUTHS = {
    smile: line("M -26 -385 Q 0 -358 26 -385"),
    grin: shape("M -32 -392 Q 0 -338 32 -392 Z", "#8c2f39", 5),
    gasp: `<ellipse cx="0" cy="-372" rx="17" ry="24" fill="#8c2f39" stroke="${INK}" stroke-width="5"/>`,
    frown: line("M -24 -366 Q 0 -392 24 -366"),
    flat: line("M -22 -374 L 22 -374"),
  };
  const BROWS = {
    worried: line("M -50 -456 L -20 -468") + line("M 50 -456 L 20 -468"),
    none: "",
  };

  function person({ who, x, y, scale = 1, lean = 0, eyes = "dots", mouth = "smile", brows = "none", look = [0, 0], armL, armR, tears = false, sit = 0, behind = "" }) {
    const him = who === "him";
    const shirt = him ? BLUE : PINK;
    const legs = him ? "#39445c" : "#4d3b63";
    const l = armL ?? [[-92, -235], [-92, -160]];
    const r = armR ?? [[92, -235], [92, -160]];
    return `<g class="${who}" transform="translate(${x} ${y}) scale(${scale})">
      <g class="legs">
        ${shape(`M -56 ${-150 + sit} L -56 -16 L -10 -16 L -4 ${-110 + sit} L 4 ${-110 + sit} L 10 -16 L 56 -16 L 56 ${-150 + sit} Z`, legs)}
        ${shape("M -72 0 Q -72 -26 -40 -26 L -8 -26 L -8 0 Z", INK)}
        ${shape("M 72 0 Q 72 -26 40 -26 L 8 -26 L 8 0 Z", INK)}
      </g>
      <g class="upper" transform="translate(0 ${sit}) rotate(${lean} 0 -130)">
        ${him ? "" : shape("M -100 -440 C -122 -580 122 -580 100 -440 L 120 -292 Q 92 -268 58 -296 L -58 -296 Q -92 -268 -120 -292 Z", HAIR_HER)}
        ${behind}
        ${shape("M -62 -312 Q -62 -348 -28 -348 L 28 -348 Q 62 -348 62 -312 L 72 -122 L -72 -122 Z", shirt)}
        ${arm("arm-l", [-56, -304], l[0], l[1], shirt, SKIN)}
        ${arm("arm-r", [56, -304], r[0], r[1], shirt, SKIN)}
        <g class="head">
          <ellipse cx="0" cy="-430" rx="96" ry="102" fill="${SKIN}" stroke="${INK}" stroke-width="6"/>
          ${
            him
              ? shape("M -97 -436 C -112 -566 112 -566 97 -436 Q 92 -466 74 -482 Q 40 -474 6 -486 Q -36 -472 -78 -480 Q -92 -464 -97 -436 Z", HAIR_HIM)
              : shape("M -97 -428 C -112 -566 112 -566 97 -428 Q 88 -486 30 -502 Q -30 -470 -80 -478 Q -94 -456 -97 -428 Z", HAIR_HER)
          }
          <g class="brows">${BROWS[brows]}</g>
          <g class="eyes">${EYES[eyes](look[0], look[1])}</g>
          <g class="mouth">${MOUTHS[mouth]}</g>
          ${
            tears
              ? `<g class="tears">${[-34, 34]
                  .map((e) => `<path d="M ${e - 9} -412 L ${e + 9} -412 L ${e + 11} -352 Q ${e} -338 ${e - 11} -352 Z" fill="#6cc5f2" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`)
                  .join("")}</g>`
              : ""
          }
        </g>
      </g>
    </g>`;
  }

  function astra({ x, y, scale = 1, lean = 0, look = [0, 0], armL, armR, held = "", hover = true }) {
    const l = armL ?? [[-118, -220], [-112, -150]];
    const r = armR ?? [[118, -220], [112, -150]];
    return `<g class="astra" transform="translate(${x} ${y}) scale(${scale})">
      ${hover ? `<ellipse class="shadow" cx="0" cy="-4" rx="84" ry="14" fill="#000" opacity="0.22"/>` : ""}
      <g class="upper" transform="rotate(${lean} 0 -60)">
        <rect x="-26" y="-356" width="52" height="40" fill="#cfd8d6" stroke="${INK}" stroke-width="6"/>
        <rect x="-80" y="-330" width="160" height="282" rx="52" fill="${SHELL}" stroke="${INK}" stroke-width="6"/>
        <rect x="-58" y="-262" width="116" height="76" rx="18" fill="${SCREEN}" stroke="${INK}" stroke-width="5"/>
        <text x="0" y="-213" text-anchor="middle" font-size="31" fill="${GREEN}">ASTRA</text>
        ${held}
        ${arm("arm-l", [-76, -290], l[0], l[1], "#cfd8d6", SHELL)}
        ${arm("arm-r", [76, -290], r[0], r[1], "#cfd8d6", SHELL)}
        <g class="head">
          ${line("M 0 -550 L 0 -590", 8)}
          <circle cx="0" cy="-600" r="16" fill="${GREEN}" stroke="${INK}" stroke-width="6"/>
          <rect x="-118" y="-552" width="236" height="210" rx="56" fill="${SHELL}" stroke="${INK}" stroke-width="6"/>
          <rect x="-94" y="-528" width="188" height="162" rx="38" fill="${SCREEN}" stroke="${INK}" stroke-width="5"/>
          <g class="eyes">${[-38, 38].map((e) => `<rect x="${e - 12 + look[0]}" y="${-484 + look[1]}" width="24" height="38" rx="12" fill="${GREEN}"/>`).join("")}</g>
          <path class="mouth" d="M ${-28 + look[0]} ${-422 + look[1]} Q ${look[0]} ${-392 + look[1]} ${28 + look[0]} ${-422 + look[1]}" fill="none" stroke="${GREEN}" stroke-width="7" stroke-linecap="round"/>
        </g>
      </g>
    </g>`;
  }

  const heart = (x, y, s = 1, rot = 0) =>
    `<path class="heart" transform="translate(${x} ${y}) rotate(${rot}) scale(${s})" d="M 0 24 C -42 -6 -26 -34 0 -14 C 26 -34 42 -6 0 24 Z" fill="#ff5a76" stroke="${INK}" stroke-width="${5 / s}" stroke-linejoin="round"/>`;

  /** The couple's photo on the wall. It's the running gag: who is in it changes in the last frame. */
  function photo({ x, y, rot = 0, left = "him", id }) {
    const leftHead = left === "him" ? person({ who: "him", x: 62, y: 262, scale: 0.42, mouth: "smile" }) : astra({ x: 58, y: 242, scale: 0.36, hover: false });
    return `<g class="photo" transform="translate(${x} ${y}) rotate(${rot})">
      ${line("M 66 0 L 100 -24 L 134 0", 5)}
      <rect x="0" y="0" width="200" height="140" rx="4" fill="#a8693c" stroke="${INK}" stroke-width="6"/>
      <clipPath id="${id}"><rect x="15" y="15" width="170" height="110"/></clipPath>
      <rect x="15" y="15" width="170" height="110" fill="#fff6d8"/>
      <g clip-path="url(#${id})">${leftHead}${person({ who: "her", x: 136, y: 262, scale: 0.42, mouth: "smile" })}</g>
      <rect x="15" y="15" width="170" height="110" fill="none" stroke="${INK}" stroke-width="5"/>
      ${heart(100, 34, 0.5)}
    </g>`;
  }

  /** Dialogue with no balloon, joined to whoever says it by one line. */
  const say = (x, y, lines, tail, size = 58) =>
    `<g class="say">${lines.map((t, i) => `<text x="${x}" y="${y + i * (size + 10)}" text-anchor="middle" font-size="${size}" fill="${INK}">${t}</text>`).join("")}${line(tail, 6)}</g>`;

  const PANEL = { x: 40, y: 130, w: 1000, h: 960, floor: 905 };

  /** The page round every panel: title, the inked panel, the caption under it, the footer and progress. */
  function page({ id, step, wall, floor, art, caption, card }) {
    const { x, y, w, h } = PANEL;
    const below = card
      ? `<g class="card"><rect x="190" y="1114" width="700" height="126" rx="20" fill="#9df0c1" stroke="${INK}" stroke-width="6"/>
          <text x="540" y="1157" text-anchor="middle" font-size="31" fill="${INK}">${card[0]}</text>
          <text x="540" y="1217" text-anchor="middle" font-size="58" fill="${INK}">${card[1]}</text></g>`
      : `<text class="caption" x="540" y="1195" text-anchor="middle" font-size="62" fill="${INK}">${caption}</text>`;
    return `<svg class="toon" width="1080" height="1350" viewBox="0 0 1080 1350" xmlns="http://www.w3.org/2000/svg">
      <rect width="1080" height="1350" fill="#fff"/>
      <text x="40" y="92" font-size="46" fill="${INK}">POV: YOUR GIRLFRIEND GETS ASTRA</text>
      <clipPath id="${id}-panel"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath>
      <g clip-path="url(#${id}-panel)">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${wall}"/>
        <rect x="${x}" y="${PANEL.floor}" width="${w}" height="${y + h - PANEL.floor}" fill="${floor}"/>
        ${line(`M ${x} ${PANEL.floor} L ${x + w} ${PANEL.floor}`)}
        ${art}
      </g>
      <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="${INK}" stroke-width="8"/>
      ${below}
      <text x="40" y="1302" font-size="30" fill="#5c5c5c">A completely fictional AI love story</text>
      ${[0, 1, 2, 3].map((i) => `<rect x="${812 + i * 58}" y="1285" width="48" height="14" rx="7" fill="${i < step ? INK : "#d2d2d2"}"/>`).join("")}
    </svg>`;
  }

  /** Draw a page into its composition and register a still timeline (the storyboard's frames don't move yet). */
  function mount(id, duration, spec) {
    document.querySelector(`[data-composition-id="${id}"] .toon-page`).innerHTML = page({ id, ...spec });
    const tl = gsap.timeline({ paused: true });
    tl.to({}, { duration }, 0);
    window.__timelines = window.__timelines || {};
    window.__timelines[id] = tl;
  }

  return { INK, line, shape, person, astra, heart, photo, say, mount };
})();
