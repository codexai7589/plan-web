#!/usr/bin/env node
// Sanity checks for the site data. CI runs this on every push; run it locally after editing data files.
//   node scripts/validate.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import vm from "node:vm";
import { loadPlan, root } from "./load-data.mjs";

const errors = [];
const warn = [];
const err = (m) => errors.push(m);
const { PLAN: P } = loadPlan();

for (const k of ["lib", "watch", "readings", "videos", "meta", "sections", "setup", "units", "assignments", "projects",
  "karpathyWay", "dsa", "dsaLearn", "dsaVideo", "patterns", "mlDrills", "sysDesign", "cards", "kits", "topics", "notes",
  "concepts", "conceptAreas", "depthCourses", "scorecard", "solutions", "checkAnswers", "flagshipPlans"])
  if (!P[k]) err(`PLAN.${k} is missing`);

const LIB = P.lib || {};
const V = P.videos || {};
const isUrl = (u) => { try { new URL(u); return true; } catch { return false; } };

// --- units / weeks: the week keys everything else points to ("0" = optional setup week, "1".."N" = dated weeks)
const DAY = 86400000;
const toD = (s) => new Date(s + "T00:00:00Z");
const addDays = (s, n) => new Date(toD(s).getTime() + n * DAY).toISOString().slice(0, 10);
const AREAS = P.conceptAreas || {};
const CONCEPTS = P.concepts || {};
for (const [c, v] of Object.entries(CONCEPTS)) {
  if (!/^[a-z0-9-]+$/.test(c)) err(`course.js concepts: id "${c}" must be lowercase letters, digits and dashes`);
  if (!Array.isArray(v) || !v[0] || !AREAS[v[1]]) err(`course.js concepts["${c}"]: expected [name, area] with an area from conceptAreas`);
}
(P.depthCourses || []).forEach((x, i) => { if (!AREAS[x.a] || !x.t || !isUrl(x.u)) err(`course.js depthCourses[${i}]: needs a (area), t and a valid u`); });
const weekList = [];
const UNITS = P.units || [];
const PHASES = [1, "season", 2];
let prevEnd = P.setup?.end;
if (P.setup && addDays(P.setup.end, 1) !== P.meta?.start) err(`months.js setup.end (${P.setup.end}) must be the day before meta.start (${P.meta?.start})`);
UNITS.forEach((u, ui) => {
  const where = `months.js unit ${u.n}`;
  if (u.n !== ui + 1) err(`${where}: units must be numbered 1, 2, 3… in order`);
  if (!PHASES.includes(u.phase)) err(`${where}: phase must be 1, "season" or 2`);
  for (const f of ["name", "dates", "theme", "goal", "deliverable", "exit"]) if (!u[f]) err(`${where}: missing ${f}`);
  if (!(u.weeks || []).length) err(`${where}: has no weeks`);
  (u.weeks || []).forEach((w) => {
    const ww = `${where} week ${w.n}`;
    if (w.k !== String(weekList.length + 1) || w.n !== weekList.length + 1) err(`${ww}: weeks must be numbered 1, 2, 3… across units (k "${w.k}", n ${w.n})`);
    if (w.start !== addDays(prevEnd, 1)) err(`${ww}: starts ${w.start}, expected ${addDays(prevEnd, 1)} (weeks are back to back)`);
    if (toD(w.start).getUTCDay() !== 1 || w.end !== addDays(w.start, 6)) err(`${ww}: must run Monday ${w.start} to Sunday (got end ${w.end})`);
    prevEnd = w.end;
    if (!w.title || !(w.core || []).length || !w.dsa || !w.done) err(`${ww}: needs title, core, dsa and done`);
    if (!w.ship) err(`${ww}: needs a ship-it idea (ship)`);
    if (!w.math || !w.math.t || !w.math.why || !(w.math.p || []).length) err(`${ww}: needs math { t, why, p: [problems] }`);
    if ((w.chk || []).length !== 5) err(`${ww}: needs exactly 5 self-check questions (chk)`);
    (w.chk || []).forEach((q, i) => { if (!Array.isArray(q) || !q[0] || !CONCEPTS[q[1]]) err(`${ww} chk[${i}]: expected [question, concept id from course.js concepts]`); });
    weekList.push(w);
  });
  if (u.start !== u.weeks?.[0]?.start || u.end !== u.weeks?.[u.weeks.length - 1]?.end) err(`${where}: start/end must match its first and last week`);
});
if (UNITS.length && P.meta?.end !== UNITS[UNITS.length - 1].end) err(`plan.js meta.end (${P.meta?.end}) must equal the last week's end (${UNITS[UNITS.length - 1].end})`);
if (weekList[0] && weekList[0].start !== P.meta?.start) err(`plan.js meta.start (${P.meta?.start}) must equal week 1's start (${weekList[0].start})`);

// --- plan dates (assets/js/dates.js). Settings → Start date shifts every plan date: the week and unit ranges must read
// exactly as the date engine writes them, and dated sentences carry tokens ⟦date|format⟧ / ⟦from~to|format⟧ / ⟦M2|format⟧.
{
  const dctx = vm.createContext({});
  vm.runInContext(readFileSync(join(root, "assets/js/dates.js"), "utf8"), dctx, { filename: "assets/js/dates.js" });
  const PD = dctx.PlanDates;
  const fmt = (o) => PD.span(PD.parseD(o.start), PD.parseD(o.end), "r");
  [P.setup, ...UNITS, ...weekList].forEach((o) => { if (o && o.dates !== fmt(o)) err(`months.js: dates "${o.dates}" should read "${fmt(o)}" (${o.start} to ${o.end})`); });
  if (P.meta?.setupStart !== P.setup?.start) err(`plan.js meta.setupStart (${P.meta?.setupStart}) must equal setup.start (${P.setup?.start})`);
  let nTok = 0;
  const scan = (v, where) => {
    if (typeof v === "string") {
      if (!/[⟦⟧]/.test(v)) return;
      const rest = v.replace(PD.TOKEN, (t, a, b, f) => {
        nTok++;
        if (!(b ? PD.RANGE : PD.SINGLE).includes(f)) err(`${where}: date token ${t}: unknown ${b ? "range" : "single-date"} format "${f}"`);
        for (const x of [a, b].filter(Boolean)) {
          if (x[0] === "M") { if (!(+x.slice(1) >= 1 && +x.slice(1) <= 12)) err(`${where}: ${t}: a non-AI month must be M1 to M12`); }
          else if (!PD.isISO(x) || x < P.setup.start || x > P.meta.end) err(`${where}: ${t}: ${x} must be a real date inside the plan (${P.setup.start} to ${P.meta.end})`);
        }
        if (b && a[0] !== "M" && b[0] !== "M" && b < a) err(`${where}: ${t}: the range ends before it starts`);
        return "";
      });
      const i = rest.search(/[⟦⟧]/);
      if (i >= 0) err(`${where}: malformed date token near "${rest.slice(Math.max(0, i - 20), i + 30)}"`);
    } else if (Array.isArray(v)) v.forEach((x, i) => scan(x, `${where}[${i}]`));
    else if (v && typeof v === "object") for (const k of Object.keys(v)) scan(v[k], `${where}.${k}`);
  };
  scan(P, "PLAN");
  P._dateTokens = nTok;
  // A moved start keeps the weeks back to back, Monday to Sunday, and fills in every token.
  const Q = JSON.parse(JSON.stringify(P)), c = PD.apply(Q, "2027-05-01");
  if (Q.meta.start !== "2027-05-03" || c.shift !== 119) err("dates.js: a May 1, 2027 start must put week 1 on Monday, May 3, 2027");
  let pe = Q.setup.end;
  Q.units.forEach((u) => u.weeks.forEach((w) => {
    if (w.start !== addDays(pe, 1) || toD(w.start).getUTCDay() !== 1 || w.end !== addDays(w.start, 6)) err(`dates.js: after a moved start, week ${w.n} runs ${w.start} to ${w.end}`);
    pe = w.end;
  }));
  if (Q.meta.end !== pe || Q.meta.end !== "2028-10-29") err(`dates.js: after a May 2027 start the plan must end 2028-10-29 (got ${Q.meta.end})`);
  if (JSON.stringify(Q).includes("⟦")) err("dates.js: a date token was left unfilled after apply()");
}
const WEEKS = new Set(["0", ...weekList.map((w) => w.k)]);
const unitOfWeek = {};
UNITS.forEach((u) => (u.weeks || []).forEach((w) => (unitOfWeek[w.k] = u.n)));

// --- library.js: every YouTube video the course uses
for (const [id, L] of Object.entries(LIB)) {
  if (!/^[A-Za-z0-9_-]{11}$/.test(id)) err(`library.js: "${id}" is not a YouTube video ID (11 characters)`);
  if (!Array.isArray(L) || typeof L[0] !== "string" || !L[0] || typeof L[1] !== "string" || !L[1]) err(`library.js ${id}: expected [title, channel, seconds]`);
  else if (!Number.isInteger(L[2]) || L[2] <= 0) err(`library.js ${id}: length must be a positive number of seconds`);
  else if (L.length > 4 || (L.length === 4 && L[3] !== "noembed")) err(`library.js ${id}: the only allowed 4th element is "noembed"`);
}
const used = new Set();
const need = (id, where) => { used.add(id); if (!LIB[id]) err(`${where}: YouTube ID "${id}" is not in library.js`); };

// --- course.js: what to watch, week by week
const VIDEO_WEEK = {};
for (const [k, lines] of Object.entries(P.watch || {})) {
  if (!WEEKS.has(k)) err(`course.js watch: unknown week "${k}" (use "0" … "${weekList.length}")`);
  const inWeek = new Set();
  (lines || []).forEach((line, i) => {
    // "[?][m:]<ID> | [{f:concept} or {d:concept}] note": ? = optional, m: = math video, f = Fix, d = Deepen
    const m = /^(\?)?(m:)?([A-Za-z0-9_-]{11})\s*\|\s*(?:\{([fd]):([a-z0-9-]+)\}\s*)?(\S.*)$/.exec(line);
    if (!m) return err(`course.js watch["${k}"][${i}]: expected "[?][m:]<YouTube ID> | [{f|d:concept}] note", got "${line}"`);
    const id = m[3];
    if (m[1] && !m[4]) err(`course.js watch["${k}"][${i}]: optional video ${id} needs a concept tag, {f:concept} (Fix) or {d:concept} (Deepen)`);
    if (m[5] && !CONCEPTS[m[5]]) err(`course.js watch["${k}"][${i}]: unknown concept "${m[5]}" (add it to course.js concepts)`);
    need(id, `course.js watch["${k}"]`);
    if (inWeek.has(id)) err(`course.js watch["${k}"]: ${id} is listed twice in the same week`);
    inWeek.add(id);
    if (VIDEO_WEEK[id]) warn.push(`${id} is in weeks ${VIDEO_WEEK[id]} and ${k} (it shares one "watched" checkbox)`);
    else VIDEO_WEEK[id] = k;
  });
}
for (const k of WEEKS) if (!(P.watch || {})[k]) warn.push(`course.js: week ${k} has no videos`);

// --- readings
const readingUrls = {};
for (const [k, list] of Object.entries(P.readings || {})) {
  if (!WEEKS.has(k)) err(`course.js readings: unknown week "${k}"`);
  (list || []).forEach((r, i) => {
    if (!r.t || !r.u) return err(`readings["${k}"][${i}]: needs t (title) and u (URL)`);
    if (!isUrl(r.u)) err(`readings["${k}"][${i}]: bad URL ${r.u}`);
    if (readingUrls[r.u]) warn.push(`reading ${r.u} is in weeks ${readingUrls[r.u]} and ${k} (one shared checkbox)`);
    else readingUrls[r.u] = k;
  });
}

// --- videos.js: channels, playlists, talks
for (const [k, v] of Object.entries(V)) {
  if (!v.t) err(`videos.js ${k}: missing title (t)`);
  if (!v.u && !v.q) err(`videos.js ${k}: needs a direct link (u) or a search query (q)`);
  if (v.u && !isUrl(v.u)) err(`videos.js ${k}: bad URL ${v.u}`);
}
const anyVideo = (key, where) => { used.add(key); if (!LIB[key] && !V[key]) err(`${where}: "${key}" is neither a YouTube ID in library.js nor a key in videos.js`); };
const scanText = (s, where) => { for (const m of String(s).matchAll(/\[\[v:([A-Za-z0-9_-]+)\]\]/g)) anyVideo(m[1], where); };
scanText(JSON.stringify(P, (k, v) => (k === "kits" ? undefined : v)), "markdown [[v:...]] token");
{
  const app = readFileSync(join(root, "assets/js/app.js"), "utf8");
  for (const m of app.matchAll(/videoLink\("([A-Za-z0-9_-]+)"\)/g)) anyVideo(m[1], "app.js videoLink");
  scanText(app, "app.js");
}
(P.nonAI || []).forEach((n, i) => (n.videos || []).forEach((k) => { used.add(k); if (!V[k]) err(`nonAI[${i}].videos: "${k}" is not a key in videos.js`); }));

// --- assignments and starter kits
const kitFolders = readdirSync(join(root, "assignments")).filter((n) => statSync(join(root, "assignments", n)).isDirectory()).map((n) => `assignments/${n}`);
const kitRefs = new Set();
const kitRef = (path, where) => {
  kitRefs.add(path);
  if (!existsSync(join(root, path))) err(`${where}: kit folder ${path} does not exist`);
  else if (!P.kits?.[path]) err(`${where}: kit ${path} is not in kits.generated.js (run: node scripts/build.mjs)`);
};
const ids = new Set();
for (const a of P.assignments || []) {
  if (ids.has(a.id)) err(`duplicate assignment id ${a.id}`);
  ids.add(a.id);
  for (const f of ["title", "goal", "tasks"]) if (!a[f]) err(`assignment ${a.id}: missing ${f}`);
  if (a.kit && a.kits) err(`assignment ${a.id}: use kit or kits, not both`);
  (a.kits || (a.kit ? [a.kit] : [])).forEach((k) => kitRef(k, `assignment ${a.id}`));
  (a.videos || []).forEach((k) => need(k, `assignment ${a.id}.videos`));
}
const asgRef = (id, where) => id && !ids.has(id) && err(`${where}: unknown assignment "${id}"`);
// every assignment sits in exactly one place: a week's assignment / track / track2, or a unit's exit test, and its wk names that week
const placedAt = {};
const place = (id, k, where) => { if (!id) return; asgRef(id, where); (placedAt[id] = placedAt[id] || []).push(k); };
UNITS.forEach((u) => {
  const last = u.weeks?.[u.weeks.length - 1];
  place(u.exitAssignment, last?.k, `unit ${u.n}.exitAssignment`);
  (u.weeks || []).forEach((w) => {
    const ww = `week ${w.n}`;
    place(w.assignment, w.k, `${ww}.assignment`);
    place(w.track, w.k, `${ww}.track`);
    place(w.track2, w.k, `${ww}.track2`);
    const a = (P.assignments || []).find((x) => x.id === w.track);
    if (a && !a.track) err(`${ww}.track: assignment ${a.id} needs track: true`);
    if (w.track && w.track === w.assignment) err(`${ww}: track and assignment are the same (${w.track})`);
  });
});
for (const a of P.assignments || []) {
  const at = placedAt[a.id] || [];
  if (!at.length) err(`assignment ${a.id} is not placed in any week (months.js assignment/track/track2/exitAssignment)`);
  else if (at.length > 1) err(`assignment ${a.id} is placed in more than one week: ${at.join(", ")}`);
  else if (a.wk !== at[0]) err(`assignment ${a.id}: wk is "${a.wk}" but it is placed in week ${at[0]}`);
}
// math kits
weekList.forEach((w) => { if (w.math?.kit) kitRef(w.math.kit, `week ${w.n}.math.kit`); });

// --- projects
const pids = new Set();
for (const p of P.projects || []) {
  const where = `project ${p.id}`;
  if (pids.has(p.id)) err(`duplicate project id ${p.id}`);
  pids.add(p.id);
  if (!["build", "replicate", "classic", "flagship"].includes(p.kind)) err(`${where}: kind must be build, replicate, classic or flagship`);
  if (!p.title || !p.why) err(`${where}: needs title and why`);
  if (!(p.build || []).length) err(`${where}: needs at least one build milestone`);
  if (!(p.weeks || []).length) err(`${where}: needs weeks`);
  (p.weeks || []).forEach((k) => WEEKS.has(k) || err(`${where}: unknown week "${k}"`));
  (p.videos || []).forEach((id) => need(id, `${where}.videos`));
  (p.kits || []).forEach((k) => kitRef(k, where));
  [...(p.paper || []), ...(p.refs || [])].forEach((r) => (r.t && isUrl(r.u)) || err(`${where}: paper/refs entries need t and a valid u`));
}

// --- weekly projects and skills (weekly.js)
const SKILL_IDS = new Set();
(P.skills || []).forEach((s, i) => {
  if (!s.id || SKILL_IDS.has(s.id)) err(`weekly.js skills[${i}]: missing or duplicate id`);
  SKILL_IDS.add(s.id);
  if (!s.name || !s.why || !P.skillAreas?.[s.area]) err(`weekly.js skill ${s.id}: needs name, why and an area from skillAreas`);
});
const starOk = (s) => !String(s).replace(/`[^`]*`/g, "").includes("*") || /\*\*[^*]+\*\*/.test(s);
weekList.forEach((w) => {
  const p = P.weekProjects?.[w.k], where = `weekly.js weekProjects["${w.k}"]`;
  if (!p) return err(`${where}: every week needs a project`);
  for (const f of ["t", "brief", "data", "done", "talk"]) if (!p[f]) err(`${where}: missing ${f}`);
  for (const f of ["l1", "l2", "l3", "ship", "skills"]) if (!(p[f] || []).length) err(`${where}: ${f} must be a non-empty list`);
  if (!(p.h2 > 0) || !(p.h3 > 0)) err(`${where}: h2 and h3 must be hours > 0`);
  (p.skills || []).forEach((s) => SKILL_IDS.has(s) || err(`${where}: unknown skill "${s}"`));
  if (p.kit) kitRef(p.kit, where);
  [p.t, p.brief, p.done, ...(p.l1 || []), ...(p.l2 || []), ...(p.l3 || [])].forEach((s) => starOk(s) || err(`${where}: a stray * would break the formatting: ${s}`));
});
Object.keys(P.weekProjects || {}).forEach((k) => WEEKS.has(k) && k !== "0" || err(`weekly.js weekProjects: unknown week "${k}"`));
(P.projects || []).forEach((p) => {
  const d = P.projectDetail?.[p.id];
  if (!d || !d.brief || !d.data || !(d.arch || []).length || !d.talk) err(`weekly.js projectDetail["${p.id}"]: needs brief, data, arch and talk`);
  (d?.skills || []).forEach((s) => SKILL_IDS.has(s) || err(`weekly.js projectDetail["${p.id}"]: unknown skill "${s}"`));
});

// --- drills
const drillIds = new Set();
for (const d of P.mlDrills || []) {
  if (!d.id || drillIds.has(d.id)) err(`drill "${d.id}": missing or duplicate id`);
  drillIds.add(d.id);
  if (!d.t || !d.spec || !(d.min > 0)) err(`drill ${d.id}: needs t, spec and min (minutes)`);
  if (d.ref) need(d.ref, `drill ${d.id}.ref`);
  if (d.kit) kitRef(d.kit, `drill ${d.id}`);
  if (!WEEKS.has(d.wk)) err(`drill ${d.id}: wk "${d.wk}" is not a week`);
}

// --- practical (multi-stage) coding problems
const prIds = new Set();
for (const p of P.practical || []) {
  const where = `practical ${p.id}`;
  if (!/^p-[a-z0-9-]+$/.test(p.id || "") || prIds.has(p.id)) err(`${where}: id must be unique and look like "p-name"`);
  prIds.add(p.id);
  if (!p.t || !(p.min > 0) || !(p.stages || []).length) err(`${where}: needs t, min and stages`);
  if (p.kit) kitRef(p.kit, where);
}

// --- structured system-design drills (answer keys) and the design template
const SD = P.sysDesign || {};
if (!(SD.framework || []).length || !(SD.prompts || []).length) err("drills.js sysDesign: needs framework and prompts");
if (SD.drills && !(SD.template || []).length) err("drills.js sysDesign.template: the checkpoint list is missing");
const designIds = new Set();
for (const d of SD.drills || []) {
  const where = `sysDesign.drills ${d.id}`;
  if (!/^sd-[a-z0-9-]+$/.test(d.id || "") || designIds.has(d.id)) err(`${where}: id must be unique and look like "sd-name"`);
  designIds.add(d.id);
  for (const f of ["t", "prompt", "scale"]) if (!d[f]) err(`${where}: missing ${f}`);
  for (const f of ["mustCover", "pitfalls", "outline"]) if (!Array.isArray(d[f]) || !d[f].length) err(`${where}: ${f} must be a non-empty list`);
}

// --- interview topic map (topics.js)
const decks = new Set((P.cards || []).map((c) => c.d));
const areas = new Set(P.topicAreas || []);
const topicIds = new Set();
for (const t of P.topics || []) {
  const where = `topics.js ${t.id}`;
  if (!/^[a-z0-9-]+$/.test(t.id || "") || topicIds.has(t.id)) err(`${where}: id must be unique, lowercase letters, digits and dashes`);
  topicIds.add(t.id);
  if (!t.t || !t.why) err(`${where}: needs t (title) and why`);
  if (!areas.has(t.area)) err(`${where}: area "${t.area}" is not in PLAN.topicAreas`);
  if (!["now", "next", "core"].includes(t.demand)) err(`${where}: demand must be now, next or core`);
  if (!WEEKS.has(t.week)) err(`${where}: unknown week "${t.week}"`);
  if (t.kit) kitRef(t.kit, where);
  (t.videos || []).forEach((id) => need(id, `${where}.videos`));
  (t.drills || []).forEach((id) => drillIds.has(id) || err(`${where}: unknown drill "${id}" (drills.js mlDrills)`));
  (t.designs || []).forEach((id) => designIds.has(id) || err(`${where}: unknown design "${id}" (drills.js sysDesign.drills)`));
  if (t.deck && !decks.has(t.deck)) err(`${where}: no flashcards in deck "${t.deck}"`);
  if (!(t.ask || []).length) err(`${where}: needs at least one question in ask`);
  if (!(t.videos || []).length && !t.kit) warn.push(`${where}: no videos and no kit`);
}
for (const a of areas) if (!(P.topics || []).some((t) => t.area === a)) warn.push(`topics.js: area "${a}" has no topics`);
(P.topicSources || []).forEach((x, i) => (x.t && isUrl(x.u)) || err(`topicSources[${i}]: needs t and a valid u`));

// --- your Notion notes (notes.js): each note's topics and cards must exist; cards made from a note name it with n
const noteIds = new Set();
const cardQs = new Set((P.cards || []).map((c) => c.q));
(P.notes || []).forEach((n, i) => {
  const where = `notes.js ${n.id || "#" + i}`;
  if (!/^[a-z0-9-]+$/.test(n.id || "") || noteIds.has(n.id)) err(`${where}: id must be unique, lowercase letters, digits and dashes`);
  noteIds.add(n.id);
  if (!n.t || !n.g) err(`${where}: needs t (title) and g (group)`);
  if (!/^[0-9a-f]{32}$/.test(n.nid || "")) err(`${where}: nid must be the 32-character Notion page id`);
  if (!(n.topics || []).length) err(`${where}: needs at least one topic`);
  (n.topics || []).forEach((id) => topicIds.has(id) || err(`${where}: unknown topic "${id}"`));
  (n.cards || []).forEach((q) => cardQs.has(q) || err(`${where}: no card has the question "${q}"`));
});
(P.cards || []).forEach((c, i) => { if (c.n && !noteIds.has(c.n)) err(`card #${i}: n "${c.n}" is not a note id in notes.js`); });

// --- company loops (companies.js): every prep link must point at something that exists
const asgIds = new Set((P.assignments || []).map((a) => a.id));
const siteHref = (h, where) => {
  if (["#/dsa", "#/drills", "#/applications", "#/topics", "#/flashcards"].includes(h)) return;
  const m = /^#\/(assignment|topics|drills|flashcards)\/(.+)$/.exec(h || "");
  if (!m) return err(`${where}: "${h}" is not a known site link`);
  const [, kind, id] = m;
  const ok = kind === "assignment" ? asgIds.has(id) : kind === "topics" ? topicIds.has(id) : kind === "drills" ? designIds.has(id) : decks.has(decodeURIComponent(id));
  if (!ok) err(`${where}: "${h}" points to a missing ${kind === "flashcards" ? "deck" : kind}`);
};
const coIds = new Set();
for (const c of P.companies || []) {
  const where = `companies.js ${c.id}`;
  if (!/^[a-z0-9-]+$/.test(c.id || "") || coIds.has(c.id)) err(`${where}: id must be unique, lowercase letters, digits and dashes`);
  coIds.add(c.id);
  for (const f of ["name", "roles", "summary"]) if (!c[f]) err(`${where}: missing ${f}`);
  if (!(c.rounds || []).length) err(`${where}: needs rounds`);
  (c.rounds || []).forEach((r, i) => {
    if (!r.r || !r.what) err(`${where} round ${i + 1}: needs r and what`);
    (r.prep || []).forEach(([t, h]) => (t ? siteHref(h, `${where} round ${i + 1}`) : err(`${where} round ${i + 1}: prep link without a label`)));
  });
  (c.topics || []).forEach((id) => topicIds.has(id) || err(`${where}: unknown topic "${id}"`));
  (c.designs || []).forEach((id) => designIds.has(id) || err(`${where}: unknown design "${id}"`));
  (c.videos || []).forEach((id) => need(id, `${where}.videos`));
  (c.readings || []).forEach((x, i) => (x.t && isUrl(x.u)) || err(`${where}.readings[${i}]: needs t and a valid u`));
  if (!(c.checklist || []).length) err(`${where}: needs a readiness checklist`);
}

// --- generated kits must be up to date, and every kit folder bundled
for (const f of kitFolders) if (!P.kits?.[f]) err(`${f} is not in kits.generated.js: run node scripts/build.mjs`);
for (const [path, kit] of Object.entries(P.kits || {})) {
  if (!kitRefs.has(path)) warn.push(`${path} is not linked from any assignment, project or drill`);
  for (const f of kit.files) {
    const p = join(root, path, f.name);
    if (!existsSync(p) || readFileSync(p, "utf8") !== f.content) { err(`kits.generated.js is stale (${path}/${f.name}): run node scripts/build.mjs`); break; }
  }
}

// --- DSA: problems, pattern lectures, solution videos
const slugs = new Set();
const groups = new Set();
for (const g of P.dsa || []) {
  if (!WEEKS.has(g.wk)) err(`dsa.js group "${g.topic}": wk "${g.wk}" is not a week`);
  groups.add(g.wk);
  for (const it of g.items || []) {
    const [name, slug, diff] = it.split("|");
    if (!name || !slug || !/^[a-z0-9-]+$/.test(slug)) err(`DSA "${it}": expected "Name|slug|E/M/H"`);
    if (!["E", "M", "H"].includes(diff)) err(`DSA "${it}": difficulty must be E, M or H`);
    if (slugs.has(slug)) warn.push(`DSA slug repeated: ${slug} (progress is shared between the two entries)`);
    slugs.add(slug);
  }
}
for (const [k, list] of Object.entries(P.dsaLearn || {})) {
  if (!groups.has(k)) err(`dsa-videos.js dsaLearn["${k}"]: no DSA group with wk = ${k} in dsa.js`);
  (list || []).forEach((id) => need(id, `dsaLearn["${k}"]`));
}
for (const [slug, id] of Object.entries(P.dsaVideo || {})) {
  if (!slugs.has(slug)) warn.push(`dsaVideo["${slug}"]: no such problem in dsa.js`);
  need(id, `dsaVideo["${slug}"]`);
}
const noVideo = [...slugs].filter((s) => !(P.dsaVideo || {})[s]);
if (noVideo.length) warn.push(`${noVideo.length} DSA problems have no solution video: ${noVideo.join(", ")}`);

// --- answers (solutions.js): a worked answer per math problem, a model answer per self-check, a plan per example flagship
const SOLS = P.solutions || {}, CHKA = P.checkAnswers || {};
weekList.forEach((w) => {
  const ps = w.math?.p || [], s = SOLS[w.k] || [], c = CHKA[w.k] || [], q = w.chk || [];
  if (s.length !== ps.length) err(`solutions.js week ${w.k}: ${ps.length} math problems but ${s.length} worked answers (same order as math.p)`);
  s.forEach((x, i) => {
    if (!Array.isArray(x) || typeof x[0] !== "string" || !x[1]) err(`solutions.js week ${w.k} #${i + 1}: expected ["videoId" or "", "answer"]`);
    else if (x[0] && !LIB[x[0]]) err(`solutions.js week ${w.k} #${i + 1}: video ${x[0]} is not in library.js`);
  });
  if (c.length !== q.length) err(`solutions.js checkAnswers week ${w.k}: ${q.length} self-check questions but ${c.length} answers`);
  c.forEach((a, i) => { if (!a || typeof a !== "string") err(`solutions.js checkAnswers week ${w.k} #${i + 1}: empty`); });
});
for (const k of [...Object.keys(SOLS), ...Object.keys(CHKA)]) if (!weekList.some((w) => w.k === k)) err(`solutions.js: unknown week "${k}"`);
if ((P.flagshipPlans || []).length !== (P.flagships || []).length) err(`solutions.js flagshipPlans: needs one plan per PLAN.flagships entry (${(P.flagships || []).length})`);
(P.flagshipPlans || []).forEach((f, i) => {
  const where = `solutions.js flagshipPlans[${i}]`;
  if (f.spike !== P.flagships?.[i]?.spike) err(`${where}: spike "${f.spike}" must match PLAN.flagships[${i}].spike`);
  for (const key of ["q", "hyp", "setup", "base", "main", "metric", "seeds", "compute", "success", "plots"]) if (!f[key]) err(`${where}: needs ${key}`);
  if ((f.abl || []).length < 2) err(`${where}: needs at least two ablations`);
  (f.v || []).forEach((v) => LIB[v] || err(`${where}: video ${v} is not in library.js`));
  (f.r || []).forEach((r) => { if (!r.t || !isUrl(r.u)) err(`${where}: each reading needs t and a valid u`); });
});

// --- cards (card progress is keyed by position: add new cards at the END of cards.js)
(P.cards || []).forEach((c, i) => { if (!c.d || !c.q || !c.a) err(`card #${i}: needs d (deck), q and a`); });

// --- scorecard: one row per unit
UNITS.forEach((u) => { const r = (P.scorecard || []).filter((x) => x.u === u.n); if (r.length !== 1) err(`plan.js scorecard: needs exactly one row with u: ${u.n}`); else if (!r[0].repo || !r[0].paper || !(r[0].dsa >= 0)) err(`plan.js scorecard u ${u.n}: needs repo, paper and dsa`); });
(P.nonAI || []).forEach((n, i) => { if (!(n.m >= 1 && n.m <= 12)) err(`plan.js nonAI[${i}]: m must be a month 1–12 of the plan (month 1 = the month week 1 starts in)`); });

const unusedLib = Object.keys(LIB).filter((id) => !used.has(id));
if (unusedLib.length) warn.push(`${unusedLib.length} library.js videos are not used anywhere (they still show on the Library page): ${unusedLib.join(", ")}`);

warn.forEach((w) => console.log("warn: " + w));
if (errors.length) { errors.forEach((e) => console.error("ERROR: " + e)); console.error(`\n${errors.length} error(s)`); process.exit(1); }
const watchLines = Object.values(P.watch).flat();
console.log(`OK: ${Object.keys(LIB).length} videos in the library (${watchLines.length} in the course, ${watchLines.filter((l) => !l.startsWith("?")).length} core), ` +
  `${Object.values(P.readings).flat().length} readings, ${Object.keys(V).length} channels/playlists, ${UNITS.length} units / ${weekList.length} weeks, ` +
  `${Object.keys(CONCEPTS).length} concepts (${watchLines.filter((l) => /\{f:/.test(l)).length} Fix, ${watchLines.filter((l) => /\{d:/.test(l)).length} Deepen links), ${weekList.reduce((n, w) => n + (w.chk || []).length, 0)} self-check questions (${Object.values(CHKA).flat().length} model answers), ` +
  `${Object.values(SOLS).flat().length} worked math answers (${Object.values(SOLS).flat().filter((x) => x[0]).length} with the video that works them), ${(P.flagshipPlans || []).length} flagship plans, ` +
  `${P.assignments.length} assignments, ${P.projects.length} projects, ${Object.keys(P.weekProjects || {}).length} weekly projects, ${(P.skills || []).length} skills, ${Object.keys(P.kits).length} kits, ` +
  `${slugs.size} DSA problems (${Object.keys(P.dsaVideo).length} solution videos, ${Object.values(P.dsaLearn).flat().length} pattern lectures), ` +
  `${P.mlDrills.length} drills, ${(P.practical || []).length} practical problems, ${(SD.drills || []).length} design drills, ${P.cards.length} cards (${decks.size} decks; ${P.cards.filter((c) => c.n).length} from your notes), ${(P.topics || []).length} interview topics, ${(P.notes || []).length} Notion notes, ${(P.companies || []).length} company loops, ${P._dateTokens} date tokens`);
