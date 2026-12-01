/*
 * Town — the neighbourhood of 3D houses that frames 1–3 and 8–9 film (js/consent-story.js animates it). Map
 * convention: the ground is the xy plane, centred on the origin, north is −y (away from the camera at rest), up is +z.
 * The layout is seeded, so every scene that mounts the town builds exactly the same one.
 *
 *   const town = Town.build(world)
 *   town.houses[i]            { group, walls, windows, roofTop, center, lot, app }   app: 0..2, the partner app it runs
 *   town.yours / town.lit     the idle house (frames 1–2) and the house whose window the camera enters (frame 3)
 *   town.dc                   the data centre { top, el }
 *   town.web[i], town.blocked[i]   the page cards in the sky: { el, at, label }
 *   town.cards                billboards by name (costs, value loop, "Bandwidth, not data.")
 *   town.tiles[i]             the four checks { group, tick }
 *   town.hub, town.panel      Massive's hub and its partner switches (frame 9)
 */
(function () {
  const S = window.Stage3D;
  function rng(seed) {
    return () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const COLS = 7;
  const ROWS = 4;
  const LOT_W = 400;
  const LOT_D = 360;
  const X0 = (-COLS * LOT_W) / 2;
  const Y0 = (-ROWS * LOT_D) / 2;
  const EMPTY = new Set(['3,3', '0,0']); // the front lot is the street-side square (value loop, tiles); one park
  const YOURS = '3,2';
  const LIT = '5,3';
  const GLYPHS = [0, 1, 2]; // a circle, a square and a triangle (CSS shapes: .glyph.g0–g2)

  /** An upright billboard facing south (+y), centred on x, standing with its bottom edge at z. */
  function billboard(parent, [x, y, z], w, h, html, cls) {
    return S.face(parent, [x - w / 2, y, z + h], [w, 0, 0], [0, 0, -h], { cls: 'bb ' + (cls || ''), html, ss: 2, both: true });
  }

  function build(world) {
    const r = rng(20261130);
    const g = S.group(world, 'town');

    // Ground: the dot grid, and the streets between the rows of lots.
    const GW = 5200;
    const GD = 3600;
    S.face(g, [-GW / 2, -GD / 2, 0], [GW, 0, 0], [0, GD, 0], { cls: 'tg', both: true });
    for (let row = 0; row <= ROWS; row++) {
      S.face(g, [X0 - 200, Y0 + row * LOT_D - 22, 0.5], [COLS * LOT_W + 400, 0, 0], [0, 44, 0], { cls: 'tstreet' });
    }

    const houses = [];
    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const key = `${col},${row}`;
        if (EMPTY.has(key)) continue;
        const w = 190 + r() * 50;
        const d = 150 + r() * 30;
        const h = 105 + r() * 40;
        const rh = 55 + r() * 25;
        const rot = key === YOURS || key === LIT ? 0 : r() < 0.3 ? 90 : 0;
        const cx = X0 + (col + 0.5) * LOT_W + (r() - 0.5) * 50;
        const cy = Y0 + (row + 0.5) * LOT_D + (r() - 0.5) * 30;
        const lit = () => r() < 0.6;
        const windows = {
          s: [[0.24, 0.4, lit()], [0.76, 0.4, lit()]],
          n: [[0.3, 0.4, lit()], [0.7, 0.4, lit()]],
          e: [[0.5, 0.4, lit(), 0.24]],
          w: [[0.5, 0.4, lit(), 0.24]],
        };
        if (key === LIT) windows.s[1][2] = true; // the window the camera enters
        if (key === YOURS) for (const k of Object.keys(windows)) windows[k].forEach((wv) => (wv[2] = true));
        const hs = S.house(g, { x: cx - w / 2, y: cy - d / 2, w, d, h, rh, rot, windows, door: 0.5 });
        hs.lot = key;
        hs.app = Math.floor(r() * 3);
        houses.push(hs);
      }
    }
    const byLot = (k) => houses.find((h) => h.lot === k);
    const yours = byLot(YOURS);
    const lit = byLot(LIT);
    yours.app = 0;
    lit.app = 1;

    // Each house's partner app, as a glyph over its roof (frame 9).
    for (const h of houses) {
      const [x, y, z] = h.roofTop;
      h.marker = billboard(g, [x, y, z + 40], 64, 64, `<div class="tmark"><i class="glyph g${h.app}"></i></div>`, 'tmark-bb');
    }

    // The data centre, at the west edge: a tall block with rows of dim racks.
    const DC = [X0 - 560, -40, 0];
    const dcFaces = S.box(g, DC, [300, 300, 560], { cls: 'tdc' });
    ['s', 'e'].forEach((k) => {
      dcFaces[k].innerHTML = '<div class="tdc-racks"></div>';
    });
    const dcSign = billboard(g, [DC[0] + 150, DC[1] + 300, 610], 460, 100, '<div class="tlabel">Data center</div>', 'tlabel-bb');
    const dc = { top: [DC[0] + 150, DC[1] + 150, 560], sign: dcSign };

    // The public web: page cards floating over the north edge. The first four are what runs through a connection,
    // the last four what never does (the page's own words).
    const page = (label, kind, blocked) =>
      `<div class="tpage${blocked ? ' is-blocked' : ''}"><div class="tpage-bar"><i></i><i></i><i></i></div>` +
      `<div class="tpage-art tpage-${kind}"></div><div class="tpage-label">${label}</div></div>`;
    const USED = [
      ['Prices and listings', 'prices'],
      ['Search results', 'search'],
      ['Ads monitoring', 'ads'],
      ['Pages for AI', 'ai'],
    ];
    const BLOCKED = [
      ['Anything of yours', 'yours'],
      ['Malicious infrastructure', 'mal'],
      ['Money and accounts', 'money'],
      ['Restricted content', 'restricted'],
    ];
    const SKY_Y = Y0 - 420;
    const web = USED.map(([label, kind], i) => {
      const at = [-1850 + i * 500, SKY_Y - (i % 2) * 60, 520 + (i % 2) * 90];
      return { at, label, el: billboard(g, at, 460, 320, page(label, kind, false), 'tpage-bb') };
    });
    const blocked = BLOCKED.map(([label, kind], i) => {
      const at = [350 + i * 500, SKY_Y - ((i + 1) % 2) * 60, 520 + ((i + 1) % 2) * 90];
      return { at, label, el: billboard(g, at, 460, 320, page(label, kind, true), 'tpage-bb') };
    });

    // Billboards for the story, all hidden until their words.
    const card = (k, label, sub) => `<div class="tcard"><div class="tcard-k">${k}</div><div class="tcard-t">${label}</div>${sub ? `<div class="tcard-s">${sub}</div>` : ''}</div>`;
    const yr = yours.roofTop;
    // The value loop and the checks stand in the open ground in front of the town.
    const LX = X0 + 3 * LOT_W + 200;
    const LY = Y0 + ROWS * LOT_D + 140;
    const costHouses = [byLot('1,1'), byLot('3,0'), byLot('5,1')].filter(Boolean);
    const cards = {
      costs: ['Ads', 'Tracking', 'Subscription'].map((t, i) => {
        const [x, y, z] = costHouses[i].roofTop;
        return billboard(g, [x, y, z + 50], 420, 116, `<div class="tchip">${t}</div>`, 'tchip-bb');
      }),
      notData: billboard(g, [yr[0], yr[1], yr[2] + 60], 440, 96, '<div class="tchip is-red">Bandwidth, not data.</div>', 'tchip-bb'),
      loop: [
        ['User', 'Uses a free app'],
        ['Network', 'Uses idle bandwidth'],
        ['Reward', 'App stays free'],
      ].map(([k, t], i) => billboard(g, [LX + (i - 1) * 480, LY, 40], 400, 160, card(k, t), 'tcard-bb')),
    };
    // The loop's arrows: user → network → reward, and the reward back round to the user.
    cards.loopArrows = [
      S.arc(g, [LX - 480 + 205, LY, 120], [LX - 205, LY, 120], 40, { cls: 'arc-loop', width: 5 }),
      S.arc(g, [LX + 205, LY, 120], [LX + 480 - 205, LY, 120], 40, { cls: 'arc-loop', width: 5 }),
      S.arc(g, [LX + 480, LY, 200], [LX - 480, LY, 200], 130, { cls: 'arc-loop', width: 5 }),
    ];

    // The four checks: slabs that rise out of the street on frame 3 (and tick on frame 10's words).
    const TILE = ['Up front', 'Not pre-ticked', 'Reachable', 'Clean exit'];
    const tiles = TILE.map((label, i) => {
      const tg = S.group(g, 'ttile');
      const x = LX - 3 * 210 + i * 420 - 170;
      const y = LY - 40;
      const faces = S.box(tg, [x, y, 0], [340, 36, 210], {
        cls: 'ttile-box',
        ss: 2,
        html: { s: `<div class="ttile-face"><div class="ttile-n">${i + 1}</div><div class="ttile-cb"><i></i></div><div class="ttile-l">${label}</div></div>` },
      });
      return { group: tg, tick: faces.s.querySelector('.ttile-cb i'), center: [x + 170, y + 36, 105] };
    });

    // Massive's hub, high over the middle of town, and its partner switches (frame 9).
    const HUB = [0, -80, 1150];
    const hubFaces = S.box(g, [HUB[0] - 210, HUB[1] - 130, HUB[2] - 40], [420, 260, 40], {
      cls: 'thub',
      ss: 2,
      html: { top: '<div class="thub-top"><img src="assets/brand/logo-white.svg" alt="Massive"/></div>', s: '<div class="thub-side">SDK</div>' },
    });
    const rows = GLYPHS.map((gl, i) => `<div class="tsw-row" data-app="${i}"><span class="tsw-g"><i class="glyph g${gl}"></i></span><span class="tsw-t">Partner app</span><span class="tsw-s">On</span><span class="tsw-tg"><i></i></span></div>`).join('');
    const panel = billboard(g, [HUB[0] + 620, HUB[1] - 130, HUB[2] - 200], 560, 380, `<div class="tsw"><div class="tsw-h">Partner apps</div>${rows}</div>`, 'tsw-bb');
    const hub = { at: HUB, faces: hubFaces };

    return {
      group: g, houses, yours, lit, dc, web, blocked, cards, tiles, hub, panel,
      LOT_W, LOT_D, X0, Y0, LX, LY,
    };
  }

  window.Town = { build, GLYPHS };
})();
