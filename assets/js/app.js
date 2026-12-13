/* App: hash router + page renderers. No framework, no build step.
 *
 * Layout: a top bar, then the page. The course player (#/learn/<week>/<item>) works like Coursera:
 * the course outline (units → weeks → items) on the left, the lesson on the right.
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
  const esc = MD.esc;
  const inl = MD.inline;
  const dur = MD.dur;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ------------------------------------------------------------ icons */
  const ICONS = {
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
  };
  const icon = (n, cls) => `<svg class="ic${cls ? " " + cls : ""}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;

  /* ------------------------------------------------------------ helpers */
  const parseD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const todayStr = () => Store.setting("simDate", "") || Store.today();
  const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const fmtDate = (s) => parseD(s).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const fmtDay = (s) => parseD(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const fmtDayY = (s) => parseD(s).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  const monthLabel = (m) => new Date(2027, m - 1, 1).toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const fmtH = (h) => (h >= 1 ? (Math.round(h * 10) / 10) + " h" : Math.max(1, Math.round(h * 60)) + " min");
  const plural = (n, w) => n + " " + w + (n === 1 ? "" : "s");

  function isoWeekKey(dateStr) {
    const d = parseD(dateStr);
    const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const day = t.getUTCDay() || 7;
    t.setUTCDate(t.getUTCDate() + 4 - day);
    const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
    const w = Math.ceil(((t - y0) / 86400000 + 1) / 7);
    return t.getUTCFullYear() + "-W" + String(w).padStart(2, "0");
  }

  function chk(id, label, cls) {
    return `<label class="chk${cls ? " " + cls : ""}"><input type="checkbox" data-check="${esc(id)}" ${Store.isChecked(id) ? "checked" : ""}><span>${label}</span></label>`;
  }
  function setContext(title, text) {
    window.CURRENT_CONTEXT = { title, text: String(text || "").replace(/<[^>]+>/g, " ").replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").trim() };
    if (window.Tutor) Tutor.contextChanged();
  }
  function askBtn(label, prompt, mode, cls) {
    return `<button class="btn ${cls || "ghost"} sm ask" data-ask="${esc(prompt)}" data-mode="${esc(mode || "tutor")}">${icon("spark")} ${esc(label)}</button>`;
  }
  function progressBar(p, label) {
    return `<div class="pbar" role="progressbar" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100"><div style="width:${p}%"></div></div>${label ? `<div class="pbar-l">${label}</div>` : ""}`;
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
  const unitSpan = (n) => { if (n === 0) return "Dec 14 – Jan 3"; const ws = modWeeks(n); return `Weeks ${W[ws[0]].n}–${W[ws[ws.length - 1]].n}`; };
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
      return { id, note, opt, math, tag, title: L[0], ch: L[1], sec: L[2] };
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

  function weekItems(k) {
    const w = W[k], it = [];
    it.push({ t: "overview", slug: "overview", title: k === "0" ? "Setup overview" : "Week overview", ic: "doc" });
    if (w.math) it.push({ t: "math", slug: "math", pre: "Math first", title: w.math.t, ic: "sigma", meta: plural((w.math.p || []).length, "problem") });
    const seen = {};
    const vi = (v) => {
      let short = shortTitle(v.title);
      seen[short] = (seen[short] || 0) + 1;
      if (seen[short] > 1) short += ` (part ${seen[short]})`; // two uploads share one title
      return { t: "video", slug: "v/" + v.id, id: v.id, title: v.title, short, ch: v.ch, sec: v.sec, note: v.note, opt: v.opt, math: v.math, tag: v.tag, ic: "play", meta: (v.math ? "Math · " : "") + dur(v.sec) };
    };
    WATCH[k].filter((v) => !v.opt).forEach((v) => it.push(vi(v)));
    WATCH[k].filter((v) => v.opt).forEach((v) => it.push(vi(v)));
    if (readings(k).length) it.push({ t: "read", slug: "read", title: "Readings", ic: "book", meta: plural(readings(k).length, "item") });
    const a = findAssign(w.assignment);
    if (a) it.push({ t: "asg", slug: "asg", pre: "Assignment", title: a.title, ic: "code", meta: "≈ " + a.hours + " h", a });
    const ta = findAssign(w.track);
    if (ta) it.push({ t: "asg", slug: "asg2", pre: "Applied track", title: ta.title, ic: "code", meta: "≈ " + ta.hours + " h", a: ta });
    const t2 = findAssign(w.track2);
    if (t2) it.push({ t: "asg", slug: "asg3", pre: t2.track ? "Applied track" : "Also this week", title: t2.title, ic: "code", meta: "≈ " + t2.hours + " h", a: t2 });
    (PROJ_BY_WEEK[k] || []).forEach((p) => it.push({ t: "proj", slug: "p/" + p.id, pre: "Project", title: p.title, ic: "tool", p }));
    it.push({ t: "dsa", slug: "dsa", pre: "DSA", title: w.dsa || "practice", ic: "puzzle" });
    if (isExitWeek(k)) it.push({ t: "exit", slug: "exit", title: `Unit ${w.u} exit test`, ic: "flag" });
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
      case "dsa": { const ps = dsaGroups(k).flatMap((g) => g.items.map(parseProb)); return ps.length ? ps.every((p) => Store.dsa(p.slug).done) : Store.isChecked("wk:" + k + ":dsa"); }
      case "exit": return Store.isChecked(`u${w.u}:exit`);
      case "wrap": return Store.isChecked("wk:" + k + ":wrap");
    }
    return false;
  }
  function weekUnits(k) {
    const w = W[k], ids = [];
    WATCH[k].forEach((v) => { if (!v.opt) ids.push("y:" + v.id); });
    if (w.math) (w.math.p || []).forEach((_, i) => ids.push(w.mp(i)));
    w.core.forEach((_, i) => ids.push(w.tid(i)));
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
      <p class="small">Don't redo everything. Finish the math problems, the assignment and the self-check of the oldest week first; optional videos can wait.${nextReview ? ` Your next catch-up buffer is <a href="${learnHref(nextReview)}">${wkLabel(nextReview)} (review week, due ${fmtDay(W[nextReview].end)})</a>.` : ""} <a href="#/s/schedule">Rules for falling behind</a></p></div></section>`;
  }
  const pad2 = (m) => String(m).padStart(2, "0");
  const nonAINow = (t) => (P.nonAI || []).find((x) => t.slice(0, 7) === `2027-${pad2(x.m)}`);
  const nonAIBetween = (a, b) => (P.nonAI || []).filter((x) => `2027-${pad2(x.m)}-01` <= b && `2027-${pad2(x.m)}-31` >= a);

  /* SRS (simplified SM-2) */
  const allCards = () => P.cards.map((c, i) => Object.assign({ id: "c" + i }, c)).concat(Store.state.customCards);
  function dueCards(deck) {
    const t = todayStr();
    const cards = allCards().filter((c) => !deck || deck === "All" || c.d === deck);
    const due = cards.filter((c) => { const s = Store.card(c.id); return s && s.due <= t; });
    const newLimit = Store.setting("newPerDay", 10);
    const newToday = Object.values(Store.state.cards).filter((s) => s.first === t).length;
    const fresh = cards.filter((c) => !Store.card(c.id)).slice(0, Math.max(0, newLimit - newToday));
    return { due, fresh, all: cards };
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
  function player(id, autoplay) {
    const L = lib(id);
    if (L[3] === "noembed") // the owner turned off playback on other sites (library.js marks these)
      return `<div class="player noembed">${thumb(id)}<div class="ne-box">
        <p class="ne-t">${esc(L[1] || "The channel")} only allows this video on youtube.com.</p>
        <a class="btn primary lg" href="${ytUrl(id)}" target="_blank" rel="noopener">${icon("play")} Watch on YouTube</a>
        <p class="ne-s">It opens in a new tab. Come back here for your notes, the tutor and "Mark as watched".</p></div></div>`;
    return `<div class="player"><iframe src="https://www.youtube-nocookie.com/embed/${esc(id)}?rel=0${autoplay ? "&autoplay=1" : ""}" title="${esc(lib(id)[0])}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>${location.protocol === "file:" ? fileWarn : ""}`;
  }
  const thumb = (id) => `<img loading="lazy" src="https://i.ytimg.com/vi/${esc(id)}/mqdefault.jpg" alt="" onerror="this.remove()">`;
  function watchBtn(id) {
    const w = Store.isChecked("y:" + id);
    return `<button class="btn ${w ? "ok" : "ghost"}" data-watch="${esc(id)}">${icon("check")} <span>${w ? "Watched" : "Mark as watched"}</span></button>`;
  }

  // Course videos of a week, as a numbered list with thumbnails.
  function videoList(k, vids) {
    return `<ol class="vlist">${vids.map((v) => `<li class="vl-row${Store.isChecked("y:" + v.id) ? " done" : ""}" data-st="y:${esc(v.id)}">
        <a class="vl-thumb" href="${learnHref(k, "v/" + v.id)}">${thumb(v.id)}<span class="vl-dur">${dur(v.sec)}</span></a>
        <div class="vl-main"><a class="vl-title" href="${learnHref(k, "v/" + v.id)}">${esc(v.title)}</a>
          <div class="vl-ch">${v.math ? '<span class="tag math">Math</span> ' : ""}${esc(v.ch)}${lib(v.id)[3] === "noembed" ? ' · <span class="yt-only">plays on YouTube</span>' : ""}${v.tag ? " " + ctag(v.tag) : ""}</div>${v.note ? `<div class="vl-note">${inl(v.note)}</div>` : ""}</div>
        <input type="checkbox" class="vl-ck" title="Watched" aria-label="Watched" data-check="y:${esc(v.id)}" ${Store.isChecked("y:" + v.id) ? "checked" : ""}>
      </li>`).join("")}</ol>`;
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
    ["Sunday", "5 h", "1 h blank-file rebuild (1 and 4 weeks ago) · 2 h assignment or project · 1 h self-check + ship-it post · 1 h DSA and next week's plan"],
    ["Monday", "2 h", "Math first: the week's math videos, then the problems by hand"],
    ["Tuesday", "2 h", "Core course videos with a paper notebook; rebuild within 24 hours"],
    ["Wednesday", "2 h", "From a blank file: this week's implementation; the math kit's tests"],
    ["Thursday", "2 h", "DSA: two timed problems + the week's flashcards"],
    ["Friday", "2 h", "Readings, or the Fix videos for anything shaky; verify and break your code"],
    ["Saturday", "5 h", "Build block: the assignment until the kit tests are green, then experiments"],
  ];
  pages.home = function () {
    const ph = currentPhase();
    const t = todayStr();
    const k = currentKey(), w = W[k];
    const cp = courseProg(), wp = weekProg(k);
    const target = resumeItem(k);
    const items = weekItems(k).filter((it) => !it.opt);
    const dc = dueCards();
    const probs = allProbs().filter((p) => p.wk !== "0");
    const dsaDone = probs.filter((p) => Store.dsa(p.slug).done).length;
    const allCore = WEEKS.flatMap((kk) => WATCH[kk].filter((v) => !v.opt).map((v) => v.id));
    const watched = allCore.filter((id) => Store.isChecked("y:" + id)).length;
    const asgDone = P.assignments.filter((a) => Store.isChecked("a:" + a.id + ":done")).length;
    const shipped = WEEKS.filter((kk) => Store.isChecked("wk:" + kk + ":shipped")).length;

    let status;
    if (ph.kind === "before") status = `The optional setup week starts in <b>${plural(ph.days, "day")}</b> (Dec 14). Week 1 starts Monday, ${fmtDayY(P.meta.start)}: Vizuara's neural networks from lecture 1, with the math beside it.`;
    else if (ph.kind === "setup") status = `<b>Optional setup week.</b> Week 1 starts in ${plural(ph.startDays, "day")} (Monday, ${fmtDayY(P.meta.start)}).`;
    else if (ph.kind === "week") status = `${dueText(k)}<br><span class="muted small">${esc(phaseLeft(w.unit.phase))} · Unit ${w.u}: ${esc(w.unit.theme)}</span>`;
    else status = `All ${NWEEKS} weeks are done. Write the retrospective and plan the next six months.`;

    const cont = target.t === "video"
      ? `<a class="cont-thumb" href="${learnHref(k, target.slug)}">${thumb(target.id)}<span class="cont-play">${icon("play")}</span></a>
         <div class="cont-body"><div class="eyebrow">${wkLabel(k)} · next video</div><h3><a href="${learnHref(k, target.slug)}">${esc(target.title)}</a></h3>
           <div class="muted small">${esc(target.ch)} · ${dur(target.sec)}</div>${target.note ? `<p class="small">${inl(target.note)}</p>` : ""}
           <a class="btn primary" href="${learnHref(k, target.slug)}">${icon("play")} Resume</a></div>`
      : `<div class="cont-icon">${icon(target.ic)}</div><div class="cont-body"><div class="eyebrow">${wkLabel(k)} · next up</div>
           <h3><a href="${learnHref(k, target.slug)}">${target.pre ? esc(target.pre) + ": " : ""}${esc(target.title)}</a></h3>
           <a class="btn primary" href="${learnHref(k, target.slug)}">Continue ${icon("chevR")}</a></div>`;

    const sched = SCHED[parseD(t).getDay()];
    const a1 = weekOffset(k, 1), a4 = weekOffset(k, 4);
    const nonai = nonAINow(t);
    const redo = redoList();
    const pb = paceBlock();
    const tile = (n) => { const mp = modProg(n), cur = W[k].u === n;
      return `<a class="tl${cur ? " cur" : ""}" href="${n === 0 ? learnHref("0") : "#/unit/" + n}"><div class="tl-h">${n === 0 ? "Setup · Dec" : `Unit ${n} · ${unitSpan(n).replace("Weeks", "W")}`}</div><div class="tl-t">${esc(modTitle(n))}</div>${progressBar(mp.p)}</a>`; };

    setContext("Home", `Current: ${wkLabel(k)}: ${w.title}. ${w.math ? "Math: " + w.math.t + ". " : ""}Tasks: ${w.core.join("; ")}`);
    return `
      <section class="hero"><div class="hero-in">
        <div class="eyebrow">${fmtDate(t)}${Store.setting("simDate", "") ? " · simulated date (Settings)" : ""}</div>
        <h1>${esc(P.meta.title)}</h1>
        <p class="lead">${esc(P.meta.subtitle)} · ${fmtDayY(P.meta.start)} → ${fmtDayY(LAST.end)} · ${NWEEKS} dated weeks · 20 h a week · every resource free</p>
        <p class="hero-status">${status}</p>
        ${pb || `<div class="hero-prog">${progressBar(cp.p)}<span>${cp.p}% of the course complete</span></div>`}
      </div></section>
      <div class="home-grid">
        <div class="home-main">
          ${behindPanel()}
          <section class="panel cont">${cont}</section>
          <section class="panel">
            <div class="panel-h"><h2>${k === "0" ? "Setup: " : "This week: "}${esc(w.title)}</h2><a href="${learnHref(k)}">Open week ${icon("chevR")}</a></div>
            <p class="muted small">${esc(w.dates)}${w.review ? " · review week" : ""} · ${w.math ? "math first, then " : ""}${plural(WATCH[k].filter((v) => !v.opt && !v.math).length, "core video")} (${fmtH(coreVideoHours(k))} with the math) · ${wp.done}/${wp.total} steps done</p>
            ${progressBar(wp.p)}
            <ul class="mini-items">${items.map((it) => `<li class="${itemDone(k, it) ? "done" : ""}"><a href="${learnHref(k, it.slug)}"><span class="st">${icon("check")}</span>${icon(it.ic)}<span class="mi-t">${it.pre ? `<b>${esc(it.pre)}:</b> ` : ""}${esc(it.short || it.title)}</span><span class="mi-m">${esc(it.meta || "")}</span></a></li>`).join("")}</ul>
          </section>
          <section class="panel"><div class="panel-h"><h2>The ${UNITS.length} units</h2><a href="#/course">Course outline ${icon("chevR")}</a></div>
            ${PHASES.map(([ph2, label]) => `<h4 class="tl-phase">${esc(label)} <span class="muted small">until ${fmtDayY(phaseEnd(ph2))}</span></h4><div class="timeline">${ph2 === 1 ? tile(0) : ""}${phaseUnits(ph2).map((u) => tile(u.n)).join("")}</div>`).join("")}
          </section>
        </div>
        <aside class="home-side">
          <div class="stats">
            <a class="stat" href="#/library"><b>${watched}</b><span>of ${allCore.length} core videos</span></a>
            <a class="stat" href="#/assignments"><b>${asgDone}</b><span>of ${P.assignments.length} assignments</span></a>
            <a class="stat" href="#/scorecard"><b>${shipped}</b><span>of ${NWEEKS} weekly posts shipped</span></a>
            <a class="stat" href="#/dsa"><b>${dsaDone}</b><span>of ${probs.length} DSA problems</span></a>
            <a class="stat" href="#/flashcards"><b>${dc.due.length + dc.fresh.length}</b><span>flashcards due</span></a>
            <div class="stat"><b>${streak(Store.state.activity)}</b><span>day streak</span></div>
          </div>
          <section class="panel"><h3>${icon("cal")} Today · ${sched[0]} (${sched[1]})</h3><p>${esc(sched[2])}</p>
            <p class="small muted">20 h a week: 2 h each weekday, 5 h on Saturday and on Sunday. Daily extras, not counted: 15 min flashcards · 5 min journal · 30 min non-AI video.${k !== "0" && w.unit.phase === "season" ? " Interview season: interviews and DSA come first; the Phase 2 work runs at half pace." : ""} Bad week? Protect the math, the flashcards and the Saturday build; review weeks are your buffer.</p>
            <div class="btn-row"><a class="btn ghost sm" href="#/journal/${isoWeekKey(t)}">This week's journal</a><a class="btn ghost sm" href="#/flashcards">Review cards</a></div></section>
          ${k !== "0" && w.ship ? `<section class="panel"><h3>${icon("bolt")} Ship it this Sunday</h3><p class="small">${inl(w.ship)}</p><a class="btn ghost sm" href="${learnHref(k, "wrap")}">Self-check + post draft</a></section>` : ""}
          ${TOPICS.length ? `<section class="panel"><h3>${icon("flag")} Interview topic map</h3><p class="small">${TOPICS.filter((x) => Store.isChecked("tp:" + x.id)).length}/${TOPICS.length} topics ready to answer out loud · ${TOPICS.filter((x) => x.demand === "now").length} asked now · ${TOPICS.filter((x) => x.demand === "next").length} next wave</p><div class="btn-row"><a class="btn ghost sm" href="#/topics">Open the topic map</a><a class="btn ghost sm" href="#/companies">Company loops: what each lab tests</a></div></section>` : ""}
          ${k !== "0" ? `<section class="panel"><h3>${icon("bolt")} Sunday blank-file rebuild</h3><ul class="plain">
            ${a1 ? `<li>1 week ago: <a href="${learnHref(a1)}">${esc(W[a1].title)}</a></li>` : ""}${a4 ? `<li>4 weeks ago: <a href="${learnHref(a4)}">${esc(W[a4].title)}</a></li>` : ""}${!a1 && !a4 ? "<li>Your first rebuild is next Sunday.</li>" : ""}</ul>
            <p class="small muted">Empty file, timer on, no notes. Can't do it? Re-study it.</p></section>` : ""}
          ${redo}
          ${nonai ? `<section class="panel"><h3>Non-AI this month: ${esc(nonai.theme)}</h3>${nonai.videos.map(refRow).join("")}<p class="small muted">Extract: ${esc(nonai.extract)}</p></section>` : ""}
        </aside>
      </div>`;
  };

  function redoList() {
    const t = todayStr();
    const due = allProbs().filter((p) => { const s = Store.dsa(p.slug); return s.redo && s.redo <= t && !s.redone; });
    return due.length ? `<section class="panel"><h3>DSA redo list (due)</h3><div class="probs">${due.map(probRow).join("")}</div></section>` : "";
  }

  /* ---- course home */
  pages.course = function () {
    const cp = courseProg();
    const k = currentKey();
    const last = Store.setting("lastLearn", "");
    const resume = last && W[last.split("/")[0]] ? "#/learn/" + last : learnHref(k, resumeItem(k).slug);
    const nVids = WEEKS.reduce((s, kk) => s + WATCH[kk].length, 0);
    const nCore = WEEKS.reduce((s, kk) => s + WATCH[kk].filter((v) => !v.opt).length, 0);
    const hrs = WEEKS.reduce((s, kk) => s + coreVideoHours(kk), 0);
    const nDsa = allProbs().filter((p) => p.wk !== "0").length;
    const nTrack = P.assignments.filter((a) => a.track).length;
    const nChk = WEEKS.reduce((s, kk) => s + W[kk].chk.length, 0);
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
            ${n ? `<p class="small">${inl(u.goal)}</p>` : `<p class="small">Optional: set up your machine, repos, Anki and your 20-hour calendar before January 4.</p>`}
            <div class="meta-row small"><span>${icon("play")} ${nv} videos · ${fmtH(h)}</span><span>${icon("code")} ${plural(nA, "assignment")}</span>${ps.length ? `<span>${icon("tool")} ${ps.map((p) => esc(p.title.split(/[:(]/)[0].trim())).join(", ")}</span>` : ""}</div>
            <div class="wk-chips">${wks.map((kk) => { const wp = weekProg(kk); return `<a class="wk-chip${wp.p === 100 ? " done" : ""}${kk === k ? " cur" : ""}" href="${learnHref(kk)}"><span>${kk === "0" ? "Dec 14 – Jan 3" : "Week " + W[kk].n + " · " + esc(W[kk].dates.replace(/, \d{4}$/, "")) + (W[kk].review ? " · review" : "")}</span><b>${esc(W[kk].title)}</b><i style="width:${wp.p}%"></i></a>`; }).join("")}</div>
          </div></section>`;
    };
    return `
      <section class="hero"><div class="hero-in">
        <div class="eyebrow">Course</div>
        <h1>Become an AI Research Engineer, from scratch</h1>
        <p class="lead">${UNITS.length} units · ${NWEEKS} dated weeks, ${fmtDayY(P.meta.start)} → ${fmtDayY(LAST.end)} · 20 h a week · ${nCore} core videos (${Math.round(hrs)} h) + ${nVids - nCore} optional, each tagged Fix or Deepen · ${P.assignments.length} assignments (${nTrack} applied) · ${P.projects.length} projects · ${nDsa} DSA problems · ${nChk} self-check questions</p>
        ${paceBlock() || `<div class="hero-prog">${progressBar(cp.p)}<span>${cp.p}% complete</span></div>`}
        <a class="btn primary lg" href="${resume}">${icon("play")} ${cp.done ? "Resume" : "Start the course"}</a>
      </div></section>
      <section class="panel how"><h2>How every week works</h2>
        <div class="how-grid">
          <div>${icon("sigma")}<b>Math first</b><span>Each week opens with its math: short videos, problems by hand, then a tested math kit. The course part uses that math the same week.</span></div>
          <div>${icon("play")}<b>Videos, in order</b><span>Core videos cover the week. Optional ones are tagged <b>Fix</b> (stuck on a concept? watch this) or <b>Deepen</b> (to go further), each mapped to one concept in the <a href="#/depth">Depth library</a>.</span></div>
          <div>${icon("code")}<b>Assignment</b><span>From a blank file, with a starter kit: function stubs plus pytest tests against PyTorch, NumPy or the paper's numbers.</span></div>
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
      <nav class="crumbs"><a href="#/course">Course</a> › Unit ${n}</nav>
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
              <div class="meta-row small">${w.math ? `<span>${icon("sigma")} ${esc(w.math.t.split(":")[0])}</span>` : ""}<span>${icon("play")} ${core.length} videos · ${fmtH(coreVideoHours(kk))}</span>${a ? `<span>${icon("code")} ${esc(a.title)}</span>` : ""}${ta ? `<span><span class="tag track">Applied</span> ${esc(ta.title.split(":")[0])}</span>` : ""}<span>${icon("puzzle")} ${esc(w.dsa)}</span></div></div>${icon("chevR", "wr-go")}</a>`; }).join("")}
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
        return `<details class="ol-mod" data-mod="${n}" ${n === curMod ? "open" : ""}><summary><span class="ol-ring">${ring(mp.p)}</span><span class="ol-mt"><span class="ol-mn">${n === 0 ? "Setup · Dec 14 – Jan 3" : "Unit " + n + " · " + unitSpan(n)}</span><span class="ol-mtitle">${esc(modTitle(n))}</span></span>${icon("chevD", "ol-chev")}</summary>
          ${modWeeks(n).map((k) => olWeek(k, curK, curSlug)).join("")}</details>`; }).join("")}</div>
    </aside>`;
  }
  function olWeek(k, curK, curSlug) {
    const w = W[k], wp = weekProg(k), items = weekItems(k);
    const isCur = k === curK;
    const li = (it) => `<li><a class="ol-item${isCur && it.slug === curSlug ? " cur" : ""}${itemDone(k, it) ? " done" : ""}" href="${learnHref(k, it.slug)}" data-k="${k}" data-slug="${esc(it.slug)}"${isCur && it.slug === curSlug ? ' aria-current="page"' : ""}${it.short && it.short !== it.title ? ` title="${esc(it.title)}"` : ""}>
        <span class="st">${icon("check")}</span><span class="oi-ic">${icon(it.ic)}</span>
        <span class="oi-tx"><span class="oi-t">${it.pre ? `<b>${esc(it.pre)}:</b> ` : ""}${esc(it.short || it.title)}</span>${it.meta ? `<span class="oi-m">${esc(it.meta)}${it.t === "video" && it.ch ? " · " + esc(it.ch) : ""}</span>` : ""}</span></a></li>`;
    const core = items.filter((it) => !it.opt), opt = items.filter((it) => it.opt);
    const optOpen = isCur && opt.some((it) => it.slug === curSlug);
    const optHtml = opt.length ? `<li class="ol-opt"><details ${optOpen ? "open" : ""}><summary>${icon("plus")} Optional videos (${opt.length})</summary><ul>${opt.map(li).join("")}</ul></details></li>` : "";
    let at = core.map((it) => it.t).lastIndexOf("video");
    if (at < 0) at = 0;
    const html = core.map((it, i) => li(it) + (i === at ? optHtml : "")).join("");
    return `<details class="ol-wk" ${isCur ? "open" : ""}><summary><span class="ol-wn">${k === "0" ? "Setup" : "Week " + w.n}${w.review ? " · R" : ""}</span><span class="ol-wt">${esc(w.title)}</span><span class="ol-wp" data-k="${k}">${wp.done}/${wp.total}</span></summary><ul class="ol-items">${html}</ul></details>`;
  }
  function refreshOutline() {
    if (!$("#outline")) return;
    const cache = {};
    $$(".ol-item").forEach((a) => {
      const k = a.dataset.k; const items = cache[k] || (cache[k] = weekItems(k));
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
      <nav class="crumbs"><a href="#/course">Course</a> › ${k === "0" ? `<a href="${learnHref("0")}">Setup</a>` : `<a href="#/unit/${w.u}">Unit ${w.u}</a> › <a href="${learnHref(k)}">Week ${w.n}</a>`}${extra ? " › " + extra : ""}</nav></div>`;
  }
  let pagerK = null; // the week being shown: the pager names the week only when a link leaves it
  function pager(prev, next) {
    const l = (x, dir) => x ? `<a class="pg pg-${dir}" href="${learnHref(x.k, x.it.slug)}"><span class="pg-d">${dir === "prev" ? icon("chevL") + " Previous" : "Next " + icon("chevR")}</span><span class="pg-t">${esc(itemLabel(x.it))}</span>${x.k !== pagerK ? `<span class="pg-w">${wkLabel(x.k)}</span>` : ""}</a>` : "<span></span>";
    return `<nav class="pager">${l(prev, "prev")}${l(next, "next")}</nav>`;
  }

  pages.learn = function (arg) {
    const parts = arg.split("/");
    const k = parts[0];
    if (!W[k]) return notFound();
    const slug = parts.slice(1).join("/") || "overview";
    const items = weekItems(k);
    let idx = items.findIndex((it) => it.slug === slug);
    if (idx < 0) idx = 0;
    const it = items[idx];
    Store.setSetting("lastLearn", k + "/" + it.slug);
    const { prev, next } = neighbors(k, idx, items);
    pagerK = k;
    let body;
    switch (it.t) {
      case "math": body = lessonMath(k, prev, next); break;
      case "video": body = lessonVideo(k, it, items, prev, next); break;
      case "read": body = lessonRead(k, prev, next); break;
      case "asg": body = lessonAsg(k, it, prev, next); break;
      case "proj": body = lessonProj(k, it, prev, next); break;
      case "dsa": body = lessonDsa(k, prev, next); break;
      case "exit": body = lessonExit(k, prev, next); break;
      case "wrap": body = lessonWrap(k, prev, next); break;
      default: body = lessonOverview(k, items, next, prev);
    }
    return `<div class="learn">${outline(k, it.slug)}<div class="ol-scrim" data-ol-toggle></div><section class="lesson" id="lesson">${body}</section></div>`;
  };

  function lessonOverview(k, items, next, prev) {
    const w = W[k], wp = weekProg(k);
    const coreV = WATCH[k].filter((v) => !v.opt && !v.math), optV = WATCH[k].filter((v) => v.opt && !v.math);
    const mathV = WATCH[k].filter((v) => v.math && !v.opt), mathO = WATCH[k].filter((v) => v.math && v.opt);
    const a = findAssign(w.assignment), ta = findAssign(w.track), t2 = findAssign(w.track2);
    const ps = PROJ_BY_WEEK[k] || [];
    const wtp = TOPICS.filter((t) => t.week === k);
    const first = items.find((x) => x.t === "math") || items.find((x) => x.t === "video" && !x.opt) || items[1];
    setContext(`${wkLabel(k)}: ${w.title}`, `${w.unit ? "Unit " + w.u + ": " + w.unit.theme + "\n" : ""}${w.math ? "Math first: " + w.math.t + "\nProblems: " + (w.math.p || []).join("; ") + "\n" : ""}Tasks:\n- ${w.core.join("\n- ")}\nDone when: ${w.done || ""}\nVideos:\n- ${coreV.map((v) => v.title + " (" + v.ch + ")").join("\n- ")}\nAssignment: ${a ? a.title + " — " + a.goal : "-"}` + (ta ? `\nApplied-track assignment: ${ta.title} — ${ta.goal}` : "") + (t2 ? `\nAlso this week: ${t2.title} — ${t2.goal}` : ""));
    return `${crumbs(k)}
      <div class="ov-head">
        <div class="eyebrow">${dueText(k)}</div>
        <h1>${esc(w.title)}${w.review ? ' <span class="tag opt">Review week</span>' : ""}</h1>
        <p class="lead">${k === "0" ? "Optional: set up your machine and your 20-hour calendar before January 4. Week 1 restarts Vizuara's neural networks from lecture 1, with the math beside it." : `${esc(phaseName(w.unit.phase))} · Unit ${w.u}: ${esc(w.unit.theme)}`}</p>
        <div class="meta-row">${w.math ? `<span>${icon("sigma")} math: ${plural(mathV.length, "video")} + ${plural((w.math.p || []).length, "problem")}</span>` : ""}<span>${icon("play")} ${plural(coreV.length, "core video")} · ${fmtH(coreVideoHours(k))} with the math</span>${optV.length + mathO.length ? `<span>+ ${optV.length + mathO.length} optional</span>` : ""}${a ? `<span>${icon("code")} assignment ≈ ${a.hours} h</span>` : ""}${ta ? `<span>${icon("code")} applied track ≈ ${ta.hours} h</span>` : ""}${t2 ? `<span>${icon("code")} + ${esc(t2.title.split(":")[0])}</span>` : ""}<span>${icon("puzzle")} ${esc(w.dsa)}</span></div>
        <div class="hero-prog">${progressBar(wp.p)}<span>${wp.done}/${wp.total} steps</span></div>
        ${first ? `<a class="btn primary" href="${learnHref(k, first.slug)}">${icon("play")} ${wp.done ? "Continue" : "Start"} this week</a>` : ""}
      </div>
      ${w.math ? `<section class="panel mathbox"><div class="panel-h"><h2>${icon("sigma")} Math first: ${esc(w.math.t)}</h2><a href="${learnHref(k, "math")}">Open ${icon("chevR")}</a></div>
        <p>${inl(w.math.why)}</p>
        ${mathV.length ? videoList(k, mathV) : ""}
        ${(w.math.p || []).length ? `<h3>Problems, by hand</h3>${w.math.p.map((p, i) => mathProbRow(k, i, p)).join("")}` : ""}
        ${mathO.length ? `<details class="optlist"><summary>${icon("plus")} Fix and Deepen videos for this math (${mathO.length})</summary>${videoList(k, mathO)}</details>` : ""}
        ${w.math.kit ? `<p class="small">${icon("code")} Math kit with tests: <a href="${learnHref(k, "math")}"><code>${esc(w.math.kit)}/</code></a></p>` : ""}</section>` : ""}
      <section class="panel"><h2>This week you will</h2>${w.core.map((c, i) => chk(w.tid(i), inl(c))).join("")}
        ${w.stretch.length ? `<h3>Stretch (only if you're ahead)</h3>${w.stretch.map((c, i) => chk(w.sid(i), inl(c))).join("")}` : ""}
        ${w.done ? `<div class="done-when">${icon("flag")}<div><b>Done when:</b> ${inl(w.done)}</div></div>` : ""}</section>
      ${coreV.length || optV.length ? `<section class="panel"><h2>${w.math ? "Course videos, in order" : "Videos, in order"}</h2>
        ${coreV.length ? videoList(k, coreV) : '<p class="muted">No core course videos this week: it is all building.</p>'}
        ${optV.length ? `<details class="optlist"><summary>${icon("plus")} Optional videos (${optV.length}): Fix if you're stuck, Deepen to go further</summary>${videoList(k, optV)}</details>` : ""}</section>` : ""}
      ${readings(k).length ? `<section class="panel"><div class="panel-h"><h2>Readings</h2><a href="${learnHref(k, "read")}">Open ${icon("chevR")}</a></div>${readingsList(readings(k))}</section>` : ""}
      ${a || ta || t2 || ps.length ? `<section class="panel"><h2>Build</h2><div class="build-links">
        ${a ? `<a class="blink" href="${learnHref(k, "asg")}">${icon("code")}<span><b>Assignment</b>${esc(a.title)}</span></a>` : ""}
        ${ta ? `<a class="blink" href="${learnHref(k, "asg2")}">${icon("code")}<span><b>Applied track</b>${esc(ta.title)}</span></a>` : ""}
        ${t2 ? `<a class="blink" href="${learnHref(k, "asg3")}">${icon("code")}<span><b>${t2.track ? "Applied track" : "Also this week"}</b>${esc(t2.title)}</span></a>` : ""}
        ${ps.map((p) => `<a class="blink" href="${learnHref(k, "p/" + p.id)}">${icon("tool")}<span><b>${KIND[p.kind]}</b>${esc(p.title)}</span></a>`).join("")}</div></section>` : ""}
      ${["43", "44", "45", "46"].includes(k) && (P.flagshipPlans || []).length ? `<section class="panel"><div class="panel-h"><h2>${icon("flag")} Flagship experiment plans</h2><a href="#/flagship">Open ${icon("chevR")}</a></div><p class="small">Four worked example plans, each with baselines, three ablations, seeds, compute on 12 GB and a success criterion:</p><ul class="small">${P.flagshipPlans.map((f) => `<li><b>${esc(f.spike)}:</b> ${inl(f.q)}</li>`).join("")}</ul></section>` : ""}
      ${wtp.length ? `<section class="panel"><div class="panel-h"><h2>Interview topics this week</h2><a href="#/topics">Topic map ${icon("chevR")}</a></div><div class="topic-chips">${wtp.map((t) => `<a class="chip" href="#/topics/${t.id}">${demandTag(t.demand)} ${esc(t.t)}</a>`).join("")}</div></section>` : ""}
      ${k !== "0" ? `<section class="panel"><div class="panel-h"><h2>${icon("check")} Sunday: self-check + ship it</h2><a href="${learnHref(k, "wrap")}">Open ${icon("chevR")}</a></div><p class="small">${plural(w.chk.length, "question")}; a missed one links to its Fix videos.${w.ship ? ` Ship: ${inl(w.ship)}` : ""}</p></section>` : ""}
      <section class="panel method"><h3>How to use this week</h3><ol><li><b>Math first</b> (Monday): the math videos, then the problems by hand.</li><li><b>Watch the course videos once</b> with a paper notebook (1.25× is fine): draw the shapes, don't code along.</li><li><b>Within 24 hours</b>, close the video and rebuild from a blank file.</li><li><b>Stuck for 20+ minutes?</b> Open a Fix video for that concept, or ask the tutor about that one idea.</li><li><b>Sunday:</b> the self-check, then ship one small post.</li></ol></section>
      ${pager(prev, next)}`;
  }

  function lessonMath(k, prev, next) {
    const w = W[k], m = w.math;
    const mv = WATCH[k].filter((v) => v.math && !v.opt), mo = WATCH[k].filter((v) => v.math && v.opt);
    setContext(`Math: ${m.t}`, `Week: ${wkLabel(k)}: ${w.title}\nWhy: ${m.why}\nProblems:\n- ${(m.p || []).join("\n- ")}\nWorked answers (don't reveal one unless I ask):\n- ${((P.solutions || {})[k] || []).map((x) => x[1].replace(/\n/g, " ")).join("\n- ")}\nVideos:\n- ${mv.map((v) => v.title).join("\n- ")}`);
    return `${crumbs(k, "Math")}
      <div class="eyebrow">Math first · ${wkLabel(k)}</div><h1 class="lesson-title">${esc(m.t)}</h1>
      <div class="callout">${icon("sigma")}<div><b>Why this math, this week</b><p>${inl(m.why)}</p></div></div>
      ${mv.length ? `<section class="panel"><h2>Math videos, in order</h2>${videoList(k, mv)}</section>` : ""}
      ${(m.p || []).length ? `<section class="panel"><h2>Problems: by hand first</h2>${m.p.map((p, i) => mathProbRow(k, i, p)).join("")}<p class="small muted">Paper and pencil first, then check the numbers in NumPy. Then open the worked answer and compare; where a video works the derivation on screen, its chip is inside. Stuck for 20 minutes? Open the Fix videos below.</p></section>` : ""}
      ${mo.length ? `<section class="panel"><h2>Fix and Deepen</h2><p class="small muted"><b>Fix:</b> watch it only if you're stuck on that concept. <b>Deepen:</b> after the week, to go further. Every concept has a page in the <a href="#/depth">Depth library</a>.</p>${videoList(k, mo)}</section>` : ""}
      <div class="btn-row">${askBtn("Explain this math", `Explain "${m.t}" from intuition to the formulas, with a small numeric example and the shapes. I'm stuck on: `, "explain")}${askBtn("Give me a practice problem", `Give me one practice problem on "${m.t}" at the level of: ${(m.p || []).join(" | ")}. Don't show the solution until I answer.`, "quiz")}${askBtn("Check my working", `Check my working on this problem about "${m.t}":\n\n`, "review")}</div>
      ${m.kit ? `<p class="small muted">The math kit covers the whole unit's math: do the functions this week's problems use now, and have every test green by the unit's review week.</p>${kitBlock(m.kit)}` : ""}
      ${pager(prev, next)}`;
  }

  function lessonVideo(k, it, items, prev, next) {
    const w = W[k];
    const same = items.filter((x) => x.t === "video" && x.opt === it.opt);
    const pos = same.indexOf(it) + 1;
    setContext(`Video: ${it.title}`, `Week: ${wkLabel(k)}: ${w.title}\nVideo: ${it.title} by ${it.ch} (${dur(it.sec)})\nWhy watch: ${it.note}\nWeek tasks: ${w.core.join("; ")}\nMy notes: ${Store.getText("note:y:" + it.id)}`);
    return `${crumbs(k, `<span>${it.opt ? "Optional video" : "Video " + pos}</span>`)}
      <h1 class="lesson-title">${esc(it.title)}</h1>
      <div class="meta-row"><span>${esc(it.ch)}</span><span>${icon("clock")} ${dur(it.sec)}</span>${it.math ? '<span class="tag math">Math</span>' : ""}<span class="tag ${it.opt ? "opt" : "core"}">${it.opt ? "Optional" : "Core"}</span><span>${it.opt ? "Optional" : "Core"} video ${pos} of ${same.length}</span></div>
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
      <div class="eyebrow">Week wrap-up · ${k === "0" ? "before Jan 4" : "due " + fmtDay(w.end)}</div><h1 class="lesson-title">${k === "0" ? "Done when…" : "Self-check, ship it, done"}</h1>
      ${w.done ? `<div class="done-when big">${icon("flag")}<div><b>Done when:</b> ${inl(w.done)}</div></div>` : ""}
      ${selfCheck(k)}
      ${shipCard(k)}
      <section class="panel"><h2>Deep-dive checklist</h2>${steps.map((t, i) => chk(w.dd(i), esc(t))).join("")}</section>
      <section class="panel"><h2>Check yourself further</h2>
        <div class="btn-row">${askBtn("Quiz me on this week", `Quiz me on this week's topic: ${w.title}. Ask one question at a time and tell me what to re-study.`, "quiz", "primary")}
        ${askBtn("Mock interview round", `Run a 15-minute mock interview round on: ${w.title}.`, "interviewer")}
        ${askBtn("Explain what I missed", `Here is what I still don't understand about "${w.title}": `, "explain")}</div>
        <p class="small muted">Then write the week up in your journal: predictions vs results, open questions, the cards you added.</p>
        <a class="btn ghost sm" href="#/journal/${isoWeekKey(w.start < "2026-12-14" ? "2026-12-14" : w.start)}">Open the journal for this week</a></section>
      ${a1 || a4 ? `<section class="panel"><h3>This Sunday's blank-file rebuild</h3><ul class="plain">${a1 ? `<li>1 week ago: <a href="${learnHref(a1)}">${esc(W[a1].title)}</a></li>` : ""}${a4 ? `<li>4 weeks ago: <a href="${learnHref(a4)}">${esc(W[a4].title)}</a></li>` : ""}</ul></section>` : ""}
      <section class="panel done-box">${chk("wk:" + k + ":wrap", "<strong>I meet the done-when bar for this week</strong>")}</section>
      ${pager(prev, next)}`;
  }

  /* ---- projects */
  function projCard(p) {
    const pp = projProg(p);
    return `<a class="pcard" href="#/project/${p.id}">
      <div class="pc-top"><span class="badge ${p.kind}">${KIND[p.kind]}</span><span class="pc-wk">${weeksLabel(p.weeks)}</span></div>
      <h3>${esc(p.title)}</h3>
      <p>${esc(p.why.split(/(?<=\.)\s/)[0])}</p>
      ${p.target && p.target.length ? `<div class="pc-target">${icon("flag")}<span>${inl(p.target[0])}</span></div>` : ""}
      <div class="pc-foot">${progressBar(pp.p)}<span>${pp.done}/${pp.total} milestones${(p.kits || []).length ? " · starter kit" : ""}</span></div></a>`;
  }
  pages.projects = function () {
    setContext("Projects", P.projects.map((p) => `${p.title} (${KIND[p.kind]}, ${weeksLabel(p.weeks)})`).join("\n"));
    return `<section class="page-head"><div class="eyebrow">Projects</div><h1>The Karpathy path</h1>
        <p class="lead">${P.projects.length} projects. Each is built from a blank file, checked against a reference number (a paper's result or a library's output), then taught in public. They appear inside the weeks they belong to, next to the videos.</p></section>
      <section class="panel"><h2>The Karpathy way</h2><ol class="kway">${P.karpathyWay.map((x) => `<li>${inl(x)}</li>`).join("")}</ol></section>
      ${["build", "replicate", "classic", "flagship"].map((kind) => { const ps = P.projects.filter((p) => p.kind === kind); return ps.length ? `<h2 class="sec-h">${KIND[kind]}${kind === "classic" ? "" : "s"}</h2><div class="pgrid">${ps.map(projCard).join("")}</div>` : ""; }).join("")}`;
  };
  pages.project = function (id) {
    const p = findProject(id);
    if (!p) return notFound();
    const pp = projProg(p);
    setContext(`Project: ${p.title}`, `Why: ${p.why}\nBuild: ${p.build.join("; ")}\nTargets: ${p.target.join("; ")}`);
    return `<nav class="crumbs"><a href="#/projects">Projects</a> › ${esc(p.title)}</nav>
      <section class="page-head"><span class="badge ${p.kind}">${KIND[p.kind]}</span><h1>${esc(p.title)}</h1><p class="lead">${inl(p.why)}</p>
        <div class="meta-row">${p.weeks.map((kk) => `<a class="chip" href="${learnHref(kk, "p/" + p.id)}">${icon("cal")} ${wkLabel(kk)}</a>`).join("")}${p.repo ? `<span class="chip">${icon("code")} <code>${esc(p.repo)}</code></span>` : ""}</div>
        <div class="hero-prog">${progressBar(pp.p)}<span>${pp.done}/${pp.total} milestones</span></div></section>
      ${projectBody(p)}`;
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
      return `<tr><td><a href="#dsa-u${u.n}">Unit ${u.n}</a> <span class="muted small">${unitSpan(u.n)}</span></td><td>${d}/${ps.length}</td><td>${cum} / ${target(u.n)}</td><td class="pcell">${progressBar(pct(d, ps.length))}</td></tr>`;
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
    setContext("Drills: ML coding, practical coding, system design", P.mlDrills.map((d) => d.t + ": " + d.spec).join("\n"));
    const asgForKit = (kit) => P.assignments.find((a) => asgKits(a).includes(kit));
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Drills</h1>
        <p class="lead">ML coding drills: one a week once its week arrives, from a blank file, timed. Practical coding (OpenAI/Anthropic style) and ML system design: from unit 7, daily in the interview season.</p></section>
      <section class="panel"><h2>ML coding drills</h2>
        <div class="tablewrap"><table class="drills"><thead><tr><th>Drill</th><th>Target</th><th>Best</th><th>Timer</th><th></th></tr></thead><tbody>
        ${P.mlDrills.map((d) => { const s = Store.drill(d.id); const a = d.kit && asgForKit(d.kit); return `<tr><td><strong>${esc(d.t)}</strong><div class="small muted">${esc(d.spec)}</div>
          <div class="small">From ${W[d.wk] ? `<a href="${learnHref(d.wk)}">${wkLabel(d.wk)}</a>` : "week " + esc(d.wk || "")} · stuck? re-watch ${MD.videoLink(d.ref)}${a ? ` · <a href="#/assignment/${a.id}">tests in the kit</a>` : ""}</div></td>
          <td>${d.min} min</td><td>${s.best ? fmtSec(s.best) : "—"}<div class="small muted">${s.attempts || 0} attempts</div></td>
          <td><div class="timer" data-timer="drill:${d.id}" data-min="${d.min}" data-record="${d.id}"></div></td>
          <td>${askBtn("Review", `Review my timed attempt at the drill "${d.t}" (spec: ${d.spec}):\n\n\`\`\`python\n\n\`\`\``, "review")}</td></tr>`; }).join("")}
        </tbody></table></div></section>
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
          ${(t.videos || []).length ? `<div class="vchips">${t.videos.map(vchip).join("")}</div>` : ""}
          <h4>Answer out loud</h4><ol class="topic-q">${t.ask.map((q) => `<li>${inl(q)}</li>`).join("")}</ol>
          <div class="btn-row">${askBtn("Interview me on this", `Interview me on "${t.t}" like an interviewer at a frontier lab or an AI-engineering team. Start with: ${t.ask[0]} Then follow up on my answers one question at a time; push for numbers, trade-offs and production details.`, "interviewer", "primary")}
            ${askBtn("Explain it", `Explain "${t.t}" from intuition to math to production trade-offs. Then check me with: ${t.ask.join(" | ")}`, "explain")}</div>
          ${chk("tp:" + t.id, "I can answer these out loud, without notes")}
        </div></details>`;
    };
    const filters = [["all", "All", T.length], ["now", "Asked now", cnt("now")], ["next", "Next wave", cnt("next")], ["core", "Core", cnt("core")], ["todo", "Not ready yet", T.length - ready]];
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Interview topic map</h1>
        <p class="lead">${T.length} topics that AI research-engineer and AI-engineer interviews ask about, each linked to the week that teaches it, its from-scratch kit, videos, a timed drill or design, and a flashcard deck. ${ready}/${T.length} marked ready.</p>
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
        <div class="tablewrap"><table class="co-rounds"><thead><tr><th>Round</th><th>What it tests</th><th>Prepare here</th></tr></thead><tbody>
          ${c.rounds.map((r) => `<tr><td><strong>${esc(r.r)}</strong></td><td>${inl(r.what)}</td><td>${r.prep.map(([t, h]) => `<a class="chip" href="${esc(h)}">${esc(t)}</a>`).join(" ")}</td></tr>`).join("")}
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

  /* ---- flashcards */
  const fcState = { deck: "All", current: null, shown: false };
  pages.flashcards = function () {
    const decks = ["All"].concat(Array.from(new Set(allCards().map((c) => c.d))));
    const { due, fresh, all } = dueCards(fcState.deck);
    const queue = due.concat(fresh);
    if (!fcState.current || !queue.find((c) => c.id === fcState.current)) { fcState.current = queue.length ? queue[0].id : null; fcState.shown = false; }
    const card = all.find((c) => c.id === fcState.current);
    setContext("Flashcards", card ? "Current card: " + card.q : "Flashcards page");
    return `<section class="page-head"><div class="eyebrow">Practice</div><h1>Flashcards</h1><p class="lead">Spaced repetition, 15 minutes a day. Space shows the answer; 1–4 grade it.</p></section>
      <div class="panel row"><label>Deck <select id="fc-deck">${decks.map((d) => `<option ${d === fcState.deck ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>
        <span>Due: <strong>${due.length}</strong> · New today: <strong>${fresh.length}</strong> · Total: ${all.length}</span>
        <span class="grow"></span><span class="small muted">Review streak: ${streak(Store.state.reviews)} days</span></div>
      <div class="panel fc">${card ? `
        <span class="pill">${esc(card.d)}</span>
        <div class="fc-q">${inl(card.q)}</div>
        ${fcState.shown ? `<div class="fc-a">${inl(card.a)}</div>
          <div class="fc-grades"><button data-grade="0" class="btn bad">Again</button><button data-grade="3" class="btn ghost">Hard</button><button data-grade="4" class="btn good">Good</button><button data-grade="5" class="btn ghost">Easy</button></div>`
          : `<p class="small muted">Answer out loud (or on paper) first.</p><button id="fc-show" class="btn primary">Show answer (space)</button>`}
        <p>${askBtn("Explain this card deeper", `Explain this flashcard more deeply and give me a related harder question: Q: ${card.q} A: ${card.a}`, "explain")}</p>`
        : `<p>Nothing due. Add 5–10 cards for today's topic below.</p>`}</div>
      <div class="two-col">
        <section class="panel"><h3>Add a card</h3>
          <label>Deck <input id="fc-new-d" list="fc-decks" value="${esc(fcState.deck === "All" ? "DL" : fcState.deck)}"><datalist id="fc-decks">${decks.slice(1).map((d) => `<option value="${esc(d)}">`).join("")}</datalist></label>
          <label>Question <textarea id="fc-new-q" rows="2"></textarea></label>
          <label>Answer <textarea id="fc-new-a" rows="3"></textarea></label>
          <button id="fc-add" class="btn primary">Add card</button></section>
        <section class="panel"><h3>Anki export / settings</h3>
          <p class="small">Prefer real Anki? Export all cards as a tab-separated file and import it in Anki (File → Import).</p>
          <button id="fc-export" class="btn ghost">Download cards.txt for Anki</button>
          <label>New cards per day <input id="fc-newday" type="number" min="0" max="100" value="${Store.setting("newPerDay", 10)}"></label>
          <h4>Your cards (${Store.state.customCards.length})</h4>
          <div class="mycards">${Store.state.customCards.map((c) => `<div class="small">${esc(c.d)} · ${esc(c.q)} <button class="btn ghost xs" data-delcard="${esc(c.id)}">✕</button></div>`).join("") || '<p class="small muted">None yet.</p>'}</div></section>
      </div>`;
  };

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
    more("DSA: pattern lectures", Object.values(P.dsaLearn || {}).flat());
    more("DSA: problem solutions", Object.values(P.dsaVideo || {}), true);
    const channels = Array.from(new Set(Object.values(P.lib).map((x) => x[1]))).map((c) => [c, Object.values(P.lib).filter((x) => x[1] === c).length]).sort((a, b) => b[1] - a[1]);
    const total = Object.keys(P.lib).length;
    const watched = Object.keys(P.lib).filter((id) => Store.isChecked("y:" + id)).length;
    const row = (x) => { const L = lib(x.id); const d = Store.isChecked("y:" + x.id);
      return `<div class="lrow${d ? " done" : ""}" data-st="y:${esc(x.id)}" data-f="${esc((L[0] + " " + L[1] + " " + (x.k ? wkShort(x.k) : "")).toLowerCase())}" data-ch="${esc(L[1])}" data-opt="${x.opt ? 1 : 0}">
        <input type="checkbox" title="Watched" aria-label="Watched" data-check="y:${esc(x.id)}" ${d ? "checked" : ""}>
        <a class="lr-t" href="${ytUrl(x.id)}" data-play="${esc(x.id)}">${esc(L[0])}</a>
        <span class="lr-m">${esc(L[1])}${L[2] ? " · " + dur(L[2]) : ""}</span>
        ${x.k ? `<a class="chip sm${x.opt ? " opt" : ""}" href="${learnHref(x.k, "v/" + x.id)}" title="${x.opt ? "Optional in" : "Core in"} ${wkLabel(x.k)}">${wkShort(x.k)}</a>` : ""}</div>`; };
    const refs = Object.keys(P.videos).filter((k) => ["playlist", "channel"].includes(P.videos[k].k));
    setContext("Video library", `${total} videos. Channels: ` + channels.slice(0, 20).map((c) => c[0]).join(", "));
    return `<section class="page-head"><div class="eyebrow">Library</div><h1>Video library</h1>
        <p class="lead">Every video in the course, ${watched}/${total} watched. Click a title to play it here; the week tag opens it inside the course. Looking for one concept? The <a href="#/depth">Depth library</a> groups the Fix and Deepen videos by concept.</p></section>
      <div class="panel filters">
        <input id="lib-q" type="search" placeholder="Search titles, channels, weeks (e.g. “attention”, “Vizuara”, “W12”)…">
        <select id="lib-ch"><option value="">All channels</option>${channels.map(([c, n]) => `<option value="${esc(c)}">${esc(c)} (${n})</option>`).join("")}</select>
        <select id="lib-st"><option value="">All</option><option value="todo">Not watched</option><option value="done">Watched</option></select>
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
    return `<article class="prose">${MD.render(s.md)}</article>`;
  };

  /* ---- non-AI */
  pages.nonai = function () {
    setContext("Non-AI learning", P.nonAI.map((n) => `${monthLabel(n.m)}: ${n.theme}`).join("\n"));
    return `<section class="page-head"><div class="eyebrow">Beyond AI</div><h1>Non-AI learning</h1><p class="lead">One video theme per calendar month of 2027, about 30 minutes a day, not counted in the 20 hours.</p></section>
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
          <select name="stage">${STAGES.map((s) => `<option>${s}</option>`).join("")}</select>
          <input name="next" placeholder="Next step / date"><button class="btn primary">Add</button></form>
        <div class="tablewrap"><table><thead><tr><th>Company</th><th>Role</th><th>Location</th><th>Referral</th><th>Stage</th><th>Next</th><th></th></tr></thead><tbody>
        ${apps.map((a, i) => `<tr><td>${a.link ? ext(a.link, esc(a.company)) : esc(a.company)}</td><td>${esc(a.role)}</td><td>${esc(a.loc)}</td><td>${esc(a.referral)}</td>
          <td><select data-appstage="${i}">${STAGES.map((s) => `<option ${s === a.stage ? "selected" : ""}>${s}</option>`).join("")}</select></td><td><input data-appnext="${i}" value="${esc(a.next || "")}"></td><td><button class="btn ghost xs" data-appdel="${i}">✕</button></td></tr>`).join("") || '<tr><td colspan="7" class="muted">No applications yet. Practice wave: unit 5 (summer 2027). Real wave: applications open in unit 7 (from Sep 13, 2027); loops run in the interview season (Nov 22, 2027 – Feb 27, 2028).</td></tr>'}
        </tbody></table></div></section>
      <section class="panel"><h3>8 STAR stories (start in unit 6, Aug 2027, with real numbers from work)</h3>
        <div class="two-col">${P.star.map((s, i) => `<div><h4>${esc(s)}</h4><textarea class="note" data-text="star:${i}" placeholder="Situation · Task · Action · Result (numbers!)">${esc(Store.getText("star:" + i))}</textarea>
          ${askBtn("Practice this story", `Ask me the behavioral question for a "${s}" story, listen to my answer, then critique it on the STAR structure and impact numbers.`, "interviewer")}</div>`).join("")}</div></section>
      <section class="panel"><h3>"Why this company" (one page each)</h3>
        <div class="two-col">${["Anthropic", "OpenAI", "Google DeepMind", "Meta"].map((c) => `<div><h4>Why ${c}?</h4><textarea class="note" data-text="why:${c}" placeholder="Their recent papers/products · your related project · what you'd work on">${esc(Store.getText("why:" + c))}</textarea></div>`).join("")}</div></section>
      ${tail ? `<section class="panel prose">${MD.render("## Careers pages" + tail)}</section>` : ""}`;
  };

  /* ---- flagship */
  const DOMAINS = ["Post-training/RL", "Pretraining", "Inference/GPU", "Interp", "Evals", "Distributed/Systems"];
  const CRIT = ["Enjoyment", "Result quality", "Hiring demand", "Fit with target teams", "Fit on 12 GB"];
  pages.flagship = function () {
    const sp = Store.state.spike;
    const totals = DOMAINS.map((d) => CRIT.reduce((s, c) => s + (+(sp[d + "|" + c] || 0)), 0));
    const best = Math.max(...totals);
    setContext("Flagship & spike decision", "Flagship examples: " + P.flagships.map((f) => f.spike + ": " + f.idea).join("; ") + "\nExample plans:\n" + (P.flagshipPlans || []).map((f) => `- ${f.spike}: ${f.q} Baselines: ${f.base} Ablations: ${f.abl.join(" | ")}`).join("\n") + "\nProposal draft:\n" + Store.getText("proposal"));
    return `<section class="page-head"><div class="eyebrow">Career</div><h1>Spike decision and flagship</h1><p class="lead">Decide your spike by Oct 31, 2027 (week 43), then build one original project that shows research taste (unit 8, weeks 44–46).</p></section>
      <section class="panel"><h3>Spike scorer (1–5 each)</h3><div class="tablewrap"><table><thead><tr><th>Domain</th>${CRIT.map((c) => `<th>${esc(c)}</th>`).join("")}<th>Total</th></tr></thead><tbody>
        ${DOMAINS.map((d, i) => `<tr class="${totals[i] === best && best > 0 ? "best" : ""}"><td><strong>${esc(d)}</strong></td>${CRIT.map((c) => `<td><select data-spike="${esc(d + "|" + c)}">${["", 1, 2, 3, 4, 5].map((v) => `<option ${String(sp[d + "|" + c] || "") === String(v) ? "selected" : ""}>${v}</option>`).join("")}</select></td>`).join("")}<td><strong>${totals[i]}</strong></td></tr>`).join("")}
      </tbody></table></div><p class="small muted">Input: your unit-6 spike notes (enjoyment, results, how your weekly posts landed).</p></section>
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
        <td>${posts} / ${wks.length}</td><td>${cum} <span class="muted">(${s.dsa})</span></td><td>${qs.filter((v) => v === "ok").length}/${qs.length}</td><td>${chk(`u${n}:exit`, "")}${unitOf(n).phase === "season" ? chk("offer", "Offer") : ""}</td></tr>`; }).join("")}
      </tbody></table></div>
      ${tail ? `<section class="panel prose">${MD.render("## Rules for falling behind" + tail)}</section>` : ""}`;
  };

  /* ---- journal */
  pages.journal = function (key) {
    const t = todayStr();
    key = key || isoWeekKey(t);
    const keys = [];
    const d = parseD(P.setup.start), end = parseD(LAST.end);
    while (d <= end) { const k = isoWeekKey(ymd(d)); if (!keys.includes(k)) keys.push(k); d.setDate(d.getDate() + 7); }
    if (!keys.includes(key)) keys.push(key);
    const tpl = `# ${key}\n\n## What I learned\n- \n\n## Predictions vs results\n| Experiment | Predicted | Got | Why |\n|---|---|---|---|\n\n## Today's "why" question\n- \n\n## Open questions\n- \n\n## Cards added\n- \n`;
    const val = Store.journal(key);
    setContext("Journal " + key, val || "(empty)");
    return `<section class="page-head"><div class="eyebrow">Track</div><h1>Learning journal</h1></section>
      <div class="panel row"><label>Week <select id="jr-week">${keys.map((k) => `<option ${k === key ? "selected" : ""}>${k}</option>`).join("")}</select></label>
        <span class="grow"></span><button class="btn ghost" id="jr-dl">Download ${key}.md</button><button class="btn ghost" id="jr-all">Download all</button></div>
      <div class="two-col">
        <section class="panel"><textarea id="jr-text" class="tall mono" data-journal="${key}">${esc(val || tpl)}</textarea><p class="small muted">Autosaves. Copy into journal/${key}.md in your repo on Sundays.</p></section>
        <section class="panel"><h3>Preview</h3><div class="prose" id="jr-prev">${MD.render(val || tpl)}</div></section>
      </div>`;
  };

  /* ---- settings */
  pages.settings = function () {
    setContext("Settings", "");
    return `<section class="page-head"><div class="eyebrow">Settings</div><h1>Settings and data</h1></section>
      <section class="panel"><h3>Backup / sync</h3><p class="small">All progress lives in this browser. Export a JSON backup regularly (or commit it to a private repo). API keys are never exported.</p>
        <div class="btn-row"><button class="btn primary" id="st-export">Export progress (.json)</button> <label class="btn ghost">Import… <input type="file" id="st-import" accept=".json" hidden></label>
        <button class="btn ghost danger" id="st-reset">Reset all progress</button></div></section>
      <section class="panel"><h3>Appearance</h3><div class="btn-row"><button class="btn ghost" data-set-theme="light">${icon("sun")} Light</button><button class="btn ghost" data-set-theme="dark">${icon("moon")} Dark</button></div></section>
      <section class="panel"><h3>Date</h3><p class="small">Preview the site on a different day (e.g. 2027-03-10) to see the due dates and the pace bar move. Leave empty for today.</p>
        <div class="btn-row"><input type="date" id="st-date" value="${esc(Store.setting("simDate", ""))}"> <button class="btn ghost" id="st-date-clear">Use today</button></div></section>
      <section class="panel"><h3>AI Tutor</h3><p class="small">Open the AI Tutor (bottom right, or Ctrl+/) → ⚙ to choose a provider. Free options: Google Gemini's free tier, or Ollama running locally.</p><button class="btn primary" id="st-tutor">Open tutor</button></section>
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
          ${dc.length ? `<h4>Full courses</h4><ul class="dcourses">${dc.map((x) => `<li>${ext(x.u, esc(x.t))}${x.n ? ` <span class="small muted">· ${esc(x.n)}</span>` : ""}</li>`).join("")}</ul>` : ""}
          ${cs.map(card).join("")}</section>`; }).join("")}`;
  };

  function notFound() { setContext("Not found", ""); return `<section class="page-head"><h1>Not found</h1><p><a href="#/">Back to home</a></p></section>`; }

  /* ------------------------------------------------------------ video pop-up */
  function openVideo(id) {
    const L = lib(id), where = VW[id] && VW[id][0];
    const m = $("#vmodal");
    m.innerHTML = `<div class="vm-back" data-vm-close></div>
      <div class="vm-box" role="dialog" aria-modal="true" aria-label="${esc(L[0])}">
        <div class="vm-head"><div><div class="vm-title">${esc(L[0])}</div><div class="vm-sub">${esc(L[1])}${L[2] ? " · " + dur(L[2]) : ""}</div></div><button class="icon-btn" data-vm-close aria-label="Close">${icon("x")}</button></div>
        ${player(id, true)}
        <div class="vm-foot">${watchBtn(id)}<span class="grow"></span>${where ? `<a class="btn ghost" href="${learnHref(where.key, "v/" + id)}">${icon("list")} Open in the course</a>` : ""}<a class="btn ghost" href="${ytUrl(id)}" target="_blank" rel="noopener">${icon("ext")} YouTube</a></div>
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
  }

  /* ------------------------------------------------------------ header + router */
  function header() {
    const sec = (id) => { const s = P.sections.find((x) => x.id === id); return s ? `<a href="#/s/${id}">${esc(s.title.replace(/^\d+ · /, ""))}</a>` : ""; };
    return `<div class="top-in">
      <button class="icon-btn menu-btn" data-menu aria-label="Menu">${icon("menu")}</button>
      <a class="brand" href="#/"><span class="logo">${icon("play")}</span><span class="brand-t">RE Plan <b>2027–28</b></span></a>
      <nav class="topnav" aria-label="Main">
        <a href="#/" data-nav="home">Home</a>
        <a href="#/course" data-nav="course">Course</a>
        <a href="#/projects" data-nav="projects">Projects</a>
        <a href="#/assignments" data-nav="assignments">Assignments</a>
        <a href="#/dsa" data-nav="dsa">DSA</a>
        <details class="dd"><summary data-nav="practice">Practice ${icon("chevD")}</summary><div class="dd-panel"><a href="#/companies">Company loops: Google DeepMind, Meta, OpenAI, Anthropic</a><a href="#/topics">Topic map: every interview topic</a><a href="#/drills">Drills: ML coding, practical, system design</a><a href="#/flashcards">Flashcards</a></div></details>
        <a href="#/library" data-nav="library">Library</a>
        <a href="#/depth" data-nav="depth">Depth</a>
        <details class="dd"><summary data-nav="more">More ${icon("chevD")}</summary><div class="dd-panel dd-wide">
          <div><div class="dd-h">The plan</div>${["overview", "read-first", "labs", "learn-skip", "method", "retention", "schedule", "hardware", "resources"].map(sec).join("")}</div>
          <div><div class="dd-h">Career</div>${sec("interview")}<a href="#/applications">Applications</a><a href="#/flagship">Flagship and spike</a>${sec("masters")}
            <div class="dd-h">Track</div><a href="#/scorecard">Scorecard</a><a href="#/journal">Journal</a><a href="#/nonai">Non-AI learning</a><a href="#/settings">Settings</a></div>
        </div></details>
      </nav>
      <span class="grow"></span>
      <button class="icon-btn" data-theme-toggle aria-label="Toggle dark mode" title="Light / dark">${icon(document.documentElement.dataset.theme === "dark" ? "sun" : "moon")}</button>
    </div>`;
  }
  const NAV_OF = { "": "home", course: "course", unit: "course", learn: "course", projects: "projects", project: "projects", assignments: "assignments", assignment: "assignments", dsa: "dsa", topics: "practice", companies: "practice", drills: "practice", flashcards: "practice", library: "library", depth: "depth" };

  let keepScroll = false;
  function route() {
    closeVideo();
    const h = location.hash.replace(/^#\/?/, "");
    const parts = h.split("/");
    const p = parts[0], arg = parts.slice(1).join("/");
    // old and short links
    if (p === "week") { const [a, b] = arg.split("-"); location.replace(learnHref(b ? String(MONTH_WEEK[a] || 1) : W[a] ? a : "1")); return; }
    if (p === "setup" || ((p === "module" || p === "month" || p === "unit") && arg === "0")) { location.replace(learnHref("0")); return; }
    if (p === "module" || p === "month") { location.replace("#/unit/" + (MONTH_UNIT[arg] || 1)); return; }
    if (p === "learn" && /^\d+\.\d+/.test(arg)) { location.replace(learnHref(String(MONTH_WEEK[arg.split(".")[0]] || 1))); return; }
    if (p === "videos") { location.replace("#/library"); return; }
    if (p === "learn" && !arg) { const k = currentKey(); location.replace(learnHref(k, resumeItem(k).slug)); return; }
    if (p === "flashcards" && arg) { // #/flashcards/<deck> opens the page on that deck
      const d = decodeURIComponent(arg);
      fcState.deck = allCards().some((c) => c.d === d) ? d : "All"; fcState.current = null; fcState.shown = false;
      location.replace("#/flashcards"); return;
    }
    let html;
    try {
      switch (p) {
        case "": html = pages.home(); break;
        case "course": html = pages.course(); break;
        case "unit": html = pages.unit(arg); break;
        case "learn": html = pages.learn(arg); break;
        case "projects": html = pages.projects(); break;
        case "project": html = pages.project(arg); break;
        case "assignments": html = pages.assignments(); break;
        case "assignment": html = pages.assignment(arg); break;
        case "dsa": html = pages.dsa(); break;
        case "topics": html = pages.topics(arg); break;
        case "companies": html = pages.companies(arg); break;
        case "drills": html = pages.drills(arg); break;
        case "flashcards": html = pages.flashcards(); break;
        case "library": html = pages.library(); break;
        case "depth": html = pages.depth(arg); break;
        case "s": html = pages.section(arg); break;
        case "nonai": html = pages.nonai(); break;
        case "applications": html = pages.applications(); break;
        case "flagship": html = pages.flagship(); break;
        case "scorecard": html = pages.scorecard(); break;
        case "journal": html = pages.journal(arg); break;
        case "settings": html = pages.settings(); break;
        default: html = notFound();
      }
    } catch (e) { console.error(e); html = `<section class="page-head"><h1>Something broke</h1><pre>${esc(e.stack || e)}</pre></section>`; }
    const main = $("#main");
    const olPrev = $("#ol-scroll") ? $("#ol-scroll").scrollTop : null;
    document.body.dataset.page = p || "home";
    main.innerHTML = html;
    initTimers(main);
    const navId = NAV_OF[p] || "more";
    $$("#top [data-nav]").forEach((a) => a.classList.toggle("on", a.dataset.nav === navId));
    $$("#top details.dd").forEach((d) => (d.open = false));
    document.body.classList.remove("menu-open", "ol-open");
    if (p === "learn") {
      const sc = $("#ol-scroll"), cur = $(".ol-item.cur");
      if (sc) {
        if (olPrev !== null) sc.scrollTop = olPrev;
        if (cur) { const r = cur.getBoundingClientRect(), s = sc.getBoundingClientRect(); if (r.top < s.top + 40 || r.bottom > s.bottom - 40) sc.scrollTop += r.top - s.top - s.height / 3; }
      }
    }
    const h1 = $("h1", main);
    document.title = (h1 ? h1.textContent.trim() + " · " : "") + "RE Plan";
    if (!keepScroll) window.scrollTo(0, 0);
    keepScroll = false;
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
    if (t.id === "fc-newday") { Store.setSetting("newPerDay", +t.value); return; }
    if (t.id === "jr-week") { location.hash = "#/journal/" + t.value; return; }
    if (t.id === "st-date") { Store.setSetting("simDate", t.value); return; }
    if (["lib-ch", "lib-st", "lib-core"].includes(t.id)) { filterLibrary(); return; }
    if (t.id === "st-import") {
      const f = t.files[0]; if (!f) return;
      f.text().then((txt) => { try { Store.importJSON(txt); alert("Imported."); route(); } catch (err) { alert("Import failed: " + err.message); } });
    }
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.text) Store.setText(t.dataset.text, t.value);
    if (t.dataset.journal) { Store.setJournal(t.dataset.journal, t.value); const p = $("#jr-prev"); if (p) p.innerHTML = MD.render(t.value); }
    if (t.id === "lib-q") filterLibrary();
  });

  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  // close open dropdowns (and the phone menu drawer) when clicking elsewhere
  document.addEventListener("click", (e) => {
    $$("details.dd[open]").forEach((d) => { if (!d.contains(e.target)) d.open = false; });
    if (document.body.classList.contains("menu-open") && !e.target.closest(".topnav, [data-menu]")) document.body.classList.remove("menu-open");
  }, true);

  document.addEventListener("click", (e) => {
    const play = e.target.closest("[data-play]");
    if (play && !e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) { e.preventDefault(); openVideo(play.dataset.play); return; }
    const t = e.target.closest("button, a, label, [data-vm-close], .ol-scrim");
    if (!t) return;
    const ds = t.dataset;
    if (ds.vmClose !== undefined) { if (t.tagName !== "A") e.preventDefault(); closeVideo(); return; }
    if (ds.ask !== undefined) { e.preventDefault(); Tutor.ask(ds.ask, ds.mode); return; }
    if (ds.tf) { const box = $("#topics"); if (box) box.dataset.f = ds.tf; $$("[data-tf]").forEach((b) => { b.classList.toggle("on", b === t); b.setAttribute("aria-pressed", b === t); }); return; }
    if (ds.watch !== undefined) { const id = "y:" + ds.watch; Store.setCheck(id, !Store.isChecked(id)); syncCheck(id); return; }
    if (ds.watchNext !== undefined) { Store.setCheck("y:" + ds.watchNext, true); return; }
    if (ds.olToggle !== undefined) { e.preventDefault(); document.body.classList.toggle("ol-open"); return; }
    if (ds.menu !== undefined) { document.body.classList.toggle("menu-open"); return; }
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
      return;
    }
    if (ds.redo) { const d = parseD(todayStr()); d.setDate(d.getDate() + 7); Store.setDsa(ds.redo, { redo: ymd(d), redone: false }); rerender(); return; }
    if (ds.redone) { Store.setDsa(ds.redone, { redone: true }); rerender(); return; }
    if (ds.grade !== undefined) { gradeCard(fcState.current, +ds.grade); fcState.current = null; fcState.shown = false; rerender(); return; }
    if (t.id === "fc-show") { fcState.shown = true; rerender(); return; }
    if (t.id === "fc-add") {
      const q = $("#fc-new-q").value.trim(), a = $("#fc-new-a").value.trim(), d = $("#fc-new-d").value.trim() || "DL";
      if (!q || !a) return;
      Store.addCustomCard({ id: "u" + Date.now(), d, q, a }); rerender(); return;
    }
    if (ds.delcard) { Store.removeCustomCard(ds.delcard); rerender(); return; }
    if (t.id === "fc-export") { download("cards.txt", allCards().map((c) => [c.q, c.a, c.d].map((x) => x.replace(/\t|\n/g, " ")).join("\t")).join("\n")); return; }
    if (ds.appdel) { const a = Store.apps(); a.splice(+ds.appdel, 1); Store.setApps(a); rerender(); return; }
    if (t.id === "jr-dl") { const k = $("#jr-text").dataset.journal; download(k + ".md", $("#jr-text").value, "text/markdown"); return; }
    if (t.id === "jr-all") { download("journal-all.md", Object.entries(Store.state.journal).sort().map(([k, v]) => v || "# " + k).join("\n\n---\n\n"), "text/markdown"); return; }
    if (t.id === "st-export") { download("re-plan-progress-" + Store.today() + ".json", Store.exportJSON(), "application/json"); return; }
    if (t.id === "st-reset") { if (confirm("Delete ALL progress in this browser? Export first if unsure.")) { Store.reset(); route(); } return; }
    if (t.id === "st-date-clear") { Store.setSetting("simDate", ""); route(); return; }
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
      Store.setDrill(id, { attempts: (s.attempts || 0) + 1, best: s.best ? Math.min(s.best, sec) : sec, last: sec });
      tm.start = null; tm.elapsed = 0; rerender(); return;
    }
  });

  document.addEventListener("submit", (e) => {
    if (e.target.id === "app-form") {
      e.preventDefault();
      const f = new FormData(e.target);
      const a = Store.apps(); a.push(Object.fromEntries(f.entries())); Store.setApps(a); rerender();
    }
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { if (!$("#vmodal").hidden) { closeVideo(); return; } document.body.classList.remove("ol-open", "menu-open"); }
    if (location.hash.startsWith("#/flashcards") && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      if (e.key === " " && !fcState.shown && fcState.current) { e.preventDefault(); fcState.shown = true; rerender(); }
      else if (fcState.shown && ["1", "2", "3", "4"].includes(e.key)) { gradeCard(fcState.current, [0, 3, 4, 5][+e.key - 1]); fcState.current = null; fcState.shown = false; rerender(); }
    }
  });

  function setTheme(th) {
    document.documentElement.dataset.theme = th;
    Store.setSetting("theme", th);
    const b = $("#top [data-theme-toggle]");
    if (b) b.innerHTML = icon(th === "dark" ? "sun" : "moon");
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.dataset.theme = Store.setting("theme", "light");
    migrate();
    $("#top").innerHTML = header();
    window.addEventListener("hashchange", route);
    route();
  });
})();
