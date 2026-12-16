// The booking page without a server (see standalone.py): this file does what the bot does otherwise.
// It finds free times, keeps the appointment in this tab and puts the values into the prepared pages.
(() => {
  const { version } = document.currentScript.dataset;
  const MINUTE = 60000;
  const DAY = 1440 * MINUTE;
  const languages = {};
  const start = document.documentElement.lang;
  const language = (lang) => (languages[lang] ??= fetch(`${lang}.json?v=${version}`).then((r) => r.json()));
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- Time: a moment is the Berlin clock on the wall, kept as if it were UTC ---
  const wall = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Berlin", dateStyle: "short", timeStyle: "short" });
  const parse = (text) => Date.parse(`${text.length === 10 ? `${text}T00:00` : text}Z`);
  const berlin = (instant) => parse(wall.format(instant).replace(" ", "T"));
  const iso = (moment) => new Date(moment).toISOString().slice(0, 16);
  const utc = (moment) => moment - (berlin(moment) - Math.floor(moment / MINUTE) * MINUTE);
  const stamp = (instant) => `${new Date(instant).toISOString().replace(/[-:]/g, "").slice(0, 15)}Z`;

  // --- Appointments of this tab ---
  let booked = [];
  try { booked = JSON.parse(sessionStorage.getItem(location.pathname)) || []; } catch { /* private mode: only in memory */ }
  const save = () => { try { sessionStorage.setItem(location.pathname, JSON.stringify(booked)); } catch { /* as above */ } };

  const freeTimes = ({ rules, of }, service, day, moving) => {
    const hours = rules.opening[(new Date(day).getUTCDay() + 6) % 7];
    if (!hours || rules.closed.includes(iso(day).slice(0, 10))) return [];
    const [opens, closes] = hours.map((h) => parse(`${iso(day).slice(0, 10)}T${h}`));
    const length = of[service].minutes * MINUTE;
    const taken = booked.filter((b) => !b.cancelled && b !== moving)
      .map((b) => [parse(b.start), parse(b.start) + of[b.service].minutes * MINUTE]);
    const free = [];
    for (let from = opens; from + length <= closes; from += rules.step * MINUTE) {
      const touching = taken.filter(([a, b]) => a < from + length && from < b);
      const busiest = Math.max(0, ...[from, ...touching.map(([a]) => a)].filter((m) => m >= from)
        .map((m) => touching.filter(([a, b]) => a <= m && m < b).length));
      if (from >= berlin(Date.now()) + rules.notice * MINUTE && busiest < rules.capacity) free.push(from);
    }
    return free;
  };
  const freeDays = (data, service, moving) => {
    const today = parse(iso(berlin(Date.now())).slice(0, 10));
    return Array.from({ length: data.rules.daysAhead + 1 }, (_, n) => today + n * DAY)
      .filter((day) => freeTimes(data, service, day, moving).length);
  };

  // --- Pages ---
  const escape = (text) => String(text).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const fill = (text, values) => text.replace(/\[\[(\w+)]]/g, (mark, name) => (name in values ? values[name] : mark));
  const when = (data, moment, service) => {
    const text = iso(moment);
    return {
      start: text,
      date: text.slice(0, 10),
      time: text.slice(11),
      weekday: data.weekdays[(new Date(moment).getUTCDay() + 6) % 7],
      number: `${text.slice(8, 10)}.${text.slice(5, 7)}.`,
      end: service ? iso(moment + data.of[service].minutes * MINUTE).slice(11) : "",
    };
  };

  // The days, and the free times of the chosen day
  const calendar = (data, page, service, wanted, moving) => {
    const days = freeDays(data, service, moving);
    const day = days.includes(wanted) ? wanted : days[0];
    const times = freeTimes(data, service, day, moving).filter((m) => !moving || iso(m) !== moving.start);
    const noon = day + DAY / 2;
    const part = (head, list) => (list.length ? `${head}${list.map((m) => fill(page.time, when(data, m))).join("")}</div>` : "");
    return {
      days: days.map((d) => fill(d === day ? page.dayOn : page.day, when(data, d))).join(""),
      times: part(page.parts[0], times.filter((m) => m < noon)) + part(page.parts[1], times.filter((m) => m >= noon)),
    };
  };

  const show = (lang, page, values = {}) => {
    const next = document.body.className !== page.layout || document.documentElement.lang !== lang || !page.layout;
    const put = () => {
      document.documentElement.lang = lang;
      document.title = page.title.replace(/&amp;/g, "&");
      document.body.className = page.layout;
      for (const [name, selector] of [["panel", "header"], ["main", "main"], ["footer", "footer"]]) {
        document.querySelector(selector).innerHTML = fill(page[name], values);
      }
      const wrong = document.querySelector("[aria-invalid]");
      if (wrong) return wrong.focus();
      if (!next) return; // only another day: stay where the thumb is
      scrollTo(0, 0);
      const title = document.querySelector("h1");
      title.tabIndex = -1; // so a screen reader starts with the new question
      title.style.outline = "none";
      title.focus({ preventScroll: true });
    };
    if (next && document.startViewTransition && !calm) document.startViewTransition(put); else put();
  };

  const details = (lang, data, choice, typed = {}, errors = []) => {
    const page = data.of[choice.service].details;
    const safe = Object.fromEntries(["car", "name", "phone"].map((name) => [name, escape(typed[name] || "")]));
    const fields = Object.entries(page.fields).map(([name, f]) => fill(errors.includes(name) ? f.wrong : f.right, safe)).join("");
    show(lang, page, { ...when(data, parse(choice.start), choice.service), fields, key: "" });
  };

  const render = async () => {
    const [path, query = ""] = (location.hash.slice(1) || "/").split("?");
    const asked = Object.fromEntries(new URLSearchParams(query));
    const [, , key, action] = path.split("/");
    const booking = key && booked[Number(key) - 1];
    const lang = booking ? booking.lang : /^[a-z]{2}$/.test(asked.lang || "") ? asked.lang : start;
    const data = await language(lang);
    if (key && !booking) return show(lang, data.missing);
    if (booking) {
      const pages = data.of[booking.service];
      const values = {
        ...when(data, parse(booking.start), booking.service), key,
        name: escape(booking.name), phone: escape(booking.phone), car: escape(booking.car),
      };
      if (booking.cancelled) return show(lang, pages.cancelled, values);
      if (action !== "verschieben") return show(lang, "absagen" in asked ? pages.sure : pages.booked, values);
      const wanted = parse(asked.day || booking.start.slice(0, 10));
      return show(lang, pages.move, { ...values, ...calendar(data, pages.move, booking.service, wanted, booking) });
    }
    const pages = data.of[asked.service];
    if (!pages) return show(lang, data.services);
    if (asked.start && freeTimes(data, asked.service, parse(asked.start.slice(0, 10))).includes(parse(asked.start))) {
      return details(lang, data, asked);
    }
    if (!freeDays(data, asked.service).length) return show(lang, pages.full);
    show(lang, pages.times, calendar(data, pages.times, asked.service, parse((asked.day || asked.start || "").slice(0, 10))));
  };

  // --- Forms: book, move, cancel ---
  const go = (path) => { if (location.hash === `#${path}`) render(); else location.hash = path; };
  const check = (data, typed) => {
    const digits = typed.phone.replace(/\D/g, "");
    const wrong = [];
    if ("car" in typed && (!typed.car || typed.car.length > data.rules.maxCar)) wrong.push("car");
    if (!typed.name || typed.name.length > data.rules.maxName) wrong.push("name");
    if (/\p{L}/u.test(typed.phone) || digits.length < 6 || digits.length > 15) wrong.push("phone");
    return wrong;
  };
  addEventListener("submit", async (e) => {
    e.preventDefault();
    const action = e.target.getAttribute("action");
    const form = Object.fromEntries(new FormData(e.target, e.submitter));
    const [, , key, what] = action.slice(1).split("/");
    if (key) {
      const booking = booked[Number(key) - 1];
      if (what === "absagen") booking.cancelled = true; else booking.start = form.start;
      save();
      return go(`/t/${key}`);
    }
    const data = await language(form.lang);
    const typed = { name: form.name.trim().replace(/\s+/g, " "), phone: form.phone.trim() };
    if ("car" in form) typed.car = form.car.trim().replace(/\s+/g, " ");
    const errors = check(data, typed);
    if (errors.length) return details(form.lang, data, form, typed, errors);
    typed.phone = (typed.phone.startsWith("+") ? "+" : "") + typed.phone.replace(/\D/g, "");
    booked.push({ car: "", ...typed, service: form.service, start: form.start, lang: form.lang });
    save();
    go(`/t/${booked.length}`);
  });

  // --- Into the calendar of the phone ---
  addEventListener("click", async (e) => {
    const link = e.target.closest('a[href$="/termin.ics"]');
    if (!link) return;
    e.preventDefault();
    const booking = booked[Number(link.getAttribute("href").split("/")[2]) - 1];
    const { of } = await language(booking.lang);
    const from = utc(parse(booking.start));
    const text = fill(of[booking.service].ics, {
      key: crypto.randomUUID(), stamp: stamp(Date.now()), from: stamp(from), to: stamp(from + of[booking.service].minutes * MINUTE),
    });
    const iphone = /iPhone|iPad/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const file = document.createElement("a");
    file.href = iphone ? `data:text/calendar;charset=utf-8,${encodeURIComponent(text)}` : URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
    if (!iphone) file.download = "termin.ics";
    file.click();
  });

  addEventListener("hashchange", render);
  if (location.hash.length > 2) render();
})();
