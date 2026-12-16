// The studio on the first screen: a dusty car drives in, a bar of light runs over it, the dirt flies off
// as pixels and the car is clean. The status line below the car switches by itself at the same time.
// Everything is drawn on one canvas, no images and no libraries.
(() => {
  const canvas = document.querySelector("[data-scene]");
  const bay = document.querySelector("[data-bay]");
  if (!canvas || !bay) return;
  const ctx = canvas.getContext("2d");
  const hero = canvas.parentElement;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const steps = [...document.querySelectorAll("[data-run] li")];

  // ---------- The car, side view, nose to the right. 1000 units long, the ground is y = 300. ----------
  const TOP = [[9, 204], [8, 178, 12, 150, 24, 129], [64, 125, 108, 115, 152, 101], [222, 76, 288, 42, 378, 37], [440, 33, 500, 37, 550, 52], [602, 69, 642, 96, 690, 119], [772, 119, 872, 131, 938, 159], [968, 172, 987, 188, 992, 206]];
  const curve = (pts) => `M${pts[0].join(" ")}` + pts.slice(1).map((c) => `C${c.join(" ")}`).join("");
  const R = 77; // wheel radius
  const topPath = new Path2D(curve(TOP));
  const body = new Path2D(`${curve(TOP)}C997 228 994 250 978 262L888 268A88 88 0 1 0 728 268L277 271A88 88 0 1 0 117 268L40 262C18 254 9 232 9 204Z`);
  const glass = new Path2D("M268 107C306 78 352 57 404 53C452 49 500 53 540 65C582 78 620 99 652 120C540 126 384 125 268 107Z");
  const shoulder = new Path2D("M28 152C96 128 226 122 322 140C440 160 560 158 690 148C802 142 900 156 962 181");
  const sill = new Path2D("M290 246C400 226 600 214 722 224");
  const skirt = new Path2D("M277 271L728 268L731 256C600 258 420 259 275 259Z");
  const seams = new Path2D("M404 125C392 160 396 226 420 262M672 124C690 160 684 214 662 250M700 119C706 130 706 140 702 148");
  const handles = new Path2D("M424 168L458 168");
  const head = new Path2D("M884 161C916 162 950 172 974 193C944 190 910 181 884 161Z");
  const led = new Path2D("M886 162C916 165 948 174 972 192");
  const intake = new Path2D("M940 226L990 220C992 232 988 244 980 250L948 250Z");
  const tail = new Path2D("M17 151C38 144 62 140 88 138");
  const wheels = [197, 808];

  // Height of the roof line for every x, used by the air flow and the particles.
  const roof = new Float32Array(1001).fill(264);
  for (let i = 1; i < TOP.length; i++) {
    const [x0, y0] = TOP[i - 1].slice(-2);
    const [x1, y1, x2, y2, x3, y3] = TOP[i];
    for (let t = 0; t <= 1; t += 0.002) {
      const u = 1 - t;
      const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3;
      const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3;
      roof[Math.max(0, Math.min(1000, Math.round(x)))] = y;
    }
  }
  for (let x = 0; x < 25; x++) roof[x] = 129; // the tail is cut off short
  for (let x = 1; x <= 1000; x++) if (roof[x] === 264 && x < 985) roof[x] = roof[x - 1];
  // Smoothed lift: how far the air is pushed up at x (it starts before the nose and ends behind the tail).
  const LIFT0 = -1000;
  const raw = (x) => (x < 0 ? 135 * Math.exp(-((x / 250) ** 2)) : x > 975 ? (264 - roof[975]) * Math.exp(-(((x - 975) / 130) ** 2)) : 264 - roof[x]);
  const lifts = new Float32Array(2601);
  const raws = Float32Array.from({ length: 2701 }, (_, i) => raw(i + LIFT0 - 50));
  for (let i = 0; i < lifts.length; i++) { let sum = 0; for (let d = 0; d <= 100; d += 5) sum += raws[i + d]; lifts[i] = sum / 21; }
  const lift = (x) => lifts[Math.max(0, Math.min(2600, Math.round(x - LIFT0)))];

  // Dust texture, made once.
  const dust = document.createElement("canvas");
  dust.width = 1000; dust.height = 300;
  {
    const d = dust.getContext("2d");
    const g = d.createLinearGradient(0, 0, 0, 290);
    g.addColorStop(0, "rgba(104,102,98,.55)"); g.addColorStop(0.5, "rgba(98,94,88,.74)"); g.addColorStop(1, "rgba(84,76,66,.97)");
    d.fillStyle = g; d.fillRect(0, 0, 1000, 300);
    for (let i = 0; i < 7000; i++) {
      const y = 300 * Math.pow(Math.random(), 0.55);
      const size = 1 + Math.random() * 2.2;
      d.fillStyle = Math.random() > 0.5 ? `rgba(160,152,140,${Math.random() * 0.28})` : `rgba(30,27,24,${Math.random() * 0.32})`;
      d.fillRect(Math.random() * 1000, y, size, size);
    }
    // splashes: short strokes fanning out backwards from both wheels
    [197, 808].forEach((cx) => {
      for (let i = 0; i < 420; i++) {
        const a = Math.PI * (0.82 + Math.random() * 0.62);
        const r = 88 + Math.pow(Math.random(), 2.2) * 190;
        const x = cx + Math.cos(a) * r, y = 224 + Math.sin(a) * r * 0.62;
        d.strokeStyle = `rgba(${Math.random() > 0.4 ? "58,50,42" : "136,124,108"},${0.15 + Math.random() * 0.5})`;
        d.lineWidth = 1 + Math.random() * 3.5; d.lineCap = "round";
        d.beginPath(); d.moveTo(x, y); d.lineTo(x + Math.cos(a) * (4 + Math.random() * 16), y + Math.sin(a) * 7); d.stroke();
      }
    });
  }

  // ---------- Layout ----------
  let W = 0, H = 0, dpr = 1, s = 1, ground = 0, parkX = 0;
  const resize = () => {
    const h = hero.getBoundingClientRect();
    const b = bay.getBoundingClientRect();
    dpr = Math.min(devicePixelRatio || 1, 2.5);
    W = h.width; H = h.height;
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    s = Math.min(b.width * 0.985, (b.height - 20) / 0.36) / 1000;
    parkX = b.left - h.left + (b.width - 1000 * s) / 2;
    ground = b.bottom - h.top - Math.max(16, 60 * s);
    hero.style.setProperty("--line", `${Math.round(ground - 10 * s)}px`);
    const rx = Math.max(W * 0.55, 300);
    canvas.style.background = `radial-gradient(${rx}px ${rx * 0.62}px at 50% ${ground}px, rgba(58,98,226,.55), rgba(36,66,170,.22) 50%, rgba(20,40,110,0)) 0 0 / 100% ${ground}px no-repeat`;
  };

  // ---------- State ----------
  const state = { x: calm ? 0 : -1500, wipe: 1060, bar: 0, speed: 0, lights: 0, angle: 0, shine: 0 };
  const bits = [];
  let dragging = false;
  let start = 0;
  const ease = (p) => 1 - Math.pow(1 - Math.min(1, Math.max(0, p)), 3);
  const inOut = (p) => { p = Math.min(1, Math.max(0, p)); return p < 0.5 ? 2 * p * p : 1 - 2 * (1 - p) * (1 - p); };
  const setStep = (n) => steps.forEach((li, i) => { li.classList.toggle("on", i < n); li.classList.toggle("now", i === n - 1); });

  const spray = (x, n) => {
    for (let i = 0; i < n; i++) {
      const top = roof[Math.max(8, Math.min(985, Math.round(x)))];
      bits.push({ x, y: top + Math.random() * (262 - top), vx: 60 + Math.random() * 420, vy: -60 - Math.random() * 300, life: 1, size: 3 + Math.random() * 6, blue: Math.random() > 0.45 });
    }
    if (bits.length > 320) bits.splice(0, bits.length - 320);
  };

  // ---------- Drawing ----------
  // The car is painted into two pictures of its own, so a frame only has to show them:
  // "shell" = body and reflections (many soft layers, painted once per size), "car" = shell + wheels, lamps and dirt.
  const X0 = -20, Y0 = 20, CW = 1040, CH = 284; // the part of the car space the pictures cover
  const shell = document.createElement("canvas"), car = document.createElement("canvas");
  let pen = ctx;
  const paintInto = (picture, paintIt) => {
    const k = s * dpr, w = Math.ceil(CW * k), h = Math.ceil(CH * k);
    pen = picture.getContext("2d");
    if (picture.width !== w || picture.height !== h) { picture.width = w; picture.height = h; }
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.globalAlpha = 1; pen.clearRect(0, 0, w, h);
    pen.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
    paintIt();
  };

  const along = (stops, shift = 0, rgb = "222,232,255") => {
    const g = pen.createLinearGradient(-300 + shift, 0, 1300 + shift, 0);
    stops.forEach(([p, a]) => g.addColorStop(p, `rgba(${rgb},${a})`));
    return g;
  };
  const soft = (max, n, a) => Array.from({ length: n }, (_, i) => [max * Math.pow(1 - i / n, 1.5) + 3, a]);
  const glow = (path, style, passes) => passes.forEach(([w, a]) => { pen.globalAlpha = a; pen.lineWidth = w; pen.strokeStyle = style; pen.stroke(path); });

  const drawWheel = (cx, dirty) => {
    pen.save();
    pen.translate(cx, 300 - R);
    pen.fillStyle = dirty ? "#24211d" : "#04060d"; pen.beginPath(); pen.arc(0, 0, R, 0, 7); pen.fill();
    pen.strokeStyle = dirty ? "rgba(140,130,116,.35)" : "rgba(150,176,255,.4)"; pen.lineWidth = 1.4; pen.beginPath(); pen.arc(0, 0, R - 1, 3.7, 5.7); pen.stroke();
    pen.fillStyle = dirty ? "#2f2b26" : "#080d20"; pen.beginPath(); pen.arc(0, 0, 64, 0, 7); pen.fill();
    // brake disc and caliper stay still while the rim turns
    pen.fillStyle = dirty ? "#4a443c" : "#27304f"; pen.beginPath(); pen.arc(0, 0, 43, 0, 7); pen.fill();
    pen.strokeStyle = dirty ? "#6b6256" : "#e9efff"; pen.lineWidth = 9; pen.lineCap = "butt"; pen.beginPath(); pen.arc(0, 0, 41, 2.5, 3.5); pen.stroke();
    pen.rotate(state.angle);
    for (let i = 0; i < 10; i++) {
      pen.rotate(Math.PI / 5);
      const side = i % 2 ? 5 : -5;
      pen.lineCap = "round";
      pen.strokeStyle = dirty ? "#5d554a" : "#0b1129"; pen.lineWidth = 8; pen.beginPath(); pen.moveTo(0, -10); pen.lineTo(side, -62); pen.stroke();
      pen.strokeStyle = dirty ? "rgba(150,140,124,.4)" : "rgba(190,208,255,.75)"; pen.lineWidth = 1.6; pen.beginPath(); pen.moveTo(2.5, -12); pen.lineTo(side + 3, -61); pen.stroke();
    }
    pen.rotate(-state.angle);
    pen.strokeStyle = dirty ? "rgba(130,120,106,.6)" : "rgba(206,220,255,.8)"; pen.lineWidth = 2; pen.beginPath(); pen.arc(0, 0, 64, 0, 7); pen.stroke();
    pen.fillStyle = dirty ? "#4a443c" : "#141c3c"; pen.beginPath(); pen.arc(0, 0, 12, 0, 7); pen.fill();
    pen.restore();
  };

  const paintShell = () => {
    pen.lineJoin = "round"; pen.lineCap = "round";
    // shadow under the car
    const under = pen.createLinearGradient(60, 0, 950, 0);
    under.addColorStop(0, "rgba(1,3,12,0)"); under.addColorStop(0.12, "rgba(1,3,12,.94)"); under.addColorStop(0.88, "rgba(1,3,12,.94)"); under.addColorStop(1, "rgba(1,3,12,0)");
    pen.fillStyle = under; pen.fillRect(60, 258, 890, 42);
    pen.fillStyle = "#010207";
    wheels.forEach((cx) => { pen.beginPath(); pen.arc(cx, 300 - R, 89, 0, 7); pen.fill(); });
    // paint: almost black, the shape comes from the light
    const paint = pen.createLinearGradient(0, 36, 0, 272);
    paint.addColorStop(0, "#13224f"); paint.addColorStop(0.3, "#0b1534"); paint.addColorStop(0.47, "#101d48"); paint.addColorStop(0.6, "#060c22"); paint.addColorStop(0.82, "#091230"); paint.addColorStop(1, "#02040c");
    pen.fillStyle = paint; pen.fill(body);
    // reflections of the studio lights, built from many thin layers so the falloff is smooth
    pen.save(); pen.clip(body);
    const blue = "128,164,255";
    glow(topPath, along([[0.18, 0.1], [0.34, 0.9], [0.5, 0.25], [0.64, 0.5], [0.76, 1], [0.92, 0.4]], 0, blue), soft(64, 14, 0.045));
    glow(topPath, along([[0.18, 0.1], [0.34, 0.9], [0.5, 0.25], [0.64, 0.5], [0.76, 1], [0.92, 0.4]]), [[4, 0.5]]);
    glow(shoulder, along([[0.18, 0.15], [0.3, 1], [0.46, 0.12], [0.6, 0.5], [0.72, 1], [0.84, 0.3]]), [...soft(46, 14, 0.04), [5, 0.3], [1.8, 1]]);
    glow(sill, along([[0.2, 0], [0.42, 0.9], [0.62, 0]]), [...soft(40, 10, 0.04), [1.6, 0.6]]);
    pen.fillStyle = "rgba(1,2,8,.8)"; pen.globalAlpha = 1; pen.fill(skirt); pen.fill(intake);
    pen.restore(); pen.globalAlpha = 1;
    // glass
    pen.fillStyle = "#03050e"; pen.fill(glass);
    pen.save(); pen.clip(glass);
    const gl = pen.createLinearGradient(300, 50, 560, 120);
    gl.addColorStop(0, "rgba(120,150,230,0)"); gl.addColorStop(0.46, "rgba(150,178,250,.28)"); gl.addColorStop(0.5, "rgba(120,150,230,.06)"); gl.addColorStop(1, "rgba(120,150,230,0)");
    pen.fillStyle = gl; pen.fillRect(240, 40, 440, 100);
    pen.fillStyle = "#010207"; pen.beginPath(); pen.moveTo(398, 40); pen.lineTo(408, 40); pen.lineTo(404, 130); pen.lineTo(390, 130); pen.fill();
    pen.restore();
    // seams, handle
    pen.strokeStyle = "rgba(0,1,6,.9)"; pen.lineWidth = 2; pen.stroke(seams);
    pen.strokeStyle = "rgba(170,192,255,.45)"; pen.lineWidth = 2; pen.stroke(handles);
    pen.fillStyle = "#02040c"; pen.fill(head);
    // the light along the roof
    pen.strokeStyle = along([[0.17, 0.25], [0.34, 1], [0.5, 0.45], [0.62, 0.8], [0.76, 1], [0.93, 0.5]]); pen.lineWidth = 2; pen.stroke(topPath);
  };

  const paintCar = () => {
    pen.save(); pen.setTransform(1, 0, 0, 1, 0, 0); pen.drawImage(shell, 0, 0); pen.restore();
    pen.lineJoin = "round"; pen.lineCap = "round";
    wheels.forEach((cx) => drawWheel(cx, false));
    glow(led, "#f4f8ff", [[12, 0.16 * state.lights], [7, 0.3 * state.lights], [3, 0.4 + 0.6 * state.lights]]);
    glow(tail, "#ff2440", [[13, 0.1 + 0.12 * state.lights], [7, 0.16 + 0.2 * state.lights], [3, 0.6 + 0.4 * state.lights]]);
    pen.globalAlpha = 1;
    // dirt: everything left of the light bar
    if (state.wipe > 4) {
      pen.save(); pen.beginPath(); pen.rect(-20, -20, state.wipe + 20, 340); pen.clip();
      pen.save(); pen.clip(body); pen.drawImage(dust, 0, 0); pen.restore();
      wheels.forEach((cx) => drawWheel(cx, true));
      pen.strokeStyle = "rgba(150,146,138,.5)"; pen.lineWidth = 1.6; pen.stroke(topPath);
      pen.restore();
    }
    // digital trace: a grid of points on the part that was just scanned
    if (state.bar > 0.02) {
      pen.save(); pen.clip(body);
      for (let x = Math.ceil(state.wipe / 11) * 11; x < state.wipe + 260; x += 11) {
        const a = state.bar * (1 - (x - state.wipe) / 260);
        pen.fillStyle = `rgba(200,220,255,${(a * 0.85).toFixed(3)})`;
        for (let y = 16; y < 268; y += 11) pen.fillRect(x, y, 2.6, 2.6);
      }
      pen.restore();
    }
  };

  // Repaint a picture only when something on it has changed.
  let shellKey = "", carKey = "";
  const updateCar = () => {
    const size = `${s}/${dpr}`;
    if (size !== shellKey) { shellKey = size; carKey = ""; paintInto(shell, paintShell); }
    const key = [state.angle.toFixed(3), state.lights.toFixed(2), state.wipe.toFixed(1), state.bar.toFixed(2)].join();
    if (key !== carKey) { carKey = key; paintInto(car, paintCar); }
    pen = ctx;
  };

  // A soft light that wanders along the roof and the shoulder of the clean part: two thin lines, so it costs almost nothing.
  const drawGlint = () => {
    ctx.save();
    ctx.translate(parkX + state.x * s, ground); ctx.scale(s, s); ctx.translate(0, -300);
    ctx.beginPath(); ctx.rect(Math.max(-20, state.wipe), 0, 1040, 300); ctx.clip();
    const x = 500 + state.shine * 5;
    const g = ctx.createLinearGradient(x - 260, 0, x + 260, 0);
    g.addColorStop(0, "rgba(226,236,255,0)"); g.addColorStop(0.5, "rgba(226,236,255,.75)"); g.addColorStop(1, "rgba(226,236,255,0)");
    ctx.strokeStyle = g; ctx.lineCap = "round"; ctx.lineWidth = 2.6; ctx.stroke(topPath); ctx.stroke(shoulder);
    ctx.restore();
  };

  const drawAir = (time) => {
    const n = W < 700 ? 9 : 12;
    const carX = parkX + state.x * s;
    const v = Math.min(1, state.speed);
    const gap = Math.max(27, 20 / s);
    for (let k = 0; k < n; k++) {
      const base = 252 - k * gap;
      const push = Math.exp(-k * 0.16);
      const fade = 1 - k / (n + 1);
      const yAt = (px) => { const x = (px - carX) / s; return ground + (base - 312 - (x > -1000 && x < 1600 ? lift(x) * push : 0)) * s; };
      ctx.beginPath();
      for (let px = -8; px <= W + 8; px += 7) px < 0 ? ctx.moveTo(px, yAt(px)) : ctx.lineTo(px, yAt(px));
      ctx.lineWidth = 1; ctx.strokeStyle = `rgba(140,170,255,${(0.07 + 0.1 * v) * fade})`; ctx.stroke();
      const len = W * (0.5 + 0.3 * v);
      const pos = W + len - ((time * 0.045 * (1 + (k * 3 % 5) * 0.16) + flow * (0.8 + 0.05 * k) + k * 0.377 * W) % (W + len * 2));
      const g = ctx.createLinearGradient(pos, 0, pos + len, 0);
      g.addColorStop(0, "rgba(200,216,255,0)"); g.addColorStop(0.18, `rgba(224,234,255,${(0.34 + 0.6 * v) * fade})`); g.addColorStop(1, "rgba(160,188,255,0)");
      ctx.lineWidth = 1 + 0.8 * v; ctx.strokeStyle = g; ctx.stroke();
    }
  };

  const drawBar = () => {
    if (state.bar < 0.01) return;
    const x = parkX + (state.x + state.wipe) * s;
    const wide = Math.max(70, 190 * s);
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = state.bar;
    let g = ctx.createLinearGradient(x - wide, 0, x + wide, 0);
    g.addColorStop(0, "rgba(120,156,255,0)"); g.addColorStop(0.5, "rgba(150,182,255,.42)"); g.addColorStop(1, "rgba(120,156,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - wide, 0, wide * 2, ground);
    g = ctx.createRadialGradient(x, ground, 0, x, ground, wide * 1.5);
    g.addColorStop(0, "rgba(200,218,255,.5)"); g.addColorStop(1, "rgba(120,156,255,0)");
    ctx.save(); ctx.translate(0, ground); ctx.scale(1, 0.2); ctx.translate(0, -ground); ctx.fillStyle = g; ctx.fillRect(x - wide * 1.5, ground - wide * 1.5, wide * 3, wide * 3); ctx.restore();
    g = ctx.createLinearGradient(0, 0, 0, ground);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.35, "rgba(255,255,255,.9)"); g.addColorStop(1, "#fff");
    ctx.fillStyle = g; ctx.fillRect(x - 1.5, 0, 3, ground);
    ctx.restore();
  };

  const drawBits = (dt) => {
    for (let i = bits.length - 1; i >= 0; i--) {
      const b = bits[i];
      b.life -= dt * 1.15; if (b.life <= 0) { bits.splice(i, 1); continue; }
      b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 320 * dt;
      ctx.fillStyle = b.blue ? `rgba(190,212,255,${b.life})` : `rgba(170,160,146,${b.life})`;
      const size = b.size * s * (0.6 + 0.4 * b.life) + 0.6;
      ctx.fillRect(parkX + (state.x + b.x) * s, ground + (b.y - 300) * s, size, size);
    }
  };

  const drawBeam = () => {
    if (state.lights < 0.02) return;
    const x = parkX + (state.x + 966) * s, y = ground + (186 - 300) * s;
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = state.lights;
    let g = ctx.createRadialGradient(x, y, 0, x, y, 120 * s);
    g.addColorStop(0, "rgba(240,246,255,.9)"); g.addColorStop(0.12, "rgba(190,210,255,.35)"); g.addColorStop(1, "rgba(120,156,255,0)");
    ctx.fillStyle = g; ctx.fillRect(x - 120 * s, y - 120 * s, 240 * s, 240 * s);
    ctx.translate(x + 150 * s, ground + 6 * s); ctx.scale(1, 0.09);
    g = ctx.createRadialGradient(0, 0, 0, 0, 0, 300 * s);
    g.addColorStop(0, "rgba(190,210,255,.42)"); g.addColorStop(1, "rgba(120,156,255,0)");
    ctx.fillStyle = g; ctx.fillRect(-300 * s, -300 * s, 600 * s, 600 * s);
    ctx.restore();
  };

  let flow = 0;
  const render = (time, dt) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    drawAir(time);
    updateCar();
    const k = s * dpr;
    const left = Math.round((parkX + (state.x + X0) * s) * dpr) / dpr;
    const floor = Math.round(ground * dpr) / dpr;
    const top = floor - (300 - Y0) * s;
    if (left < W && left + CW * s > 0) {
      // wet floor: the lower half of the car upside down, fading out
      const from = Math.round((150 - Y0) * k), rows = Math.round(150 * k);
      ctx.save(); ctx.translate(0, floor); ctx.scale(1, -1);
      ctx.drawImage(car, 0, from, car.width, rows, left, -150 * s, car.width / dpr, rows / dpr);
      ctx.restore();
      const fade = ctx.createLinearGradient(0, ground, 0, ground + 150 * s);
      fade.addColorStop(0, "rgba(3,7,24,.5)"); fade.addColorStop(1, "rgba(3,7,24,1)");
      ctx.fillStyle = fade; ctx.fillRect(left, ground, CW * s, 151 * s);
      ctx.drawImage(car, left, top, car.width / dpr, car.height / dpr);
      drawGlint();
    }
    drawBar(); drawBits(dt); drawBeam();
  };

  // ---------- Timeline ----------
  const T = calm ? { drive: 0, wash: 1.0, washLen: 2.6 } : { drive: 1.5, wash: 1.75, washLen: 1.9 };
  let last = 0, prevX = state.x, running = false, resting = false, raf = 0, barTarget = 0;
  const tick = (now) => {
    raf = requestAnimationFrame(tick);
    if (!start) { start = now; last = now; }
    if (resting && now - last < 30) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = (now - start) / 1000;

    // position: drives in, later leaves to the right while the page is scrolled
    const p = calm ? 0 : Math.min(1, Math.max(0, scrollY / (H * 0.85)));
    const arrive = calm ? 0 : -1500 * (1 - ease(t / T.drive));
    const leave = Math.pow(p, 1.7) * (W / s + 1100);
    state.x = arrive + leave;
    const dx = state.x - prevX; prevX = state.x;
    state.angle += dx / 72;
    const speed = dt ? Math.min(1, Math.abs(dx) / dt / 900) : 0;
    state.speed += (speed - state.speed) * Math.min(1, dt * 6);
    flow += dt * state.speed * 2600 * (W / 900 + 0.5);
    state.shine = Math.sin(t * 0.45 + 2.4) * 80;

    // the light bar
    if (!dragging) {
      const w = (t - T.wash) / T.washLen;
      const before = state.wipe;
      if (w <= 0) state.wipe = 1060;
      else if (w < 1) state.wipe = Math.min(before, 1060 - 1100 * inOut(w));
      else if (state.wipe > -40) state.wipe = Math.max(-40, state.wipe - dt * 900);
      barTarget = w > 0 && state.wipe > -38 ? 1 : 0;
      if (barTarget && state.wipe < 990 && state.wipe > 10) spray(state.wipe, Math.ceil((before - state.wipe) / 5));
      const done = t - T.wash - T.washLen;
      setStep(t < 0.3 ? 0 : w <= 0 ? 1 : done < 0.15 ? 2 : done < 1.1 ? 3 : 4);
      // two blinks, as when a car is unlocked, then the lamps stay on
      const blink = (done > 0.2 && done < 0.36) || (done > 0.52 && done < 0.7) || done > 1.1;
      state.lights += ((blink ? 1 : 0) - state.lights) * Math.min(1, dt * 16);
    }
    state.bar += (barTarget - state.bar) * Math.min(1, dt * 10);
    render(now, dt);
    resting = !dragging && !bits.length && state.bar < 0.01 && state.speed < 0.02 && t > T.wash + T.washLen + 1.6;
  };
  const run = (on) => { if (on === running) return; running = on; if (on) { last = performance.now(); raf = requestAnimationFrame(tick); } else cancelAnimationFrame(raf); };

  // Drag across the car to wash it by hand.
  const drag = (e) => {
    const r = canvas.getBoundingClientRect();
    const x = Math.max(-40, Math.min(1060, (e.clientX - r.left - parkX) / s - state.x));
    if (x < 990 && x > 10 && Math.abs(x - state.wipe) > 2) spray(x, Math.min(10, Math.ceil(Math.abs(x - state.wipe) / 8)));
    state.wipe = x; barTarget = 1;
  };
  bay.addEventListener("pointerdown", (e) => { if (!start || (performance.now() - start) / 1000 < T.wash + T.washLen) return; dragging = true; bay.setPointerCapture(e.pointerId); drag(e); });
  bay.addEventListener("pointermove", (e) => { if (dragging) drag(e); });
  ["pointerup", "pointercancel"].forEach((n) => bay.addEventListener(n, () => { dragging = false; }));

  resize();
  addEventListener("resize", resize);
  if (document.fonts) document.fonts.ready.then(resize);
  new IntersectionObserver(([e]) => run(e.isIntersecting)).observe(hero);
})();
