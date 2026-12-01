/*
 * ConsentStory — consent-value-exchange as two CSS-3D worlds, each one continuous function of time across its scenes:
 *
 *   the town (frames 1–3, 8–9)   js/town.js: houses, the data centre, the public web, the value loop, the checks,
 *                                Massive's hub and its partner switches
 *   the desk (frames 4–7)        the laptop (camera.js's rig, js/stage3d.js) on Video Converter's installer and Windows'
 *                                Installed apps (js/vc-ui.js), and Outcast on a phone beside it (js/outcast-ui.js)
 *
 * Every scene composition mounts its world and draws it at absolute time T = scene start + local time, so the cuts
 * inside a world are invisible and any frame seeks on its own. Every action and every camera move lands on a word of
 * the narration (CX_CAPTIONS, from timing.build.mjs): after a new take, everything moves with the words.
 *
 *   ConsentStory.town(id)       a town scene
 *   ConsentStory.desk(id)       a desk scene
 *   ConsentStory.end(id)        the four checks and the end card
 *   ConsentStory.captions(id)   the subtitle track
 */
(function () {
  const K = window.ConsentKit;
  const S = window.Stage3D;
  const CAP = window.CX_CAPTIONS;
  const PACE = { travel: K.TRAVEL_SECONDS, press: K.PRESS_SECONDS };
  const ACCENT = '#ff8163'; // the word being said: Massive's highlight red
  const FRAME_S = 1 / K.FPS;
  const { at, ease, pulse, clamp01 } = K;

  function slice(compId) {
    if (compId === 'cx-captions') return { start: 0, duration: CAP.total };
    const f = CAP.frames.find((x) => x.id === compId);
    if (!f) throw new Error(`ConsentStory: no frame "${compId}" in CX_CAPTIONS: run node timing.build.mjs`);
    return f;
  }

  // ── Marks: each action on its word, found in the scene it's said in ──
  const clean = (w) => w.toLowerCase().replace(/[^a-z']/g, '');
  function word(frame, text) {
    for (const L of CAP.lines.filter((l) => l.frame === frame)) {
      const w = L.words.find((x) => clean(x.text) === text.toLowerCase());
      if (w) return L.from + w.start;
    }
    throw new Error(`ConsentStory: no "${text}" in Frame ${frame}'s narration (CX_CAPTIONS)`);
  }
  const F = (n) => CAP.frames.find((f) => f.n === n).start;
  const E = {
    // Frame 1
    ads: word(1, 'ads'), tracking: word(1, 'tracking'), subscription: word(1, 'subscription'), another: word(1, 'another'),
    using: word(1, 'using'),
    // Frame 2
    companies: word(2, 'companies'), home: word(2, 'home'), centers: word(2, 'centers'), app2: word(2, 'app'),
    idle: word(2, 'idle'), notData: word(2, 'not'), free2: word(2, 'free'),
    // Frame 3
    side: word(3, 'side'), four: word(3, 'four'), check: word(3, 'check'),
    // Frame 4
    one: word(4, 'one'), front: word(4, 'front'), screen: word(4, 'screen'), nine: word(4, 'nine'),
    // Frame 5
    two: word(5, 'two'), pc: word(5, 'pc'), phone: word(5, 'phone'), tick: word(5, 'tick'), box: word(5, 'box'),
    yourself: word(5, 'yourself'),
    // Frame 6
    three: word(6, 'three'), switch: word(6, 'switch'), settings: word(6, 'settings'),
    // Frame 7
    four7: word(7, 'four'), clean: word(7, 'clean'), uninstall: word(7, 'uninstall'), app7: word(7, 'app'), goes: word(7, 'goes'),
    // Frame 8
    prices: word(8, 'prices'), search: word(8, 'search'), ad: word(8, 'ad'), ai: word(8, 'ai'), never: word(8, 'never'),
    network8: word(8, 'network'), banks: word(8, 'banks'), malicious: word(8, 'malicious'),
    // Frame 9
    ourSide: word(9, 'side'), partner: word(9, 'partner'), sdk: word(9, 'sdk'), turn: word(9, 'turn'), off: word(9, 'off'),
    // Frame 10
    up10: word(10, 'up'), pre10: word(10, 'preticked'), reach10: word(10, 'reachable'), exit10: word(10, 'exit'),
    consent10: word(10, 'consent'), something: word(10, 'something'),
  };

  const win = (T, a, d) => ease(at(T, a, a + d));
  /** On between a and b, with fades in and out. */
  const vis = (T, a, b, fi = 0.35, fo = 0.35) => win(T, a, fi) * (1 - win(T, b - fo, fo));
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mixc = (a, b, p) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * p)).join(',')})`;
  const lerp = (a, b, p) => a + (b - a) * p;
  const lerp3 = (a, b, p) => [lerp(a[0], b[0], p), lerp(a[1], b[1], p), lerp(a[2] || 0, b[2] || 0, p)];

  /** A billboard pops in (rises 24 px in its own plane) and fades out. */
  function pop(face, p) {
    face.style.opacity = p;
    const inner = face.firstElementChild;
    if (inner) inner.style.transform = `translateY(${(1 - p) * 24}px)`;
  }
  /** The cream flash of a lit window: the match cuts between the town and the desk. */
  function flash(root) {
    const f = document.createElement('div');
    f.className = 'cx-flash';
    root.appendChild(f);
    return f;
  }

  // ═════════════════════════════════════ The town ═════════════════════════════════════
  function town(compId) {
    K.mount(compId, (h) => {
      const holder = h.$('.cx-world');
      const s = S.stage(holder);
      s.stage.classList.add('is-town');
      const t = window.Town.build(s.world);
      const fl = flash(h.root);
      const byLot = (k) => t.houses.find((x) => x.lot === k);

      // Frame 2: the data centre stops short; homes reach the web; your house borrows a little.
      const webFoot = (c, dx = 0) => [c.at[0] + dx, c.at[1], c.at[2]];
      const dcArc = S.arc(t.group, t.dc.top, webFoot(t.web[0], -60), 320, { cls: 'arc-dc' });
      const homeLots = ['1,1', '2,0', '4,1', '5,0', '6,2', '0,2', '2,2', '4,2'];
      const homeArcs = homeLots.map(byLot).filter(Boolean).map((hs, i) => S.arc(t.group, hs.roofTop, webFoot(t.web[i % 4], (i % 3 - 1) * 50), 260 + (i % 3) * 60));
      const yoursArc = S.arc(t.group, t.yours.roofTop, webFoot(t.web[1], 40), 380, { cls: 'arc-yours' });

      // Frame 8: what runs through (three homes per page), and what never does (each stops at a bar).
      const n = t.houses.length;
      const usedArcs = t.web.map((c, i) => [0, 1, 2].map((j) => {
        const hs = t.houses[(i * 7 + j * 5 + 3) % n];
        return S.arc(t.group, hs.roofTop, webFoot(c, (j - 1) * 60), 240 + j * 70);
      }));
      const blockedArcs = t.blocked.map((c, i) => {
        const hs = t.houses[(i * 6 + 11) % n];
        return S.arc(t.group, hs.roofTop, webFoot(c), 280, { cls: 'arc-blocked' });
      });

      // Frame 9: every home's line runs up to Massive's hub.
      const hubFoot = [t.hub.at[0], t.hub.at[1], t.hub.at[2] - 40];
      const hubArcs = t.houses.map((hs, i) => S.arc(t.group, hs.roofTop, [hubFoot[0] + ((i % 5) - 2) * 60, hubFoot[1] + ((i % 3) - 1) * 40, hubFoot[2]], 60, { cls: 'arc-hub', width: 4 }));
      const swRows = [...t.panel.querySelectorAll('.tsw-row')];

      // The window the camera enters at the end of frame 3 (and leaves at the start of frame 8): the lit house's second
      // south window. The south wall's matrix puts its top-left at (x, y + d, h), x along the wall, z down from the eave.
      const litWin = t.lit.windows.filter((w) => w.side === 's')[1];
      const wx = parseFloat(litWin.el.style.left) + parseFloat(litWin.el.style.width) / 2;
      const wz = parseFloat(litWin.el.style.top) + parseFloat(litWin.el.style.height) / 2;
      const lb = t.lit.walls.s.style.transform.match(/matrix3d\(([^)]+)\)/)[1].split(',').map(Number);
      const WINDOW = [lb[12] + wx, lb[13] + 1, lb[14] - wz];

      // ── The camera ──
      const yr = t.yours.roofTop;
      const WIDE = { at: [-60, 80, 0], zoom: 0.42, rx: 56, rz: -26 };
      const shots = [
        { t: 0, ...WIDE, drift: 0.012 },
        { t: E.ads - 0.1, move: 1.6, at: [40, -60, 140], zoom: 0.56, rx: 56, rz: -14, drift: 0.01 }, // the three costs
        { t: E.using - 0.1, move: 1.5, at: [yr[0], yr[1] + 60, 90], zoom: 0.95, rx: 60, rz: -6, drift: 0.015 }, // the idle house
        // Frame 2: up to see the data centre, the homes and the web together.
        { t: E.home + 0.1, move: 1.6, at: [-820, -420, 260], zoom: 0.4, rx: 50, rz: 12, drift: 0.008 },
        { t: E.app2 + 0.2, move: 1.4, at: [0, 600, 110], zoom: 0.74, rx: 62, rz: -2, drift: 0.01 }, // your house and the loop
        // Frame 3: the checks rise in the street; then in through a lit window.
        { t: F(3) + 0.9, move: 1.2, at: [0, 800, 110], zoom: 0.92, rx: 66, rz: 4, drift: 0.01 },
        { t: F(4) - 0.02, move: Math.max(0.8, F(4) - E.check - 0.4), at: WINDOW, zoom: 7.5, rx: 86, rz: 0, drift: 0 },
        // Frame 8: out of the window, up over the town to the public web.
        { t: F(8), move: 0, at: WINDOW, zoom: 7.5, rx: 86, rz: 0, drift: 0 },
        { t: F(8) + 1.4, move: 1.4, at: [-1100, -500, 300], zoom: 0.62, rx: 62, rz: 6, drift: 0.008 },
        { t: E.never - 0.1, move: 1.3, at: [1100, -500, 300], zoom: 0.62, rx: 62, rz: -6, drift: 0.008 },
        // Frame 9: high over the town, Massive's hub and its switches.
        { t: F(9) + 1.3, move: 1.5, at: [200, -120, 600], zoom: 0.42, rx: 46, rz: 0, drift: 0.006 },
        { t: E.partner + 0.2, move: 1.4, at: [420, -180, 980], zoom: 0.82, rx: 56, rz: -4, drift: 0.008 },
      ];

      return (tt) => {
        const T = h.start + tt * (h.seconds - FRAME_S);

        // Frame 1: the three costs over three houses, then your house goes idle (its windows go dark).
        t.cards.costs.forEach((c, i) => pop(c, vis(T, [E.ads, E.tracking, E.subscription][i], E.another + 0.2, 0.3, 0.4)));
        const idle = win(T, E.using - 0.15, 0.35);
        for (const w of t.yours.windows) w.el.style.background = mixc('#f3ead9', '#0d0d13', idle);

        // Frame 2
        const f2 = (a) => vis(T, a, F(3) + 0.4);
        t.web.forEach((c, i) => {
          c.el.style.opacity = Math.max(vis(T, E.companies + i * 0.1, F(3) + 0.4), vis(T, F(8) + 0.9 + i * 0.08, F(9) + 1.2));
          c.el.querySelector('.tpage-label').style.opacity = win(T, [E.prices, E.search, E.ad, E.ai][i], 0.3);
        });
        t.dc.sign.style.opacity = f2(E.companies);
        dcArc.set(win(T, E.centers, 0.9) * (T < F(3) + 0.4 ? 1 : 0), null, 0.52);
        dcArc.el.style.opacity = f2(E.centers);
        homeArcs.forEach((a, i) => {
          const d = win(T, E.home + i * 0.08, 0.8);
          a.set(d, d >= 1 ? (T - E.home) * 0.45 + i * 0.13 : null);
          a.el.style.opacity = f2(E.home) * (1 - 0.6 * win(T, E.app2, 0.5));
        });
        const yd = win(T, E.idle - 0.1, 0.8);
        yoursArc.set(yd, yd >= 1 ? (T - E.idle) * 0.5 : null);
        yoursArc.el.style.opacity = f2(E.idle - 0.1);
        pop(t.cards.notData, vis(T, E.notData - 0.05, F(3) + 0.3, 0.3));
        const loopOn = [E.app2, E.idle, E.free2];
        t.cards.loop.forEach((c, i) => pop(c, vis(T, loopOn[i] - 0.1, F(3) + 0.5, 0.35)));
        t.cards.loopArrows.forEach((a, i) => {
          const start = [E.idle, E.free2, E.free2 + 0.35][i];
          const d = win(T, start, 0.5);
          a.set(d, d >= 1 ? (T - start) * 0.7 : null);
          a.el.style.opacity = vis(T, start, F(3) + 0.5, 0.2);
        });

        // Frame 3: the four checks rise out of the street, then clear the way to the window.
        t.tiles.forEach((tile, i) => {
          const up = win(T, E.four + i * 0.14, 0.55);
          tile.group.style.transform = `translate3d(0, 0, ${-(1 - up) * 240}px)`;
          tile.group.style.opacity = (up > 0 ? 1 : 0) * (1 - win(T, E.check + 0.25, 0.3));
        });
        fl.style.opacity = T < F(8) ? win(T, F(4) - 0.28, 0.26) : 1 - win(T, F(8), 0.4);

        // Frame 8: the public web gets its labels; arcs to each page on its word; the blocked side stops at a bar.
        const used = [E.prices, E.search, E.ad, E.ai];
        usedArcs.forEach((arcs, i) => arcs.forEach((a, j) => {
          const st = used[i] - 0.1 + j * 0.1;
          const d = win(T, st, 0.7);
          a.set(d, d >= 1 ? (T - st) * 0.5 + j * 0.3 : null);
          a.el.style.opacity = vis(T, st, F(9) + 0.8, 0.2);
        }));
        t.blocked.forEach((c, i) => {
          const st = E.never + 0.15 + i * 0.32;
          c.el.style.opacity = vis(T, st - 0.2, F(9) + 0.8) * 0.9;
          c.el.querySelector('.tpage-label').style.opacity = 1;
          const d = win(T, st, 0.6);
          blockedArcs[i].set(d, null, 0.55);
          blockedArcs[i].el.style.opacity = vis(T, st, F(9) + 0.8, 0.2);
        });

        // Frame 9: lines up to Massive's hub; one partner app switched off, and its lines go.
        const hubOn = vis(T, F(9) + 0.4, 1e9, 0.5);
        Object.values(t.hub.faces).forEach((f) => (f.style.opacity = hubOn));
        t.panel.style.opacity = vis(T, E.partner - 0.2, 1e9, 0.4);
        const offP = win(T, E.off - 0.05, 0.25);
        hubArcs.forEach((a, i) => {
          const hs = t.houses[i];
          const st = E.partner - 0.3 + (i % 9) * 0.06;
          const d = win(T, st, 0.7);
          const gone = hs.app === 2 ? offP : 0;
          a.set(d * (1 - gone), d >= 1 && gone < 1 ? (T - st) * 0.5 + i * 0.07 : null);
          a.el.style.opacity = hubOn * (1 - gone);
        });
        t.houses.forEach((hs) => {
          hs.marker.style.opacity = vis(T, E.partner, 1e9, 0.4) * (hs.app === 2 ? 1 - 0.75 * offP : 1);
        });
        swRows.forEach((row, i) => {
          const off = i === 2 ? offP : 0;
          row.querySelector('.tsw-tg').style.background = mixc('#d74939', '#3a3942', off);
          row.querySelector('.tsw-tg i').style.transform = `translateX(${-22 * off}px)`;
          row.querySelector('.tsw-s').textContent = off > 0.5 ? 'Off' : 'On';
          row.style.opacity = 1 - 0.45 * off;
        });

        s.set(S.poseAt(shots, T));
      };
    }, slice(compId));
  }

  // ═════════════════════════════════════ The desk ═════════════════════════════════════
  // The phone stands on a little stand to the right of the laptop, leaning back a little more than the lid, so both
  // screens face the camera in the two-shot; on frame 6 it lifts toward the camera and straightens.
  function desk(compId) {
    K.mount(compId, (h) => {
      const holder = h.$('.cx-world');
      const deskEl = h.$('.pc-desktop');
      const d = window.PcDesktop.build(deskEl, compId);
      const layer = document.createElement('div');
      layer.setAttribute('style', 'position:absolute;left:0;top:0;width:1920px;height:1080px;');
      layer.innerHTML = window.VcUI.spaceHTML();
      deskEl.insertBefore(layer, deskEl.querySelector('.pc-wallpaper').nextSibling); // under the taskbar and cursor
      layer.querySelectorAll('.vc-inst, .vc-ws, .vc-ws-menu, .vc-ws-fly').forEach((el) => el.setAttribute('data-layout-allow-occlusion', ''));
      const q = (sel) => layer.querySelector(sel);
      const r = {
        inst: q('.vc-inst'), box: q('.vc-box'), tick: q('.vc-tick'), next: q('.vc-next'),
        ws: q('.vc-ws'), dots: q('.vc-ws-dots'), menu: q('.vc-ws-menu'), menuUn: q('.vc-ws-mi-un'), fly: q('.vc-ws-fly'),
        flyBtn: q('.vc-ws-fly-btn'), rowWrap: q('.vc-ws-rowwrap'), n1: q('.vc-n1'), n0: q('.vc-n0'),
      };
      // Where the arrow lands and the camera aims, measured from the laid-out UI before the rig, in frame pixels.
      const bx = deskEl.getBoundingClientRect();
      const k = bx.width / 1920;
      const point = (el, fx = 0.5, fy = 0.5) => {
        const b = el.getBoundingClientRect();
        return [(b.left + b.width * fx - bx.left) / k, (b.top + b.height * fy - bx.top) / k];
      };
      const P = {
        inst: point(r.inst), disc: point(q('.vc-disclosure'), 0.5, 0.5), agree: point(q('.vc-agree'), 0.35, 0.5),
        box: point(r.box), next: point(r.next, 0.45, 0.55),
        ws: point(r.ws), dots: point(r.dots), un: point(r.menuUn, 0.3, 0.55), fly: point(r.flyBtn, 0.45, 0.58),
      };

      // The world: the desk, the laptop, and the phone on its stand.
      const s = S.stage(holder);
      s.stage.classList.add('is-desk');
      S.face(s.world, [-2600, 1150, -1700], [7400, 0, 0], [0, 0, 4800], { cls: 'dk-desk' });
      const lap = S.laptop(s.world, deskEl);
      const screen = document.createElement('div');
      screen.innerHTML = window.OutcastUI.screenHTML();
      const scr = screen.firstElementChild;
      // Touch points on the phone's screen, in its own dp: measured flat, before it goes into the phone.
      Object.assign(scr.style, { position: 'absolute', left: '0', top: '0', width: '400px', height: '890px' });
      h.root.appendChild(scr);
      const sb = scr.getBoundingClientRect();
      const ks = sb.width / 400;
      const dp = (el) => {
        const b = el.getBoundingClientRect();
        return [(b.left + b.width / 2 - sb.left) / ks, (b.top + b.height / 2 - sb.top) / ks];
      };
      const TOUCH = { cb: dp(scr.querySelector('.oc-cb')), accept: dp(scr.querySelector('.oc-accept')), pause: dp(scr.querySelector('.oc-pause')) };
      const ph = S.phone(s.world, scr, { sw: 400, sh: 890, scale: 1.2 });
      const oc = {
        consent: scr.querySelector('.oc-consent'), settings: scr.querySelector('.oc-settings'),
        tick: scr.querySelector('.oc-tick'), cb: scr.querySelector('.oc-cb'), accept: scr.querySelector('.oc-accept'),
        pause: scr.querySelector('.oc-pause'), ripple: scr.querySelector('.oc-ripple'),
      };
      // The phone's two poses: on the stand, and lifted toward the camera, parallel to the open lid.
      const LEAN = S.LID_OPEN + 10;
      const STAND = { pos: [2320, 0, 0], rx: LEAN };
      const foot = [0, ph.H * Math.cos((LEAN * Math.PI) / 180), ph.H * Math.sin((LEAN * Math.PI) / 180)];
      STAND.pos = [2320, 1150 - 26 - foot[1], 520 - foot[2]]; // the foot rests on the stand's lip, 520 px in front of the hinge
      const UP = { pos: [2060, 120, 520], rx: S.LID_OPEN };
      const R = (p, deg) => {
        const a = (deg * Math.PI) / 180;
        return [p[0], p[1] * Math.cos(a) - p[2] * Math.sin(a), p[1] * Math.sin(a) + p[2] * Math.cos(a)];
      };
      const phoneWorld = (pose, local) => S.vec.add(pose.pos, R(local, pose.rx));
      const PH = (pose, u, v) => S.unHinged(phoneWorld(pose, ph.screenAt(u, v)));
      // The stand: a lip under the foot and a slanted back.
      const sx = STAND.pos[0] + 40;
      const sw = ph.W - 80;
      const fz = STAND.pos[2] + foot[2];
      S.face(s.world, [sx, 1150 - 26, fz - 10], [sw, 0, 0], [0, 0, 70], { cls: 'dk-stand' }); // the lip's top
      S.face(s.world, [sx, 1150 - 26, fz + 60], [sw, 0, 0], [0, 26, 0], { cls: 'dk-stand is-front' }); // its front
      const back0 = phoneWorld(STAND, [0, ph.H * 0.35, -ph.T]);
      S.face(s.world, [sx, back0[1], back0[2] - 2], [sw, 0, 0], [0, 1150 - back0[1], -220], { cls: 'dk-stand is-back', both: true });

      const fl = flash(h.root);
      const stepEl = document.createElement('div');
      stepEl.className = 'cx-step';
      stepEl.innerHTML = '<b></b><span></span>';
      h.root.appendChild(stepEl);
      const STEPS = [[4, 'Up front'], [5, 'Not pre-ticked'], [6, 'Reachable'], [7, 'Clean exit']];

      // ── The camera ──
      const WIDE = { at: [1280, 820, 0], zoom: 0.36, ry: -30, rx: 22 };
      const two = S.vec.mul(S.vec.add([P.agree[0], P.agree[1], 0], PH(STAND, 0.5, 0.8)), 0.5);
      const shots = [
        { t: F(4), ...WIDE, drift: 0.05 }, // the lid opens
        { t: E.front - 0.2, move: 1.1, at: P.inst, zoom: 1.15, ry: -14, rx: 6 }, // the installer
        { t: E.screen + 0.05, move: 1.0, at: P.disc, zoom: 1.8, ry: -8, rx: 4, drift: 0.012 }, // its consent page
        { t: E.two - 0.15, move: 0.9, at: P.agree, zoom: 2.1, ry: -6, rx: 4 }, // the empty box
        { t: E.phone + 0.1, move: 1.1, at: two, zoom: 0.56, ry: -22, rx: 12, drift: 0.01 }, // both screens
        { t: E.three + 0.95, move: 1.1, at: PH(UP, 0.5, 0.27), zoom: 1.35, ry: -6, rx: 3, drift: 0.01 }, // the phone, lifted
        { t: E.four7 + 0.15, move: 1.0, at: P.ws, zoom: 1.15, ry: 10, rx: 4 }, // Installed apps
        { t: E.clean - 0.15, move: 0.8, at: [P.dots[0] - 340, P.dots[1] + 40], zoom: 1.45, ry: 8, rx: 3, drift: 0.008 },
      ];

      // ── The PC's cursor ──
      const stops = [
        { t: 0, at: [1560, 720] },
        { t: E.tick - 0.9, at: [P.box[0] + 260, P.box[1] + 50] },
        { t: E.tick, at: P.box, click: true },
        { t: E.yourself + 0.35, at: P.next, click: true },
        { t: E.yourself + 1.2, at: [1560, 760] },
        { t: F(7) + 0.5, at: [P.dots[0] - 220, P.dots[1] + 70] },
        { t: E.clean, at: P.dots, click: true },
        { t: E.uninstall, at: P.un, click: true },
        { t: E.app7, at: P.fly, click: true },
        { t: E.app7 + 1.0, at: [P.fly[0] - 320, P.fly[1] + 90] },
      ].sort((a, b) => a.t - b.t);

      const press = (el, T, mark) => (el.style.transform = `scale(${1 - 0.05 * pulse(T, mark, PACE.press)})`);

      return (tt) => {
        const T = h.start + tt * (h.seconds - FRAME_S);

        // The installer: Terms of Service with an empty box, until "you tick"; Next waits for the tick.
        const ticked = T >= E.tick;
        r.tick.style.opacity = ticked ? 1 : 0;
        r.box.style.background = ticked ? '#2f6fde' : '#ffffff';
        r.box.style.borderColor = ticked ? '#2f6fde' : '#8a8a8a';
        r.next.style.color = ticked ? '#1b1b1b' : '#a0a0a0';
        r.next.style.background = ticked ? (pulse(T, E.yourself + 0.35, PACE.press) > 0 ? '#e5f0fb' : '#ffffff') : '#e8e8e8';
        r.next.style.borderColor = ticked ? (T >= E.yourself + 0.2 && T < E.yourself + 0.7 ? '#0067c0' : '#adadad') : '#d6d6d6';
        press(r.next, T, E.yourself + 0.35);
        const instOut = win(T, E.yourself + 0.5, 0.3);
        r.inst.style.opacity = 1 - instOut;
        r.inst.style.transform = `scale(${1 - 0.03 * instOut})`;

        // Installed apps: ⋯ → Uninstall → Uninstall, and the row goes.
        const wsIn = win(T, F(7) + 0.05, 0.35);
        r.ws.style.opacity = wsIn;
        r.ws.style.transform = `translateY(${10 * (1 - wsIn)}px) scale(${0.97 + 0.03 * wsIn})`;
        r.dots.style.background = T >= E.clean - 0.12 && T < E.app7 ? '#3a3a3a' : '';
        const menu = win(T, E.clean + 0.03, 0.15) * (1 - win(T, E.uninstall + 0.03, 0.1));
        r.menu.style.opacity = menu;
        r.menu.style.transform = `translateY(${-6 * (1 - menu)}px)`;
        r.menuUn.style.background = T >= E.uninstall - 0.12 && T < E.uninstall + 0.3 ? '#3a3a3a' : '';
        const fly = win(T, E.uninstall + 0.06, 0.18) * (1 - win(T, E.app7 + 0.08, 0.15));
        r.fly.style.opacity = fly;
        r.fly.style.transform = `translateY(${-6 * (1 - fly)}px)`;
        press(r.flyBtn, T, E.app7);
        const gone = win(T, E.app7 + 0.25, 0.45);
        r.rowWrap.style.opacity = 1 - gone;
        r.rowWrap.style.height = `${70 * (1 - gone)}px`;
        r.n1.style.opacity = gone > 0.5 ? 0 : 1;
        r.n0.style.opacity = gone > 0.5 ? 1 : 0;

        d.set({ open: 0, pill: 0, cursor: K.cursorAt(stops, T, PACE, (st) => st.at) });

        // The laptop: the lid opens as frame 4 starts; the screen wakes.
        const lid = S.lidAt(T, [F(4) - 0.1, F(4) + 0.75], [1e9, 1e9 + 1]);
        lap.setLid(lid, clamp01((T - (F(4) + 0.3)) / 0.4));

        // The phone: Outcast's consent, ticked on "box", Accept wakes; then Settings, and Pause contribution on "switch".
        const pTick = T >= E.box;
        oc.tick.style.opacity = pTick ? 1 : 0;
        oc.cb.style.borderColor = pTick ? '#4E6B52' : '#8C876E';
        oc.cb.style.background = pTick ? '#4E6B52' : 'transparent';
        oc.accept.style.color = pTick ? '#ffffff' : 'rgba(255,255,255,0.55)';
        oc.accept.style.transform = `scale(${1 - 0.04 * pulse(T, E.yourself + 0.35, PACE.press)})`;
        const toSettings = win(T, E.three + 0.25, 0.3);
        oc.consent.style.opacity = 1 - toSettings;
        oc.settings.style.opacity = toSettings;
        const paused = win(T, E.switch + 0.05, 0.2);
        oc.pause.style.background = mixc('#D4CFC4', '#7A9E7E', paused);
        oc.pause.querySelector('i').style.transform = `translateX(${18 * paused}px)`;
        // Touches: the box, Accept, the switch.
        const touches = [[E.box, TOUCH.cb], [E.yourself + 0.35, TOUCH.accept], [E.switch, TOUCH.pause]];
        let rip = 0;
        let rAt = null;
        for (const [m, pt] of touches) {
          const p = T >= m - 0.05 && T < m + 0.45 ? (T - (m - 0.05)) / 0.5 : -1;
          if (p >= 0) { rip = p; rAt = pt; }
        }
        if (rAt) {
          const rad = 14 + 30 * rip;
          Object.assign(oc.ripple.style, { left: `${rAt[0] - rad}px`, top: `${rAt[1] - rad}px`, width: `${rad * 2}px`, height: `${rad * 2}px`, opacity: 0.45 * (1 - rip) });
        } else {
          oc.ripple.style.opacity = 0;
        }
        // Frame 6: off the stand, toward the camera.
        const lift = S.easeIO(clamp01((T - (E.three - 0.05)) / 1.0));
        const pose = { pos: lerp3(STAND.pos, UP.pos, lift), rx: lerp(STAND.rx, UP.rx, lift) };
        ph.set(`translate3d(${pose.pos[0]}px, ${pose.pos[1]}px, ${pose.pos[2]}px) rotateX(${pose.rx}deg)`);

        // The step, top left.
        let step = null;
        STEPS.forEach(([fr, label], i) => { if (T >= F(fr)) step = [i + 1, label, F(fr)]; });
        if (step) {
          stepEl.firstChild.textContent = step[0];
          stepEl.lastChild.textContent = step[1];
          stepEl.style.opacity = vis(T, step[2] + 0.15, step[2] + 1.9, 0.35, 0.4); // a title for the step, then out of the way
        }

        fl.style.opacity = Math.max(1 - win(T, F(4), 0.4), win(T, F(8) - 0.28, 0.26));
        s.set(S.poseAt(shots, T), S.unHinge);
      };
    }, slice(compId));
  }

  // ═════════════════════════════════════ The end ═════════════════════════════════════
  function end(compId) {
    K.mount(compId, (h) => {
      const root = h.$('.cx-end');
      root.innerHTML =
        '<div class="m-dotgrid"></div>' +
        '<div class="cx-end-logo"><img src="assets/brand/logo-white.svg" alt="Massive"/></div>' +
        '<div class="cx-end-world"></div>' +
        '<div class="cx-end-copy"><p class="cx-end-h">What consent looks like</p><p class="cx-end-url">joinmassive.com/consent</p></div>';
      const s = S.stage(h.$('.cx-end-world'));
      s.stage.classList.add('is-end');
      const LABELS = ['Up front', 'Not pre-ticked', 'Reachable', 'Clean exit'];
      const tiles = LABELS.map((label, i) => {
        const faces = S.box(s.world, [-860 + i * 440, 0, 0], [380, 40, 230], {
          cls: 'ttile-box',
          ss: 2,
          html: { s: `<div class="ttile-face"><div class="ttile-n">${i + 1}</div><div class="ttile-cb"><i></i></div><div class="ttile-l">${label}</div></div>` },
        });
        return faces.s.querySelector('.ttile-cb i');
      });
      S.face(s.world, [-1400, -400, 0], [2800, 0, 0], [0, 900, 0], { cls: 'tg is-end' });
      const logo = h.$('.cx-end-logo');
      const copy = h.$('.cx-end-copy');
      const marks = [E.up10, E.pre10, E.reach10, E.exit10];
      return (tt) => {
        const T = h.start + tt * (h.seconds - FRAME_S);
        tiles.forEach((tk, i) => {
          const p = win(T, marks[i] - 0.05, 0.25);
          tk.style.opacity = p;
          tk.style.transform = `scale(${0.6 + 0.4 * p})`;
        });
        const c = win(T, E.consent10 - 0.35, 0.6);
        copy.style.opacity = c;
        copy.style.transform = `translateY(${(1 - c) * 18}px)`;
        logo.style.opacity = win(T, E.something - 0.3, 0.6);
        const drift = clamp01((T - h.start) / h.seconds);
        s.set({ at: [0, 120, 110], zoom: 0.78 + 0.03 * drift, rx: 62, rz: -6 + 8 * drift });
      };
    }, slice(compId));
  }

  // ═════════════════════════════════════ Subtitles ═════════════════════════════════════
  function captions(compId) {
    K.mount(compId, (h) => {
      const holder = h.$('.cx-caps');
      const pages = CAP.lines.map((L) => {
        const page = document.createElement('div');
        page.className = 'cx-cap-page';
        const p = document.createElement('p');
        p.className = 'cx-cap-text';
        p.setAttribute('data-layout-allow-overlap', '');
        p.setAttribute('data-layout-allow-occlusion', '');
        // A long line breaks once, at the space nearest its middle, so the pill fits the longer half.
        let split = -1;
        if (L.text.length > 70) {
          let pos = 0;
          let best = Infinity;
          L.words.forEach((w, i) => {
            pos += w.text.length + 1;
            if (i < L.words.length - 1 && Math.abs(pos - L.text.length / 2) < best) {
              best = Math.abs(pos - L.text.length / 2);
              split = i;
            }
          });
        }
        const spans = L.words.map((w, i) => {
          const sp = document.createElement('span');
          sp.textContent = w.text;
          p.appendChild(sp);
          if (i === split) p.appendChild(document.createElement('br'));
          else if (i < L.words.length - 1) p.appendChild(document.createTextNode(' '));
          return sp;
        });
        page.appendChild(p);
        holder.appendChild(page);
        return { L, page, spans };
      });
      return (tt) => {
        const T = h.start + tt * (h.seconds - FRAME_S);
        pages.forEach(({ L, page, spans }, i) => {
          const next = CAP.lines[i + 1];
          const shown = T >= L.from && (next ? T < next.from : T < L.to);
          page.style.opacity = shown ? 1 : 0;
          if (!shown) return;
          const e = T - L.from;
          spans.forEach((sp, j) => {
            const w = L.words[j];
            sp.style.opacity = 0.42 + 0.58 * clamp01((e - w.start) / 0.07);
            sp.style.color = e >= w.start && e < w.end ? ACCENT : '#faf4ec';
          });
        });
      };
    }, slice(compId));
  }

  window.ConsentStory = { E, town, desk, end, captions };
})();
