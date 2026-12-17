/* App: hash router + page renderers. No framework, no build step.
 *
 * Layout: a top bar (menu, brand, search, theme), a side menu with every destination (a drawer on narrow
 * screens), then the page. Phones get a tab bar. The course player (#/learn/<week>/<item>) works like
 * Coursera: the course outline (units → weeks → items) on the left, the lesson on the right.
 * Week keys: "0" = the optional setup week, "1"…"78" = the dated weeks of months.js (12 units).
 * Items: overview, math (math first), v/<YouTube ID>, read, asg / asg2 / asg3 (assignment, applied track,
 * second track), p/<project id>, dsa, exit (unit exit test, in the unit's last week), wrap (self-check + ship it).
 *
 * Progress lives in Store (localStorage). Check ids: y:<YouTube ID> (watched), r:<url> (read),
 * a:<assignment>:done, w<week>:c:<i> (week task), w<week>:mp:<i> (math problem), setup:<i>,
 * pj:<project>:b:<i>, u<unit>:exit, wk:<week>:wrap, wk:<week>:shipped. Texts: sc:<week>:<i> = ok | miss
 * (self-check answers), ship:<week> (the post draft).
 */
(function () {
  "use strict";
  const P = window.PLAN;
  // Settings → Start date: every plan date and dated sentence moves with the start you choose (dates.js).
  const PD = PlanDates.apply(P, Store.setting("planStart", ""));
  const esc = MD.esc;
  const inl = MD.inline;
  const dur = MD.dur;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ------------------------------------------------------------ icons */
  const ICONS = {
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7.5a4 4 0 0 1 8 0V11"/>',
    play: '<path d="M8 5.8v12.4a.8.8 0 0 0 1.2.7l10-6.2a.8.8 0 0 0 0-1.4l-10-6.2A.8.8 0 0 0 8 5.8z" fill="currentColor" stroke="none"/>',
    doc: '<path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9.5 13h6M9.5 17h6"/>',
    book: '<path d="M4 19.5V5a2 2 0 0 1 2-2h14v15H6.5A2.5 2.5 0 0 0 4 20.5 2.5 2.5 0 0 0 6.5 23H20"/><path d="M8 7h8"/>',
    code: '<path d="M8.5 8L4.5 12l4 4M15.5 8l4 4-4 4M13.2 5.5l-2.4 13"/>',
    tool: '<path d="M14.7 6.3a4 4 0 0 0-5.3 5.3L3.5 17.5a1.4 1.4 0 0 0 2 2l5.9-5.9a4 4 0 0 0 5.3-5.3l-2.4 2.4-2.1-.5-.5-2.1z"/>',
    puzzle: '<path d="M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4z"/>',
    flag: '<path d="M5 21V4M5 4h12l-2.5 4.5L17 13H5"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7.5V12l3 2"/>',
    ext: '<path d="M14 4h6v6M20 4l-8.5 8.5M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
    spark: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/>',
    chevL: '<path d="M15 6l-6 6 6 6"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    chevD: '<path d="M6 9l6 6 6-6"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    bolt: '<path d="M13 3L5 14h6l-1 7 8-11h-6z"/>',
    sigma: '<path d="M18 5H6.5l6 7-6 7H18"/>',
    warn: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
    home: '<path d="M4 10.5L12 4l8 6.5V20a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10.5l5-3v9l-5-3"/>',
    layers: '<path d="M12 3.5l9 5-9 5-9-5z"/><path d="M3 13.5l9 5 9-5"/>',
    target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12h.01"/>',
    cards: '<rect x="3.5" y="7.5" width="13" height="13" rx="2"/><path d="M7.5 4h11a2 2 0 0 1 2 2v11"/>',
    map: '<path d="M9 4.5L3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5z"/><path d="M9 4.5v13M15 6.5v13"/>',
    building: '<path d="M4.5 21V4.5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1V21M14.5 9.5h4a1 1 0 0 1 1 1V21M3 21h18M8 8h3M8 12h3M8 16h3"/>',
    chart: '<path d="M4 20.5h16.5M6.5 17v-5M11 17V7M15.5 17v-8M20 17V4.5"/>',
    pen: '<path d="M4.5 19.5h4L19 9a2.1 2.1 0 0 0-3-3L5.5 16.5z"/><path d="M14 8l3 3"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5.5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V7M3 12.5h18"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    sliders: '<path d="M4 6.5h9M17 6.5h3M4 12h3M11 12h9M4 17.5h11M19 17.5h1"/><circle cx="15" cy="6.5" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17.5" r="2"/>',
    cap: '<path d="M2.5 9L12 4.5 21.5 9 12 13.5z"/><path d="M6.5 11v4.5c0 1.4 2.5 3 5.5 3s5.5-1.6 5.5-3V11M21.5 9v5"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.5v.5"/>',
    bell: '<path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.8h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    coffee: '<path d="M5 9.5h11v4.5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5z"/><path d="M16 10.5h1.5a2.5 2.5 0 0 1 0 5H16M8.5 3.5c0 1.2 1 1.6 1 3M12 3.5c0 1.2 1 1.6 1 3"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="m15.6 8.4-2.1 5.1-5.1 2.1 2.1-5.1z"/>',
    down: '<path d="M12 4v11"/><path d="m7 11 5 5 5-5"/><path d="M5 20h14"/>',
  };
  const icon = (n, cls) => `<svg class="ic${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;

  /* ------------------------------------------------------------ helpers */
  // An "i" button that opens a short explanation: what a control does and how to use it.
  const infoTip = (label, html) => `<details class="itip"><summary title="${esc(label)}"><span class="sr-only">${esc(label)}</span>${icon("info")}</summary><div class="itip-b" role="note">${html}</div></details>`;
  const parseD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const todayStr = () => Store.setting("simDate", "") || Store.today();
  const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const fmtDate = (s) => parseD(s).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const fmtDay = (s) => parseD(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const fmtDayY = (s) => parseD(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const monthLabel = (m) => PD.at("M" + m).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const DT = (iso, f) => PlanDates.one(parseD(iso), f); // plan dates in words: DT(P.meta.start, "Md") = "January 4"
  const DR = (a, b, f) => PlanDates.span(parseD(a), parseD(b), f);
  const SETUP_SPAN = () => DR(P.setup.start, P.setup.end, "rn");
  const fmtH = (h) => (h >= 1 ? (Math.round(h * 10) / 10) + " h" : Math.max(1, Math.round(h * 60)) + " min");
  const plural = (n, w, pl) => n + " " + (n === 1 ? w : pl || w + "s");

  function isoWeekKey(dateStr) {
    const d = parseD(dateStr);
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const w = Math.ceil(((t - y0) / 86400000 + 1) / 7);
    return t.getUTCFullYear() + "-W" + String(w).padStart(2, "0");
  }

  function chk(id, label, cls, name) {
    return `<label class="chk${cls ? " " + cls : ""}"><input type="checkbox" data-check="${esc(id)}"${name ? ` aria-label="${esc(name)}"` : ""} ${Store.isChecked(id) ? "checked" : ""}><span>${label}</span></label>`;
  }
  function setContext(title, text) {
    window.CURRENT_CONTEXT = { title, text: String(text || "").replace(/<[^>]+>/g, " ").replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").trim() };
    if (window.Tutor) Tutor.contextChanged();
  }
  function askBtn(label, prompt, mode, cls) {
    return `<button class="btn ${cls || "ghost"} sm ask" data-ask="${esc(prompt)}" data-mode="${esc(mode || "tutor")}">${icon("spark")} ${esc(label)}</button>`;
  }
  function progressBar(p, label) {
    return `<div class="pbar" role="progressbar" aria-label="Progress" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><div style="width:${p}%"></div></div>${label ? `<div class="pbar-l">${label}</div>` : ""}`;
  }
  const ring = (p) => `<svg class="ring" viewBox="0 0 36 36" aria-label="${p}% complete"><circle cx="18" cy="18" r="15" class="ring-bg"/>${p > 0 ? `<circle cx="18" cy="18" r="15" class="ring-fg" stroke-dasharray="${(p * 0.9425).toFixed(1)} 94.25"/>` : ""}${p >= 100 ? '<path d="M12 18.5l4 4 8-8.5" class="ring-ck"/>' : ""}</svg>`;
  const ext = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noopener">${t}</a>`;
  const ytUrl = (id) => "https://www.youtube.com/watch?v=" + id;

  /* ------------------------------------------------------------ course model */
  const lib = (id) => (P.lib && P.lib[id]) || [id, "", 0];

  // Short labels for the outline. YouTube titles carry series names ("Foundations for ML | Linear
  // Algebra | <the actual topic> [Lecture 3]"). A segment shared by several titles is a series name;
  // the first segment unique to one title is the topic. Keep a trailing [Lecture N] and a course code.
  const LEC = /\s*\[(?:Lecture|Lec\.?)\s*\d+\]\s*$/i;
  const COURSE = /\b(?:CS|EE)\s?\d{3}\b/;
  const segsOf = (t) => t.replace(LEC, "").split(/\s*\|\s*/).map((s) => s.trim()).filter(Boolean);
  const SEG = {};
  new Set(Object.values(P.lib || {}).map((x) => x[0])).forEach((t) => new Set(segsOf(t)).forEach((s) => (SEG[s] = (SEG[s] || 0) + 1)));
  function shortTitle(t) {
    const ss = segsOf(t);
    if (ss.length < 2) return t;
    const series = (s) => SEG[s] > 1 || COURSE.test(s) || /^(Spring|Summer|Fall|Autumn|Winter) \d{4}$/.test(s);
    const main = ss.find((s) => !series(s)) || ss[0];
    const code = COURSE.test(main) ? null : (ss.find((s) => COURSE.test(s)) || "").match(COURSE);
    const lec = (t.match(LEC) || [""])[0].trim();
    return (code ? code[0].replace(/\s/, "") + " · " : "") + main + (lec ? " " + lec : "");
  }

  const UNITS = P.units;
  const NWEEKS = UNITS.reduce((s, u) => s + u.weeks.length, 0);
  const LAST = UNITS[UNITS.length - 1];
  const PHASES = [[1, "Phase 1 · Interview-ready"], ["season", "Interview season"], [2, "Phase 2 · Mastery"]];
  const phaseName = (ph) => (PHASES.find((x) => x[0] === ph) || [0, ""])[1];
  const phaseUnits = (ph) => UNITS.filter((u) => u.phase === ph);
  const phaseEnd = (ph) => { const us = phaseUnits(ph); return us.length ? us[us.length - 1].end : LAST.end; };
  const WEEKS = [];
  const W = {};
  W["0"] = {
    key: "0", n: 0, u: 0, unit: null, title: P.setup.title, dates: P.setup.dates, start: P.setup.start, end: P.setup.end,
    core: P.setup.tasks, stretch: [], dsa: "10 warm-up problems", math: null, chk: [], ship: "",
    done: "Your machine is set up, from-scratch-ml runs its tests on every push, and your 20 hours are in your calendar",
    tid: (i) => "setup:" + i, sid: (i) => "setup:s:" + i, dd: (i) => "setup:dd:" + i, mp: (i) => "setup:mp:" + i,
  };
  WEEKS.push("0");
  UNITS.forEach((u) => u.weeks.forEach((w) => {
    W[w.k] = Object.assign({}, w, {
      key: w.k, u: u.n, unit: u, stretch: w.stretch || [], chk: w.chk || [], math: w.math || null,
      tid: (i) => `w${w.k}:c:${i}`, sid: (i) => `w${w.k}:s:${i}`, dd: (i) => `w${w.k}:dd:${i}`, mp: (i) => `w${w.k}:mp:${i}`,
    });
    WEEKS.push(w.k);
  }));
  const wkLabel = (k) => (k === "0" ? "Setup week" : "Week " + W[k].n);
  const wkLong = (k) => (k === "0" ? "Optional setup week" : `Week ${W[k].n} of ${NWEEKS} · Unit ${W[k].u}`);
  const wkShort = (k) => (k === "0" ? "Setup" : "W" + W[k].n);
  const unitOf = (n) => UNITS[n - 1];
  const modTitle = (n) => (n === 0 ? "Optional setup week" : unitOf(n).theme);
  const modWeeks = (n) => WEEKS.filter((k) => W[k].u === n);
  const MODS = [0].concat(UNITS.map((u) => u.n));
  const unitSpan = (n) => { if (n === 0) return SETUP_SPAN(); const ws = modWeeks(n); return `Weeks ${W[ws[0]].n}–${W[ws[ws.length - 1]].n}`; };
  const isExitWeek = (k) => k !== "0" && !!W[k].unit.exitAssignment && W[k].unit.weeks[W[k].unit.weeks.length - 1].k === k;
  const EXIT_OF = {};
  UNITS.forEach((u) => { if (u.exitAssignment) EXIT_OF[u.exitAssignment] = u; });
  // Old links (#/learn/<month>.<week>, #/module/<month>) go to the first week / unit that teaches that month's material.
  const MONTH_WEEK = { 1: 1, 2: 8, 3: 14, 4: 20, 5: 26, 6: 30, 7: 33, 8: 41, 9: 44, 10: 47 };
  const MONTH_UNIT = { 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 7, 9: 8, 10: 9 };

  // course.js lines: "[?][m:]<YouTube ID> | [{f:concept} or {d:concept}] note"
  const WATCH = {};
  const VW = {}; // video id → [{key, opt}]
  const CV = {}; // concept → { f: [{id, key}], d: [{id, key}] }: its Fix and Deepen videos
  WEEKS.forEach((k) => {
    WATCH[k] = (P.watch[k] || []).map((line) => {
      let s = line.trim(), opt = false, math = false;
      if (s[0] === "?") { opt = true; s = s.slice(1); }
      if (s.startsWith("m:")) { math = true; s = s.slice(2); }
      const [id0, ...rest] = s.split("|");
      const id = id0.trim();
      let note = rest.join("|").trim(), tag = null;
      const mt = note.match(/^\{([fd]):([\w-]+)\}\s*/);
      if (mt) { tag = { kind: mt[1], c: mt[2] }; note = note.slice(mt[0].length); }
      const L = lib(id);
      return { id, note, opt, math, tag, title: L[0], ch: L[1], sec: L[2] || 0 }; // 0 = length unknown (validate.mjs requires it for week videos)
    });
    WATCH[k].forEach((v) => {
      (VW[v.id] = VW[v.id] || []).push({ key: k, opt: v.opt });
      if (v.tag) {
        const c = CV[v.tag.c] || (CV[v.tag.c] = { f: [], d: [] });
        if (!c[v.tag.kind].some((x) => x.id === v.id)) c[v.tag.kind].push({ id: v.id, key: k });
      }
    });
  });
  const CONCEPTS = P.concepts || {};
  const AREAS = P.conceptAreas || {};
  const conceptName = (c) => (CONCEPTS[c] || [c])[0];
  const OC = P.opencv || { parts: [], spine: [], lessons: [] }; // the OpenCV side course (opencv.js)
  const ocDone = (l) => Store.isChecked("oc:" + l.id);
  const ocNum = (l) => OC.lessons.indexOf(l) + 1;
  const ocVideos = () => Array.from(new Set(OC.spine.map((s) => s.id).concat(OC.lessons.flatMap((l) => l.v || []))));
  const CHOME = {}; // concept → the first week whose self-check asks about it
  WEEKS.forEach((k) => W[k].chk.forEach(([, c]) => { if (!CHOME[c]) CHOME[c] = k; }));
  const ctag = (t) => `<a class="ctag ${t.kind === "f" ? "fix" : "deep"}" href="#/depth/${esc(t.c)}" title="${t.kind === "f" ? "Fix: watch it if you're stuck on this concept" : "Deepen: after the week, to go further"}">${t.kind === "f" ? "Fix" : "Deepen"} · ${esc(conceptName(t.c))}</a>`;

  const PROJ_BY_WEEK = {};
  P.projects.forEach((p) => p.weeks.forEach((k) => (PROJ_BY_WEEK[k] = PROJ_BY_WEEK[k] || []).push(p)));
  const findAssign = (id) => P.assignments.find((a) => a.id === id);
  const findProject = (id) => P.projects.find((p) => p.id === id);
  const asgKits = (a) => a.kits || (a.kit ? [a.kit] : []);
  const readings = (k) => P.readings[k] || [];
  const parseProb = (s) => { const [name, slug, diff] = s.split("|"); return { name, slug, diff }; };
  const dsaGroups = (k) => P.dsa.filter((g) => g.wk === k);
  const allProbs = () => P.dsa.flatMap((g) => g.items.map((s) => Object.assign({ wk: g.wk, topic: g.topic }, parseProb(s))));
  const probUnit = (p) => (W[p.wk] ? W[p.wk].u : 0);
  const asgWeekKey = (a) => (W[a.wk] ? a.wk : "0");
  const isExitAsg = (a) => !!EXIT_OF[a.id];
  const asgSlug = (a) => { const w = W[asgWeekKey(a)]; return isExitAsg(a) ? "exit" : w.track === a.id ? "asg2" : w.track2 === a.id ? "asg3" : "asg"; };
  const TOPICS = P.topics || [];
  const DEMAND = { now: ["now", "Asked now"], next: ["next", "Next wave"], core: ["base", "Core"] };
  const demandTag = (d) => `<span class="tag ${(DEMAND[d] || DEMAND.core)[0]}">${(DEMAND[d] || DEMAND.core)[1]}</span>`;
  const topicsForKits = (kits) => TOPICS.filter((t) => t.kit && kits.includes(t.kit));
  const topicLinks = (ts) => ts.map((t) => `<a href="#/topics/${t.id}">${esc(t.t)}</a>`).join(" · ");

  /* Your Notion notes (notes.js): listed under their topics and on the My notes page. A card links to a note
     when it was made from it (n: "<note id>" in cards.js) or the note lists the card's question. */
  const NOTES = P.notes || [];
  const NOTION = "https://app.notion.com/p/";
  const NOTE_DECK = "From my notes";
  const noteById = {}, notesOfQ = {}, notesOfTopic = {};
  NOTES.forEach((n) => {
    noteById[n.id] = n;
    (n.cards || []).forEach((q) => (notesOfQ[q] = notesOfQ[q] || []).push(n));
    n.topics.forEach((id) => (notesOfTopic[id] = notesOfTopic[id] || []).push(n));
  });
  const cardNotes = (c) => { const out = c.n && noteById[c.n] ? [noteById[c.n]] : []; (notesOfQ[c.q] || []).forEach((n) => out.includes(n) || out.push(n)); return out; };
  const noteLink = (n) => `<a href="${NOTION + n.nid}" target="_blank" rel="noopener">${esc(n.t)}<span class="sr-only"> (opens in Notion)</span></a>`;

  /* Weekly projects (weekly.js): one per week, three levels. Level 1 steps count toward the week. */
  const WPJ = P.weekProjects || {};
  const SKILLS = P.skills || [];
  const SKILL = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
  const SKILL_AREAS = P.skillAreas || {};
  const wpId = (k, lvl, i) => `wp:${k}:${lvl}:${i}`;
  const wpProg = (k, lvl) => { const p = WPJ[k]; return prog(p ? (p["l" + (lvl || 1)] || []).map((_, i) => wpId(k, lvl || 1, i)) : []); };
  const skillChip = (id) => SKILL[id] ? `<a class="chip sm skill ${SKILL[id].area}" href="#/skills/${id}">${esc(SKILL[id].name)}</a>` : "";

  /* Concept or code-along: a concept video is watched with a paper notebook, a code-along with the editor open. */
  const CODE_RE = /\b(cod(e|es|ing|ed)\b|code-?along|implement(s|ing|ation|ed)?\b|let'?s (build|reproduce|code|write)|in (pytorch|numpy|python|jax|triton)\b|pytorch|tutorial|hands[- ]on|notebook|triton|full code|from scratch in)/i;
  function vkind(v) {
    if (v.math) return "math";
    if (/\(code-along\)/i.test(v.note)) return "code";
    if (/^\s*NNFS L\d/.test(v.note)) return "code";
    if (/^(Stanford Online|MIT OpenCourseWare|3Blue1Brown|StatQuest|Yannic Kilcher|Jakob Foerster|Hello Interview)/.test(v.ch) || /How I use LLMs/.test(v.title)) return "concept";
    if (/^(Andrej Karpathy)$/.test(v.ch) && !/CS231n/.test(v.title)) return "code";
    if (/^Sebastian Raschka$/.test(v.ch)) return "code";
    return CODE_RE.test(v.title) ? "code" : "concept";
  }
  const KIND_LABEL = { math: "Math", code: "Code-along", concept: "Concept" };
  const kindTag = (v) => { const k = vkind(v); return `<span class="vk ${k}">${KIND_LABEL[k]}</span>`; };

  /* The 20-hour week: math videos, 1 h of problems, the course videos, DSA 2 h, Sunday 1 h; the project gets the rest. */
  const hrs = (vs) => vs.reduce((s, v) => s + v.sec, 0) / 3600;
  function weekBudget(k) {
    if (k === "0") return null;
    const w = W[k], core = WATCH[k].filter((v) => !v.opt);
    const math = hrs(core.filter((v) => v.math)), concept = hrs(core.filter((v) => vkind(v) === "concept")), code = hrs(core.filter((v) => vkind(v) === "code"));
    const probs = w.math && (w.math.p || []).length ? 1 : 0, dsa = 2, sunday = 1;
    const build = Math.max(3, Math.round((20 - math - concept - code - probs - dsa - sunday) * 2) / 2);
    const theory = math + concept, hands = code + probs + build + dsa;
    return { math, concept, code, probs, dsa, sunday, build, theory, hands, total: theory + hands + sunday };
  }

  function weekItems(k, withOpt) {
    const w = W[k], it = [];
    it.push({ t: "overview", slug: "overview", title: k === "0" ? "Setup overview" : "Week overview", ic: "doc" });
    if (w.math) it.push({ t: "math", slug: "math", pre: "Math first", title: w.math.t, ic: "sigma", meta: plural((w.math.p || []).length, "problem") });
    const seen = {};
    const vi = (v) => {
      let short = shortTitle(v.title);
      seen[short] = (seen[short] || 0) + 1;
      if (seen[short] > 1) short += ` (part ${seen[short]})`; // two uploads share one title
      return { t: "video", slug: "v/" + v.id, id: v.id, title: v.title, short, ch: v.ch, sec: v.sec, note: v.note, opt: v.opt, math: v.math, tag: v.tag, ic: "play", meta: (v.math ? "Math · " : "") + (v.sec ? dur(v.sec) : "") };
    };
    WATCH[k].filter((v) => !v.opt).forEach((v) => it.push(vi(v)));
    if (withOpt) WATCH[k].filter((v) => v.opt).forEach((v) => it.push(vi(v)));
    if (readings(k).length) it.push({ t: "read", slug: "read", title: "Readings", ic: "book", meta: plural(readings(k).length, "item") });
    const wp = WPJ[k];
    if (wp) { const b = weekBudget(k); it.push({ t: "wproj", slug: "project", pre: "Project", title: wp.t, ic: "tool", meta: b ? "Level 1 ≈ " + fmtH(b.build) : "" }); }
    const a = findAssign(w.assignment);
    if (a) it.push({ t: "asg", slug: "asg", pre: "Assignment", title: a.title, ic: "code", meta: "≈ " + a.hours + " h", a });
    const ta = findAssign(w.track);
    if (ta) it.push({ t: "asg", slug: "asg2", pre: "Applied track", title: ta.title, ic: "code", meta: "≈ " + ta.hours + " h", a: ta });
    const t2 = findAssign(w.track2);
    if (t2) it.push({ t: "asg", slug: "asg3", pre: t2.track ? "Applied track" : "Also this week", title: t2.title, ic: "code", meta: "≈ " + t2.hours + " h", a: t2 });
    (PROJ_BY_WEEK[k] || []).forEach((p) => it.push({ t: "proj", slug: "p/" + p.id, pre: "Project", title: p.title, ic: "tool", p }));
    it.push({ t: "dsa", slug: "dsa", pre: "DSA", title: w.dsa || "practice", ic: "puzzle" });
    if (isExitWeek(k)) it.push({ t: "exit", slug: "exit", title: `Unit ${w.u} exit test`, ic: "flag" });
    if (k !== "0") { const nc = weekCardList(+w.n).length; if (nc) it.push({ t: "cards", slug: "cards", pre: "Flashcards", title: "This week's flashcards", ic: "cards", meta: plural(nc, "card") }); }
    it.push({ t: "wrap", slug: "wrap", title: k === "0" ? "Wrap-up: done when…" : "Self-check + ship it", ic: "check" });
    return it;
  }

  function projProg(p) {
    const ids = p.build.map((_, i) => `pj:${p.id}:b:${i}`);
    const done = ids.filter((i) => Store.isChecked(i)).length;
    return { done, total: ids.length, p: pct(done, ids.length) };
  }
  function itemDone(k, it) {
    const w = W[k];
    switch (it.t) {
      case "overview": return w.core.length > 0 && w.core.every((_, i) => Store.isChecked(w.tid(i)));
      case "math": { const ps = w.math.p || []; return ps.length ? ps.every((_, i) => Store.isChecked(w.mp(i))) : WATCH[k].filter((v) => v.math && !v.opt).every((v) => Store.isChecked("y:" + v.id)); }
      case "video": return Store.isChecked("y:" + it.id);
      case "read": return readings(k).every((r) => Store.isChecked("r:" + r.u));
      case "asg": return Store.isChecked("a:" + it.a.id + ":done");
      case "proj": { const pp = projProg(it.p); return pp.total > 0 && pp.done === pp.total; }
      case "wproj": { const pp = wpProg(k, 1); return pp.total > 0 && pp.done === pp.total; }
      case "dsa": { const ps = dsaGroups(k).flatMap((g) => g.items.map(parseProb)); return ps.length ? ps.every((p) => Store.dsa(p.slug).done) : Store.isChecked("wk:" + k + ":dsa"); }
      case "exit": return Store.isChecked(`u${w.u}:exit`);
      case "wrap": return Store.isChecked("wk:" + k + ":wrap");
      case "cards": { const cs = weekCardList(+w.n); return cs.length > 0 && cs.every((c) => Store.card(c.id)); }
    }
    return false;
  }
  function weekUnits(k) {
    const w = W[k], ids = [];
    WATCH[k].forEach((v) => { if (!v.opt) ids.push("y:" + v.id); });
    if (w.math) (w.math.p || []).forEach((_, i) => ids.push(w.mp(i)));
    w.core.forEach((_, i) => ids.push(w.tid(i)));
    if (WPJ[k]) WPJ[k].l1.forEach((_, i) => ids.push(wpId(k, 1, i)));
    [w.assignment, w.track, w.track2].forEach((id) => { if (id) ids.push("a:" + id + ":done"); });
    if (isExitWeek(k)) ids.push(`u${w.u}:exit`);
    ids.push("wk:" + k + ":wrap");
    return ids;
  }
  function prog(ids) { const done = ids.filter((i) => Store.isChecked(i)).length; return { done, total: ids.length, p: pct(done, ids.length) }; }
  const weekProg = (k) => prog(weekUnits(k));
  const modProg = (n) => prog(modWeeks(n).flatMap(weekUnits));
  const courseProg = () => prog(WEEKS.flatMap(weekUnits));
  const coreVideoHours = (k) => WATCH[k].filter((v) => !v.opt).reduce((s, v) => s + v.sec, 0) / 3600;

  function currentPhase() {
    const t = todayStr();
    if (t < P.setup.start) return { kind: "before", days: daysBetween(t, P.setup.start), startDays: daysBetween(t, P.meta.start) };
    if (t < P.meta.start) return { kind: "setup", startDays: daysBetween(t, P.meta.start) };
    if (t > LAST.end) return { kind: "after" };
    return { kind: "week" };
  }
  function currentKey() {
    const t = todayStr();
    if (t < P.meta.start) return "0";
    const started = WEEKS.slice(1).filter((k) => W[k].start <= t);
    return started.length ? started[started.length - 1] : "0";
  }
  function resumeItem(k) {
    const items = weekItems(k).filter((it) => !it.opt);
    return items.find((it) => !["overview", "wrap"].includes(it.t) && !itemDone(k, it)) || (itemDone(k, items[items.length - 1]) ? items[0] : items[items.length - 1]);
  }
  const learnHref = (k, slug) => `#/learn/${k}/${slug || "overview"}`;
  const weekOffset = (k, back) => { const i = WEEKS.indexOf(k); return i - back >= 1 && i - back < WEEKS.length ? WEEKS[i - back] : null; };

  /* Urgency: every week is due on its Sunday. pace() compares your progress with the calendar. */
  function dueText(k) {
    if (k === "0") return "Optional setup week · " + esc(W[k].dates);
    const w = W[k], t = todayStr();
    if (t < w.start) return `${wkLong(k)} · starts ${fmtDay(w.start)} · due ${fmtDay(w.end)}`;
    const left = daysBetween(t, w.end);
    const when = left < 0 ? `<b class="late">${plural(-left, "day")} overdue</b>` : left === 0 ? '<b class="late">due today</b>' : `<b>${plural(left, "day")} left</b>`;
    return `${wkLong(k)} · due ${fmtDay(w.end)} · ${when}`;
  }
  function phaseLeft(ph) {
    const end = phaseEnd(ph), d = daysBetween(todayStr(), end);
    return `${phaseName(ph)} ends ${fmtDayY(end)}${d >= 0 ? ` (${plural(d, "day")})` : ""}`;
  }
  function pace() {
    const t = todayStr();
    let exp = 0, tot = 0, done = 0;
    const behind = [];
    WEEKS.slice(1).forEach((k) => {
      const w = W[k], ids = weekUnits(k), d = ids.filter((i) => Store.isChecked(i)).length;
      tot += ids.length; done += d;
      if (w.end < t) { exp += ids.length; if (d < ids.length) behind.push(k); }
      else if (w.start <= t) exp += (ids.length * (daysBetween(w.start, t) + 1)) / 7;
    });
    return { exp: pct(exp, tot), done: pct(done, tot), behind };
  }
  function paceBlock() {
    if (currentPhase().kind !== "week") return "";
    const pc = pace();
    const st = pc.behind.length
      ? `<span class="pace-bad">${icon("warn")} Behind: ${plural(pc.behind.length, "past week")} not finished</span>`
      : `<span class="pace-ok">${icon("check")} On pace</span>`;
    return `<div class="pace" title="The marker is where the calendar says you should be today">
      <div class="pace-bar"><div class="pace-done" style="width:${pc.done}%"></div><div class="pace-exp" style="left:${pc.exp}%"></div></div>
      <div class="pace-l">${st}<span>You: ${pc.done}% of the course · the calendar: ${pc.exp}%</span></div></div>`;
  }
  function behindPanel() {
    if (currentPhase().kind !== "week") return "";
    const { behind } = pace();
    if (!behind.length) return "";
    const k = currentKey();
    const nextReview = WEEKS.slice(WEEKS.indexOf(k)).find((kk) => W[kk].review);
    return `<section class="panel behind">${icon("warn")}<div><h3>Behind schedule: ${plural(behind.length, "week")} past its due date</h3>
      <div class="topic-chips">${behind.slice(0, 8).map((kk) => { const p = weekProg(kk); return `<a class="chip" href="${learnHref(kk, resumeItem(kk).slug)}">${wkShort(kk)} · ${p.done}/${p.total}</a>`; }).join("")}${behind.length > 8 ? `<span class="pill">+${behind.length - 8} more</span>` : ""}</div>
      <p class="small">Don't redo everything. Finish the math problems, the assignment and the self-check of the oldest week first; optional videos can wait.${nextReview ? ` Your next catch-up buffer is <a href="${learnHref(nextReview)}">${wkLabel(nextReview)} (review week, due ${fmtDay(W[nextReview].end)})</a>.` : ""}</p><div class="btn-row"><a class="btn primary sm" href="#/report">${icon("cal")} Your catch-up plan</a><a class="btn ghost sm" href="#/s/schedule">Rules for falling behind</a></div></div></section>`;
  }
  const pad2 = (m) => String(m).padStart(2, "0");
  // Non-AI month m is the m-th calendar month of the plan (month 1 = the month week 1 starts in).
  const nonAIym = (x) => ymd(PD.at("M" + x.m)).slice(0, 7);
  const nonAINow = (t) => (P.nonAI || []).find((x) => t.slice(0, 7) === nonAIym(x));
  const nonAIBetween = (a, b) => (P.nonAI || []).filter((x) => `${nonAIym(x)}-01` <= b && `${nonAIym(x)}-31` >= a);

  /* Tier-1 companies (tier1.js): sectors, AI/ML and software domains, and how much AI/ML their coding rounds carry. */
  const T1 = P.tier1 || [], T1BY = {};
  T1.forEach((c) => (T1BY[c.id] = c));
  const SECTORS = P.sectors || [];
  const sectorName = (id) => (SECTORS.find((s) => s.id === id) || { n: id }).n;
  const DOMS = P.domains || { ml: {}, sw: {} };
  const domName = (kind, k) => (DOMS[kind] || {})[k] || k;
  const AI_LEVEL = { 3: "AI is the product", 2: "ML-heavy teams", 1: "Software-first" };
  const AI_HELP = {
    3: "Expect ML coding from scratch and ML system design in the loop, whatever the team.",
    2: "ML design for ML roles, ML coding for MLE and research roles; DSA for everyone.",
    1: "Coding rounds are mostly DSA and software design; ML roles add ML design and ML coding in their domain.",
  };
  const DIFFN = { E: "Easy", M: "Medium", H: "Hard" };
  const coOptions = (sel, all) => `<option value="">${all}</option>` + SECTORS.map((s) => `<optgroup label="${esc(s.n)}">${T1.filter((c) => c.s === s.id).map((c) => `<option value="${c.id}"${c.id === sel ? " selected" : ""}>${esc(c.n)}</option>`).join("")}</optgroup>`).join("");
  const domOptions = (sel, all, kinds) => `<option value="">${all}</option>` + (kinds || ["ml", "sw"]).map((k) => `<optgroup label="${k === "ml" ? "AI/ML domains" : "Software domains"}">${Object.entries(DOMS[k] || {}).map(([d, n]) => `<option value="${k}:${d}"${sel === k + ":" + d ? " selected" : ""}>${esc(n)}</option>`).join("")}</optgroup>`).join("");

  /* SRS (simplified SM-2). Every card has a plan week (w): new cards arrive in plan order, week 1 first.
     cards-meta.js holds the week, level and domains of the cards in cards.js; the week self-checks with their
     model answers join as the "Self-checks" deck. Filters (deck, company, domain, weeks) narrow what you review. */
  const CHECK_DECK = "Self-checks";
  const CMETA = P.cardMeta || [];
  const BUILT_CARDS = P.cards.map((c, i) => {
    const m = CMETA[i];
    return Object.assign({ id: "c" + i }, c, m ? { w: m[0], lvl: m[1], dom: m[2], sw: m[3] || [], co: m[4] || [] } : { w: c.w || 0, lvl: c.lvl || 1, dom: c.dom || [], sw: c.sw || [], co: c.co || [] });
  });
  const ckMeta = (c) => { const M = P.checkCardMeta || { areas: {}, concepts: {} }; return M.concepts[c] || M.areas[(CONCEPTS[c] || [])[1]] || [1, []]; };
  const CHECK_CARDS = [];
  WEEKS.forEach((k) => {
    if (k === "0") return;
    W[k].chk.forEach(([q, c], i) => {
      const a = ((P.checkAnswers || {})[k] || [])[i];
      if (!a) return;
      const m = ckMeta(c);
      CHECK_CARDS.push({ id: `k${k}.${i}`, d: CHECK_DECK, q, a, w: +W[k].n, wk: k, lvl: m[0], dom: m[1], sw: [], co: [], cid: c, multi: true });
    });
  });
  // Your own cards carry the week you made them in (older ones: week 0, so they come first).
  // GenAI course flashcards: their own deck, scheduled like the rest. They never appear in the research weeks' lists.
  const GENAI_DECK = (P.genai && P.genai.deck) || "GenAI course";
  const GENAI_CARDS = [];
  ((P.genai && P.genai.weeks) || []).slice().sort((a, b) => a.n - b.n).forEach((w) => (w.cards || []).forEach(([q, a]) => GENAI_CARDS.push({ id: "g" + GENAI_CARDS.length, d: GENAI_DECK, q, a, w: 0, lvl: 1, dom: [], sw: [], co: [], course: "genai", gw: w.n })));
  const allCards = () => BUILT_CARDS.concat(CHECK_CARDS, GENAI_CARDS, Store.state.customCards.map((c) => Object.assign({ w: 0, lvl: 0, dom: [], sw: [], co: [] }, c)));
  const fcState = { deck: "All", current: null, shown: false, q: "" };
  // A card's review state: never seen, due today, or scheduled for later.
  const cardState = (c) => { const s = Store.card(c.id); return !s ? "new" : s.due <= todayStr() ? "due" : "later"; };
  const cardStateTxt = (c) => { const s = Store.card(c.id); return !s ? "New" : s.due <= todayStr() ? "Due today" : "Next " + fmtDay(s.due); };
  const weekCardList = (n) => allCards().filter((c) => !c.course && (c.w || 0) === n);
  // One card with its answer a click away (browse, the week's flashcards step, flashbacks, notes).
  function fbCard(c, o) {
    o = o || {};
    const st = cardState(c), notes = cardNotes(c);
    return `<details class="fb-card"${o.search ? ` data-t="${esc(norm(c.q + " " + c.a + " " + c.d))}"` : ""}><summary>${o.deck === false ? "" : `<span class="pill">${esc(c.d)}</span>`}<span class="fb-cq">${inl(c.q)}</span>${o.week && c.w ? `<span class="pill">Week ${c.w}</span>` : ""}<span class="fc-st ${st}">${esc(cardStateTxt(c))}</span></summary>
      <div class="sol-body">${cardAns(c)}
        ${c.wk ? `<p class="fc-src">${icon("check")}<span>From the <a href="${learnHref(c.wk, "wrap")}">${wkLabel(c.wk)} self-check</a></span></p>` : ""}
        ${notes.length && o.notes !== false ? `<p class="fc-src">${icon("doc")}<span>Your note: ${notes.map(noteLink).join(" · ")}</span></p>` : ""}
        ${String(c.id).startsWith("u") ? `<button class="btn ghost xs" data-delcard="${esc(c.id)}">${icon("x")} Delete my card</button>` : ""}</div></details>`;
  }
  const curWeekN = () => { const k = currentKey(); return k === "0" ? 1 : +W[k].n; };
  const P1_END = (() => { const us = UNITS.filter((u) => u.phase === 1), ws = us.length ? us[us.length - 1].weeks : []; return ws.length ? +ws[ws.length - 1].n : 46; })();
  // A card belongs to a company's set when the company is named on it, or its level is within the company's AI level,
  // or one of its domains is one of the company's domains (the same rule as the drills).
  const coCard = (c, co) => (c.co && c.co.length ? c.co.includes(co.id) : (c.lvl || 0) <= co.ai || (c.dom || []).some((d) => co.mlT.includes(d)) || (c.sw || []).some((d) => co.swT.includes(d)));
  const domCard = (c, dom) => { const [kind, k] = dom.split(":"); return ((kind === "sw" ? c.sw : c.dom) || []).includes(k); };
  const fcFilter = () => ({ co: T1BY[Store.setting("fcCo", "")] ? Store.setting("fcCo", "") : "", dom: Store.setting("fcDom", ""), wk: Store.setting("fcWk", "upto") });
  // The weeks filter: "upto" your current week, "p1" Phase 1, "all", or "w<n>" one week. Up-to and Phase 1
  // only hold back NEW cards: a card you already review stays in your reviews.
  const weekOk = (c, wk) => c.course ? wk === "all" : wk === "upto" ? (c.w || 0) <= curWeekN() : wk === "p1" ? (c.w || 0) <= P1_END : /^w\d+$/.test(wk) ? (c.w || 0) === +wk.slice(1) : true;
  function dueCards(deck, f) {
    const t = todayStr();
    deck = deck || "All"; f = f || fcFilter();
    if (deck === GENAI_DECK) f = Object.assign({}, f, { wk: "all" }); // the GenAI deck is never limited by the research weeks
    const co = f.co && T1BY[f.co], one = /^w\d+$/.test(f.wk);
    const scope = allCards().filter((c) => (!c.course || f.wk === "all") && (deck === "All" || (deck === NOTE_DECK ? cardNotes(c).length : c.d === deck)) && (!co || coCard(c, co)) && (!f.dom || domCard(c, f.dom)) && (!one || weekOk(c, f.wk)));
    const byWeek = (a, b) => (a.w || 0) - (b.w || 0); // a stable sort: file order within a week
    const dueOf = (c) => Store.card(c.id).due;
    const due = scope.filter((c) => { const s = Store.card(c.id); return s && s.due <= t; }).sort((a, b) => (dueOf(a) < dueOf(b) ? -1 : dueOf(a) > dueOf(b) ? 1 : byWeek(a, b)));
    const newLimit = Store.setting("newPerDay", 10);
    const newToday = Object.values(Store.state.cards).filter((s) => s.first === t).length;
    const fresh = scope.filter((c) => !Store.card(c.id) && weekOk(c, f.wk)).sort(byWeek).slice(0, Math.max(0, newLimit - newToday));
    return { due, fresh, all: scope.filter((c) => Store.card(c.id) || weekOk(c, f.wk)) };
  }
  function gradeCard(id, g) {
    const t = todayStr();
    const s = Object.assign({ reps: 0, ease: 2.5, interval: 0, first: t }, Store.card(id) || {});
    if (g === 0) { s.reps = 0; s.interval = 0; s.ease = Math.max(1.3, s.ease - 0.2); }
    else {
      s.reps += 1;
      if (s.reps === 1) s.interval = g === 5 ? 3 : 1;
      else if (s.reps === 2) s.interval = g === 3 ? 3 : 6;
      else s.interval = Math.round(s.interval * (g === 3 ? 1.2 : g === 5 ? s.ease * 1.3 : s.ease));
      s.ease = Math.max(1.3, s.ease + (0.1 - (5 - g) * (0.08 + (5 - g) * 0.02)));
    }
    const d = parseD(t); d.setDate(d.getDate() + s.interval);
    s.due = ymd(d);
    Store.setCard(id, s);
  }
  function streak(obj) {
    let n = 0; const d = parseD(todayStr());
    if (!obj[todayStr()]) d.setDate(d.getDate() - 1);
    for (;;) { if (obj[ymd(d)]) { n++; d.setDate(d.getDate() - 1); } else break; }
    return n;
  }

  /* One-time upgrade of progress saved by the first version of the site. */
  function migrate() {
    if (Store.setting("migrated2", false)) return;
    const c = Store.state.checks;
    const old = {
      karpathy_deepdive: "7xTGNNLPyMI", b3_attention: "eMlx5fFNoYc", b3_facts: "9-Jl0dxWQs8", micrograd: "VMj-3S1tku0",
      makemore1: "PaCmpygFfXo", makemore2: "TCH_1BHY58I", makemore3: "P6sfmUTpUmc", makemore4: "q8SA3rM6ckI", makemore5: "t3YJ5hKiMQ0",
      buildgpt: "kCc8FmEb1nY", tokenizer: "zduSFxRajkE", gpt2: "l8pRSuU81PU", sq_gd: "sDv4f4s2SB8", sq_chain: "wl1myxrtQHQ",
      sq_mle: "XepXtl9YKwc", sq_ce: "6ArSys5qHAU", umar_transformer: "ISNdQcPhsts", umar_llama: "Mn_9W1nCFLo", umar_lora: "PXWYUTMt-AU",
      umar_dpo: "hvGa5Mba4c8", umar_rlhf: "qGyFrqc34yc", umar_quant: "0VdNflU08yA", umar_dist: "toUSzwR0EV8", umar_flash: "zy8ChVd_oTM",
      umar_vlm: "vAmKB7iPkWw", gpumode_l1: "LuhJEEJQgUM", fcc_cuda: "86FAWCzIe_4", rush_tts: "6PEJ96k1kiw", nanda_framework: "KV5gbOmHbjU",
      outlier_ddpm: "HoKDTa5jHvg", dwarkesh_sholto: "64lXQP6cs5M", dwarkesh_schulman: "Wo95ob_s_NI", lex_dario: "ugvHCXCOmm4",
    };
    Object.entries(old).forEach(([k, id]) => { if (c["v:" + k]) c["y:" + id] = c["v:" + k]; });
    Store.setSetting("migrated2", true);
  }

  /* ------------------------------------------------------------ shared components */
  const fileWarn = '<p class="note-warn">Videos can\'t play inside a page opened as a file. Start the site with start.bat / start.sh (or use the GitHub Pages link), or open the video on YouTube.</p>';
  function player(id, autoplay, start) {
    const L = lib(id);
    if (L[3] === "noembed") // the owner turned off playback on other sites (library.js marks these)
      return `<div class="player noembed">${thumb(id)}<div class="ne-box">
        <p class="ne-t">${esc(L[1] || "The channel")} only allows this video on youtube.com.</p>
        <a class="btn primary lg" href="${ytUrl(id)}${start > 0 ? "&t=" + Math.floor(start) + "s" : ""}" target="_blank" rel="noopener">${icon("play")} Watch on YouTube</a>
        <p class="ne-s">It opens in a new tab. Come back here for your notes, the tutor and "Mark as watched".</p></div></div>`;
    return `<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}?rel=0${autoplay ? "&autoplay=1" : ""}${start > 0 ? "&start=" + Math.floor(start) : ""}" title="${esc(lib(id)[0])}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${location.protocol === "file:" ? fileWarn : ""}`;
  }
  const thumb = (id) => `<img loading="lazy" src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" onerror="this.remove()">`;
  function watchBtn(id) {
    const w = Store.isChecked("y:" + id);
    return `<button class="btn ${w ? "ok" : "ghost"}" data-watch="${esc(id)}">${icon("check")} <span>${w ? "Watched" : "Mark as watched"}</span></button>`;
  }

  // Course videos of a week: a numbered list, one row each (title, kind, channel, length). Notes only where asked.
  function videoList(k, vids, notes) {
    return `<ol class="vlist">${vids.map((v) => { const on = Store.isChecked("y:" + v.id);
      return `<li class="vl-row${on ? " done" : ""}" data-st="y:${esc(v.id)}">
        <input type="checkbox" class="vl-ck" aria-label="Watched: ${esc(v.title)}" data-check="y:${esc(v.id)}" ${on ? "checked" : ""}>
        <div class="vl-main"><a class="vl-title" href="${learnHref(k, "v/" + v.id)}">${esc(v.title)}</a>
          <div class="vl-meta">${kindTag(v)}<span>${esc(v.ch)}</span>${v.sec ? `<span>${dur(v.sec)}</span>` : ""}${lib(v.id)[3] === "noembed" ? '<span class="yt-only">plays on YouTube</span>' : ""}</div>
          ${notes && v.note ? `<p class="vl-note">${inl(v.note)}</p>` : ""}</div></li>`; }).join("")}</ol>`;
  }
  // Any list of YouTube IDs: compact rows that play in a pop-up player.
  function videoRows(ids) {
    return `<div class="vrows">${ids.map((id) => {
      const L = lib(id), where = VW[id] && VW[id][0];
      return `<div class="vrow${Store.isChecked("y:" + id) ? " done" : ""}" data-st="y:${esc(id)}">
        <input type="checkbox" title="Watched" aria-label="Watched" data-check="y:${esc(id)}" ${Store.isChecked("y:" + id) ? "checked" : ""}>
        <a class="vr-title" href="${ytUrl(id)}" data-play="${esc(id)}">${icon("play")}<span>${esc(L[0])}</span></a>
        <span class="vr-meta">${esc(L[1])}${L[2] ? " · " + dur(L[2]) : ""}</span>
        ${where ? `<a class="chip sm" href="${learnHref(where.key, "v/" + id)}" title="Open in the course">${wkShort(where.key)}</a>` : ""}
      </div>`; }).join("")}</div>`;
  }
  const vchip = (id) => { const L = lib(id); return `<a class="vchip${Store.isChecked("y:" + id) ? " done" : ""}" data-st="y:${esc(id)}" href="${ytUrl(id)}" data-play="${esc(id)}">${icon("play")}<span><b>${esc(L[0])}</b><small>${esc(L[1])}${L[2] ? " · " + dur(L[2]) : ""}</small></span></a>`; };

  // Answers (solutions.js), each behind a toggle so the problem or question is tried first.
  const ansLines = (a) => String(a).split("\n").map((l) => `<p>${inl(l)}</p>`).join("");
  // Math problem i of week k: its checkbox, then the worked answer and the video where that derivation is worked on screen.
  function mathProbRow(k, i, p) {
    const s = ((P.solutions || {})[k] || [])[i];
    return `<div class="mprob">${chk(W[k].mp(i), inl(p))}${s ? `<details class="sol"><summary>${icon("plus")} Worked answer${s[0] ? " + the video that works it" : ""}</summary><div class="sol-body">${s[0] ? `<div class="sol-v"><span class="small muted">Worked on screen in</span>${vchip(s[0])}</div>` : ""}${ansLines(s[1])}</div></details>` : ""}</div>`;
  }
  function checkAnswer(k, i) {
    const a = ((P.checkAnswers || {})[k] || [])[i];
    return a ? `<details class="sol sc-ans"><summary>${icon("plus")} Model answer</summary><div class="sol-body">${ansLines(a)}</div></details>` : "";
  }
  // The worked experiment plans for the example flagships (flagship page, flagship project, weeks 43–46).
  function flagshipPlans() {
    const row = (t, v) => `<dt>${t}</dt><dd>${v}</dd>`;
    return (P.flagshipPlans || []).map((f, i) => `<details class="fplan"><summary>${icon("plus")} <span><b>${esc(f.spike)}:</b> ${esc((P.flagships[i] || {}).idea || f.q)}</span></summary>
      <dl class="fplan-dl">${row("Question", inl(f.q))}${row("Hypothesis", inl(f.hyp))}${row("Setup", inl(f.setup))}${row("Baselines", inl(f.base))}${row("Main experiment", inl(f.main))}
        ${row("Ablations", `<ol>${f.abl.map((a) => `<li>${inl(a)}</li>`).join("")}</ol>`)}${row("Metrics", inl(f.metric))}${row("Seeds and statistics", inl(f.seeds))}${row("Compute", inl(f.compute))}${row("Success looks like", inl(f.success))}${row("Plots for the write-up", inl(f.plots))}</dl>
      ${(f.v || []).length ? `<div class="vchips">${f.v.map(vchip).join("")}</div>` : ""}
      ${(f.r || []).length ? `<ul class="small fplan-r">${f.r.map((r) => `<li>${ext(r.u, esc(r.t))}</li>`).join("")}</ul>` : ""}
      ${askBtn("Adapt this plan to my idea", `Here is an example flagship plan (${f.spike}). Question: ${f.q}\nSetup: ${f.setup}\nAblations: ${f.abl.join(" | ")}\nCompute: ${f.compute}\n\nAdapt it to my idea and my 12 GB GPU, keeping baselines, seeds and a success criterion. My idea: `, "review")}</details>`).join("");
  }

  // videos.js entries (channels, playlists, talks): link rows with a search fallback
  function refRow(key) {
    const v = P.videos[key];
    if (!v) return `<div class="vrow missing">Missing video: ${esc(key)}</div>`;
    return `<div class="vrow"><input type="checkbox" title="Done" aria-label="Done" data-check="v:${esc(key)}" ${Store.isChecked("v:" + key) ? "checked" : ""}>
      <span class="vr-ref">${MD.videoLink(key)}</span>${v.len ? `<span class="pill">${esc(v.len)}</span>` : ""}${v.k === "playlist" || v.k === "channel" ? `<span class="pill">${v.k}</span>` : ""}</div>`;
  }

  function readingsList(list) {
    return `<ul class="rlist">${list.map((r) => `<li>${chk("r:" + r.u, `${ext(r.u, esc(r.t))}${r.n ? `<span class="r-note">${inl(r.n)}</span>` : ""}`)}</li>`).join("")}</ul>`;
  }

  function kitBlock(path) {
    const kit = P.kits && P.kits[path];
    if (!kit) return `<section class="panel"><h3>Starter kit</h3><p>Folder <code>${esc(path)}</code> in the repo.</p></section>`;
    return `<section class="panel kit"><div class="kit-h"><h3>${icon("code")} Starter kit <code>${esc(path)}/</code></h3>
      <span class="small muted">Copy into <code>from-scratch-ml/</code>, run <code>pytest -q</code> (all red), then make it green. Needs ${esc(kit.requires || "numpy, pytest")}.</span></div>
      <div class="tabs" role="tablist">${kit.files.map((f, i) => `<button class="tab${i === 0 ? " on" : ""}" data-tab="${i}" role="tab">${esc(f.name)}</button>`).join("")}</div>
      ${kit.files.map((f, i) => `<div class="tabpane" data-pane="${i}" ${i ? "hidden" : ""}>
        <div class="codewrap"><button class="copy-btn" data-copy>Copy</button><button class="copy-btn dl" data-download="${esc(f.name)}">Download</button><pre><code>${esc(f.content)}</code></pre></div></div>`).join("")}
    </section>`;
  }

  /* DSA */
  function probRow(p) {
    const s = Store.dsa(p.slug);
    const lc = "https://leetcode.com/problems/" + p.slug + "/";
    const vid = P.dsaVideo && P.dsaVideo[p.slug];
    const today = todayStr();
    const redo = s.redo && !s.redone ? (s.redo <= today ? `<span class="pill warn">redo due</span>` : `<span class="pill">redo ${esc(s.redo)}</span>`) : "";
    return `<div class="prob${s.done ? " done" : ""}">
      <input type="checkbox" data-dsa="${esc(p.slug)}" ${s.done ? "checked" : ""} title="Solved" aria-label="Solved">
      <a class="prob-name" href="${lc}" target="_blank" rel="noopener">${esc(p.name)}</a>
      <span class="diff ${p.diff}">${p.diff === "E" ? "Easy" : p.diff === "M" ? "Medium" : "Hard"}</span>
      ${redo}<span class="grow"></span>
      ${vid ? `<a class="btn ghost xs" href="${ytUrl(vid)}" data-play="${esc(vid)}" title="${esc(lib(vid)[1])} solution video. Watch only after a 25-minute attempt">${icon("play")} Solution</a>` : `<a class="btn ghost xs" href="${MD.ytSearch(p.name + " leetcode")}" target="_blank" rel="noopener">${icon("play")} Search</a>`}
      ${s.redo && !s.redone ? `<button class="btn ghost xs" data-redone="${esc(p.slug)}">Redone ✓</button>` : `<button class="btn ghost xs" data-redo="${esc(p.slug)}" title="Needed the solution: schedule a blank-file redo in 7 days">Redo in 7d</button>`}
      <button class="btn ghost xs ask" data-ask="${esc(`I'm solving LeetCode "${p.name}". Give me a first hint only (pattern + what to think about), no code.`)}" data-mode="tutor">${icon("spark")} Hint</button>
    </div>`;
  }
  function dsaGroupBlock(g, head) {
    const learn = (P.dsaLearn && P.dsaLearn[g.wk]) || [];
    return `<div class="dsa-group">${head ? `<h4>${head}</h4>` : ""}
      ${learn.length ? `<div class="dg-learn"><div class="dg-l">Learn the pattern first</div><div class="vchips">${learn.map(vchip).join("")}</div></div>` : ""}
      <div class="probs">${g.items.map((s) => probRow(parseProb(s))).join("")}</div></div>`;
  }

  function assignmentBody(a, inCourse) {
    const kits = asgKits(a);
    const list = (title, items, prefix) => items && items.length ? `<h3>${title}</h3>${prefix ? items.map((t, i) => chk(`a:${a.id}:${prefix}:${i}`, inl(t))).join("") : `<ul>${items.map((t) => `<li>${inl(t)}</li>`).join("")}</ul>`}` : "";
    const exitTest = isExitAsg(a) || /exit/i.test(a.title);
    return `<section class="panel asg">
        <p class="lead">${inl(a.goal)}</p>
        <div class="meta-row">${a.track ? '<span class="tag track">Applied track</span>' : ""}<span>${icon("clock")} ≈ ${a.hours} h</span>${kits.length ? `<span>${icon("code")} ${kits.length > 1 ? kits.length + " starter kits" : "Starter kit"} with tests</span>` : ""}${!inCourse ? `<a href="${learnHref(asgWeekKey(a), asgSlug(a))}">${icon("list")} Open in the course · ${wkLabel(asgWeekKey(a))}</a>` : ""}</div>
        ${topicsForKits(kits).length ? `<p class="small asg-topics">${icon("flag")} Interview topics this covers: ${topicLinks(topicsForKits(kits))}</p>` : ""}
        ${list("Tasks", a.tasks, "t")}
        ${list("Deliverables", a.deliverables)}
        ${list("Acceptance criteria", a.acceptance)}
        ${list("Break it (predict first, then run)", a.breakIt, "b")}
        ${list("Stretch", a.stretch, "s")}
        <div class="done-box">${chk("a:" + a.id + ":done", "<strong>Assignment complete</strong>")}</div>
        <textarea class="note" data-text="asg:${esc(a.id)}" placeholder="Notes: links to your repo/commit, results, surprises…">${esc(Store.getText("asg:" + a.id))}</textarea>
        <div class="btn-row">
          ${askBtn("I'm stuck: hint", `I'm working on the assignment "${a.title}". I'm stuck on: `, "tutor")}
          ${askBtn("Review my code", `Review my code for the assignment "${a.title}":\n\n\`\`\`python\n\n\`\`\``, "review")}
          ${askBtn("Explain a concept", `For the assignment "${a.title}", explain: `, "explain")}
          ${askBtn("Quiz me", `I finished the assignment "${a.title}". Quiz me to check I really understand it.`, "quiz")}
        </div>
        ${exitTest ? `<div class="timer-box"><span class="small muted">Exam timer</span><div class="timer" data-timer="asg-${esc(a.id)}" data-min="${Math.round(a.hours * 60)}"></div></div>` : ""}
      </section>
      ${kits.map(kitBlock).join("")}`;
  }

  const KIND = { build: "Build", replicate: "Paper replication", classic: "Classic (optional)", flagship: "Flagship" };
  function weeksLabel(ws) {
    if (!ws.length) return "";
    if (ws.length === 1) return wkShort(ws[0]);
    return wkShort(ws[0]) + " → " + wkShort(ws[ws.length - 1]);
  }
  function projectBody(p) {
    const list = (title, items, prefix) => items && items.length ? `<section class="panel"><h2>${title}</h2>${items.map((t, i) => chk(`pj:${p.id}:${prefix}:${i}`, inl(t))).join("")}</section>` : "";
    return `<div class="proj">
      ${list("Build it, from a blank file", p.build, "b")}
      ${p.kind === "flagship" && (P.flagshipPlans || []).length ? `<section class="panel"><h2>${icon("flag")} Worked experiment plans</h2><p class="small muted">One per example flagship. Start from the one in your spike.</p>${flagshipPlans()}</section>` : ""}
      <section class="panel targets"><h2>${icon("flag")} Targets: the numbers to hit</h2><ul>${p.target.map((t) => `<li>${inl(t)}</li>`).join("")}</ul></section>
      ${(p.paper || []).length ? `<section class="panel"><h2>${icon("book")} The paper</h2>${readingsList(p.paper)}</section>` : ""}
      ${(p.videos || []).length ? `<section class="panel"><h2>${icon("play")} Videos for this project</h2>${videoRows(p.videos)}</section>` : ""}
      ${(p.kits || []).map(kitBlock).join("")}
      ${list("Teach it", p.teach, "t")}
      ${list("Stretch", p.stretch, "s")}
      ${(p.refs || []).length ? `<section class="panel"><h2>Reference code: open only after yours works</h2><ul>${p.refs.map((r) => `<li>${ext(r.u, esc(r.t))}</li>`).join("")}</ul></section>` : ""}
      <section class="panel"><h2>Notes</h2>
        <textarea class="note" data-text="proj:${esc(p.id)}" placeholder="Repo link, results table, what broke, what you'd do differently…">${esc(Store.getText("proj:" + p.id))}</textarea>
        <div class="btn-row">
          ${askBtn("Plan my build", `I'm starting the project "${p.title}". Help me plan the build as milestones I can test, without writing the code for me. Build list: ${p.build.join("; ")}`, "tutor")}
          ${askBtn("I'm stuck", `I'm building "${p.title}" and I'm stuck on: `, "tutor")}
          ${askBtn("Review my results", `Review my results for "${p.title}". Targets: ${p.target.join("; ")}. My results: `, "review")}
          ${askBtn("Grill me on it", `Act as an interviewer at a frontier lab. Ask me hard follow-up questions about my "${p.title}" project.`, "interviewer")}
        </div></section>
    </div>`;
  }

  /* ------------------------------------------------------------ pages */
  const pages = {};

  /* ---- home */
  const SCHED = [
    ["Sunday", "5 h", "1 h blank-file rebuild (1 and 4 weeks ago) · 2 h project · 1 h self-check + ship-it post · 1 h DSA and next week's plan"],
    ["Monday", "2 h", "Math first: the week's math videos, then the problems by hand"],
    ["Tuesday", "2 h", "Course videos: concept videos with a paper notebook, code-alongs with the editor open"],
    ["Wednesday", "2 h", "Project, Level 1: from a blank file, until the kit's tests pass"],
    ["Thursday", "2 h", "DSA: two timed problems + the week's flashcards"],
    ["Friday", "2 h", "The rest of the videos and the readings; rebuild what you watched from a blank file"],
    ["Saturday", "5 h", "Project block: finish Level 1 (tests green, numbers in the README); Level 2 if you're on pace"],
  ];
  pages.home = function () {
    const ph = currentPhase();
    const t = todayStr();
    const k = currentKey(), w = W[k];
    const cp = courseProg(), wp = weekProg(k);
    const target = resumeItem(k);
    const dc = dueCards();
    const probs = allProbs().filter((p) => p.wk !== "0");
    const dsaDone = probs.filter((p) => Store.dsa(p.slug).done).length;
    const allCore = WEEKS.flatMap((kk) => WATCH[kk].filter((v) => !v.opt).map((v) => v.id));
    const watched = allCore.filter((id) => Store.isChecked("y:" + id)).length;
    const wpDone = WEEKS.filter((kk) => WPJ[kk] && wpProg(kk, 1).p === 100).length;
    const shipped = WEEKS.filter((kk) => Store.isChecked("wk:" + kk + ":shipped")).length;

    let head, status;
    if (ph.kind === "before") { head = `The setup week starts in ${plural(ph.days, "day")}`; status = `Optional, from ${DT(P.setup.start, "md")}. Week 1 starts Monday, ${fmtDayY(P.meta.start)}: Vizuara's neural networks from lecture 1, with the math beside it.`; }
    else if (ph.kind === "setup") { head = `Setup week: Week 1 starts in ${plural(ph.startDays, "day")}`; status = `Monday, ${fmtDayY(P.meta.start)}. Set up your machine and your 20-hour calendar first.`; }
    else if (ph.kind === "week") { head = `${wkLabel(k)}: ${w.title}`; status = `${dueText(k)}<br><span class="muted">${esc(phaseLeft(w.unit.phase))}</span>`; }
    else { head = `All ${NWEEKS} weeks are done`; status = "Write the retrospective and plan the next six months."; }

    const sched = SCHED[parseD(t).getDay()];
    const a1 = weekOffset(k, 1), a4 = weekOffset(k, 4);
    const nonai = nonAINow(t);
    const redo = redoList();
    const pb = paceBlock();
    const tile = (n) => { const mp = modProg(n), cur = W[k].u === n;
      return `<a class="tl${cur ? " cur" : ""}" href="${n === 0 ? learnHref("0") : "#/unit/" + n}"${cur ? ' aria-current="step"' : ""}><span class="tl-h">${n === 0 ? "Setup · " + PlanDates.MON3[parseD(P.setup.start).getMonth()] : `Unit ${n} · ${unitSpan(n).replace("Weeks", "weeks")}`}</span><span class="tl-t">${esc(modTitle(n))}</span>${progressBar(mp.p)}</a>`; };
    const kpi = (href, n, of, label) => `<li><a href="${href}"><b>${n}</b>${of !== null ? `<span class="kpi-of">/ ${of}</span>` : ""}<span class="kpi-l">${label}</span></a></li>`;

    setContext("Home", `Current: ${wkLabel(k)}: ${w.title}. ${w.math ? "Math: " + w.math.t + ". " : ""}Goals: ${w.core.join("; ")}`);
    return `
      <section class="hero">
        <p class="eyebrow">${fmtDate(t)}${Store.setting("simDate", "") ? " · simulated date (Settings)" : ""}</p>
        <h1>${esc(head)}</h1>
        <p class="hero-status">${status}</p>
        <p class="hero-start small muted">${icon("cal")} Week 1 ${t < P.meta.start ? "starts" : "started"} ${esc(fmtDayY(P.meta.start))} · the plan ends ${esc(fmtDayY(LAST.end))} · <a href="#/settings/start">Change the start date</a> · <a href="#/guide">How to use this site</a></p>
        <div class="hero-cta"><a class="btn primary lg" href="${learnHref(k, target.slug)}">${icon(target.t === "video" ? "play" : "chevR")} Continue: ${esc(itemLabel(target))}</a></div>
        ${pb || `<div class="hero-prog">${progressBar(cp.p)}<span>${cp.p}% of the course done</span></div>`}
      </section>
      <div class="home-grid">
        <div class="home-main">
          ${behindPanel()}
          <section class="panel week-card">
            <div class="panel-h"><h2>${k === "0" ? "Setup week" : "This week"}</h2><a href="${learnHref(k)}">Open the week ${icon("chevR")}</a></div>
            <p class="wc-t">${esc(w.title)}</p>
            <p class="muted">${esc(w.dates)}${w.review ? " · review week" : ""} · ${wp.done} of ${wp.total} done</p>
            ${budgetBlock(k, true)}
            ${stepList(k, weekSteps(k), false)}
          </section>
          ${k !== "0" ? `<section class="panel"><div class="panel-h"><h2>This week's habits</h2><a href="#/report">Weekly report ${icon("chevR")}</a></div>${habitsBlock(k)}</section>` : ""}
          <section class="panel"><div class="panel-h"><h2>The ${UNITS.length} units</h2><a href="#/course">Course outline ${icon("chevR")}</a></div>
            ${PHASES.map(([ph2, label]) => `<h3 class="tl-phase">${esc(label)} <span class="muted">until ${fmtDayY(phaseEnd(ph2))}</span></h3><div class="timeline">${ph2 === 1 ? tile(0) : ""}${phaseUnits(ph2).map((u) => tile(u.n)).join("")}</div>`).join("")}
          </section>
        </div>
        <aside class="home-side" aria-label="Today and your progress">
          <section class="panel today"><h2>${icon("cal")} Today: ${sched[0]}, ${sched[1]}</h2><p>${esc(sched[2])}</p>
            <details class="more"><summary>${icon("plus")} How the 20 hours are spread</summary><p class="small">2 h each weekday, 5 h on Saturday and on Sunday. Daily extras, not counted: 15 min flashcards · 5 min journal · 30 min non-AI video.${k !== "0" && w.unit.phase === "season" ? " Interview season: interviews and DSA come first; the Phase 2 work runs at half pace." : ""} Bad week? Protect the math, the flashcards and the Saturday project block; review weeks are your buffer.</p></details>
            <div class="btn-row"><a class="btn ghost sm" href="#/flashcards">Review ${plural(dc.due.length + dc.fresh.length, "card")}</a><a class="btn ghost sm" href="#/journal/${isoWeekKey(t)}">Learning journal</a><a class="btn ghost sm" href="#/night">${icon("moon")} Night journal</a></div></section>
          <section class="panel"><h2>Your progress</h2><ul class="kpis">
            ${kpi("#/library", watched, allCore.length, "core videos watched")}
            ${kpi("#/projects", wpDone, NWEEKS, "weekly projects at Level 1")}
            ${kpi("#/dsa", dsaDone, probs.length, "DSA problems solved")}
            ${kpi("#/scorecard", shipped, NWEEKS, "posts shipped")}
            ${kpi("#/flashcards", dc.due.length + dc.fresh.length, null, "flashcards due today")}
            ${kpi("#/journal", streak(Store.state.activity), null, "day streak")}</ul></section>
          ${k !== "0" && w.ship ? `<section class="panel"><h2>${icon("bolt")} Ship it this Sunday</h2><p>${inl(w.ship)}</p><a class="btn ghost sm" href="${learnHref(k, "wrap")}">Self-check + post draft</a></section>` : ""}
          ${k !== "0" ? `<section class="panel"><h2>Sunday blank-file rebuild</h2><ul class="plain">
            ${a1 ? `<li>1 week ago: <a href="${learnHref(a1)}">${esc(W[a1].title)}</a></li>` : ""}${a4 ? `<li>4 weeks ago: <a href="${learnHref(a4)}">${esc(W[a4].title)}</a></li>` : ""}${!a1 && !a4 ? "<li>Your first rebuild is next Sunday.</li>" : ""}</ul>
            <p class="small muted">Empty file, timer on, no notes. Can't do it? Re-study it.</p></section>` : ""}
          ${redo}
          ${nonai ? `<section class="panel"><h2>Non-AI this month: ${esc(nonai.theme)}</h2>${nonai.videos.map(refRow).join("")}<p class="small muted">Extract: ${esc(nonai.extract)}</p></section>` : ""}
        </aside>
      </div>`;
  };

  function redoList() {
    const t = todayStr();
    const due = allProbs().filter((p) => { const s = Store.dsa(p.slug); return s.redo && s.redo <= t && !s.redone; });
    return due.length ? `<section class="panel"><h2>DSA redo list (due)</h2><div class="probs">${due.map(probRow).join("")}</div></section>` : "";
  }

  /* ---- course home */
  pages.course = function () {
    const cp = courseProg();
    const k = currentKey();
    const last = Store.setting("lastLearn", "");
    const resume = last && W[last.split("/")[0]] ? "#/learn/" + last : learnHref(k, resumeItem(k).slug);
    const nCore = WEEKS.reduce((s, kk) => s + WATCH[kk].filter((v) => !v.opt).length, 0);
    const hrs = WEEKS.reduce((s, kk) => s + coreVideoHours(kk), 0);
    const nDsa = allProbs().filter((p) => p.wk !== "0").length;
    const nTrack = P.assignments.filter((a) => a.track).length;
    setContext("Course outline", MODS.map((n) => `${n === 0 ? "Setup" : "Unit " + n + " (" + unitSpan(n) + ")"}: ${modTitle(n)}`).join("\n"));
    const mod = (n) => {
      const mp = modProg(n), wks = modWeeks(n), cur = W[k].u === n, u = n ? unitOf(n) : null;
      const nv = wks.reduce((s, kk) => s + WATCH[kk].filter((v) => !v.opt).length, 0);
      const h = wks.reduce((s, kk) => s + coreVideoHours(kk), 0);
      const ps = P.projects.filter((p) => p.weeks.some((kk) => W[kk] && W[kk].u === n));
      const nA = wks.reduce((s, kk) => s + [W[kk].assignment, W[kk].track, W[kk].track2].filter(Boolean).length, 0) + (u && u.exitAssignment ? 1 : 0);
      return `<section class="mod${cur ? " cur" : ""}">
          <div class="mod-l">${ring(mp.p)}<div class="mod-n">${n === 0 ? "Setup" : "Unit " + n}</div></div>
          <div class="mod-b">
            <div class="eyebrow">${n === 0 ? esc(P.setup.dates) + " · optional" : esc(u.dates) + " · " + unitSpan(n)}${cur ? ' · <span class="tag core">You are here</span>' : ""}</div>
            <h3><a href="${n === 0 ? learnHref("0") : "#/unit/" + n}">${esc(modTitle(n))}</a></h3>
            ${n ? `<p class="small">${inl(u.goal)}</p>` : `<p class="small">Optional: set up your machine, repos, Anki and your 20-hour calendar before ${DT(P.meta.start, "Md")}.</p>`}
            <div class="meta-row small"><span>${icon("play")} ${nv} videos · ${fmtH(h)}</span><span>${icon("code")} ${plural(nA, "assignment")}</span>${ps.length ? `<span>${icon("tool")} ${ps.map((p) => esc(p.title.split(/[:(]/)[0].trim())).join(", ")}</span>` : ""}</div>
            <div class="wk-chips">${wks.map((kk) => { const wp = weekProg(kk); return `<a class="wk-chip${wp.p === 100 ? " done" : ""}${kk === k ? " cur" : ""}" href="${learnHref(kk)}"><span>${kk === "0" ? SETUP_SPAN() : "Week " + W[kk].n + " · " + esc(W[kk].dates.replace(/, \d{4}$/, "")) + (W[kk].review ? " · review" : "")}</span><b>${esc(W[kk].title)}</b><i style="width:${wp.p}%"></i></a>`; }).join("")}</div>
          </div></section>`;
    };
    return `
      <section class="hero"><div class="hero-in">
        <div class="eyebrow">Course</div>
        <h1>Become an AI Research Engineer, from scratch</h1>
        <p class="lead">${UNITS.length} units · ${NWEEKS} dated weeks, ${fmtDayY(P.meta.start)} → ${fmtDayY(LAST.end)} · 20 h a week · ${nCore} core videos (${Math.round(hrs)} h) · a project every week · ${P.assignments.length} assignments · ${nDsa} DSA problems</p>
        ${paceBlock() || `<div class="hero-prog">${progressBar(cp.p)}<span>${cp.p}% complete</span></div>`}
        <a class="btn primary lg" href="${resume}">${icon("play")} ${cp.done ? "Resume" : "Start the course"}</a>
      </div></section>
      <section class="panel how"><h2>How every week works</h2>
        <div class="how-grid">
          <div>${icon("sigma")}<b>Math first</b><span>Each week opens with its math: short videos, problems by hand, then a tested math kit. The course part uses that math the same week.</span></div>
          <div>${icon("play")}<b>Videos, in order</b><span>One path, no side lists. Each video is marked <b>Concept</b> (watch with a paper notebook) or <b>Code-along</b> (editor open). Extra videos live in the <a href="#/depth">Depth library</a>, by concept.</span></div>
          <div>${icon("tool")}<b>A project, three levels</b><span>Level 1 every week: the assignment (starter kit with tests) plus steps on real data. Level 2 extends it; Level 3 makes it portfolio grade.</span></div>
          <div>${icon("check")}<b>Self-check + ship it</b><span>Five questions on Sunday; a missed one links to its Fix videos. Then post one small artifact: the LinkedIn draft is written for you.</span></div>
        </div>
        <div class="callout">${icon("cal")}<div><b>Dated weeks, so you feel the clock</b><p>Every week is due on its Sunday. The home page shows the days left, a pace bar against the calendar and any past week you haven't finished. Each unit ends with a review week: your catch-up buffer and the unit's exit test.</p></div></div>
        ${nTrack ? `<div class="callout track-callout">${icon("flag")}<div><b>Applied track: what AI-engineer interviews ask now</b><p>${nTrack} assignments are applied: classical ML, long context, compression, decoding, agents, RAG, vector search, serving, VLMs, RL environments, guardrails, MLOps, detection and system design. Most come with a from-scratch kit. The <a href="#/topics">topic map</a> links every interview topic to its week, kit, videos, drills and flashcards.</p></div></div>` : ""}</section>
      ${PHASES.map(([ph, label]) => { const us = phaseUnits(ph); if (!us.length) return "";
        const w0 = modWeeks(us[0].n)[0], w1 = modWeeks(us[us.length - 1].n).slice(-1)[0];
        return `<h2 class="sec-h">${esc(label)} <span class="muted small">${fmtDayY(us[0].start)} → ${fmtDayY(us[us.length - 1].end)} · weeks ${W[w0].n}–${W[w1].n}</span></h2>
          <div class="mods">${ph === 1 ? mod(0) : ""}${us.map((u) => mod(u.n)).join("")}</div>`; }).join("")}`;
  };

  /* ---- unit page */
  pages.unit = function (n) {
    n = +n;
    const u = unitOf(n);
    if (!u) return notFound();
    const mp = modProg(n);
    const wks = modWeeks(n);
    const na = nonAIBetween(u.start, u.end);
    const sc = (P.scorecard || []).find((x) => x.u === n);
    const ps = P.projects.filter((p) => p.weeks.some((kk) => W[kk] && W[kk].u === n));
    const paper = (p) => `<li>${chk("r:" + p.u, ext(p.u, esc(p.t)))}</li>`;
    const lastK = wks[wks.length - 1];
    setContext(`Unit ${n}: ${u.theme}`, `Goal: ${u.goal}\nDeliverable: ${u.deliverable}\n` + wks.map((kk) => `Week ${W[kk].n} (${W[kk].dates}) ${W[kk].title}: ${W[kk].math ? "math: " + W[kk].math.t + "; " : ""}${W[kk].core.join("; ")}`).join("\n") + `\nExit test: ${u.exit}`);
    return `
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/course">Course</a> › Unit ${n}</nav>
      <section class="page-head">
        <div class="eyebrow">${esc(phaseName(u.phase))} · Unit ${n} · ${esc(u.dates)} · ${unitSpan(n)}</div>
        <h1>${esc(u.theme)}</h1>
        <p class="lead">${inl(u.goal)}</p>
        <p><b>Main deliverable:</b> ${inl(u.deliverable)}</p>
        <div class="hero-prog">${progressBar(mp.p)}<span>${mp.done}/${mp.total} steps</span></div>
        <div class="btn-row">${askBtn("Big picture of this unit", `Give me a big-picture map of Unit ${n} (${u.theme}): how the weeks connect, the math underneath, and what an interviewer expects me to know at the end.`, "explain")}${askBtn("Quiz me on this unit", `Quiz me on Unit ${n}: ${u.theme}. Start easy.`, "quiz")}</div>
      </section>
      <div class="two-col">
        <div>
          <h2 class="sec-h">Weeks</h2>
          ${wks.map((kk) => { const w = W[kk], wp = weekProg(kk), a = findAssign(w.assignment), ta = findAssign(w.track), core = WATCH[kk].filter((v) => !v.opt && !v.math);
            return `<a class="week-row" href="${learnHref(kk)}">${ring(wp.p)}<div class="wr-b"><div class="eyebrow">Week ${w.n} · ${esc(w.dates)}${w.review ? ' · <span class="tag opt">Review</span>' : ""}</div><h3>${esc(w.title)}</h3>
              <div class="meta-row small">${w.math ? `<span>${icon("sigma")} ${esc(w.math.t.split(":")[0])}</span>` : ""}<span>${icon("play")} ${core.length} videos · ${fmtH(coreVideoHours(kk))}</span>${WPJ[kk] ? `<span>${icon("tool")} ${esc(WPJ[kk].t)}</span>` : a ? `<span>${icon("code")} ${esc(a.title)}</span>` : ""}</div></div>${icon("chevR", "wr-go")}</a>`; }).join("")}
          ${ps.length ? `<h2 class="sec-h">Projects</h2><div class="pgrid">${ps.map(projCard).join("")}</div>` : ""}
        </div>
        <div>
          <section class="panel"><h3>${icon("flag")} Unit ${n} exit test</h3><p>${inl(u.exit)}</p>${chk(`u${n}:exit`, "Passed")}
            <a class="btn ghost sm" href="${learnHref(lastK, "exit")}">Open the exit test (${wkLabel(lastK)})</a></section>
          ${u.papers.deep.length || u.papers.skim.length ? `<section class="panel"><h3>${icon("book")} Papers this unit</h3>${u.papers.deep.length ? `<h4>Deep read</h4><ul class="plain">${u.papers.deep.map(paper).join("")}</ul>` : ""}${u.papers.skim.length ? `<h4>Skim</h4><ul class="plain">${u.papers.skim.map(paper).join("")}</ul>` : ""}</section>` : ""}
          ${u.code.length ? `<section class="panel"><h3>${icon("code")} Code & docs (look up while coding)</h3><ul>${u.code.map((c) => `<li>${ext(c.u, esc(c.t))}</li>`).join("")}</ul></section>` : ""}
          <section class="panel"><h3>Unit exam</h3>${chk(`u${n}:exam:write`, "First week of the unit: wrote 10 questions I should answer by the review week")}${chk(`u${n}:exam:answer`, "Review week: answered them closed-book")}
            <textarea class="note" data-text="exam:u${n}" placeholder="Your 10 questions…">${esc(Store.getText("exam:u" + n))}</textarea></section>
          ${na.map((x) => `<section class="panel"><h3>Non-AI · ${esc(monthLabel(x.m))}: ${esc(x.theme)}</h3>${x.videos.map(refRow).join("")}<p class="small">${esc(x.why)}</p><p class="small muted">Extract: ${esc(x.extract)}</p></section>`).join("")}
          ${sc ? `<section class="panel"><h3>Scorecard targets</h3><p class="small">Repo: ${esc(sc.repo)} · Paper: ${esc(sc.paper)} · Posts: one a week (${wks.length}) · DSA total: ${sc.dsa}</p><a class="small" href="#/scorecard">Open scorecard</a></section>` : ""}
        </div>
      </div>`;
  };

  /* ---- the course player */
  function neighbors(k, idx, items) {
    const cur = items[idx];
    const skip = (j) => items[j].opt && !cur.opt;
    let next = null, prev = null;
    for (let j = idx + 1; j < items.length; j++) if (!skip(j)) { next = { k, it: items[j] }; break; }
    const wi = WEEKS.indexOf(k);
    if (!next && wi + 1 < WEEKS.length) next = { k: WEEKS[wi + 1], it: weekItems(WEEKS[wi + 1])[0] };
    for (let j = idx - 1; j >= 0; j--) if (!skip(j)) { prev = { k, it: items[j] }; break; }
    if (!prev && wi > 0) { const pi = weekItems(WEEKS[wi - 1]); prev = { k: WEEKS[wi - 1], it: pi[pi.length - 1] }; }
    return { prev, next };
  }
  const itemLabel = (it) => (it.pre ? it.pre + ": " : "") + (it.short || it.title);

  function outline(curK, curSlug) {
    const curMod = W[curK].u;
    const cp = courseProg();
    return `<aside class="outline" id="outline" aria-label="Course outline">
      <div class="ol-top"><a class="ol-back" href="#/course">${icon("chevL")} Course home</a><button class="icon-btn ol-close" data-ol-toggle aria-label="Close outline">${icon("x")}</button></div>
      <div class="ol-course"><div class="ol-ct">Become an AI Research Engineer</div>${progressBar(cp.p)}<div class="pbar-l">${cp.p}% complete</div></div>
      <div class="ol-scroll" id="ol-scroll">${MODS.map((n) => {
        const mp = modProg(n);
        return `<details class="ol-mod" data-mod="${n}" ${n === curMod ? "open" : ""}><summary><span class="ol-ring">${ring(mp.p)}</span><span class="ol-mt"><span class="ol-mn">${n === 0 ? "Setup · " + SETUP_SPAN() : "Unit " + n + " · " + unitSpan(n)}</span><span class="ol-mtitle">${esc(modTitle(n))}</span></span>${icon("chevD", "ol-chev")}</summary>
          ${modWeeks(n).map((k) => olWeek(k, curK, curSlug)).join("")}</details>`; }).join("")}</div>
    </aside>`;
  }
  function olWeek(k, curK, curSlug) {
    const w = W[k], wp = weekProg(k), items = weekItems(k);
    const isCur = k === curK;
    const li = (it) => `<li><a class="ol-item${isCur && it.slug === curSlug ? " cur" : ""}${itemDone(k, it) ? " done" : ""}" href="${learnHref(k, it.slug)}" data-k="${k}" data-slug="${esc(it.slug)}"${isCur && it.slug === curSlug ? ' aria-current="page"' : ""}${it.short && it.short !== it.title ? ` title="${esc(it.title)}"` : ""}>
        <span class="st">${icon("check")}</span><span class="oi-ic">${icon(it.ic)}</span>
        <span class="oi-tx"><span class="oi-t">${it.pre ? `<b>${esc(it.pre)}:</b> ` : ""}${esc(it.short || it.title)}</span>${it.meta ? `<span class="oi-m">${esc(it.meta)}${it.t === "video" && it.ch ? " · " + esc(it.ch) : ""}</span>` : ""}</span></a></li>`;
    const html = items.map(li).join("");
    // the week's optional (Fix / Deepen) videos, folded: each has its own lesson page
    const extra = WATCH[k].some((v) => v.opt) ? weekItems(k, true).filter((it) => it.opt) : [];
    const ex = extra.length ? `<li class="ol-opt"><details${isCur && extra.some((it) => it.slug === curSlug) ? " open" : ""}><summary>${icon("plus")} Extra videos (optional) · ${extra.length}</summary><ul>${extra.map(li).join("")}</ul></details></li>` : "";
    return `<details class="ol-wk" ${isCur ? "open" : ""}><summary><span class="ol-wn">${k === "0" ? "Setup" : "Week " + w.n}${w.review ? " · R" : ""}</span><span class="ol-wt">${esc(w.title)}</span><span class="ol-wp" data-k="${k}">${wp.done}/${wp.total}</span></summary><ul class="ol-items">${html}${ex}</ul></details>`;
  }
  function refreshOutline() {
    if (!$("#outline")) return;
    const cache = {};
    $$(".ol-item").forEach((a) => {
      const k = a.dataset.k; const items = cache[k] || (cache[k] = weekItems(k, true));
      const it = items.find((x) => x.slug === a.dataset.slug);
      if (it) a.classList.toggle("done", itemDone(k, it));
    });
    $$(".ol-wp").forEach((s) => { const p = weekProg(s.dataset.k); s.textContent = p.done + "/" + p.total; });
    $$(".ol-mod").forEach((d) => { const r = $(".ol-ring", d); if (r) r.innerHTML = ring(modProg(+d.dataset.mod).p); });
    const cp = courseProg(); const c = $(".ol-course");
    if (c) c.innerHTML = `<div class="ol-ct">Become an AI Research Engineer</div>${progressBar(cp.p)}<div class="pbar-l">${cp.p}% complete</div>`;
  }

  function crumbs(k, extra) {
    const w = W[k];
    return `<div class="lesson-top"><button class="btn ghost sm ol-open" data-ol-toggle>${icon("list")} Course outline</button>
      <nav class="crumbs" aria-label="Breadcrumb"><a href="#/course">Course</a> › ${k === "0" ? `<a href="${learnHref("0")}">Setup</a>` : `<a href="#/unit/${w.u}">Unit ${w.u}</a> › <a href="${learnHref(k)}">Week ${w.n}</a>`}${extra ? " › " + extra : ""}</nav></div>`;
  }
  let pagerK = null; // the week being shown: the pager names the week only when a link leaves it
  let lessonNav = null; // the lesson's previous and next items, for the phone lesson bar
  function pager(prev, next) {
    const l = (x, dir) => x ? `<a class="pg pg-${dir}" href="${learnHref(x.k, x.it.slug)}"><span class="pg-d">${dir === "prev" ? icon("chevL") + " Previous" : "Next " + icon("chevR")}</span><span class="pg-t">${esc(itemLabel(x.it))}</span>${x.k !== pagerK ? `<span class="pg-w">${wkLabel(x.k)}</span>` : ""}</a>` : "<span></span>";
    return `<nav class="pager">${l(prev, "prev")}${l(next, "next")}</nav>`;
  }

  pages.learn = function (arg) {
    const parts = arg.split("/");
    const k = parts[0];
    if (!W[k]) return notFound();
    const slug = parts.slice(1).join("/") || "overview";
    let items = weekItems(k);
    let idx = items.findIndex((it) => it.slug === slug);
    if (idx < 0 && slug.startsWith("v/")) { // an optional video (from the Depth library): it plays here, outside the week's path
      const all = weekItems(k, true), j = all.findIndex((it) => it.slug === slug);
      if (j >= 0) { items = all; idx = j; }
    }
    if (idx < 0) idx = 0;
    const it = items[idx];
    if (!it.opt) Store.setSetting("lastLearn", k + "/" + it.slug);
    const nb = neighbors(k, idx, items);
    const { prev, next } = it.opt ? { prev: { k, it: items[0] }, next: null } : nb;
    pagerK = k;
    lessonNav = { prev, next };
    let body;
    switch (it.t) {
      case "math": body = lessonMath(k, prev, next); break;
      case "video": body = lessonVideo(k, it, items, prev, next); break;
      case "read": body = lessonRead(k, prev, next); break;
      case "asg": body = lessonAsg(k, it, prev, next); break;
      case "proj": body = lessonProj(k, it, prev, next); break;
      case "wproj": body = lessonWeekProject(k, prev, next); break;
      case "dsa": body = lessonDsa(k, prev, next); break;
      case "exit": body = lessonExit(k, prev, next); break;
      case "wrap": body = lessonWrap(k, prev, next); break;
      case "cards": body = lessonCards(k, prev, next); break;
      default: body = lessonOverview(k, items, next, prev);
    }
    return `<div class="learn">${outline(k, it.slug)}<div class="ol-scrim" data-ol-toggle></div><section class="lesson" id="lesson">${body}</section></div>`;
  };

  // The week as a short path of steps (overview, home page). Each step links to its lesson page.
  function weekSteps(k) {
    const w = W[k], items = weekItems(k), b = weekBudget(k), S = [];
    const of = (t) => items.filter((x) => x.t === t);
    const m = of("math")[0];
    if (m) {
      const mv = WATCH[k].filter((v) => v.math && !v.opt), np = (w.math.p || []).length;
      S.push({ slug: "math", ic: "sigma", k: "Math first", t: w.math.t, s: `${plural(mv.length, "video")} · ${fmtH(b.math)}, then ${plural(np, "problem")} by hand · 1 h`, done: itemDone(k, m) });
    }
    const vi = of("video").filter((x) => !x.math), vs = WATCH[k].filter((v) => !v.opt && !v.math);
    if (vi.length) {
      const nx = vi.find((x) => !itemDone(k, x)) || vi[0], nc = vs.filter((v) => vkind(v) === "code").length;
      S.push({ slug: nx.slug, ic: "play", k: "Course videos, in order", t: `${plural(vs.length, "video")} · ${fmtH(b.concept + b.code)}`, s: nc ? `${vs.length - nc} concept (paper notebook) · ${nc} code-along (editor open)` : "Concept videos: watch with a paper notebook", done: vi.every((x) => itemDone(k, x)), vids: vs });
    }
    const r = of("read")[0];
    if (r) S.push({ slug: "read", ic: "book", k: "Readings", t: plural(readings(k).length, "paper or post", "papers or posts"), s: "Read in the gaps; each note says how deep", done: itemDone(k, r) });
    const pj = of("wproj")[0];
    if (pj) {
      const asg = of("asg");
      S.push({ slug: "project", ic: "tool", k: "This week's project", t: WPJ[k].t, s: `Level 1 ≈ ${fmtH(b.build)}${asg.length ? ` · includes ${asg.length > 1 ? "the " + asg.length + " assignments" : "the assignment"}` : ""}`, done: itemDone(k, pj), asg, proj: of("proj") });
    } else of("asg").forEach((x) => S.push({ slug: x.slug, ic: "code", k: x.pre, t: x.title, s: x.meta, done: itemDone(k, x) }));
    const d = of("dsa")[0];
    if (d) { const n = dsaGroups(k).reduce((s2, g) => s2 + g.items.length, 0); S.push({ slug: "dsa", ic: "puzzle", k: "DSA", t: w.dsa || "practice", s: `${n ? plural(n, "problem") + " · " : ""}2 h`, done: itemDone(k, d) }); }
    const ex = of("exit")[0];
    if (ex) S.push({ slug: "exit", ic: "flag", k: "Unit exit test", t: ex.title, s: "Closed book, timed", done: itemDone(k, ex) });
    const cd = of("cards")[0];
    if (cd) { const cs = weekCardList(+w.n); S.push({ slug: "cards", ic: "cards", k: "Flashcards", t: plural(cs.length, "card") + " for this week", s: `${cs.filter((c) => Store.card(c.id)).length} of ${cs.length} started · 15 min a day`, done: itemDone(k, cd) }); }
    const wr = of("wrap")[0];
    S.push({ slug: "wrap", ic: "check", k: k === "0" ? "Wrap-up" : "Sunday", t: k === "0" ? "Done when…" : "Self-check + ship it", s: k === "0" ? "Before " + DT(P.meta.start, "Md") : `${plural(w.chk.length, "question")} · one small post · 1 h`, done: itemDone(k, wr) });
    return S;
  }
  function stepList(k, steps, full) {
    return `<ol class="steps">${steps.map((st, i) => `<li class="step${st.done ? " done" : ""}">
      <a class="step-h" href="${learnHref(k, st.slug)}"><span class="step-n" aria-hidden="true">${st.done ? icon("check") : i + 1}</span>
        <span class="step-b"><span class="step-k">${esc(st.k)}${st.done ? ' <span class="sr-only">(done)</span>' : ""}</span><span class="step-t">${esc(st.t)}</span><span class="step-s">${esc(st.s)}</span></span>${icon("chevR", "step-go")}</a>
      ${full && st.vids ? videoList(k, st.vids) : ""}
      ${full && (st.asg || st.proj) && (st.asg.length || st.proj.length) ? `<ul class="step-sub">${st.asg.map((x) => `<li><a href="${learnHref(k, x.slug)}"${itemDone(k, x) ? ' class="done"' : ""}>${icon("code")} ${esc(x.pre)}: ${esc(x.title)}</a> <span class="muted">${esc(x.meta)}</span></li>`).join("")}${st.proj.map((x) => `<li><a href="${learnHref(k, x.slug)}">${icon("tool")} Multi-week project: ${esc(x.p.title)}</a></li>`).join("")}</ul>` : ""}
    </li>`).join("")}</ol>`;
  }
  // The 20 hours as one bar: theory (math + concept videos) vs hands-on (problems, code-alongs, project, DSA) vs Sunday.
  function budgetBlock(k, compact) {
    const b = weekBudget(k);
    if (!b) return "";
    const seg = [["b-math", "Math videos", b.math], ["b-concept", "Concept videos", b.concept], ["b-probs", "Problems by hand", b.probs], ["b-code", "Code-along videos", b.code], ["b-build", "Project", b.build], ["b-dsa", "DSA", b.dsa], ["b-sun", "Sunday check + post", b.sunday]].filter((x) => x[2] > 0.04);
    const tot = b.total, th = Math.round((100 * b.theory) / tot);
    const bar = `<div class="bud-bar" role="img" aria-label="${seg.map((x) => x[1] + " " + fmtH(x[2])).join(", ")}">${seg.map((x) => `<span class="${x[0]}" style="width:${((100 * x[2]) / tot).toFixed(1)}%"></span>`).join("")}</div>`;
    if (compact) return `<div class="budget compact"><div class="bud-h"><span><b>Theory ${fmtH(b.theory)}</b> (${th}%)</span><span><b>Hands-on ${fmtH(b.hands)}</b> (${100 - th - Math.round(100 / tot)}%)</span><span>Sunday 1 h</span></div>${bar}</div>`;
    return `<section class="budget" aria-labelledby="bud-${k}"><div class="bud-h"><h2 id="bud-${k}">Your ${Math.round(tot)} hours</h2><span><b>${th}%</b> theory · <b>${100 - th - Math.round(100 / tot)}%</b> hands-on · Sunday 1 h</span></div>${bar}
      <ul class="bud-l">${seg.map((x) => `<li><i class="${x[0]}" aria-hidden="true"></i>${x[1]} <b>${fmtH(x[2])}</b></li>`).join("")}</ul></section>`;
  }

  function lessonOverview(k, items, next, prev) {
    const w = W[k], wp = weekProg(k), steps = weekSteps(k);
    const coreV = WATCH[k].filter((v) => !v.opt && !v.math);
    const a = findAssign(w.assignment), ta = findAssign(w.track), t2 = findAssign(w.track2);
    const wtp = TOPICS.filter((t) => t.week === k);
    const go = steps.find((s) => !s.done) || steps[0];
    setContext(`${wkLabel(k)}: ${w.title}`, `${w.unit ? "Unit " + w.u + ": " + w.unit.theme + "\n" : ""}${w.math ? "Math first: " + w.math.t + "\nProblems: " + (w.math.p || []).join("; ") + "\n" : ""}Goals:\n- ${w.core.join("\n- ")}\nDone when: ${w.done || ""}\nVideos:\n- ${coreV.map((v) => v.title + " (" + v.ch + ")").join("\n- ")}${WPJ[k] ? "\nProject: " + WPJ[k].t + ": " + WPJ[k].brief : ""}\nAssignment: ${a ? a.title + " — " + a.goal : "-"}` + (ta ? `\nApplied-track assignment: ${ta.title} — ${ta.goal}` : "") + (t2 ? `\nAlso this week: ${t2.title} — ${t2.goal}` : ""));
    return `${crumbs(k)}
      <header class="ov-head">
        <p class="eyebrow">${dueText(k)}</p>
        <h1>${esc(w.title)}${w.review ? ' <span class="tag opt">Review week</span>' : ""}</h1>
        <p class="lead">${k === "0" ? `Optional: set up your machine and your 20-hour calendar before ${DT(P.meta.start, "Md")}. Week 1 restarts Vizuara's neural networks from lecture 1, with the math beside it.` : `Unit ${w.u}: ${esc(w.unit.theme)}`}</p>
        <div class="ov-actions"><a class="btn primary" href="${learnHref(k, go.slug)}">${icon("play")} ${wp.done ? "Continue" : "Start"}: ${esc(go.k)}</a>
          <div class="ov-prog">${progressBar(wp.p)}<span>${wp.done} of ${wp.total} done</span></div></div>
      </header>
      ${w.done ? `<div class="done-when">${icon("flag")}<div><b>Done when:</b> ${inl(w.done)}</div></div>` : ""}
      ${budgetBlock(k)}
      <section class="ov-sec"><h2>The week, step by step</h2>${stepList(k, steps, true)}</section>
      <section class="panel goals"><h2>${k === "0" ? "Set up" : "By Sunday you can"}</h2>${w.core.map((c, i) => chk(w.tid(i), inl(c))).join("")}
        ${w.stretch.length ? `<details class="more"><summary>${icon("plus")} Stretch, only if you're ahead (${w.stretch.length})</summary>${w.stretch.map((c, i) => chk(w.sid(i), inl(c))).join("")}</details>` : ""}</section>
      ${["43", "44", "45", "46"].includes(k) && (P.flagshipPlans || []).length ? `<section class="panel"><div class="panel-h"><h2>Flagship experiment plans</h2><a href="#/flagship">Open ${icon("chevR")}</a></div><p>Four worked example plans, each with baselines, three ablations, seeds, compute on 12 GB and a success criterion.</p></section>` : ""}
      ${ocWeekPanel(k)}
      ${wtp.length ? `<section class="panel"><div class="panel-h"><h2>Interview topics this week</h2><a href="#/topics">Topic map ${icon("chevR")}</a></div><div class="topic-chips">${wtp.map((t) => `<a class="chip" href="#/topics/${t.id}">${esc(t.t)}</a>`).join("")}</div></section>` : ""}
      ${k !== "0" ? `<details class="panel method"><summary>${icon("plus")} How to run this week</summary><ol>
        <li><b>Monday, math first:</b> the math videos, then the problems by hand. Check each against its worked answer.</li>
        <li><b>Concept videos:</b> once, with a paper notebook (1.25× is fine). <b>Code-along videos:</b> editor open, type along, pause often.</li>
        <li><b>Within 24 hours</b>, close the video and rebuild the key piece from a blank file.</li>
        <li><b>Project:</b> Level 1 in the Wednesday and Saturday blocks. Level 2 only if you're on pace; Level 3 for the weeks you want in your portfolio.</li>
        <li><b>Stuck for 20 minutes?</b> Ask the tutor about that one idea, or open the concept in the <a href="#/depth">Depth library</a>.</li>
        <li><b>Sunday:</b> the self-check (a missed question shows its Fix videos), then ship one small post.</li></ol></details>` : ""}
      ${pager(prev, next)}`;
  }

  function lessonWeekProject(k, prev, next) {
    const w = W[k], p = WPJ[k], b = weekBudget(k);
    const asgs = [[w.assignment, "asg", "Assignment"], [w.track, "asg2", "Applied track"], [w.track2, "asg3", "Also this week"]].map(([id, slug, label]) => [findAssign(id), slug, label]).filter((x) => x[0]);
    const ps = PROJ_BY_WEEK[k] || [];
    const steps = (lvl) => p["l" + lvl].map((t, i) => chk(wpId(k, lvl, i), inl(t))).join("");
    const head = (lvl, name, hours, note) => `<div class="lvl-h"><span class="lvl-n">Level ${lvl}</span><h2>${name}</h2><span class="lvl-t">${icon("clock")} ${hours}</span></div><p class="lvl-note">${note}</p>`;
    setContext(`Project: ${p.t}`, `Week ${w.n}: ${w.title}\nBrief: ${p.brief}\nData: ${p.data}\nLevel 1 (core): ${asgs.map((x) => x[2] + ": " + x[0].title).join("; ")}; ${p.l1.join("; ")}\nDone when: ${p.done}\nLevel 2 (extend): ${p.l2.join("; ")}\nLevel 3 (portfolio): ${p.l3.join("; ")}`);
    return `${crumbs(k, "Project")}
      <p class="eyebrow">This week's project · ${wkLabel(k)}</p>
      <h1 class="lesson-title">${esc(p.t)}</h1>
      <p class="lead">${inl(p.brief)}</p>
      <div class="skill-row" aria-label="Skills practised">${p.skills.map(skillChip).join("")}</div>
      <dl class="facts"><dt>Data</dt><dd>${inl(p.data)}</dd>${p.kit ? `<dt>Starter kit</dt><dd><code>${esc(p.kit)}/</code>, below: stubs and tests</dd>` : ""}${ps.length ? `<dt>Part of</dt><dd>${ps.map((x) => `<a href="#/project/${x.id}">${esc(x.title)}</a>`).join(", ")}</dd>` : ""}</dl>
      <section class="panel level l1">${head(1, "Core", "≈ " + fmtH(b.build) + " this week", "Do this every week. It counts toward the week's progress.")}
        ${asgs.length ? `<div class="lvl-asg">${asgs.map(([a, slug, label]) => `<a class="asg-link${Store.isChecked("a:" + a.id + ":done") ? " done" : ""}" href="${learnHref(k, slug)}"><span class="st">${icon("check")}</span><span class="al-t"><b>${label}:</b> ${esc(a.title)}<small>≈ ${a.hours} h${asgKits(a).length ? " · starter kit with tests" : ""}</small></span>${icon("chevR")}</a>`).join("")}</div>` : ""}
        ${steps(1)}
        <div class="done-when">${icon("flag")}<div><b>Level 1 is done when:</b> ${inl(p.done)}</div></div></section>
      <section class="panel level l2">${head(2, "Extend", "≈ " + p.h2 + " h", "Only if you're on pace. It goes deeper on the same idea.")}${steps(2)}</section>
      <section class="panel level l3">${head(3, "Portfolio grade", "≈ " + p.h3 + " h", "Optional. Pick the weeks you want to show an employer; most weeks stop at Level 1 or 2.")}${steps(3)}</section>
      <section class="panel"><h2>Ship it</h2><ul>${p.ship.map((x) => `<li>${inl(x)}</li>`).join("")}</ul>
        <div class="talk"><b>Your interview line</b><p>${inl(p.talk)}</p></div></section>
      ${p.kit ? kitBlock(p.kit) : ""}
      <section class="panel"><h2>Notes</h2>
        <textarea class="note" data-text="wpnote:${k}" aria-label="Project notes" placeholder="Repo link, results table, what broke…">${esc(Store.getText("wpnote:" + k))}</textarea>
        <div class="btn-row">${askBtn("Plan my build", `I'm starting this week's project "${p.t}". Level 1 steps: ${p.l1.join("; ")}. Help me plan it as testable milestones in ${fmtH(b.build)}, without writing the code for me.`, "tutor")}
          ${askBtn("I'm stuck", `I'm building "${p.t}" and I'm stuck on: `, "tutor")}
          ${askBtn("Review my results", `Review my results for "${p.t}". Done when: ${p.done}. My results: `, "review")}
          ${askBtn("Grill me on it", `Act as an interviewer. I built "${p.t}". My one-line summary: ${p.talk} Ask me hard follow-up questions, one at a time.`, "interviewer")}</div></section>
      ${pager(prev, next)}`;
  }

  function lessonMath(k, prev, next) {
    const w = W[k], m = w.math;
    const mv = WATCH[k].filter((v) => v.math && !v.opt);
    setContext(`Math: ${m.t}`, `Week: ${wkLabel(k)}: ${w.title}\nWhy: ${m.why}\nProblems:\n- ${(m.p || []).join("\n- ")}\nWorked answers (don't reveal one unless I ask):\n- ${((P.solutions || {})[k] || []).map((x) => x[1].replace(/\n/g, " ")).join("\n- ")}\nVideos:\n- ${mv.map((v) => v.title).join("\n- ")}`);
    return `${crumbs(k, "Math")}
      <div class="eyebrow">Math first · ${wkLabel(k)}</div><h1 class="lesson-title">${esc(m.t)}</h1>
      <div class="callout">${icon("sigma")}<div><b>Why this math, this week</b><p>${inl(m.why)}</p></div></div>
      ${mv.length ? `<section class="panel"><h2>Math videos, in order</h2>${videoList(k, mv, true)}</section>` : ""}
      ${(m.p || []).length ? `<section class="panel"><h2>Problems: by hand first</h2>${m.p.map((p, i) => mathProbRow(k, i, p)).join("")}<p class="small muted">Paper and pencil first, then check the numbers in NumPy. Then open the worked answer and compare; where a video works the derivation on screen, its link is inside. Stuck for 20 minutes? Every concept has extra videos in the <a href="#/depth">Depth library</a>.</p></section>` : ""}
      <div class="btn-row">${askBtn("Explain this math", `Explain "${m.t}" from intuition to the formulas, with a small numeric example and the shapes. I'm stuck on: `, "explain")}${askBtn("Give me a practice problem", `Give me one practice problem on "${m.t}" at the level of: ${(m.p || []).join(" | ")}. Don't show the solution until I answer.`, "quiz")}${askBtn("Check my working", `Check my working on this problem about "${m.t}":\n\n`, "review")}</div>
      ${m.kit ? `<p class="small muted">The math kit covers the whole unit's math: do the functions this week's problems use now, and have every test green by the unit's review week.</p>${kitBlock(m.kit)}` : ""}
      ${pager(prev, next)}`;
  }

  function lessonVideo(k, it, items, prev, next) {
    const w = W[k];
    const same = items.filter((x) => x.t === "video" && x.opt === it.opt && !x.math === !it.math);
    const pos = same.indexOf(it) + 1;
    setContext(`Video: ${it.title}`, `Week: ${wkLabel(k)}: ${w.title}\nVideo: ${it.title} by ${it.ch}${it.sec ? " (" + dur(it.sec) + ")" : ""}\nWhy watch: ${it.note}\nWeek tasks: ${w.core.join("; ")}\nMy notes: ${Store.getText("note:y:" + it.id)}`);
    return `${crumbs(k, `<span>${it.opt ? "Optional video" : (it.math ? "Math video " : "Video ") + pos}</span>`)}
      <h1 class="lesson-title">${esc(it.title)}</h1>
      <div class="meta-row">${it.opt ? '<span class="vk opt">Optional</span>' : kindTag(it)}<span>${esc(it.ch)}</span>${it.sec ? `<span>${icon("clock")} ${dur(it.sec)}</span>` : ""}${it.opt ? "" : `<span>Video ${pos} of ${same.length}</span>`}</div>
      ${!it.opt ? `<p class="howto">${vkind(it) === "code" ? "Code-along: editor open, type along, pause often." : "Watch once with a paper notebook: draw the shapes."} Within 24 hours, rebuild the key piece from a blank file.</p>` : ""}
      ${player(it.id)}
      <div class="lesson-bar">
        ${watchBtn(it.id)}
        ${next ? `<a class="btn primary" href="${learnHref(next.k, next.it.slug)}" data-watch-next="${esc(it.id)}">Watched, next ${icon("chevR")}</a>` : ""}
        <span class="grow"></span>
        <a class="btn ghost" href="${ytUrl(it.id)}" target="_blank" rel="noopener">${icon("ext")} YouTube</a>
        ${askBtn("Explain this", `I'm watching "${it.title}" (${it.ch}). Explain the key idea of this video from intuition to math, with shapes. I'm confused about: `, "explain", "ghost")}
        ${askBtn("Quiz me", `I just watched "${it.title}" (${it.ch}). Quiz me on its key ideas, one question at a time.`, "quiz", "ghost")}
      </div>
      ${it.tag ? `<div class="callout ${it.tag.kind === "f" ? "fixc" : "deepc"}">${icon("flag")}<div><b>${it.tag.kind === "f" ? "Fix" : "Deepen"}: ${esc(conceptName(it.tag.c))}</b><p>${it.tag.kind === "f" ? "Optional. Watch it if you're stuck on this concept or missed its self-check question." : "Optional. After the week's core work, to go further on this concept."} <a href="#/depth/${esc(it.tag.c)}">Everything on this concept</a></p></div></div>` : ""}
      ${it.note ? `<div class="callout">${icon("spark")}<div><b>Why this video</b><p>${inl(it.note)}</p></div></div>` : ""}
      <section class="panel notes"><label for="note-${esc(it.id)}"><b>My notes</b> <span class="small muted">(saved in this browser; write the shapes and the one idea you'd explain to a friend)</span></label>
        <textarea id="note-${esc(it.id)}" class="note" data-text="note:y:${esc(it.id)}" placeholder="Key ideas, shapes, questions…">${esc(Store.getText("note:y:" + it.id))}</textarea></section>
      ${pager(prev, next)}`;
  }

  function lessonRead(k, prev, next) {
    const w = W[k], list = readings(k);
    setContext(`Readings: ${wkLabel(k)}`, list.map((r) => `${r.t} — ${r.n}`).join("\n"));
    return `${crumbs(k, "Readings")}
      <h1 class="lesson-title">Readings</h1>
      <p class="lead">Papers and posts for "${esc(w.title)}". Deep reads use the 3-pass method: abstract and figures, then the method, then the details you need to rebuild it.</p>
      <section class="panel">${readingsList(list)}</section>
      <div class="btn-row">${askBtn("Read a paper with me", `I'm reading a paper for ${wkLabel(k)} ("${w.title}"). Guide me through it with the 3-pass method. The paper: `, "explain")}${askBtn("Quiz me on the paper", `Quiz me on this paper I just read: `, "quiz")}</div>
      ${pager(prev, next)}`;
  }

  function lessonAsg(k, it, prev, next) {
    const a = it.a, kits = asgKits(a);
    const kit = kits[0] && P.kits && P.kits[kits[0]];
    setContext(`Assignment: ${a.title}`, `Goal: ${a.goal}\nTasks:\n- ${a.tasks.join("\n- ")}\nAcceptance: ${(a.acceptance || []).join("; ")}\nBreak it: ${(a.breakIt || []).join("; ")}` + (kit ? "\nStarter kit function signatures:\n" + ((kit.files.find((f) => /\.py$/.test(f.name) && !/^test_/.test(f.name)) || {}).content || "") : ""));
    return `${crumbs(k, esc(it.pre || "Assignment"))}
      <div class="eyebrow">${esc(it.pre || "Assignment")}</div><h1 class="lesson-title">${esc(a.title)}</h1>
      ${assignmentBody(a, true)}
      ${pager(prev, next)}`;
  }

  function lessonProj(k, it, prev, next) {
    const p = it.p, pp = projProg(p);
    setContext(`Project: ${p.title}`, `Why: ${p.why}\nBuild: ${p.build.join("; ")}\nTargets: ${p.target.join("; ")}`);
    return `${crumbs(k, "Project")}
      <span class="badge ${p.kind}">${KIND[p.kind]}</span><h1 class="lesson-title">${esc(p.title)}</h1>
      <p class="lead">${inl(p.why)}</p>
      <div class="meta-row"><span>${icon("cal")} ${weeksLabel(p.weeks)}</span>${p.repo ? `<span>${icon("code")} repo: <code>${esc(p.repo)}</code></span>` : ""}<span>${pp.done}/${pp.total} milestones</span><a href="#/project/${p.id}">Project page ${icon("chevR")}</a></div>
      ${projectBody(p)}
      ${pager(prev, next)}`;
  }

  function lessonDsa(k, prev, next) {
    const w = W[k], groups = dsaGroups(k);
    setContext(`DSA: ${wkLabel(k)}`, `This week's DSA: ${w.dsa}\nProblems: ${groups.flatMap((g) => g.items.map((s) => parseProb(s).name)).join(", ")}`);
    return `${crumbs(k, "DSA")}
      <div class="eyebrow">DSA practice</div><h1 class="lesson-title">${esc(w.dsa || "DSA")}</h1>
      <p class="lead">Learn the pattern, try each problem for 25 minutes, then watch the solution. Needed the solution? Press <b>Redo in 7d</b>: it comes back on your home page.</p>
      ${groups.length ? groups.map((g) => `<section class="panel">${dsaGroupBlock(g, esc(g.topic))}</section>`).join("") : `<section class="panel"><p>No list problems this week: ${esc(w.dsa)}.</p>${chk("wk:" + k + ":dsa", "Done")}<p><a href="#/drills">Mocks, practical coding and ML drills ${icon("chevR")}</a></p></section>`}
      <section class="panel"><div class="timer-box"><span class="small muted">25-minute attempt timer</span><div class="timer" data-timer="dsa" data-min="25"></div></div><p class="small"><a href="#/dsa">Whole DSA track and pattern templates ${icon("chevR")}</a></p></section>
      ${pager(prev, next)}`;
  }

  function lessonExit(k, prev, next) {
    const u = W[k].unit, a = findAssign(u.exitAssignment);
    setContext(`Unit ${u.n} exit test`, `Exit test: ${u.exit}` + (a ? `\nAssignment: ${a.title}: ${a.goal}\nTasks: ${a.tasks.join("; ")}` : ""));
    return `${crumbs(k, "Exit test")}
      <div class="eyebrow">Unit ${u.n} exit test</div><h1 class="lesson-title">${a ? esc(a.title) : "Exit test"}</h1>
      <section class="panel"><p class="lead">${inl(u.exit)}</p>${chk(`u${u.n}:exit`, "<strong>Passed</strong>")}</section>
      ${a ? assignmentBody(a, true) : ""}
      ${pager(prev, next)}`;
  }

  function fixFor(c, k) {
    const f = (CV[c] || {}).f || [], home = CHOME[c];
    return `<div class="scq-fix"><b>${icon("flag")} Fix: ${esc(conceptName(c))}</b>
      ${f.length ? `<div class="vchips">${f.slice(0, 4).map((x) => vchip(x.id)).join("")}</div>` : ""}
      <div class="small">${home && home !== k ? `Re-study <a href="${learnHref(home)}">${wkLabel(home)}: ${esc(W[home].title)}</a> · ` : ""}<a href="#/depth/${esc(c)}">Everything on this concept</a></div></div>`;
  }
  function selfCheck(k) {
    const w = W[k];
    if (!w.chk.length) return "";
    const got = w.chk.filter((_, i) => Store.getText(`sc:${k}:${i}`) === "ok").length;
    const missed = w.chk.filter((_, i) => Store.getText(`sc:${k}:${i}`) === "miss").length;
    return `<section class="panel sc"><div class="panel-h"><h2>Self-check: ${w.chk.length} questions</h2><span class="pill">${got}/${w.chk.length} got it${missed ? ` · ${missed} to fix` : ""}</span></div>
      <p class="small muted">Answer each one out loud or on paper first, no notes. Then open the model answer, compare, and mark it honestly. A missed question shows its Fix videos and the week that teaches it.</p>
      ${w.chk.map(([q, c], i) => { const id = `sc:${k}:${i}`, v = Store.getText(id);
        return `<div class="scq${v ? " " + v : ""}"><div class="scq-q"><span class="scq-n">${i + 1}</span><span>${inl(q)}</span></div>
          <div class="scq-b"><button class="btn sm ${v === "ok" ? "ok" : "ghost"}" data-scset="${esc(id)}" data-v="ok">${icon("check")} Got it</button><button class="btn sm ${v === "miss" ? "bad" : "ghost"}" data-scset="${esc(id)}" data-v="miss">Missed it</button>
            ${askBtn("Check my answer", `Self-check question from week ${w.n} ("${w.title}"): ${q}\nGrade my answer, then tell me what to re-study. My answer: `, "review")}</div>
          ${checkAnswer(k, i)}
          ${v === "miss" ? fixFor(c, k) : ""}</div>`; }).join("")}
    </section>`;
  }
  function shipCard(k) {
    const w = W[k];
    if (!w.ship) return "";
    const idea = w.ship.replace(/^Post:?\s*/i, "").replace(/^"|"$/g, "");
    const ideaC = idea.charAt(0).toUpperCase() + idea.slice(1);
    const tpl = `Week ${w.n}/${NWEEKS} of rebuilding AI/ML from scratch: ${w.title}\n\n${ideaC}\n\nWhat I built:\n- \n\nWhat I learned:\n- \n\nWhat surprised me:\n- \n\nCode: <repo link>\n\n#MachineLearning #DeepLearning #BuildInPublic`;
    return `<section class="panel ship"><h2>${icon("bolt")} Ship it: this week's post</h2><p class="lead">${inl(w.ship)}</p>
      <p class="small muted">One small, real artifact (a plot, 20 lines of code, a before/after number) beats a long summary. Edit the draft, copy it, post it. The draft is saved in this browser.</p>
      <div class="codewrap ship-wrap"><button class="copy-btn" data-copy-ta>Copy</button><textarea class="note tall" data-text="ship:${k}" aria-label="Post draft">${esc(Store.getText("ship:" + k) || tpl)}</textarea></div>
      <div class="ship-foot">${chk("wk:" + k + ":shipped", "<strong>Posted</strong>")}<input class="ship-link" data-text="shiplink:${k}" placeholder="Link to your post" value="${esc(Store.getText("shiplink:" + k))}"></div></section>`;
  }

  function lessonWrap(k, prev, next) {
    const w = W[k];
    const a1 = weekOffset(k, 1), a4 = weekOffset(k, 4);
    const steps = ["Decompose: component tree written in your journal", "Intuition: what breaks without each component?", "Math by hand: forward + gradient + shapes", "From scratch, from a blank file", "Verify: allclose against a reference", "Break it: predicted first, then ran", "Teach: README or post draft", "Retain: 5–10 flashcards added"];
    setContext(`Wrap-up: ${wkLabel(k)}`, `Done when: ${w.done}\nTasks: ${w.core.join("; ")}\nSelf-check:\n- ${w.chk.map((x) => x[0]).join("\n- ")}`);
    return `${crumbs(k, "Wrap-up")}
      <div class="eyebrow">Week wrap-up · ${k === "0" ? "before " + DT(P.meta.start, "md") : "due " + fmtDay(w.end)}</div><h1 class="lesson-title">${k === "0" ? "Done when…" : "Self-check, ship it, done"}</h1>
      ${w.done ? `<div class="done-when big">${icon("flag")}<div><b>Done when:</b> ${inl(w.done)}</div></div>` : ""}
      ${selfCheck(k)}
      ${shipCard(k)}
      <section class="panel"><h2>Deep-dive checklist</h2>${steps.map((t, i) => chk(w.dd(i), esc(t))).join("")}</section>
      <section class="panel"><h2>Check yourself further</h2>
        <div class="btn-row">${askBtn("Quiz me on this week", `Quiz me on this week's topic: ${w.title}. Ask one question at a time and tell me what to re-study.`, "quiz", "primary")}
        ${askBtn("Mock interview round", `Run a 15-minute mock interview round on: ${w.title}.`, "interviewer")}
        ${askBtn("Explain what I missed", `Here is what I still don't understand about "${w.title}": `, "explain")}</div>
        <p class="small muted">Then write the week up in your journal: predictions vs results, open questions, the cards you added.</p>
        <a class="btn ghost sm" href="#/journal/${isoWeekKey(w.start < P.setup.start ? P.setup.start : w.start)}">Open the journal for this week</a></section>
      ${a1 || a4 ? `<section class="panel"><h3>This Sunday's blank-file rebuild</h3><ul class="plain">${a1 ? `<li>1 week ago: <a href="${learnHref(a1)}">${esc(W[a1].title)}</a></li>` : ""}${a4 ? `<li>4 weeks ago: <a href="${learnHref(a4)}">${esc(W[a4].title)}</a></li>` : ""}</ul></section>` : ""}
      <section class="panel done-box">${chk("wk:" + k + ":wrap", "<strong>I meet the done-when bar for this week</strong>")}</section>
      ${pager(prev, next)}`;
  }

  // The week's flashcards: read them once, then let spaced repetition bring each back.
  function lessonCards(k, prev, next) {
    const w = W[k], n = +w.n, cs = weekCardList(n), byDeck = {};
    cs.forEach((c) => (byDeck[c.d] = byDeck[c.d] || []).push(c));
    const started = cs.filter((c) => Store.card(c.id)).length, due = cs.filter((c) => cardState(c) === "due").length;
    const decks = Array.from(new Set(allCards().map((c) => c.d))).filter((d) => d !== CHECK_DECK);
    setContext(`Flashcards: ${wkLabel(k)}`, cs.map((c) => "Q: " + c.q + "\nA: " + c.a).join("\n").slice(0, 6000));
    return `${crumbs(k, "Flashcards")}
      <div class="eyebrow">Flashcards · ${esc(w.dates)}</div><h1 class="lesson-title">This week's flashcards</h1>
      <p class="lead">${plural(cs.length, "card")} test what week ${n} teaches. Read them once now. Then spaced repetition brings each one back just before you would forget it: 15 minutes a day on the Flashcards page, or the ${icon("cards")} button at the top of any page.</p>
      <div class="panel row"><span>${started} of ${cs.length} started · ${due} due today</span><span class="grow"></span><a class="btn primary sm" href="#/flashcards/week/${n}">${icon("cards")} Review these now</a><button class="btn ghost sm" data-qreview="w${n}">${icon("bolt")} Quick review</button><a class="btn ghost sm" href="#/flashcards/browse/${n}">All weeks</a></div>
      ${Object.entries(byDeck).map(([d, list]) => `<section class="panel"><h2>${esc(d)} <span class="muted small">${list.length}</span></h2>${list.map((c) => fbCard(c, { deck: false })).join("")}</section>`).join("")}
      <section class="panel"><h3>Add your own card for week ${n}</h3>
        <p class="small muted">The plan's rule: 5–10 cards of your own each week, in your own words, on what you got wrong or found hard. They join week ${n} and your daily reviews.</p>
        <div class="fc-addrow"><label>Deck <input id="fc-new-d" list="fc-decks" value="DL"><datalist id="fc-decks">${decks.map((d) => `<option value="${esc(d)}">`).join("")}</datalist></label>
          <label>Question <textarea id="fc-new-q" rows="2"></textarea></label>
          <label>Answer <textarea id="fc-new-a" rows="3"></textarea></label>
          <button id="fc-add" class="btn primary" data-w="${n}">Add card to week ${n}</button></div></section>
      ${pager(prev, next)}`;
  }

  /* ---- projects */
  const firstSentences = (t, n) => (t.match(/[^.!?]+[.!?]+(\s|$)/g) || [t]).slice(0, n || 2).join("").trim();
  function projCard(p) {
    const pp = projProg(p), d = (P.projectDetail || {})[p.id];
    return `<a class="pcard" href="#/project/${p.id}">
      <div class="pc-top"><span class="badge ${p.kind}">${KIND[p.kind]}</span><span class="pc-wk">${weeksLabel(p.weeks)}</span></div>
      <h3>${esc(p.title)}</h3>
      <p>${esc(d ? firstSentences(d.brief, 2) : p.why.split(/(?<=\.)\s/)[0])}</p>
      ${d ? `<div class="pc-skills">${d.skills.slice(0, 3).map((id) => SKILL[id] ? `<span class="chip sm skill ${SKILL[id].area}">${esc(SKILL[id].name)}</span>` : "").join("")}</div>` : ""}
      <div class="pc-foot">${progressBar(pp.p)}<span>${pp.done} of ${pp.total} milestones${(p.kits || []).length ? " · starter kit" : ""}</span></div></a>`;
  }
  const lvlDots = (k) => [1, 2, 3].map((l) => { const g = wpProg(k, l); return `<span class="lv${g.p === 100 ? " full" : g.done ? " part" : ""}" title="Level ${l}: ${g.done} of ${g.total}">L${l}</span>`; }).join("");
  function wpRow(k) {
    const p = WPJ[k];
    return `<li><a class="wp-row${wpProg(k, 1).p === 100 ? " done" : ""}" href="${learnHref(k, "project")}"><span class="wp-wk">${wkShort(k)}</span>
      <span class="wp-b"><span class="wp-t">${esc(p.t)}</span><span class="wp-s">${p.skills.slice(0, 3).map((id) => SKILL[id] ? esc(SKILL[id].name) : "").filter(Boolean).join(" · ")}</span></span>
      <span class="wp-lv" aria-label="Levels done">${lvlDots(k)}</span></a></li>`;
  }
  pages.projects = function () {
    const k = currentKey(), cur = WPJ[k] ? k : WEEKS.find((x) => WPJ[x]);
    const nL1 = WEEKS.filter((x) => WPJ[x] && wpProg(x, 1).p === 100).length;
    setContext("Projects", `Weekly projects:\n${WEEKS.filter((x) => WPJ[x]).map((x) => `${wkLabel(x)}: ${WPJ[x].t}`).join("\n")}\nMulti-week projects:\n${P.projects.map((p) => `${p.title} (${KIND[p.kind]}, ${weeksLabel(p.weeks)})`).join("\n")}`);
    return `<section class="page-head"><p class="eyebrow">Projects</p><h1>A project every week, at three levels</h1>
        <p class="lead">Every week ends with a project that uses what that week taught, on real data. Level 1 fits inside the week's 20 hours; Levels 2 and 3 are there when you have time. ${P.projects.length} bigger projects (paper replications and from-scratch builds) run across several weeks.</p></section>
      <div class="levels">
        <div class="lvl-card l1"><span class="lvl-n">Level 1</span><b>Core</b><p>Every week. The week's assignment plus a few steps on a real dataset. Counts toward your progress.</p></div>
        <div class="lvl-card l2"><span class="lvl-n">Level 2</span><b>Extend</b><p>If you're on pace: 2–3 hours that go deeper on the same idea.</p></div>
        <div class="lvl-card l3"><span class="lvl-n">Level 3</span><b>Portfolio grade</b><p>Optional: tests, CI, a demo or a write-up. Pick the weeks you want employers to see.</p></div>
      </div>
      ${cur ? `<section class="panel this-wp"><p class="eyebrow">${k === cur ? "This week's project" : "First project"} · ${wkLabel(cur)}</p><h2><a href="${learnHref(cur, "project")}">${esc(WPJ[cur].t)}</a></h2><p>${esc(firstSentences(WPJ[cur].brief, 2))}</p>
        <div class="skill-row">${WPJ[cur].skills.map(skillChip).join("")}</div><a class="btn primary" href="${learnHref(cur, "project")}">Open the project ${icon("chevR")}</a></section>` : ""}
      <h2 class="sec-h">Weekly projects <span class="muted">${nL1} of ${NWEEKS} at Level 1</span></h2>
      ${UNITS.map((u) => { const ks = modWeeks(u.n).filter((x) => WPJ[x]), done = ks.filter((x) => wpProg(x, 1).p === 100).length;
        return `<details class="panel unit-wp"${W[k].u === u.n || (k === "0" && u.n === 1) ? " open" : ""}><summary><span class="uw-n">Unit ${u.n}</span><span class="uw-t">${esc(u.theme)}</span><span class="uw-p">${done}/${ks.length}</span>${icon("chevD", "uw-chev")}</summary><ol class="wp-list">${ks.map(wpRow).join("")}</ol></details>`; }).join("")}
      <h2 class="sec-h">Multi-week projects</h2>
      <p class="sec-lead">Each one is built from a blank file, checked against a reference number (a paper's result or a library's output), then taught in public. They show up inside the weeks they belong to.</p>
      ${["build", "replicate", "classic", "flagship"].map((kind) => { const ps = P.projects.filter((p) => p.kind === kind); return ps.length ? `<h3 class="sub-h">${KIND[kind]}${kind === "classic" ? "" : "s"}</h3><div class="pgrid">${ps.map(projCard).join("")}</div>` : ""; }).join("")}
      <details class="panel method"><summary>${icon("plus")} The Karpathy way: how every project is built</summary><ol class="kway">${P.karpathyWay.map((x) => `<li>${inl(x)}</li>`).join("")}</ol></details>`;
  };
  pages.project = function (id) {
    const p = findProject(id);
    if (!p) return notFound();
    const pp = projProg(p), d = (P.projectDetail || {})[p.id];
    setContext(`Project: ${p.title}`, `${d ? "Brief: " + d.brief + "\nData: " + d.data + "\nPieces: " + d.arch.join("; ") + "\n" : ""}Why: ${p.why}\nBuild: ${p.build.join("; ")}\nTargets: ${p.target.join("; ")}`);
    return `<nav class="crumbs" aria-label="Breadcrumb"><a href="#/projects">Projects</a> › ${esc(p.title)}</nav>
      <section class="page-head"><span class="badge ${p.kind}">${KIND[p.kind]}</span><h1>${esc(p.title)}</h1>
        <p class="lead">${inl(d ? d.brief : p.why)}</p>
        ${d ? `<div class="skill-row">${d.skills.map(skillChip).join("")}</div>` : ""}
        <dl class="facts">${d ? `<dt>Data</dt><dd>${inl(d.data)}</dd>` : ""}<dt>Weeks</dt><dd>${p.weeks.map((kk) => `<a href="${learnHref(kk, "p/" + p.id)}">${wkLabel(kk)}</a>`).join(", ")}</dd>${p.repo ? `<dt>Repo</dt><dd><code>${esc(p.repo)}</code></dd>` : ""}${d ? "" : ""}</dl>
        <div class="hero-prog">${progressBar(pp.p)}<span>${pp.done} of ${pp.total} milestones</span></div></section>
      ${d ? `<section class="panel"><h2>Why it matters for you</h2><p>${inl(p.why)}</p></section>
      <section class="panel"><h2>The pieces, in build order</h2><ol class="arch">${d.arch.map((x) => `<li>${inl(x)}</li>`).join("")}</ol></section>` : ""}
      ${projectBody(p)}
      ${d ? `<section class="panel"><div class="talk"><b>Your interview line</b><p>${inl(d.talk)}</p></div></section>` : ""}`;
  };

  /* ---- skills: the market-facing skills, each mapped to the weeks whose project practises it */
  pages.skills = function () {
    const weeksOf = (id) => WEEKS.filter((k) => WPJ[k] && WPJ[k].skills.includes(id));
    const projOf = (id) => P.projects.filter((p) => ((P.projectDetail || {})[p.id] || { skills: [] }).skills.includes(id));
    setContext("Skills", SKILLS.map((s) => `${s.name} (${(SKILL_AREAS[s.area] || {}).name}): weeks ${weeksOf(s.id).map((k) => W[k].n).join(", ")}`).join("\n"));
    return `<section class="page-head"><p class="eyebrow">Skills</p><h1>The skills employers test, and where you practise each one</h1>
        <p class="lead">${SKILLS.length} skills in three tracks. Every weekly project lists the skills it practises; each skill below links to those weeks. A week counts as practised once its project reaches Level 1.</p></section>
      <nav class="area-nav" aria-label="Skill tracks">${Object.entries(SKILL_AREAS).map(([a, x]) => `<a class="chip skill ${a}" href="#/skills/a-${a}">${esc(x.name)} · ${SKILLS.filter((s) => s.area === a).length}</a>`).join("")}</nav>
      ${Object.entries(SKILL_AREAS).map(([a, x]) => `<section class="skill-area" id="a-${a}"><h2>${esc(x.name)}</h2><p class="sec-lead">${esc(x.desc)}</p>
        <div class="skills">${SKILLS.filter((s) => s.area === a).map((s) => { const ws = weeksOf(s.id), done = ws.filter((k) => wpProg(k, 1).p === 100).length, ps = projOf(s.id);
          return `<article class="skill-card" id="s-${s.id}"><div class="sk-h"><h3>${esc(s.name)}</h3><span class="sk-p">${done} of ${ws.length} weeks</span></div>
            <p>${esc(s.why)}</p>
            <div class="sk-weeks" aria-label="Weeks that practise it">${ws.map((k) => `<a class="wk-pill${wpProg(k, 1).p === 100 ? " done" : ""}" href="${learnHref(k, "project")}" title="${esc(WPJ[k].t)}">${wkShort(k)}</a>`).join("")}</div>
            ${ps.length ? `<p class="sk-proj">Also: ${ps.map((p) => `<a href="#/project/${p.id}">${esc(p.title)}</a>`).join(" · ")}</p>` : ""}</article>`; }).join("")}</div></section>`).join("")}`;
  };

  /* ---- assignments */
  pages.assignments = function () {
    setContext("Assignments", P.assignments.map((a) => a.title).join("\n"));
    const done = P.assignments.filter((a) => Store.isChecked("a:" + a.id + ":done")).length;
    const wn = (a) => W[asgWeekKey(a)].n;
    return `<section class="page-head"><div class="eyebrow">Assignments</div><h1>Assignments</h1>
        <p class="lead">Most weeks carry one, plus each unit's exit test; ${P.assignments.filter((a) => a.track).length} are <span class="pill track">applied</span> assignments on what AI-engineer interviews ask now (RAG, agents, serving, guardrails, MLOps…). ${done}/${P.assignments.length} done. Those marked <span class="pill">kit</span> include a starter kit: a Python file with function signatures and docstrings (no solutions) and a pytest file that checks your code against PyTorch / NumPy or numbers from the paper.</p>
        <p class="small muted">How to use a kit: copy the folder into <code>from-scratch-ml/</code>, run <code>pytest</code> (everything fails), fill in the TODOs from a blank mind, re-run until green. Don't read the tests to reverse-engineer the answer.</p></section>
      ${MODS.map((g) => {
        const list = P.assignments.filter((a) => W[asgWeekKey(a)].u === g).sort((x, y) => wn(x) - wn(y) || (isExitAsg(x) ? 1 : 0) - (isExitAsg(y) ? 1 : 0) || (x.track ? 1 : 0) - (y.track ? 1 : 0));
        if (!list.length) return "";
        return `<section class="panel"><h2>${g === 0 ? "Setup" : `Unit ${g} · ${esc(unitOf(g).theme)}`}</h2>
          <div class="alist">${list.map((a) => { const d = Store.isChecked("a:" + a.id + ":done"); return `<a class="arow${d ? " done" : ""}" href="#/assignment/${a.id}">
            <span class="st">${icon("check")}</span><span class="ar-t">${isExitAsg(a) ? "<b>Exit test:</b> " : `<span class="muted">W${wn(a)}</span> `}${esc(a.title)}</span>${a.track ? '<span class="pill track">applied</span>' : ""}${asgKits(a).length ? '<span class="pill">kit</span>' : ""}<span class="pill">${a.hours} h</span></a>`; }).join("")}</div></section>`;
      }).join("")}`;
  };
  pages.assignment = function (id) {
    const a = findAssign(id);
    if (!a) return notFound();
    const k = asgWeekKey(a), w = W[k];
    const kits = asgKits(a);
    const kit = kits[0] && P.kits && P.kits[kits[0]];
    setContext(`Assignment: ${a.title}`, `Goal: ${a.goal}\nTasks:\n- ${a.tasks.join("\n- ")}\nAcceptance: ${(a.acceptance || []).join("; ")}` + (kit ? "\nStarter kit:\n" + ((kit.files.find((f) => /\.py$/.test(f.name) && !/^test_/.test(f.name)) || {}).content || "") : ""));
    const isTrack = (n) => /^Applied track/.test(n || "");
    const core = a.track ? WATCH[k].filter((v) => isTrack(v.note)) : WATCH[k].filter((v) => !v.opt);
    const reads = a.track ? readings(k).filter((r) => isTrack(r.n)) : readings(k);
    return `<nav class="crumbs"><a href="#/assignments">Assignments</a> › ${k !== "0" ? `<a href="#/unit/${w.u}">Unit ${w.u}</a> › <a href="${learnHref(k, asgSlug(a))}">Week ${w.n}</a>` : `<a href="${learnHref("0")}">Setup</a>`}</nav>
      <section class="page-head"><div class="eyebrow">${isExitAsg(a) ? "Exit test" : a.track ? "Applied track" : "Assignment"} · ${dueText(k)}</div><h1>${esc(a.title)}</h1></section>
      <div class="two-col wide-left">
        <div>${assignmentBody(a, false)}</div>
        <div>${core.length ? `<section class="panel"><h3>${icon("play")} ${a.track ? "Videos for this assignment" : "This week's videos"}</h3>${videoRows(core.map((v) => v.id))}</section>` : ""}
          ${reads.length ? `<section class="panel"><h3>${icon("book")} Readings</h3>${readingsList(reads)}</section>` : ""}</div>
      </div>`;
  };

  /* ---- DSA */
  pages.dsa = function () {
    const probs = allProbs();
    const target = (n) => { const s = (P.scorecard || []).find((x) => x.u === n); return s ? s.dsa : "—"; };
    let cum = 0;
    const rows = UNITS.map((u) => {
      const ps = probs.filter((p) => probUnit(p) === u.n);
      const d = ps.filter((p) => Store.dsa(p.slug).done).length;
      cum += d;
      return `<tr><td><a href="#/dsa/u${u.n}">Unit ${u.n}</a> <span class="muted small">${unitSpan(u.n)}</span></td><td>${d}/${ps.length}</td><td>${cum} / ${target(u.n)}</td><td class="pcell">${progressBar(pct(d, ps.length))}</td></tr>`;
    }).join("");
    setContext("DSA track", "DSA method: template → 3 problems → pattern card → re-solve 1 week later. Problems: " + probs.map((p) => p.name).join(", "));
    return `<section class="page-head"><div class="eyebrow">DSA</div><h1>DSA track: ${probs.filter((p) => p.wk !== "0").length} problems</h1>
        <p class="lead">NeetCode-150 order through Phase 1, then company-tagged sets and timed mocks in the interview season, and three problems a week of maintenance in Phase 2. Each week: watch the pattern lectures, solve, and only then watch the solution video.</p></section>
      <div class="two-col">
        <section class="panel"><h3>Method</h3>${MD.render(`For each pattern: learn the template → solve 3 problems → write the **pattern** (not the solution) on a card → re-solve one problem from a blank file 1 week later.

Stuck for 25 minutes? Watch the solution, close it, re-implement it, and press **Redo in 7d**. It comes back on your home page when due.

Channels: [[v:vizuara_dsa]] · [[v:neetcode_150]] · [[v:striver_channel]] · [[v:striver_dp]] · [[v:striver_graph]]`)}
          <div class="timer-box"><span class="small muted">25-minute attempt timer</span><div class="timer" data-timer="dsa" data-min="25"></div></div></section>
        <section class="panel"><h3>Progress vs targets</h3><div class="tablewrap"><table><thead><tr><th>Unit</th><th>Solved</th><th>Cumulative / target</th><th></th></tr></thead><tbody>${rows}</tbody></table></div></section>
      </div>
      ${redoList()}
      <details class="panel"><summary><b>Pattern templates (put these on cards)</b></summary>
        <div class="tablewrap"><table><thead><tr><th>Pattern</th><th>When</th><th>Template</th></tr></thead><tbody>${P.patterns.map((p) => `<tr><td><strong>${esc(p.p)}</strong></td><td>${esc(p.when)}</td><td><code>${esc(p.tpl)}</code></td></tr>`).join("")}</tbody></table></div></details>
      ${MODS.map((n) => `<section class="panel" id="dsa-u${n}"><h2>${n === 0 ? "Warm-up (setup week)" : `Unit ${n} · ${esc(unitOf(n).dates)}`}</h2>
        ${P.dsa.filter((g) => (W[g.wk] || {}).u === n).map((g) => dsaGroupBlock(g, `${g.wk !== "0" ? `<a href="${learnHref(g.wk, "dsa")}">Week ${W[g.wk].n}</a>: ` : ""}${esc(g.topic)}`)).join("") || '<p class="muted small">Company-tagged sets, mocks and maintenance this unit: see each week\'s DSA step and the Drills page.</p>'}</section>`).join("")}`;
  };

  /* ---- drills */
  function fmtSec(s) { s = Math.round(s); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
  pages.drills = function (focus) {
    const f = { co: T1BY[Store.setting("drCo", "")] ? Store.setting("drCo", "") : "", a: Store.setting("drArea", ""), ty: Store.setting("drTy", ""), wk: Store.setting("drWk", "all") };
    const co = f.co && T1BY[f.co];
    const list = DRILLS.filter((d) => d.id === focus || ((!co || drillFor(d, co)) && (!f.a || d.a === f.a) && (!f.ty || d.ty === f.ty) && (f.wk !== "upto" || drillWeek(d) <= curWeekN())));
    const nS = DRILLS.filter((d) => d.ty !== "d").length, nD = DRILLS.length - nS;
    const perCo = T1.map((c) => [c, drillsFor(c).length]).sort((a, b) => b[1] - a[1]);
    const asgForKit = (kit) => P.assignments.find((a) => asgKits(a).includes(kit));
    setContext("Drills: ML coding, practical coding, system design", list.map((d) => d.t + ": " + d.spec).join("\n"));
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Drills</h1>
        <p class="lead">AI/ML coding drills for every topic an ML coding round asks, timed: from a blank file, or debugging planted bugs. Practical coding (OpenAI/Anthropic style) and ML system design: from unit 7, daily in the interview season.</p></section>
      <section class="panel" id="ml-drills"><div class="panel-h"><h2>AI/ML coding drills: ${list.length}${list.length < DRILLS.length ? " of " + DRILLS.length : ""}</h2><span class="pill">${DRILLS.filter((d) => Store.drill(d.id).best).length}/${DRILLS.length} done</span></div>
        <p class="small muted">${nS} from scratch (a blank file, the timer, then the check) and ${nD} debug drills (read the code, name every bug before you run it, then fix and test). Each records your best time. Pick a company to see exactly the set its loop can ask: the more AI/ML its interviews carry, the more drills it gets.</p>
        <div class="fc-filters">
          <label>Company <select id="dr-co">${coOptions(f.co, "All companies")}</select></label>
          <label>Topic <select id="dr-area"><option value="">All topics</option>${Object.entries(DRILL_AREAS).map(([k, n]) => `<option value="${k}"${f.a === k ? " selected" : ""}>${esc(n)}</option>`).join("")}</select></label>
          <label>Kind <select id="dr-ty"><option value="">Both kinds</option><option value="s"${f.ty === "s" ? " selected" : ""}>From scratch</option><option value="d"${f.ty === "d" ? " selected" : ""}>Debug</option></select></label>
          <label>Weeks <select id="dr-wk"><option value="all">All drills</option><option value="upto"${f.wk === "upto" ? " selected" : ""}>Open by my week (${curWeekN()})</option></select></label></div>
        ${co ? `<p class="small">${esc(co.n)} (${AI_LEVEL[co.ai]}): general drills up to level ${co.ai}, drills in its domains (${co.mlT.map((d) => esc(domName("ml", d))).join(", ")}) up to level ${co.ai + 1}${co.ai === 3 ? ", and every core drill (foundations, deep learning, transformers)" : ""}. <a href="#/company/${co.id}">${esc(co.n)}'s page</a></p>` : ""}
        ${Object.keys(DRILL_AREAS).map((a) => { const ds = list.filter((d) => d.a === a).sort((x, y) => drillWeek(x) - drillWeek(y)); return ds.length ? `<h3>${esc(DRILL_AREAS[a])} <span class="small muted">(${ds.length})</span></h3>${ds.map((d) => drillCard(d, focus)).join("")}` : ""; }).join("")}
        ${list.length ? "" : '<p class="muted">No drills match these filters.</p>'}
        <details class="dr-co"><summary>Drills per company</summary><div class="topic-chips">${perCo.map(([c, n]) => `<a class="chip" href="#/drills/co/${c.id}">${esc(c.n)} · ${n}</a>`).join("")}</div></details>
      </section>
      <section class="panel"><h2>Practical coding (multi-stage, 60–90 min)</h2>
        <p class="small muted">Requirements arrive in stages. Write tests as you go; talk out loud; refactor between stages. Don't read stage N+1 before finishing stage N. Channel: ${MD.videoLink("arjancodes")}</p>
        ${P.practical.map((p) => `<details class="pr"><summary><strong>${esc(p.t)}</strong> · ${p.min} min · ${p.stages.filter((_, i) => Store.isChecked(`pr:${p.id}:${i}`)).length}/${p.stages.length} stages</summary>
          <div class="timer" data-timer="pr:${p.id}" data-min="${p.min}"></div>
          ${p.kit && asgForKit(p.kit) ? `<p class="small">${icon("code")} Tests for this problem are in a starter kit: <a href="#/assignment/${asgForKit(p.kit).id}">${esc(asgForKit(p.kit).title)}</a></p>` : ""}
          ${p.stages.map((s, i) => `<details class="stage"><summary>Stage ${i + 1}</summary>${chk(`pr:${p.id}:${i}`, esc(s))}</details>`).join("")}
          ${askBtn("Act as the interviewer", `Act as the interviewer for a practical coding round: "${p.t}". Give me stage 1 only, wait for my code, then reveal the next stage. Stages: ${p.stages.join(" | ")}`, "interviewer")}</details>`).join("")}
      </section>
      <section class="panel"><h2>ML system design</h2>
        <h4>Framework</h4><ol>${P.sysDesign.framework.map((f) => `<li>${esc(f)}</li>`).join("")}</ol>
        <h4>Practice designs</h4>${P.sysDesign.prompts.map((p, i) => `<div class="sd">${chk("sd:" + i, esc(p))} ${askBtn("Interview me", `Run an ML system design interview: "${p}". Use the framework: ${P.sysDesign.framework.join(" → ")}. Ask clarifying-question style prompts and push back on my numbers.`, "interviewer")}</div>`).join("")}
        <p>${MD.videoLink("hello_interview")} · ${MD.videoLink("exponent_mlsd")}</p></section>
      ${sdDrills(focus)}`;
  };
  function sdDrills(focus) {
    const D = P.sysDesign.drills || [], tpl = P.sysDesign.template || [];
    if (!D.length) return "";
    const done = D.filter((d) => Store.isChecked("sdd:" + d.id)).length;
    const li = (xs) => xs.map((x) => `<li>${inl(x)}</li>`).join("");
    return `<section class="panel" id="sd-drills"><h2>Structured design drills, with answer keys</h2>
        <p class="small muted">${done}/${D.length} done. Start the 40-minute timer and talk the design through out loud (or let the tutor interview you). Only then open the answer key and score yourself against "a strong answer covers".</p>
        ${tpl.length ? `<details class="sdd-tpl"><summary><b>The ${tpl.length}-checkpoint template</b>: use it for every design</summary><ol class="tpl">${li(tpl)}</ol></details>` : ""}
        ${D.map((d) => `<details class="sdd${Store.isChecked("sdd:" + d.id) ? " done" : ""}" id="${esc(d.id)}" data-st="sdd:${esc(d.id)}"${d.id === focus ? " open" : ""}>
          <summary><span class="st">${icon("check")}</span><span class="sdd-t">${esc(d.t)}</span>${icon("chevD", "topic-chev")}</summary>
          <div class="sdd-b">
            <p>${inl(d.prompt)}</p>
            <p class="small"><b>Scale:</b> ${inl(d.scale)}</p>
            <div class="timer" data-timer="sdd:${esc(d.id)}" data-min="40"></div>
            <div class="btn-row">${askBtn("Interview me", `Run a 40-minute ML system design interview. Problem: ${d.t}. ${d.prompt} Scale: ${d.scale}. Follow this structure: ${tpl.join(" → ")}. Let me ask clarifying questions first, push back on my numbers and trade-offs, and don't give me the answer.`, "interviewer", "primary")}
              ${askBtn("Grade my design", `Grade my design for "${d.t}". A strong answer covers: ${d.mustCover.join("; ")}. Common pitfalls: ${d.pitfalls.join("; ")}. Score each point and tell me what I missed. My design:\n\n`, "review")}</div>
            <details class="key"><summary>Answer key: open after you have answered</summary>
              <h4>A strong answer covers</h4><ul>${li(d.mustCover)}</ul>
              <h4>Pitfalls</h4><ul>${li(d.pitfalls)}</ul>
              <h4>One possible outline</h4><ol>${li(d.outline)}</ol></details>
            ${chk("sdd:" + d.id, "I covered every point in the key")}
            <textarea class="note" data-text="sdd:${esc(d.id)}" placeholder="Your numbers, your design, what you missed…">${esc(Store.getText("sdd:" + d.id))}</textarea>
          </div></details>`).join("")}
      </section>`;
  }

  /* ---- interview topic map */
  pages.topics = function (focus) {
    const T = TOPICS;
    const ready = T.filter((t) => Store.isChecked("tp:" + t.id)).length;
    const cnt = (d) => T.filter((t) => t.demand === d).length;
    const mlDrill = (id) => P.mlDrills.find((d) => d.id === id);
    const design = (id) => (P.sysDesign.drills || []).find((d) => d.id === id);
    const asgFor = (kit) => P.assignments.find((x) => asgKits(x).includes(kit));
    setContext("Interview topic map", T.map((t) => `${t.t} [${(DEMAND[t.demand] || DEMAND.core)[1]}] (${W[t.week] ? wkShort(t.week) : "-"}): ${t.ask.join(" | ")}`).join("\n"));
    const card = (t) => {
      const a = t.kit && asgFor(t.kit), on = Store.isChecked("tp:" + t.id);
      return `<details class="topic${on ? " done" : ""}" id="t-${esc(t.id)}" data-d="${esc(t.demand)}" data-st="tp:${esc(t.id)}"${t.id === focus ? " open" : ""}>
        <summary><span class="st">${icon("check")}</span><span class="topic-t">${esc(t.t)}</span>${demandTag(t.demand)}<span class="topic-wk">${W[t.week] ? wkShort(t.week) : ""}</span>${icon("chevD", "topic-chev")}</summary>
        <div class="topic-b">
          <p class="topic-why">${inl(t.why)}</p>
          <div class="topic-links">
            ${W[t.week] ? `<a class="chip" href="${learnHref(t.week)}">${icon("cal")} Learn: ${wkLabel(t.week)}</a>` : ""}
            ${a ? `<a class="chip" href="#/assignment/${a.id}">${icon("code")} Build: ${esc(a.title.split(":")[0])}</a>` : ""}
            ${(t.drills || []).map(mlDrill).filter(Boolean).map((d) => `<a class="chip" href="#/drills">${icon("clock")} Drill: ${esc(d.t.split(/[:(]/)[0].trim())} · ${d.min} min</a>`).join("")}
            ${(t.designs || []).map(design).filter(Boolean).map((d) => `<a class="chip" href="#/drills/${d.id}">${icon("flag")} Design: ${esc(d.t.split(/[:(]/)[0].trim())}</a>`).join("")}
            ${t.deck ? `<a class="chip" href="#/flashcards/${encodeURIComponent(t.deck)}">${icon("bolt")} Cards: ${esc(t.deck)}</a>` : ""}
          </div>
          ${notesOfTopic[t.id] ? `<p class="topic-notes">${icon("doc")}<span><b>Your notes:</b> ${notesOfTopic[t.id].map(noteLink).join(" · ")}</span></p>` : ""}
          ${(t.videos || []).length ? `<div class="vchips">${t.videos.map(vchip).join("")}</div>` : ""}
          <h4>Answer out loud</h4><ol class="topic-q">${t.ask.map((q) => `<li>${inl(q)}</li>`).join("")}</ol>
          <div class="btn-row">${askBtn("Interview me on this", `Interview me on "${t.t}" like an interviewer at a frontier lab or an AI-engineering team. Start with: ${t.ask[0]} Then follow up on my answers one question at a time; push for numbers, trade-offs and production details.`, "interviewer", "primary")}
            ${askBtn("Explain it", `Explain "${t.t}" from intuition to math to production trade-offs. Then check me with: ${t.ask.join(" | ")}`, "explain")}</div>
          ${chk("tp:" + t.id, "I can answer these out loud, without notes")}
        </div></details>`;
    };
    const filters = [["all", "All", T.length], ["now", "Asked now", cnt("now")], ["next", "Next wave", cnt("next")], ["core", "Core", cnt("core")], ["todo", "Not ready yet", T.length - ready]];
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Interview topic map</h1>
        <p class="lead">${T.length} topics that AI research-engineer and AI-engineer interviews ask about, each linked to the week that teaches it, its from-scratch kit, videos, a timed drill or design, and a flashcard deck${NOTES.length ? `; ${T.filter((t) => notesOfTopic[t.id]).length} also list <a href="#/notes">your Notion notes</a>` : ""}. ${ready}/${T.length} marked ready.</p>
        <p class="small muted">${demandTag("now")} heavily tested in late-2026 loops · ${demandTag("next")} rising: expect more of it in 2027 · ${demandTag("core")} fundamentals every loop still checks. Sources at the bottom.</p></section>
      <div class="panel topic-filters" role="group" aria-label="Filter topics">${filters.map(([f, l, n]) => `<button class="btn ghost sm${f === "all" ? " on" : ""}" data-tf="${f}" aria-pressed="${f === "all"}">${l} <span class="muted">${n}</span></button>`).join("")}</div>
      <div class="topics" id="topics" data-f="all">
      ${(P.topicAreas || Array.from(new Set(T.map((t) => t.area)))).map((area) => { const ts = T.filter((t) => t.area === area); if (!ts.length) return "";
        return `<section class="topic-area"><h2 class="sec-h">${esc(area)} <span class="muted small">${ts.filter((t) => Store.isChecked("tp:" + t.id)).length}/${ts.length}</span></h2>${ts.map(card).join("")}</section>`; }).join("")}
      </div>
      <section class="panel"><h3>How the demand tags were set</h3>
        <p class="small">From interview-question roundups, job-posting analyses and serving-engine release notes read in December 2026. "Next wave" is a forecast: RL environments and verifiers, disaggregated serving, agent evals, graph and agentic retrieval, interpretability.</p>
        <ul class="small">${(P.topicSources || []).map((x) => `<li>${ext(x.u, esc(x.t))}</li>`).join("")}</ul></section>`;
  };

  /* ---- company loops: what each target lab tests, mapped to this site */
  pages.companies = function (focus) {
    const CO = P.companies || [];
    const topic = (id) => TOPICS.find((t) => t.id === id);
    const design = (id) => (P.sysDesign.drills || []).find((d) => d.id === id);
    const prog = (c) => c.checklist.filter((_, i) => Store.isChecked(`co:${c.id}:${i}`)).length;
    setContext("Company interview loops", CO.map((c) => `${c.name}: ${c.rounds.map((r) => r.r + " (" + r.what + ")").join("; ")}`).join("\n"));
    const block = (c) => `<section class="panel co" id="co-${esc(c.id)}">
        <div class="panel-h"><h2>${esc(c.name)}</h2><span class="pill">${prog(c)}/${c.checklist.length} ready</span></div>
        <p class="small muted">${esc(c.roles)}</p>
        <p>${inl(c.summary)}</p>
        <div class="tablewrap stack"><table class="co-rounds"><thead><tr><th>Round</th><th>What it tests</th><th>Prepare here</th></tr></thead><tbody>
          ${c.rounds.map((r) => `<tr><td><strong>${esc(r.r)}</strong></td><td data-label="What it tests">${inl(r.what)}</td><td data-label="Prepare here">${r.prep.map(([t, h]) => `<a class="chip" href="${esc(h)}">${esc(t)}</a>`).join(" ")}</td></tr>`).join("")}
        </tbody></table></div>
        <h4>Interview topics to have ready</h4>
        <div class="topic-chips">${c.topics.map(topic).filter(Boolean).map((t) => `<a class="chip${Store.isChecked("tp:" + t.id) ? " done" : ""}" href="#/topics/${t.id}">${demandTag(t.demand)} ${esc(t.t)}</a>`).join("")}</div>
        <h4>Design drills to run under the timer</h4>
        <div class="topic-chips">${c.designs.map(design).filter(Boolean).map((d) => `<a class="chip" href="#/drills/${d.id}">${icon("flag")} ${esc(d.t)}</a>`).join("")}</div>
        <h4>Watch before the loop</h4>
        <div class="vchips">${c.videos.map(vchip).join("")}</div>
        ${(c.readings || []).length ? `<h4>Read</h4><ul class="small">${c.readings.map((x) => `<li>${ext(x.u, esc(x.t))}</li>`).join("")}</ul>` : ""}
        <h4>Readiness checklist</h4>
        ${c.checklist.map((x, i) => chk(`co:${c.id}:${i}`, esc(x))).join("")}
        <div class="btn-row">${askBtn(`Run a mock ${c.name} loop`, `Act as an interviewer running a ${c.name} loop for this role: ${c.roles}. Rounds: ${c.rounds.map((r) => r.r + " — " + r.what).join(" | ")}. Start with the first round, one question at a time, and score me at the end of each round.`, "interviewer", "primary")}
          <a class="btn ghost sm" href="#/applications">Write "why ${esc(c.name.split(" and ")[0])}"</a></div>
      </section>`;
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Company loops</h1>
        <p class="lead">What Google DeepMind, Meta, OpenAI and Anthropic test, round by round, and where on this site you prepare for each round. Tick the checklist when you can do each item cold.</p>
        <p class="small muted">Loops differ by team, role and level, and they change. This page summarizes commonly reported structure as of late 2026, not official descriptions: confirm your loop with the recruiter.</p>
        <div class="topic-chips">${CO.map((c) => `<a class="chip" href="#/companies/${c.id}">${esc(c.name)} · ${prog(c)}/${c.checklist.length}</a>`).join("")}</div></section>
      ${CO.map(block).join("")}`;
  };

  /* ---- Tier-1 companies: directory, company pages, drills, system design Q&A, weekly flashback */
  // Every coding drill: the 27 in drills.js (tagged by drillMeta) plus the bank in tier1-drills.js.
  const DRILLS = (P.mlDrills || []).map((d) => Object.assign({ ty: "s", a: "dl", lvl: 1, dom: [] }, (P.drillMeta || {})[d.id] || {}, d)).concat(P.drillBank || []);
  const DRILL_AREAS = P.drillAreas || {};
  const CORE_AREAS = ["found", "dl", "llm"];
  // A company's drills (the rule in tier1-drills.js): general drills up to its AI level, drills in its ML domains
  // up to one level above, and for AI-first companies every drill in the core areas.
  const drillFor = (d, co) => (!d.dom.length && d.lvl <= co.ai) || (d.dom.some((x) => co.mlT.includes(x)) && d.lvl <= co.ai + 1) || (co.ai === 3 && CORE_AREAS.includes(d.a));
  const drillsFor = (co) => DRILLS.filter((d) => drillFor(d, co));
  const drillWeek = (d) => (W[d.wk] ? +W[d.wk].n : 0);
  const TYN = { s: "From scratch", d: "Debug" };

  // Design questions: tier1-design.js plus the structured drills in drills.js (tagged by sdMeta, answered on the Drills page).
  const DQ = (P.designQA || []).map((q) => Object.assign({}, q, { mlD: q.kind === "ml" ? q.dom : q.ml || [], swD: q.kind === "sw" ? q.dom : q.sw || [] }))
    .concat(((P.sysDesign && P.sysDesign.drills) || []).filter((d) => (P.sdMeta || {})[d.id]).map((d) => {
      const m = P.sdMeta[d.id];
      return { id: d.id, kind: m.kind, dom: m.dom, mlD: m.kind === "ml" ? m.dom : m.ml || [], swD: m.kind === "sw" ? m.dom : m.sw || [], t: d.t, q: d.prompt, drill: true, wk: [] };
    }));
  const DQ_BY = {};
  DQ.forEach((q) => (DQ_BY[q.id] = q));
  const qForCo = (q, co) => q.dom.some((d) => (q.kind === "ml" ? co.mlT : co.swT).includes(d));
  const qHref = (q, co) => (q.drill ? "#/drills/" + q.id : "#/design/" + q.id + (co ? "/" + co.id : ""));
  const DQ_SECT = [["req", "Clarify and requirements"], ["scale", "Scale and numbers"], ["api", "API and data model"], ["arch", "Architecture"], ["flow", "Key flows, step by step"], ["data", "Data and features"], ["model", "Model"],
    ["deep", "Deep dives"], ["serve", "Serving"], ["eval", "Evaluation and monitoring"], ["fail", "Failure modes"], ["trade", "Trade-offs and follow-ups"], ["look", "What interviewers look for"]];
  // Full designs of well-known apps (app-designs.js), grouped: apps everyone uses, AI and ML apps, computer vision systems.
  const APP_GROUPS = P.appDesignGroups || [];
  const APP_GROUP = {};
  APP_GROUPS.forEach((g) => (APP_GROUP[g[0]] = g));
  const appSub = (q) => { const s = q.t.replace(/^[^:]+:\s*/, ""); return s.charAt(0).toUpperCase() + s.slice(1); };
  const dqDone = (q) => Store.isChecked("dq:" + q.id) || Store.isChecked("sdd:" + q.id);
  const domChips = (q) => q.mlD.map((d) => `<a class="chip" href="#/tier1/ml:${d}">${esc(domName("ml", d))}</a>`).concat(q.swD.map((d) => `<a class="chip" href="#/tier1/sw:${d}">${esc(domName("sw", d))}</a>`)).join("");

  // The company DSA lists (company-dsa.js): "slug|frequency|flags", most asked first.
  const CDSA = P.companyDsa || { lists: {}, probs: {}, cats: [], nc: {}, src: [], top: 20 };
  const COURSE_PROB = {};
  allProbs().forEach((p) => { if (!COURSE_PROB[p.slug]) COURSE_PROB[p.slug] = p.wk; });
  const coItem = (s) => {
    const [slug, f, fl] = s.split("|"), [name, diff, cat] = (CDSA.probs[slug] || `${slug}|M|0`).split("|");
    return { slug, name, diff, cat: +cat, freq: +f, recent: (fl || "").includes("r"), pool: (fl || "").includes("p") };
  };
  function coProbRow(x) {
    const s = Store.dsa(x.slug), cv = P.dsaVideo && P.dsaVideo[x.slug], nc = (CDSA.nc || {})[x.slug], wk = COURSE_PROB[x.slug];
    const vid = cv ? `<a class="btn ghost xs" href="${ytUrl(cv)}" data-play="${esc(cv)}" title="${esc(lib(cv)[1])} solution video (in the course). Watch only after a 25-minute attempt">${icon("play")} Solution</a>`
      : nc ? `<a class="btn ghost xs" href="https://www.youtube.com/watch?v=${esc(nc)}" target="_blank" rel="noopener" title="NeetCode's solution video, on YouTube. Watch only after a 25-minute attempt">${icon("play")} NeetCode<span class="sr-only"> (opens YouTube)</span></a>`
      : `<a class="btn ghost xs" href="${MD.ytSearch(x.name + " leetcode")}" target="_blank" rel="noopener">${icon("play")} Search</a>`;
    return `<div class="prob${s.done ? " done" : ""}">
      <input type="checkbox" data-dsa="${esc(x.slug)}" ${s.done ? "checked" : ""} title="Solved" aria-label="Solved: ${esc(x.name)}">
      <a class="prob-name" href="https://leetcode.com/problems/${esc(x.slug)}/" target="_blank" rel="noopener">${esc(x.name)}</a>
      <span class="diff ${x.diff}">${DIFFN[x.diff] || x.diff}</span>
      ${x.recent ? '<span class="tag now" title="Also in the dataset\'s last-six-months list">Recent</span>' : ""}${x.pool ? '<span class="tag base" title="From the sector pool, not tagged with this company">Sector</span>' : ""}
      <span class="small muted" title="Relative frequency in the dataset, 100 = most asked">freq ${x.freq}</span>
      <span class="grow"></span>
      ${wk && W[wk] ? `<a class="btn ghost xs" href="${learnHref(wk, "dsa")}" title="This problem is in the course: ${wkLabel(wk)}">${wkShort(wk)}</a>` : ""}${vid}
      ${s.redo && !s.redone ? `<button class="btn ghost xs" data-redone="${esc(x.slug)}">Redone ✓</button>` : `<button class="btn ghost xs" data-redo="${esc(x.slug)}" title="Needed the solution: schedule a blank-file redo in 7 days">Redo in 7d</button>`}
      <button class="btn ghost xs ask" data-ask="${esc(`I'm solving LeetCode "${x.name}". Give me a first hint only (pattern + what to think about), no code.`)}" data-mode="tutor">${icon("spark")} Hint</button>
    </div>`;
  }
  function coDsaSection(co) {
    const L = CDSA.lists[co.id];
    if (!L) return "";
    const items = L.items.map(coItem), top = items.slice(0, CDSA.top), more = items.slice(CDSA.top);
    const done = top.filter((x) => Store.dsa(x.slug).done).length;
    const cats = [];
    top.forEach((x) => { if (!cats.includes(x.cat)) cats.push(x.cat); });
    cats.sort((a, b) => a - b);
    const pool = L.pool ? `<p class="small note-box">${L.own ? `The public datasets tag only ${L.own} problems with ${esc(co.n)}` : `The public datasets have no LeetCode company tags for ${esc(co.n)}`}, so the list is topped up with the problems most asked across <b>${esc(sectorName(L.pool))}</b> companies, marked <span class="tag base">Sector</span>. Treat those as likely, not confirmed.</p>` : "";
    return `<section class="panel" id="co-dsa"><div class="panel-h"><h2>DSA: the ${top.length} most-asked problems</h2><span class="pill">${done}/${top.length} solved</span></div>
      <p class="small muted">From LeetCode's company tags in public datasets, most asked first, grouped by pattern. <span class="tag now">Recent</span> = also asked in the last six months. Solve each in 25 minutes before you open the video: the course's own solution video when the course has the problem, else NeetCode's, else a YouTube search.</p>
      ${pool}
      ${cats.map((c) => `<div class="dsa-group"><h4>${esc(CDSA.cats[c] || "Other")} <span class="small muted">(${top.filter((x) => x.cat === c).length})</span></h4><div class="probs">${top.filter((x) => x.cat === c).map(coProbRow).join("")}</div></div>`).join("")}
      ${more.length ? `<details class="more-probs"><summary>${plural(more.length, "more problem")} from the same lists</summary><div class="probs">${more.map(coProbRow).join("")}</div></details>` : ""}
      <p class="small muted">Sources: ${CDSA.src.map((x) => ext(x.u, esc(x.t))).join(" · ")}. Frequencies are relative within each dataset; lists change, so ask your recruiter which rounds you get.</p></section>`;
  }

  // A drill as an expandable card: spec, the planted-bug code for debug drills, the check, a timer that records
  // your best time, the video to re-watch, a hint and the answer key.
  function drillCard(d, focus) {
    const s = Store.drill(d.id), a = d.kit && P.assignments.find((x) => asgKits(x).includes(d.kit));
    const stuck = d.ref ? `re-watch ${MD.videoLink(d.ref)}` : d.yt ? `${ext(MD.ytSearch(d.yt), "search YouTube")} (no course video covers it)` : "";
    return `<details class="drill" id="${esc(d.id)}"${d.id === focus ? " open" : ""}>
      <summary><span class="dr-t">${esc(d.t)}</span><span class="tag ${d.ty === "d" ? "next" : "base"}">${TYN[d.ty] || "From scratch"}</span><span class="small muted">${d.min} min · best ${s.best ? fmtSec(s.best) : "—"}${drillWeek(d) ? " · from week " + drillWeek(d) : ""}</span>${icon("chevD", "topic-chev")}</summary>
      <div class="dr-b">
        <p>${inl(d.spec)}</p>
        ${(d.code || []).length ? `<div class="codewrap"><button class="copy-btn" data-copy>Copy</button><pre><code>${esc(d.code.join("\n"))}</code></pre></div>` : ""}
        ${d.check ? `<p class="small"><b>Done when:</b> ${inl(d.check)}</p>` : ""}
        <div class="timer" data-timer="drill:${esc(d.id)}" data-min="${d.min}" data-record="${esc(d.id)}"></div>
        <p class="small">${DRILL_AREAS[d.a] ? esc(DRILL_AREAS[d.a]) : ""}${W[d.wk] ? ` · from <a href="${learnHref(d.wk)}">${wkLabel(d.wk)}</a>` : ""}${stuck ? " · stuck? " + stuck : ""}${a ? ` · <a href="#/assignment/${a.id}">tests in the kit</a>` : ""} · ${s.attempts || 0} attempts</p>
        ${d.hint ? `<details class="sol"><summary>${icon("plus")} Hint</summary><div class="sol-body"><p>${inl(d.hint)}</p></div></details>` : ""}
        ${(d.key || []).length ? `<details class="sol"><summary>${icon("plus")} Answer key: open after the timer</summary><div class="sol-body"><ol>${d.key.map((x) => `<li>${inl(x)}</li>`).join("")}</ol></div></details>` : ""}
        <p>${askBtn("Review my attempt", `Review my timed attempt at the ${d.ty === "d" ? "debug " : ""}drill "${d.t}" (spec: ${d.spec}${d.check ? "; done when: " + d.check : ""}). Point out bugs, numerical issues and what an interviewer would push on:\n\n\`\`\`python\n\n\`\`\``, "review")}</p>
      </div></details>`;
  }

  /* #/tier1: the directory */
  pages.tier1 = function (arg) {
    const rows = T1.map((c) => {
      const L = CDSA.lists[c.id], nd = drillsFor(c).length, nq = DQ.filter((q) => qForCo(q, c)).length;
      return `<tr data-s="${c.s}" data-ai="${c.ai}" data-d="${c.mlT.map((d) => "ml:" + d).concat(c.swT.map((d) => "sw:" + d)).join(" ")}" data-q="${esc(norm([c.n, c.ml, c.sw].join(" ")))}">
        <td><a href="#/company/${c.id}"><strong>${esc(c.n)}</strong></a><div class="small muted">${esc(sectorName(c.s))}</div></td>
        <td data-label="AI focus"><span class="tag ${c.ai === 3 ? "now" : c.ai === 2 ? "next" : "base"}">${AI_LEVEL[c.ai]}</span></td>
        <td data-label="AI/ML areas"><div class="small">${esc(c.ml)}</div></td>
        <td data-label="Software areas"><div class="small">${esc(c.sw)}</div></td>
        <td data-label="Prep"><span class="small">${L ? Math.min(CDSA.top, L.items.length) + " DSA" : "—"} · ${nd} drills · ${nq} designs</span></td></tr>`;
    }).join("");
    const sel = /^(ml|sw):/.test(arg || "") ? arg : "";
    const secSel = SECTORS.some((s) => s.id === arg) ? arg : "";
    setContext("Tier-1 companies", T1.map((c) => `${c.n} (${sectorName(c.s)}; AI/ML: ${c.ml}; software: ${c.sw})`).join("\n"));
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Tier-1 companies</h1>
        <p class="lead">${T1.length} companies in ${SECTORS.length} sectors. Each company page has its most-asked DSA problems by pattern, the AI/ML coding drills its loop can ask, ML and software system design questions for each of its domains with model answers, and the flashcards it needs, week by week.</p>
        <p class="small muted">AI focus decides how much ML the coding rounds carry: ${[3, 2, 1].map((n) => `<b>${AI_LEVEL[n]}</b>: ${AI_HELP[n]}`).join(" ")}</p></section>
      <div class="panel fc-filters">
        <label>Sector <select id="t1-s"><option value="">All sectors</option>${SECTORS.map((s) => `<option value="${s.id}"${s.id === secSel ? " selected" : ""}>${esc(s.n)}</option>`).join("")}</select></label>
        <label>Domain <select id="t1-d">${domOptions(sel, "All domains")}</select></label>
        <label>AI focus <select id="t1-ai"><option value="">Any</option>${[3, 2, 1].map((n) => `<option value="${n}">${AI_LEVEL[n]}</option>`).join("")}</select></label>
        <label>Find <input id="t1-q" type="search" placeholder="Company or area"></label>
        <span class="small muted" id="t1-n" aria-live="polite"></span>
      </div>
      <section class="panel"><div class="tablewrap stack"><table class="t1"><thead><tr><th>Company</th><th>AI focus</th><th>AI/ML areas</th><th>Software areas</th><th>Prep</th></tr></thead><tbody id="t1-rows">${rows}</tbody></table></div></section>
      <details class="panel" id="t1-doms"><summary><b>Companies by domain</b></summary>
        ${["ml", "sw"].map((kind) => `<h3>${kind === "ml" ? "AI/ML domains" : "Software domains"}</h3>${Object.entries(DOMS[kind]).map(([d, n]) => {
          const cs = T1.filter((c) => (kind === "ml" ? c.mlT : c.swT).includes(d));
          return `<div class="dom-row"><a href="#/tier1/${kind}:${d}"><b>${esc(n)}</b></a> <span class="small muted">(${cs.length})</span><div class="topic-chips">${cs.map((c) => `<a class="chip" href="#/company/${c.id}">${esc(c.n)}</a>`).join("")}</div></div>`;
        }).join("")}`).join("")}</details>`;
  };
  function filterT1() {
    const s = ($("#t1-s") || {}).value || "", d = ($("#t1-d") || {}).value || "", ai = ($("#t1-ai") || {}).value || "", q = norm(($("#t1-q") || {}).value || "");
    let n = 0;
    $$("#t1-rows tr").forEach((tr) => {
      const ok = (!s || tr.dataset.s === s) && (!d || tr.dataset.d.split(" ").includes(d)) && (!ai || tr.dataset.ai === ai) && (!q || q.split(/\s+/).every((w) => tr.dataset.q.includes(w)));
      tr.hidden = !ok; if (ok) n++;
    });
    const out = $("#t1-n");
    if (out) out.textContent = `${n} of ${T1.length} companies`;
  }

  /* #/company/<id>: everything one company needs */
  pages.company = function (id) {
    const co = T1BY[id];
    if (!co) return notFound();
    const ds = drillsFor(co), byArea = {};
    ds.forEach((d) => (byArea[d.a] = byArea[d.a] || []).push(d));
    const drDone = ds.filter((d) => Store.drill(d.id).best).length;
    const qs = DQ.filter((q) => qForCo(q, co));
    const group = (kind) => {
      const doms = kind === "ml" ? co.mlT : co.swT, seen = new Set();
      return doms.map((d) => {
        const list = qs.filter((q) => q.kind === kind && q.dom.includes(d) && !seen.has(q.id));
        list.forEach((q) => seen.add(q.id));
        if (!list.length) return "";
        return `<div class="dq-group"><h4>${esc(domName(kind, d))}</h4><ul class="dq-list">${list.map((q) => {
          const v = (q.var || []).find(([ids]) => ids.includes(co.id));
          return `<li><a href="${qHref(q, co)}"><b>${esc(q.t)}</b></a>${q.drill ? ' <span class="tag base">Timed drill</span>' : ""}${Store.isChecked("dq:" + q.id) || Store.isChecked("sdd:" + q.id) ? ` <span class="tag now">Done</span>` : ""}<div class="small">${inl(q.q)}</div>${v ? `<div class="small dq-var"><b>At ${esc(co.n)}:</b> ${inl(v[1])}</div>` : ""}</li>`;
        }).join("")}</ul></div>`;
      }).join("");
    };
    const cards = allCards().filter((c) => coCard(c, co));
    const deckN = {};
    cards.forEach((c) => (deckN[c.d] = (deckN[c.d] || 0) + 1));
    const p1 = WEEKS.filter((k) => k !== "0" && +W[k].n <= P1_END);
    const perWeek = (k) => cards.filter((c) => c.w === +W[k].n).length;
    const loop = co.loop && (P.companies || []).find((x) => x.id === co.loop);
    const L = CDSA.lists[co.id], topDone = L ? L.items.slice(0, CDSA.top).filter((s) => Store.dsa(s.split("|")[0]).done).length : 0;
    setContext(co.n + " interview prep", `${co.n} (${sectorName(co.s)}, ${AI_LEVEL[co.ai]}). AI/ML areas: ${co.ml}. Software areas: ${co.sw}. Drills: ${ds.map((d) => d.t).join("; ")}. Design questions: ${qs.map((q) => q.t).join("; ")}.`);
    return `<section class="page-head"><div class="eyebrow"><a href="#/tier1">Tier-1 companies</a> · ${esc(sectorName(co.s))}</div><h1>${esc(co.n)}</h1>
        <p class="lead"><span class="tag ${co.ai === 3 ? "now" : co.ai === 2 ? "next" : "base"}">${AI_LEVEL[co.ai]}</span> ${AI_HELP[co.ai]}</p>
        <nav class="topic-chips" aria-label="On this page"><a class="chip" href="#co-dsa">DSA</a><a class="chip" href="#co-drills">AI/ML coding drills</a><a class="chip" href="#co-mlsd">ML system design</a><a class="chip" href="#co-swsd">Software design</a><a class="chip" href="#co-cards">Flashcards</a></nav></section>
      <section class="panel"><h2>Where ${esc(co.n)} hires</h2>
        <h4>AI/ML</h4><p>${esc(co.ml)}</p><div class="topic-chips">${co.mlT.map((d) => `<a class="chip" href="#/tier1/ml:${d}">${esc(domName("ml", d))}</a>`).join("")}</div>
        <h4>Software</h4><p>${esc(co.sw)}</p><div class="topic-chips">${co.swT.map((d) => `<a class="chip" href="#/tier1/sw:${d}">${esc(domName("sw", d))}</a>`).join("")}</div>
        ${loop ? `<p>${icon("building")} Round by round: <a href="#/companies/${loop.id}">${esc(loop.name)} interview loop</a></p>` : ""}
        <h4>Your prep at a glance</h4>
        <ul class="small"><li>DSA: ${topDone}/${L ? Math.min(CDSA.top, L.items.length) : 0} of the most-asked problems solved</li><li>AI/ML coding drills: ${drDone}/${ds.length} done under the timer</li>
          <li>System design: ${qs.filter((q) => Store.isChecked("dq:" + q.id) || Store.isChecked("sdd:" + q.id)).length}/${qs.length} questions practiced</li><li>Flashcards: ${cards.filter((c) => Store.card(c.id)).length}/${cards.length} started</li>
          <li>Flagship: pick the spike that fits ${esc(co.n)} with the <a href="#/flagship">deterministic spike chooser</a></li></ul></section>
      ${coDsaSection(co)}
      <section class="panel" id="co-drills"><div class="panel-h"><h2>AI/ML coding drills: ${ds.length}</h2><span class="pill">${drDone}/${ds.length} done</span></div>
        <p class="small muted">${esc(co.n)} is “${AI_LEVEL[co.ai]}”, so its set is: general drills up to level ${co.ai}, drills in its domains up to level ${co.ai + 1}${co.ai === 3 ? ", and every drill in the core areas (foundations, deep learning, transformers)" : ""}. More AI in the loop means more drills. Open one for the spec, timer, hint and answer key, or <a href="#/drills/co/${co.id}">practice them on the Drills page</a>.</p>
        ${Object.keys(DRILL_AREAS).filter((a) => byArea[a]).map((a) => `<h4>${esc(DRILL_AREAS[a])} <span class="small muted">(${byArea[a].length})</span></h4>${byArea[a].sort((x, y) => drillWeek(x) - drillWeek(y)).map((d) => drillCard(d)).join("")}`).join("")}
      </section>
      <section class="panel" id="co-mlsd"><h2>ML system design</h2><p class="small muted">Questions for each of ${esc(co.n)}'s AI/ML domains, with how they change at ${esc(co.n)} where that is public. Each opens with a 40-minute timer, then the model answer by section and the videos (course videos first, YouTube when the course has none).</p>${group("ml") || '<p class="muted">No ML design questions tagged for these domains yet.</p>'}</section>
      <section class="panel" id="co-swsd"><h2>Software system design</h2>${group("sw") || '<p class="muted">No software design questions tagged for these domains yet.</p>'}</section>
      <section class="panel" id="co-cards"><h2>Flashcards for ${esc(co.n)}: ${cards.length}</h2>
        <p class="small muted">Every card at or below ${esc(co.n)}'s AI level plus the cards in its domains, in plan order. They arrive week by week as your weeks start.</p>
        <div class="btn-row"><a class="btn primary" href="#/flashcards/co/${co.id}">${icon("cards")} Review ${esc(co.n)}'s cards</a><a class="btn ghost" href="#/flashback/${curWeekN()}/${co.id}">This week's flashback</a></div>
        <h4>By deck</h4><div class="topic-chips">${Object.entries(deckN).sort((a, b) => b[1] - a[1]).map(([d, n]) => `<span class="chip">${esc(d)} · ${n}</span>`).join("")}</div>
        <h4>Week by week (Phase 1)</h4><div class="wk-grid">${p1.map((k) => `<a class="wk-cell" href="#/flashback/${W[k].n}/${co.id}" title="Week ${W[k].n}: ${esc(W[k].title)}"><b>${W[k].n}</b><span>${perWeek(k)}</span></a>`).join("")}</div></section>`;
  };

  /* #/design: system design questions by company and domain; #/design/<id>[/<company>]: one question */
  pages.design = function (arg) {
    const [qid, cid] = (arg || "").split("/");
    if (qid) return designOne(DQ_BY[qid], T1BY[cid]);
    const co = T1BY[Store.setting("dqCo", "")], dom = Store.setting("dqDom", ""), kind = Store.setting("dqKind", "");
    const list = DQ.filter((q) => (!co || qForCo(q, co)) && (!dom || (dom.startsWith("ml:") ? q.mlD : q.swD).includes(dom.slice(3))) && (!kind || (kind === "app" ? q.app : q.kind === kind)));
    const apps = list.filter((q) => q.app), nApps = DQ.filter((q) => q.app).length;
    const appPanel = !apps.length ? "" : `<section class="panel" id="dq-apps"><h2>Full designs of well-known apps <span class="small muted">(${apps.length})</span></h2>
        <p class="small muted">Complete answers, section by section: requirements, numbers, API and data model, architecture, the key flows step by step, deep dives, failure modes, trade-offs and what interviewers look for. Sketch your own under the 40-minute timer first, then compare.</p>
        <div class="app-groups">${APP_GROUPS.map(([g, title, d]) => {
          const qs = apps.filter((q) => q.grp === g);
          return qs.length ? `<div class="app-group"><h3>${esc(title)}</h3><p class="small muted">${esc(d)}</p><ul class="app-list">${qs.map((q) => `<li><a class="app-link" href="${qHref(q, co)}"><b>${esc(q.app)}</b>${dqDone(q) ? ' <span class="tag now">Done</span>' : ""}<span>${esc(appSub(q))}</span></a></li>`).join("")}</ul></div>` : "";
        }).join("")}</div></section>`;
    const sec = (k) => {
      const qs = list.filter((q) => q.kind === k && !q.app);
      if (!qs.length) return "";
      return `<section class="panel"><h2>${k === "ml" ? "ML system design" : "Software system design"} <span class="small muted">(${qs.length})</span></h2><ul class="dq-list">${qs.map((q) => {
        const v = co && (q.var || []).find(([ids]) => ids.includes(co.id));
        return `<li><a href="${qHref(q, co)}"><b>${esc(q.t)}</b></a>${q.drill ? ' <span class="tag base">Timed drill</span>' : ""}${dqDone(q) ? ' <span class="tag now">Done</span>' : ""}<div class="small">${inl(q.q)}</div>${v ? `<div class="small dq-var"><b>At ${esc(co.n)}:</b> ${inl(v[1])}</div>` : ""}<div class="topic-chips">${domChips(q)}</div></li>`;
      }).join("")}</ul></section>`;
    };
    setContext("System design Q&A", list.map((q) => q.t + ": " + q.q).join("\n"));
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>System design Q&A</h1>
        <p class="lead">${DQ.filter((q) => q.kind === "ml" && !q.app).length} ML and ${DQ.filter((q) => q.kind === "sw" && !q.app).length} software design questions, each tagged with the domains that ask it (card fraud for banks, ranking for feeds, matching engines for trading firms), plus ${nApps} full designs of well-known apps: WhatsApp, Uber, ChatGPT, Face ID and more. Answer out loud under the 40-minute timer, then open the model answer.</p></section>
      <div class="panel fc-filters">
        <label>Company <select id="dq-co">${coOptions(co ? co.id : "", "All companies")}</select></label>
        <label>Domain <select id="dq-dom">${domOptions(dom, "All domains")}</select></label>
        <label>Kind <select id="dq-kind"><option value="">ML and software</option><option value="ml"${kind === "ml" ? " selected" : ""}>ML only</option><option value="sw"${kind === "sw" ? " selected" : ""}>Software only</option><option value="app"${kind === "app" ? " selected" : ""}>Full app designs only</option></select></label>
        <span class="small muted">${plural(list.length, "question")}</span></div>
      ${appPanel}${sec("ml")}${sec("sw")}${list.length ? "" : '<p class="panel muted">No questions match these filters.</p>'}`;
  };
  function designOne(q, co) {
    if (!q) return notFound();
    if (q.drill) { location.replace("#/drills/" + q.id); return ""; }
    const vars = (q.var || []).slice().sort((a, b) => (co && a[0].includes(co.id) ? -1 : co && b[0].includes(co.id) ? 1 : 0));
    const weeksOf = (id) => Array.from(new Set((VW[id] || []).map((x) => x.key))).filter((k) => W[k]);
    const cos = T1.filter((c) => qForCo(q, c));
    const ans = DQ_SECT.filter(([k]) => (q.a || {})[k] && q.a[k].length).map(([k, t]) => { const tag = k === "flow" ? "ol" : "ul"; return `<h4>${t}</h4><${tag}>${q.a[k].map((x) => `<li>${inl(x)}</li>`).join("")}</${tag}>`; }).join("");
    const relIds = Array.from(new Set((q.rel || []).concat(DQ.filter((x) => (x.rel || []).includes(q.id)).map((x) => x.id)))).filter((id) => DQ_BY[id] && id !== q.id);
    const related = !relIds.length ? "" : `<section class="panel"><h2>Related designs</h2><p class="small muted">${q.app ? "The general versions of this problem, and other designs that build on it." : "Full designs of real products that build on this one, and close relatives."}</p><ul class="dq-list">${relIds.map((id) => { const r = DQ_BY[id]; return `<li><a href="${qHref(r, co)}"><b>${esc(r.t)}</b></a>${r.drill ? ' <span class="tag base">Timed drill</span>' : r.app ? ' <span class="tag core">Full app design</span>' : ""}${dqDone(r) ? ' <span class="tag now">Done</span>' : ""}<div class="small">${inl(r.q)}</div></li>`; }).join("")}</ul></section>`;
    const kindLabel = q.app ? `Full app design · ${esc((APP_GROUP[q.grp] || [, ""])[1])}` : q.kind === "ml" ? "ML system design" : "Software system design";
    setContext("Design: " + q.t, `${q.q}\n${DQ_SECT.filter(([k]) => (q.a || {})[k]).map(([k, t]) => t + ": " + q.a[k].join(" ")).join("\n")}`);
    return `<section class="page-head"><div class="eyebrow"><a href="#/design">System design Q&A</a> · ${kindLabel}</div><h1>${esc(q.t)}</h1>
        <p class="lead">${inl(q.q)}</p><div class="topic-chips">${domChips(q)}</div></section>
      ${vars.length ? `<section class="panel"><h2>How it changes by company</h2><ul class="dq-vars">${vars.map(([ids, t]) => `<li${co && ids.includes(co.id) ? ' class="hl"' : ""}><b>${ids.map((i) => (T1BY[i] ? `<a href="#/company/${i}">${esc(T1BY[i].n)}</a>` : esc(i))).join(", ")}:</b> ${inl(t)}</li>`).join("")}</ul></section>` : ""}
      <section class="panel"><h2>Your turn: 40 minutes</h2>
        <p class="small muted">Clarify, estimate, sketch the API and data, draw the architecture, then go deep where the interviewer pushes. Talk out loud or write it below, and only then open the model answer.</p>
        <div class="timer" data-timer="dq:${esc(q.id)}" data-min="40"></div>
        <div class="btn-row">${askBtn("Interview me", `Run a 40-minute ${q.kind === "ml" ? "ML" : "software"} system design interview${co ? " as " + co.n + " would" : ""}. Question: ${q.t}. ${q.q} Let me ask clarifying questions first, push back on my numbers and trade-offs, and don't give me the answer.`, "interviewer", "primary")}
          ${askBtn("Grade my design", `Grade my design for "${q.t}" against this model answer, section by section, and tell me what I missed:\n${DQ_SECT.filter(([k]) => (q.a || {})[k]).map(([k, t]) => t + ": " + q.a[k].join(" ")).join("\n")}\n\nMy design:\n`, "review")}</div>
        <textarea class="note" data-text="dq:${esc(q.id)}" placeholder="Your numbers, your design, what you missed…">${esc(Store.getText("dq:" + q.id))}</textarea>
        ${chk("dq:" + q.id, "I answered it under the timer and checked it against the model answer")}</section>
      <details class="panel sdd-key"><summary><b>${q.app ? "The full design" : "Model answer"}</b>: open after you have answered</summary>${ans}</details>
      ${related}
      <section class="panel"><h2>Watch</h2>
        ${(q.v || []).length ? `<h4>In the course</h4>${q.v.map((id) => `<div class="dq-v">${vchip(id)}${weeksOf(id).length ? `<span class="small muted">taught in ${weeksOf(id).map((k) => `<a href="${learnHref(k, "v/" + id)}">${wkLabel(k)}</a>`).join(", ")}</span>` : ""}</div>`).join("")}` : ""}
        ${(q.yv || []).length ? `<h4>On YouTube</h4><div class="vchips">${q.yv.map((id) => { const v = (P.designVideos || {})[id] || [id, ""]; return `<a class="vchip" href="https://www.youtube.com/watch?v=${esc(id)}" target="_blank" rel="noopener">${icon("play")}<span><b>${esc(v[0])}</b><small>${esc(v[1])} · YouTube</small></span><span class="sr-only"> (opens YouTube)</span></a>`; }).join("")}</div>` : ""}
        ${q.yt ? `<p class="small">${icon("search")} More on YouTube: ${ext(MD.ytSearch(q.yt), esc(q.yt))}</p>` : ""}
        ${(q.wk || []).filter((k) => W[k]).length ? `<h4>Review these weeks</h4><div class="topic-chips">${q.wk.filter((k) => W[k]).map((k) => `<a class="chip" href="${learnHref(k)}">${wkLabel(k)}: ${esc(W[k].title)}</a>`).join("")}</div>` : ""}</section>
      <section class="panel"><h2>Companies that ask it (${cos.length})</h2><div class="topic-chips">${cos.map((c) => `<a class="chip" href="#/company/${c.id}">${esc(c.n)}</a>`).join("")}</div></section>`;
  }

  /* #/flashback: everything a week taught on one page; #/flashback/<n>[/<company>] */
  pages.flashback = function (arg) {
    const f = fcFilter(), co = f.co && T1BY[f.co];
    const cardsOf = (n) => allCards().filter((c) => c.w === n && c.d !== CHECK_DECK && (!co || coCard(c, co)) && (!f.dom || domCard(c, f.dom)));
    const n = +(arg || "").split("/")[0];
    const k = WEEKS.find((x) => x !== "0" && +W[x].n === n);
    if (!arg) {
      const row = (x) => { const w = W[x], m = +w.n; return `<tr><td><a href="#/flashback/${m}"><b>Week ${m}</b></a></td><td>${esc(w.title)}<div class="small muted">${esc(w.dates)}</div></td><td>${cardsOf(m).length}</td><td>${w.chk.length}</td><td>${DRILLS.filter((d) => d.wk === x && (!co || drillFor(d, co))).length}</td></tr>`; };
      const head = `<thead><tr><th>Week</th><th>Topic</th><th>Cards</th><th>Self-checks</th><th>Drills</th></tr></thead>`;
      return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Weekly flashback</h1>
          <p class="lead">One page per week with everything it taught: the math, the goals, the videos, the concepts, the self-check with model answers, and the flashcards, drills and design questions that belong to it. Read one to refresh a week in ten minutes.</p></section>
        ${fcFilters(f, false)}
        <section class="panel"><h2>Phase 1: weeks 1–${P1_END}</h2><div class="tablewrap"><table>${head}<tbody>${WEEKS.filter((x) => x !== "0" && +W[x].n <= P1_END).map(row).join("")}</tbody></table></div></section>
        <details class="panel"><summary><b>Interview season and Phase 2: weeks ${P1_END + 1}–${NWEEKS}</b></summary><div class="tablewrap"><table>${head}<tbody>${WEEKS.filter((x) => x !== "0" && +W[x].n > P1_END).map(row).join("")}</tbody></table></div></details>`;
    }
    if (!k) return notFound();
    const w = W[k], cards = cardsOf(n);
    const drills = DRILLS.filter((d) => d.wk === k && (!co || drillFor(d, co)));
    const qs = DQ.filter((q) => (q.wk || []).includes(k) && (!co || qForCo(q, co)));
    const concepts = Array.from(new Set(w.chk.map(([, c]) => c)));
    const vids = (WATCH[k] || []).filter((v) => !v.opt);
    const prev = weekOffset(k, 1), next = weekOffset(k, -1);
    const probs = dsaGroups(k).flatMap((g) => g.items.map(parseProb));
    setContext(`Flashback: ${wkLabel(k)}`, `${w.title}. Goals: ${w.core.join("; ")}. Self-check: ${w.chk.map(([q]) => q).join(" | ")}`);
    return `<section class="page-head"><div class="eyebrow"><a href="#/flashback">Weekly flashback</a> · ${esc(w.dates)}</div><h1>Flashback: week ${n}</h1>
        <p class="lead">${esc(w.title)}</p>
        <div class="btn-row">${prev && prev !== "0" ? `<a class="btn ghost sm" href="#/flashback/${W[prev].n}">${icon("chevL")} Week ${W[prev].n}</a>` : ""}<a class="btn ghost sm" href="${learnHref(k)}">Open the week</a>${next ? `<a class="btn ghost sm" href="#/flashback/${W[next].n}">Week ${W[next].n} ${icon("chevR")}</a>` : ""}</div></section>
      ${fcFilters(f, false)}
      <section class="panel"><h2>What you learned</h2>
        ${w.math ? `<h4>Math first: ${inl(w.math.t)}</h4>${w.math.why ? `<p class="small">${inl(w.math.why)}</p>` : ""}${(w.math.p || []).length ? `<ul class="small">${w.math.p.map((x) => `<li>${inl(x)}</li>`).join("")}</ul>` : ""}` : ""}
        <h4>Goals</h4><ul>${w.core.map((x) => `<li>${inl(x)}</li>`).join("")}</ul>
        ${w.done ? `<p class="small"><b>Done when:</b> ${inl(w.done)}</p>` : ""}
        ${concepts.length ? `<h4>Concepts</h4><div class="topic-chips">${concepts.map((c) => `<a class="chip" href="#/depth/${esc(c)}">${esc(conceptName(c))}</a>`).join("")}</div>` : ""}
        ${vids.length ? `<h4>Videos</h4><div class="vchips">${vids.map((v) => vchip(v.id)).join("")}</div>` : ""}
        ${probs.length ? `<h4>DSA: ${esc(w.dsa || "")}</h4><div class="topic-chips">${probs.map((p) => `<a class="chip${Store.dsa(p.slug).done ? " done" : ""}" href="https://leetcode.com/problems/${esc(p.slug)}/" target="_blank" rel="noopener">${esc(p.name)}</a>`).join("")}</div>` : ""}</section>
      ${w.chk.length ? `<section class="panel"><h2>Self-check</h2>${w.chk.map(([q], i) => `<div class="fb-q"><p><b>${i + 1}.</b> ${inl(q)}</p>${checkAnswer(k, i)}</div>`).join("")}</section>` : ""}
      <section class="panel"><div class="panel-h"><h2>Flashcards from this week: ${cards.length}</h2>${cards.length ? `<a class="btn sm primary" href="#/flashcards/week/${n}">${icon("cards")} Review them</a>` : ""}</div>
        ${co || f.dom ? `<p class="small muted">Filtered to ${co ? esc(co.n) : ""}${co && f.dom ? ", " : ""}${f.dom ? esc(domName(...f.dom.split(":"))) : ""}.</p>` : ""}
        ${cards.map((c) => fbCard(c)).join("") || '<p class="muted small">No cards for this week with these filters.</p>'}</section>
      ${drills.length ? `<section class="panel"><h2>Coding drills that open this week</h2>${drills.map((d) => drillCard(d)).join("")}</section>` : ""}
      ${qs.length ? `<section class="panel"><h2>System design questions that use this week</h2><ul class="dq-list">${qs.map((q) => `<li><a href="${qHref(q, co)}"><b>${esc(q.t)}</b></a><div class="small">${inl(q.q)}</div></li>`).join("")}</ul></section>` : ""}`;
  };

  /* ---- flashcards */
  // Week options for the flashcard and flashback filters.
  const weekOptions = (sel) => [["upto", `Up to my week (week ${curWeekN()})`], ["p1", `Phase 1 (weeks 1–${P1_END})`], ["all", "All weeks"]].map(([v, l]) => `<option value="${v}"${sel === v ? " selected" : ""}>${l}</option>`).join("")
    + `<optgroup label="One week">${WEEKS.filter((k) => k !== "0").map((k) => `<option value="w${W[k].n}"${sel === "w" + W[k].n ? " selected" : ""}>Week ${W[k].n}: ${esc(W[k].title)}</option>`).join("")}</optgroup>`;
  const cardAns = (c) => (c.multi ? ansLines(c.a) : `<p>${inl(c.a)}</p>`);
  function fcFilters(f, withDeck, decks) {
    return `<div class="panel fc-filters">
      ${withDeck ? `<label>Deck <select id="fc-deck">${decks.map((d) => `<option ${d === fcState.deck ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>` : ""}
      <label>Company <select id="fc-co">${coOptions(f.co, "All companies")}</select></label>
      <label>Domain <select id="fc-dom">${domOptions(f.dom, "All domains")}</select></label>
      ${withDeck ? `<label>Weeks <select id="fc-wk">${weekOptions(f.wk)}</select></label>${infoTip("About the Weeks filter", `<p><b>Up to my week</b> (the default): new cards come only from weeks you have reached, so you never review something the plan has not taught yet.</p><p><b>Phase 1</b> or <b>All weeks</b>: read ahead, or catch up on weeks you skipped. <b>One week</b>: drill a single week before its exit test.</p><p>Cards you have already started always stay in your reviews, whatever you pick here.</p>`)}` : ""}
      ${withDeck ? infoTip("About the Company and Domain filters", `<p>Pick a company to review only the cards its interviews need (the same rule as its company page). Pick a domain (fraud, recommender systems, payments…) to drill one area.</p><p>Leave both on “All” for your normal daily review.</p>`) : ""}
    </div>`;
  }
  const fcTabs = (view) => `<nav class="fc-tabs" aria-label="Flashcard views"><a href="#/flashcards"${view === "review" ? ' aria-current="page"' : ""}>${icon("cards")} Review</a><a href="#/flashcards/browse"${view === "browse" ? ' aria-current="page"' : ""}>${icon("grid")} Browse all ${allCards().length}</a><button type="button" class="btn ghost sm" data-qreview>${icon("bolt")} Quick review</button></nav>`;
  const ANKI_TIP = `<p><b>Anki</b> is a free flashcard app for computers and Android (paid on iPhone) that schedules cards the same way this page does. This button downloads every card of the plan, plus yours, as <code>cards.txt</code>: one card per line, question, answer and deck separated by tabs.</p>
    <ol><li>Install Anki from <a href="https://apps.ankiweb.net" target="_blank" rel="noopener">apps.ankiweb.net</a>.</li><li>In Anki: <b>File → Import</b>, choose <code>cards.txt</code>.</li><li>Set <b>Field separator: Tab</b>; map field 1 to <b>Front</b>, field 2 to <b>Back</b>, field 3 to <b>Tags</b> (or <b>Deck</b>).</li><li>Import, then review there.</li></ol>
    <p>Use it if you would rather review on your phone. Your review history here does not move to Anki: pick one place to review, or every card comes up twice.</p>`;
  const NEWDAY_TIP = `<p>How many cards you have <b>never seen</b> join your reviews each day. Cards you already study come back on their own schedule and are always shown, whatever this number is.</p>
    <p>Each new card a day adds about 10 short reviews a day once it settles: <b>10 new a day ≈ 100 reviews ≈ 15 minutes</b>.</p>
    <ul><li><b>10</b>: the default, fits the plan's 15 minutes a day.</li><li><b>5</b>: a heavy week, or more than ~100 cards due.</li><li><b>15–20</b>: catching up on earlier weeks.</li><li><b>0</b>: pause new cards; reviews go on.</li></ul>`;
  const GRADE_TIP = `<p>Grade how well you recalled the answer <b>before</b> you saw it:</p><ul><li><b>Again</b> (1): wrong or blank. The card comes back tomorrow.</li><li><b>Hard</b> (2): right, but slowly or partly. A short gap.</li><li><b>Good</b> (3): right with some effort. The normal gap, which grows each time.</li><li><b>Easy</b> (4): instant. A long gap.</li></ul><p>Be honest: grading generously only moves the forgetting to your interview.</p>`;
  pages.flashcards = function (view) {
    if (view === "browse") return fcBrowse();
    const f = fcFilter(), co = f.co && T1BY[f.co];
    const deckNames = Array.from(new Set(allCards().map((c) => c.d)));
    const decks = ["All"].concat(allCards().some((c) => cardNotes(c).length) ? [NOTE_DECK] : [], deckNames);
    if (!decks.includes(fcState.deck)) fcState.deck = "All";
    const { due, fresh, all } = dueCards(fcState.deck, f);
    const queue = due.concat(fresh);
    if (!fcState.current || !queue.find((c) => c.id === fcState.current)) { fcState.current = queue.length ? queue[0].id : null; fcState.shown = false; }
    const card = all.find((c) => c.id === fcState.current), notes = card ? cardNotes(card) : [];
    const wkTxt = f.wk === "upto" ? (curWeekN() > 1 ? `weeks 1–${curWeekN()}` : "week 1") : f.wk === "p1" ? `Phase 1 (weeks 1–${P1_END})` : f.wk === "all" ? "every week" : "week " + f.wk.slice(1);
    setContext("Flashcards", card ? "Current card: " + card.q : "Flashcards page");
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Flashcards</h1><p class="lead">Spaced repetition, 15 minutes a day. Space shows the answer; 1–4 grade it. New cards arrive in plan order, week 1 first, so you review what you have learned and nothing you haven't.${NOTES.length ? ` Cards made from <a href="#/notes">your Notion notes</a> link back to the note; pick “${NOTE_DECK}” to review only those.` : ""}</p>${fcTabs("review")}</section>
      ${fcFilters(f, true, decks)}
      <div class="panel row"><span>Due: <strong>${due.length}</strong> · New today: <strong>${fresh.length}</strong> · In this set: ${all.length}</span>
        <span class="grow"></span><span class="small muted">Review streak: ${streak(Store.state.reviews)} days</span></div>
      <p class="small muted fc-scope">New cards from ${wkTxt}${co ? `, the cards ${esc(co.n)} needs (<a href="#/company/${co.id}">its page</a>)` : ""}${f.dom ? `, domain: ${esc(domName(...f.dom.split(":")))}` : ""}. The ${CHECK_DECK} deck holds every week's self-check with its model answer. Everything a week taught on one page: <a href="#/flashback/${curWeekN()}">week ${curWeekN()} flashback</a> · <a href="#/flashback">all weeks</a></p>
      <div class="panel fc">${card ? `
        <span class="pill">${esc(card.d)}</span>${card.w ? ` <a class="pill" href="#/flashback/${card.w}">Week ${card.w}</a>` : ""}${notes.length ? ` <span class="pill note">${icon("doc")} Your notes</span>` : ""}
        <div class="fc-q">${inl(card.q)}</div>
        ${fcState.shown ? `<div class="fc-a">${cardAns(card)}</div>
          ${card.wk ? `<p class="fc-src">${icon("check")}<span>From the <a href="${learnHref(card.wk, "wrap")}">${wkLabel(card.wk)} self-check</a></span></p>` : ""}
          ${notes.length ? `<p class="fc-src">${icon("doc")}<span>Your note: ${notes.map(noteLink).join(" · ")}</span></p>` : ""}
          <div class="fc-grades"><button data-grade="0" class="btn bad">Again</button><button data-grade="3" class="btn ghost">Hard</button><button data-grade="4" class="btn good">Good</button><button data-grade="5" class="btn ghost">Easy</button>${infoTip("What do Again, Hard, Good and Easy do?", GRADE_TIP)}</div>`
          : `<p class="small muted">Answer out loud (or on paper) first.</p><button id="fc-show" class="btn primary">Show answer (space)</button>`}
        <p>${askBtn("Explain this card deeper", `Explain this flashcard more deeply and give me a related harder question: Q: ${card.q} A: ${card.a}`, "explain")}</p>`
        : `<p>Nothing due in this set. ${f.wk === "upto" ? `New cards unlock as your weeks start; to read ahead, set Weeks to “Phase 1” or “All weeks”.` : "Widen the filters above, or add 5–10 cards for today's topic below."}</p>`}</div>
      <div class="two-col">
        <section class="panel"><h3>Add a card</h3>
          <label>Deck <input id="fc-new-d" list="fc-decks" value="${esc(fcState.deck === "All" || fcState.deck === NOTE_DECK || fcState.deck === CHECK_DECK ? "DL" : fcState.deck)}"><datalist id="fc-decks">${deckNames.map((d) => `<option value="${esc(d)}">`).join("")}</datalist></label>
          <label>Question <textarea id="fc-new-q" rows="2"></textarea></label>
          <label>Answer <textarea id="fc-new-a" rows="3"></textarea></label>
          <button id="fc-add" class="btn primary">Add card</button></section>
        <section class="panel"><h3>Anki export / settings</h3>
          <p class="small">Prefer the Anki app? Download every card as a file Anki can import.</p>
          <div class="tip-row"><button id="fc-export" class="btn ghost">Download cards.txt for Anki</button>${infoTip("What is the Anki download and how do I use it?", ANKI_TIP)}</div>
          <div class="tip-row"><label for="fc-newday">New cards per day</label>${infoTip("What does New cards per day change?", NEWDAY_TIP)}</div>
          <input id="fc-newday" type="number" min="0" max="100" value="${Store.setting("newPerDay", 10)}">
          <h4>Your cards (${Store.state.customCards.length})</h4>
          <div class="mycards">${Store.state.customCards.map((c) => `<div class="small">${esc(c.d)} · ${esc(c.q)} <button class="btn ghost xs" data-delcard="${esc(c.id)}">✕</button></div>`).join("") || '<p class="small muted">None yet.</p>'}</div></section>
      </div>`;
  };

  // Browse every card, grouped by the week that teaches it, the answer one click away. The search box filters in place.
  function fcBrowse() {
    const f = fcFilter(), co = f.co && T1BY[f.co], wk = Store.setting("fbrWk", "all"), cur = curWeekN();
    const deckNames = Array.from(new Set(allCards().map((c) => c.d)));
    const decks = ["All"].concat(allCards().some((c) => cardNotes(c).length) ? [NOTE_DECK] : [], deckNames);
    if (!decks.includes(fcState.deck)) fcState.deck = "All";
    const deck = fcState.deck;
    const cards = allCards().filter((c) => (deck === "All" || (deck === NOTE_DECK ? cardNotes(c).length : c.d === deck)) && (!co || coCard(c, co)) && (!f.dom || domCard(c, f.dom)) && weekOk(c, wk));
    const groups = new Map();
    cards.slice().sort((a, b) => (a.w || 0) - (b.w || 0)).forEach((c) => { const n = c.w || 0; if (!groups.has(n)) groups.set(n, []); groups.get(n).push(c); });
    const kOf = (n) => WEEKS.find((x) => x !== "0" && +W[x].n === n);
    const st = { new: 0, due: 0, later: 0 };
    cards.forEach((c) => st[cardState(c)]++);
    const wopts = [["all", "All weeks"], ["upto", `Up to my week (week ${cur})`], ["p1", `Phase 1 (weeks 1–${P1_END})`]].map(([v, l]) => `<option value="${v}"${wk === v ? " selected" : ""}>${l}</option>`).join("")
      + `<optgroup label="One week">${WEEKS.filter((x) => x !== "0").map((x) => `<option value="w${W[x].n}"${wk === "w" + W[x].n ? " selected" : ""}>Week ${W[x].n}: ${esc(W[x].title)}</option>`).join("")}</optgroup>`;
    setContext("Flashcards: browse", `${cards.length} cards. ` + cards.slice(0, 60).map((c) => c.q).join(" | "));
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Flashcards</h1>
        <p class="lead">Every card in the plan, grouped by the week that teaches it. Open a card to see its answer; review a whole week with one click. Your current week (${cur}) is open.</p>${fcTabs("browse")}</section>
      <div class="panel fc-filters">
        <label class="fcb-search">Search <input id="fcb-q" type="search" value="${esc(fcState.q)}" placeholder="attention, KV cache, fraud…" autocomplete="off"></label>
        <label>Deck <select id="fc-deck">${decks.map((d) => `<option ${d === deck ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>
        <label>Company <select id="fc-co">${coOptions(f.co, "All companies")}</select></label>
        <label>Domain <select id="fc-dom">${domOptions(f.dom, "All domains")}</select></label>
        <label>Weeks <select id="fcb-wk">${wopts}</select></label></div>
      <div class="panel row"><span>${plural(cards.length, "card")} · ${st.new} new · ${st.due} due today · ${st.later} scheduled</span> <span class="small muted" id="fcb-shown" aria-live="polite"></span>
        <span class="grow"></span><button type="button" class="btn ghost sm" data-fcb-open="1">Open all weeks</button><button type="button" class="btn ghost sm" data-fcb-open="0">Close all</button></div>
      ${[...groups.keys()].map((n) => {
        const k = kOf(n), list = groups.get(n);
        return `<details class="panel fcb-week" id="fcb-w${n}"${n === cur ? " open" : ""}><summary><span class="fcb-wn">${n ? "Week " + n : "Your own cards"}</span><span class="fcb-wt">${k ? esc(W[k].title) : "made before week 1"}</span><span class="pill fcb-n">${list.length}</span>${icon("chevD", "topic-chev")}</summary>
          ${k ? `<div class="btn-row"><a class="btn sm primary" href="#/flashcards/week/${n}">${icon("cards")} Review week ${n}</a><a class="btn sm ghost" href="${learnHref(k, "cards")}">Open week ${n}</a><a class="btn sm ghost" href="#/flashback/${n}">Week ${n} flashback</a></div>` : ""}
          ${list.map((c) => fbCard(c, { search: true })).join("")}</details>`;
      }).join("") || '<p class="panel muted">No cards match these filters.</p>'}`;
  }
  function fcbFilter() {
    const q = $("#fcb-q");
    if (!q) return;
    fcState.q = q.value;
    const toks = norm(q.value).split(/\s+/).filter(Boolean);
    let shown = 0;
    $$(".fcb-week").forEach((g) => {
      let n = 0;
      $$("details.fb-card", g).forEach((c) => { const ok = toks.every((t) => (c.dataset.t || "").includes(t)); c.hidden = !ok; if (ok) n++; });
      g.hidden = !n;
      const pill = $(".fcb-n", g);
      if (pill) pill.textContent = n;
      if (toks.length && n) g.open = true;
      shown += n;
    });
    const out = $("#fcb-shown");
    if (out) out.textContent = toks.length ? `· ${plural(shown, "match", "matches")} for “${q.value.trim()}”` : "";
  }

  /* ---- quick review: the flashcards in a dialog, from the top bar of every page */
  const qr = { current: null, shown: false, done: 0, wk: "" };
  let qrFrom = null;
  function qrRender() {
    const d = $("#qreview");
    if (!d) return;
    const f = Object.assign(fcFilter(), qr.wk ? { wk: qr.wk } : {}), { due, fresh } = dueCards("All", f), queue = due.concat(fresh);
    if (!qr.current || !queue.find((c) => c.id === qr.current)) { qr.current = queue.length ? queue[0].id : null; qr.shown = false; }
    const c = qr.current && allCards().find((x) => x.id === qr.current);
    const wkN = qr.wk ? +qr.wk.slice(1) : 0, curK = currentKey() === "0" ? WEEKS[1] : currentKey();
    d.innerHTML = `<div class="qr-box">
      <div class="qr-h"><h2 id="qr-h">${icon("cards")} Quick review${wkN ? `: week ${wkN}` : ""}</h2><span class="grow"></span><button type="button" class="pal-esc" data-qr-close aria-label="Close quick review">Esc</button></div>
      <p class="qr-c small muted">${due.length} due · ${fresh.length} new left today${qr.done ? ` · ${qr.done} reviewed now` : ""}</p>
      <div class="qr-body">${c ? `<div class="qr-meta"><span class="pill">${esc(c.d)}</span>${c.w ? `<a class="pill" href="#/flashback/${c.w}" data-qr-nav>Week ${c.w}</a>` : ""}</div>
        <div class="fc-q">${inl(c.q)}</div>
        ${qr.shown ? `<div class="fc-a">${cardAns(c)}</div><div class="fc-grades" role="group" aria-label="How well did you recall it?"><button class="btn bad" data-qr-grade="0">Again <kbd>1</kbd></button><button class="btn ghost" data-qr-grade="3">Hard <kbd>2</kbd></button><button class="btn good" data-qr-grade="4">Good <kbd>3</kbd></button><button class="btn ghost" data-qr-grade="5">Easy <kbd>4</kbd></button></div>`
          : `<p class="small muted">Say the answer out loud first.</p><button type="button" class="btn primary" data-qr-show>Show answer <kbd>Space</kbd></button>`}`
        : `<p><b>Nothing due${wkN ? ` in week ${wkN}` : ""} right now.</b> ${qr.done ? `You reviewed ${plural(qr.done, "card")}. ` : ""}${wkN ? "" : "New cards unlock as your weeks start; browse every card to read ahead."}</p>`}</div>
      <div class="qr-foot"><a href="#/flashcards/browse" data-qr-nav>${icon("grid")} Browse all cards</a><a href="${learnHref(curK, "cards")}" data-qr-nav>${icon("cal")} This week's cards</a><a href="#/flashcards" data-qr-nav>${icon("cards")} Flashcards page</a></div></div>`;
  }
  function openQuick(from, wk) {
    const d = $("#qreview");
    if (!d) return;
    closeMenu(false);
    if (!d.open) { qrFrom = from || document.activeElement; qr.done = 0; }
    qr.wk = wk && /^w\d+$/.test(wk) ? wk : ""; qr.current = null; qr.shown = false;
    qrRender();
    if (!d.open) d.showModal();
    qrFocus();
  }
  const qrFocus = () => { const b = $("#qreview [data-qr-show], #qreview [data-qr-grade='4'], #qreview [data-qr-close]"); if (b) b.focus(); };
  function qrAct(e) {
    const d = $("#qreview"), t = e.target;
    if (t === d || t.closest("[data-qr-close]")) { d.close(); return; }
    if (t.closest("[data-qr-nav]")) { d.close(); return; } // the link then navigates
    if (t.closest("[data-qr-show]")) { qr.shown = true; qrRender(); qrFocus(); return; }
    const g = t.closest("[data-qr-grade]");
    if (g) { gradeCard(qr.current, +g.dataset.qrGrade); qr.done++; qr.current = null; qr.shown = false; qrRender(); qrFocus(); refreshSide(); }
  }
  function initQuick() {
    const d = $("#qreview");
    if (!d) return;
    d.addEventListener("click", qrAct);
    d.addEventListener("keydown", (e) => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.key === " " || e.key === "Enter") && !qr.shown && qr.current && !e.target.closest("a")) { e.preventDefault(); qr.shown = true; qrRender(); qrFocus(); return; }
      const g = { 1: 0, 2: 3, 3: 4, 4: 5 }[e.key];
      if (g !== undefined && qr.shown && qr.current) { e.preventDefault(); gradeCard(qr.current, g); qr.done++; qr.current = null; qr.shown = false; qrRender(); qrFocus(); refreshSide(); }
    });
    d.addEventListener("close", () => {
      if (qr.done && document.body.dataset.page === "flashcards") { fcState.current = null; fcState.shown = false; rerender(); }
      if (qrFrom && qrFrom.isConnected) qrFrom.focus();
      qrFrom = null;
    });
  }

  /* ---- library */
  pages.library = function () {
    const seen = new Set();
    const groups = [];
    MODS.forEach((n) => {
      const ids = [];
      modWeeks(n).forEach((k) => WATCH[k].forEach((v) => { if (!seen.has(v.id)) { seen.add(v.id); ids.push({ id: v.id, k, opt: v.opt }); } }));
      groups.push({ title: n === 0 ? "Setup week" : `Unit ${n} · ${modTitle(n)}`, ids });
    });
    const more = (title, list, closed) => { const ids = list.filter((id) => !seen.has(id)).map((id) => { seen.add(id); return { id }; }); if (ids.length) groups.push({ title, ids, closed }); };
    more("Projects and drills", P.projects.flatMap((p) => p.videos || []).concat(P.mlDrills.map((d) => d.ref)));
    more("OpenCV (cv2) side course", ocVideos());
    more("GenAI engineer course", gVideos());
    more("DSA: pattern lectures", Object.values(P.dsaLearn || {}).flat());
    more("DSA: problem solutions", Object.values(P.dsaVideo || {}), true);
    const channels = Array.from(new Set(Object.values(P.lib).map((x) => x[1]))).map((c) => [c, Object.values(P.lib).filter((x) => x[1] === c).length]).sort((a, b) => b[1] - a[1]);
    const total = Object.keys(P.lib).length;
    const watched = Object.keys(P.lib).filter((id) => Store.isChecked("y:" + id)).length;
    const row = (x) => { const L = lib(x.id); const d = Store.isChecked("y:" + x.id);
      return `<div class="lrow${d ? " done" : ""}" data-st="y:${esc(x.id)}" data-f="${esc((L[0] + " " + L[1] + " " + (x.k ? wkShort(x.k) : "")).toLowerCase())}" data-ch="${esc(L[1])}" data-opt="${x.opt ? 1 : 0}">
        <input type="checkbox" title="Watched" aria-label="Watched: ${esc(L[0])}" data-check="y:${esc(x.id)}" ${d ? "checked" : ""}>
        <a class="lr-t" href="${ytUrl(x.id)}" data-play="${esc(x.id)}">${esc(L[0])}</a>
        <span class="lr-m">${esc(L[1])}${L[2] ? " · " + dur(L[2]) : ""}</span>
        ${x.k ? `<a class="chip sm${x.opt ? " opt" : ""}" href="${learnHref(x.k, "v/" + x.id)}" title="${x.opt ? "Optional in" : "Core in"} ${wkLabel(x.k)}">${wkShort(x.k)}</a>` : ""}</div>`; };
    const refs = Object.keys(P.videos).filter((k) => ["playlist", "channel"].includes(P.videos[k].k));
    setContext("Video library", `${total} videos. Channels: ` + channels.slice(0, 20).map((c) => c[0]).join(", "));
    return `<section class="page-head"><div class="eyebrow">Library</div><h1>Video library</h1>
        <p class="lead">Every video in the course, ${watched}/${total} watched. Click a title to play it here; the week tag opens it inside the course. Looking for one concept? The <a href="#/depth">Depth library</a> groups the Fix and Deepen videos by concept.</p></section>
      <div class="panel filters">
        <input id="lib-q" type="search" aria-label="Search the video library" placeholder="Search titles, channels, weeks (e.g. “attention”, “Vizuara”, “W12”)…">
        <select id="lib-ch" aria-label="Channel"><option value="">All channels</option>${channels.map(([c, n]) => `<option value="${esc(c)}">${esc(c)} (${n})</option>`).join("")}</select>
        <select id="lib-st" aria-label="Watched or not"><option value="">All</option><option value="todo">Not watched</option><option value="done">Watched</option></select>
        <label class="inline"><input type="checkbox" id="lib-core"> Core only</label>
      </div>
      ${groups.map((g) => `<details class="panel lgroup" ${g.closed ? "" : "open"}><summary><b>${esc(g.title)}</b> <span class="muted small">${g.ids.length}</span></summary><div class="lrows">${g.ids.map(row).join("")}</div></details>`).join("")}
      <details class="panel lgroup"><summary><b>Channels and playlists for browsing</b> <span class="muted small">${refs.length}</span></summary>${refs.map(refRow).join("")}</details>`;
  };
  function filterLibrary() {
    const q = ($("#lib-q") || {}).value || "";
    const ch = ($("#lib-ch") || {}).value || "";
    const st = ($("#lib-st") || {}).value || "";
    const core = ($("#lib-core") || {}).checked;
    const ql = q.toLowerCase().trim();
    $$(".lrow").forEach((r) => {
      const d = r.classList.contains("done");
      r.hidden = (ql && !r.dataset.f.includes(ql)) || (ch && r.dataset.ch !== ch) || (st === "done" && !d) || (st === "todo" && d) || (core && r.dataset.opt === "1");
    });
    $$(".lgroup").forEach((g) => { const rows = $$(".lrow", g); if (rows.length) { g.hidden = rows.every((r) => r.hidden); if (ql || ch || st || core) g.open = true; } });
  }

  /* ---- plan guide sections (markdown) */
  pages.section = function (id) {
    const s = P.sections.find((x) => x.id === id);
    if (!s) return notFound();
    setContext(s.title, s.md);
    const i = PLAN_ALL.findIndex((x) => x[0] === id);
    if (i < 0) return `<article class="prose">${MD.render(s.md)}</article>`;
    const pv = i > 0 ? PLAN_ALL[i - 1][0] : null, nx = i < PLAN_ALL.length - 1 ? PLAN_ALL[i + 1][0] : null;
    const pg = (x, dir) => (x ? `<a class="pg pg-${dir}" href="#/s/${x}"><span class="pg-d">${dir === "prev" ? icon("chevL") + " Previous" : "Next " + icon("chevR")}</span><span class="pg-t">${esc(secTitle(x))}</span></a>` : "<span></span>");
    return `<div class="sec-wrap"><p class="sec-path small"><a href="#/plan">The plan</a> · part ${i + 1} of ${PLAN_ALL.length} · ${readMin(s.md)} min read</p>
      <article class="prose">${MD.render(s.md)}</article>
      <div class="sec-done">${chk("plan:read:" + id, "I've read this part")}</div>
      <nav class="pager" aria-label="The plan">${pg(pv, "prev")}${pg(nx, "next")}</nav></div>`;
  };

  /* ---- non-AI */
  pages.nonai = function () {
    setContext("Non-AI learning", P.nonAI.map((n) => `${monthLabel(n.m)}: ${n.theme}`).join("\n"));
    return `<section class="page-head"><div class="eyebrow">Beyond AI</div><h1>Non-AI learning</h1><p class="lead">One video theme per calendar month ${PD.at("M1").getMonth() === 0 ? "of " + PD.at("M1").getFullYear() : `from ${monthLabel(1)} to ${monthLabel((P.nonAI || []).length || 12)}`}, about 30 minutes a day, not counted in the 20 hours.</p></section>
      <section class="panel">${MD.render(P.nonAInotes)}</section>
      ${P.nonAI.map((n) => `<section class="panel"><h3>${esc(monthLabel(n.m))} · ${esc(n.theme)}</h3>
        <p class="small">${esc(n.why)}</p>${n.videos.map(refRow).join("")}
        <p><strong>Extract:</strong> ${esc(n.extract)}</p>
        ${chk("nonai:" + n.m, "Theme done + 1-page summary written")}
        <textarea class="note" data-text="nonai:${n.m}" placeholder="1-page summary · 3 ideas I'll apply · 5 card ideas">${esc(Store.getText("nonai:" + n.m))}</textarea></section>`).join("")}`;
  };

  /* ---- applications */
  const STAGES = ["Researching", "Referral asked", "Applied", "Recruiter call", "Screen / take-home", "Onsite", "Offer", "Rejected", "Withdrawn"];
  pages.applications = function () {
    const apps = Store.apps();
    const sec = P.sections.find((s) => s.id === "applications");
    const tail = sec && sec.md.split("## Careers pages")[1];
    setContext("Applications & behavioral prep", "Applications: " + apps.map((a) => `${a.company} (${a.role}) — ${a.stage}`).join("; "));
    return `<section class="page-head"><div class="eyebrow">Career</div><h1>Applications, stories and "why us"</h1></section>
      <section class="panel"><h3>Tracker</h3>
        <form id="app-form" class="appform">
          <input name="company" placeholder="Company" required><input name="role" placeholder="Role"><input name="loc" placeholder="Location">
          <input name="link" placeholder="Posting URL"><input name="referral" placeholder="Referral (who)">
          <select name="stage" aria-label="Stage">${STAGES.map((s) => `<option>${s}</option>`).join("")}</select>
          <input name="next" placeholder="Next step / date"><button class="btn primary">Add</button></form>
        <div class="tablewrap"><table><thead><tr><th>Company</th><th>Role</th><th>Location</th><th>Referral</th><th>Stage</th><th>Next</th><th></th></tr></thead><tbody>
        ${apps.map((a, i) => `<tr><td>${a.link ? ext(a.link, esc(a.company)) : esc(a.company)}</td><td>${esc(a.role)}</td><td>${esc(a.loc)}</td><td>${esc(a.referral)}</td>
          <td><select data-appstage="${i}">${STAGES.map((s) => `<option ${s === a.stage ? "selected" : ""}>${s}</option>`).join("")}</select></td><td><input data-appnext="${i}" value="${esc(a.next || "")}"></td><td><button class="btn ghost xs" data-appdel="${i}">✕</button></td></tr>`).join("") || '<tr><td colspan="7" class="muted">No applications yet. Practice wave: unit 5 (${PD.shift ? DR(UNITS[4].start, UNITS[4].end, "mr") : "summer 2027"}). Real wave: applications open in unit 7 (from ${DT(UNITS[6].start, "mdy")}); loops run in the interview season (${DR(UNITS[8].start, UNITS[8].end, "r")}).</td></tr>'}
        </tbody></table></div></section>
      <section class="panel"><h3>8 STAR stories (start in unit 6, ${DT(UNITS[5].start, "my")}, with real numbers from work)</h3>
        <div class="two-col">${P.star.map((s, i) => `<div><h4>${esc(s)}</h4><textarea class="note" data-text="star:${i}" placeholder="Situation · Task · Action · Result (numbers!)">${esc(Store.getText("star:" + i))}</textarea>
          ${askBtn("Practice this story", `Ask me the behavioral question for a "${s}" story, listen to my answer, then critique it on the STAR structure and impact numbers.`, "interviewer")}</div>`).join("")}</div></section>
      <section class="panel"><h3>"Why this company" (one page each)</h3>
        <div class="two-col">${["Anthropic", "OpenAI", "Google DeepMind", "Meta"].map((c) => `<div><h4>Why ${c}?</h4><textarea class="note" data-text="why:${c}" placeholder="Their recent papers/products · your related project · what you'd work on">${esc(Store.getText("why:" + c))}</textarea></div>`).join("")}</div></section>
      ${tail ? `<section class="panel prose">${MD.render("## Careers pages" + tail)}</section>` : ""}`;
  };

  /* ---- flagship */
  /* The spike chooser (tier1.js PLAN.spikes): one deterministic score from your target companies, the weeks you
     have finished, how much you enjoyed each spike and your hardware. The same function scores the worked examples. */
  const SPIKES = P.spikes || [];
  const GPUS = [["g12", "12 GB GPU (the plan's default)"], ["g24", "24 GB GPU"], ["free", "Free cloud only (Colab, Kaggle)"], ["multi", "Several GPUs, or rented A100/H100 time"]];
  const SPW = { demand: 0.35, evidence: 0.25, enjoy: 0.25, compute: 0.15 };
  const r2 = (x) => Math.round(x * 100) / 100;
  function spikeScores(inp) {
    const tg = inp.targets.map((id) => T1BY[id]).filter(Boolean), pool = tg.length ? tg : T1, gi = Math.max(0, GPUS.findIndex((g) => g[0] === inp.gpu));
    const rows = SPIKES.map((s, i) => {
      const wants = pool.filter((c) => c.mlT.some((d) => s.ml.includes(d)) || c.swT.some((d) => s.sw.includes(d)));
      const r = { s, i, wants, pool, demand: r2((5 * wants.length) / pool.length), evidence: r2(5 * (inp.ev[s.id] || 0)), enjoy: inp.enjoy[s.id] || 3, rated: !!inp.enjoy[s.id], compute: s.gpu[gi] };
      r.total = r2(SPW.demand * r.demand + SPW.evidence * r.evidence + SPW.enjoy * r.enjoy + SPW.compute * r.compute);
      return r;
    }).sort((a, b) => b.total - a.total || a.i - b.i);
    // A spike whose compute fit is 1 can't be picked on your hardware (unless every spike is at 1).
    const ok = rows.filter((r) => r.compute > 1), cand = ok.length ? ok : rows;
    const gated = ok.length ? rows.filter((r) => r.compute <= 1) : [];
    const ties = cand.filter((r) => cand[0].total - r.total <= 0.25 + 1e-9);
    const pick = ties.slice().sort((a, b) => b.evidence - a.evidence || b.demand - a.demand || b.total - a.total || a.i - b.i)[0];
    return { rows, ties, pick, gated };
  }
  const spikeSeed = (s) => { const i = (P.flagships || []).findIndex((f) => f.spike === s.n); return i >= 0 ? P.flagships[i].idea : s.seed || ""; };
  function spikeWhy(res) {
    const p = res.pick, others = res.rows.filter((r) => r !== p && !res.gated.includes(r)), ru = others[0];
    // Name only the criteria that separate the pick from the field: strictly highest ("leads"), or level with the best while some spikes score lower ("level with the best").
    const crit = [["demand", "demand"], ["evidence", "evidence"], ["enjoy", "enjoyment"], ["compute", "compute fit"]].filter(([k]) => others.length && others.every((r) => r[k] <= p[k]) && others.some((r) => r[k] < p[k]));
    const lead = crit.filter(([k]) => others.every((r) => r[k] < p[k])).map(([, t]) => t), level = crit.filter(([k]) => others.some((r) => r[k] === p[k])).map(([, t]) => t);
    const and = (a) => a.length > 1 ? a.slice(0, -1).join(", ") + " and " + a[a.length - 1] : a[0];
    const won = (b) => b.evidence < p.evidence ? "evidence" : b.demand < p.demand ? "demand (evidence is equal)" : b.total < p.total ? "the higher total" : "list order (everything else is equal)";
    let out = `Total ${p.total.toFixed(2)}`;
    if (ru) out += ru.total > p.total ? `; ${ru.s.n} scores ${ru.total.toFixed(2)}, but that is within 0.25, a tie, and ${p.s.n} wins it on ${won(ru)}.` : `, against ${ru.total.toFixed(2)} for the runner-up, ${ru.s.n}${res.ties.length > 1 ? ` (a tie within 0.25, won on ${won(ru)})` : ""}.`;
    else out += ".";
    if (lead.length || level.length) out += ` ${[lead.length ? `Leads on ${and(lead)}` : "", level.length ? `${lead.length ? "level" : "Level"} with the best on ${and(level)}` : ""].filter(Boolean).join("; ")}.`;
    if (res.gated.length) out += ` Ruled out by your hardware (compute fit 1): ${res.gated.map((r) => r.s.n).join(", ")}${res.gated.some((r) => r.total > p.total) ? ", even though " + res.gated.filter((r) => r.total > p.total).map((r) => r.s.n).join(" and ") + " scored higher" : ""}.`;
    return out;
  }
  pages.flagship = function () {
    const sp = Store.state.spike, targets = (Store.setting("spTargets", []) || []).filter((id) => T1BY[id]), gpu = Store.setting("spGpu", "g12");
    const ev = {}, enjoy = {};
    SPIKES.forEach((s) => { ev[s.id] = prog(s.wk.map(String).filter((k) => W[k]).flatMap(weekUnits)).p / 100; const v = +(sp[s.n + "|Enjoyment"] || 0); if (v) enjoy[s.id] = v; });
    const res = spikeScores({ targets, gpu, ev, enjoy }), pick = res.pick;
    const tbl = (rs, pk, own) => `<div class="tablewrap stack"><table class="spike-t"><thead><tr><th>Spike</th><th>Demand</th><th>Evidence</th><th>Enjoyment</th><th>Compute fit</th><th>Total</th></tr></thead><tbody>
      ${rs.map((r) => `<tr class="${r === pk ? "best" : ""}"><td><strong>${esc(r.s.n)}</strong>${r === pk ? ' <span class="tag now">Pick</span>' : ""}</td>
        <td data-label="Demand">${r.demand.toFixed(2)} <span class="small muted">(${r.wants.length}/${r.pool.length})</span></td>
        <td data-label="Evidence">${r.evidence.toFixed(2)}${own ? ` <span class="small muted">(${Math.round(r.evidence * 20)}% of weeks ${r.s.wk.join(", ")})</span>` : ""}</td>
        <td data-label="Enjoyment">${own ? `<select data-spike="${esc(r.s.n + "|Enjoyment")}" aria-label="Enjoyment of ${esc(r.s.n)}">${["", 1, 2, 3, 4, 5].map((v) => `<option value="${v}"${String(sp[r.s.n + "|Enjoyment"] || "") === String(v) ? " selected" : ""}>${v === "" ? "3 (rate it)" : v}</option>`).join("")}</select>` : r.enjoy}</td>
        <td data-label="Compute fit">${r.compute}${r.compute <= 1 && rs.some((x) => x.compute > 1) ? ' <span class="small muted">(not on this hardware)</span>' : ""}</td><td data-label="Total"><strong>${r.total.toFixed(2)}</strong></td></tr>`).join("")}</tbody></table></div>`;
    const ex = (P.spikeExamples || []).map((e) => {
      const r = spikeScores({ targets: e.targets, gpu: e.gpu, ev: e.ev, enjoy: e.enjoy });
      return `<details class="fplan"><summary>${icon("plus")} <span><b>${esc(e.t)}</b> → ${esc(r.pick.s.n)}</span></summary>
        <p class="small"><b>Targets:</b> ${e.targets.map((id) => esc(T1BY[id].n)).join(", ")} · <b>Hardware:</b> ${esc(GPUS.find((g) => g[0] === e.gpu)[1])} · <b>Enjoyment:</b> ${Object.entries(e.enjoy).map(([k, v]) => `${esc(SPIKES.find((s) => s.id === k).n)} ${v}`).join(", ")} (others 3)</p>
        ${tbl(r.rows.slice(0, 4).concat(r.rows.slice(0, 4).includes(r.pick) ? [] : [r.pick]), r.pick, false)}
        <p class="small"><b>Why ${esc(r.pick.s.n)}:</b> ${spikeWhy(r)} <b>Flagship:</b> ${esc(spikeSeed(r.pick.s))}</p></details>`;
    }).join("");
    setContext("Flagship & spike decision", `Spike scores: ${res.rows.map((r) => `${r.s.n} ${r.total}`).join(", ")}. Pick: ${pick.s.n}.\nFlagship examples: ` + P.flagships.map((f) => f.spike + ": " + f.idea).join("; ") + "\nExample plans:\n" + (P.flagshipPlans || []).map((f) => `- ${f.spike}: ${f.q} Baselines: ${f.base} Ablations: ${f.abl.join(" | ")}`).join("\n") + "\nProposal draft:\n" + Store.getText("proposal"));
    return `<section class="page-head"><div class="eyebrow">Career</div><h1>Spike decision and flagship</h1><p class="lead">Decide your spike by ${DT(W["43"].end, "mdy")} (week 43), then build one original project that shows research taste (unit 8, weeks 44–46). The chooser below makes the decision the same way every time: from the companies you target, the weeks you have finished, what you enjoyed and your hardware.</p></section>
      <section class="panel"><h2>1 · Your inputs</h2>
        <h4>Target companies</h4>
        <div class="topic-chips">${targets.map((id) => `<span class="chip">${esc(T1BY[id].n)} <button class="btn ghost xs" data-sprm="${id}" aria-label="Remove ${esc(T1BY[id].n)}">✕</button></span>`).join("") || '<span class="small muted">None yet: demand is measured over all ' + T1.length + " companies.</span>"}</div>
        <div class="fc-filters"><label>Add a target <select id="sp-add">${coOptions("", "Choose a company…")}</select></label>
          <label>Hardware <select id="sp-gpu">${GPUS.map(([v, l]) => `<option value="${v}"${v === gpu ? " selected" : ""}>${esc(l)}</option>`).join("")}</select></label></div>
        <p class="small muted">Evidence comes from your progress on each spike's weeks. Rate enjoyment in the table (1–5) after you have done those weeks; unrated spikes count as 3.</p></section>
      <section class="panel"><h2>2 · The decision: ${esc(pick.s.n)}</h2>
        ${tbl(res.rows, pick, true)}
        <p><b>Why:</b> ${spikeWhy(res)} ${esc(pick.s.why)}</p>
        <p><b>Flagship to start from:</b> ${esc(spikeSeed(pick.s))}</p>
        <p class="small muted"><b>The rule.</b> Each criterion is 0–5. Demand = 5 × the share of your targets with a domain this spike serves. Evidence = 5 × the share of the spike's weeks you have finished. Compute fit is fixed per spike and hardware (pretraining and multi-GPU systems need the most). Total = 0.35 × demand + 0.25 × evidence + 0.25 × enjoyment + 0.15 × compute. A spike with compute fit 1 is ruled out on your hardware, because you could not finish it in three weeks. Among the rest, spikes within 0.25 of the top total tie; among ties, more evidence wins (you can build on it), then demand, then the higher total, then the list order.</p></section>
      <section class="panel"><h2>3 · Worked examples: how the rule decides</h2><p class="small muted">Four learners, scored live by the same function (top four spikes shown). Open one to see the inputs and the arithmetic.</p>${ex}</section>
      <section class="panel"><h3>Flagship ideas for the other spikes</h3><ul class="small">${SPIKES.filter((s) => s.seed).map((s) => `<li><b>${esc(s.n)}:</b> ${esc(s.seed)}</li>`).join("")}</ul></section>
      <section class="panel"><h3>Example flagships, each with a worked experiment plan</h3>
        <p class="small muted">Concrete starting points: question, hypothesis, setup, baselines, the main experiment, three ablations, metrics, seeds and statistics, compute on 12 GB, and what success looks like. Pick the one in your spike, then change it into your own question.</p>
        ${flagshipPlans()}
        <p><a href="#/project/p-flagship">Flagship project page ${icon("chevR")}</a></p></section>
      <section class="panel"><h3>1-page proposal</h3><textarea class="note tall" data-text="proposal" placeholder="Question:\nHypothesis:\nExperiments (with predictions):\nCompute budget (12 GB / Kaggle):\nWhat success looks like:\nRisks:">${esc(Store.getText("proposal"))}</textarea>
        ${askBtn("Critique my proposal", "Critique my flagship proposal as a research lead at a frontier lab would: is the question sharp, is it feasible on 12 GB, what's the single most informative experiment?\n\n", "review")}</section>
      <section class="panel"><h3>Open-source PR (strong signal)</h3>${chk("oss:pr1", "Opened a first PR (docs/test) to a repo I used")}${chk("oss:merged", "At least one PR merged")}<textarea class="note" data-text="oss" placeholder="PR links">${esc(Store.getText("oss"))}</textarea></section>`;
  };

  /* ---- scorecard */
  pages.scorecard = function () {
    let cum = 0;
    const probs = allProbs();
    const sch = P.sections.find((s) => s.id === "schedule");
    const tail = sch && sch.md.split("## Rules for falling behind")[1];
    setContext("Unit scorecard", "");
    return `<section class="page-head"><div class="eyebrow">Track</div><h1>Unit scorecard</h1>
        <p class="lead">One row per unit. Posts count the weeks you ticked "Posted" on the ship-it card; self-check counts the questions you marked "Got it".</p></section>
      <div class="panel tablewrap"><table><thead><tr><th>Unit</th><th>Weeks</th><th>Repo shipped</th><th>Paper replicated</th><th>Posts shipped</th><th>DSA total (target)</th><th>Self-check</th><th>Exit test</th></tr></thead><tbody>
      ${P.scorecard.map((s) => { const n = s.u, wks = modWeeks(n);
        cum += probs.filter((p) => probUnit(p) === n && Store.dsa(p.slug).done).length;
        const posts = wks.filter((kk) => Store.isChecked("wk:" + kk + ":shipped")).length;
        const qs = wks.flatMap((kk) => W[kk].chk.map((_, i) => Store.getText(`sc:${kk}:${i}`)));
        return `<tr><td><a href="#/unit/${n}">U${n}</a></td><td class="muted">${unitSpan(n).replace("Weeks ", "")}</td><td>${chk("sc:u" + n + ":repo", esc(s.repo))}</td><td>${s.paper === "—" ? "—" : chk("sc:u" + n + ":paper", esc(s.paper))}</td>
        <td>${posts} / ${wks.length}</td><td>${cum} <span class="muted">(${s.dsa})</span></td><td>${qs.filter((v) => v === "ok").length}/${qs.length}</td><td>${chk(`u${n}:exit`, "", "", `Unit ${n} exit test passed`)}${unitOf(n).phase === "season" ? chk("offer", "Offer") : ""}</td></tr>`; }).join("")}
      </tbody></table></div>
      ${tail ? `<section class="panel prose">${MD.render("## Rules for falling behind" + tail)}</section>` : ""}`;
  };

  /* ------------------------------------------------------------ weekly report, study time, breaks, reminders
   * The report compares what you did with what the calendar expected, estimates the backlog in hours and
   * works out a catch-up plan with one fixed rule (below). Hours come from the plan's own weekly budget
   * (≈ 20 h; review weeks are buffers at half that), shared between a week's items by their size. */
  const DAY_MS = 86400000;
  const inRange = (d, a, b) => d >= a && d <= b;
  const sumH = (xs) => xs.reduce((s, x) => s + x.h, 0);
  function unitWeight(k, id) {
    const w = W[k];
    if (id.startsWith("y:")) { const v = WATCH[k].find((x) => x.id === id.slice(2)); return v && v.sec ? (v.sec / 3600) * 1.4 : 0.5; }
    if (id.startsWith("a:")) { const a = findAssign(id.slice(2).replace(/:done$/, "")); return a ? +a.hours || 3 : 3; }
    if (/^u\d+:exit$/.test(id)) return 2;
    if (id === "wk:" + k + ":wrap") return 1;
    if (id.startsWith("wp:")) { const b = weekBudget(k), n = WPJ[k] ? WPJ[k].l1.length : 1; return b ? b.build / n : 1; }
    if (w.math && (w.math.p || []).some((_, i) => w.mp(i) === id)) return 0.35;
    return 0.25; // a goal on the week's overview, mostly done through the other items
  }
  const weekNeed = (k) => (k === "0" ? 6 : (W[k].review ? 0.5 : 1) * ((weekBudget(k) || {}).total || 20));
  function unitInfo(k, id) {
    const w = W[k];
    if (id.startsWith("y:")) { const v = WATCH[k].find((x) => x.id === id.slice(2)); return { t: "Video: " + (v ? shortTitle(v.title) : id.slice(2)), slug: "v/" + id.slice(2), pr: 3 }; }
    if (id.startsWith("a:")) {
      const aid = id.slice(2).replace(/:done$/, ""), a = findAssign(aid);
      return { t: "Assignment: " + (a ? a.title : aid), slug: aid === w.assignment ? "asg" : aid === w.track ? "asg2" : "asg3", pr: 1 };
    }
    if (/^u\d+:exit$/.test(id)) return { t: `Unit ${w.u} exit test`, slug: "exit", pr: 1 };
    if (id === "wk:" + k + ":wrap") return { t: "Self-check + ship it", slug: "wrap", pr: 1 };
    if (id.startsWith("wp:")) {
      const p = WPJ[k], i = +id.split(":").pop(), st = p && p.l1[i] ? inl(p.l1[i]).replace(/<[^>]+>/g, "") : "";
      return { t: p ? `Project step ${i + 1} of ${p.l1.length}: ${st}` : "This week's project", slug: "project", pr: 2 };
    }
    if (w.math && (w.math.p || []).some((_, i) => w.mp(i) === id)) return { t: "Math problem " + (+id.split(":").pop() + 1) + ": " + w.math.t, slug: "math", pr: 1 };
    const i = +id.split(":").pop();
    return { t: "Goal: " + (w.core[i] ? inl(w.core[i]).replace(/<[^>]+>/g, "") : "week overview"), slug: "overview", pr: 2 };
  }
  // The items of week k still open, each with its hours (the week's budget shared by size).
  function weekLeft(k) {
    const ids = weekUnits(k), tot = ids.reduce((s, id) => s + unitWeight(k, id), 0) || 1, need = weekNeed(k);
    return ids.filter((id) => !Store.isChecked(id)).map((id) => Object.assign({ id, k, h: (need * unitWeight(k, id)) / tot }, unitInfo(k, id)));
  }
  // The catch-up rule: clear the backlog in the time the current week leaves free, then in each later week's spare
  // hours (your weekly hours minus that week's own need; review weeks need half). Oldest week first; inside a week,
  // math problems, assignments, self-checks and exit tests first, then projects and goals, then videos.
  function catchUp(H) {
    const t = todayStr(), cur = currentKey(), { behind } = pace();
    const items = behind.flatMap(weekLeft).sort((a, b) => +W[a.k].n - +W[b.k].n || a.pr - b.pr);
    const B = sumH(items);
    const res = { B, items, H, clearK: null, extra: null, nextReview: WEEKS.slice(WEEKS.indexOf(cur) + 1).find((kk) => W[kk].review) || null };
    if (!B) return res;
    const daysLeft = cur === "0" ? 7 : Math.max(0, daysBetween(t, W[cur].end) + 1);
    const curLeft = cur === "0" ? 0 : sumH(weekLeft(cur));
    res.daysLeft = daysLeft; res.curLeft = curLeft;
    const sim = (h) => {
      let left = B - Math.max(0, (h * daysLeft) / 7 - curLeft);
      if (left <= 0) return cur;
      for (const kk of WEEKS.slice(WEEKS.indexOf(cur) + 1)) { left -= Math.max(0, h - weekNeed(kk)); if (left <= 0) return kk; }
      return null;
    };
    res.clearK = sim(H);
    res.opts = [5, 10].map((e) => ({ e, k: sim(H + e) })); // what a few more hours a week would change
    return res;
  }
  // What you did between two dates (inclusive): everything ticked, solved, reviewed or written.
  function activityRange(a, b) {
    const st = Store.state;
    const checks = Object.entries(st.checks).filter(([, d]) => typeof d === "string" && inRange(d, a, b)).map(([id]) => id);
    const drillLog = Object.values(st.drills || {}).flatMap((d) => d.log || []).filter((d) => inRange(d, a, b)).length;
    return {
      videos: checks.filter((id) => id.startsWith("y:")).length,
      math: checks.filter((id) => /^(w\d+|setup):mp:/.test(id)).length,
      items: checks.length,
      dsa: Object.values(st.dsa).filter((x) => typeof x.done === "string" && inRange(x.done, a, b)).length,
      reviews: Object.entries(st.reviews || {}).filter(([d]) => inRange(d, a, b)).reduce((s, [, n]) => s + n, 0),
      drills: drillLog + checks.filter((id) => /^(pr|sd|sdd|dq):/.test(id)).length,
      mins: Math.round(Object.entries(st.time || {}).filter(([d]) => inRange(d, a, b)).reduce((s, [, n]) => s + n, 0) / 60),
      days: new Set(Object.keys(st.activity || {}).filter((d) => inRange(d, a, b))).size,
      learned: Object.entries(Store.state.learn || {}).filter(([d, v]) => inRange(d, a, b) && String(v).trim()).length,
    };
  }
  // ... and in week k, Monday to Sunday. The journal habit counts the week's write-up or any day's "what I learned".
  function weekActivity(k) {
    const w = W[k], act = activityRange(w.start, w.end);
    act.journal = !!Store.journal(isoWeekKey(w.start)).trim() || act.learned > 0;
    return act;
  }
  const hm = (mins) => (mins >= 60 ? Math.floor(mins / 60) + " h " + String(mins % 60).padStart(2, "0") + " min" : mins + " min");

  let lastReport = null; // the page as Markdown, for the Download button
  pages.report = function (arg) {
    const t = todayStr(), cur = currentKey();
    const k = arg && W[arg] && arg !== "0" ? arg : cur === "0" ? "1" : cur;
    const w = W[k], wp = weekProg(k), act = weekActivity(k), pc = pace();
    const H = +Store.setting("rep.hours", 20) || 20;
    const elapsed = t < w.start ? 0 : t > w.end ? 7 : daysBetween(w.start, t) + 1;
    const expected = Math.round((wp.total * elapsed) / 7);
    const isCur = k === cur, i = WEEKS.indexOf(k);
    const prevK = i > 1 ? WEEKS[i - 1] : null, nextK = i < WEEKS.length - 1 ? WEEKS[i + 1] : null;
    const cu = catchUp(H);
    const left = weekLeft(k);
    const stat = (n, label, sub, tone) => `<li class="rp-s${tone ? " " + tone : ""}"><b>${n}</b><span class="rp-l">${label}</span>${sub ? `<span class="rp-sub">${sub}</span>` : ""}</li>`;
    const behindWeeks = pc.behind.map((kk) => ({ kk, l: weekLeft(kk) }));
    const tone = wp.done >= expected ? "ok" : wp.done >= expected * 0.6 ? "warn" : "bad";
    const lines = [];
    lines.push(`# Weekly report: week ${w.n} of ${NWEEKS} (${w.dates})`, "", `${w.title}`, "");
    lines.push(`- This week: ${wp.done} of ${wp.total} items done; the calendar expects ${expected} by ${fmtDay(t < w.end ? t : w.end)}.`);
    lines.push(`- Course: ${pc.done}% done; the calendar expects ${pc.exp}%.`);
    lines.push(`- Activity: ${act.videos} videos, ${act.math} math problems, ${act.dsa} DSA problems, ${act.drills} drills, ${act.reviews} flashcard reviews, ${hm(act.mins)} active on the site over ${plural(act.days, "day")}. Journal: ${act.journal ? "written" : "not written yet"}.`);
    if (cu.B) lines.push(`- Backlog: ${plural(cu.items.length, "item")} from ${plural(pc.behind.length, "past week")}, about ${fmtH(cu.B)}.${cu.clearK ? ` At ${H} h a week it clears by week ${W[cu.clearK].n} (${fmtDay(W[cu.clearK].end)}).` : ""}`);
    if (left.length) lines.push("", `## Still open in week ${w.n}`, ...left.slice().sort((a, b) => a.pr - b.pr).map((x) => `- ${x.t} (≈ ${fmtH(x.h)})`));
    if (cu.B) lines.push("", "## Catch-up: do these first", ...cu.items.slice(0, 15).map((x, j) => `${j + 1}. ${x.t} (week ${W[x.k].n}, ≈ ${fmtH(x.h)})`));
    lines.push("", "## Habits", ...habits(k).map((h) => `- ${h.t}: ${h.st}`));
    setContext("Weekly report", lines.join("\n"));
    lastReport = { n: w.n, md: lines.join("\n") + "\n" };
    return `<section class="page-head"><div class="eyebrow">Track</div><h1>Weekly report</h1>
        <p class="lead">Week ${w.n} of ${NWEEKS}: ${esc(w.title)} <span class="muted">· ${esc(w.dates)}${w.review ? " · review week" : ""}</span></p>
        <div class="btn-row">${prevK && prevK !== "0" ? `<a class="btn ghost sm" href="#/report/${prevK}">${icon("chevL")} Week ${W[prevK].n}</a>` : ""}${!isCur && cur !== "0" ? `<a class="btn ghost sm" href="#/report">This week</a>` : ""}${nextK && W[nextK].start <= t ? `<a class="btn ghost sm" href="#/report/${nextK}">Week ${W[nextK].n} ${icon("chevR")}</a>` : ""}
          <span class="grow"></span>${askBtn("Plan my next 7 days", "Using my learner snapshot and this weekly report, plan my next 7 days: what to do each day, in what order and for how long, and how to clear my backlog without burning out.", "coach", "primary")}<button class="btn ghost sm" id="rp-dl">${icon("down")} Download (.md)</button></div></section>
      <ul class="rp-stats" aria-label="Summary">
        ${stat(`${wp.done}<span class="kpi-of">/ ${wp.total}</span>`, "items done this week", `the calendar expects ${expected} by ${t > w.end ? "Sunday" : "today"}`, tone)}
        ${stat(`${pc.done}%`, "of the course done", `the calendar: ${pc.exp}%`, pc.done >= pc.exp ? "ok" : pc.behind.length ? "bad" : "warn")}
        ${stat(cu.B ? fmtH(cu.B) : "0 h", "backlog", cu.B ? `${plural(cu.items.length, "open item")} in ${plural(pc.behind.length, "past week")}` : "nothing overdue", cu.B ? "bad" : "ok")}
        ${stat(hm(act.mins), "active on the site", `${plural(act.days, "day")} with activity`)}
      </ul>
      <section class="panel"><div class="panel-h"><h2>What you did in week ${w.n}</h2>${infoTip("How these numbers are counted", `<p>Everything you tick, solve, review or write is stored with its date in this browser. The report counts what falls between the week's Monday and Sunday.</p><p><b>Active on the site</b> counts the minutes this tab was open and in use (you touched it in the last 3 minutes, or a video had focus). Work in your editor or on paper isn't counted, so it reads low.</p><p><b>Expected</b> is the week's items × the days gone ÷ 7.</p>`)}</div>
        <ul class="rp-acts">
          <li>${icon("play")} ${plural(act.videos, "video")} watched</li><li>${icon("sigma")} ${plural(act.math, "math problem")}</li><li>${icon("puzzle")} ${plural(act.dsa, "DSA problem")}</li>
          <li>${icon("clock")} ${plural(act.drills, "drill")}</li><li>${icon("cards")} ${plural(act.reviews, "flashcard review")}</li><li>${icon("pen")} <span>Journal: ${act.journal ? "written" : `<a href="#/journal/${isoWeekKey(w.start)}">not written yet</a>`}</span></li>
        </ul>
        ${left.length ? `<h3>Still open in week ${w.n} (${plural(left.length, "item")}, ≈ ${fmtH(sumH(left))})</h3><ul class="rp-left">${left.sort((a, b) => a.pr - b.pr).slice(0, 12).map((x) => `<li><a href="${learnHref(x.k, x.slug)}">${esc(x.t)}</a> <span class="muted small">≈ ${fmtH(x.h)}</span></li>`).join("")}${left.length > 12 ? `<li class="muted small">+${left.length - 12} more</li>` : ""}</ul>` : `<p class="pace-ok">${icon("check")} Everything in week ${w.n} is done.</p>`}
      </section>
      <section class="panel" id="catch-up"><div class="panel-h"><h2>${cu.B ? "Falling behind: how to catch up" : "Backlog"}</h2>${infoTip("How the catch-up plan is worked out", `<p>Each week is planned at about 20 hours (the plan's weekly budget); review weeks are buffers, counted at half. An open item's hours are its share of its week's budget, by size (videos by their length).</p><p>The backlog is cleared, oldest week first, in the hours the current week leaves free and then in each later week's spare hours: your weekly hours minus that week's own need.</p><p>Inside a week: math problems, assignments, self-checks and exit tests first; then projects and goals; videos last (watch at 1.5× or skip what you already know).</p>`)}</div>
        <label class="rp-h">Hours I can study per week <input type="number" id="rp-hours" min="5" max="40" step="0.5" value="${H}"></label>
        ${!cu.B ? `<p class="pace-ok">${icon("check")} No past week is unfinished. Keep going: finish this week's core items by Sunday and review your flashcards daily.</p>` : `
          <p>${plural(cu.items.length, "item")} from ${behindWeeks.map(({ kk, l }) => `<a href="#/report/${kk}">week ${W[kk].n}</a> (${l.length})`).join(", ")}, about <b>${fmtH(cu.B)}</b>.</p>
          <ul class="rp-plan">
            ${isCur ? `<li>This week still needs about ${fmtH(cu.curLeft)} of its own${cu.daysLeft ? `, with ${plural(cu.daysLeft, "day")} to Sunday` : ""}.</li>` : ""}
            <li>${cu.clearK ? `At ${H} h a week the backlog is gone by <b>week ${W[cu.clearK].n}</b> (${fmtDay(W[cu.clearK].end)})${W[cu.clearK].review ? ", a review week" : ""}.` : `At ${H} h a week the backlog doesn't clear before the plan ends: every week already uses its hours.`}${H <= 20 ? ` At ${H} hours a week every regular week is full, so only the review weeks (buffers) have time spare.` : ""}</li>
            ${cu.opts.filter((o) => o.k && o.k !== cu.clearK).map((o) => `<li>Add ${o.e} h a week (about ${Math.round((o.e * 60) / 7)} min a day): gone by week ${W[o.k].n} (${fmtDay(W[o.k].end)}).</li>`).join("")}
            <li>${pc.behind.length >= 2 ? "The plan's rule when 2+ weeks behind: cut breadth, not depth. In this order: week 24's build (watch only), week 39 (watch only), then applied-track assignments your target labs don't test. Never cut the math problems or the GPT-2 (week 18), DPO (29), GRPO (32–34) and FlashAttention (38) replications." : "The plan's rule when 1 week behind: use the unit's review week, and drop Stretch items, project Levels 2 and 3, and Deepen videos."}</li>
            ${cu.nextReview ? `<li>Your next buffer: <a href="${learnHref(cu.nextReview)}">week ${W[cu.nextReview].n}</a>, a review week (${esc(W[cu.nextReview].dates)}).</li>` : ""}
            <li>Do not redo everything. Keep up with flashcards (15 min a day) so older weeks stay fresh while you catch up.</li>
          </ul>
          <h3>Do these first</h3>
          <ol class="rp-left">${cu.items.slice(0, 10).map((x) => `<li><a href="${learnHref(x.k, x.slug)}">${esc(x.t)}</a> <span class="muted small">· week ${W[x.k].n} · ≈ ${fmtH(x.h)}</span></li>`).join("")}</ol>
          ${cu.items.length > 10 ? `<p class="small muted">+${cu.items.length - 10} more, in the same order. <a href="#/s/schedule">The plan's rules for falling behind</a></p>` : `<p class="small muted"><a href="#/s/schedule">The plan's rules for falling behind</a></p>`}`}
      </section>
      <section class="panel"><h2>This week's habits</h2>${habitsBlock(k)}</section>`;
  };

  /* Weekly habits: drills, the assignment, the journal and flashcards. The Today page and the report show them;
   * a reminder pops up at most once a day when one is falling behind (Settings → Breaks and reminders). */
  function habits(k) {
    const w = W[k], act = weekActivity(k), t = todayStr(), dow = (parseD(t).getDay() + 6) % 7; // 0 = Monday
    const goalDr = +Store.setting("rem.drills", 1) || 1;
    const asg = [w.assignment, w.track, w.track2].filter(Boolean).map(findAssign).filter(Boolean);
    const asgDone = asg.filter((a) => Store.isChecked("a:" + a.id + ":done")).length;
    const dc = dueCards();
    return [
      { id: "drills", ic: "clock", t: "ML drills", st: `${Math.min(act.drills, goalDr)} of ${goalDr} this week`, ok: act.drills >= goalDr, late: act.drills < Math.min(goalDr, Math.floor(((dow + 1) * goalDr) / 5)), href: "#/drills", nudge: `${plural(Math.max(0, goalDr - act.drills), "drill")} to go this week` },
      { id: "asg", ic: "code", t: "Assignment", st: asg.length ? `${asgDone} of ${asg.length} done · due ${fmtDay(w.end)}` : "none this week", ok: !asg.length || asgDone === asg.length, late: dow >= 4 && asg.length > asgDone, href: asg.length ? learnHref(k, "asg") : "#/assignments", nudge: asg.length ? `“${asg.find((a) => !Store.isChecked("a:" + a.id + ":done"))?.title || ""}” is due ${fmtDay(w.end)}` : "" },
      { id: "journal", ic: "pen", t: "Journal", st: act.journal ? "written this week" : "not written yet", ok: act.journal, late: dow >= 5 && !act.journal, href: "#/journal/" + isoWeekKey(w.start), nudge: "write this week's journal (10 minutes: what you learned, predictions vs results)" },
      { id: "cards", ic: "cards", t: "Flashcards", st: dc.due.length + dc.fresh.length ? `${dc.due.length + dc.fresh.length} to review today` : "all caught up today", ok: !(dc.due.length + dc.fresh.length), late: dc.due.length >= 20, href: "#/flashcards", nudge: `${plural(dc.due.length, "card")} due for review` },
    ];
  }
  function habitsBlock(k) {
    return `<ul class="habits">${habits(k).map((h) => `<li class="${h.ok ? "ok" : h.late ? "late" : ""}"><a class="hb" href="${h.href}">${icon(h.ok ? "check" : h.ic)}<span><b>${h.t}</b><span>${esc(h.st)}</span></span></a></li>`).join("")}</ul>`;
  }

  /* Where the learner stands, in plain facts. The AI tutor rebuilds its instructions with this on every message, so
   * it uses the same numbers as the Today page and the weekly report, and lists every week with progress, including
   * weeks that haven't started yet (working ahead counts). Journals stay out unless the learner shares the learning one. */
  const UNIT_RANK = (id) => (/:mp:/.test(id) ? 0 : id.startsWith("y:") ? 1 : id.startsWith("wp:") ? 3 : id.startsWith("a:") ? 4 : /:exit$/.test(id) ? 5 : /:wrap$/.test(id) ? 6 : 2);
  const plainT = (x) => String(x).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'");
  const cutT = (x, n) => (x.length > n ? x.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : x);
  const runs = (ns) => ns.reduce((o, n) => { const r = o[o.length - 1]; if (r && n === r[1] + 1) r[1] = n; else o.push([n, n]); return o; }, []).map(([a, b]) => (a === b ? a : a + "–" + b)).join(", ");
  // A week's items as short labels: math problems folded into one entry ("math problems 1–3 of 8"), the rest in plan order.
  function snapItems(kk, ids, n) {
    const w = W[kk], mp = ids.filter((id) => /:mp:/.test(id)), out = [];
    if (mp.length) out.push(`math problem${mp.length > 1 ? "s" : ""} ${runs(mp.map((id) => +id.split(":").pop() + 1))} of ${((w.math && w.math.p) || []).length}`);
    ids.filter((id) => !/:mp:/.test(id)).sort((a, b) => UNIT_RANK(a) - UNIT_RANK(b)).forEach((id) => out.push(cutT(plainT(unitInfo(kk, id).t), 90)));
    return out.slice(0, n).join("; ") + (out.length > n ? `; and ${out.length - n} more` : "");
  }
  function snapWeek(kk, t) {
    const w = W[kk], p = weekProg(kk), ids = weekUnits(kk);
    const when = kk === "0" ? `optional, ${w.dates}` : t < w.start ? `${w.dates}; starts in ${plural(daysBetween(t, w.start), "day")}` : t > w.end ? `${w.dates}; ended` : `${w.dates}; this week, due ${fmtDay(w.end)}`;
    const done = ids.filter((id) => Store.isChecked(id)), open = ids.filter((id) => !Store.isChecked(id));
    let s = `- ${kk === "0" ? "Setup week" : "Week " + w.n} "${w.title}" (${when}): ${p.done} of ${p.total} items done${p.total && p.done === p.total ? " (complete)" : ""}.`;
    if (done.length && open.length) s += ` Done: ${snapItems(kk, done, 6)}.`;
    if (open.length) s += ` Still open, in plan order: ${snapItems(kk, open, 5)}.`;
    const probs = dsaGroups(kk).flatMap((g) => g.items.map(parseProb));
    if (probs.length) s += ` DSA: ${probs.filter((q) => Store.dsa(q.slug).done).length} of ${probs.length} problems solved.`;
    return s;
  }
  function snapshot() {
    const t = todayStr(), ph = currentPhase(), k = currentKey(), st = Store.state;
    const H = +Store.setting("rep.hours", 20) || 20, L = [];
    const clock = Store.setting("simDate", "") ? "" : ", " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    L.push(`Today: ${fmtDate(t)}${clock} (their local time). Study budget: ${H} h a week (the plan's split: 2 h each weekday, 5 h on Saturday and on Sunday).`);
    L.push(`The plan: ${NWEEKS} weeks, ${fmtDayY(P.meta.start)} to ${fmtDayY(LAST.end)}.`);
    if (ph.kind === "before" || ph.kind === "setup") L.push(`Week 1 starts ${fmtDayY(P.meta.start)}, in ${plural(ph.startDays, "day")}. ${ph.kind === "setup" ? `Right now: the optional setup week (${W["0"].dates}).` : `The optional setup week starts ${fmtDayY(P.setup.start)}.`}`);
    else if (ph.kind === "after") L.push(`All ${NWEEKS} weeks are over (the plan ended ${fmtDayY(LAST.end)}).`);
    else { const w = W[k], left = daysBetween(t, w.end); L.push(`Current week: week ${w.n} of ${NWEEKS}, "${w.title}" (unit ${w.u}: ${modTitle(w.u)}${w.review ? "; a review week" : ""}), due ${fmtDay(w.end)}: ${left >= 0 ? plural(left, "day") + " left" : plural(-left, "day") + " overdue"}.`); }

    // the 78 weeks (the optional setup week isn't counted, as on the Today page and in the report)
    const pc = pace();
    let done = 0, total = 0, full = 0, expN = 0;
    WEEKS.slice(1).forEach((kk) => {
      const w = W[kk], p = weekProg(kk);
      done += p.done; total += p.total; if (p.total && p.done === p.total) full++;
      if (w.end < t) expN += p.total; else if (w.start <= t) expN += (p.total * (daysBetween(w.start, t) + 1)) / 7;
    });
    const pctT = (n) => { const v = total ? (100 * n) / total : 0; return (v > 0 && v < 1 ? v.toFixed(1) : String(Math.round(v))) + "%"; };
    const diff = Math.round(done - expN);
    const vs = diff > 0 ? ` Ahead of the calendar by ${plural(diff, "item")}.` : diff < 0 ? ` Behind the calendar by ${plural(-diff, "item")}.` : done ? " On pace." : "";
    L.push(`Overall: ${done} of ${total} items done (${pctT(done)}), ${full} of ${NWEEKS} weeks complete; by today the calendar expects ${Math.round(expN)} (${pctT(expN)}).${vs} (Items: each week's core videos, math problems, goals, project steps, assignments, exit tests and the Sunday self-check. Optional videos don't count.)`);

    // week by week: every week with progress, plus the current and the next one
    const nextK = k === "0" ? "1" : WEEKS[WEEKS.indexOf(k) + 1];
    const show = WEEKS.filter((kk) => kk === k || kk === nextK || weekProg(kk).done > 0);
    L.push("Week by week:", ...show.slice(0, 8).map((kk) => snapWeek(kk, t)));
    if (show.length > 8) L.push(`(and ${show.length - 8} more weeks with some progress)`);

    // the next step: the current week's, unless it's done or they're already working ahead in the next week
    const order = [k, nextK].concat(WEEKS.slice(WEEKS.indexOf(k) + 2)).filter((kk) => kk && W[kk]);
    const focus = (k === "0" && nextK && weekProg(nextK).done > 0 ? [nextK] : []).concat(order).find((kk) => weekLeft(kk).length || (kk === "0" && !weekProg(kk).total));
    if (focus) { const it = resumeItem(focus); L.push(`Next step: ${itemLabel(it)} (${focus === "0" ? "setup week" : "week " + W[focus].n}) → ${learnHref(focus, it.slug)}.`); }

    if (pc.behind.length) {
      const cu = catchUp(H);
      L.push(`Behind: ${plural(pc.behind.length, "past week")} unfinished (${pc.behind.slice(0, 8).map((kk) => "week " + W[kk].n).join(", ")}${pc.behind.length > 8 ? ", …" : ""}), backlog about ${fmtH(cu.B)}${cu.clearK ? `, cleared by week ${W[cu.clearK].n} at ${H} h a week` : ""}. Oldest open items: ${cu.items.slice(0, 4).map((x) => `${x.t} (week ${W[x.k].n})`).join("; ")}. Details: #/report.`);
    } else if (ph.kind === "week") L.push("No past week is unfinished.");

    const dsaDone = Object.values(st.dsa).filter((x) => x.done).length;
    const drills = Object.values(st.drills || {}).filter((d) => d.attempts || (d.log || []).length);
    const asg = Object.keys(st.checks).filter((id) => /^a:.+:done$/.test(id)).length;
    L.push(`Practice so far: ${plural(dsaDone, "DSA problem")} solved, ${plural(drills.length, "ML drill")} attempted, ${plural(asg, "assignment")} done.`);
    const dc = dueCards();
    { const g = gSummary(); L.push(`GenAI engineer course: ${g.weeks} of ${GW.length} weeks complete (${g.done} of ${g.total} items done). Its flashcards are the deck "${GENAI_DECK}".`); }
    L.push(`Flashcards: ${Object.keys(st.cards).length} started; ${dc.due.length} due today and ${dc.fresh.length} new ones available today; ${(st.reviews || {})[t] || 0} reviewed today.`);
    const a7 = activityRange(PlanDates.addDays(t, -6), t);
    L.push(`Last 7 days: ${plural(a7.videos, "video")}, ${plural(a7.math, "math problem")}, ${plural(a7.dsa, "DSA problem")}, ${plural(a7.drills, "drill")}, ${plural(a7.reviews, "flashcard review")}, ${hm(a7.mins)} active on the site over ${plural(a7.days, "day")}. Day streak: ${streak(st.activity || {})}.`);
    L.push(`${k === "0" ? "Setup week" : "This week's"} habits: ` + habits(k).map((h) => `${h.t}: ${h.st}`).join("; ") + ".");

    if (Store.setting("jr.share", false)) {
      const days = Object.entries(st.learn || {}).filter(([d, v]) => d <= t && d >= PlanDates.addDays(t, -13) && String(v).trim()).sort();
      const wkText = Store.journal(isoWeekKey(t)).trim();
      L.push("Learning journal (shared by the learner):", ...days.slice(-10).map(([d, v]) => `- ${fmtDay(d)}: ${String(v).trim().replace(/\s+/g, " ").slice(0, 280)}`));
      if (wkText) L.push("This week's write-up (start): " + wkText.replace(/\s+/g, " ").slice(0, 900));
      if (!days.length && !wkText) L.push("- (nothing written in the last two weeks)");
    } else L.push("Journals: private. The learner hasn't shared the learning journal with you; the night journal is never shared.");
    return L.join("\n");
  }

  /* ---- study clock + break reminder */
  let brkTimer = 0;
  function initStudyClock() {
    let lastInput = Date.now(), streak = 0, idle = 0;
    const seen = () => { lastInput = Date.now(); };
    ["pointerdown", "pointermove", "keydown", "wheel", "touchstart", "scroll"].forEach((ev) => window.addEventListener(ev, seen, { passive: true, capture: true }));
    setInterval(() => {
      const now = Date.now(), ae = document.activeElement, vid = ae && ae.tagName === "IFRAME";
      const active = document.visibilityState === "visible" && (now - lastInput < 180000 || (vid && now - lastInput < 1800000));
      if (active) { Store.addTime(30); streak += 30; idle = 0; } else { idle += 30; if (idle >= 300) streak = 0; }
      if (Store.setting("brk.on", true) && streak >= (+Store.setting("brk.min", 50) || 50) * 60 && now >= (+Store.setting("brk.snooze", 0) || 0) && !$("#brk:not([hidden])")) { showBreak(Math.round(streak / 60)); streak = 0; }
    }, 30000);
    // the daily nudge about habits, a few seconds after the first page of the day
    setTimeout(dailyNudge, 4000);
  }
  function showBreak(mins) {
    const b = $("#brk");
    b.innerHTML = `<div class="brk-h">${icon("coffee")}<h2 id="brk-h">Time for a short break</h2><button class="icon-btn" data-brk="close" aria-label="Close">${icon("x")}</button></div>
      <p>You've been studying for <b>${plural(mins, "minute")}</b>. Stand up, drink some water, and look at something far away for 20 seconds. Five to ten minutes is enough: memory consolidates while you rest.</p>
      <div class="btn-row"><button class="btn primary sm" data-brk="take">Start a 5-minute break</button><button class="btn ghost sm" data-brk="snooze">In 15 minutes</button><button class="btn ghost sm" data-brk="off">Turn off</button></div>`;
    b.hidden = false;
    notify("Time for a short break", `You've been studying for ${plural(mins, "minute")}. Stand up, water, look far away.`);
  }
  function breakAct(a) {
    const b = $("#brk");
    clearInterval(brkTimer);
    if (a === "take") {
      const end = Date.now() + 5 * 60000;
      const tick = () => {
        const s = Math.max(0, Math.round((end - Date.now()) / 1000));
        if (!s) { clearInterval(brkTimer); b.innerHTML = `<div class="brk-h">${icon("check")}<h2 id="brk-h">Break's over</h2><button class="icon-btn" data-brk="close" aria-label="Close">${icon("x")}</button></div><p>Welcome back. Pick up where you left off.</p>`; notify("Break's over", "Welcome back."); setTimeout(() => { b.hidden = true; }, 15000); return; }
        const tEl = $("#brk-t"); if (tEl) tEl.textContent = Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
      };
      b.innerHTML = `<div class="brk-h">${icon("coffee")}<h2 id="brk-h">On a break</h2><button class="icon-btn" data-brk="close" aria-label="Close">${icon("x")}</button></div><p class="brk-t" id="brk-t" aria-live="off">5:00</p><p class="small muted">Step away from the screen. This window will say when the time is up.</p><div class="btn-row"><button class="btn ghost sm" data-brk="close">I'm back</button></div>`;
      brkTimer = setInterval(tick, 1000);
      Store.setSetting("brk.snooze", end);
      return;
    }
    if (a === "snooze") Store.setSetting("brk.snooze", Date.now() + 15 * 60000);
    if (a === "off") { Store.setSetting("brk.on", false); toast(`Break reminders are off. <a href="#/settings/reminders">Turn them back on in Settings</a>.`); }
    b.hidden = true;
  }

  /* ---- reminders: an in-app nudge at most once a day, optional browser notifications, a calendar file */
  function notify(title, body) {
    if (!Store.setting("rem.notify", false) || !("Notification" in window) || Notification.permission !== "granted") return;
    try { new Notification(title, { body, tag: "re-plan" }); } catch (e) { /* some browsers only allow notifications from a service worker */ }
  }
  function toast(html, ms) {
    const el = $("#toast");
    el.innerHTML = `<div class="toast-b">${html}</div><button class="icon-btn" data-toast-close aria-label="Dismiss">${icon("x")}</button>`;
    el.hidden = false;
    clearTimeout(el._t);
    if (ms) el._t = setTimeout(() => { el.hidden = true; }, ms);
  }
  function dailyNudge() {
    const t = todayStr(), k = currentKey();
    if (!Store.setting("rem.on", true) || currentPhase().kind !== "week" || Store.setting("rem.last", "") === Store.today()) return;
    const late = habits(k).filter((h) => h.late && h.nudge);
    const pc = pace();
    const lines = late.map((h) => `<li><a href="${h.href}">${esc(h.t)}</a>: ${esc(h.nudge)}</li>`);
    if (pc.behind.length) lines.push(`<li><a href="#/report">Weekly report</a>: ${plural(pc.behind.length, "past week")} unfinished; see the catch-up plan</li>`);
    if (!lines.length) return;
    Store.setSetting("rem.last", Store.today());
    toast(`<b>${icon("bell")} This week</b><ul>${lines.join("")}</ul>`);
    notify("This week in your plan", late.map((h) => h.t + ": " + h.nudge).concat(pc.behind.length ? ["Weekly report: you're behind; see the catch-up plan"] : []).join(" · "));
  }
  // A calendar file (.ics) with weekly study reminders until the plan ends; any calendar app can import it.
  function icsFile() {
    const site = /^https?:/.test(location.protocol) ? location.href.split("#")[0] : "https://codexai7589.github.io/plan-web/";
    const d8 = (s) => s.replace(/-/g, "");
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
    const until = d8(LAST.end) + "T235959";
    const esc2 = (s) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
    const fold = (line) => { const out = []; let s = line; while (s.length > 74) { out.push(s.slice(0, 74)); s = " " + s.slice(74); } out.push(s); return out.join("\r\n"); };
    const day = (dow) => PlanDates.addDays(P.meta.start, dow); // P.meta.start is a Monday; dow 0 = Monday
    const ev = (uid, dow, hhmm, mins, by, title, desc, path) => [
      "BEGIN:VEVENT", "UID:" + uid + "-" + d8(P.meta.start) + "@re-plan", "DTSTAMP:" + stamp,
      "DTSTART:" + d8(day(dow)) + "T" + hhmm + "00", "DURATION:PT" + mins + "M",
      "RRULE:FREQ=WEEKLY;BYDAY=" + by + ";UNTIL=" + until, "SUMMARY:" + esc2(title), "DESCRIPTION:" + esc2(desc + "\n" + site + path), "URL:" + site + path,
      "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc2(title), "TRIGGER:-PT10M", "END:VALARM", "END:VEVENT"];
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//RE Plan//Study reminders//EN", "CALSCALE:GREGORIAN", "X-WR-CALNAME:RE Plan reminders",
      ...ev("drills", 3, "1900", 45, "TH", "ML coding drill (45 min)", "This week's timed drill from the Drills page: from a blank file, no notes. The plan: one a week, once its week arrives.", "#/drills"),
      ...ev("assignment", 5, "1000", 30, "SA", "Assignment check-in", "Is this week's assignment done and its tests green? It's due Sunday.", "#/learn"),
      ...ev("journal", 6, "1800", 30, "SU", "Weekly journal + report", "Write the week's journal (what you learned, predictions vs results), then read the weekly report and plan next week.", "#/report"),
      ...ev("cards", 0, "0800", 15, "MO,TU,WE,TH,FR,SA,SU", "Flashcards (15 min)", "Review today's due cards.", "#/flashcards"),
      "END:VCALENDAR"];
    return lines.map(fold).join("\r\n") + "\r\n";
  }

  /* ------------------------------------------------------------ start here: how to use the site (#/guide) and the plan in reading order (#/plan)
   * The plan's own documents stay as written; these pages say what each one is for, when to read it, and how the
   * site's pages fit the weekly loop the plan describes (sections "Learning method", "Retention", "Weekly schedule"). */
  const PLAN_PATH = [
    ["overview", "The whole plan on one page: the dates, the two phases, the 12 units and what you will have built by the end.", "First. Look again at the start of each unit."],
    ["read-first", "Why earlier plans stalled, what this plan does differently, and the rule for AI assistants.", "Before week 1."],
    ["labs", "What the research-engineer interview at each frontier lab tests, where they hire, and an honest calibration.", "Before week 1; again when you choose your targets."],
    ["learn-skip", "What is core, and what waits until Phase 1 is done.", "Whenever a new topic tempts you."],
    ["method", "How to learn any topic: decompose it, derive it by hand, build it from a blank file, verify it, break it. How to use videos, and how to replicate a paper.", "Before week 1. Re-read it whenever you are stuck."],
    ["retention", "The habits that stop you forgetting: flashcards, the journal, blank-file rebuilds, self-checks, weekly posts, unit exams; and the repo layout.", "Before week 1."],
    ["schedule", "The 20-hour week day by day, what to protect in a bad week, and the rules for falling behind.", "Before week 1, and whenever you fall behind."],
    ["hardware", "Setting up your GPU for the course, and what fits in 12 GB.", "In the setup week."],
    ["resources", "The key links: courses, code, papers, and the hiring research behind the plan.", "As a reference."],
  ];
  const PLAN_MORE = [
    ["interview", "The interview track that runs beside every week: DSA, practical coding, ML coding drills, ML Q&A, system design, behavioral.", "In week 1, then whenever a new part of it starts."],
    ["applications", "When and where to apply, building in public, and the careers pages.", "Before unit 7."],
    ["masters", "How the plan maps onto a strong AI master's degree.", "Any time."],
  ];
  const PLAN_ALL = PLAN_PATH.concat(PLAN_MORE);
  const secMd = (id) => (P.sections.find((s) => s.id === id) || {}).md || "";
  const readMin = (md) => Math.max(1, Math.round(String(md || "").split(/\s+/).length / 200));

  pages.plan = function () {
    const read = PLAN_ALL.filter(([id]) => Store.isChecked("plan:read:" + id)).length;
    const first = PLAN_PATH.slice(0, 7).reduce((m, [id]) => m + readMin(secMd(id)), 0);
    const row = ([id, what, when], i) => `<li class="pp${Store.isChecked("plan:read:" + id) ? " done" : ""}" data-st="plan:read:${id}"><span class="pp-n" aria-hidden="true">${i + 1}</span><div class="pp-b">
        <h3><a href="#/s/${id}">${esc(secTitle(id))}</a> <span class="small muted">· ${readMin(secMd(id))} min read</span></h3>
        <p>${esc(what)}</p><p class="small"><b>Read it:</b> ${esc(when)}</p>${chk("plan:read:" + id, "I've read it", "", "I've read " + secTitle(id))}</div></li>`;
    setContext("The plan, part by part", PLAN_ALL.map(([id, what, when]) => `${secTitle(id)}: ${what} Read it: ${when}`).join("\n"));
    return `<section class="page-head"><div class="eyebrow">The plan</div><h1>The plan, part by part</h1>
        <p class="lead">The weeks tell you <i>what</i> to study. These short documents tell you <i>how</i> to study it and <i>why</i>. Read parts 1 to 7 before week 1 (about ${first} minutes in all) and the rest when you need them.</p>
        <div class="btn-row"><a class="btn primary" href="#/s/${PLAN_PATH[0][0]}">Start with part 1</a><a class="btn ghost" href="#/guide">${icon("compass")} How to use this site</a><span class="small muted">${read} of ${PLAN_ALL.length} read</span></div></section>
      <section class="panel"><h2>In reading order</h2><ol class="pp-list">${PLAN_PATH.map(row).join("")}</ol></section>
      <section class="panel"><h2>For your career</h2><ol class="pp-list">${PLAN_MORE.map((x, i) => row(x, PLAN_PATH.length + i)).join("")}</ol></section>`;
  };

  pages.guide = function (arg) {
    const k = currentKey(), it = resumeItem(k);
    const a = (href, t) => `<a href="${href}">${t}</a>`;
    const toc = [["first", "Your first hour"], ["day", "A study day"], ["week", "A study week"], ["pages", "Every page"], ["tips", "Get the most out of it"], ["behind", "Falling behind"], ["data", "Your data"]];
    const loop = [
      ["play", "Learn", "Watch each video once, without coding along. Do the week's math by hand first."],
      ["code", "Build", "Within 24 hours, rebuild it from a blank file until the kit's tests pass."],
      ["check", "Test yourself", "The Sunday self-check out loud, a timed drill, DSA problems."],
      ["cards", "Remember", "15 minutes of flashcards a day. Every Sunday, rebuild something from 1 and 4 weeks ago."],
      ["bolt", "Show it", "One small post every Sunday. Projects with real numbers in the README."],
    ];
    const week = [
      ["Mon", "2 h", "<b>Math first:</b> the week's math videos, then the problems by hand", `Week page → <i>Math first</i>. Every problem has a worked answer and the video that works it: open them only after you've tried.`],
      ["Tue", "2 h", "Course videos: <i>Concept</i> videos with a paper notebook, <i>Code-along</i> videos with the editor open", "Week page → the videos, in order. Tick each one when you've watched it."],
      ["Wed", "2 h", "Project, Level 1: from a blank file, until the kit's tests pass", `Week page → <i>Project</i>, and the week's ${a("#/assignments", "assignment")} with its starter kit.`],
      ["Thu", "2 h", "DSA: 2 timed problems + the week's flashcards", `${a("#/dsa", "DSA")} (this week's pattern) · week page → <i>Flashcards</i>.`],
      ["Fri", "2 h", "The rest of the videos and the readings; rebuild what you watched from a blank file", "Week page → <i>Readings</i>."],
      ["Sat", "5 h", "Project block: finish Level 1 (tests green, numbers in the README); Level 2 if you're on pace", `Week page → <i>Project</i> · ${a("#/projects", "Projects")} for Levels 2 and 3.`],
      ["Sun", "5 h", "1 h blank-file rebuild (1 and 4 weeks ago) · 2 h project · 1 h self-check + ship-it post · 1 h DSA and next week's plan", `${a("#/", "Today")} names the two rebuilds · week page → <i>Self-check + ship it</i> · ${a("#/journal", "Journal")} · ${a("#/report", "Weekly report")}.`],
    ];
    const G = [
      ["Learn", [
        ["#/", "Today", "Where you are: this week's steps, the pace bar, today's plan, your progress and the Sunday rebuilds.", "Start every session here."],
        ["#/course", "Course", "All 12 units and 78 weeks. Each week page is the week's path: math → videos → readings → project → assignment → DSA → flashcards → self-check.", "To see what's next, or look back."],
        ["#/projects", "Projects", "A project every week at three levels, plus the bigger replications and from-scratch builds.", "Wednesday to Sunday."],
        ["#/skills", "Skills", `The ${SKILLS.length} skills employers test, and the weeks that practise each one.`, "Once a month: find weak spots."],
        ["#/library", "Video library", "Every video in the course, searchable; they play inside the site.", "To find a video again."],
        ["#/depth", "Depth library", "Extra videos per concept: <i>Fix</i> (when stuck) and <i>Deepen</i> (to go further), and full courses by area.", "When you're stuck, or after a week."],
        ["#/opencv", "OpenCV (cv2) course", `A side course of ${OC.lessons.length} lessons: key cv2 calls, videos with chapter links, exercises, traps and flashcards.`, "Optional: with weeks 12, 13 and 49, or whenever you need vision tools."],
        ["#/genai", "GenAI engineer course", "Twelve weeks on LLM foundations, RAG, agents and tools, serving and system design: each week has videos, a build task, self-checks and flashcards. Five system designs.", "A separate course from the research plan, with no dates. Start it whenever you want the GenAI side."],
      ]],
      ["Practice", [
        ["#/dsa", "DSA", `${allProbs().length} LeetCode problems by pattern, in week order, with solution videos and a redo list.`, "Thursday and Sunday."],
        ["#/assignments", "Assignments", `${P.assignments.length} from-scratch assignments with starter kits. Their tests are the definition of done.`, "Wednesday and Saturday."],
        ["#/drills", "Drills", `${DRILLS.length} timed ML coding drills (from scratch and debug), practical-coding problems and system-design drills, each with a timer and an answer key.`, "One ML drill a week once its week arrives; design daily in the interview season."],
        ["#/flashcards", "Flashcards", `${allCards().length} cards that arrive in week order, up to your current week; filters by company and domain; browse by week; Anki export. The ${icon("cards")} button at the top opens a quick review anywhere.`, "15 minutes every day."],
        ["#/topics", "Topic map", "Every interview topic and the week that teaches it.", "Before an interview, or when a topic comes up."],
        ...(NOTES.length ? [["#/notes", "My notes", "Your Notion notes mapped to topics, each with answered flashcards.", "When you revisit a topic you took notes on."]] : []),
        ["#/companies", "Company loops", "What each frontier lab's interview tests.", "When you choose targets, and before each loop."],
        ["#/tier1", "Tier-1 companies", `${T1.length} companies with their DSA top 20, ML drills, design questions and flashcards.`, "From unit 7, for the companies you target."],
        ["#/design", "System design Q&A", `${DQ.filter((q) => !q.app).length} ML and software design questions with answers, plus ${DQ.filter((q) => q.app).length} full designs of well-known apps (WhatsApp, Airbnb, Uber, ChatGPT, TikTok, Face ID, Amazon Go…).`, "From unit 7; daily in the interview season."],
        ["#/flashback", "Weekly flashback", "Everything one week taught, on one page.", "Sunday rebuilds; the night before an interview."],
      ]],
      ["Track", [
        ["#/report", "Weekly report", "Done vs expected, what you did, the backlog in hours and a catch-up plan.", "Every Sunday."],
        ["#/scorecard", "Scorecard", "One row per unit: repo shipped, paper replicated, posts, DSA total, self-check score and exit test.", "At the end of each unit."],
        ["#/journal", "Learning journal", "What you learned, in your own words: a line a day and a write-up a week, next to what you ticked off that day.", "5 minutes a day."],
        ["#/night", "Night journal", "A calm page for the end of the day: how it went, what you let go of, one small thing for tomorrow; a reflection each week. Private to this browser.", "Last thing at night."],
        ["#/nonai", "Non-AI learning", "One theme a month, about 30 minutes a day of leisure watching.", "Commute, gym, before sleep."],
      ]],
      ["Career", [
        ["#/s/interview", "Interview track", "DSA, practical coding, ML drills, ML Q&A, system design and behavioral, alongside every week.", "Read in week 1."],
        ["#/applications", "Applications", "A tracker for every application, with stages and next steps.", "From unit 7."],
        ["#/flagship", "Flagship and spike", "Picks your spike (your one deep specialty) from your targets, progress and hardware, and gives a flagship project to start from.", "Decide by week 43; build in weeks 44–46."],
      ]],
      ["Help", [
        ["#/settings", "Settings", "Backup and import, the start date, breaks and reminders, light or dark, the AI tutor.", "Once to set up; Export weekly."],
      ]],
    ];
    const tips = [
      ["Recall beats recognition.", "Close the video and rebuild from a blank file within 24 hours. Recognising code is not the same as being able to write it, and interviews test writing it."],
      ["Math first, by hand.", "Try every problem before you open its worked answer. If an answer surprises you, add a flashcard."],
      ["Tests are the definition of done.", "An assignment is done when its kit's tests pass and the numbers are in your README, not when the video ends."],
      ["Predict, then run.", "Before every \"break it\" experiment, write what you expect. The gap between prediction and result is where you learn."],
      ["Grade flashcards honestly.", "Press <i>Again</i> whenever you couldn't recall it. The schedule only works if the grades are true."],
      ["Use the tutor as a tutor.", "Ask for hints, quizzes, explanations and reviews of code you wrote; never for your from-scratch solutions. Save good answers with <i>＋ Add to flashcards</i>."],
      ["Time-box being stuck.", "20 minutes on a video, 25 on a DSA problem. Then read the solution, close it, re-implement it, and redo it in 7 days."],
      ["Self-check out loud, no notes.", "Answer before opening the model answers. Missed two or more? Friday goes to those concepts' Fix videos."],
      ["Ship every Sunday.", "One artifact, one plot, one surprise. If you can't explain it, you don't know it yet."],
      ["Same time every day.", "A fixed daily slot matters more than more hours."],
    ];
    setContext("How to use this site", "The weekly loop: learn (videos once, math by hand) → build from a blank file until tests pass → test yourself (self-check, drills, DSA) → remember (flashcards daily, Sunday rebuilds) → show it (Sunday post).\n" + week.map((r) => `${r[0]} ${r[1]}: ${r[2].replace(/<[^>]+>/g, "")}`).join("\n") + "\nPages: " + G.map(([h, L]) => h + ": " + L.map((x) => x[1]).join(", ")).join("; "));
    return `<section class="page-head"><div class="eyebrow">Start here</div><h1>How to use this site</h1>
        <p class="lead">This site is one plan: ${NWEEKS} dated weeks that take you from the math of neural networks to research-engineer interviews and a portfolio. Every page serves one loop: <b>learn it, build it from a blank file, test yourself, remember it, show it.</b> This page shows how to run that loop and what each page is for.</p>
        <div class="btn-row"><a class="btn primary" href="${learnHref(k, it.slug)}">${icon(it.t === "video" ? "play" : "chevR")} Continue: ${esc(itemLabel(it))}</a><a class="btn ghost" href="#/plan">${icon("list")} The plan, part by part</a>${askBtn("Plan my first week", "Using my learner snapshot, plan my next 7 days on this site: what to set up first, what to do each day and for how long, and which pages to use.", "coach")}</div>
        <nav class="g-toc" aria-label="On this page">${toc.map(([id, t]) => `<a class="chip" href="#/guide/${id}">${t}</a>`).join("")}</nav></section>
      <section class="panel"><h2>The loop, every week</h2><ol class="g-loop">${loop.map(([ic, t, d]) => `<li>${icon(ic)}<b>${t}</b><span>${d}</span></li>`).join("")}</ol></section>
      <section class="panel" id="g-first"><h2>Your first hour</h2><ol class="g-list">
        <li><b>Read the plan's two key parts:</b> ${a("#/s/read-first", "Read this first")} and ${a("#/s/method", "Learning method")} (about ${readMin(secMd("read-first")) + readMin(secMd("method"))} minutes). The rest is in ${a("#/plan", "the plan, part by part")}.</li>
        <li><b>Set your start date</b> in ${a("#/settings/start", "Settings → Start date")}. Week 1 always starts on a Monday, and every week, deadline and date on the site moves with it.</li>
        <li><b>Turn on reminders</b> in ${a("#/settings/reminders", "Settings → Breaks and reminders")}, and add the calendar file: a weekly drill, the Saturday assignment check, the Sunday journal and report, daily flashcards.</li>
        <li><b>Set up the AI tutor:</b> open it (bottom right, or Ctrl+/) → ⚙. NVIDIA Nemotron 3 Ultra has a free key at build.nvidia.com (the steps are in ⚙) and needs the start script running; Google Gemini's free tier works in any browser. You paste your own key, and it stays in this browser.</li>
        <li><b>Make your from-scratch repo</b> (the layout is in ${a("#/s/retention", "Retention")}). The ${a("#/assignments", "starter kits")} drop into it, tests included.</li>
        <li><b>Back up once a week:</b> ${a("#/settings", "Settings → Export")}. Your progress lives in this browser only.</li>
        <li>Optional: the ${a(learnHref("0"), "setup week")} (machine, CUDA, accounts) before week 1.</li></ol></section>
      <section class="panel" id="g-day"><h2>A study day</h2><ul class="g-list">
        <li><b>Open ${a("#/", "Today")} and press Continue.</b> It opens the next unfinished item of your current week. Work down the week's steps in order and tick each item when it's done: the ticks drive the pace bar, the weekly report and the reminders.</li>
        <li><b>First 15 minutes: flashcards.</b> The ${icon("cards")} button at the top of every page opens a quick review of today's cards.</li>
        <li><b>Then the day's block:</b> 2 hours on weekdays, 5 on Saturday and Sunday (the week below says what).</li>
        <li><b>Stuck for 20 minutes?</b> Re-watch only that segment, then close it again. Still stuck: that concept's <i>Fix</i> videos in the ${a("#/depth", "Depth library")}, then the tutor in <i>Explain simply</i> mode. Don't go hunting on other channels.</li>
        <li><b>Last 5 minutes: the ${a("#/journal", "learning journal")}.</b> What you learned, what you predicted and what happened, open questions. Then, before sleep, the ${a("#/night", "night journal")}: how the day went, and one small thing for tomorrow.</li>
        <li>After about 50 minutes of study without a break, a small pop-up suggests one. Change the time or turn it off in ${a("#/settings/reminders", "Settings")}.</li></ul></section>
      <section class="panel" id="g-week"><h2>A study week (20 hours)</h2><p class="small">From the plan's ${a("#/s/schedule", "weekly schedule")}. Keep one fixed daily slot.</p>
        <div class="tablewrap"><table class="g-week"><thead><tr><th scope="col">Day</th><th scope="col">Time</th><th scope="col">What</th><th scope="col">Where on the site</th></tr></thead>
        <tbody>${week.map(([d, h, w, s]) => `<tr><th scope="row">${d}</th><td>${h}</td><td>${w}</td><td>${s}</td></tr>`).join("")}</tbody></table></div>
        <ul class="g-list small">
          <li><b>Once a week:</b> one timed ML coding drill on the ${a("#/drills", "Drills")} page, from a blank file, once its week arrives (Thursday, with DSA, works well).</li>
          <li><b>Core vs Stretch:</b> Core goals and project Level 1 count toward progress. Stretch goals, project Levels 2 and 3 and Deepen videos only when you're on pace.</li>
          <li><b>A bad week</b> (work crunch, illness): protect only the math problems, the flashcards and the Saturday project block. Every unit ends with a review week: that's your buffer.</li></ul></section>
      <section class="panel" id="g-pages"><h2>Every page: what it's for and when to use it</h2>
        ${G.map(([h, L]) => `<h3>${h}</h3><div class="tablewrap"><table class="g-pages"><thead><tr><th scope="col">Page</th><th scope="col">What it's for</th><th scope="col">When</th></tr></thead><tbody>${L.map(([href, n, w, when]) => `<tr><th scope="row">${a(href, esc(n))}</th><td>${w}</td><td>${when}</td></tr>`).join("")}</tbody></table></div>`).join("")}
        <h3>Everywhere</h3><ul class="g-list">
          <li><b>Search</b> (Ctrl K, ⌘K or /): weeks, videos, topics, problems, companies, decks, notes.</li>
          <li><b>AI tutor</b> (bottom right, or Ctrl+/): Tutor (hints first), Explain simply, Quiz me, Review my code, Mock interviewer, Plan & catch-up coach. It sees the page you're on and a short summary of your progress. It won't write your from-scratch work for you.</li>
          <li><b>Quick flashcard review</b> (the ${icon("cards")} button): today's cards without leaving the page.</li></ul></section>
      <section class="panel" id="g-tips"><h2>Get the most out of it</h2><ol class="g-tips">${tips.map(([t, d]) => `<li><b>${t}</b> ${d}</li>`).join("")}</ol></section>
      <section class="panel" id="g-behind"><h2>When you fall behind</h2><ul class="g-list">
        <li><b>The pace bar is the truth.</b> The ${a("#/report", "weekly report")} turns it into a plan: the backlog in hours, the order to clear it, and when it will be gone at the hours you have.</li>
        <li><b>1 week behind:</b> use the unit's review week, and drop Stretch items, project Levels 2 and 3, and Deepen videos.</li>
        <li><b>2 or more weeks behind:</b> cut breadth, not depth, in the order the plan gives. Never cut the math problems, or the GPT-2 (week 18), DPO (29), GRPO (32–34) and FlashAttention (38) replications.</li>
        <li><b>Don't start a new plan.</b> Adjust this one: ${a("#/s/schedule", "the rules for falling behind")}.</li></ul>
        <div class="btn-row"><a class="btn ghost" href="#/report">${icon("cal")} Weekly report</a>${askBtn("Plan my catch-up", "Using my learner snapshot and the weekly report, plan how I catch up over the next two weeks, day by day, following the plan's rules for falling behind.", "coach")}</div></section>
      <section class="panel" id="g-data"><h2>Your data</h2><ul class="g-list">
        <li>Everything you tick, write and review is saved in this browser, nowhere else: the site has no server and no database, so nobody else (the site owner included) can see it. ${a("#/settings", "Export a backup")} weekly; Import it on another computer.</li>
        <li>Your journals are private in the same way. The AI tutor never sees the ${a("#/night", "night journal")}, and sees the ${a("#/journal", "learning journal")} only if you tick "share" on its page. Reset all progress keeps them; each has its own Delete button.</li>
        <li>API keys for the tutor stay in this browser and are never exported. With NVIDIA, your key goes with each question through the site's relay to NVIDIA; the relay keeps nothing.</li>
        <li>Videos and the tutor need the internet. Open the site with the start script (<code>start.sh</code> / <code>start.bat</code>, then http://localhost:8000) or from GitHub Pages; a page opened as a file can't play YouTube videos.</li></ul></section>`;
  };

  /* ---- journals: the learning journal (#/journal) and the night journal (#/night).
   * Both live only in this browser (Store: journal, learn, night). They are never sent anywhere and never part of
   * the site's files; the AI tutor sees the learning journal only when the learner ticks "share", and never the night one. */
  function isoWeekMonday(key) { // "2026-W51" → "2026-12-14"
    const m = /^(\d{4})-W(\d{2})$/.exec(key || "");
    if (!m) return null;
    const d = new Date(Date.UTC(+m[1], 0, 4)), dow = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() - dow + 1 + (+m[2] - 1) * 7);
    return d.toISOString().slice(0, 10);
  }
  const weekDays = (key) => { const mon = isoWeekMonday(key); return mon ? [0, 1, 2, 3, 4, 5, 6].map((i) => PlanDates.addDays(mon, i)) : []; };
  const fmtDayLong = (s) => parseD(s).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
  const fmtWd = (s) => parseD(s).toLocaleDateString(undefined, { weekday: "short" });
  const fmtDM = (s) => parseD(s).toLocaleDateString(undefined, { day: "numeric", month: "short" });
  const weekSpan = (key) => { const d = weekDays(key); return d.length ? DR(d[0], d[6], "r") : key; };
  const planWeekOf = (d) => { const kk = d && WEEKS.find((x) => W[x].start <= d && d <= W[x].end); return kk ? (kk === "0" ? "setup week" : "plan week " + W[kk].n) : ""; };
  const fmtStamp = (iso) => { const d = new Date(iso); if (isNaN(d)) return ""; const day = ymd(d); return (day === Store.today() ? "" : fmtDM(day) + ", ") + d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };

  /* Things ticked off on a given day, for the learning journal's "done that day" list. */
  let UNIT_IX = null;
  function unitIndex() {
    if (UNIT_IX) return UNIT_IX;
    UNIT_IX = {};
    WEEKS.forEach((kk) => weekUnits(kk).forEach((id) => { if (!UNIT_IX[id]) UNIT_IX[id] = { k: kk, t: plainT(unitInfo(kk, id).t) }; }));
    return UNIT_IX;
  }
  function doneOn(d) {
    const st = Store.state, ix = unitIndex(), out = [];
    Object.entries(st.checks).forEach(([id, dd]) => { if (dd === d && ix[id]) out.push(cutT(ix[id].t, 110) + (ix[id].k === "0" ? " (setup week)" : ` (week ${W[ix[id].k].n})`)); });
    const dsaName = (slug) => { for (const g of P.dsa) for (const s of g.items) { const q = parseProb(s); if (q.slug === slug) return q.name; } return String(CDSA.probs[slug] || slug).split("|")[0]; };
    Object.entries(st.dsa || {}).forEach(([slug, x]) => { if (x && x.done === d) out.push("DSA: " + dsaName(slug)); });
    Object.entries(st.drills || {}).forEach(([id, x]) => { if ((x.log || []).includes(d)) { const dr = DRILLS.find((y) => y.id === id); out.push("Drill: " + (dr ? dr.t : id)); } });
    const rv = (st.reviews || {})[d];
    if (rv) out.push(plural(rv, "flashcard review"));
    return out;
  }

  /* ---- the learning journal */
  function learnMarkdown(keys) {
    return keys.map((k) => {
      const L = [`# Learning journal: ${weekSpan(k)}`, ""], lines = weekDays(k).filter((d) => Store.learned(d).trim());
      if (lines.length) L.push("## Day by day", "", ...lines.map((d) => `- **${fmtWd(d)} ${fmtDM(d)}:** ${Store.learned(d).trim().replace(/\n+/g, " ")}`), "");
      if (Store.journal(k).trim()) L.push(Store.journal(k).trim(), "");
      return lines.length || Store.journal(k).trim() ? L.join("\n") : "";
    }).filter(Boolean).join("\n---\n\n");
  }
  pages.journal = function (key) {
    const t = todayStr();
    key = /^\d{4}-W\d{2}$/.test(key || "") && isoWeekMonday(key) ? key : isoWeekKey(t);
    const keys = [];
    const d = parseD(P.setup.start), end = parseD(LAST.end);
    while (d <= end) { const k = isoWeekKey(ymd(d)); if (!keys.includes(k)) keys.push(k); d.setDate(d.getDate() + 7); }
    if (!keys.includes(key)) keys.push(key);
    keys.sort();
    const tpl = `# ${weekSpan(key)}\n\n## What I learned\n- \n\n## Predictions vs results\n| Experiment | Predicted | Got | Why |\n|---|---|---|---|\n\n## Today's "why" question\n- \n\n## Open questions\n- \n\n## Cards added\n- \n`;
    const val = Store.journal(key), share = Store.setting("jr.share", false), days = weekDays(key);
    const wkLab = (k) => { const pl = planWeekOf(isoWeekMonday(k)); return weekSpan(k) + (pl ? " · " + pl : ""); };
    const dayRow = (x) => {
      const log = x <= t ? doneOn(x) : [], fut = x > t;
      return `<li class="lj-day${x === t ? " today" : ""}"><label class="lj-dl" for="lj-${x}"><b>${esc(fmtWd(x))}</b> ${esc(fmtDM(x))}${x === t ? ' <span class="tag">today</span>' : ""}</label>
        <textarea id="lj-${x}" rows="2" data-learn="${x}" placeholder="${fut ? "" : "What did you learn? A line or two, in your own words."}"${fut ? " disabled" : ""}>${esc(Store.learned(x))}</textarea>
        ${log.length ? `<details class="lj-log"><summary>${plural(log.length, "thing")} done that day</summary><ul>${log.map((y) => `<li>${esc(y)}</li>`).join("")}</ul></details>` : ""}</li>`;
    };
    const shared = [days.filter((x) => Store.learned(x).trim()).map((x) => fmtDay(x) + ": " + Store.learned(x).trim()).join("\n"), val].filter(Boolean).join("\n\n");
    setContext("Learning journal: " + weekSpan(key), share ? shared || "(nothing written this week yet)" : "(The learner keeps this journal private: sharing with the tutor is off.)");
    return `<section class="page-head"><div class="eyebrow">Track</div><h1>Learning journal</h1>
        <p class="lead">What you learned, in your own words: a line a day and a write-up each week. Writing it down is what makes it stick, and it's yours alone: it stays in this browser.</p></section>
      <div class="panel row"><label>Week <select id="jr-week">${keys.map((k) => `<option value="${k}"${k === key ? " selected" : ""}>${esc(wkLab(k))}</option>`).join("")}</select></label>
        <span class="grow"></span><button class="btn ghost sm" id="jr-dl">${icon("down")} This week (.md)</button><button class="btn ghost sm" id="jr-all">${icon("down")} Everything (.md)</button></div>
      <section class="panel"><h2>Day by day</h2><p class="small muted">One or two lines each evening. What you write under “What I learned today” in the <a href="#/night">night journal</a> lands here too.</p>
        <ol class="lj-days">${days.map(dayRow).join("")}</ol></section>
      <div class="two-col">
        <section class="panel"><h2>Week write-up</h2><textarea id="jr-text" class="tall mono" data-journal="${key}" aria-label="Write-up for the week of ${esc(weekSpan(key))}">${esc(val || tpl)}</textarea><p class="small muted">Autosaves as you type.</p></section>
        <section class="panel"><h2>Preview</h2><div class="prose" id="jr-prev">${MD.render(val || tpl)}</div></section>
      </div>
      <section class="panel lj-priv"><h2>${icon("lock")} Private</h2>
        <p class="small">Your journals are saved only in this browser, on this device. They are never sent anywhere: not to this site, not to GitHub, not to the AI tutor, unless you turn on the box below. Settings → Export keeps a backup file for you.</p>
        <label class="cs-inline"><input type="checkbox" id="jr-share"${share ? " checked" : ""}> <span>Let the AI tutor read my learning journal (the last two weeks), so it can quiz me on what I learned and plan my reviews. The night journal is never shared.</span></label>
        <div class="btn-row"><button class="btn ghost sm danger" id="jr-del">Delete my learning journal</button></div></section>`;
  };

  /* ---- the night journal: a calm page for the end of the day, saved per night and per week */
  const NJ_MOODS = [["heavy", "Heavy"], ["low", "Low"], ["okay", "Okay"], ["good", "Good"], ["light", "Light"]];
  const NJ_DAY = [
    ["day", "How was today, honestly?", "A few words is enough."],
    ["well", "One thing that went well", ""],
    ["let", "What I'm letting go of tonight", "Write it down, then put it away."],
    ["grat", "Something I'm grateful for", ""],
    ["learned", "What I learned today", "This line also goes into your learning journal."],
    ["tom", "Tomorrow, one small thing", ""],
  ];
  const NJ_WEEK = [
    ["taught", "What did this week teach me?"],
    ["proud", "What am I quietly proud of?"],
    ["more", "What do I want more of next week?"],
    ["leave", "What will I leave behind?"],
    ["intent", "One intention for the week ahead"],
  ];
  const moodLabel = (m) => (NJ_MOODS.find((x) => x[0] === m) || [0, ""])[1];
  const njState = (d) => {
    const e = Store.nightDay(d);
    if (e.saved) return "saved";
    return e.mood || NJ_DAY.some(([f]) => f !== "learned" && String(e[f] || "").trim()) ? "draft" : "";
  };
  function njGreeting() {
    const h = new Date().getHours();
    if (h >= 21 || h < 4) return ["Good night.", h >= 23 || h < 4 ? "It's late. A few honest lines, then rest." : "The day is done. Let it settle here."];
    if (h >= 17) return ["Good evening.", "Before the day ends, a few quiet minutes for yourself."];
    if (h >= 12) return ["Good afternoon.", "This page is for the end of the day. Come back tonight, or start now."];
    return ["Good morning.", "This page is for the end of the day; yesterday's is in the week below."];
  }
  const njQuietBtn = () => `<button type="button" class="nj-quiet" id="nj-quiet" aria-pressed="${document.body.classList.contains("nj-q")}">Quiet mode</button>`;
  const njPrivate = () => `<p class="nj-private">${icon("lock")}<span><b>Private.</b> Saved only in this browser, on this device. Nothing here is sent anywhere: not to this site, not to GitHub, not to the AI tutor. <a href="#/settings">Export</a> keeps a backup file for you.</span></p>`;
  function njStrip(d) {
    const t = todayStr();
    return `<nav class="nj-strip" aria-label="This week's nights">${weekDays(isoWeekKey(d)).map((x) => {
      const s = njState(x), fut = x > t, cur = x === d;
      const sr = `<span class="sr-only"> ${esc(fmtDayLong(x).replace(/^\S+\s*/, ""))}${s === "saved" ? ", saved" : s === "draft" ? ", started" : fut ? "" : ", not written"}</span>`;
      const inner = `<span class="nj-wd">${esc(fmtWd(x))}</span>${sr}<span class="nj-dot ${s}" aria-hidden="true"></span>`;
      return fut ? `<span class="nj-day fut">${inner}</span>` : `<a class="nj-day${cur ? " cur" : ""}" href="#/night/${x}"${cur ? ' aria-current="date"' : ""}>${inner}</a>`;
    }).join("")}</nav>`;
  }
  function njArchive(curWk) {
    const N = Store.state.night, ks = new Set(Object.keys(N.weeks));
    Object.keys(N.days).forEach((d) => ks.add(isoWeekKey(d)));
    const list = [...ks].filter((k) => k !== curWk && isoWeekMonday(k)).sort().reverse();
    if (!list.length) return "";
    return `<details class="nj-arch"><summary>Past weeks (${list.length})</summary><ul>${list.slice(0, 80).map((k) => {
      const n = weekDays(k).filter((x) => Store.nightDay(x).saved).length;
      return `<li><a class="nj-al" href="#/night/week/${k}">${esc(weekSpan(k))}</a> <span>${plural(n, "night")}${Store.nightWeek(k).saved ? " · reflection" : ""}</span></li>`;
    }).join("")}</ul></details>`;
  }
  function nightMarkdown() {
    const N = Store.state.night, L = ["# Night journal", ""], ks = new Set(Object.keys(N.weeks));
    Object.keys(N.days).forEach((d) => ks.add(isoWeekKey(d)));
    [...ks].filter(isoWeekMonday).sort().forEach((k) => {
      L.push(`## ${weekSpan(k)}`, "");
      weekDays(k).forEach((d) => {
        const e = N.days[d];
        if (!e) return;
        L.push(`### ${fmtDayLong(d)}${e.mood ? " · " + moodLabel(e.mood) : ""}`, "");
        NJ_DAY.forEach(([f, q]) => { const v = f === "learned" ? Store.learned(d) : e[f]; if (v && String(v).trim()) L.push(`**${q}**`, String(v).trim(), ""); });
      });
      const w = N.weeks[k];
      if (w && NJ_WEEK.some(([f]) => String(w[f] || "").trim())) { L.push("### Weekly reflection", ""); NJ_WEEK.forEach(([f, q]) => { if (String(w[f] || "").trim()) L.push(`**${q}**`, w[f].trim(), ""); }); }
    });
    return L.join("\n");
  }
  pages.night = function (arg) {
    setContext("Night journal", "This page is private: the tutor can't see what is written here.");
    const t = todayStr();
    if (/^week\//.test(arg || "")) return njWeek(arg.slice(5));
    const d = /^\d{4}-\d{2}-\d{2}$/.test(arg || "") && arg <= t ? arg : t;
    const e = Store.nightDay(d), wk = isoWeekKey(d), isToday = d === t;
    const [hello, sub] = isToday ? njGreeting() : ["Looking back.", "You can still add to this page."];
    const field = ([f, q, hint]) => `<label class="nj-q"><span class="nj-ql">${esc(q)}</span>${hint ? `<span class="nj-hint">${esc(hint)}</span>` : ""}<textarea rows="1" data-nj="${f}" data-nj-day="${d}">${esc(f === "learned" ? Store.learned(d) : e[f] || "")}</textarea></label>`;
    const saved = weekDays(wk).filter((x) => Store.nightDay(x).saved).length, wkE = Store.nightWeek(wk);
    const weekend = isToday && (parseD(t).getDay() + 6) % 7 >= 4;
    const pw = planWeekOf(d);
    return `<section class="nj" aria-labelledby="nj-h">
      <div class="nj-sky" aria-hidden="true"></div>
      <div class="nj-in">
        <div class="nj-top"><p class="nj-eyebrow">${icon("moon")} Night journal</p>${njQuietBtn()}</div>
        <h1 id="nj-h">${esc(hello)}</h1>
        <p class="nj-sub">${esc(sub)}</p>
        <p class="nj-date">${esc(fmtDayLong(d))}${pw ? " · " + esc(pw) : ""}</p>
        ${njStrip(d)}
        <form class="nj-form" id="nj-form" data-nj-day="${d}">
          <fieldset class="nj-mood"><legend class="nj-ql">How do you feel ${isToday ? "tonight" : "about that day"}?</legend>
            ${NJ_MOODS.map(([v, l]) => `<label class="nj-mo"><input type="radio" name="nj-mood" value="${v}" data-nj-mood="${d}"${e.mood === v ? " checked" : ""}><span>${l}</span></label>`).join("")}
          </fieldset>
          ${NJ_DAY.map(field).join("")}
          <div class="nj-actions"><button type="submit" class="nj-btn" id="nj-save">${e.saved ? "Save again" : isToday ? "Save tonight's entry" : "Save this entry"}</button><span class="nj-status" id="nj-status" role="status">${e.saved ? "Saved " + esc(fmtStamp(e.saved)) : ""}</span></div>
        </form>
        <section class="nj-card" aria-labelledby="nj-wk-h">
          <h2 id="nj-wk-h">This week</h2>
          <p>${saved} of 7 nights saved${wkE.saved ? " · weekly reflection saved" : ""}. ${weekend && !wkE.saved ? "The weekend is a good time to close the week. " : ""}<a href="#/night/week/${wk}">${wkE.saved ? "Read your week" : "Read the week and write its reflection"}</a></p>
        </section>
        ${njArchive(wk)}
        ${njPrivate()}
        <div class="nj-foot"><button type="button" class="nj-link" id="nj-dl">Download my night journal (.md)</button><button type="button" class="nj-link" id="nj-del">Delete my night journal</button></div>
      </div>
    </section>`;
  };
  function njWeek(key) {
    const t = todayStr();
    if (!isoWeekMonday(key)) key = isoWeekKey(t);
    const days = weekDays(key), w = Store.nightWeek(key), curWk = isoWeekKey(t);
    const prevK = isoWeekKey(PlanDates.addDays(days[0], -7)), nextK = isoWeekKey(PlanDates.addDays(days[0], 7));
    const row = (x) => {
      const e = Store.nightDay(x), s = njState(x), fut = x > t, bits = [];
      if (String(e.well || "").trim()) bits.push(`<p class="nj-bit"><b>Went well:</b> ${esc(cutT(e.well.trim(), 160))}</p>`);
      if (String(e.day || "").trim()) bits.push(`<p class="nj-bit">${esc(cutT(e.day.trim(), 200))}</p>`);
      return `<li class="nj-wrow"><div class="nj-wh"><span class="nj-dot ${s}" aria-hidden="true"></span><b>${esc(fmtDayLong(x))}</b>${e.mood ? `<span class="nj-mt">${esc(moodLabel(e.mood))}</span>` : ""}<span class="grow"></span>${fut ? "" : `<a class="nj-al" href="#/night/${x}">${s ? "Open" : "Write"}<span class="sr-only"> ${esc(fmtDayLong(x))}</span></a>`}</div>${bits.join("")}</li>`;
    };
    return `<section class="nj" aria-labelledby="nj-h">
      <div class="nj-sky" aria-hidden="true"></div>
      <div class="nj-in">
        <div class="nj-top"><p class="nj-eyebrow">${icon("moon")} Night journal · the week</p>${njQuietBtn()}</div>
        <h1 id="nj-h">${esc(weekSpan(key))}</h1>
        <p class="nj-sub">Read your nights, then close the week with a few lines.</p>
        <nav class="nj-wnav" aria-label="Weeks"><a class="nj-al" href="#/night/week/${prevK}">${icon("chevL")} Previous week</a>${nextK <= curWk ? `<a class="nj-al" href="#/night/week/${nextK}">Next week ${icon("chevR")}</a>` : ""}<a class="nj-al" href="#/night">Tonight</a></nav>
        <ol class="nj-wlist">${days.map(row).join("")}</ol>
        <form class="nj-form" id="njw-form" data-njw="${key}">
          <h2 class="nj-h2">Weekly reflection</h2>
          ${NJ_WEEK.map(([f, q]) => `<label class="nj-q"><span class="nj-ql">${esc(q)}</span><textarea rows="1" data-njw-f="${f}" data-njw="${key}">${esc(w[f] || "")}</textarea></label>`).join("")}
          <div class="nj-actions"><button type="submit" class="nj-btn" id="njw-save">${w.saved ? "Save again" : "Save this week"}</button><span class="nj-status" id="njw-status" role="status">${w.saved ? "Saved " + esc(fmtStamp(w.saved)) : ""}</span></div>
        </form>
        ${njPrivate()}
      </div>
    </section>`;
  }
  const autoGrow = (el) => { el.style.height = "auto"; el.style.height = el.scrollHeight + 2 + "px"; };
  const njKept = (id) => { const s = $("#" + id); if (s) s.textContent = "Draft kept · " + new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }); };

  /* ---- settings */
  /* Start date: what a different start would give, before you apply it. Everything moves by the same number of days. */
  function startPreview(iso) {
    if (!PlanDates.isISO(iso) || iso < PlanDates.MIN || iso > PlanDates.MAX) return `<p class="small muted">Pick a date between ${PlanDates.MIN.slice(0, 4)} and ${PlanDates.MAX.slice(0, 4)}.</p>`;
    const s = PlanDates.monday(iso), d = daysBetween(P.meta.start, s), mv = (x) => PlanDates.addDays(x, d);
    const se = phaseUnits("season"), row = (k, v) => `<tr><th scope="row">${k}</th><td>${v}</td></tr>`;
    return `${s !== iso ? `<p class="small">${esc(fmtDate(iso))} isn't a Monday, so week 1 starts <b>${esc(fmtDate(s))}</b>.</p>` : ""}
      <table class="start-t"><tbody>
        ${row("Optional setup week", esc(DR(mv(P.setup.start), mv(P.setup.end), "r")))}
        ${row("Week 1 starts", `<b>${esc(fmtDate(s))}</b>`)}
        ${row("Phase 1 · Interview-ready ends", `${esc(fmtDate(mv(phaseEnd(1))))} (week 46, about 10½ months in)`)}
        ${row("Applications open (unit 7)", esc(fmtDayY(mv(UNITS[6].start))))}
        ${se.length ? row("Interview season", esc(DR(mv(se[0].start), mv(se[se.length - 1].end), "r"))) : ""}
        ${row("Plan ends (week " + NWEEKS + ")", `<b>${esc(fmtDate(mv(LAST.end)))}</b>`)}
      </tbody></table>`;
  }

  /* Settings → Breaks and reminders (#/settings/reminders) */
  function remindersPanel() {
    const on = (k, d) => (Store.setting(k, d) ? " checked" : "");
    const bm = +Store.setting("brk.min", 50) || 50, perm = "Notification" in window ? Notification.permission : "unsupported";
    return `<section class="panel set-rem" id="reminders"><div class="panel-h"><h3>Breaks and reminders</h3>${infoTip("How breaks and reminders work", `<p><b>Break pop-up.</b> The site counts the minutes this tab is open and in use (you clicked, typed or scrolled in the last 3 minutes, or a video is playing). After the time you pick, a small window in the bottom-left corner suggests a 5-minute break. Five minutes of rest after ~50 minutes of focus keeps attention and memory up.</p><p><b>Daily nudge.</b> Once a day, when you open the site, a note lists this week's habits that are falling behind: drills, the assignment, the journal, flashcards; and the backlog, if any.</p><p><b>Calendar file.</b> The .ics file adds repeating events to Google Calendar, Apple Calendar or Outlook (File → Import): a timed drill Thu 19:00, an assignment check Sat 10:00, journal + weekly report Sun 18:00, flashcards daily 08:00, each with an alert 10 minutes before, until the plan ends. Edit the times in your calendar app.</p><p>Nothing leaves this browser.</p>`)}</div>
      <label class="cs-inline"><input type="checkbox" id="rem-brk"${on("brk.on", true)}> <span>Suggest a short break when I've studied without one for a while</span></label>
      <div class="rem-row"><label for="rem-brk-min">Break after</label><select id="rem-brk-min">${[25, 50, 90].map((m) => `<option value="${m}"${m === bm ? " selected" : ""}>${m} minutes${m === 25 ? " (Pomodoro)" : m === 50 ? " (recommended)" : ""}</option>`).join("")}</select><button class="btn ghost sm" id="rem-brk-try">Show me the pop-up</button></div>
      <label class="cs-inline"><input type="checkbox" id="rem-on"${on("rem.on", true)}> <span>Remind me once a day about this week's drills, assignment, journal and flashcards</span></label>
      <div class="rem-row"><label for="rem-drills">Drills per week</label><input type="number" id="rem-drills" min="1" max="7" step="1" value="${+Store.setting("rem.drills", 1) || 1}"><span class="small muted">timed ML coding drills or design practices; the plan asks for one a week</span></div>
      <label class="cs-inline"><input type="checkbox" id="rem-notify"${Store.setting("rem.notify", false) && perm === "granted" ? " checked" : ""}${perm === "unsupported" || perm === "denied" ? " disabled" : ""}> <span>Also show them as browser notifications${perm === "denied" ? " (blocked in this browser's site settings)" : perm === "unsupported" ? " (not supported in this browser)" : " (the browser asks once)"}</span></label>
      <div class="btn-row"><button class="btn ghost" id="rem-ics">${icon("cal")} Download calendar reminders (.ics)</button><a class="btn ghost" href="#/report">${icon("chart")} This week's report</a></div>
    </section>`;
  }

  pages.settings = function () {
    setContext("Settings", "");
    return `<section class="page-head"><div class="eyebrow">Settings</div><h1>Settings and data</h1></section>
      <section class="panel"><h3>Backup / sync</h3><p class="small">All progress lives in this browser. Export a JSON backup regularly (or commit it to a private repo). API keys are never exported.</p>
        <div class="btn-row"><button class="btn primary" id="st-export">Export progress (.json)</button> <label class="btn ghost">Import… <input type="file" id="st-import" accept=".json" hidden></label>
        <button class="btn ghost danger" id="st-reset">Reset all progress</button></div></section>
      <section class="panel"><h3>Appearance</h3><div class="btn-row"><button class="btn ghost" data-set-theme="light">${icon("sun")} Light</button><button class="btn ghost" data-set-theme="dark">${icon("moon")} Dark</button></div></section>
      <section class="panel" id="start-date"><h3>Start date</h3><p class="small">The plan is written for week 1 starting ${esc(fmtDate(P.meta.defaultStart))}. Pick your own start and every week, deadline, unit and dated paragraph moves with it; the site works out when each phase and the whole plan end. Week 1 always starts on a Monday (other days move to the next Monday). Your ticks, notes and flashcards stay: they belong to weeks, not dates.</p>
        <div class="btn-row"><input type="date" id="st-start" aria-label="Plan start date" min="${PlanDates.MIN}" max="${PlanDates.MAX}" value="${esc(P.meta.start)}"> <button class="btn primary" id="st-start-apply">Use this start date</button>${PD.shift ? ` <button class="btn ghost" id="st-start-reset">Back to ${esc(DT(P.meta.defaultStart, "mdy"))}</button>` : ""}</div>
        <div id="st-start-prev" aria-live="polite">${startPreview(P.meta.start)}</div></section>
      <section class="panel"><h3>Date</h3><p class="small">Preview the site on a different day (e.g. ${PlanDates.addDays(P.meta.start, 65)}) to see the due dates and the pace bar move. Leave empty for today.</p>
        <div class="btn-row"><input type="date" id="st-date" aria-label="Preview date" value="${esc(Store.setting("simDate", ""))}"> <button class="btn ghost" id="st-date-clear">Use today</button></div></section>
      ${remindersPanel()}
      <section class="panel"><h3>AI Tutor</h3><p class="small">Open the AI Tutor (bottom right, or Ctrl+/) → ⚙ to choose a provider and paste your own API key. NVIDIA Nemotron 3 Ultra (550B) has a free key at build.nvidia.com and runs through the small helper in <code>start.sh</code> / <code>start.bat</code>; the ⚙ panel lists the steps. Other free options: Google Gemini's free tier, or Ollama running locally. Keys stay in this browser and are never exported.</p><button class="btn primary" id="st-tutor">Open tutor</button></section>
      <section class="panel"><h3>About</h3><p class="small">Static site, no build step, no tracking. The course lives in <code>assets/js/data/</code>: <code>course.js</code> (videos, readings and concepts per week), <code>library.js</code> (video titles), <code>months.js</code> (the 78 dated weeks in 12 units), <code>assignments.js</code>, <code>projects.js</code>, <code>dsa.js</code>. Push to GitHub and the Deploy workflow publishes it.</p></section>`;
  };

  /* ---- depth library: concepts → Fix / Deepen videos, plus full courses by area */
  pages.depth = function () {
    const byArea = {};
    Object.keys(CONCEPTS).forEach((c) => { const a = CONCEPTS[c][1]; if (CV[c] || CHOME[c]) (byArea[a] = byArea[a] || []).push(c); });
    const courses = P.depthCourses || [];
    const nF = Object.values(CV).reduce((s, x) => s + x.f.length, 0), nD = Object.values(CV).reduce((s, x) => s + x.d.length, 0);
    setContext("Depth library", Object.keys(AREAS).map((a) => `${AREAS[a]}: ${(byArea[a] || []).map(conceptName).join(", ")}`).join("\n"));
    const card = (c) => {
      const x = CV[c] || { f: [], d: [] }, home = CHOME[c];
      return `<details class="concept" id="c-${esc(c)}"><summary><span class="ct-t">${esc(conceptName(c))}</span><span class="pill">${x.f.length} fix · ${x.d.length} deepen</span>${home ? `<span class="topic-wk">${wkShort(home)}</span>` : ""}${icon("chevD", "topic-chev")}</summary>
        <div class="concept-b">
          ${home ? `<p class="small">First asked in the self-check of <a href="${learnHref(home, "wrap")}">${wkLabel(home)}: ${esc(W[home].title)}</a></p>` : ""}
          ${x.f.length ? `<h4>Fix: if you're stuck</h4>${videoRows(x.f.map((v) => v.id))}` : ""}
          ${x.d.length ? `<h4>Deepen: to go further</h4>${videoRows(x.d.map((v) => v.id))}` : ""}
          ${!x.f.length && !x.d.length ? `<p class="small muted">${home ? `Taught by the core videos of <a href="${learnHref(home)}">${wkLabel(home)}</a>; no extra video is tagged. ` : ""}For more, use the full courses for its area above.</p>` : ""}
          <div class="btn-row">${askBtn("Explain this concept", `Explain "${conceptName(c)}" from intuition to math, with a small worked example, then ask me two questions to check I understood.`, "explain")}</div>
        </div></details>`;
    };
    return `<section class="page-head"><div class="eyebrow">Library</div><h1>Depth library</h1>
        <p class="lead">Every optional video is tagged <span class="ctag fix">Fix</span> (watch it if you're stuck on that concept) or <span class="ctag deep">Deepen</span> (after the week, to go further) and mapped to one concept: ${nF} Fix and ${nD} Deepen links. Under each area, full courses for when one video isn't enough.</p>
        <div class="topic-chips">${Object.keys(AREAS).filter((a) => byArea[a] || courses.some((x) => x.a === a)).map((a) => `<a class="chip" href="#/depth/${a}">${esc(AREAS[a])}</a>`).join("")}</div></section>
      ${Object.keys(AREAS).map((a) => { const cs = byArea[a] || [], dc = courses.filter((x) => x.a === a); if (!cs.length && !dc.length) return "";
        return `<section class="panel depth-area" id="a-${a}"><h2>${esc(AREAS[a])} <span class="muted small">${plural(cs.length, "concept")}</span></h2>
          ${dc.length ? `<h4>Full courses</h4><ul class="dcourses">${dc.map((x) => `<li>${x.h ? `<a href="${esc(x.h)}">${esc(x.t)}</a>` : ext(x.u, esc(x.t))}${x.n ? ` <span class="small muted">· ${esc(x.n)}</span>` : ""}</li>`).join("")}</ul>` : ""}
          ${cs.map(card).join("")}</section>`; }).join("")}`;
  };

  /* ------------------------------------------------------------ OpenCV (cv2) side course (opencv.js)
   * #/opencv lists the parts and lessons; #/opencv/<lesson> opens one. Each part also shows on its plan week. */
  const OC_SETUP = [
    "```bash",
    "pip install opencv-python numpy matplotlib     # opencv-python-headless on servers and in Docker",
    "python -c \"import cv2; print(cv2.__version__)\"",
    "```",
    "- Install **one** OpenCV package per environment: `opencv-python`, `opencv-contrib-python` (extra modules) or `opencv-python-headless` (no windows). Two of them together conflict.",
    "- In Jupyter or Colab `cv2.imshow` doesn't work: show images with matplotlib, after converting BGR to RGB.",
    "- Lesson 14 also needs PyTorch and torchvision (you have them from the plan); lesson 15 needs `pip install mediapipe`.",
    "- Test images: your phone camera is enough. For video, record 20 seconds out of a window, or use your webcam.",
  ].join("\n");
  const hms = (s) => { const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(x).padStart(2, "0"); };
  const chapterLink = ([id, t, label]) => `<a class="oc-ch" href="${ytUrl(id)}&t=${t}s" data-play="${esc(id)}" data-t="${t}">${icon("play")}<span><b>${esc(label)}</b><small>${esc(lib(id)[1])} · from ${hms(t)}</small></span></a>`;
  function ocLesson(l) {
    const cards = (l.cards || []).map((q) => BUILT_CARDS.find((c) => c.q === q)).filter(Boolean);
    const see = (l.c || []).filter((c) => CONCEPTS[c]).map((c) => `<a class="chip" href="#/depth/${esc(c)}">${icon("layers")} ${esc(conceptName(c))}</a>`)
      .concat((l.dq || []).filter((id) => DQ_BY[id]).map((id) => `<a class="chip" href="#/design/${esc(id)}">${icon("building")} Design: ${esc(DQ_BY[id].app || DQ_BY[id].t)}</a>`));
    return `<details class="oc-lesson${ocDone(l) ? " done" : ""}" id="oc-${esc(l.id)}" data-st="oc:${esc(l.id)}">
      <summary><span class="oc-n" aria-hidden="true">${ocNum(l)}</span><span class="oc-t">${esc(l.t)}</span><span class="tag now oc-done">Done</span>${icon("chevD", "topic-chev")}</summary>
      <div class="oc-b">
        ${MD.render(l.learn)}
        ${l.code ? `<h3>Key calls</h3>${MD.render("```python\n" + l.code + "\n```")}` : ""}
        <h3>Watch</h3>
        ${(l.v || []).length ? videoRows(l.v) : ""}
        ${(l.at || []).length ? `<p class="small muted oc-chl">Jump to the chapter: it plays here, from that minute.</p><div class="oc-chs">${l.at.map(chapterLink).join("")}</div>` : ""}
        ${l.fcc ? `<p class="small">In the freeCodeCamp course: ${esc(l.fcc)}.</p>` : ""}
        <h3>Do it</h3>${MD.render(l.ex)}
        ${(l.trap || []).length ? `<h3>Traps</h3><ul>${l.trap.map((t) => `<li>${inl(t)}</li>`).join("")}</ul>` : ""}
        ${(l.docs || []).length ? `<h3>Official docs</h3><ul>${l.docs.map(([t, u]) => `<li>${ext(u, esc(t))}</li>`).join("")}</ul>` : ""}
        ${see.length ? `<h3>Where it connects</h3><div class="topic-chips">${see.join("")}</div>` : ""}
        ${cards.length ? `<h3>Flashcards</h3><p class="small muted">They join your deck with ${wkLabel(String(cards[0].w))}. Read them once now; spaced repetition brings them back.</p>${cards.map((c) => fbCard(c, { deck: false })).join("")}` : ""}
        <div class="btn-row">${askBtn("Explain this lesson", `Teach me "${l.t}" (OpenCV course, lesson ${ocNum(l)}): the idea, the key cv2 calls and their arguments, and the traps. Then give me one small exercise.`, "explain")}
          ${askBtn("Review my code", `Here is my code for the OpenCV exercise "${l.t}". Check it for bugs (BGR vs RGB, (x, y) vs (row, column), dtypes, missing None checks) and suggest improvements:\n\n`, "review")}
          ${askBtn("Quiz me", `Quiz me on the OpenCV lesson "${l.t}", one question at a time.`, "quiz")}</div>
        ${chk("oc:" + l.id, "<strong>Done: the exercise works, and I wrote it without the video</strong>")}
      </div></details>`;
  }
  // The week page's panel: the part of the course that fits this week (optional).
  function ocWeekPanel(k) {
    return OC.parts.filter((p) => p.wk === k).map((p) => {
      const ls = OC.lessons.filter((l) => l.part === p.n), d = ls.filter(ocDone).length;
      return `<section class="panel oc-week"><div class="panel-h"><h2>Side course: OpenCV, part ${p.n}</h2><a href="#/opencv">All ${OC.lessons.length} lessons ${icon("chevR")}</a></div>
        <p><span class="tag opt">Optional</span> <b>${esc(p.t)}</b>, ${d} of ${ls.length} done. ${inl(p.why)}</p>
        <ol class="oc-wl" start="${ocNum(ls[0])}">${ls.map((l) => `<li class="${ocDone(l) ? "done" : ""}" data-st="oc:${esc(l.id)}"><a class="oc-wa" href="#/opencv/${esc(l.id)}">${esc(l.t)}</a></li>`).join("")}</ol></section>`;
    }).join("");
  }
  pages.opencv = function () {
    const L = OC.lessons, nDone = L.filter(ocDone).length, vids = ocVideos();
    const watched = vids.filter((id) => Store.isChecked("y:" + id)).length;
    const next = L.find((l) => !ocDone(l)) || L[0];
    const wks = OC.parts.map((p) => `Part ${p.n} with ${wkLabel(p.wk)}`).join(", ");
    setContext("OpenCV (cv2) course", `A side course of ${L.length} lessons (${wks}). Done: ${nDone} of ${L.length}.\n` + OC.parts.map((p) => `Part ${p.n}: ${p.t}\n` + L.filter((l) => l.part === p.n).map((l) => `- ${ocNum(l)}. ${l.t}${ocDone(l) ? " (done)" : ""}`).join("\n")).join("\n"));
    return `<section class="page-head"><div class="eyebrow">Library · side course</div><h1>OpenCV (cv2) course</h1>
        <p class="lead">${L.length} lessons, from "an image is a NumPy array" to calibrated cameras and real-time pipelines. Each one has the key cv2 calls, videos that play here (chapter links jump to the exact minute), an exercise, the traps and flashcards. Optional, and mapped to the plan: ${wks}.</p>
        <div class="ov-actions"><a class="btn primary" href="#/opencv/${esc(next.id)}">${icon("play")} ${nDone === L.length ? "Review" : nDone ? "Continue" : "Start"}: ${esc(next.t)}</a>
          <div class="ov-prog">${progressBar(Math.round((100 * nDone) / Math.max(1, L.length)))}<span>${nDone} of ${L.length} lessons · ${watched} of ${vids.length} videos watched</span></div></div></section>
      <section class="panel"><h2>How to take it</h2><ol class="oc-how">
        <li><b>Pick one full course as your spine</b> (below). The 3-hour course is the default; you don't watch it start to finish, because each lesson links the chapter it needs.</li>
        <li><b>For each lesson:</b> read the summary, watch with an editor open and type along, then do the exercise from a blank file without the video.</li>
        <li><b>Tick Done</b> only when the exercise works. Stuck for 20 minutes? Ask the tutor (Explain this lesson) or paste your code (Review my code).</li>
        <li><b>Keep it in your weeks:</b> the week pages of ${OC.parts.map((p) => `<a href="${learnHref(p.wk)}">${wkLabel(p.wk)}</a>`).join(", ")} show their part. It's optional: when you're behind, the plan's core work comes first.</li>
        <li><b>Finish with the capstone</b> (lesson ${L.length}) and put it on GitHub.</li></ol></section>
      <section class="panel"><h2>Set up</h2>${MD.render(OC_SETUP)}</section>
      <section class="panel"><h2>The full courses</h2><p class="small muted">Pick one as your spine; use the others for a second explanation. All of them play here.</p>
        <div class="oc-spine">${OC.spine.map((s) => `<div class="oc-sp">${vchip(s.id)}<p class="small">${inl(s.best)}</p></div>`).join("")}</div></section>
      ${OC.parts.map((p) => { const ls = L.filter((l) => l.part === p.n), d = ls.filter(ocDone).length;
        return `<section class="oc-part" id="oc-p${p.n}"><div class="panel-h"><h2>Part ${p.n} · ${esc(p.t)} <span class="muted small">${d} of ${ls.length} done</span></h2><a href="${learnHref(p.wk)}">${wkLabel(p.wk)} ${icon("chevR")}</a></div>
          <p>${inl(p.why)}</p>${ls.map(ocLesson).join("")}</section>`; }).join("")}`;
  };

  /* ------------------------------------------------------------ GenAI engineer course (genai.js)
   * #/genai is the course home (units, weeks, progress); #/genai/<n> is a week; #/genai/designs lists the system
   * designs and #/genai/designs/<id> opens one. Ticks: gc:w<n>:b:<i> (build), gc:w<n>:q:<i> (self-check) and y:<id>
   * (videos, shared with the rest of the site). Its flashcards join the deck "GenAI course", not the research weeks. */
  const G = P.genai || { title: "", sub: "", deck: "GenAI course", units: [], weeks: [], designs: [] };
  const GW = (G.weeks || []).slice().sort((a, b) => a.n - b.n);
  const GD = G.designs || [];
  const gWeek = (n) => GW.find((w) => w.n === +n);
  const gDesign = (id) => GD.find((d) => d.id === id);
  const gUnit = (u) => (G.units || []).find((x) => x.n === u) || { t: "", why: "" };
  const gVideos = () => Array.from(new Set(GW.flatMap((w) => w.v.map(([id]) => id))));
  function gProg(w) {
    const items = w.build.done.map((_, i) => "gc:w" + w.n + ":b:" + i)
      .concat(w.q.map((_, i) => "gc:w" + w.n + ":q:" + i), w.v.map(([id]) => "y:" + id));
    const done = items.filter((id) => Store.isChecked(id)).length;
    return { done, total: items.length, p: pct(done, items.length) };
  }
  const gQDone = (w, i) => Store.isChecked("gc:w" + w.n + ":q:" + i);
  const gNext = () => GW.find((w) => { const p = gProg(w); return p.done < p.total; }) || GW[0];
  // Ticks on a week page update its progress line and bar in place (the page itself is not re-rendered).
  function gcRefresh() {
    const el = document.querySelector(".gc-prog");
    const w = el && gWeek(el.dataset.week);
    if (!w) return;
    const p = gProg(w);
    el.textContent = `${p.done} of ${p.total} items done (videos, build and self-check)`;
    const bar = el.parentElement.querySelector(".pbar");
    if (bar) { bar.setAttribute("aria-valuenow", String(p.p)); bar.firstElementChild.style.width = p.p + "%"; }
  }
  function gSummary() {
    const pr = GW.map(gProg);
    return { weeks: pr.filter((p) => p.total && p.done === p.total).length, done: pr.reduce((s, p) => s + p.done, 0), total: pr.reduce((s, p) => s + p.total, 0) };
  }

  function genaiHome() {
    const next = gNext(), g = gSummary(), t = todayStr();
    const due = GENAI_CARDS.filter((c) => { const s = Store.card(c.id); return !s || s.due <= t; }).length;
    setContext("GenAI engineer course", `${G.title}. ${g.weeks} of ${GW.length} weeks complete.\n` + GW.map((w) => { const p = gProg(w); return `Week ${w.n}: ${w.t} (${p.done} of ${p.total} items done)`; }).join("\n"));
    const units = (G.units || []).map((u) => `<section class="panel gc-unit"><div class="panel-h"><h2>Unit ${u.n}: ${esc(u.t)}</h2></div>
        <p class="small muted">${inl(u.why)}</p>
        <ol class="gc-wl">${GW.filter((w) => w.u === u.n).map((w) => { const p = gProg(w); return `<li class="gc-wk${p.total && p.done === p.total ? " done" : ""}">
          <a class="gc-wa" href="#/genai/${w.n}"><span class="gc-wn">Week ${w.n}</span><span class="gc-wt">${esc(w.t)}</span></a>
          <span class="gc-wp">${progressBar(p.p)}<small>${p.done} of ${p.total} items</small></span></li>`; }).join("")}</ol></section>`).join("");
    return `<section class="page-head"><div class="eyebrow">Courses</div><h1>${esc(G.title)}</h1>
        <p class="lead">${esc(G.sub)}</p>
        <div class="ov-actions"><a class="btn primary" href="#/genai/${next.n}">${icon("play")} ${g.done ? "Continue" : "Start"}: week ${next.n}, ${esc(next.t)}</a>
          <div class="ov-prog">${progressBar(pct(g.done, g.total))}<span>${g.done} of ${g.total} items done · ${g.weeks} of ${GW.length} weeks complete</span></div>
          <a class="btn ghost" href="#/flashcards/${encodeURIComponent(G.deck || "GenAI course")}">${icon("cards")} Review the GenAI cards${due ? ` (${due} due)` : ""}</a></div></section>
      <section class="panel"><h2>How to take it</h2><ol class="oc-how">
        <li><b>One week at a time, about five hours.</b> The course is not dated: there is no calendar and no deadline, so go at your own pace.</li>
        <li><b>Learn, then watch.</b> Read the week's summary, then watch the videos with an editor open. Videos play here and tick off as you watch.</li>
        <li><b>Build before you check.</b> Do the build task from a blank file, then tick its items.</li>
        <li><b>Check yourself out loud.</b> Answer each question aloud before you open its answer, then tick it.</li>
        <li><b>Use the designs.</b> The <a href="#/genai/designs">system designs</a> are full answers to interview questions. Each one lists the weeks it connects to.</li></ol></section>
      ${units}
      <section class="panel"><h2>System designs</h2><p class="small muted">Five full answers in one ten-section template. Read one, then write your own in 40 minutes.</p>
        <div class="gc-dgrid">${GD.map((d) => `<a class="gc-dc" href="#/genai/designs/${esc(d.id)}"><b>${esc(d.t)}</b><span class="small">${inl(d.why)}</span></a>`).join("")}</div></section>`;
  }

  function genaiWeek(w) {
    const p = gProg(w), u = gUnit(w.u), i = GW.indexOf(w), prev = GW[i - 1], nxt = GW[i + 1];
    setContext(`GenAI course, week ${w.n}: ${w.t}`, `${w.goal}\n\n${w.learn}\n\nBuild: ${w.build.t}. ${w.build.spec}\n\nSelf-check:\n` + w.q.map(([q, a]) => `- ${q}\n  ${a}`).join("\n"));
    const vids = w.v.map(([id, why]) => {
      const L = lib(id), on = Store.isChecked("y:" + id);
      return `<li class="gc-v${on ? " done" : ""}" data-st="y:${esc(id)}">
        <input type="checkbox" data-check="y:${esc(id)}" aria-label="Watched: ${esc(L[0])}"${on ? " checked" : ""}>
        <div class="gc-vb"><a class="gc-vt" href="${ytUrl(id)}" data-play="${esc(id)}">${icon("play")} <span>${esc(L[0])}</span></a>
          <span class="small muted">${esc(L[1])}</span><p class="small">${esc(why)}</p></div></li>`;
    }).join("");
    const build = w.build.done.map((t, j) => `<li data-st="gc:w${w.n}:b:${j}">${chk("gc:w" + w.n + ":b:" + j, esc(t))}</li>`).join("");
    const qs = w.q.map(([q, a], j) => `<details class="gc-q${gQDone(w, j) ? " done" : ""}" data-st="gc:w${w.n}:q:${j}">
        <summary>${inl(q)}</summary><div class="sol-body">${MD.render(a)}</div></details>
        ${chk("gc:w" + w.n + ":q:" + j, "I answered it out loud before I opened the answer")}`).join("");
    const cards = GENAI_CARDS.filter((c) => c.gw === w.n).map((c) => fbCard(c, { deck: false })).join("");
    const designs = (w.designs || []).map((id) => gDesign(id)).filter(Boolean)
      .map((d) => `<a class="chip" href="#/genai/designs/${esc(d.id)}">${icon("building")} ${esc(d.t)}</a>`).join("");
    return `<section class="page-head"><div class="eyebrow">GenAI engineer course · unit ${w.u}: ${esc(u.t)}</div>
        <h1>Week ${w.n}: ${esc(w.t)}</h1>
        <p class="lead">${esc(w.goal)}</p>
        <div class="ov-actions"><div class="ov-prog">${progressBar(p.p)}<span class="gc-prog" data-week="${w.n}">${p.done} of ${p.total} items done (videos, build and self-check)</span></div>
          <a class="btn ghost sm" href="#/genai">${icon("chevL")} All weeks</a></div></section>
      <section class="panel"><h2>Learn</h2>${MD.render(w.learn)}${w.code ? `<h3>Code</h3>${MD.render("```python\n" + w.code + "\n```")}` : ""}</section>
      <section class="panel"><h2>Watch</h2><ol class="gc-vids">${vids}</ol></section>
      ${w.read.length ? `<section class="panel"><h2>Read</h2><ul>${w.read.map(([l, url, why]) => `<li>${ext(url, esc(l))}<span class="small muted"> · ${esc(why)}</span></li>`).join("")}</ul></section>` : ""}
      <section class="panel"><h2>Build</h2><p><b>${esc(w.build.t)}.</b> ${esc(w.build.spec)}</p><ul class="gc-build">${build}</ul></section>
      <section class="panel"><h2>Check yourself</h2><p class="small muted">Answer each question out loud, then open the answer and tick it.</p>${qs}</section>
      <section class="panel"><h2>Flashcards</h2><p class="small muted">Three cards for this week. They join the deck “${esc(G.deck || "GenAI course")}”, scheduled like the rest.</p>${cards}
        <div class="btn-row"><a class="btn ghost sm" href="#/flashcards/${encodeURIComponent(G.deck || "GenAI course")}">${icon("cards")} Review the GenAI deck</a></div></section>
      ${designs ? `<section class="panel"><h2>System designs this week connects to</h2><div class="topic-chips">${designs}</div></section>` : ""}
      <div class="btn-row">${askBtn("Explain this week", `Teach me week ${w.n} of the GenAI engineer course: "${w.t}". Goal: ${w.goal} Explain the idea, then give one small example.`, "explain")}
        ${askBtn("Quiz me", `Quiz me on week ${w.n} of the GenAI engineer course ("${w.t}"), one question at a time.`, "quiz")}</div>
      <nav class="gc-pn" aria-label="Weeks">${prev ? `<a class="btn ghost" href="#/genai/${prev.n}">${icon("chevL")} Week ${prev.n}</a>` : "<span></span>"}${nxt ? `<a class="btn ghost" href="#/genai/${nxt.n}">Week ${nxt.n} ${icon("chevR")}</a>` : ""}</nav>`;
  }

  function genaiDesigns() {
    setContext("GenAI system designs", GD.map((d) => d.t + ": " + d.why).join("\n"));
    return `<section class="page-head"><div class="eyebrow">GenAI engineer course</div><h1>System designs</h1>
        <p class="lead">Five full answers to GenAI design questions, each in the same ten sections: requirements, scale (assumed), architecture, data and retrieval, model and tools, serving and cost, evaluation, safety and permissions, failure modes, and trade-offs with follow-ups. Read one, then write your own in 40 minutes.</p>
        <div class="btn-row"><a class="btn ghost" href="#/genai">${icon("chevL")} The course</a></div></section>
      <div class="gc-dgrid">${GD.map((d) => `<a class="gc-dc" href="#/genai/designs/${esc(d.id)}"><b>${esc(d.t)}</b><span class="small">${inl(d.why)}</span><span class="small muted">Weeks ${d.wk.join(", ")}</span></a>`).join("")}</div>`;
  }

  function genaiDesign(id) {
    const d = gDesign(id);
    if (!d) return notFound();
    setContext("GenAI system design: " + d.t, d.s.map(([h, t]) => h + ": " + t).join("\n"));
    return `<section class="page-head"><div class="eyebrow"><a href="#/genai/designs">System designs</a> · GenAI engineer course</div>
        <h1>${esc(d.t)}</h1><p class="lead">${inl(d.why)}</p>
        <div class="btn-row">${askBtn("Mock interview on this", `Run a mock interview on the GenAI design question "${d.t}". Ask me for the requirements first, then the scale. Judge my answer on the ten sections, and at the end score it out of 5 and say what I missed.`, "interviewer", "primary")}</div></section>
      ${d.s.map(([h, t]) => `<section class="panel gc-ds"><h2>${esc(h)}</h2>${MD.render(t)}</section>`).join("")}
      <section class="panel"><h2>Weeks that teach it</h2><div class="topic-chips">${d.wk.map((n) => gWeek(n) ? `<a class="chip" href="#/genai/${n}">Week ${n}: ${esc(gWeek(n).t)}</a>` : "").join("")}</div></section>`;
  }

  pages.genai = function (arg) {
    const a = arg || "";
    if (a === "designs") return genaiDesigns();
    if (/^designs\/[\w-]+$/.test(a)) return genaiDesign(a.slice(8));
    if (/^\d+$/.test(a)) return gWeek(a) ? genaiWeek(gWeek(a)) : notFound();
    if (a) return notFound();
    return genaiHome();
  };

  function notFound() { setContext("Not found", ""); return `<section class="page-head"><h1>Not found</h1><p class="lead">Nothing lives at <code>${esc(location.hash || "#/")}</code>. It may have moved: search for it, or start from the home page.</p><div class="btn-row"><button class="btn primary" data-search>${icon("search")} Search the plan</button><a class="btn ghost" href="#/">Back to home</a></div></section>`; }

  /* ------------------------------------------------------------ video pop-up */
  function openVideo(id, start) {
    const L = lib(id), where = VW[id] && VW[id][0];
    const m = $("#vmodal");
    m.innerHTML = `<div class="vm-back" data-vm-close></div>
      <div class="vm-box" role="dialog" aria-modal="true" aria-label="${esc(L[0])}">
        <div class="vm-head"><div><div class="vm-title">${esc(L[0])}</div><div class="vm-sub">${esc(L[1])}${L[2] ? " · " + dur(L[2]) : ""}</div></div><button class="icon-btn" data-vm-close aria-label="Close">${icon("x")}</button></div>
        ${player(id, true, start)}
        <div class="vm-foot">${watchBtn(id)}<span class="grow"></span>${where ? `<a class="btn ghost" href="${learnHref(where.key, "v/" + id)}">${icon("list")} Open in the course</a>` : ""}<a class="btn ghost" href="${ytUrl(id)}${start > 0 ? "&t=" + Math.floor(start) + "s" : ""}" target="_blank" rel="noopener">${icon("ext")} YouTube</a></div>
      </div>`;
    m.hidden = false;
    document.body.classList.add("modal-open");
    const c = $(".vm-head .icon-btn", m); if (c) c.focus();
  }
  function closeVideo() {
    const m = $("#vmodal");
    if (!m || m.hidden) return;
    m.hidden = true; m.innerHTML = "";
    document.body.classList.remove("modal-open");
  }

  // After a check changes: update every view of it in place (no re-render, so a playing video keeps playing).
  function syncCheck(id) {
    const on = Store.isChecked(id);
    $$(`[data-check="${CSS.escape(id)}"]`).forEach((i) => { i.checked = on; });
    $$(`[data-st="${CSS.escape(id)}"]`).forEach((e) => e.classList.toggle("done", on));
    if (id.startsWith("y:")) $$(`[data-watch="${CSS.escape(id.slice(2))}"]`).forEach((b) => { b.classList.toggle("ok", on); b.classList.toggle("ghost", !on); $("span", b).textContent = on ? "Watched" : "Mark as watched"; });
    refreshOutline();
    gcRefresh(); // the GenAI week's progress line updates as you tick
    refreshSide();
  }

  /* ------------------------------------------------------------ app shell
   * A top bar (menu button, brand, search, theme), a side menu with every destination (always shown on
   * wide screens, a drawer otherwise), a tab bar on phones and a lesson bar (outline, previous, next) on
   * phone lesson pages. The search (Ctrl+K, ⌘K or /) finds weeks, videos, projects, topics and more. */
  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent || "");
  const secTitle = (id) => { const s = P.sections.find((x) => x.id === id); return s ? s.title.replace(/^\d+ · /, "") : id; };
  // [nav id, link, label, icon, description]
  const PRACTICE = [
    ["dsa", "#/dsa", "DSA", "puzzle", "LeetCode patterns, week by week"],
    ["assignments", "#/assignments", "Assignments", "code", "All " + P.assignments.length + ", with starter kits"],
    ["drills", "#/drills", "Drills", "clock", "ML coding, practical rounds, system design"],
    ["flashcards", "#/flashcards", "Flashcards", "cards", "Spaced repetition"],
    ["topics", "#/topics", "Topic map", "map", "Every interview topic and where it's taught"],
    ...(NOTES.length ? [["notes", "#/notes", "My notes", "doc", "Your Notion notes, by topic, with their flashcards"]] : []),
    ["companies", "#/companies", "Company loops", "building", "What each lab's interview tests"],
    ["tier1", "#/tier1", "Tier-1 companies", "briefcase", T1.length + " companies: DSA, ML drills, design, flashcards"],
    ["design", "#/design", "System design Q&A", "layers", "ML and software design by company domain, plus full app designs"],
    ["flashback", "#/flashback", "Weekly flashback", "cal", "Everything a week taught, on one page"],
  ];
  const NAV = [
    { items: [["home", "#/", "Today", "home"], ["course", "#/course", "Course", "book"], ["projects", "#/projects", "Projects", "tool"], ["skills", "#/skills", "Skills", "target"]] },
    { h: "The plan", items: [["guide", "#/guide", "How to use this site", "compass", "Start here: the weekly loop and what every page is for"], ["plan", "#/plan", "The plan, part by part", "list", "The plan's documents in reading order, with what each is for"]] },
    { h: "Courses", items: [["genai", "#/genai", "GenAI engineer course", "spark", "RAG, agents, evals and system design: 12 weeks, separate from the research plan"], ["opencv", "#/opencv", "OpenCV (cv2) course", "grid", "Side course: 16 lessons with videos, images to real-time pipelines"]] },
    { h: "Practice", items: PRACTICE },
    { h: "Library", items: [["library", "#/library", "Video library", "video", "Every video, searchable"], ["depth", "#/depth", "Depth library", "layers", "Extra videos by concept: Fix and Deepen"]] },
    { h: "Career", items: [["s/interview", "#/s/interview", secTitle("interview"), "mic"], ["applications", "#/applications", "Applications", "briefcase"], ["flagship", "#/flagship", "Flagship and spike", "star"], ["s/masters", "#/s/masters", secTitle("masters"), "cap"]] },
    { h: "Track", items: [["report", "#/report", "Weekly report", "cal"], ["scorecard", "#/scorecard", "Scorecard", "chart"], ["journal", "#/journal", "Learning journal", "pen", "What you learned: a line a day, a write-up a week"], ["night", "#/night", "Night journal", "moon", "A calm, private page for the end of the day"], ["nonai", "#/nonai", "Non-AI learning", "globe"]] },
  ];
  const brand = () => `<a class="brand" href="#/"><span class="logo" aria-hidden="true">${icon("play")}</span><span class="brand-t">RE Plan <span>${P.meta.start.slice(0, 4)}–${LAST.end.slice(2, 4)}</span></span></a>`;

  function topbar() {
    const dark = document.documentElement.dataset.theme === "dark";
    return `<div class="tb-in">
      <button class="tb-menu" data-menu aria-controls="sidenav" aria-expanded="false">${icon("menu")}<span>Menu</span></button>
      ${brand()}
      <button class="tb-search" data-search aria-haspopup="dialog" aria-keyshortcuts="${isMac ? "Meta+K" : "Control+K"} /">${icon("search")}<span class="tb-sl">Search weeks, videos, topics…</span><span class="tb-ss">Search</span><kbd>${isMac ? "⌘" : "Ctrl"} K</kbd></button>
      <span class="grow"></span>
      <button class="icon-btn tb-cards" data-qreview aria-label="Quick flashcard review" title="Flashcards: quick review from any page">${icon("cards")}<span class="tb-badge" data-fc-badge hidden></span></button>
      <button class="icon-btn" data-theme-toggle aria-label="Switch to ${dark ? "light" : "dark"} mode" title="Light / dark">${icon(dark ? "sun" : "moon")}</button>
    </div>`;
  }

  function sidebar() {
    const li = ([id, href, label, ic]) => `<li><a class="sn-a" href="${href}" data-nav="${id}">${ic ? icon(ic) : ""}<span class="sn-l">${esc(label)}</span>${id === "flashcards" ? '<span class="sn-badge" data-fc-badge hidden></span>' : ""}</a></li>`;
    return `<div class="sn-head">${brand()}<button class="icon-btn" data-menu-close aria-label="Close menu">${icon("x")}</button></div>
      <div class="sn-scroll">
        <section class="sn-week" id="sn-week" aria-label="This week"></section>
        <nav class="sn-nav" aria-label="Main">${NAV.map((g, i) => {
          const ul = `<ul class="sn-list"${g.h ? ` aria-labelledby="sn-g${i}"` : ""}>${g.items.map(li).join("")}</ul>`;
          if (g.fold) return `<details class="sn-fold" id="sn-plan"><summary class="sn-h" id="sn-g${i}"><span>${esc(g.h)}</span>${icon("chevD")}</summary>${ul}</details>`;
          return (g.h ? `<div class="sn-h" id="sn-g${i}">${esc(g.h)}</div>` : "") + ul;
        }).join("")}</nav>
      </div>
      <div class="sn-foot"><ul class="sn-list">${li(["settings", "#/settings", "Settings", "sliders"])}</ul></div>`;
  }
  // The side menu's week card and flashcard count follow your progress.
  function refreshSide() {
    const box = $("#sn-week");
    if (box) {
      const k = currentKey(), w = W[k], wp = weekProg(k), it = resumeItem(k);
      box.innerHTML = `<div class="sn-wk-l">${k === "0" ? "Setup week" : `Week ${w.n} of ${NWEEKS}`}</div>
        <a class="sn-wk-t" href="${learnHref(k)}">${esc(w.title)}</a>
        <div class="sn-wk-p"><div class="pbar" aria-hidden="true"><div style="width:${wp.p}%"></div></div><span>${wp.done} of ${wp.total} done</span></div>
        <a class="btn sm sn-wk-go" href="${learnHref(k, it.slug)}" aria-label="Continue: ${esc(itemLabel(it))}">${icon(it.t === "video" ? "play" : "chevR")} Continue</a>`;
    }
    const dc = dueCards(), n = dc.due.length + dc.fresh.length;
    $$("[data-fc-badge]").forEach((b) => { b.hidden = !n; b.innerHTML = `${n}<span class="sr-only"> ${n === 1 ? "card" : "cards"} to review</span>`; });
    // the top-bar button is named by aria-label, so the count it shows must be in that name too (WCAG 2.5.3, label in name)
    $$(".tb-cards").forEach((b) => b.setAttribute("aria-label", n ? `Quick flashcard review: ${n} ${n === 1 ? "card" : "cards"} to review` : "Quick flashcard review"));
  }

  function tabbar() {
    return [["home", "#/", "Today", "home"], ["course", "#/course", "Course", "book"], ["projects", "#/projects", "Projects", "tool"], ["practice", "#/practice", "Practice", "grid"]]
      .map(([id, href, label, ic]) => `<a href="${href}" data-tabnav="${id}">${icon(ic)}<span>${label}</span></a>`).join("")
      + `<button data-menu aria-controls="sidenav" aria-expanded="false">${icon("menu")}<span>Menu</span></button>`;
  }

  function lessonBar() {
    const l = (x, dir) => x
      ? `<a class="lb-${dir}" href="${learnHref(x.k, x.it.slug)}" aria-label="${dir === "prev" ? "Previous" : "Next"}: ${esc(itemLabel(x.it))}">${dir === "prev" ? icon("chevL") + "<span>Previous</span>" : "<span>Next</span>" + icon("chevR")}</a>`
      : `<span class="lb-${dir} lb-none"></span>`;
    return `<button class="lb-ol" data-ol-toggle aria-controls="outline" aria-expanded="false">${icon("list")}<span>Outline</span></button>${l(lessonNav.prev, "prev")}${l(lessonNav.next, "next")}`;
  }

  // Which menu item, and which phone tab, the page belongs to.
  function navState(p, arg) {
    const id = p === "" ? "home" : ["course", "unit", "learn"].includes(p) ? "course" : p === "project" ? "projects" : p === "assignment" ? "assignments" : p === "company" ? "tier1" : p === "s" ? (PLAN_PATH.some((x) => x[0] === arg) ? "plan" : "s/" + arg) : p;
    const tab = ["home", "course", "projects"].includes(id) ? id : id === "practice" || PRACTICE.some((x) => x[0] === id) ? "practice" : "";
    $$("[data-nav]").forEach((a) => { if (a.dataset.nav === id) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    $$("[data-tabnav]").forEach((a) => { if (a.dataset.tabnav === tab) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); }); // not data-tab: the starter kits use that for their file tabs
    const fold = $("#sn-plan");
    if (fold && $$("[data-nav]", fold).some((a) => a.dataset.nav === id)) fold.open = true;
  }

  /* the side menu as a drawer (narrow screens, and lesson pages below 1600px) */
  let menuFrom = null;
  const BEHIND_MENU = ["#top", "#main", "#tabbar", "#lessonbar", "#chat-fab", ".popstack", ".skip"];
  function openMenu(from) {
    const sn = $("#sidenav");
    if (getComputedStyle(sn).position !== "fixed") { const a = $("[aria-current]", sn) || $(".sn-a", sn); if (a) a.focus(); return; }
    menuFrom = from || document.activeElement;
    document.body.classList.add("nav-open");
    $$("[data-menu]").forEach((b) => b.setAttribute("aria-expanded", "true"));
    BEHIND_MENU.forEach((s) => { const el = $(s); if (el) el.inert = true; });
    $("[data-menu-close]", sn).focus();
  }
  function closeMenu(restore) {
    if (!document.body.classList.contains("nav-open")) return;
    document.body.classList.remove("nav-open");
    $$("[data-menu]").forEach((b) => b.setAttribute("aria-expanded", "false"));
    BEHIND_MENU.forEach((s) => { const el = $(s); if (el) el.inert = false; });
    if (restore && menuFrom && menuFrom.isConnected) menuFrom.focus();
    menuFrom = null;
  }

  /* the course outline as a panel (below 980px) */
  let olFrom = null;
  function toggleOutline(force) {
    const open = force !== undefined ? force : !document.body.classList.contains("ol-open");
    document.body.classList.toggle("ol-open", open);
    $$("[data-ol-toggle][aria-controls]").forEach((b) => b.setAttribute("aria-expanded", String(open)));
    const ol = $("#outline");
    if (!ol || getComputedStyle(ol).position !== "fixed") return;
    if (open) { olFrom = document.activeElement; const c = $(".ol-item.cur", ol) || $(".ol-close", ol); if (c) c.focus(); }
    else { if (olFrom && olFrom.isConnected) olFrom.focus(); olFrom = null; }
  }

  /* ---- your Notion notes, grouped, with the topics they cover and the cards that test them */
  pages.notes = function () {
    const groups = [];
    NOTES.forEach((n) => { let g = groups.find((x) => x.g === n.g); if (!g) groups.push((g = { g: n.g, items: [] })); g.items.push(n); });
    const cards = allCards(), cardsOf = (n) => cards.filter((c) => cardNotes(c).includes(n));
    const linked = cards.filter((c) => cardNotes(c).length).length;
    const topicOf = (id) => TOPICS.find((t) => t.id === id);
    setContext("My notes", NOTES.map((n) => `${n.t} (${n.g}): ${n.topics.map((id) => (topicOf(id) || {}).t || id).join(", ")}`).join("\n"));
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>My notes</h1>
        <p class="lead">${NOTES.length} of your Notion study notes, each mapped to the interview topics it covers and to the flashcards that test it. ${plural(linked, "card")} come from or link to these notes.</p>
        <p class="small muted">Titles open the note in Notion, in a new tab; only people you shared the page with can read it. The topic map lists each note under its topics.</p>
        <div class="btn-row"><a class="btn primary" href="#/flashcards/${encodeURIComponent(NOTE_DECK)}">${icon("cards")} Review cards from my notes</a><a class="btn ghost" href="#/topics">${icon("map")} Topic map</a></div></section>
      ${groups.map((g) => `<section class="panel"><h2>${esc(g.g)} <span class="muted small">${g.items.length}</span></h2><ul class="notes">${g.items.map((n) => {
        const cs = cardsOf(n);
        return `<li class="note-i" id="n-${esc(n.id)}"><div class="note-t">${icon("doc")}${noteLink(n)}</div>
          <div class="topic-chips">${n.topics.map(topicOf).filter(Boolean).map((t) => `<a class="chip sm" href="#/topics/${t.id}">${esc(t.t)}</a>`).join("")}</div>
          ${cs.length ? `<details class="note-cards"><summary>${plural(cs.length, "flashcard")}, with answers</summary><div class="note-cl">${cs.map((c) => fbCard(c, { notes: false, week: true })).join("")}</div></details>` : ""}</li>`;
      }).join("")}</ul></section>`).join("")}`;
  };

  /* ---- practice hub (the phone tab bar's Practice tab) */
  pages.practice = function () {
    const dc = dueCards(), due = dc.due.length + dc.fresh.length;
    setContext("Practice", PRACTICE.map((x) => x[2] + ": " + x[4]).join("\n"));
    return `<section class="page-head"><h1>Practice</h1></section>
      <ul class="hub">${PRACTICE.map(([id, href, label, ic, d]) => `<li><a class="hub-a" href="${href}"><span class="hub-ic">${icon(ic)}</span><span class="hub-b"><b>${esc(label)}</b><span>${esc(d)}</span></span>${id === "flashcards" && due ? `<span class="sn-badge">${due}<span class="sr-only"> due</span></span>` : ""}${icon("chevR", "hub-go")}</a></li>`).join("")}</ul>`;
  };

  /* ------------------------------------------------------------ search: Ctrl+K, ⌘K or / */
  const norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  const KIND_IC = { Continue: "play", Page: "grid", Plan: "doc", Unit: "book", Week: "cal", Math: "sigma", "Weekly project": "tool", Project: "tool", Assignment: "code", Video: "play", Reading: "book", Skill: "target", Topic: "map", Company: "building", "Concept area": "layers", Concept: "layers", Drill: "clock", Flashcards: "cards", DSA: "puzzle", Note: "doc", Design: "layers", Flashback: "cal" };
  let IDX = null;
  function searchIndex() {
    if (IDX) return IDX;
    const X = [], pagesSeen = new Set();
    const add = (k, t, s, h, w, more, play) => X.push({ k, t, s: s || "", h, w, play, tn: norm(t), q: norm([t, s, more].join(" ")) });
    const page = (k, t, s, h, w) => { if (pagesSeen.has(h)) return; pagesSeen.add(h); add(k, t, s, h, w); };
    NAV.forEach((g) => { if (!g.fold) g.items.forEach(([, href, label, , d]) => page("Page", label, d || g.h || "", href, 30)); });
    page("Page", "Practice", PRACTICE.map((x) => x[2]).join(" · "), "#/practice", 30);
    page("Page", "Settings", "Backup, start date, breaks and reminders, appearance, AI Tutor", "#/settings", 30);
    P.sections.forEach((s) => page("Plan", s.title, "The plan", "#/s/" + s.id, 18));
    add("Week", "Setup week", P.setup.dates + " · optional", learnHref("0"), 22, "w0");
    UNITS.forEach((u) => add("Unit", `Unit ${u.n}: ${u.theme}`, `${unitSpan(u.n)} · ${u.dates}`, "#/unit/" + u.n, 20, u.name));
    WEEKS.forEach((k) => {
      if (k === "0") return;
      const w = W[k];
      add("Week", `Week ${w.n}: ${w.title}`, `${w.dates} · Unit ${w.u}`, learnHref(k), 25, `w${w.n} wk${w.n}`);
      if (w.math) add("Math", w.math.t, `Week ${w.n} · math first`, learnHref(k, "math"), 9);
      if (WPJ[k]) add("Weekly project", WPJ[k].t, `Week ${w.n}`, learnHref(k, "project"), 14);
      readings(k).forEach((r) => add("Reading", r.t, `Week ${w.n}`, learnHref(k, "read"), 3, r.n));
    });
    P.projects.forEach((p) => add("Project", p.title, weeksLabel(p.weeks), "#/project/" + p.id, 15));
    P.assignments.forEach((a) => add("Assignment", a.title, wkLabel(asgWeekKey(a)), "#/assignment/" + a.id, 12));
    SKILLS.forEach((s) => add("Skill", s.name, (SKILL_AREAS[s.area] || {}).name || "", "#/skills/" + s.id, 10));
    TOPICS.forEach((t) => add("Topic", t.t, t.area, "#/topics/" + t.id, 12));
    (P.companies || []).forEach((c) => add("Company", c.name, c.roles, "#/companies/" + c.id, 8));
    Object.keys(AREAS).forEach((a) => add("Concept area", AREAS[a], "Depth library", "#/depth/" + a, 8));
    Object.keys(CONCEPTS).forEach((c) => { if (CV[c] || CHOME[c]) add("Concept", conceptName(c), (AREAS[CONCEPTS[c][1]] || "Depth library"), "#/depth/" + c, 8); });
    DRILLS.forEach((d) => add("Drill", d.t, `${TYN[d.ty] || "From scratch"} · ${DRILL_AREAS[d.a] || "ML coding"} · ${d.min} min`, "#/drills/" + d.id, 6, d.spec));
    T1.forEach((c) => add("Company", c.n, `${sectorName(c.s)} · ${AI_LEVEL[c.ai]}`, "#/company/" + c.id, 9, [c.ml, c.sw].join(" ")));
    OC.lessons.forEach((l) => add("OpenCV", l.t, `OpenCV course · lesson ${ocNum(l)} · part ${l.part}`, "#/opencv/" + l.id, 6, [l.learn, ((l.code || "").match(/cv2\.[\w.]+/g) || []).join(" ")].join(" ")));
    GW.forEach((w) => add("GenAI course", `GenAI week ${w.n}: ${w.t}`, `GenAI engineer course · unit ${w.u}: ${gUnit(w.u).t}`, "#/genai/" + w.n, 12, [w.goal, w.learn.slice(0, 700)].join(" ")));
    GD.forEach((d) => add("Design", d.t, "GenAI system design · " + d.why, "#/genai/designs/" + d.id, 11, d.s.map((x) => x[1]).join(" ").slice(0, 900)));
    DQ.forEach((q) => { if (!q.drill) add("Design", q.t, (q.app ? "Full app design · " : "") + (q.kind === "ml" ? "ML" : "Software") + " system design · " + q.dom.map((d) => domName(q.kind, d)).join(", "), "#/design/" + q.id, q.app ? 8 : 7, q.q + (q.app ? " " + q.app : "")); });
    WEEKS.forEach((k) => { if (k !== "0") add("Flashback", `Week ${W[k].n} flashback`, W[k].title, "#/flashback/" + W[k].n, 4, `flashback review recap week ${W[k].n}`); });
    (P.practical || []).forEach((d) => add("Drill", d.t, "Practical coding · " + d.min + " min", "#/drills", 6));
    ((P.sysDesign && P.sysDesign.drills) || []).forEach((d) => add("Drill", d.t, "ML system design", "#/drills/" + d.id, 6));
    const decks = {};
    P.cards.forEach((c) => { decks[c.d] = (decks[c.d] || 0) + 1; });
    Object.keys(decks).forEach((d) => add("Flashcards", d, plural(decks[d], "card"), "#/flashcards/" + encodeURIComponent(d), 6, "deck"));
    if (NOTES.length) add("Flashcards", NOTE_DECK, plural(P.cards.filter((c) => cardNotes(c).length).length, "card"), "#/flashcards/" + encodeURIComponent(NOTE_DECK), 6, "deck notion notes");
    NOTES.forEach((n) => add("Note", n.t, "Your Notion note · " + n.g, "#/notes/" + n.id, 9, "notion notes " + n.topics.map((id) => (TOPICS.find((t) => t.id === id) || {}).t || id).join(" ")));
    const DIFF = { E: "Easy", M: "Medium", H: "Hard" };
    allProbs().forEach((p) => add("DSA", p.name, [p.topic, DIFF[p.diff], W[p.wk] ? wkLabel(p.wk) : ""].filter(Boolean).join(" · "), W[p.wk] ? learnHref(p.wk, "dsa") : "#/dsa", 4, "leetcode"));
    const seen = new Set(); // a video's first core week, else its first week, else the library (it plays in the pop-up)
    [false, true].forEach((opt) => WEEKS.forEach((k) => WATCH[k].forEach((v) => {
      if (v.opt !== opt || seen.has(v.id)) return;
      seen.add(v.id);
      add("Video", v.title, [wkLabel(k) + (opt ? " · optional" : ""), v.ch, v.sec ? dur(v.sec) : ""].filter(Boolean).join(" · "), learnHref(k, "v/" + v.id), opt ? 3 : 5);
    })));
    Object.keys(P.lib || {}).forEach((id) => { if (seen.has(id)) return; const L = P.lib[id]; add("Video", L[0], [L[1], L[2] ? dur(L[2]) : ""].filter(Boolean).join(" · "), ytUrl(id), 2, "", id); });
    return (IDX = X);
  }
  function palSearch(nq) {
    const toks = nq.split(/\s+/).filter(Boolean);
    const wk = nq.match(/^(?:w|wk|week)\s*(\d{1,2})$/);
    const out = [];
    for (const x of searchIndex()) {
      if (!toks.every((t) => x.q.includes(t))) continue;
      let s = x.w;
      if (x.tn.startsWith(nq)) s += 100; else if (x.tn.includes(" " + nq)) s += 60; else if (x.tn.includes(nq)) s += 40;
      toks.forEach((t) => { if (x.tn.includes(t)) s += 8; });
      if (wk && x.k === "Week" && x.tn.startsWith("week " + +wk[1] + ":")) s += 500;
      out.push([s, x]);
    }
    out.sort((a, b) => b[0] - a[0] || a[1].t.length - b[1].t.length);
    return out.slice(0, 50).map((r) => r[1]);
  }
  function palDefault() {
    const k = currentKey(), it = resumeItem(k);
    return [{ k: "Continue", t: itemLabel(it), s: wkLabel(k) + ": " + W[k].title, h: learnHref(k, it.slug) }].concat(searchIndex().filter((x) => x.k === "Page"));
  }
  function hl(t, toks) { // the matched parts of a result, in <mark>
    const low = t.toLowerCase(), on = new Array(t.length).fill(false);
    toks.forEach((tk) => { for (let i = low.indexOf(tk); tk && i >= 0; i = low.indexOf(tk, i + tk.length)) for (let j = i; j < i + tk.length; j++) on[j] = true; });
    let out = "", m = false;
    for (let i = 0; i < t.length; i++) { if (on[i] !== m) { out += on[i] ? "<mark>" : "</mark>"; m = on[i]; } out += esc(t[i]); }
    return out + (m ? "</mark>" : "");
  }
  let palRes = [], palAct = 0, palFrom = null;
  function initPalette() {
    const d = $("#palette");
    if (!d) return;
    d.innerHTML = `<div class="pal-box">
      <div class="pal-in">${icon("search")}<input id="pal-q" type="text" role="combobox" aria-expanded="true" aria-controls="pal-list" aria-autocomplete="list" aria-label="Search the plan" placeholder="Search weeks, videos, projects, topics…" autocomplete="off" spellcheck="false"><button type="button" class="pal-esc" data-pal-close>Esc</button></div>
      <ul id="pal-list" role="listbox" aria-label="Results"></ul>
      <div class="pal-foot" aria-hidden="true"><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>
      <div id="pal-live" class="sr-only" aria-live="polite"></div></div>`;
    const q = $("#pal-q", d), list = $("#pal-list", d);
    q.addEventListener("input", palRender);
    q.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); palSet(palAct + (e.key === "ArrowDown" ? 1 : -1), true); }
      else if (e.key === "PageDown" || e.key === "PageUp") { e.preventDefault(); palSet(palAct + (e.key === "PageDown" ? 6 : -6), true); }
      else if (e.key === "Enter") { e.preventDefault(); palGo(palAct); }
    });
    list.addEventListener("click", (e) => { const o = e.target.closest("[data-pi]"); if (o) palGo(+o.dataset.pi); });
    list.addEventListener("mousemove", (e) => { const o = e.target.closest("[data-pi]"); if (o && +o.dataset.pi !== palAct) palSet(+o.dataset.pi, false); });
    d.addEventListener("click", (e) => { if (e.target === d || e.target.closest("[data-pal-close]")) d.close(); });
    d.addEventListener("close", () => { if (palFrom && palFrom.isConnected) palFrom.focus(); palFrom = null; });
  }
  function openPalette(from) {
    const d = $("#palette");
    if (!d) return;
    if (d.open) { $("#pal-q").focus(); return; }
    closeMenu(false);
    palFrom = from || document.activeElement;
    $("#pal-q").value = "";
    palRender();
    d.showModal();
    $("#pal-q").focus();
  }
  function palRender() {
    const raw = $("#pal-q").value, nq = norm(raw).trim(), toks = nq.split(/\s+/).filter(Boolean);
    palRes = nq ? palSearch(nq) : palDefault();
    $("#pal-list").innerHTML = palRes.length
      ? (nq ? "" : '<li class="pal-h" role="presentation">Jump to</li>') + palRes.map((x, i) => `<li role="option" id="pal-o${i}" data-pi="${i}" aria-selected="false"><span class="po-ic">${icon(KIND_IC[x.k] || "chevR")}</span><span class="po-b"><span class="po-t">${hl(x.t, toks)}</span>${x.s ? `<span class="po-s">${esc(x.s)}</span>` : ""}</span><span class="po-k">${esc(x.k)}</span></li>`).join("")
      : `<li class="pal-empty" role="presentation">No results for “${esc(raw.trim())}”. Try a week number (w15), a topic (attention) or a channel (Karpathy).</li>`;
    palSet(0, true);
    $("#pal-live").textContent = nq ? (palRes.length ? plural(palRes.length, "result") + (palRes.length >= 50 ? ", showing the first 50" : "") : "No results") : "";
  }
  function palSet(i, scroll) {
    const q = $("#pal-q");
    if (!palRes.length) { q.removeAttribute("aria-activedescendant"); return; }
    palAct = Math.max(0, Math.min(palRes.length - 1, i));
    $$("#pal-list [role=option]").forEach((o) => o.setAttribute("aria-selected", String(+o.dataset.pi === palAct)));
    q.setAttribute("aria-activedescendant", "pal-o" + palAct);
    if (scroll) { const o = $("#pal-o" + palAct); if (o) o.scrollIntoView({ block: "nearest" }); }
  }
  function palGo(i) {
    const x = palRes[i];
    if (!x) return;
    palFrom = null; // the new page (or the video) takes the focus
    $("#palette").close();
    if (x.play) { openVideo(x.play); return; }
    if (location.hash === x.h) route(); else location.hash = x.h;
  }

  /* ------------------------------------------------------------ router */
  let keepScroll = false, routedOnce = false, lastHash = "";
  // a box that scrolls (a wide table, a long code file) gets a tab stop, so the keyboard can scroll it too (WCAG 2.1.1)
  function markScroll(root) {
    $$(".tablewrap, pre", root || document).forEach((el) => {
      if (!el.offsetParent) return; // hidden: measured when it is shown
      const can = el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1;
      if (can && !el.hasAttribute("tabindex")) {
        el.tabIndex = 0; el.dataset.scrollTab = "1";
        if (!el.matches("pre")) { el.setAttribute("role", "region"); el.setAttribute("aria-label", "Table (scrolls sideways)"); }
      } else if (!can && el.dataset.scrollTab) {
        el.removeAttribute("tabindex"); el.removeAttribute("role"); el.removeAttribute("aria-label"); delete el.dataset.scrollTab;
      }
    });
  }
  function route() {
    closeVideo();
    // a link without "#/" (#dsa-u3, an old in-page link) goes to its page instead of "Not found"
    const raw = location.hash;
    if (raw.length > 1 && raw[1] !== "/") {
      let id = raw.slice(1);
      try { id = decodeURIComponent(id); } catch (e) { /* a stray "%": use it as typed */ }
      const du = id.match(/^dsa-u(\d+)$/i);
      if (du) { location.replace("#/dsa/u" + +du[1]); return; }
      const el = document.getElementById(id);
      if (el && $("#main").contains(el) && lastHash) { history.replaceState(null, "", lastHash); el.scrollIntoView({ block: "start" }); return; }
    }
    const h = location.hash.replace(/^#\/?/, "").replace(/\/+$/, ""); // "#/unit/3/" works like "#/unit/3"
    const parts = h.split("/");
    const p = parts[0].toLowerCase(), arg = parts.slice(1).join("/"); // "#/DSA" works like "#/dsa"
    // old and short links
    if (p === "week") { const [a, b] = arg.split("-"); location.replace(learnHref(b ? String(MONTH_WEEK[a] || 1) : W[a] ? a : "1")); return; }
    if (p === "setup" || ((p === "module" || p === "month" || p === "unit") && arg === "0")) { location.replace(learnHref("0")); return; }
    if (p === "module" || p === "month") { location.replace("#/unit/" + (MONTH_UNIT[arg] || 1)); return; }
    if (p === "learn" && /^\d+\.\d+/.test(arg)) { location.replace(learnHref(String(MONTH_WEEK[arg.split(".")[0]] || 1))); return; }
    if (p === "videos") { location.replace("#/library"); return; }
    if (p === "learn" && !arg) { const k = currentKey(); location.replace(learnHref(k, resumeItem(k).slug)); return; }
    if (p === "drills" && arg.startsWith("co/")) { Store.setSetting("drCo", T1BY[arg.slice(3)] ? arg.slice(3) : ""); location.replace("#/drills"); return; } // #/drills/co/<company>
    if (p === "flashback" && arg.includes("/")) { // #/flashback/<n>/<company> sets the company filter
      const [fn, fc] = arg.split("/");
      Store.setSetting("fcCo", T1BY[fc] ? fc : "");
      location.replace("#/flashback/" + fn); return;
    }
    if (p === "flashcards" && arg && !/^browse(\/\d+)?$/.test(arg)) { // #/flashcards/<deck> opens the page on that deck; #/flashcards/browse[/<week>] browses
      const [fa, fb] = arg.split("/"); // #/flashcards/co/<company>, /week/<n>, /dom/<ml|sw>:<domain> set a filter
      if (fa === "co" || fa === "week" || fa === "dom") {
        if (fa === "co") Store.setSetting("fcCo", T1BY[fb] ? fb : "");
        if (fa === "week") Store.setSetting("fcWk", /^\d+$/.test(fb || "") && WEEKS.some((k) => k !== "0" && String(W[k].n) === fb) ? "w" + fb : "upto");
        if (fa === "dom") { const [kd, dd] = (fb || "").split(":"); Store.setSetting("fcDom", DOMS[kd] && DOMS[kd][dd] ? fb : ""); }
        fcState.current = null; fcState.shown = false;
        location.replace("#/flashcards"); return;
      }
      let d = arg;
      try { d = decodeURIComponent(arg); } catch (e) { /* a stray "%" */ }
      if (d === GENAI_DECK) Store.setSetting("fcWk", "all");
      fcState.deck = (d === NOTE_DECK && NOTES.length) || allCards().some((c) => c.d === d) ? d : "All"; fcState.current = null; fcState.shown = false;
      location.replace("#/flashcards"); return;
    }
    lessonNav = null;
    let html;
    try {
      switch (p) {
        case "": html = pages.home(); break;
        case "course": html = pages.course(); break;
        case "unit": html = pages.unit(arg); break;
        case "learn": html = pages.learn(arg); break;
        case "projects": html = pages.projects(arg); break;
        case "skills": html = pages.skills(arg); break;
        case "project": html = pages.project(arg); break;
        case "assignments": html = pages.assignments(); break;
        case "assignment": html = pages.assignment(arg); break;
        case "dsa": html = pages.dsa(); break;
        case "topics": html = pages.topics(arg); break;
        case "companies": html = pages.companies(arg); break;
        case "tier1": html = pages.tier1(arg); break;
        case "company": html = pages.company(arg); break;
        case "design": html = pages.design(arg); break;
        case "flashback": html = pages.flashback(arg); break;
        case "drills": html = pages.drills(arg); break;
        case "flashcards": html = pages.flashcards(arg ? "browse" : ""); break;
        case "notes": html = NOTES.length ? pages.notes() : notFound(); break;
        case "library": html = pages.library(); break;
        case "depth": html = pages.depth(arg); break;
        case "opencv": html = pages.opencv(arg); break;
        case "genai": html = pages.genai(arg); break;
        case "s": html = pages.section(arg); break;
        case "nonai": html = pages.nonai(); break;
        case "applications": html = pages.applications(); break;
        case "flagship": html = pages.flagship(); break;
        case "scorecard": html = pages.scorecard(); break;
        case "journal": html = pages.journal(arg); break;
        case "night": html = pages.night(arg); break;
        case "report": html = pages.report(arg); break;
        case "guide": html = pages.guide(arg); break;
        case "plan": html = pages.plan(); break;
        case "settings": html = pages.settings(); break;
        case "practice": html = pages.practice(); break;
        default: html = notFound();
      }
    } catch (e) { console.error(e); html = `<section class="page-head"><h1>Something broke</h1><pre>${esc(e.stack || e)}</pre></section>`; }
    const main = $("#main");
    const olPrev = $("#ol-scroll") ? $("#ol-scroll").scrollTop : null;
    document.body.dataset.page = p || "home";
    main.innerHTML = html;
    if (p !== "night") document.body.classList.remove("nj-q"); // quiet mode belongs to the night journal
    $$(".nj textarea, .lj-days textarea").forEach(autoGrow);
    initTimers(main);
    markScroll(main);
    navState(p, arg);
    refreshSide();
    closeMenu(false);
    document.body.classList.remove("ol-open");
    const lb = $("#lessonbar");
    if (lb) { lb.innerHTML = p === "learn" && lessonNav ? lessonBar() : ""; lb.hidden = !lb.innerHTML; }
    if (p === "learn") {
      const sc = $("#ol-scroll"), cur = $(".ol-item.cur");
      if (sc) {
        if (olPrev !== null) sc.scrollTop = olPrev;
        if (cur) { const r = cur.getBoundingClientRect(), s = sc.getBoundingClientRect(); if (r.top < s.top + 40 || r.bottom > s.bottom - 40) sc.scrollTop += r.top - s.top - s.height / 3; }
      }
    }
    const h1 = $("h1", main);
    document.title = (h1 ? h1.textContent.trim() + " · " : "") + "RE Plan";
    if (!keepScroll) { window.scrollTo(0, 0); if (routedOnce) main.focus({ preventScroll: true }); } // screen readers start at the new page
    keepScroll = false;
    routedOnce = true;
    lastHash = location.hash;
    if (p === "skills" && arg) { const el = document.getElementById(arg.startsWith("a-") ? arg : "s-" + arg); if (el) el.scrollIntoView({ block: "start" }); }
    if (p === "tier1") filterT1();
    if (p === "flashcards" && arg) { fcbFilter(); const n = arg.split("/")[1], el = n && $("#fcb-w" + n); if (el) { el.open = true; el.scrollIntoView({ block: "start" }); } }
    if (p === "dsa" && arg) { const el = document.getElementById("dsa-" + arg.toLowerCase()); if (el) el.scrollIntoView({ block: "start" }); } // #/dsa/u3: unit 3's problems
    if (p === "opencv" && arg) { const el = document.getElementById("oc-" + arg); if (el) { el.open = true; el.scrollIntoView({ block: "start" }); } } // #/opencv/<lesson>
    if (p === "guide" && arg) { const el = $("#g-" + arg); if (el) el.scrollIntoView({ block: "start" }); }
    if (p === "settings" && arg === "reminders") { const el = $("#reminders"); if (el) el.scrollIntoView({ block: "start" }); }
    if (p === "settings" && arg === "start") { const el = $("#start-date"); if (el) { el.scrollIntoView({ block: "start" }); $("#st-start").focus({ preventScroll: true }); } } // #/settings/start
    if (p === "notes" && arg) { const el = document.getElementById("n-" + arg.toLowerCase()); if (el) el.scrollIntoView({ block: "start" }); } // #/notes/<id>: one note
    if ((p === "topics" || p === "drills" || p === "companies" || p === "depth") && arg) { // deep link to one topic, design drill, company, concept or area
      const el = document.getElementById((p === "topics" ? "t-" : p === "companies" ? "co-" : p === "depth" ? (AREAS[arg] ? "a-" : "c-") : "") + arg);
      if (el) { el.open = true; el.scrollIntoView({ block: "start" }); }
    }
  }
  const rerender = () => { keepScroll = true; const y = window.scrollY; route(); window.scrollTo(0, y); };

  /* ------------------------------------------------------------ timers */
  const timers = {};
  function initTimers(root) {
    $$(".timer", root).forEach((el) => {
      const id = el.dataset.timer, min = +el.dataset.min || 25;
      const t = timers[id] || (timers[id] = { start: null, elapsed: 0, min });
      el.innerHTML = `<span class="tdisp">${fmtSec(remaining(t))}</span> <button class="btn sm ${t.start ? "ghost" : "primary"}" data-tstart>${t.start ? "Pause" : "Start"}</button> <button class="btn ghost sm" data-treset>Reset</button>${el.dataset.record ? ' <button class="btn ghost sm" data-tdone>Finished</button>' : ""}`;
    });
  }
  const elapsed = (t) => t.elapsed + (t.start ? (Date.now() - t.start) / 1000 : 0);
  const remaining = (t) => t.min * 60 - elapsed(t);
  setInterval(() => {
    $$(".timer").forEach((el) => {
      const t = timers[el.dataset.timer]; if (!t || !t.start) return;
      const r = remaining(t), d = $(".tdisp", el);
      d.textContent = (r < 0 ? "-" : "") + fmtSec(Math.abs(r));
      d.classList.toggle("over", r < 0);
    });
  }, 500);

  /* ------------------------------------------------------------ events */
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.check) { Store.setCheck(t.dataset.check, t.checked); syncCheck(t.dataset.check); return; }
    if (t.dataset.dsa) { Store.setDsa(t.dataset.dsa, { done: t.checked ? todayStr() : null }); rerender(); return; }
    if (t.dataset.spike) { Store.state.spike[t.dataset.spike] = t.value; Store.setText("_", ""); rerender(); return; }
    if (t.dataset.num) { Store.setNum(t.dataset.num, +t.value); return; }
    if (t.dataset.appstage) { const a = Store.apps(); a[+t.dataset.appstage].stage = t.value; Store.setApps(a); return; }
    if (t.dataset.appnext) { const a = Store.apps(); a[+t.dataset.appnext].next = t.value; Store.setApps(a); return; }
    if (t.id === "fc-deck") { fcState.deck = t.value; fcState.current = null; rerender(); return; }
    if (["t1-s", "t1-d", "t1-ai"].includes(t.id)) { filterT1(); return; }
    if (["dq-co", "dq-dom", "dq-kind"].includes(t.id)) { Store.setSetting({ "dq-co": "dqCo", "dq-dom": "dqDom", "dq-kind": "dqKind" }[t.id], t.value); rerender(); return; }
    if (["dr-co", "dr-area", "dr-ty", "dr-wk"].includes(t.id)) { Store.setSetting({ "dr-co": "drCo", "dr-area": "drArea", "dr-ty": "drTy", "dr-wk": "drWk" }[t.id], t.value); rerender(); return; }
    if (t.id === "sp-add" && T1BY[t.value]) { const a = (Store.setting("spTargets", []) || []).filter((x) => x !== t.value); a.push(t.value); Store.setSetting("spTargets", a); rerender(); return; }
    if (t.id === "sp-gpu") { Store.setSetting("spGpu", t.value); rerender(); return; }
    if (["fc-co", "fc-dom", "fc-wk"].includes(t.id)) { Store.setSetting({ "fc-co": "fcCo", "fc-dom": "fcDom", "fc-wk": "fcWk" }[t.id], t.value); fcState.current = null; fcState.shown = false; rerender(); return; }
    if (t.id === "fc-newday") { Store.setSetting("newPerDay", Math.max(0, Math.min(100, Math.round(+t.value) || 0))); refreshSide(); return; }
    if (t.id === "fcb-wk") { Store.setSetting("fbrWk", t.value); rerender(); return; }
    if (t.id === "jr-week") { location.hash = "#/journal/" + t.value; return; }
    if (t.dataset.njMood) { Store.setNightDay(t.dataset.njMood, { mood: t.value }); njKept("nj-status"); return; }
    if (t.id === "jr-share") { Store.setSetting("jr.share", t.checked); rerender(); return; }
    if (t.id === "rp-hours") { Store.setSetting("rep.hours", Math.max(5, Math.min(40, +t.value || 20))); rerender(); return; }
    if (t.id === "rem-brk") { Store.setSetting("brk.on", t.checked); return; }
    if (t.id === "rem-brk-min") { Store.setSetting("brk.min", +t.value || 50); return; }
    if (t.id === "rem-on") { Store.setSetting("rem.on", t.checked); return; }
    if (t.id === "rem-drills") { Store.setSetting("rem.drills", Math.max(1, Math.min(7, Math.round(+t.value) || 1))); return; }
    if (t.id === "rem-notify") {
      if (!t.checked || !("Notification" in window)) { Store.setSetting("rem.notify", false); return; }
      Promise.resolve(Notification.requestPermission()).then((perm) => { Store.setSetting("rem.notify", perm === "granted"); rerender(); });
      return;
    }
    if (t.id === "st-date") { Store.setSetting("simDate", t.value); return; }
    if (["lib-ch", "lib-st", "lib-core"].includes(t.id)) { filterLibrary(); return; }
    if (t.id === "st-import") {
      const f = t.files[0]; if (!f) return;
      f.text().then((txt) => { try { Store.importJSON(txt); alert("Imported."); route(); } catch (err) { alert("Import failed: " + err.message); } });
    }
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.id === "st-start") { const el = $("#st-start-prev"); if (el) el.innerHTML = startPreview(t.value); return; }
    if (t.dataset.text) Store.setText(t.dataset.text, t.value);
    if (t.dataset.journal) { Store.setJournal(t.dataset.journal, t.value); const p = $("#jr-prev"); if (p) p.innerHTML = MD.render(t.value); }
    if (t.dataset.nj) { if (t.dataset.nj === "learned") Store.setLearned(t.dataset.njDay, t.value); else Store.setNightDay(t.dataset.njDay, { [t.dataset.nj]: t.value }); njKept("nj-status"); autoGrow(t); return; }
    if (t.dataset.njwF) { Store.setNightWeek(t.dataset.njw, { [t.dataset.njwF]: t.value }); njKept("njw-status"); autoGrow(t); return; }
    if (t.dataset.learn) { Store.setLearned(t.dataset.learn, t.value); autoGrow(t); return; }
    if (t.id === "lib-q") filterLibrary();
    if (t.id === "t1-q") filterT1();
    if (t.id === "fcb-q") fcbFilter();
  });

  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  document.addEventListener("click", (e) => {
    // one info tip open at a time; a click elsewhere closes it
    const tip = e.target.closest("details.itip");
    $$("details.itip[open]").forEach((x) => { if (x !== tip) x.open = false; });
    const qb = e.target.closest("[data-qreview]");
    if (qb) { e.preventDefault(); openQuick(qb, qb.dataset.qreview); return; }
    const fo = e.target.closest("[data-fcb-open]");
    if (fo) { $$(".fcb-week:not([hidden])").forEach((g) => (g.open = fo.dataset.fcbOpen === "1")); return; }
    if (e.target.closest("[data-skip]")) { e.preventDefault(); const m = $("#main"); m.focus(); m.scrollIntoView(); return; }
    const play = e.target.closest("[data-play]");
    if (play && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); openVideo(play.dataset.play, +play.dataset.t || 0); return; }
    const t = e.target.closest("button, a, label, [data-vm-close], [data-menu-close], .ol-scrim");
    if (!t) return;
    const ds = t.dataset;
    if (ds.brk) { breakAct(ds.brk); return; }
    if (ds.toastClose !== undefined) { $("#toast").hidden = true; return; }
    if (t.tagName === "A" && t.closest("#toast")) $("#toast").hidden = true; // follow the link, close the note
    if (t.id === "rp-dl" && lastReport) { download(`week-${lastReport.n}-report.md`, lastReport.md, "text/markdown"); return; }
    if (t.id === "rem-ics") { download("re-plan-reminders.ics", icsFile(), "text/calendar"); return; }
    if (t.id === "rem-brk-try") { showBreak(+Store.setting("brk.min", 50) || 50); return; }
    if (ds.vmClose !== undefined) { if (t.tagName !== "A") e.preventDefault(); closeVideo(); return; }
    if (ds.ask !== undefined) { e.preventDefault(); Tutor.ask(ds.ask, ds.mode); return; }
    if (ds.tf) { const box = $("#topics"); if (box) box.dataset.f = ds.tf; $$("[data-tf]").forEach((b) => { b.classList.toggle("on", b === t); b.setAttribute("aria-pressed", b === t); }); return; }
    if (ds.watch !== undefined) { const id = "y:" + ds.watch; Store.setCheck(id, !Store.isChecked(id)); syncCheck(id); return; }
    if (ds.watchNext !== undefined) { Store.setCheck("y:" + ds.watchNext, true); return; }
    if (ds.olToggle !== undefined) { e.preventDefault(); toggleOutline(); return; }
    if (ds.menu !== undefined) { if (document.body.classList.contains("nav-open")) closeMenu(true); else openMenu(t); return; }
    if (ds.menuClose !== undefined) { closeMenu(true); return; }
    if (ds.search !== undefined) { openPalette(t); return; }
    if (ds.skip !== undefined) { e.preventDefault(); $("#main").focus(); return; }
    if (ds.themeToggle !== undefined) { setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark"); return; }
    if (ds.setTheme) { setTheme(ds.setTheme); return; }
    if (ds.copy !== undefined) {
      const code = t.parentElement.querySelector("code");
      navigator.clipboard.writeText(code.textContent).then(() => { t.textContent = "Copied!"; setTimeout(() => (t.textContent = "Copy"), 1200); });
      return;
    }
    if (ds.download) { download(ds.download, t.parentElement.querySelector("code").textContent); return; }
    if (ds.copyTa !== undefined) {
      const ta = t.parentElement.querySelector("textarea");
      navigator.clipboard.writeText(ta.value).then(() => { t.textContent = "Copied!"; setTimeout(() => (t.textContent = "Copy"), 1200); });
      return;
    }
    if (ds.scset) { Store.setText(ds.scset, Store.getText(ds.scset) === ds.v ? "" : ds.v); rerender(); return; }
    if (ds.tab !== undefined) {
      const kit = t.closest(".kit");
      $$(".tab", kit).forEach((b) => b.classList.toggle("on", b === t));
      $$(".tabpane", kit).forEach((p) => (p.hidden = p.dataset.pane !== ds.tab));
      markScroll(kit);
      return;
    }
    if (ds.redo) { const d = parseD(todayStr()); d.setDate(d.getDate() + 7); Store.setDsa(ds.redo, { redo: ymd(d), redone: false }); rerender(); return; }
    if (ds.redone) { Store.setDsa(ds.redone, { redone: true }); rerender(); return; }
    if (ds.grade !== undefined) { gradeCard(fcState.current, +ds.grade); fcState.current = null; fcState.shown = false; rerender(); return; }
    if (t.id === "fc-show") { fcState.shown = true; rerender(); return; }
    if (t.id === "fc-add") {
      const q = $("#fc-new-q").value.trim(), a = $("#fc-new-a").value.trim(), d = $("#fc-new-d").value.trim() || "DL";
      if (!q || !a) return;
      Store.addCustomCard({ id: "u" + Date.now(), d, q, a, w: +t.dataset.w || curWeekN() }); rerender(); return;
    }
    if (ds.delcard) { Store.removeCustomCard(ds.delcard); rerender(); return; }
    if (ds.sprm) { Store.setSetting("spTargets", (Store.setting("spTargets", []) || []).filter((x) => x !== ds.sprm)); rerender(); return; }
    if (t.id === "fc-export") { download("cards.txt", allCards().map((c) => [c.q, c.a, c.d].map((x) => x.replace(/\t|\n/g, " ")).join("\t")).join("\n")); return; }
    if (ds.appdel) { const a = Store.apps(); a.splice(+ds.appdel, 1); Store.setApps(a); rerender(); return; }
    if (t.id === "jr-dl") { const k = $("#jr-text").dataset.journal; download("learning-journal-" + k + ".md", learnMarkdown([k]) || "# " + weekSpan(k) + "\n", "text/markdown"); return; }
    if (t.id === "jr-all") { const ks = new Set(Object.keys(Store.state.journal)); Object.keys(Store.state.learn).forEach((d) => ks.add(isoWeekKey(d))); download("learning-journal.md", learnMarkdown([...ks].filter(isoWeekMonday).sort()) || "# Learning journal\n", "text/markdown"); return; }
    if (t.id === "jr-del") { if (confirm("Delete your whole learning journal (every day and every week) from this browser? This can't be undone, unless you have an Export file.")) { Store.deleteJournal("learning"); rerender(); } return; }
    if (t.id === "nj-dl") { download("night-journal.md", nightMarkdown(), "text/markdown"); return; }
    if (t.id === "nj-del") { if (confirm("Delete every night journal entry and weekly reflection from this browser? This can't be undone, unless you have an Export file.")) { Store.deleteJournal("night"); rerender(); } return; }
    if (t.id === "nj-quiet") { const on = !document.body.classList.contains("nj-q"); document.body.classList.toggle("nj-q", on); t.setAttribute("aria-pressed", String(on)); return; }
    if (t.id === "st-export") { download("re-plan-progress-" + Store.today() + ".json", Store.exportJSON(), "application/json"); return; }
    if (t.id === "st-reset") { if (confirm("Delete ALL progress in this browser? Your journals stay (each journal page has its own Delete button). Export first if unsure.")) { Store.reset(); route(); } return; }
    if (t.id === "st-date-clear") { Store.setSetting("simDate", ""); route(); return; }
    if (t.id === "st-start-apply" || t.id === "st-start-reset") { // every plan date is computed at load, so reload with the new start
      const v = t.id === "st-start-reset" ? "" : ($("#st-start") || {}).value || "";
      if (v && (!PlanDates.isISO(v) || v < PlanDates.MIN || v > PlanDates.MAX)) return;
      const m = v ? PlanDates.monday(v) : "";
      Store.setSetting("planStart", m === P.meta.defaultStart ? "" : m); Store.flush(); location.reload(); return;
    }
    if (t.id === "st-tutor") { Tutor.open(); return; }
    if (ds.tstart !== undefined) {
      const el = t.closest(".timer"); const tm = timers[el.dataset.timer];
      if (tm.start) { tm.elapsed = elapsed(tm); tm.start = null; } else tm.start = Date.now();
      initTimers(el.parentElement); return;
    }
    if (ds.treset !== undefined) { const el = t.closest(".timer"); const tm = timers[el.dataset.timer]; tm.start = null; tm.elapsed = 0; initTimers(el.parentElement); return; }
    if (ds.tdone !== undefined) {
      const el = t.closest(".timer"); const tm = timers[el.dataset.timer]; const sec = elapsed(tm);
      if (sec < 5) return;
      const id = el.dataset.record; const s = Store.drill(id);
      Store.setDrill(id, { attempts: (s.attempts || 0) + 1, best: s.best ? Math.min(s.best, sec) : sec, last: sec, log: [...(s.log || []), Store.today()].slice(-100) });
      tm.start = null; tm.elapsed = 0; rerender(); return;
    }
    if (t.tagName === "A" && t.getAttribute("href") === location.hash && !t.target && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); route(); }
  });

  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (f.id === "nj-form" || f.id === "njw-form") {
      e.preventDefault();
      const night = f.id === "nj-form", stamp = { saved: new Date().toISOString() };
      if (night) Store.setNightDay(f.dataset.njDay, stamp); else Store.setNightWeek(f.dataset.njw, stamp);
      Store.flush(); rerender();
      const st = $(night ? "#nj-status" : "#njw-status"), b = $(night ? "#nj-save" : "#njw-save");
      if (st) st.textContent = night ? (f.dataset.njDay === todayStr() ? "Saved. Rest well." : "Saved.") : "This week is saved. Well done.";
      if (b) b.focus();
      return;
    }
    if (e.target.id === "app-form") {
      e.preventDefault();
      const f = new FormData(e.target);
      const a = Store.apps(); a.push(Object.fromEntries(f.entries())); Store.setApps(a); rerender();
    }
  });

  document.addEventListener("keydown", (e) => {
    const ae = document.activeElement || document.body, key = e.key || ""; // autofill sends keydown events without a key
    const typing = /INPUT|TEXTAREA|SELECT/.test(ae.tagName) || ae.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && !e.shiftKey && key.toLowerCase() === "k") { e.preventDefault(); openPalette(); return; }
    if (e.key === "/" && !typing && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); openPalette(); return; }
    if (e.key === "Escape") {
      if ($("#palette").open || $("#qreview").open) return; // the dialogs close themselves
      const tips = $$("details.itip[open]");
      if (tips.length) { tips.forEach((x) => (x.open = false)); const sm = $("summary", tips[0]); if (sm) sm.focus(); return; }
      if (!$("#vmodal").hidden) { closeVideo(); return; }
      if (document.body.classList.contains("nj-q")) { document.body.classList.remove("nj-q"); const q = $("#nj-quiet"); if (q) { q.setAttribute("aria-pressed", "false"); q.focus(); } return; }
      if (document.body.classList.contains("nav-open")) { closeMenu(true); return; }
      if (document.body.classList.contains("ol-open")) { toggleOutline(false); return; }
    }
    if (location.hash === "#/flashcards" && !$("#qreview").open && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      if (e.key === " " && !fcState.shown && fcState.current) { e.preventDefault(); fcState.shown = true; rerender(); }
      else if (fcState.shown && ["1", "2", "3", "4"].includes(e.key)) { gradeCard(fcState.current, [0, 3, 4, 5][+e.key - 1]); fcState.current = null; fcState.shown = false; rerender(); }
    }
  });

  function setTheme(th) {
    document.documentElement.dataset.theme = th;
    Store.setSetting("theme", th);
    $$("[data-theme-toggle]").forEach((b) => { b.innerHTML = icon(th === "dark" ? "sun" : "moon"); b.setAttribute("aria-label", `Switch to ${th === "dark" ? "light" : "dark"} mode`); });
  }

  // for the AI tutor (chat.js): your progress in words, the (i) tips, the current week, a refresh after it adds a card
  window.App = { snapshot, infoTip, weekN: curWeekN, refresh: refreshSide };

  document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.dataset.theme = Store.setting("theme", "light");
    migrate();
    $("#top").innerHTML = topbar();
    $("#sidenav").innerHTML = sidebar();
    $("#tabbar").innerHTML = tabbar();
    initPalette();
    initQuick();
    // keep an open info tip inside the window
    document.addEventListener("toggle", (e) => {
      const d = e.target;
      if (!(d instanceof HTMLDetailsElement) || !d.classList.contains("itip") || !d.open) return;
      const b = $(".itip-b", d); b.style.left = ""; b.classList.remove("up");
      if (getComputedStyle(b).position !== "absolute") return;
      const r = b.getBoundingClientRect(), over = r.right - (document.documentElement.clientWidth - 12);
      if (over > 0) b.style.left = Math.max(-8 - over, -r.left + 12 - 8) + "px";
      // no room below but room above: open upwards
      const st = d.querySelector("summary").getBoundingClientRect().top;
      if (r.bottom > window.innerHeight - 8 && st - r.height - 6 > 64) b.classList.add("up");
    }, true);
    // a drawer left open when the window widens (the menu then sits beside the page)
    let rsz = 0;
    window.addEventListener("resize", () => {
      if (document.body.classList.contains("nav-open") && getComputedStyle($("#sidenav")).position !== "fixed") closeMenu(false);
      clearTimeout(rsz); rsz = setTimeout(() => markScroll($("#main")), 200);
    });
    document.addEventListener("toggle", (e) => { if (e.target.open) markScroll(e.target); }, true); // a <details> opened: its tables can now scroll
    window.addEventListener("hashchange", route);
    route();
    initStudyClock();
  });
})();
