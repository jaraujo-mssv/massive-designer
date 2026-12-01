/*
 * PcCleanerStory — the screen recording as one continuous function of time, for pc-cleaner-free-users-3d (a copy of
 * pc-cleaner-free-users, filmed on a laptop by js/camera.js, as in onelaunch-file-scanning-3d).
 *
 * Every scene composition mounts the same desktop (js/pc-desktop.js) and the same PC Cleaner layer (js/pcc-ui.js) and
 * draws it at absolute time T = scene start + local time, so the cuts between scenes are invisible and any frame can
 * be seeked on its own. Every action lands on a word of the narration (PCC_CAPTIONS, from timing.build.mjs): after a
 * new take, the clicks move with the words and nothing here changes.
 *
 *   Flow A (frames 1–4): the update toast → the update screen → Massive's consent → Accept
 *   Flow B (frames 5–7): Windows Settings › Uninstall → the new uninstall screen → Keep
 *   Frames 8–9: Toolbox › Automatic Scan and System Monitoring → untick Massive → Save
 *
 *   PcCleanerStory.scene(id)     a desktop scene (frames 1–9)
 *   PcCleanerStory.captions(id)  the subtitle track (one page per line, words light up)
 *   PcCleanerStory.end(id)       the end card
 */
(function () {
  const K = window.ConsentKit;
  const CAP = window.PCC_CAPTIONS;
  const PACE = { travel: K.TRAVEL_SECONDS, press: K.PRESS_SECONDS };
  const ACCENT = '#ff8163'; // the word being said: Massive's highlight red
  const FRAME_S = 1 / K.FPS;
  function slice(compId) {
    if (compId === 'pcc-captions') return { start: 0, duration: CAP.total };
    const f = CAP.frames.find((x) => x.id === compId);
    if (!f) throw new Error(`PcCleanerStory: no frame "${compId}" in PCC_CAPTIONS: run node timing.build.mjs`);
    return f;
  }

  // ── Marks: each action on its word, found in the scene it's said in ──
  const clean = (w) => w.toLowerCase().replace(/[^a-z']/g, '');
  function word(frame, text) {
    for (const L of CAP.lines.filter((l) => l.frame === frame)) {
      const w = L.words.find((x) => clean(x.text) === text.toLowerCase());
      if (w) return L.from + w.start;
    }
    throw new Error(`PcCleanerStory: no "${text}" in Frame ${frame}'s narration (PCC_CAPTIONS)`);
  }
  const frameStart = (n) => CAP.frames.find((f) => f.n === n).start;
  const E = {
    toast: word(1, 'when'), // the update toast slides in: "…when the application updates"
    complete: word(2, 'complete'), // click Complete setup: the update screen opens
    tick1: word(2, 'tick'), // tick Scheduled scans
    tick2: word(2, 'want'), // tick System monitor messages
    accept: word(4, 'Accept'), // click Accept: setup completes
    dots: word(5, 'nonpaying'), // click ⋯ on PC Cleaner in Installed apps
    uninst: word(5, 'user'), // click Uninstall in the menu
    confirm: word(5, 'uninstall'), // click Uninstall in the flyout: the uninstaller opens
    miss: word(6, 'miss'), // the cursor drifts toward Uninstall
    keep: word(7, 'Keep'), // click Keep: PC Cleaner stays
    toolbox: word(8, 'Changing'), // click the Toolbox tab
    card: word(8, 'box'), // click Automatic Scan and System Monitoring
    untick: word(9, 'Untick'), // untick Massive's box
    save: word(9, 'Massive'), // click Save
  };

  const { at, ease, pulse } = K;
  const win = (T, a, d) => ease(at(T, a, a + d));
  const hovering = (T, click) => T >= click - 0.12 && T < click + 0.3;
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const mix = (a, b, p) => `rgb(${hex(a).map((v, i) => Math.round(v + (hex(b)[i] - v) * p)).join(',')})`;

  function panel(el, open, close) {
    el.style.opacity = open * (1 - close);
    el.style.transform = `translateY(${10 * (1 - open)}px) scale(${0.97 + 0.03 * open})`;
  }
  function toast(el, inn, out) {
    el.style.opacity = inn * (1 - out);
    el.style.transform = `translateX(${(1 - inn) * 24}px)`;
  }
  const press = (el, T, mark, base, hover) => {
    el.style.background = hovering(T, mark) ? hover : base;
    el.style.transform = `scale(${1 - 0.04 * pulse(T, mark, PACE.press)})`;
  };

  // When each toast is on screen.
  const TOAST = {
    update: [E.toast, E.complete + 0.35], // fades once clicked: the camera is close on it
    done: [E.accept + 0.35, frameStart(5)],
    off: [E.save + 0.3, 1e9], // stays to the end of the scene (never Infinity: at() would give NaN)
  };
  const END = frameStart(10); // the end card

  /** Every PC Cleaner part at absolute time T. */
  function apply(T, r) {
    // ── Flow A: the update toast, the update screen, Accept ──
    for (const k of Object.keys(TOAST)) toast(r.toast[k], win(T, TOAST[k][0], 0.35), win(T, TOAST[k][1] - 0.25, 0.25));
    r.toastBtn.style.background = hovering(T, E.complete) ? '#00913f' : '';
    r.toastBtn.style.transform = `scale(${1 - 0.04 * pulse(T, E.complete, PACE.press)})`;

    panel(r.upd, win(T, E.complete + 0.1, 0.4), win(T, E.accept + 0.08, 0.22));
    r.updTick[0].style.opacity = win(T, E.tick1, 0.1);
    r.updTick[2].style.opacity = win(T, E.tick2, 0.1);
    press(r.accept, T, E.accept, '#008c00', '#007200');

    // ── Flow B: Windows Settings › Installed apps › Uninstall ──
    panel(r.ws, win(T, frameStart(5) + 0.05, 0.35), win(T, E.confirm + 0.1, 0.2));
    r.dots.style.background = hovering(T, E.dots) || (T >= E.dots && T < E.confirm) ? '#3a3a3a' : '';
    const menu = win(T, E.dots + 0.03, 0.15) * (1 - win(T, E.uninst + 0.03, 0.1));
    r.menu.style.opacity = menu;
    r.menu.style.transform = `translateY(${-6 * (1 - menu)}px)`;
    r.menuUn.style.background = hovering(T, E.uninst) ? '#3a3a3a' : '';
    const fly = win(T, E.uninst + 0.06, 0.18);
    r.fly.style.opacity = fly;
    r.fly.style.transform = `translateY(${-6 * (1 - fly)}px)`;
    press(r.flyBtn, T, E.confirm, '#60cdff', '#4ab9ec');

    // The uninstaller opens on the new screen; Keep closes it, and PC Cleaner stays.
    panel(r.rec, win(T, E.confirm + 0.45, 0.4), win(T, E.keep + 0.08, 0.22));
    const near = T >= E.miss - 0.1 && T < E.keep - 0.6; // the cursor rests on Uninstall, then thinks better of it
    r.uninstall.style.background = near ? '#f2f7f2' : '';
    press(r.keep, T, E.keep, '#008c00', '#007200');

    // ── PC Cleaner's window: Home after Keep, then Toolbox › Automatic Scan and System Monitoring ──
    panel(r.app, win(T, E.keep + 0.3, 0.4), 0);
    const tbx = win(T, E.toolbox + 0.03, 0.15);
    r.tabBg.home.style.opacity = 1 - tbx;
    r.tabBg.toolbox.style.opacity = tbx;
    r.tab.home.style.color = mix('#111111', '#ffffff', tbx);
    r.tab.toolbox.style.color = mix('#ffffff', '#111111', tbx);
    r.tab.toolbox.style.background = hovering(T, E.toolbox) && tbx < 0.5 ? '#6a6a6a' : '';
    const auto = win(T, E.card + 0.05, 0.18);
    r.home.style.opacity = 1 - tbx;
    r.toolbox.style.opacity = tbx * (1 - auto);
    r.auto.style.opacity = auto;
    r.cardHov.style.opacity = hovering(T, E.card) ? 1 : 0;

    // Untick Massive's box on its word, then Save.
    r.mTick.style.opacity = 1 - win(T, E.untick, 0.1);
    press(r.save, T, E.save, '#008c00', '#007200');
  }

  /** Cursor stops in frame pixels; idle stops too close to an action are dropped (the arrow needs 0.55 s to travel). */
  function stopsFor(P) {
    const raw = [
      { t: 0, at: [1180, 560] },
      { t: E.toast + 0.7, at: [P.complete[0] - 430, P.complete[1] - 60] },
      { t: E.complete, at: P.complete, click: true },
      { t: E.complete + 0.9, at: [P.tick1[0] + 420, P.tick1[1] + 10] }, // in the grey box, clear of the labels
      { t: E.tick1, at: P.tick1, click: true },
      { t: E.tick2, at: P.tick2, click: true },
      { t: E.tick2 + 1.0, at: [P.accept[0] + 490, P.accept[1] - 40] }, // waits beside the window while the consent is read
      { t: E.accept, at: P.accept, click: true },
      { t: E.accept + 1.0, at: [1240, 470] },
      { t: frameStart(5) + 0.7, at: [P.dots[0] - 220, P.dots[1] + 60] },
      { t: E.dots, at: P.dots, click: true },
      { t: E.uninst, at: P.uninst, click: true },
      { t: E.confirm, at: P.confirm, click: true },
      { t: E.confirm + 1.0, at: [1640, 520] }, // on the desktop, right of the uninstaller
      { t: E.miss, at: P.uninstall },
      { t: E.keep, at: P.keep, click: true },
      { t: E.keep + 1.0, at: [1360, 330] },
      { t: E.toolbox, at: P.toolbox, click: true },
      { t: E.card, at: P.card, click: true },
      { t: E.card + 0.8, at: [P.mbox[0] - 75, P.mbox[1] + 40] },
      { t: E.untick, at: P.mbox, click: true },
      { t: E.save, at: P.save, click: true },
      { t: E.save + 1.0, at: [P.save[0] - 420, P.save[1] + 30] },
    ].sort((a, b) => a.t - b.t);
    return raw.filter((s, i) => s.click || s.t === 0 || !raw[i + 1] || raw[i + 1].t - s.t >= 0.75);
  }

  function scene(compId) {
    K.mount(compId, (h) => {
      const desk = h.$('.pc-desktop');
      const d = window.PcDesktop.build(desk, compId);
      const layer = document.createElement('div');
      layer.setAttribute('style', 'position:absolute;left:0;top:0;width:1920px;height:1080px;');
      layer.innerHTML = window.PcCleanerUI.spaceHTML();
      desk.insertBefore(layer, desk.querySelector('.pc-wallpaper').nextSibling); // under the taskbar, ring and cursor

      // Windows stack on a desktop on purpose, and pages cross-fade: mark that layering for the layout audit.
      const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      layer.querySelectorAll('.pcc-app *, .pcc-ws *, .pcc-toast *, .pcc-upd *, .pcc-rec *').forEach((el) => {
        if (!hasText(el)) return;
        el.setAttribute('data-layout-allow-overlap', '');
        el.setAttribute('data-layout-allow-occlusion', '');
      });
      layer.querySelectorAll('.pcc-app, .pcc-ws, .pcc-toast, .pcc-upd, .pcc-rec, .pcc-ws-menu, .pcc-ws-fly').forEach((el) => el.setAttribute('data-layout-allow-occlusion', ''));

      const q = (s) => layer.querySelector(s);
      const r = {
        toast: { update: q('.pcc-toast-update'), done: q('.pcc-toast-done'), off: q('.pcc-toast-off') },
        toastBtn: q('.pcc-toast-update .pcc-toast-btn'),
        upd: q('.pcc-upd'), updTick: [0, 1, 2].map((i) => q(`.pcc-upd-cb${i} .pcc-tick`)), accept: q('.pcc-accept'),
        ws: q('.pcc-ws'), dots: q('.pcc-ws-dots-pcc'), menu: q('.pcc-ws-menu'), menuUn: q('.pcc-ws-mi-un'), fly: q('.pcc-ws-fly'), flyBtn: q('.pcc-ws-fly-btn'),
        rec: q('.pcc-rec'), uninstall: q('.pcc-uninstall'), keep: q('.pcc-keep'),
        app: q('.pcc-app'), home: q('.pcc-pg-home'), toolbox: q('.pcc-pg-toolbox'), auto: q('.pcc-pg-auto'),
        tab: { home: q('.pcc-tab-home'), toolbox: q('.pcc-tab-toolbox') },
        tabBg: { home: q('.pcc-tab-home .pcc-tab-bg'), toolbox: q('.pcc-tab-toolbox .pcc-tab-bg') },
        cardHov: q('.pcc-card-autoscan .pcc-card-hov'), mTick: q('.pcc-mcb .pcc-tick'), save: q('.pcc-save'),
      };
      // Where the arrow lands, measured from the laid-out UI (before anything moves), in frame pixels.
      const box = desk.getBoundingClientRect();
      const k = box.width / 1920;
      const point = (el, fx = 0.5, fy = 0.5) => {
        const b = el.getBoundingClientRect();
        return [(b.left + b.width * fx - box.left) / k, (b.top + b.height * fy - box.top) / k];
      };
      const P = {
        complete: point(r.toastBtn, 0.45, 0.55),
        tick1: point(q('.pcc-upd-cb0'), 0.55, 0.6), tick2: point(q('.pcc-upd-cb2'), 0.55, 0.6),
        accept: point(r.accept, 0.45, 0.58),
        dots: point(r.dots, 0.5, 0.55), uninst: point(r.menuUn, 0.3, 0.55), confirm: point(r.flyBtn, 0.45, 0.58),
        uninstall: point(r.uninstall, 0.55, 0.6), keep: point(r.keep, 0.45, 0.58),
        toolbox: point(r.tab.toolbox, 0.4, 0.55), card: point(q('.pcc-card-autoscan'), 0.3, 0.45),
        mbox: point(q('.pcc-mcb'), 0.55, 0.6), save: point(r.save, 0.45, 0.58),
      };
      const stops = stopsFor(P);

      // The camera: shots aimed at the UI and timed on the same words as the clicks, so a new voice take moves both.
      // Toasts are framed a little high, so the subtitles pass under them.
      const A = {
        pin: d.geometry.pinnedCenter, toastUpd: point(r.toast.update, 0.5, 0.72), upd: point(r.upd, 0.5, 0.5),
        feats: point(q('.pcc-upd .pcc-feats'), 0.42, 0.5), consent: point(q('.pcc-upd .pcc-consent'), 0.5, 0.62),
        toastDone: point(r.toast.done, 0.5, 0.72), rec: point(r.rec, 0.5, 0.5), miss: point(q('.pcc-miss'), 0.5, 0.5),
        app: point(r.app, 0.5, 0.5),
      };
      const WIDE = { at: [960, 760], zoom: 0.44, ry: -30, rx: 22 };
      const shots = [
        { t: 0, ...WIDE, drift: 0.05 }, // the laptop opens
        { t: 1.7, move: 1.0, at: A.pin, zoom: 1.3, ry: -18, rx: 10, drift: 0.02 }, // in on PC Cleaner in the taskbar
        { t: word(1, 'monetize') + 0.6, move: 1.6, at: [1000, 560], zoom: 0.95, ry: 8, rx: 3, drift: 0.012 }, // the desktop, as line 2 plays
        { t: E.toast + 0.5, move: 1.0, at: A.toastUpd, zoom: 1.9, ry: -16, rx: 5 }, // "PC Cleaner was updated"
        { t: E.complete - 0.1, move: 0.9, at: P.complete, zoom: 2.4, ry: -12, rx: 4 },
        { t: E.complete + 1.1, move: 0.9, at: A.upd, zoom: 1.25, ry: 8, rx: 3 }, // "We just updated PC Cleaner"
        { t: E.tick1 - 0.35, move: 0.9, at: A.feats, zoom: 1.9, ry: 6, rx: 2 }, // the free features, ticked
        { t: word(3, 'consent') + 0.2, move: 1.2, at: A.consent, zoom: 1.75, ry: 4, rx: 2, drift: 0.012 }, // Massive's consent
        { t: E.accept - 0.15, move: 1.1, at: P.accept, zoom: 2.4, ry: -8, rx: 4 },
        { t: E.accept + 1.1, move: 0.9, at: A.toastDone, zoom: 1.9, ry: -18, rx: 6 }, // "Your free features are on"
        // Windows Settings: the ⋯ menu, Uninstall and the flyout in one held angle.
        { t: E.dots - 0.1, move: 1.1, at: [P.dots[0] - 280, P.dots[1] + 70], zoom: 1.5, ry: -10, rx: 4, drift: 0.008 },
        { t: E.confirm + 1.0, move: 1.0, at: A.rec, zoom: 1.2, ry: -8, rx: 3 }, // "Keep your computer running smoothly"
        { t: word(6, 'shows') + 0.9, move: 1.0, at: A.miss, zoom: 1.8, ry: 6, rx: 2 }, // what they'd miss
        { t: E.keep - 0.1, move: 1.4, at: [P.keep[0] - 120, P.keep[1] - 60], zoom: 2.0, ry: 10, rx: 4 }, // down past the consent to Keep
        { t: E.keep + 1.2, move: 1.0, at: A.app, zoom: 1.15, ry: -6, rx: 3 }, // PC Cleaner stays
        { t: E.toolbox - 0.05, move: 1.0, at: P.toolbox, zoom: 2.2, ry: -14, rx: 4 },
        { t: E.card - 0.1, move: 0.9, at: P.card, zoom: 2.0, ry: -8, rx: 3 },
        // Massive's box, Save and "Network sharing is off" in one held angle: the clicks play out without the camera moving.
        { t: E.card + 1.0, move: 1.0, at: [1172, 760], zoom: 1.2, ry: -6, rx: 3, drift: 0.004 },
        { t: END - 0.2, move: 1.1, ...WIDE, drift: 0 }, // back out; the lid shuts as the end card comes
      ];
      const cam = window.OLCamera.rig(desk);

      return (t) => {
        const T = h.start + t * (h.seconds - FRAME_S);
        apply(T, r);
        // PC Cleaner's taskbar pill: lit while one of its windows is open.
        const upd = win(T, E.complete + 0.1, 0.4) * (1 - win(T, E.accept + 0.08, 0.22));
        const app = win(T, E.keep + 0.3, 0.4);
        d.set({ open: 0, pill: Math.max(upd, app), cursor: K.cursorAt(stops, T, PACE, (s) => s.at) });
        const lid = window.OLCamera.lidAt(T, [0.0, 0.75], [END - 0.8, END + 0.05]);
        const awake = K.clamp01((T - 0.35) / 0.4) * (1 - K.clamp01((T - (END - 0.8)) / 0.35));
        cam.set(window.OLCamera.poseAt(shots, T), lid, awake);
      };
    }, slice(compId));
  }

  function captions(compId) {
    K.mount(compId, (h) => {
      const holder = h.$('.pcc-caps');
      const pages = CAP.lines.map((L) => {
        const page = document.createElement('div');
        page.className = 'pcc-cap-page';
        const p = document.createElement('p');
        p.className = 'pcc-cap-text';
        p.setAttribute('data-layout-allow-overlap', '');
        p.setAttribute('data-layout-allow-occlusion', '');
        // A long line breaks once, at the space nearest its middle, so the box fits the longer half (a wrapped line
        // would keep the box at full width).
        let split = -1;
        if (L.text.length > 80) {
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
          const s = document.createElement('span');
          s.textContent = w.text;
          p.appendChild(s);
          if (i === split) p.appendChild(document.createElement('br'));
          else if (i < L.words.length - 1) p.appendChild(document.createTextNode(' '));
          return s;
        });
        page.appendChild(p);
        holder.appendChild(page);
        return { L, page, spans };
      });
      return (t) => {
        const T = h.start + t * (h.seconds - FRAME_S);
        pages.forEach(({ L, page, spans }, i) => {
          const next = CAP.lines[i + 1];
          const shown = T >= L.from && (next ? T < next.from : T < L.to);
          page.style.opacity = shown ? 1 : 0;
          if (!shown) return;
          const e = T - L.from;
          spans.forEach((s, j) => {
            const w = L.words[j];
            s.style.opacity = 0.42 + 0.58 * K.clamp01((e - w.start) / 0.07);
            s.style.color = e >= w.start && e < w.end ? ACCENT : '#ededf2';
          });
        });
      };
    }, slice(compId));
  }

  function end(compId) {
    K.mount(compId, (h) => {
      // The product shot: PC Cleaner on Home.
      const shot = h.$('.pcc-end-shot');
      shot.innerHTML = '<div class="pc-wallpaper" style="position:absolute;left:0;top:0;width:100%;height:100%;"></div>' + window.PcCleanerUI.spaceHTML();
      shot.setAttribute('data-layout-ignore', '');
      const show = (sel, css) => shot.querySelectorAll(sel).forEach((el) => Object.assign(el.style, css));
      show('.pcc-app', { opacity: 1 });
      const row = h.$('.pcc-end-row');
      const claims = h.$('.pcc-end-claims');
      return (t) => {
        const T = t * (h.seconds - FRAME_S);
        const e = ease(at(T, 0, 0.85));
        row.style.opacity = e;
        row.style.transform = `scale(${0.94 + 0.06 * e})`;
        const c = ease(at(T, 0.35, 1.1));
        claims.style.opacity = c;
        claims.style.transform = `translateY(${(1 - c) * 14}px)`;
      };
    }, slice(compId));
  }

  window.PcCleanerStory = { E, scene, captions, end };
})();
