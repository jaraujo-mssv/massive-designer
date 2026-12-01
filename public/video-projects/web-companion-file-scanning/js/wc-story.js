/*
 * WebCompanionStory — the screen recording as one continuous function of time, for web-companion-file-scanning
 * (modelled on onelaunch-file-scanning's js/onelaunch-story.js).
 *
 * Every scene composition mounts the same desktop (js/pc-desktop.js) and the same Web Companion layer (js/wc-ui.js)
 * and draws it at absolute time T = scene start + local time, so the cuts between scenes are invisible and any frame
 * can be seeked on its own. Every action lands on a word of the narration (WC_CAPTIONS, from timing.build.mjs): after
 * a new take, the clicks move with the words and nothing here changes.
 *
 *   WebCompanionStory.scene(id)     a desktop scene (frames 1–6)
 *   WebCompanionStory.captions(id)  the subtitle track (one page per line, words light up)
 *   WebCompanionStory.end(id)       the end card
 */
(function () {
  const K = window.ConsentKit;
  const CAP = window.WC_CAPTIONS;
  const PACE = { travel: K.TRAVEL_SECONDS, press: K.PRESS_SECONDS };
  const ACCENT = '#ff8163'; // the word being said: Massive's highlight red
  const FRAME_S = 1 / K.FPS;
  function slice(compId) {
    if (compId === 'wc-captions') return { start: 0, duration: CAP.total };
    const f = CAP.frames.find((x) => x.id === compId);
    if (!f) throw new Error(`WebCompanionStory: no frame "${compId}" in WC_CAPTIONS: run node timing.build.mjs`);
    return f;
  }

  // ── Marks: each action on its word, found in the scene it's said in ──
  const clean = (w) => w.toLowerCase().replace(/[^a-z']/g, '');
  function word(frame, text) {
    for (const L of CAP.lines.filter((l) => l.frame === frame)) {
      const w = L.words.find((x) => clean(x.text) === text.toLowerCase());
      if (w) return L.from + w.start;
    }
    throw new Error(`WebCompanionStory: no "${text}" in Frame ${frame}'s narration (WC_CAPTIONS)`);
  }
  const frameStart = (n) => CAP.frames.find((f) => f.n === n).start;
  const E = {
    launch: word(1, 'updated'), // click Web Companion in the taskbar: the app opens
    dialog: frameStart(2) + 0.15, // the update dialog pops up as the scene starts
    complete: word(2, 'complete'), // click Complete setup: Massive's consent
    accept: word(4, 'Accept'), // click Accept: the scanner installs
    installs: word(4, 'installs'), // the progress bar runs from here…
    turns: word(4, 'turns'), // …to 100%, and the scanner is on
    notify: word(4, 'notification'), // "File Reputation Scanner is on"
    settings: word(5, 'mind'), // click Settings in the sidebar
    toggle: word(6, 'Massive'), // flip the scanner off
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

  // When each toast is on screen. The "on" toast leaves as the Settings scene starts.
  const TOAST = { on: [E.notify, frameStart(5)], off: [E.toggle + 0.3, 1e9] };

  /** Every Web Companion part at absolute time T. */
  function apply(T, r) {
    // The app opens after the taskbar click.
    panel(r.app, win(T, E.launch + 0.05, 0.45), 0);

    // The update dialog, then Massive's consent in its place, over the dimmed app.
    const dim = win(T, E.dialog, 0.3) * (1 - win(T, E.accept + 0.08, 0.22));
    r.dim.style.opacity = dim;
    panel(r.upd, win(T, E.dialog, 0.35), win(T, E.complete + 0.06, 0.18));
    press(r.complete, T, E.complete, '#4e4eff', '#3a3ae0');
    panel(r.con, win(T, E.complete + 0.12, 0.35), win(T, E.accept + 0.08, 0.22));
    press(r.accept, T, E.accept, '#4e4eff', '#3a3ae0');

    // The installer runs "Installing File Reputation Scanner..." to 100%, then closes.
    panel(r.inst, win(T, E.accept + 0.3, 0.35), win(T, E.turns + 0.05, 0.25));
    const p = at(T, E.installs, E.turns - 0.1);
    r.fill.style.width = `${(p * 100).toFixed(2)}%`;
    r.pct.textContent = String(Math.round(p * 100));

    // The scanner's Dashboard card appears, Enabled.
    const card = win(T, E.turns + 0.25, 0.35);
    r.card.style.opacity = card;
    r.card.style.transform = `translateY(${8 * (1 - card)}px)`;

    // Settings: the sidebar click moves the open page from Dashboard to Settings.
    const set = win(T, E.settings + 0.03, 0.18);
    r.dash.style.opacity = 1 - set;
    r.set.style.opacity = set;
    r.navBg.dash.style.opacity = 1 - set;
    r.navBg.set.style.opacity = set;
    r.nav.dash.style.color = mix('#fd6f24', '#555e89', set);
    r.nav.set.style.color = mix('#555e89', '#fd6f24', set);
    r.nav.set.style.background = hovering(T, E.settings) && set < 0.5 ? '#f6f7fa' : '';

    // The switch flips off on its word: Massive stops, and the scanner with it.
    const off = win(T, E.toggle, 0.22);
    r.flip.style.background = mix('#ff6f00', '#ffffff', off);
    r.flip.style.borderColor = mix('#ff6f00', '#c7ccd4', off);
    r.knob.style.left = `${14 - 12 * off}px`;
    r.knob.style.background = mix('#ffffff', '#4e4eff', off);

    for (const k of Object.keys(TOAST)) toast(r.toast[k], win(T, TOAST[k][0], 0.35), win(T, TOAST[k][1] - 0.25, 0.25));
  }

  /** Cursor stops in frame pixels; idle stops too close to an action are dropped (the arrow needs 0.55 s to travel). */
  function stopsFor(P, pinned) {
    const raw = [
      { t: 0, at: [1240, 640] },
      { t: E.launch, at: pinned, click: true },
      { t: E.launch + 1.0, at: [1010, 690] },
      { t: E.dialog + 0.7, at: [P.complete[0] - 200, P.complete[1] + 90] },
      { t: E.complete, at: P.complete, click: true },
      { t: E.complete + 1.0, at: [P.accept[0] + 250, P.accept[1] - 60] }, // waits beside the dialog while the consent is read
      { t: E.accept, at: P.accept, click: true },
      { t: E.accept + 1.0, at: [1560, 520] },
      { t: E.turns + 0.4, at: [P.settings[0] + 150, P.settings[1] + 110] },
      { t: E.settings, at: P.settings, click: true },
      { t: E.settings + 0.9, at: [P.toggle[0] + 75, P.toggle[1] + 75] },
      { t: E.toggle, at: P.toggle, click: true },
      { t: E.toggle + 1.0, at: [P.toggle[0] + 80, P.toggle[1] + 120] },
    ].sort((a, b) => a.t - b.t);
    return raw.filter((s, i) => s.click || s.t === 0 || !raw[i + 1] || raw[i + 1].t - s.t >= 0.75);
  }

  function scene(compId) {
    K.mount(compId, (h) => {
      const desk = h.$('.pc-desktop');
      const d = window.PcDesktop.build(desk, compId);
      const layer = document.createElement('div');
      layer.setAttribute('style', 'position:absolute;left:0;top:0;width:1920px;height:1080px;');
      layer.innerHTML = window.WebCompanionUI.spaceHTML();
      desk.insertBefore(layer, desk.querySelector('.pc-wallpaper').nextSibling); // under the taskbar, ring and cursor

      // Windows and dialogs stack on purpose, pages cross-fade and toasts sit under the subtitles: mark that layering.
      const hasText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      layer.querySelectorAll('.wc-app *, .wc-dlg *, .wc-inst *, .wc-toast *').forEach((el) => {
        if (!hasText(el)) return;
        el.setAttribute('data-layout-allow-overlap', '');
        el.setAttribute('data-layout-allow-occlusion', '');
      });
      layer.querySelectorAll('.wc-app, .wc-dim, .wc-dlg, .wc-inst, .wc-toast').forEach((el) => el.setAttribute('data-layout-allow-occlusion', ''));

      const q = (s) => layer.querySelector(s);
      const r = {
        app: q('.wc-app'), dim: q('.wc-dim'), upd: q('.wc-dlg-upd'), complete: q('.wc-complete'), con: q('.wc-dlg-con'), accept: q('.wc-accept'),
        inst: q('.wc-inst'), fill: q('.wc-bar-fill'), pct: q('.wc-pct'), card: q('.wc-scan-card'),
        dash: q('.wc-pg-dash'), set: q('.wc-pg-settings'),
        nav: { dash: q('.wc-nav-dash'), set: q('.wc-nav-set') }, navBg: { dash: q('.wc-nav-dash .wc-nav-bg'), set: q('.wc-nav-set .wc-nav-bg') },
        flip: q('.wc-tg-flip'), knob: q('.wc-tg-flip i'),
        toast: { on: q('.wc-toast-on'), off: q('.wc-toast-off') },
      };

      // Where the arrow lands, measured from the laid-out UI (before anything moves), in frame pixels.
      const box = desk.getBoundingClientRect();
      const k = box.width / 1920;
      const point = (el, fx = 0.5, fy = 0.5) => {
        const b = el.getBoundingClientRect();
        return [(b.left + b.width * fx - box.left) / k, (b.top + b.height * fy - box.top) / k];
      };
      const P = {
        complete: point(r.complete, 0.45, 0.58), accept: point(r.accept, 0.45, 0.58),
        settings: point(r.nav.set, 0.32, 0.55), toggle: point(r.flip, 0.62, 0.55),
      };
      const stops = stopsFor(P, d.geometry.pinnedCenter);

      return (t) => {
        const T = h.start + t * (h.seconds - FRAME_S);
        apply(T, r);
        d.set({ open: 0, pill: win(T, E.launch + 0.05, 0.45), cursor: K.cursorAt(stops, T, PACE, (s) => s.at) });
      };
    }, slice(compId));
  }

  function captions(compId) {
    K.mount(compId, (h) => {
      const holder = h.$('.wc-caps');
      const pages = CAP.lines.map((L) => {
        const page = document.createElement('div');
        page.className = 'wc-cap-page';
        const p = document.createElement('p');
        p.className = 'wc-cap-text';
        p.setAttribute('data-layout-allow-overlap', '');
        p.setAttribute('data-layout-allow-occlusion', '');
        const spans = L.words.map((w, i) => {
          const s = document.createElement('span');
          s.textContent = w.text;
          p.appendChild(s);
          if (i < L.words.length - 1) p.appendChild(document.createTextNode(' '));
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
      // The product shot: Web Companion's Dashboard with the scanner Enabled, and its notification.
      const shot = h.$('.wc-end-shot');
      shot.innerHTML = '<div class="pc-wallpaper" style="position:absolute;left:0;top:0;width:100%;height:100%;"></div>' + window.WebCompanionUI.spaceHTML();
      shot.setAttribute('data-layout-ignore', '');
      shot.querySelectorAll('.wc-app, .wc-scan-card, .wc-toast-on').forEach((el) => { el.style.opacity = 1; });
      const row = h.$('.wc-end-row');
      const claims = h.$('.wc-end-claims');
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

  window.WebCompanionStory = { E, scene, captions, end };
})();
