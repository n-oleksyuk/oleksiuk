// One line of light runs on below the first screen. It follows the scrolling, stands up into a map pin, a
// calendar and a message next to the prices, and then shows the way to the finished website.
// Without JavaScript the drawings are left out. With "reduce motion" they come up without travelling.
(() => {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FLOOR = 196; // the line runs along the floor; the shapes stand on it
  const HEIGHT = 222;
  const WIDTH = 240; // of a shape
  const cell = (n) => `<rect class="cell" style="--n:${n}" x="${66 + (n % 4) * 30}" y="${80 + Math.floor(n / 4) * 30}" width="18" height="18" rx="5"/>`;

  // Every shape is one stroke that starts and ends on the floor, so the line never breaks. It leaves at x.
  const SHAPES = {
    pin: {
      leaves: 120,
      stroke: "H120 C94 152 58 124 58 84 A62 62 0 0 1 182 84 C182 124 146 152 120 196",
      inside: `<ellipse class="ring" cx="120" cy="${FLOOR}" rx="60" ry="13"/><ellipse class="ring" cx="120" cy="${FLOOR}" rx="60" ry="13"/><circle class="dot" cx="120" cy="84" r="22"/>`,
    },
    week: {
      leaves: 198,
      stroke: "H42 V56 A18 18 0 0 1 60 38 H180 A18 18 0 0 1 198 56 V196",
      inside: `<path class="peg" d="M90 26V50M150 26V50"/>${Array.from({ length: 12 }, (_, n) => cell(n)).join("")}`,
    },
    chat: {
      leaves: 50,
      stroke: "H50 V68 A30 30 0 0 1 80 38 H166 A30 30 0 0 1 196 68 V124 A30 30 0 0 1 166 154 H96 L50 196",
      inside: '<path class="tick" pathLength="1" d="M94 96L116 118L156 76"/>',
    },
  };

  const draws = [...document.querySelectorAll("[data-draw]")].map((el) => {
    const { stroke, inside } = SHAPES[el.dataset.draw];
    el.innerHTML = `<svg><path class="trace"/><path class="light"/>${inside}<g class="spark"><circle r="11"/><circle r="3.200"/></g></svg>`;
    const [svg, trace, light, spark] = ["svg", ".trace", ".light", ".spark"].map((s) => el.querySelector(s));
    const draw = { el, now: still ? 1 : 0, near: false, seen: !still };
    draw.fit = () => {
      const box = el.getBoundingClientRect();
      const scale = box.height / HEIGHT;
      const text = el.parentNode.getBoundingClientRect();
      const at = parseFloat(getComputedStyle(el).getPropertyValue("--at"));
      const left = (text.left - box.left + text.width * at) / scale - WIDTH / 2; // from the edge of the screen to the shape
      const width = box.width / scale;
      svg.setAttribute("viewBox", `${-left} 0 ${width} ${HEIGHT}`);
      const d = `M${-left - 4} ${FLOOR} ${stroke} H${width - left + 4}`;
      trace.setAttribute("d", d);
      light.setAttribute("d", d);
      draw.length = light.getTotalLength();
      const rest = width - left + 4 - SHAPES[el.dataset.draw].leaves; // floor still ahead once the shape stands
      draw.stands = 1 - rest / draw.length - 0.004;
      light.style.strokeDasharray = draw.length;
      el.style.setProperty("--x", `${(left + WIDTH / 2) * scale}px`);
      draw.paint();
    };
    draw.goal = () => {
      const top = el.getBoundingClientRect().top;
      return (innerHeight * 0.9 - top) / (innerHeight * 0.56);
    };
    draw.paint = () => {
      light.style.strokeDashoffset = draw.length * (1 - draw.now);
      const head = light.getPointAtLength(draw.length * draw.now);
      spark.setAttribute("transform", `translate(${head.x} ${head.y})`);
      el.classList.toggle("running", draw.now > 0.004 && draw.now < 0.996);
      el.classList.toggle("done", draw.seen && draw.now >= draw.stands);
    };
    return draw;
  });

  // The way to the finished website: down the page on a phone, across it on a wide screen.
  const list = document.querySelector("[data-way]");
  const stops = list ? [...list.children] : [];
  const way = list && {
    el: list, now: 0, near: false,
    fit() {
      this.across = getComputedStyle(list).getPropertyValue("--across").trim() === "1";
      const box = list.getBoundingClientRect();
      this.marks = stops.map((s) => {
        const r = s.getBoundingClientRect();
        return this.across ? (r.left + 8) / innerWidth : (r.top - box.top + 30) / box.height;
      });
      this.paint();
    },
    goal() {
      const box = list.getBoundingClientRect();
      return this.across ? (innerHeight * 0.82 - box.top) / (innerHeight * 0.5) : (innerHeight * 0.66 - box.top) / box.height;
    },
    paint() {
      list.style.setProperty("--p", this.now);
      stops.forEach((s, i) => s.classList.toggle("on", this.now >= this.marks[i]));
    },
  };

  const all = way ? [...draws, way] : draws;
  if (!all.length) return;

  // The light glides after the finger instead of jumping with it.
  let running = false;
  let before = 0;
  const frame = (time) => {
    running = false;
    const ease = 1 - Math.exp(-Math.min(50, time - before) / 115); // the same pace on 60 and 120 Hz screens
    before = time;
    all.filter((it) => it.near).forEach((it) => {
      const goal = Math.min(1, Math.max(0, it.goal()));
      if (still && it !== way) { // it only comes up, once half of the way is done
        if (goal > 0.5 && !it.seen) { it.seen = true; it.paint(); }
        return;
      }
      const gap = goal - it.now;
      if (gap === 0) return;
      it.now = still || Math.abs(gap) < 0.002 ? goal : it.now + gap * ease;
      it.paint();
      if (it.now !== goal) run();
    });
  };
  const run = () => { if (!running) { running = true; requestAnimationFrame(frame); } };
  const near = new IntersectionObserver((entries) => entries.forEach((e) => {
    const it = all.find((a) => a.el === e.target);
    it.near = e.isIntersecting;
    it.el.classList.toggle("near", it.near); // only what can be seen keeps moving
    run();
  }), { rootMargin: "10% 0px" });
  all.forEach((it) => { it.fit(); near.observe(it.el); });
  addEventListener("scroll", run, { passive: true });
  let width = innerWidth;
  addEventListener("resize", () => {
    if (innerWidth !== width) { width = innerWidth; all.forEach((it) => it.fit()); } // not when only the bars of the browser move
    run();
  });
  if (document.fonts) document.fonts.ready.then(() => all.forEach((it) => it.fit()));

  // Contact: the light runs along the three lines once.
  const lines = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("lit"); lines.unobserve(e.target); }
  }), { rootMargin: "0px 0px -12% 0px" });
  document.querySelectorAll(".ways a").forEach((a) => lines.observe(a));
})();
