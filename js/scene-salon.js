// The studio on the first screen of the salon page: a closed eye with a thin brow and short lashes. A bar of
// light runs over it, and behind the bar the brow and the lashes are full. The status line switches by itself.
// Same light and timing as scene.js (the car), but dark cherry hairs on a rose wall and a white bar.
// Drawn on one canvas, no images and no libraries.
(() => {
  const canvas = document.querySelector("[data-scene]");
  const bay = document.querySelector("[data-bay]");
  if (!canvas || !bay) return;
  const ctx = canvas.getContext("2d");
  const hero = canvas.parentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const steps = [...document.querySelectorAll("[data-run] li")];

  // ---------- The eye, 1000 units wide, 440 high, inner corner on the left ----------
  const BW = 1000, BH = 440;
  const BROW = [[172, 152], [318, 66], [610, 18], [902, 122]];
  const LID = [[196, 244], [330, 336], [662, 352], [826, 236]];
  const CREASE = [[214, 214], [360, 146], [676, 140], [850, 206]];
  const at = (c, t) => { const u = 1 - t; return [0, 1].map((i) => u * u * u * c[0][i] + 3 * u * u * t * c[1][i] + 3 * u * t * t * c[2][i] + t * t * t * c[3][i]); };
  const angleAt = (c, t) => { const a = at(c, Math.max(0, t - 0.01)), b = at(c, Math.min(1, t + 0.01)); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const line = (c) => new Path2D(`M${c[0]}C${c[1]} ${c[2]} ${c[3]}`);
  const browLine = line(BROW), lidLine = line(LID), creaseLine = line(CREASE);
  const browWidth = (t) => 27 * Math.min(1, 0.62 + t * 4) * (t < 0.5 ? 1 : 1 - 0.9 * Math.pow((t - 0.5) / 0.5, 1.25));

  // The same "random" hairs on every visit and after every resize.
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const mix = (a, b, t) => a + (b - a) * t;

  // ---------- Layout ----------
  let W = 0, H = 0, dpr = 1, s = 1, ground = 0, left = 0, top = 0;
  const before = document.createElement("canvas"), after = document.createElement("canvas");
  let size = "";
  const resize = () => {
    const h = hero.getBoundingClientRect();
    const b = bay.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2.5);
    W = h.width; H = h.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    s = Math.min((b.width * 0.97) / BW, (b.height - 34) / BH);
    ground = b.bottom - h.top - 14;
    left = Math.round((b.left - h.left + (b.width - BW * s) / 2) * dpr) / dpr;
    top = Math.round((b.top - h.top + (b.height - 20 - BH * s) / 2) * dpr) / dpr;
    hero.style.setProperty("--line", `${Math.round(ground)}px`);
    const rx = Math.max(W * 0.55, 300);
    canvas.style.background = `radial-gradient(${rx}px ${rx * 0.62}px at 50% ${top + BH * s * 0.55}px, rgba(255,255,255,.8), rgba(255,255,255,.3) 50%, rgba(255,255,255,0)) 0 0 / 100% ${ground}px no-repeat`;
    if (size !== `${s}/${dpr}`) { size = `${s}/${dpr}`; paint(before, false); paint(after, true); }
  };

  // ---------- The two pictures: before and after. Painted once per size, a frame only shows them. ----------
  const soft = (pen, path, style, max, n, a) => { pen.strokeStyle = style; for (let i = 0; i < n; i++) { pen.globalAlpha = a; pen.lineWidth = max * Math.pow(1 - i / n, 1.5) + 2; pen.stroke(path); } pen.globalAlpha = 1; };
  // One tapered hair from (x, y): leaves at angle a, bends by "bend" and ends in a point.
  const hair = (pen, x, y, a, len, bend, width, color) => {
    const cx = x + Math.cos(a) * len * 0.55, cy = y + Math.sin(a) * len * 0.55;
    const ex = cx + Math.cos(a + bend) * len * 0.5, ey = cy + Math.sin(a + bend) * len * 0.5;
    const nx = (-Math.sin(a) * width) / 2, ny = (Math.cos(a) * width) / 2;
    pen.fillStyle = color;
    pen.beginPath(); pen.moveTo(x + nx, y + ny); pen.quadraticCurveTo(cx + nx * 0.8, cy + ny * 0.8, ex, ey); pen.quadraticCurveTo(cx - nx * 0.8, cy - ny * 0.8, x - nx, y - ny); pen.fill();
  };
  const browHairs = (pen, full) => {
    const n = full ? 760 : 120;
    for (let i = 0; i < n; i++) {
      const t = full ? Math.pow(rnd(), 0.92) : rnd(), v = rnd() * 2 - 1;
      if (!full && ((t > 0.3 && t < 0.4) || t > 0.84) && rnd() > 0.25) continue; // gaps and a missing tail
      const [bx, by] = at(BROW, t), a = angleAt(BROW, t), w = browWidth(t) * (full ? 1 : 1.15);
      const x = bx - Math.sin(a) * v * w, y = by + Math.cos(a) * v * w;
      // lower hairs grow up and out, upper hairs lie down, the first ones stand up
      const front = Math.max(0, 1 - t / 0.16);
      const dir = a + mix(0.16, -0.5, (v + 1) / 2) * (1 - t * 0.6) - front * 0.8 + (rnd() - 0.5) * (full ? 0.12 : 0.9);
      const len = mix(44, 30, t) * (0.8 + rnd() * 0.4) * (full ? 1 : 0.7);
      const light = full ? 0.4 + rnd() * 0.5 : 0.25 + rnd() * 0.3;
      hair(pen, x, y, dir, len, full ? 0.28 : (rnd() - 0.3) * 0.7, full ? 2.3 : 2.5, full ? `rgba(66,14,34,${light})` : `rgba(150,96,112,${light})`);
    }
    if (!full) for (let i = 0; i < 26; i++) { // strays outside the shape
      const t = 0.2 + rnd() * 0.75, up = rnd() > 0.65 ? -1 : 1;
      const [bx, by] = at(BROW, t);
      hair(pen, bx, by + up * (36 + rnd() * 24), angleAt(BROW, t) + (rnd() - 0.5), 20 + rnd() * 14, 0.4, 2.2, `rgba(150,96,112,${0.22 + rnd() * 0.2})`);
    }
  };
  const lashes = (pen, full) => {
    const n = full ? 150 : 44;
    for (let i = 0; i < n; i++) {
      const t = Math.min(0.985, Math.max(0.03, (i + 0.5) / n + (rnd() - 0.5) * 0.014));
      const [x, y] = at(LID, t);
      const reach = Math.sin(Math.PI * Math.pow(mix(0.1, 0.93, t), 1.35));
      const len = (full ? 34 + 74 * reach : 16 + 24 * reach) * (0.84 + rnd() * 0.28);
      const a = mix(2.2, 0.55, t) + (rnd() - 0.5) * (full ? 0.15 : 0.5);
      const turn = Math.min(1, Math.max(0, (t - 0.08) / 0.4));
      const flick = mix(0.45, -0.5 - 0.35 * t, turn * turn * (3 - 2 * turn)); // the tips curl up, most of all at the outer corner
      hair(pen, x, y, a, len, full ? flick : flick * 0.3, full ? 4.6 : 3, full ? `rgba(52,10,28,${0.72 + rnd() * 0.28})` : `rgba(150,96,112,${0.35 + rnd() * 0.3})`);
    }
  };
  const paint = (picture, full) => {
    seed = full ? 7 : 21;
    const k = s * dpr, pen = picture.getContext("2d");
    picture.width = Math.ceil(BW * k); picture.height = Math.ceil(BH * k);
    pen.scale(k, k); pen.lineCap = "round"; pen.lineJoin = "round";
    // the lid: a soft dome, light from above
    const dome = (x, y, rx, ry, a, rgb) => { pen.save(); pen.translate(x, y); pen.scale(1, ry / rx); const g = pen.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.55, `rgba(${rgb},${a * 0.4})`); g.addColorStop(1, `rgba(${rgb},0)`); pen.fillStyle = g; pen.fillRect(-rx, -rx, rx * 2, rx * 2); pen.restore(); };
    dome(520, 196, 350, 62, full ? 0.34 : 0.2, "196,92,124");
    dome(530, 262, 280, 66, full ? 0.9 : 0.5, "255,255,255");
    dome(690, 138, 230, 34, full ? 0.75 : 0.35, "255,255,255");
    const fadeLine = (a, rgb = "140,40,74") => { const g = pen.createLinearGradient(200, 0, 860, 0); g.addColorStop(0, `rgba(${rgb},0)`); g.addColorStop(0.3, `rgba(${rgb},${a})`); g.addColorStop(0.75, `rgba(${rgb},${a * 0.8})`); g.addColorStop(1, `rgba(${rgb},0)`); return g; };
    soft(pen, creaseLine, fadeLine(1, "186,78,110"), 30, 10, full ? 0.03 : 0.014);
    pen.strokeStyle = fadeLine(full ? 0.5 : 0.22); pen.lineWidth = 1.8; pen.stroke(creaseLine);
    // powder under the hairs, then the hairs
    if (full) {
      pen.save();
      for (let i = 0; i < 70; i++) { const t = i / 69; const [x, y] = at(BROW, t); const r = browWidth(t) * 1.25 + 5; const g = pen.createRadialGradient(x, y, 0, x, y, r); const a = mix(0.05, 0.17, Math.min(1, t * 1.6)); g.addColorStop(0, `rgba(92,24,48,${a})`); g.addColorStop(1, "rgba(92,24,48,0)"); pen.fillStyle = g; pen.fillRect(x - r, y - r, r * 2, r * 2); }
      pen.restore();
    }
    browHairs(pen, full);
    soft(pen, lidLine, "rgb(150,50,84)", full ? 22 : 10, 8, full ? 0.03 : 0.015);
    lashes(pen, full);
    pen.strokeStyle = full ? "rgba(46,8,24,.96)" : "rgba(150,96,112,.6)"; pen.lineWidth = full ? 5 : 2.6; pen.stroke(lidLine);
  };

  // ---------- State ----------
  const state = { wipe: 1060, bar: 0, show: 0, glint: -1 };
  const bits = [];
  let dragging = false, start = 0;
  const inOut = (p) => { p = Math.min(1, Math.max(0, p)); return p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p); };
  const setStep = (n) => steps.forEach((li, i) => { li.classList.toggle("on", i < n); li.classList.toggle("now", i === n - 1); });
  const spray = (x, n) => {
    const t = Math.min(1, Math.max(0, (x - 180) / 700));
    for (let i = 0; i < n; i++) {
      const [bx, by] = at(Math.random() > 0.5 ? BROW : LID, t);
      bits.push({ x: bx, y: by + (Math.random() - 0.5) * 70, vx: 50 + Math.random() * 380, vy: -60 - Math.random() * 260, life: 1, size: 3 + Math.random() * 5 });
    }
    if (bits.length > 260) bits.splice(0, bits.length - 260);
  };

  // ---------- One frame ----------
  // Lines of light that bend around the brow and the lashes, like the air over the car.
  const bump = (x) => Math.exp(-(((x - 540) / 330) ** 2));
  const drawLines = (time) => {
    const gap = Math.max(27, 19 / s);
    const rows = [...Array.from({ length: 7 }, (_, k) => [k, -1]), ...Array.from({ length: 3 }, (_, k) => [k, 1])];
    rows.forEach(([k, side]) => {
      const push = Math.exp(-k * 0.16), fade = side < 0 ? 1 - k / 8 : 0.8 - k / 4;
      const y = (px) => { const b = bump((px - left) / s); return top + (side < 0 ? 128 - k * gap - b * 118 * push : 318 + k * gap + b * 104 * push) * s; };
      if (side > 0 && y(0) > ground - 4) return;
      ctx.beginPath();
      for (let px = -8; px <= W + 8; px += 7) px < 0 ? ctx.moveTo(px, y(px)) : ctx.lineTo(px, Math.min(ground, y(px)));
      ctx.lineWidth = 1; ctx.strokeStyle = `rgba(160,60,94,${0.13 * fade})`; ctx.stroke();
      const len = W * 0.5;
      const pos = W + len - ((time * 0.045 * (1 + ((k * 3) % 5) * 0.16) + (k + (side > 0 ? 4 : 0)) * 0.377 * W) % (W + len * 2));
      const g = ctx.createLinearGradient(pos, 0, pos + len, 0);
      g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.18, `rgba(255,255,255,${0.95 * fade})`); g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.lineWidth = 1.4; ctx.strokeStyle = g; ctx.stroke();
    });
  };
  const show = (picture, from, to) => {
    if (to <= from) return;
    ctx.save(); ctx.beginPath(); ctx.rect(left + from * s, 0, (to - from) * s, H); ctx.clip();
    ctx.drawImage(picture, left, top, picture.width / dpr, picture.height / dpr); ctx.restore();
  };
  const drawTrace = () => {
    if (state.bar < 0.02) return;
    for (let x = Math.ceil(Math.max(170, state.wipe) / 11) * 11; x < Math.min(900, state.wipe + 260); x += 11) {
      const t = (x - 170) / 730, a = state.bar * (1 - (x - state.wipe) / 260);
      const y0 = at(BROW, t)[1] - 30, y1 = at(LID, t)[1] + 60 * Math.sin(Math.PI * t);
      ctx.fillStyle = `rgba(140,29,67,${(a * 0.5).toFixed(3)})`;
      for (let y = Math.ceil(y0 / 11) * 11; y < y1; y += 11) ctx.fillRect(left + x * s, top + y * s, 2.6 * s, 2.6 * s);
    }
  };
  const drawGlint = () => {
    ctx.save(); ctx.translate(left, top); ctx.scale(s, s);
    ctx.beginPath(); ctx.rect(Math.max(0, state.wipe), 0, BW, BH); ctx.clip();
    const x = 520 + state.glint * 420;
    const g = ctx.createLinearGradient(x - 200, 0, x + 200, 0);
    g.addColorStop(0, "rgba(255,214,225,0)"); g.addColorStop(0.5, "rgba(255,214,225,.8)"); g.addColorStop(1, "rgba(255,214,225,0)");
    ctx.strokeStyle = g; ctx.lineCap = "round"; ctx.lineWidth = 2; ctx.stroke(lidLine);
    ctx.restore();
  };
  const drawBar = () => {
    if (state.bar < 0.01) return;
    const x = left + state.wipe * s, wide = Math.max(70, 190 * s);
    ctx.save(); ctx.globalAlpha = state.bar;
    let g = ctx.createLinearGradient(x - wide, 0, x + wide, 0);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.5, "rgba(255,255,255,.72)"); g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - wide, 0, wide * 2, ground);
    g = ctx.createRadialGradient(x, ground, 0, x, ground, wide * 1.5);
    g.addColorStop(0, "rgba(244,170,190,.6)"); g.addColorStop(1, "rgba(244,170,190,0)");
    ctx.save(); ctx.translate(0, ground); ctx.scale(1, 0.2); ctx.translate(0, -ground); ctx.fillStyle = g; ctx.fillRect(x - wide * 1.5, ground - wide * 1.5, wide * 3, wide * 3); ctx.restore();
    g = ctx.createLinearGradient(0, 0, 0, ground);
    g.addColorStop(0, "rgba(140,29,67,0)"); g.addColorStop(0.35, "rgba(140,29,67,.55)"); g.addColorStop(1, "rgba(140,29,67,.9)");
    ctx.fillStyle = g; ctx.fillRect(x - 1, 0, 2, ground);
    ctx.restore();
  };
  const drawBits = (dt) => {
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt * 1.15; if (b.life <= 0) { bits.splice(i, 1); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 320 * dt;
      ctx.fillStyle = `rgba(140,29,67,${b.life * 0.8})`;
      const d = b.size * s * (0.6 + 0.4 * b.life) + 0.6;
      ctx.fillRect(left + b.x * s, top + b.y * s, d, d);
    }
  };

  // ---------- Timeline: same beats as the car ----------
  const WASH = 1.2, LEN = calm ? 2.6 : 1.9;
  let last = 0, running = false, resting = false, raf = 0, barTarget = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    if (!start) { start = now; last = now; }
    if (resting && now - last < 30) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;
    state.show = Math.min(1, t / 0.7);
    state.glint = Math.sin(t * 0.45 + 2.4);
    if (!dragging) {
      const w = (t - WASH) / LEN, old = state.wipe;
      if (w <= 0) state.wipe = 1060;
      else if (w < 1) state.wipe = Math.min(old, 1060 - 1100 * inOut(w));
      else if (state.wipe > -40) state.wipe = Math.max(-40, state.wipe - dt * 900);
      barTarget = w > 0 && state.wipe > -38 ? 1 : 0;
      if (barTarget && state.wipe < 900 && state.wipe > 170) spray(state.wipe, Math.ceil((old - state.wipe) / 7));
      const done = t - WASH - LEN;
      setStep(t < 0.3 ? 0 : w <= 0 ? 1 : done < 0.15 ? 2 : done < 1.1 ? 3 : 4);
    }
    state.bar += (barTarget - state.bar) * Math.min(1, dt * 10);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawLines(now);
    ctx.globalAlpha = state.show;
    show(before, 0, Math.min(BW, state.wipe)); show(after, Math.max(0, state.wipe), BW);
    ctx.globalAlpha = 1;
    drawTrace(); drawGlint(); drawBar(); drawBits(dt);
    resting = !dragging && !bits.length && state.bar < 0.01 && t > WASH + LEN + 1.6;
  };
  const run = (on) => { if (on === running) return; running = on; if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf); };

  // Drag across the eye to move the light by hand.
  const drag = (e) => {
    const x = Math.max(-40, Math.min(1060, (e.clientX - canvas.getBoundingClientRect().left - left) / s));
    if (x < 900 && x > 170 && Math.abs(x - state.wipe) > 2) spray(x, Math.min(8, Math.ceil(Math.abs(x - state.wipe) / 10)));
    state.wipe = x; barTarget = 1; resting = false;
  };
  bay.addEventListener("pointerdown", (e) => { if (!start || (performance.now() - start) / 1000 < WASH + LEN) return; dragging = true; bay.setPointerCapture(e.pointerId); drag(e); });
  bay.addEventListener("pointermove", (e) => { if (dragging) drag(e); });
  ["pointerup", "pointercancel"].forEach((n) => bay.addEventListener(n, () => { dragging = false; }));

  resize();
  addEventListener("resize", resize);
  if (document.fonts) document.fonts.ready.then(resize);
  new IntersectionObserver(([e]) => run(e.isIntersecting)).observe(hero);
})();
