/*
 * Stage3D — a CSS-3D world and a camera, for consent-value-exchange. The camera's pose math is camera.js's
 * (onelaunch-file-scanning-3d → pc-cleaner-free-users-3d), unchanged; the camera now aims at a world point [x, y, z],
 * can also turn round the world's z axis (rz), and the world holds any props, not only the laptop. Everything is a
 * pure function of the film's time T, so any frame seeks on its own.
 *
 * Axes are CSS's: x right, y down, z toward the viewer. A shot { t, move, at: [x, y, z?], zoom, rx, ry, rz?, drift }
 * arrives at its pose at t after `move` seconds of travel (0 = a cut), then pushes in by `drift` per second.
 *
 *   const s = Stage3D.stage(root)                       { stage, world, set(pose, tail) }
 *   Stage3D.face(parent, P, U, V, opts)                 a div mapped onto the parallelogram P + u·U + v·V (u, v in 0..1);
 *                                                       its front faces U × V, and it's culled from behind unless opts.both
 *   Stage3D.box(parent, [x, y, z], [w, d, h], paint)    a box standing on z (map convention: the ground is the xy plane)
 *   Stage3D.house(parent, opts)                         walls, windows, a pitched roof and gables
 *   Stage3D.arc(parent, A, B, lift, opts)               an SVG curve on the upright plane through A and B
 *   Stage3D.laptop(world)                               camera.js's lid, bezel and base: { lid, dark, glare, setLid(angle, awake) }
 *   Stage3D.phone(parent, screen, opts)                 an Android slab round `screen`, supersampled 2x
 *   Stage3D.poseAt(shots, T), lidAt(T, [a, b], [c, d])  as camera.js
 *
 * Chrome rasterizes a 3D layer at its own layout size, so anything read close up is laid out at 2x (`ss: 2`, or the
 * screen's zoom: 2) and shrunk back by its transform, as camera.js does for the desktop.
 */
(function () {
  const P = 2400; // perspective distance, px
  const easeIO = (v) => (v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2);
  const clamp01 = (v) => Math.min(1, Math.max(0, v));

  // ── Vectors ──
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
  const len = (a) => Math.hypot(a[0], a[1], a[2]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const unit = (a) => mul(a, 1 / (len(a) || 1));
  const f6 = (v) => +v.toFixed(6);

  const el = (cls, html) => {
    const e = document.createElement('div');
    if (cls) e.className = cls;
    if (html) e.innerHTML = html;
    e.setAttribute('data-layout-ignore', ''); // props are pictures, not copy to audit
    return e;
  };

  function stage(root) {
    const st = el('s3-stage');
    const world = el('s3-world');
    st.appendChild(world);
    root.appendChild(st);
    return {
      stage: st,
      world,
      /** Aim the camera. `tail` is applied to the world first (the laptop's un-hinge). */
      set(c, tail = '') {
        const at = c.at;
        world.style.transform =
          `translate3d(960px, 540px, 0) scale3d(${c.zoom}, ${c.zoom}, ${c.zoom}) rotateX(${c.rx}deg) rotateY(${c.ry || 0}deg) ` +
          `rotateZ(${c.rz || 0}deg) translate3d(${-at[0]}px, ${-at[1]}px, ${-(at[2] || 0)}px) ${tail}`;
      },
    };
  }

  /** A div on the parallelogram P + u·U + v·V. opts: cls, html, bg, both (no culling), ss (supersample), clip. */
  function face(parent, Pt, U, V, o = {}) {
    const f = el('s3-face' + (o.cls ? ' ' + o.cls : '') + (o.both ? ' s3-both' : ''));
    const ss = o.ss || 1;
    const lu = len(U);
    const lv = len(V);
    const u = mul(U, 1 / (lu * ss));
    const v = mul(V, 1 / (lv * ss));
    const n = unit(cross(U, V));
    f.style.width = `${lu * ss}px`;
    f.style.height = `${lv * ss}px`;
    f.style.transform = `matrix3d(${[...u, 0, ...v, 0, ...n, 0, ...Pt, 1].map(f6).join(',')})`;
    if (o.bg) f.style.background = o.bg;
    if (o.clip) f.style.clipPath = o.clip;
    if (o.html != null) {
      if (ss > 1) {
        const inner = el('s3-ss', o.html);
        inner.style.zoom = ss;
        inner.style.width = `${lu}px`;
        inner.style.height = `${lv}px`;
        f.appendChild(inner);
      } else {
        f.innerHTML = o.html;
      }
    }
    parent.appendChild(f);
    return f;
  }

  /** A group that moves a set of props together (preserve-3d). */
  function group(parent, cls) {
    const g = el('s3-group' + (cls ? ' ' + cls : ''));
    parent.appendChild(g);
    return g;
  }

  /**
   * A box standing on the ground plane (map convention: the ground is the xy plane, up is +z).
   * paint = { top, s, n, e, w } backgrounds (south = +y, toward the camera at rest), or html per face via paint.html.
   */
  function box(parent, [x, y, z], [w, d, h], paint = {}) {
    const H = paint.html || {};
    const o = (k) => ({ bg: paint[k], html: H[k], cls: paint.cls ? `${paint.cls} ${paint.cls}-${k}` : '', ss: paint.ss });
    const out = {};
    out.top = face(parent, [x, y, z + h], [w, 0, 0], [0, d, 0], o('top'));
    out.s = face(parent, [x, y + d, z + h], [w, 0, 0], [0, 0, -h], o('s'));
    out.n = face(parent, [x + w, y, z + h], [-w, 0, 0], [0, 0, -h], o('n'));
    out.e = face(parent, [x + w, y + d, z + h], [0, -d, 0], [0, 0, -h], o('e'));
    out.w = face(parent, [x, y, z + h], [0, d, 0], [0, 0, -h], o('w'));
    return out;
  }

  /**
   * A house on the ground, its ridge along x. opts: x, y (footprint's top-left), w, d, h, rh (roof height), eave,
   * windows: { s: [[u, v, lit]...], e: …, … } in 0..1 wall coordinates, door: u on the south wall.
   * Returns { faces, windows: [{ el, lit }] }.
   */
  function house(parent, o) {
    const { x, y, w, d, h, rh } = o;
    const e = o.eave ?? 14;
    const g = group(parent, 's3-house');
    if (o.rot) {
      g.style.transformOrigin = '0 0';
      g.style.transform = `translate3d(${x + w / 2}px, ${y + d / 2}px, 0) rotateZ(${o.rot}deg) translate3d(${-(x + w / 2)}px, ${-(y + d / 2)}px, 0)`;
    }
    const ym = y + d / 2;
    const walls = {
      s: face(g, [x, y + d, h], [w, 0, 0], [0, 0, -h], { cls: 'hw hw-s' }),
      n: face(g, [x + w, y, h], [-w, 0, 0], [0, 0, -h], { cls: 'hw hw-n' }),
      e: face(g, [x + w, y + d, h], [0, -d, 0], [0, 0, -h], { cls: 'hw hw-e' }),
      w: face(g, [x, y, h], [0, d, 0], [0, 0, -h], { cls: 'hw hw-w' }),
    };
    const tri = 'polygon(50% 0%, 100% 100%, 0% 100%)';
    face(g, [x + w, y + d, h + rh], [0, -d, 0], [0, 0, -rh], { cls: 'hw hw-e', clip: tri });
    face(g, [x, y, h + rh], [0, d, 0], [0, 0, -rh], { cls: 'hw hw-w', clip: tri });
    const k = 1 + e / (d / 2);
    face(g, [x - e, ym, h + rh], [w + 2 * e, 0, 0], [0, (d / 2) * k, -rh * k], { cls: 'hr hr-s' });
    face(g, [x - e, y - e, h - (rh * e) / (d / 2)], [w + 2 * e, 0, 0], [0, (d / 2) * k, rh * k], { cls: 'hr hr-n' });
    const windows = [];
    for (const side of Object.keys(o.windows || {})) {
      const wall = walls[side];
      const W = side === 's' || side === 'n' ? w : d;
      for (const [u, v, lit, ww = 0.16, wh = 0.26] of o.windows[side]) {
        const win = el('hwin' + (lit ? ' is-lit' : ''));
        Object.assign(win.style, { left: `${(u - ww / 2) * W}px`, top: `${(v - wh / 2) * h}px`, width: `${ww * W}px`, height: `${wh * h}px` });
        wall.appendChild(win);
        windows.push({ el: win, lit, side });
      }
    }
    if (o.door != null) {
      const door = el('hdoor');
      Object.assign(door.style, { left: `${o.door * w - 15}px`, top: `${h - 56}px`, width: '30px', height: '56px' });
      walls.s.appendChild(door);
    }
    return { group: g, walls, windows, roofTop: [x + w / 2, ym, h + rh], center: [x + w / 2, ym, h / 2] };
  }

  /**
   * A curve from A to B, drawn on the upright plane through them, bulging up by `lift` px. Returns { el, path, length,
   * set(draw, dash) }: draw 0..1 grows it from A; `stop` (0..1) ends it early at a bar.
   */
  function arc(parent, A, B, lift, o = {}) {
    const flat = [B[0] - A[0], B[1] - A[1], 0];
    const L = Math.max(1, len(flat));
    const top = Math.max(A[2], B[2]) + lift + 20;
    const U = flat;
    const V = [0, 0, -top];
    const Pt = [A[0], A[1], top];
    const ya = top - A[2];
    const yb = top - B[2];
    const cy = top - (Math.max(A[2], B[2]) + lift) * 1.0;
    const sw = o.width ?? 6;
    const html =
      `<svg width="${L}" height="${top}" viewBox="0 0 ${L} ${top}" style="position:absolute;left:0;top:0;overflow:visible">` +
      `<path class="arc-line" d="M0 ${ya} Q ${L / 2} ${2 * cy - (ya + yb) / 2} ${L} ${yb}" fill="none" stroke-width="${sw}" stroke-linecap="round"/>` +
      `<path class="arc-dash" d="M0 ${ya} Q ${L / 2} ${2 * cy - (ya + yb) / 2} ${L} ${yb}" fill="none" stroke-width="${sw + 3}" stroke-linecap="round"/>` +
      `<line class="arc-bar" x1="0" y1="-46" x2="0" y2="46" stroke-width="${sw + 5}" stroke-linecap="round" style="opacity:0"/>` +
      '</svg>';
    const f = face(parent, Pt, U, V, { cls: 'arc' + (o.cls ? ' ' + o.cls : ''), both: true, html });
    const [line, dash] = f.querySelectorAll('path');
    const bar = f.querySelector('line');
    const length = line.getTotalLength();
    const DASH = Math.min(70, length * 0.12);
    return {
      el: f,
      length,
      /** draw: how much is drawn (0..1); flow: packet phase (any number); stop: where a bar ends it (null: no bar). */
      set(draw, flow = null, stop = null) {
        const end = stop == null ? draw : Math.min(draw, stop);
        line.style.strokeDasharray = `${length * end} ${length}`;
        if (flow == null || end <= 0) {
          dash.style.opacity = 0;
        } else {
          dash.style.opacity = 1;
          const pos = ((flow % 1) + 1) % 1 * length * end;
          dash.style.strokeDasharray = `0 ${pos} ${DASH} ${length * 2}`;
        }
        if (stop != null && draw >= stop) {
          const p = line.getPointAtLength(length * stop);
          const q = line.getPointAtLength(Math.max(0, length * stop - 4));
          const ang = (Math.atan2(p.y - q.y, p.x - q.x) * 180) / Math.PI;
          bar.setAttribute('transform', `translate(${p.x} ${p.y}) rotate(${ang})`);
          bar.style.opacity = clamp01((draw - stop) * 12);
        } else {
          bar.style.opacity = 0;
        }
      },
    };
  }

  // ── The laptop (camera.js's rig, as a prop) ──
  const HINGE_Y = 1080 + 64; // the lid's bottom edge (bezel included), in screen pixels
  const LID_OPEN = 18;
  const LID_SHUT = -88;
  const unHinge = `translate3d(0, ${HINGE_Y}px, 0) rotateX(${-LID_OPEN}deg) translate3d(0, ${-HINGE_Y}px, 0)`;
  /** A world point as the camera sees it after the un-hinge (so shots can aim at props on the desk). */
  function unHinged(p) {
    const a = (-LID_OPEN * Math.PI) / 180;
    const y = p[1] - HINGE_Y;
    const z = p[2] || 0;
    return [p[0], y * Math.cos(a) - z * Math.sin(a) + HINGE_Y, y * Math.sin(a) + z * Math.cos(a)];
  }
  function laptop(world, desk) {
    const base = el('cam-base', '<div class="cam-keys"></div><div class="cam-pad"></div><div class="cam-hinge"></div>');
    const lid = el('cam-lid');
    const back = el('cam-back');
    const bezel = el('cam-bezel');
    const glare = el('cam-glare');
    const dark = el('cam-dark');
    world.append(base, lid);
    lid.append(back, bezel, desk, dark, glare);
    // Supersample: lay the screen out at 2x and shrink it back, so close-ups get real pixels.
    desk.style.zoom = '2';
    desk.style.transformOrigin = '0 0';
    desk.style.transform = 'scale(0.5)';
    desk.style.backfaceVisibility = 'hidden';
    return {
      lid,
      setLid(lidAngle = LID_OPEN, awake = 1) {
        lid.style.transform = `rotateX(${lidAngle}deg)`;
        dark.style.opacity = 1 - awake;
        glare.style.opacity = 0.35 + 0.65 * awake;
      },
    };
  }

  // ── The phone ──
  /**
   * An Android phone, built flat in its own frame: the screen faces +z, its top-left at (0, 0), the body W×H×T behind
   * it. `screen` (the UI, laid out at sw×sh) is supersampled 2x. Returns { group, W, H, T, set(transform) }.
   */
  function phone(parent, screen, o = {}) {
    const sw = o.sw ?? 400; // the UI's layout size (dp)
    const sh = o.sh ?? 890;
    const k = o.scale ?? 1.2; // dp → world px
    const bez = o.bezel ?? 18;
    const W = sw * k + 2 * bez;
    const H = sh * k + 2 * bez;
    const T = o.thick ?? 52;
    const R = o.radius ?? 72;
    const g = group(parent, 's3-phone');
    // Back plate and front glass (rounded by border-radius), the screen just above the glass.
    face(g, [W, 0, -T], [-W, 0, 0], [0, H, 0], { cls: 'ph-back' }).style.borderRadius = `${R}px`;
    const front = face(g, [0, 0, 0], [W, 0, 0], [0, H, 0], { cls: 'ph-front' });
    front.style.borderRadius = `${R}px`;
    const holder = face(g, [bez, bez, 0.6], [sw * k, 0, 0], [0, sh * k, 0], { cls: 'ph-screen' });
    holder.style.borderRadius = `${R - bez}px`;
    holder.style.overflow = 'hidden';
    // The UI at 2x: laid out at sw×sh, zoomed 2, shrunk to the holder.
    holder.style.width = `${sw * 2}px`;
    holder.style.height = `${sh * 2}px`;
    const m = holder.style.transform.match(/matrix3d\(([^)]+)\)/)[1].split(',').map(Number);
    const s = (sw * k) / (sw * 2);
    for (let i = 0; i < 3; i++) { m[i] *= s; m[4 + i] *= s; }
    holder.style.transform = `matrix3d(${m.map(f6).join(',')})`;
    holder.style.borderRadius = `${(R - bez) / s}px`;
    screen.style.zoom = '2';
    screen.style.width = `${sw}px`;
    screen.style.height = `${sh}px`;
    holder.appendChild(screen);
    // The punch-hole camera, over the screen.
    face(g, [W / 2 - 9, bez + 16, 1.2], [18, 0, 0], [0, 18, 0], { cls: 'ph-cam' });
    // The rim: straight runs plus each corner in short segments, every one facing out.
    const ring = [];
    const N = 6;
    const corner = (cx, cy, a0) => {
      for (let i = 0; i <= N; i++) {
        const a = a0 + (Math.PI / 2) * (i / N);
        ring.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]);
      }
    };
    corner(W - R, R, -Math.PI / 2); // top right
    corner(W - R, H - R, 0); // bottom right
    corner(R, H - R, Math.PI / 2); // bottom left
    corner(R, R, Math.PI); // top left
    ring.forEach((p, i) => {
      const q = ring[(i + 1) % ring.length];
      // The ring runs clockwise on screen (y down), so each run goes q → p: (p − q) × (0, 0, −T) points out of the body.
      face(g, [q[0], q[1], 0], [p[0] - q[0], p[1] - q[1], 0], [0, 0, -T], { cls: 'ph-rim' });
    });
    // Side buttons on the right edge.
    face(g, [W + 2.5, 300, -T * 0.25], [0, 130, 0], [0, 0, -T * 0.5], { cls: 'ph-key', both: true });
    face(g, [W + 2.5, 470, -T * 0.25], [0, 70, 0], [0, 0, -T * 0.5], { cls: 'ph-key', both: true });
    return {
      group: g,
      W,
      H,
      T,
      screenAt: (u, v) => [bez + u * sw * k, bez + v * sh * k, 0],
      set(transform) {
        g.style.transform = transform;
      },
    };
  }

  // ── The camera (camera.js) ──
  const held = (k, T) => ({ ...k, zoom: k.zoom * (1 + (k.drift ?? 0.01) * Math.max(0, T - k.t)) });
  function mix(a, b, p) {
    const l = (x, y) => x + (y - x) * p;
    const A = [a.at[0], a.at[1], a.at[2] || 0];
    const B = [b.at[0], b.at[1], b.at[2] || 0];
    return {
      at: [l(A[0], B[0]), l(A[1], B[1]), l(A[2], B[2])],
      zoom: Math.exp(l(Math.log(a.zoom), Math.log(b.zoom))),
      rx: l(a.rx, b.rx),
      ry: l(a.ry || 0, b.ry || 0),
      rz: l(a.rz || 0, b.rz || 0),
    };
  }
  /** The pose at T from shots 0..n. A move that starts before the previous one lands leaves from where that one was. */
  function poseUpTo(keys, n, T) {
    let i = 0;
    while (i + 1 <= n && T >= keys[i + 1].t - (keys[i + 1].move || 0)) i++;
    const k = keys[i];
    if (i === 0 || T >= k.t || !k.move) return held(k, T);
    const start = k.t - k.move;
    return mix(poseUpTo(keys, i - 1, start), k, easeIO(clamp01((T - start) / k.move)));
  }
  const poseAt = (keys, T) => poseUpTo(keys, keys.length - 1, T);
  /** The lid's angle: shut → open over [a, b], open → shut over [c, d]. */
  function lidAt(T, [a, b], [c, d]) {
    const open = easeIO(clamp01((T - a) / (b - a))) * (1 - easeIO(clamp01((T - c) / (d - c))));
    return LID_SHUT + (LID_OPEN - LID_SHUT) * open;
  }

  window.Stage3D = {
    PERSPECTIVE: P, HINGE_Y, LID_OPEN, LID_SHUT, unHinge, unHinged,
    stage, face, group, box, house, arc, laptop, phone, poseAt, lidAt, easeIO, clamp01, vec: { add, sub, mul, len, cross, unit },
  };
})();
