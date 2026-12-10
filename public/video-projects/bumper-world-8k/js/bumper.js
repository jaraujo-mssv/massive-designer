/*
 * The Massive world-network bumper: a dotted world map, packets riding arcs between cities, and the logo
 * floating in the middle. One seamless loop: render(p) draws the frame from the loop phase p (0 → 1), and every
 * motion completes a whole number of cycles per loop (LoopKit, js/loop-kit.js).
 *
 * Shared verbatim by bumper-world-8k and bumper-world-ultrawide. Each page calls Bumper.init(stage, config) once,
 * drives the render it returns with LoopKit.drive and registers the timeline inline. The config:
 *   wrap        false: one world, arcs never cross its edge. true: the world repeats across the frame
 *               and arcs take the short way round.
 *   worldWidth  px for 360° of longitude
 *   centerLon   longitude at the frame's centre
 *   centerLat   latitude at the frame's centre
 *   u           size unit: 1 on a 1920×1080 frame (stroke widths, radii, glows)
 *   dotStep     px between map dots
 *   logoH       logo height in px
 *   edgeMargin  px; cities nearer the top or bottom edge than this are left out (with their links)
 *
 * No closing script tag anywhere in this file: HyperFrames inlines it into the page.
 */
window.Bumper = { init: bumperInit };

// Build the static layer once and return render(p). Called from the page, after #stage exists.
function bumperInit(stage, cfg) {
  const { TAU, clamp, since, ease, wave, frac } = LoopKit;
  const W = Number(stage.dataset.width);
  const H = Number(stage.dataset.height);
  const u = cfg.u;

  // WORLD_PATHS is Mercator on a WORLD_MAP.w × WORLD_MAP.h canvas whose left edge is 169.17°W and whose
  // equator sits at y 462.8 (calibrated on Singapore, Cape Agulhas, Nordkapp, Cape Horn and north Greenland).
  const LON0 = -169.17;
  const EQ = 462.8;
  const R = WORLD_MAP.w / TAU;
  const mapX = (lon) => ((((lon - LON0) % 360) + 360) % 360) * (WORLD_MAP.w / 360);
  const mapY = (lat) => EQ - R * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));

  const S = cfg.worldWidth / WORLD_MAP.w; // px per map unit
  const CX = mapX(cfg.centerLon);
  const CY = mapY(cfg.centerLat);
  // Screen position of a map point in world copy k (k = 0 is the copy under the logo).
  const sx = (mx, k = 0) => W / 2 + (mx - CX) * S + k * cfg.worldWidth;
  const sy = (my) => H / 2 + (my - CY) * S;
  const copies = cfg.wrap ? [-3, -2, -1, 0, 1, 2, 3] : [0];

  // The clear zone: map, arcs and packets fade out in an ellipse round the logo, so it floats in open space.
  const LOGO_W = (cfg.logoH * 1091) / 124; // logo-massive.svg is 1091 × 124
  const ZONE = { x: W / 2, y: H / 2, rx: LOGO_W * 0.56, ry: cfg.logoH * 0.95, fade: 1.45 };
  const zoneAlpha = (x, y) => {
    const d = Math.hypot((x - ZONE.x) / ZONE.rx, (y - ZONE.y) / ZONE.ry);
    const v = clamp((d - 1) / (ZONE.fade - 1));
    return v * v * (3 - 2 * v);
  };
  function clearZone(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    ctx.translate(ZONE.x, ZONE.y);
    ctx.scale(ZONE.rx, ZONE.ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, ZONE.fade);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(1 / ZONE.fade, "rgba(0,0,0,1)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(-ZONE.fade, -ZONE.fade, ZONE.fade * 2, ZONE.fade * 2);
    ctx.restore();
  }

  // Land mask, once, at about 2 px per map unit.
  const MS = 2;
  const mask = document.createElement("canvas");
  mask.width = Math.ceil(WORLD_MAP.w * MS);
  mask.height = Math.ceil(WORLD_MAP.h * MS);
  const mctx = mask.getContext("2d", { willReadFrequently: true });
  mctx.setTransform(MS, 0, 0, MS, 0, 0);
  for (const [, d] of WORLD_PATHS) mctx.fill(new Path2D(d));
  const land = mctx.getImageData(0, 0, mask.width, mask.height).data;
  const isLand = (mx, my) => {
    const px = Math.round(mx * MS);
    const py = Math.round(my * MS);
    return px >= 0 && py >= 0 && px < mask.width && py < mask.height && land[(py * mask.width + px) * 4 + 3] > 127;
  };

  // Cities (lat, lon) and the links between them.
  const CITIES = {
    SFO: [37.77, -122.42], NYC: [40.71, -74.01], TOR: [43.65, -79.38], CHI: [41.88, -87.63], MEX: [19.43, -99.13],
    BOG: [4.71, -74.07], LIM: [-12.05, -77.04], SAO: [-23.55, -46.63], BUE: [-34.6, -58.38],
    LON: [51.51, -0.13], MAD: [40.42, -3.7], FRA: [50.11, 8.68], WAW: [52.23, 21.01], IST: [41.01, 28.98],
    LOS: [6.52, 3.38], CAI: [30.04, 31.24], NBO: [-1.29, 36.82], JNB: [-26.2, 28.05],
    DXB: [25.2, 55.27], BOM: [19.08, 72.88], DEL: [28.61, 77.21], SIN: [1.35, 103.82], HKG: [22.32, 114.17],
    SEL: [37.57, 126.98], TYO: [35.68, 139.69], SYD: [-33.87, 151.21], PER: [-31.95, 115.86], JKT: [-6.2, 106.85],
    SEA: [47.61, -122.33], HNL: [21.31, -157.86], STO: [59.33, 18.07], MOW: [55.76, 37.62], PEK: [39.9, 116.4],
    AKL: [-36.85, 174.76],
  };
  const LINKS = [
    ["SFO", "CHI"], ["CHI", "NYC"], ["SFO", "MEX"], ["NYC", "TOR"], ["TOR", "LON"], ["NYC", "LON"], ["NYC", "SAO"],
    ["MEX", "BOG"], ["BOG", "LIM"], ["LIM", "BUE"], ["SAO", "BUE"], ["SAO", "LOS"], ["SAO", "JNB"],
    ["LON", "FRA"], ["LON", "MAD"], ["FRA", "WAW"], ["FRA", "IST"], ["MAD", "LOS"], ["LOS", "NBO"], ["NBO", "JNB"],
    ["CAI", "NBO"], ["IST", "CAI"], ["NBO", "DXB"], ["IST", "DXB"], ["DXB", "BOM"], ["FRA", "DEL"], ["DEL", "BOM"],
    ["BOM", "SIN"], ["SIN", "JKT"], ["SIN", "HKG"], ["HKG", "TYO"], ["SEL", "TYO"], ["HKG", "SEL"], ["JKT", "PER"],
    ["PER", "SYD"], ["SIN", "SYD"], ["TYO", "SYD"], ["SFO", "TYO"], ["SYD", "SFO"],
    ["SEA", "SFO"], ["SEA", "CHI"], ["SFO", "HNL"], ["HNL", "TYO"], ["HNL", "AKL"], ["SYD", "AKL"], ["LON", "STO"],
    ["STO", "MOW"], ["WAW", "MOW"], ["MOW", "DEL"], ["MOW", "PEK"], ["PEK", "SEL"], ["PEK", "HKG"], ["SEA", "TYO"],
  ];

  const nodes = {};
  for (const [code, [lat, lon]] of Object.entries(CITIES)) {
    const n = { code, mx: mapX(lon), my: mapY(lat), y: sy(mapY(lat)) };
    if (n.y < cfg.edgeMargin || n.y > H - cfg.edgeMargin) continue;
    n.xs = copies.map((k) => sx(n.mx, k)).filter((x) => x > -W && x < 2 * W);
    nodes[code] = n;
  }

  // Cities under the logo stay: their packets pass behind it and fade, so the logo reads as the hub.
  // Each link is a quadratic arc in "unrolled" px from city a (in copy 0) to city b, bowed to the side that faces up.
  const seen = new Set();
  const links = [];
  for (const [a, b] of LINKS) {
    const key = [a, b].sort().join("-");
    if (seen.has(key) || !nodes[a] || !nodes[b]) continue;
    seen.add(key);
    const A = nodes[a];
    const B = nodes[b];
    let dx = (B.mx - A.mx) * S;
    if (cfg.wrap) dx = ((((dx + cfg.worldWidth / 2) % cfg.worldWidth) + cfg.worldWidth) % cfg.worldWidth) - cfg.worldWidth / 2;
    else if (Math.abs(dx) > cfg.worldWidth / 2) continue;
    const dy = B.y - A.y;
    const len = Math.hypot(dx, dy);
    let nx = -dy / len;
    let ny = dx / len;
    if (ny > 0 || (ny === 0 && nx < 0)) {
      nx = -nx;
      ny = -ny;
    }
    // Bow by 22% of the length, less if the arc would leave the frame (the ultra-wide is only 1440 px tall).
    let lift = len * 0.22;
    const top = (lift) => {
      let m = Infinity;
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        m = Math.min(m, A.y + 2 * (1 - t) * t * (dy / 2 + ny * lift) + t * t * dy);
      }
      return m;
    };
    while (lift > len * 0.05 && top(lift) < cfg.edgeMargin * 0.6) lift *= 0.9;
    links.push({ a, b, dx, dy, len, cx: dx / 2 + nx * lift, cy: dy / 2 + ny * lift });
  }
  // Point at t along a link, relative to city a.
  const at = (l, t) => ({
    x: 2 * (1 - t) * t * l.cx + t * t * l.dx,
    y: 2 * (1 - t) * t * l.cy + t * t * l.dy,
  });
  // The x offsets (px) at which a link is drawn: one per copy of city a whose arc lands on screen.
  const offsets = (l) =>
    copies
      .map((k) => sx(nodes[l.a].mx, k))
      .filter((x0) => Math.max(x0, x0 + l.dx, x0 + l.cx) > -W * 0.05 && Math.min(x0, x0 + l.dx, x0 + l.cx) < W * 1.05);

  // Flights: two per link, one each way, spread round the loop by the golden ratio so launches never bunch.
  const maxLen = Math.max(...links.map((l) => l.len));
  const RING = 1.1; // seconds a landing ring takes to fade
  const flights = [];
  links.forEach((l, i) => {
    const travel = 1.0 + 0.9 * (l.len / maxLen);
    for (let j = 0; j < 2; j++) flights.push({ l, back: j === 1, at: frac(i * 0.6180339887 + j * 0.5 + 0.07 * (i % 3)), travel });
  });

  // Static layer: ocean and land dots, the faint arcs, the city dots.
  const map = stage.querySelector("#map").getContext("2d");
  map.lineCap = "round";
  map.strokeStyle = "rgba(255, 129, 99, 0.16)";
  map.lineWidth = 1.6 * u;
  for (const l of links) {
    for (const x0 of offsets(l)) {
      const y0 = nodes[l.a].y;
      map.beginPath();
      map.moveTo(x0, y0);
      map.quadraticCurveTo(x0 + l.cx, y0 + l.cy, x0 + l.dx, y0 + l.dy);
      map.stroke();
    }
  }
  clearZone(map);

  // A hex lattice tied to the map, with a whole number of columns per world, so every copy is identical.
  const cols = Math.round(cfg.worldWidth / cfg.dotStep);
  const stepX = cfg.worldWidth / cols;
  const stepY = stepX * 0.866;
  const dotR = stepX * 0.21;
  const y0 = sy(0) - Math.floor(sy(0) / stepY) * stepY; // lattice anchored to the map's top
  const xStart = sx(0, 0) - Math.ceil(sx(0, 0) / stepX) * stepX;
  for (let row = 0, y = y0; y < H + stepY; row++, y += stepY) {
    const my = CY + (y - H / 2) / S;
    const shift = (Math.round((y - sy(0)) / stepY) % 2 ? 0.5 : 0) * stepX;
    for (let x = xStart + shift; x < W + stepX; x += stepX) {
      const mx = frac((CX + (x - W / 2) / S) / WORLD_MAP.w) * WORLD_MAP.w;
      const onLand = isLand(mx, my);
      const a = zoneAlpha(x, y) * (onLand ? 0.28 : 0.055);
      if (a < 0.004) continue;
      map.fillStyle = `rgba(250, 244, 236, ${a.toFixed(3)})`;
      map.beginPath();
      map.arc(x, y, onLand ? dotR : dotR * 0.55, 0, TAU);
      map.fill();
    }
  }

  for (const n of Object.values(nodes)) {
    for (const x of n.xs) {
      const a = zoneAlpha(x, n.y);
      if (a < 0.05) continue;
      map.globalAlpha = a;
      map.fillStyle = "rgba(215, 73, 57, 0.22)";
      map.beginPath();
      map.arc(x, n.y, 9 * u, 0, TAU);
      map.fill();
      map.fillStyle = "#d74939";
      map.beginPath();
      map.arc(x, n.y, 4.2 * u, 0, TAU);
      map.fill();
      map.globalAlpha = 1;
    }
  }

  // Moving layer.
  const fx = stage.querySelector("#fx").getContext("2d");
  fx.lineCap = "round";
  const logo = stage.querySelector("#logo");
  const glow = stage.querySelector("#glow");
  const TAIL = 0.2; // tail length, as a share of the arc
  const SEGS = 12;

  function packet(x0, y0, l, back, t, fade) {
    const pt = (v) => {
      const q = at(l, back ? 1 - v : v);
      return { x: x0 + q.x, y: y0 + q.y };
    };
    const tail = Math.max(0, t - TAIL);
    fx.lineWidth = 2.6 * u;
    for (let i = 0; i < SEGS; i++) {
      const p0 = pt(tail + ((t - tail) * i) / SEGS);
      const p1 = pt(tail + ((t - tail) * (i + 1)) / SEGS);
      fx.strokeStyle = `rgba(255, 129, 99, ${(fade * ((i + 1) / SEGS) ** 1.6 * 0.9).toFixed(3)})`;
      fx.beginPath();
      fx.moveTo(p0.x, p0.y);
      fx.lineTo(p1.x, p1.y);
      fx.stroke();
    }
    const h = pt(t);
    const g = fx.createRadialGradient(h.x, h.y, 0, h.x, h.y, 22 * u);
    g.addColorStop(0, `rgba(255, 129, 99, ${(0.55 * fade).toFixed(3)})`);
    g.addColorStop(1, "rgba(255, 129, 99, 0)");
    fx.fillStyle = g;
    fx.beginPath();
    fx.arc(h.x, h.y, 22 * u, 0, TAU);
    fx.fill();
    fx.fillStyle = `rgba(255, 129, 99, ${fade.toFixed(3)})`;
    fx.beginPath();
    fx.arc(h.x, h.y, 5.5 * u, 0, TAU);
    fx.fill();
    fx.fillStyle = `rgba(250, 244, 236, ${(0.9 * fade).toFixed(3)})`;
    fx.beginPath();
    fx.arc(h.x, h.y, 2.4 * u, 0, TAU);
    fx.fill();
  }

  function ring(x, y, s) {
    const a = s / RING;
    fx.strokeStyle = `rgba(255, 129, 99, ${(0.85 * (1 - a) ** 1.5).toFixed(3)})`;
    fx.lineWidth = 2.4 * u;
    fx.beginPath();
    fx.arc(x, y, 6 * u + 38 * u * ease.out(a), 0, TAU);
    fx.stroke();
    fx.fillStyle = `rgba(255, 129, 99, ${(1 - clamp(a * 1.6)).toFixed(3)})`;
    fx.beginPath();
    fx.arc(x, y, 4.2 * u + 3.5 * u * (1 - clamp(a * 1.6)), 0, TAU);
    fx.fill();
  }

  function render(p) {
    fx.clearRect(0, 0, W, H);
    for (const f of flights) {
      const s = since(p, f.at);
      const { l } = f;
      for (const x0 of offsets(l)) {
        const y0 = nodes[l.a].y;
        if (s < f.travel) {
          const t = ease.inOut(s / f.travel);
          // Fade in as it leaves and out as it lands, so heads never pop.
          const fade = clamp(Math.min(s / 0.12, (f.travel - s) / 0.12));
          packet(x0, y0, l, f.back, t, fade);
        } else if (s < f.travel + RING) {
          const end = f.back ? { x: x0, y: y0 } : { x: x0 + l.dx, y: y0 + l.dy };
          ring(end.x, end.y, s - f.travel);
        }
      }
    }
    clearZone(fx);

    // The logo floats one slow cycle per loop; its glow breathes with it.
    const bob = Math.sin(TAU * p);
    const lift = -bob * cfg.logoH * 0.08;
    const scale = 1 + 0.008 * (wave(p, 1, 0.25) - 0.5);
    logo.style.transform = `translate(-50%, -50%) translateY(${lift.toFixed(2)}px) scale(${scale.toFixed(5)})`;
    glow.style.opacity = (0.8 + 0.2 * wave(p, 1, 0.25)).toFixed(4);
  }

  return render;
}
