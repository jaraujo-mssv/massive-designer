// Cut-out puppets. The scene HTML places each cut-out on a 1856x2304 "world" (the artwork's own size), and a scene's
// render(t) turns and moves the pieces. Everything is a plain function of time, so any frame can be drawn on its own.
window.Puppets = (() => {
  const INK = "#231c45";
  const W = 1920;
  const PUSH = 0.5; // seconds a scene takes to push the last one out
  const TAU = Math.PI * 2;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, p) => a + (b - a) * p;
  /** 0 to 1 while t runs from a to b. */
  const ramp = (t, a, b, ease = (p) => p) => ease(clamp((t - a) / (b - a)));
  const inOut = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
  const out = (p) => 1 - (1 - p) ** 3;
  /** 0 to 1 from time `at`, overshooting and settling like a bit of card on a pin. */
  const boing = (t, at, hz = 2.6, decay = 7) => (t <= at ? 0 : 1 - Math.exp(-decay * (t - at)) * Math.cos(TAU * hz * (t - at)));
  /** The same for text boxes: a small overshoot only, so they never bump the title. */
  const pop = (t, at, hz, decay) => {
    const p = boing(t, at, hz, decay);
    return Math.max(0, p > 1 ? 1 + (p - 1) * 0.35 : p);
  };
  /** A soft drift between -1 and 1. Two sines that never line up, so it doesn't read as a loop. */
  const wiggle = (t, seed, hz = 0.55) => 0.62 * Math.sin(TAU * hz * t + seed) + 0.38 * Math.sin(TAU * hz * 1.73 * t + seed * 2.3);
  /** 0 → 1 → 0 between a and b. */
  const bump = (t, a, b) => Math.sin(Math.PI * clamp((t - a) / (b - a)));

  function scene(id, { duration, pushIn = true, pushOut = true }, build) {
    const root = document.querySelector(`[data-composition-id="${id}"] .stage`);
    const $ = (name) => root.querySelector(`[data-p="${name}"]`);
    root.querySelectorAll("[data-pivot]").forEach((el) => {
      const [x, y] = el.dataset.pivot.split(" ");
      el.style.transformOrigin = `${x}px ${y}px`;
    });

    /** Move a piece by x, y (world pixels) and turn it by r degrees around its pivot. */
    const pose = (name, { x = 0, y = 0, r = 0, sx = 1, sy = 1 }) => {
      $(name).style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    };

    const blur = document.querySelector(`#${id}-smear feGaussianBlur`);
    const slide = (t) => {
      const a = pushIn ? 1 - ramp(t, 0, PUSH, inOut) : 0;
      const b = pushOut ? ramp(t, duration - PUSH, duration, inOut) : 0;
      return W * (a - b);
    };
    /** Push the scene sideways, smeared along the way it travels: a little under a half-open shutter at 30 fps. */
    const push = (t) => {
      const perFrame = Math.abs(slide(t + 1 / 60) - slide(t - 1 / 60));
      const smear = perFrame * 0.13;
      root.style.transform = `translateX(${slide(t).toFixed(2)}px)`;
      blur.setAttribute("stdDeviation", `${smear.toFixed(2)} 0`);
      root.style.filter = smear > 0.6 ? `url(#${id}-smear)` : "none";
    };

    const render = build({ $, pose, root });
    const draw = (t) => {
      push(t);
      render(t);
    };
    const clock = { t: 0 };
    const tl = gsap.timeline({ paused: true });
    draw(0);
    tl.to(clock, { t: duration, duration, ease: "none", onUpdate: () => draw(clock.t) }, 0);
    window.__timelines = window.__timelines || {};
    window.__timelines[id] = tl;
  }

  /** Astra's face, drawn on the empty screen. eyes: two [x, y]. mouth: [x, y]. Returns a setter. */
  function face(svg, { eyes, mouth, happy = false }) {
    const parts = eyes.map(() => FrameKit.svg(happy ? "path" : "ellipse", happy ? { fill: "none", "stroke-width": 11, "stroke-linecap": "round" } : {}, svg));
    const lips = FrameKit.svg("path", { "stroke-width": 6, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
    return ({ blink = 0, look = 0, talk = 0 }) => {
      eyes.forEach(([x, y], i) => {
        if (happy) parts[i].setAttribute("d", `M ${x - 27} ${y + 13} Q ${x} ${y - 29} ${x + 27} ${y + 13}`);
        else FrameKit.attrs(parts[i], { cx: x + look, cy: y, rx: 28, ry: Math.max(4, 33 * (1 - blink)) });
      });
      const [x, y] = mouth;
      const w = happy ? 34 : 22;
      const top = happy ? 7 : 17;
      const low = happy ? 46 + 16 * talk : 17 + 32 * talk;
      const mx = x + look;
      lips.setAttribute("d", `M ${mx - w} ${y} Q ${mx} ${y + top} ${mx + w} ${y} C ${mx + w * 0.82} ${y + low} ${mx - w * 0.82} ${y + low} ${mx - w} ${y} Z`);
    };
  }

  const HEART = "M 0 30 C -44 2 -40 -34 -16 -34 C -6 -34 0 -27 0 -20 C 0 -27 6 -34 16 -34 C 40 -34 44 2 0 30 Z";
  /** Hearts that float up one after another from [x, y]. Returns a setter. */
  function hearts(svg, { from: [x, y], rise = 300, spread = 130, every = 0.42, life = 1.9, start = 0, fill = "#f0455a", count = 8, max = 1.2 }) {
    const els = Array.from({ length: count }, () => FrameKit.svg("path", { d: HEART, fill, stroke: INK, "stroke-width": 5, "stroke-linejoin": "round" }, svg));
    return (t) =>
      els.forEach((el, i) => {
        const p = (t - start - i * every) / life;
        const on = p > 0 && p < 1;
        const side = ((i * 0.618) % 1) * 2 - 1;
        const s = max * (0.65 + 0.35 * ((i * 0.37) % 1)) * clamp(p * 7) * (1 - ramp(p, 0.8, 1));
        el.style.opacity = on ? 1 : 0;
        const px = x + side * spread * (0.35 + 0.65 * clamp(p)) + 16 * Math.sin(p * 7 + i);
        el.setAttribute("transform", `translate(${px.toFixed(1)} ${(y - rise * out(clamp(p))).toFixed(1)}) rotate(${(12 * Math.sin(p * 6 + i * 2)).toFixed(1)}) scale(${Math.max(0, s).toFixed(3)})`);
      });
  }

  /** Short ink strokes that burst out from a point, like a comic clap. Returns a setter. */
  function burst(svg, { at: [x, y], from = -170, to = -10, n = 6, r = 80, len = 46, start }) {
    const els = Array.from({ length: n }, () => FrameKit.svg("line", { stroke: INK, "stroke-width": 9, "stroke-linecap": "round" }, svg));
    return (t) =>
      els.forEach((el, i) => {
        const p = ramp(t, start, start + 0.3);
        const a = ((from + ((to - from) * i) / (n - 1)) * Math.PI) / 180;
        const near = r + 50 * out(p);
        const far = near + len * (1 - p * 0.7);
        FrameKit.attrs(el, { x1: x + near * Math.cos(a), y1: y + near * Math.sin(a), x2: x + far * Math.cos(a), y2: y + far * Math.sin(a) });
        el.style.opacity = p > 0 && p < 1 ? 1 - p ** 3 : 0;
      });
  }

  /** Her line: a comic bubble that pops out of its tail. */
  function speech(svg, spec, at) {
    svg.innerHTML = Comic.bubble(spec);
    svg.style.transformOrigin = `${spec.tail[1]}px ${spec.tail[2]}px`;
    return (t) => {
      const p = pop(t, at, 2.2, 9);
      svg.style.transform = `scale(${p.toFixed(4)}) rotate(${(wiggle(t, 4, 0.4) * 0.5).toFixed(3)}deg)`;
    };
  }

  /** Astra's line: a ChatGPT window that opens out of its antenna, thinks for a moment, then streams the reply. */
  function chat(el, { lines, open, type, done }) {
    const text = el.querySelector(".chat-text");
    const words = [];
    lines.forEach((line, i) => {
      const row = document.createElement("span");
      row.className = "chat-line";
      line.split(" ").forEach((w, j) => {
        if (j) row.append(" ");
        const s = document.createElement("span");
        s.className = "chat-word";
        s.textContent = w;
        s.appendChild(document.createElement("i"));
        row.append(s);
        words.push(s);
      });
      if (i < lines.length - 1) row.append(" ");
      text.append(row);
    });
    const dot = el.querySelector(".chat-dot");
    const render = (t) => {
      const p = pop(t, open, 1.9, 10);
      el.style.transform = `scale(${p.toFixed(4)})`;
      const shown = t < type ? 0 : Math.min(words.length, 1 + Math.floor(ramp(t, type, done) * (words.length - 1) + 1e-6));
      words.forEach((w, i) => {
        w.style.opacity = i < shown ? 1 : 0;
        w.lastChild.style.opacity = i === shown - 1 && t < done + 0.25 ? 1 : 0;
      });
      dot.style.opacity = shown ? 0 : 1;
      dot.style.transform = `scale(${(0.85 + 0.2 * Math.sin(TAU * 2.2 * t)).toFixed(3)})`;
    };
    /** How far Astra's mouth is open at t. */
    render.talk = (t) => (t > type && t < done + 0.1 ? 0.5 + 0.5 * Math.sin(TAU * 5 * (t - type)) : 0);
    return render;
  }

  return { scene, face, hearts, burst, speech, chat, wiggle, boing, bump, ramp, lerp, clamp, out, inOut, INK };
})();
