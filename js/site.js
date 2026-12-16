// Motion for the personal site: a header that hides on the way down, headings wiped clean by a bar of
// light, the two-phone booking demo and the text that fills while scrolling. The car is in scene.js,
// the eye of the salon page in scene-salon.js.
// The page reads fine without JavaScript. With "reduce motion" things fade instead of moving.
(() => {
  const root = document.documentElement;
  const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
  root.classList.add("js");

  // ---------- Switch between workshops and salons: the knob slides first, then the page changes ----------
  const flip = document.querySelector("[data-flip]");
  if (flip && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    flip.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // let people open it in a new tab
      e.preventDefault();
      flip.classList.add("is-moving");
      setTimeout(() => { location.href = flip.href; }, 260);
    });
    addEventListener("pageshow", () => flip.classList.remove("is-moving")); // after the back button
  }

  // ---------- Clocks in the phones ----------
  const berlin = new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Berlin" });
  const showTime = () => { const time = berlin.format(new Date()); $$("[data-now]").forEach((el) => { el.textContent = time; }); };
  showTime();
  setInterval(showTime, 5000);

  // ---------- Headings: wiped clean once, when they come into view ----------
  const wiper = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("clean"); wiper.unobserve(e.target); } }), { rootMargin: "0px 0px -18% 0px" });
  $$("[data-wipe]").forEach((el) => wiper.observe(el));

  // ---------- Header, browser bar colour, light on the paint ----------
  const header = document.querySelector("[data-header]");
  const paint = $$(".lack");
  const theme = document.querySelector('meta[name="theme-color"]');
  const blue = theme ? theme.content : "";
  let last = Math.max(0, scrollY);
  const onScroll = () => {
    const max = root.scrollHeight - innerHeight;
    const y = Math.min(Math.max(0, scrollY), max); // ignore the rubber band on iPhone
    if (header) {
      if (y < 60) header.classList.remove("is-hidden");
      else if (y > last + 5) header.classList.add("is-hidden");
      else if (y < last - 5) header.classList.remove("is-hidden");
      const under = paint.find((el) => { const r = el.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
      const onPaint = Boolean(under);
      header.classList.toggle("on-light", onPaint && under.hasAttribute("data-light")); // the rose wall of the salon page
      header.classList.toggle("on-lack", onPaint);
      header.classList.toggle("at-top", onPaint && y < 60);
      if (theme && paint.length) theme.content = onPaint ? under.dataset.bar || blue : "#ffffff";
    }
    if (Math.abs(y - last) > 5 || y === 0) last = y;
    fillWords();
  };
  // Keyboard users always see the header they are tabbing through.
  if (header) header.addEventListener("focusin", () => header.classList.remove("is-hidden"));

  // ---------- About: words fill while the paragraph passes the screen ----------
  const words = [];
  const about = document.querySelector("[data-words]");
  if (about) {
    const parts = about.textContent.trim().split(/\s+/);
    about.textContent = "";
    parts.forEach((w, i) => {
      const s = document.createElement("span");
      s.className = "w";
      s.textContent = w;
      about.append(s, i < parts.length - 1 ? " " : "");
      words.push(s);
    });
  }
  function fillWords() {
    if (!about) return;
    const r = about.getBoundingClientRect();
    const p = (innerHeight * 0.86 - r.top) / (r.height + innerHeight * 0.28);
    words.forEach((w, i) => w.classList.toggle("on", i < p * words.length));
  }

  let queued = false;
  const queue = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; onScroll(); }); } };
  addEventListener("scroll", queue, { passive: true });
  addEventListener("resize", queue);
  onScroll();

  // ---------- Demo ----------
  // Steps on both pages: 0 customer picks a time, 1 booked, 2 it shows up on the owner's phone.
  // Workshop: 3 waiting for "car is ready" (the owner taps), 4 tapped, 5 the customer is told.
  // Salon: 3 reminder the day before (the customer taps "I will be there"), 4 tapped, 5 the owner sees it.
  const demo = document.querySelector("[data-demo]");
  if (!demo) return;
  const slots = $$("[data-slot]", demo);
  const autoSlot = demo.querySelector("[data-auto]");
  const done = demo.querySelector("[data-done]");
  const again = demo.querySelector("[data-again]");
  const jobs = $$(".jobs li", demo);
  const job = demo.querySelector(".job-new");
  const captions = $$(".steps li", demo);
  const kinds = $$("[data-kind]", demo); // salon only: brows, nails, lashes
  const setKind = (kind) => {
    kinds.forEach((b) => b.setAttribute("aria-pressed", b === kind));
    $$("[data-picked-kind]", demo).forEach((el) => { el.textContent = kind.textContent; });
  };
  let round = 0;
  let step = 0;
  let timer = 0;
  let touched = false; // after the first tap the visitor is in charge and the loop stops
  let visible = false;

  // The next three working days, in the language of the page.
  const weekday = new Intl.DateTimeFormat(root.lang, { weekday: "short" });
  const day = new Date();
  $$("[data-day]", demo).forEach((el, i) => {
    do day.setDate(day.getDate() + 1); while (day.getDay() === 0);
    const name = weekday.format(day).replace(".", "");
    const label = name[0].toUpperCase() + name.slice(1);
    el.innerHTML = `${label} <b>${day.getDate()}</b>`;
    if (i === 0) $$("[data-picked-day]", demo).forEach((d) => { d.textContent = `${label} ${day.getDate()}`; });
  });

  const wait = (ms, next) => { clearTimeout(timer); timer = setTimeout(next, ms); };
  const go = (n) => {
    step = n;
    demo.dataset.step = n;
    captions.forEach((c) => c.classList.toggle("on", c.dataset.on.split(" ").includes(String(n))));
    autoSlot.classList.toggle("tap", n === 0);
    done.classList.toggle("tap", n === 3);
    if (n === 0) slots.forEach((s) => s.classList.remove("picked"));
    again.hidden = !(touched && n === 5);
    if (n === 0 && !touched) wait(2600, () => pick(autoSlot));
    if (n === 1) wait(1900, () => go(2));
    if (n === 2) wait(4600, () => go(3));
    if (n === 3) wait(touched ? 10000 : 3000, () => go(4));
    if (n === 4) wait(1200, () => go(5));
    if (n === 5 && !touched) wait(6400, () => {
      if (!visible) return;
      if (kinds.length) setKind(kinds[++round % kinds.length]);
      go(0);
    });
  };
  const pick = (slot) => {
    slots.forEach((s) => s.classList.toggle("picked", s === slot));
    $$("[data-picked]", demo).forEach((el) => { el.textContent = slot.textContent; });
    // Keep the workshop's list in order of time.
    job.parentNode.insertBefore(job, jobs.find((j) => j !== job && j.querySelector("b").textContent > slot.textContent) || null);
    wait(450, () => go(1));
  };
  slots.forEach((s) => s.addEventListener("click", () => { touched = true; clearTimeout(timer); go(0); pick(s); }));
  kinds.forEach((k) => k.addEventListener("click", () => { touched = true; clearTimeout(timer); setKind(k); go(0); }));
  done.addEventListener("click", () => { if (step === 2 || step === 3) { touched = true; go(4); } });
  again.addEventListener("click", () => go(0));

  captions[0].classList.add("on");
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible && !touched && (step === 0 || step === 5)) go(0);
    if (!visible && step === 0) clearTimeout(timer);
  }, { threshold: 0.45 }).observe(demo.querySelector(".stage"));
})();
