// Motion for the personal site: reveals, glass header with local time, rotating headline word,
// scrambling menu links, pointer glow and parallax, service previews that follow the pointer,
// a timeline that fills on scroll, count-up numbers and
// the animated phone mock-up. Motion is kept slow and small on purpose.
// Everything is optional: the page works and reads fine without JavaScript or with reduced motion.
(() => {
  const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  document.documentElement.classList.add("js");
  requestAnimationFrame(() => requestAnimationFrame(() => document.body.classList.add("is-loaded")));

  // Header island gets more solid once the page is scrolled.
  const header = document.querySelector(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 12);
  onScroll();
  addEventListener("scroll", onScroll, { passive: true });

  // Reveal blocks as they enter the viewport.
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { threshold: 0.14, rootMargin: "0px 0px -40px 0px" });
  document.querySelectorAll("[data-reveal]").forEach((el) => io.observe(el));

  // Rotating word in the headline.
  document.querySelectorAll("[data-rotate]").forEach((rot) => {
    const words = [...rot.children];
    if (!motion || words.length < 2) return;
    let i = 0;
    setInterval(() => {
      const cur = words[i];
      i = (i + 1) % words.length;
      const next = words[i];
      cur.classList.replace("is-on", "is-out");
      next.classList.remove("is-out");
      next.classList.add("is-on");
      setTimeout(() => cur.classList.remove("is-out"), 700);
    }, 2600);
  });

  // Numbers count up once they are visible (e.g. a rating "4,9").
  const countIO = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      countIO.unobserve(e.target);
      const el = e.target;
      const end = parseFloat(el.dataset.count);
      const dec = (el.dataset.count.split(".")[1] || "").length;
      const t0 = performance.now();
      const step = (t) => {
        const p = Math.min(1, (t - t0) / 1400);
        el.textContent = (end * (1 - Math.pow(1 - p, 3))).toFixed(dec).replace(".", ",");
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  if (motion) document.querySelectorAll("[data-count]").forEach((el) => countIO.observe(el));

  // Timeline in "Ablauf": the accent line grows while the section scrolls past.
  const timeline = document.querySelector("[data-timeline]");
  if (timeline && motion) {
    const wide = matchMedia("(min-width: 960px)");
    let queued = false;
    const update = () => {
      queued = false;
      const r = timeline.getBoundingClientRect();
      const vh = innerHeight;
      const p = wide.matches ? (vh * 0.85 - r.top) / (vh * 0.5) : (vh * 0.65 - r.top) / r.height;
      timeline.style.setProperty("--progress", Math.min(1, Math.max(0, p)).toFixed(3));
    };
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    update();
  }

  // Local time in Düsseldorf in the header.
  const clock = document.querySelector("[data-clock]");
  if (clock) {
    const fmt = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
    const tickClock = () => { clock.textContent = fmt.format(new Date()); };
    tickClock();
    setInterval(tickClock, 15000);
  }

  if (motion && finePointer) {
    // Menu links: letters shuffle for a moment, then settle (width is fixed so nothing jumps).
    const glyphs = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    document.querySelectorAll("[data-scramble]").forEach((el) => {
      const text = el.textContent;
      let timer = 0;
      el.addEventListener("pointerenter", () => {
        el.style.width = `${el.getBoundingClientRect().width}px`;
        let frame = 0;
        clearInterval(timer);
        timer = setInterval(() => {
          frame += 1;
          const fixed = Math.floor(frame / 2);
          el.textContent = [...text].map((ch, i) => (i < fixed || ch === " " ? ch : glyphs[(Math.random() * glyphs.length) | 0])).join("");
          if (fixed >= text.length) { clearInterval(timer); el.textContent = text; }
        }, 28);
      });
    });

    // Services list: the preview of a row follows the pointer but never covers the row's own text.
    // It stays left of the description and hangs under the title (above it when there is no room below),
    // so it only overlaps the neighbouring rows, which are dimmed.
    document.querySelectorAll(".svc").forEach((row) => {
      const prev = row.querySelector(".svc-prev");
      const title = row.querySelector(".svc-t");
      const text = row.querySelector(".svc-d");
      const gap = 22;
      row.addEventListener("pointermove", (e) => {
        const r = row.getBoundingClientRect();
        const t = title.getBoundingClientRect();
        const w = prev.offsetWidth;
        const h = prev.offsetHeight;
        const maxLeft = text.getBoundingClientRect().left - r.left - w - gap;
        const left = Math.max(0, Math.min(maxLeft, e.clientX - r.left - w - gap));
        const follow = Math.max(0, e.clientY - t.bottom) * 0.2;
        const below = t.bottom + gap + follow + h < innerHeight - 12;
        const top = below ? t.bottom - r.top + gap + follow : t.top - r.top - gap - h;
        row.style.setProperty("--px", `${Math.round(left)}px`);
        row.style.setProperty("--py", `${Math.round(top)}px`);
      });
    });

    // Buttons lean slightly towards the pointer.
    document.querySelectorAll(".magnetic").forEach((b) => {
      b.addEventListener("pointermove", (e) => {
        const r = b.getBoundingClientRect();
        b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.12}px, ${(e.clientY - r.top - r.height / 2) * 0.18}px)`;
      });
      b.addEventListener("pointerleave", () => { b.style.transform = ""; });
    });

    // A soft glow follows the pointer behind the glass; hero layers drift with it (parallax).
    const glow = document.querySelector(".cursor-glow");
    const layers = [...document.querySelectorAll("[data-depth]")];
    let x = innerWidth / 2;
    let y = innerHeight / 2;
    let raf = 0;
    const render = () => {
      raf = 0;
      if (glow) glow.style.translate = `${x}px ${y}px`;
      const dx = x / innerWidth - 0.5;
      const dy = y / innerHeight - 0.5;
      layers.forEach((el) => {
        const d = parseFloat(el.dataset.depth);
        el.style.translate = `${(-dx * d * 18).toFixed(1)}px ${(-dy * d * 18).toFixed(1)}px`;
      });
    };
    addEventListener("pointermove", (e) => {
      x = e.clientX; y = e.clientY;
      if (glow) glow.classList.add("on");
      if (!raf) raf = requestAnimationFrame(render);
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", () => glow && glow.classList.remove("on"));
  }

  // Phone mock-up: a client books a slot, then notifications arrive one by one. Loops.
  const phone = document.querySelector("[data-phone]");
  if (phone) {
    const slot = phone.querySelector("[data-slot]");
    const toasts = [...phone.querySelectorAll(".toast")];
    const timeline = [
      [900, () => slot.classList.add("pick")],
      [900, () => { slot.classList.remove("pick"); slot.classList.add("booked"); }],
      // At most two notifications are visible: a new one pushes out the oldest.
      [700, () => toasts[0].classList.add("show")],
      [1700, () => toasts[1].classList.add("show")],
      [1700, () => { toasts[0].classList.remove("show"); toasts[2].classList.add("show"); }],
      [1700, () => { toasts[1].classList.remove("show"); toasts[3].classList.add("show"); }],
      [3200, () => { toasts.forEach((t) => t.classList.remove("show")); slot.classList.remove("booked"); }],
    ];
    if (!motion) {
      slot.classList.add("booked");
      toasts.slice(2).forEach((t) => t.classList.add("show"));
    } else {
      let i = 0;
      const tick = () => {
        const [delay, action] = timeline[i];
        setTimeout(() => { action(); i = (i + 1) % timeline.length; tick(); }, delay);
      };
      setTimeout(tick, 1200);
    }
  }
})();
