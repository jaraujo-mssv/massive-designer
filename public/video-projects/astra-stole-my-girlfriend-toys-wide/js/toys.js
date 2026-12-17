// Stop motion with cut-out toy photos. The scene HTML places each piece on a 1856x2304 "world" (the photos' own size),
// and a scene's toys(t) poses them. The toys run on twos: at 24 fps every pose is held for two frames, so their clock
// only ever shows twelfths of a second. Scene pushes, captions and the chat window run on the smooth clock. Everything
// is a plain function of time, so any frame can be drawn on its own.
window.Toys = (() => {
  const PUSH = 0.5; // seconds a scene takes to push the last one out
  const RATE = 12; // toy poses a second
  const TAU = Math.PI * 2;

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  /** 0 to 1 while t runs from a to b. */
  const ramp = (t, a, b, ease = (p) => p) => ease(clamp((t - a) / (b - a)));
  const inOut = (p) => (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2);
  /** Which pose the toys hold at t. */
  const pose12 = (t) => Math.floor(t * RATE + 1e-3);
  /** The value for the pose at t: `list` starts at time `at`, one entry per pose, and its last entry holds. */
  const seq = (t, at, list, before = 0) => {
    const i = pose12(t) - Math.round(at * RATE);
    return i < 0 ? before : list[Math.min(i, list.length - 1)];
  };
  /** The same, but back to nothing once the list runs out. */
  const beat = (t, at, list) => seq(t, at, [...list, 0]);
  /** -1 to 1, the same every time for the same k and seed. */
  const noise = (k, seed) => {
    const s = Math.sin(k * 127.1 + seed * 311.7) * 43758.5453;
    return (s - Math.floor(s)) * 2 - 1;
  };
  /** How far a toy has been nudged by whoever is moving it. It shifts every `every` poses and stays put in between. */
  const nudge = (t, seed, every = 3) => {
    const k = Math.floor((pose12(t) + seed) / every);
    return { x: 2.2 * noise(k, seed), y: 0.8 * noise(k, seed + 7), r: 0.38 * noise(k, seed + 13) };
  };

  /** One hop in five poses: up, top, top, down, landed. Use with beat(). */
  const HOP = [-26, -44, -36, -10];

  function scene(id, { duration, pushIn = true, pushOut = true }, build) {
    const root = document.querySelector(`[data-composition-id="${id}"] .stage`);
    const W = Number(document.querySelector(`[data-composition-id="${id}"][data-width]`).dataset.width);
    const $ = (name) => root.querySelector(`[data-p="${name}"]`);
    root.querySelectorAll("[data-pivot]").forEach((el) => {
      const [x, y] = el.dataset.pivot.split(" ");
      el.style.transformOrigin = `${x}px ${y}px`;
    });

    /** Move a piece by x, y (world pixels) and turn it by r degrees around its pivot. */
    const pose = (name, { x = 0, y = 0, r = 0, sx = 1, sy = 1 }) => {
      $(name).style.transform = `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(3)}deg) scale(${sx.toFixed(4)}, ${sy.toFixed(4)})`;
    };
    /** A whole toy: its pose plus its nudge, and its contact shadow, which stays on the floor and thins as it lifts. */
    const toy = (t, name, seed, { x = 0, y = 0, r = 0 } = {}, every) => {
      const n = nudge(t, seed, every);
      pose(name, { x: x + n.x, y: y + n.y, r: r + n.r });
      const foot = $(`${name}-foot`);
      if (!foot) return;
      const lift = clamp(-y / 60);
      foot.style.transform = `translate(${(x + n.x + 5 * r).toFixed(2)}px, 0) scale(${(1 - 0.12 * lift).toFixed(3)})`;
      foot.style.opacity = (1 - 0.45 * lift).toFixed(3);
    };

    const blur = document.querySelector(`#${id}-smear feGaussianBlur`);
    const light = $("light");
    const slide = (t) => {
      const a = pushIn ? 1 - ramp(t, 0, PUSH, inOut) : 0;
      const b = pushOut ? ramp(t, duration - PUSH, duration, inOut) : 0;
      return W * (a - b);
    };
    /** Push the scene sideways, smeared along the way it travels: a little under a half-open shutter. */
    const push = (t) => {
      const perFrame = Math.abs(slide(t + 1 / 60) - slide(t - 1 / 60));
      const smear = perFrame * (W > 1500 ? 0.13 : 0.18);
      root.style.transform = `translateX(${slide(t).toFixed(2)}px)`;
      blur.setAttribute("stdDeviation", `${smear.toFixed(2)} 0`);
      root.style.filter = smear > 0.6 ? `url(#${id}-smear)` : "none";
    };

    const { toys, smooth } = build({ $, pose, toy, root });
    let held = null;
    const draw = (t) => {
      push(t);
      const k = pose12(t);
      if (k !== held) {
        held = k;
        toys(k / RATE);
        light.style.opacity = (0.018 + 0.018 * noise(k, 91)).toFixed(4); // the lamp flickers a touch from pose to pose
      }
      if (smooth) smooth(t);
    };
    const clock = { t: 0 };
    const tl = gsap.timeline({ paused: true });
    draw(0);
    tl.to(clock, { t: duration, duration, ease: "none", onUpdate: () => draw(clock.t) }, 0);
    window.__timelines = window.__timelines || {};
    window.__timelines[id] = tl;
  }

  /** Astra's face, lit up on the empty screen. eyes: two [x, y, rx, ry]. mouth: [x, y, half width, depth]. Returns a setter. */
  function face(svg, { eyes, mouth, happy = false, line = 13 }) {
    const open = { stroke: "none" };
    const drawn = { fill: "none", "stroke-width": line, "stroke-linecap": "round", "stroke-linejoin": "round" };
    const lids = eyes.map(() => FrameKit.svg("path", drawn, svg));
    const eye = eyes.map(() => FrameKit.svg("ellipse", open, svg));
    const lips = FrameKit.svg("path", drawn, svg);
    const tongue = FrameKit.svg("path", open, svg);
    return ({ blink = false, talk = 0, look = 0 }) => {
      eyes.forEach(([x, y, rx, ry], i) => {
        eye[i].style.opacity = happy || blink ? 0 : 1;
        lids[i].style.opacity = happy || blink ? 1 : 0;
        FrameKit.attrs(eye[i], { cx: x + look, cy: y, rx, ry });
        lids[i].setAttribute("d", happy ? `M ${x - rx} ${y + 17} Q ${x - rx} ${y - 17} ${x} ${y - 17} Q ${x + rx} ${y - 17} ${x + rx} ${y + 17}` : `M ${x - rx + look} ${y} L ${x + rx + look} ${y}`);
      });
      const [x, y, w, d] = mouth;
      const mx = x + look;
      lips.setAttribute("d", `M ${mx - w} ${y} Q ${mx} ${y + 2 * d} ${mx + w} ${y}`);
      tongue.setAttribute("d", `M ${mx - w} ${y - 3} L ${mx + w} ${y - 3} Q ${mx + w} ${y + d + 30 * talk} ${mx} ${y + d + 30 * talk} Q ${mx - w} ${y + d + 30 * talk} ${mx - w} ${y - 3} Z`);
      tongue.style.opacity = talk ? 1 : 0;
      lips.style.opacity = talk ? 0 : 1;
    };
  }

  /** Felt hearts on invisible thread: each jumps into place, climbs a notch per pose and is gone. Returns a setter. */
  function hearts(el, { from: [x, y], rise = 300, spread = 120, every = 5, life = 20, start, count = 7, size = 92 }) {
    const els = Array.from({ length: count }, (_, i) => {
      const img = document.createElement("img");
      img.src = `assets/toys/heart-${(i % 4) + 1}.webp`;
      img.alt = "";
      img.style.width = `${size}px`;
      el.append(img);
      return img;
    });
    return (t) =>
      els.forEach((img, i) => {
        const k = pose12(t) - Math.round(start * RATE) - i * every;
        const p = k / life;
        const side = ((i * 0.618) % 1) * 2 - 1;
        const px = x + side * spread * (0.4 + 0.6 * clamp(p)) + 7 * noise(k, i + 40);
        const py = y - rise * (1 - (1 - clamp(p)) ** 1.7) + 5 * noise(k, i + 60);
        img.style.opacity = k >= 0 && k < life ? 1 : 0;
        img.style.transform = `translate(${(px - size / 2).toFixed(1)}px, ${(py - size / 2).toFixed(1)}px) rotate(${(13 * noise(Math.floor(k / 2), i + 80)).toFixed(1)}deg) scale(${k <= 0 || k === life - 1 ? 0.62 : 0.86 + 0.28 * ((i * 0.37) % 1)})`;
      });
  }

  /** Her line, as a meme caption: white with a black outline, there from one frame to the next. */
  function caption(svg, { at, x, y, lines, size = 54 }) {
    svg.innerHTML = lines.map((line, i) => `<text x="${x}" y="${y + i * size * 1.16}" style="font-size:${size}px;stroke-width:${size * 0.23}px">${line}</text>`).join("");
    return (t) => {
      svg.style.opacity = t + 1e-3 >= at ? 1 : 0;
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
    /** Opens with a small overshoot only, so it never bumps the title. */
    const pop = (t) => {
      const p = t <= open ? 0 : 1 - Math.exp(-10 * (t - open)) * Math.cos(TAU * 1.9 * (t - open));
      return Math.max(0, p > 1 ? 1 + (p - 1) * 0.35 : p);
    };
    const render = (t) => {
      el.style.transform = `scale(${pop(t).toFixed(4)})`;
      const shown = t < type ? 0 : Math.min(words.length, 1 + Math.floor(ramp(t, type, done) * (words.length - 1) + 1e-6));
      words.forEach((w, i) => {
        w.style.opacity = i < shown ? 1 : 0;
        w.lastChild.style.opacity = i === shown - 1 && t < done + 0.25 ? 1 : 0;
      });
      dot.style.opacity = shown ? 0 : 1;
      dot.style.transform = `scale(${(0.85 + 0.2 * Math.sin(TAU * 2.2 * t)).toFixed(3)})`;
    };
    /** How far Astra's mouth is open in the pose at t: a new mouth every pose while it types. */
    render.talk = (t) => (t >= type && t < done + 0.1 ? [0.9, 0, 0.5, 1, 0.3][pose12(t) % 5] : 0);
    return render;
  }

  return { scene, face, hearts, caption, chat, seq, beat, nudge, noise, ramp, clamp, pose12, HOP };
})();
