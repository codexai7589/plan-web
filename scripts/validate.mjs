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
(P.depthCourses || []).forEach((x, i) => { if (!AREAS[x.a] || !x.t || !(x.h ? /^#\/[a-z]/.test(x.h) : isUrl(x.u))) err(`course.js depthCourses[${i}]: needs a (area), t and a valid u (or h, a "#/page" of this site)`); });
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
  if (!Array.isArray(L) || typeof L[0] !== "string" || !L[0] || typeof L[1] !== "string" || !L[1]) err(`library.js ${id}: expected [title, channel, seconds?]`);
  else if (L.length >= 3 && L[2] !== null && (!Number.isInteger(L[2]) || L[2] <= 0)) err(`library.js ${id}: the length must be a positive number of seconds (or leave it out when unknown)`);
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
    if (LIB[id] && !Number.isInteger(LIB[id][2])) err(`course.js watch["${k}"]: ${id} has no length in library.js; week videos need one (the week's hours add them up)`);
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

// --- Tier-1 companies (tier1.js): sectors, AI/ML and software domains, the 78 companies, spikes
const SECT = new Set((P.sectors || []).map((s) => s.id));
(P.sectors || []).forEach((s, i) => { if (!s.id || !s.n) err(`tier1.js sectors[${i}]: needs id and n`); });
const DOMS = { ml: new Set(Object.keys(P.domains?.ml || {})), sw: new Set(Object.keys(P.domains?.sw || {})) };
for (const kind of ["ml", "sw"]) for (const [k, v] of Object.entries(P.domains?.[kind] || {})) if (!v || typeof v !== "string") err(`tier1.js domains.${kind}.${k}: needs a name`);
const domsOk = (list, kind, where) => { if (!Array.isArray(list)) return err(`${where}: must be a list of ${kind} domains`); list.forEach((d) => DOMS[kind].has(d) || err(`${where}: "${d}" is not a ${kind} domain in tier1.js domains.${kind}`)); };
const T1 = new Set();
for (const c of P.tier1 || []) {
  const where = `tier1.js ${c.id}`;
  if (!/^[a-z0-9-]+$/.test(c.id || "") || T1.has(c.id)) err(`${where}: id must be unique, lowercase letters, digits and dashes`);
  T1.add(c.id);
  if (!c.n || !c.ml || !c.sw) err(`${where}: needs n, ml and sw`);
  if (!SECT.has(c.s)) err(`${where}: sector "${c.s}" is not in PLAN.sectors`);
  if (![1, 2, 3].includes(c.ai)) err(`${where}: ai must be 1, 2 or 3`);
  domsOk(c.mlT, "ml", `${where}.mlT`); domsOk(c.swT, "sw", `${where}.swT`);
  if (!(c.mlT || []).length && !(c.swT || []).length) err(`${where}: needs at least one domain`);
  if (c.loop && !coIds.has(c.loop)) err(`${where}: loop "${c.loop}" is not a companies.js id`);
}
const coList = (ids, where) => (ids || []).forEach((id) => T1.has(id) || err(`${where}: "${id}" is not a Tier-1 company id`));
const GPU_KEYS = ["g12", "g24", "free", "multi"];
const spikeIds = new Set();
for (const s of P.spikes || []) {
  const where = `tier1.js spikes ${s.id}`;
  if (!s.id || spikeIds.has(s.id)) err(`${where}: missing or duplicate id`);
  spikeIds.add(s.id);
  if (!s.n || !s.why) err(`${where}: needs n and why`);
  domsOk(s.ml, "ml", `${where}.ml`); domsOk(s.sw, "sw", `${where}.sw`);
  (s.wk || []).forEach((k) => WEEKS.has(String(k)) || err(`${where}: week ${k} is not a week`));
  if (!(s.wk || []).length) err(`${where}: needs the weeks that build it (wk)`);
  if (!Array.isArray(s.gpu) || s.gpu.length !== GPU_KEYS.length || !s.gpu.every((g) => Number.isInteger(g) && g >= 1 && g <= 5)) err(`${where}: gpu must be ${GPU_KEYS.length} scores 1–5 (${GPU_KEYS.join(", ")})`);
  if (!s.seed && !(P.flagships || []).some((f) => f.spike === s.n)) err(`${where}: needs a seed (flagship idea) or a PLAN.flagships entry with spike "${s.n}"`);
}
(P.spikeExamples || []).forEach((e, i) => {
  const where = `tier1.js spikeExamples[${i}]`;
  if (!e.t || !(e.targets || []).length) err(`${where}: needs t and targets`);
  coList(e.targets, where);
  if (!GPU_KEYS.includes(e.gpu)) err(`${where}: gpu must be one of ${GPU_KEYS.join(", ")}`);
  for (const [k, v] of Object.entries(e.ev || {})) if (!spikeIds.has(k) || !(v >= 0 && v <= 1)) err(`${where}.ev.${k}: needs a spike id and a share 0–1`);
  for (const [k, v] of Object.entries(e.enjoy || {})) if (!spikeIds.has(k) || ![1, 2, 3, 4, 5].includes(v)) err(`${where}.enjoy.${k}: needs a spike id and a rating 1–5`);
});

// --- company DSA (company-dsa.js, made by scripts/company-dsa.mjs): a categorized top-N list per company
const CD = P.companyDsa || {};
(CD.src || []).forEach((x, i) => (x.t && isUrl(x.u)) || err(`company-dsa.js src[${i}]: needs t and a valid u`));
if (!(CD.top > 0) || !(CD.cats || []).length) err("company-dsa.js: needs top and cats");
for (const [slug, v] of Object.entries(CD.probs || {})) {
  const [name, diff, cat] = String(v).split("|");
  if (!/^[a-z0-9-]+$/.test(slug) || !name || !["E", "M", "H"].includes(diff) || !(+cat >= 0 && +cat < (CD.cats || []).length)) err(`company-dsa.js probs["${slug}"]: expected "Name|E/M/H|category index"`);
}
for (const [slug, id] of Object.entries(CD.nc || {})) if (!CD.probs?.[slug] || !/^[A-Za-z0-9_-]{11}$/.test(id)) err(`company-dsa.js nc["${slug}"]: needs a problem in probs and an 11-character YouTube id`);
for (const id of T1) if (!CD.lists?.[id]) err(`company-dsa.js: no list for Tier-1 company "${id}"`);
for (const [co, l] of Object.entries(CD.lists || {})) {
  const where = `company-dsa.js lists.${co}`;
  if (!T1.has(co)) err(`${where}: not a Tier-1 company id`);
  if (!(l.own >= 0)) err(`${where}: own must be a count`);
  if (l.pool && !SECT.has(l.pool)) err(`${where}: pool "${l.pool}" is not a sector`);
  if ((l.items || []).length < CD.top) warn.push(`${where}: only ${(l.items || []).length} problems (top is ${CD.top})`);
  const seen = new Set();
  (l.items || []).forEach((x) => {
    const [slug, freq, fl] = x.split("|");
    if (!CD.probs?.[slug]) err(`${where}: "${slug}" is not in probs`);
    if (seen.has(slug)) err(`${where}: "${slug}" is listed twice`);
    seen.add(slug);
    if (!(+freq >= 0 && +freq <= 100) || !["", "r", "p"].includes(fl ?? "")) err(`${where}: "${x}" must be "slug|frequency 0–100|r (recent), p (sector pool) or empty"`);
  });
}

// --- AI/ML coding drills (tier1-drills.js): metadata for the drills.js drills, plus the drill bank
const DAREA = new Set(Object.keys(P.drillAreas || {}));
const lvlOk = (v) => [1, 2, 3, 4].includes(v);
for (const [id, m] of Object.entries(P.drillMeta || {})) {
  const where = `tier1-drills.js drillMeta.${id}`;
  if (!drillIds.has(id)) err(`${where}: no drill with this id in drills.js mlDrills`);
  if (!DAREA.has(m.a) || !lvlOk(m.lvl) || (m.ty && !["s", "d"].includes(m.ty))) err(`${where}: needs a (drill area), lvl 1–4 and ty s or d`);
  domsOk(m.dom || [], "ml", `${where}.dom`);
}
for (const id of drillIds) if (!(P.drillMeta || {})[id]) err(`drills.js drill ${id}: no entry in tier1-drills.js drillMeta (area, level, domains)`);
for (const d of P.drillBank || []) {
  const where = `tier1-drills.js drillBank ${d.id}`;
  if (!/^[a-z][a-z0-9-]*$/.test(d.id || "") || drillIds.has(d.id)) err(`${where}: id must be unique across all drills`);
  drillIds.add(d.id);
  for (const f of ["t", "spec", "check", "hint"]) if (!d[f]) err(`${where}: missing ${f}`);
  if (!(d.min > 0) || !DAREA.has(d.a) || !lvlOk(d.lvl) || !["s", "d"].includes(d.ty)) err(`${where}: needs min, a (drill area), lvl 1–4 and ty s or d`);
  if (!(Array.isArray(d.key) ? d.key.length : d.key)) err(`${where}: needs an answer key`);
  if (d.ty === "d" && !(d.code || []).length) err(`${where}: a debug drill needs the buggy code`);
  domsOk(d.dom || [], "ml", `${where}.dom`);
  if (!WEEKS.has(d.wk)) err(`${where}: wk "${d.wk}" is not a week`);
  if (d.ref) need(d.ref, `${where}.ref`);
  if (!d.ref && !d.yt) err(`${where}: needs ref (a course video) or yt (a YouTube search)`);
}

// --- system design Q&A (tier1-design.js): per company domain, ML and software, with videos
const DVID = P.designVideos || {};
for (const [id, v] of Object.entries(DVID)) if (!/^[A-Za-z0-9_-]{11}$/.test(id) || !Array.isArray(v) || !v[0] || !v[1]) err(`tier1-design.js designVideos["${id}"]: needs an 11-character id and [title, channel]`);
for (const [id, m] of Object.entries(P.sdMeta || {})) {
  const where = `tier1-design.js sdMeta.${id}`;
  if (!designIds.has(id)) err(`${where}: no drills.js sysDesign drill with this id`);
  if (!["ml", "sw"].includes(m.kind)) err(`${where}: kind must be ml or sw`);
  else { domsOk(m.dom, m.kind, `${where}.dom`); domsOk(m.kind === "ml" ? m.sw || [] : m.ml || [], m.kind === "ml" ? "sw" : "ml", `${where}.${m.kind === "ml" ? "sw" : "ml"}`); }
}
for (const id of designIds) if (!(P.sdMeta || {})[id]) err(`drills.js sysDesign drill ${id}: no entry in tier1-design.js sdMeta`);
const DQ_SECT = ["req", "scale", "arch", "flow", "data", "model", "serve", "eval", "trade", "deep", "api", "fail", "look"];
const APP_GRP = new Set((P.appDesignGroups || []).map((g) => g[0]));
(P.appDesignGroups || []).forEach((g, i) => { if (!Array.isArray(g) || !g[0] || !g[1] || !g[2]) err(`app-designs.js appDesignGroups[${i}]: expected [id, title, description]`); });
const dqIds = new Set(designIds);
for (const q of P.designQA || []) {
  const where = `tier1-design.js designQA ${q.id}`;
  if (!/^(ml|sw)-[a-z0-9-]+$/.test(q.id || "") || dqIds.has(q.id)) err(`${where}: id must be unique and look like "ml-name" or "sw-name"`);
  dqIds.add(q.id);
  if (!["ml", "sw"].includes(q.kind) || !q.id.startsWith(q.kind + "-")) { err(`${where}: kind must be ml or sw and match the id`); continue; }
  if (!q.t || !q.q) err(`${where}: needs t and q`);
  domsOk(q.dom, q.kind, `${where}.dom`);
  if (!(q.dom || []).length) err(`${where}: needs at least one ${q.kind} domain`);
  domsOk(q.kind === "ml" ? q.sw || [] : q.ml || [], q.kind === "ml" ? "sw" : "ml", `${where}.${q.kind === "ml" ? "sw" : "ml"}`);
  (q.var || []).forEach((v, i) => { if (!Array.isArray(v) || !Array.isArray(v[0]) || !v[0].length || !v[1]) err(`${where}.var[${i}]: expected [[company ids], "how it differs"]`); else coList(v[0], `${where}.var[${i}]`); });
  const a = q.a || {};
  for (const k of Object.keys(a)) if (!DQ_SECT.includes(k)) err(`${where}.a: unknown section "${k}" (use ${DQ_SECT.join(", ")})`);
  for (const k of ["req", "arch", "trade"]) if (!(Array.isArray(a[k]) ? a[k].length : a[k])) err(`${where}.a: needs ${k}`);
  for (const [k, v] of Object.entries(a)) if (!(Array.isArray(v) ? v.length && v.every((x) => typeof x === "string" && x) : typeof v === "string" && v)) err(`${where}.a.${k}: must be text or a list of text`);
  (q.wk || []).forEach((k) => WEEKS.has(String(k)) || err(`${where}: week "${k}" is not a week`));
  (q.v || []).forEach((id) => need(id, `${where}.v`));
  (q.yv || []).forEach((id) => DVID[id] || err(`${where}.yv: "${id}" is not in designVideos`));
  if (!(q.v || []).length && !(q.yv || []).length && !q.yt) err(`${where}: needs a video: v (course), yv (YouTube) or yt (a search)`);
  // Full app designs (app-designs.js): a product name, a group, and every section of a complete answer.
  if (q.grp !== undefined || q.app !== undefined) {
    if (!APP_GRP.has(q.grp)) err(`${where}: grp "${q.grp}" is not in appDesignGroups (${[...APP_GRP].join(", ")})`);
    if (!q.app) err(`${where}: needs app (the product's name)`);
    const full = ["req", "scale", "api", "arch", "flow", "deep", "eval", "fail", "trade", "look"].concat(q.kind === "ml" ? ["data", "model", "serve"] : []);
    for (const k of full) if (!(a[k] || []).length) err(`${where}.a: a full app design needs ${k}`);
  }
  if (q.rel !== undefined && !Array.isArray(q.rel)) err(`${where}: rel must be a list of design ids`);
}
for (const q of P.designQA || []) (q.rel || []).forEach((id) => { if (!dqIds.has(id) || id === q.id) err(`designQA ${q.id}.rel: "${id}" is not another design question or drill`); });

// --- card metadata (cards-meta.js): week, level, domains and companies for cards written before those fields existed
const CM = P.cardMeta || [];
const cardFieldsOk = (w, lvl, dom, sw, co, where) => {
  if (!WEEKS.has(String(w)) || w === 0) err(`${where}: week ${w} is not a plan week`);
  if (!lvlOk(lvl)) err(`${where}: level must be 1–4`);
  domsOk(dom || [], "ml", `${where} ml domains`); domsOk(sw || [], "sw", `${where} software domains`); coList(co, where);
};
CM.forEach((r, i) => { if (!Array.isArray(r) || r.length < 3) err(`cards-meta.js cardMeta[${i}]: expected [week, level, [ml domains], [sw domains]?, [companies]?]`); else cardFieldsOk(r[0], r[1], r[2], r[3], r[4], `cards-meta.js cardMeta[${i}]`); });
(P.cards || []).forEach((c, i) => {
  if (c.w !== undefined) cardFieldsOk(c.w, c.lvl, c.dom, c.sw, c.co, `card #${i}`);
  else if (i >= CM.length) err(`card #${i}: a new card needs w (week) and lvl, or a row in cards-meta.js`);
});
if (CM.length > (P.cards || []).length) err(`cards-meta.js: ${CM.length} rows but only ${(P.cards || []).length} cards`);
const CCM = P.checkCardMeta || {};
for (const [k, v] of Object.entries(CCM.areas || {})) { if (!AREAS[k]) err(`cards-meta.js checkCardMeta.areas.${k}: not a concept area`); if (!lvlOk(v[0])) err(`cards-meta.js checkCardMeta.areas.${k}: level must be 1–4`); domsOk(v[1], "ml", `checkCardMeta.areas.${k}`); }
for (const [k, v] of Object.entries(CCM.concepts || {})) { if (!CONCEPTS[k]) err(`cards-meta.js checkCardMeta.concepts.${k}: not a concept`); if (!lvlOk(v[0])) err(`cards-meta.js checkCardMeta.concepts.${k}: level must be 1–4`); domsOk(v[1], "ml", `checkCardMeta.concepts.${k}`); }

// --- scorecard: one row per unit
UNITS.forEach((u) => { const r = (P.scorecard || []).filter((x) => x.u === u.n); if (r.length !== 1) err(`plan.js scorecard: needs exactly one row with u: ${u.n}`); else if (!r[0].repo || !r[0].paper || !(r[0].dsa >= 0)) err(`plan.js scorecard u ${u.n}: needs repo, paper and dsa`); });
(P.nonAI || []).forEach((n, i) => { if (!(n.m >= 1 && n.m <= 12)) err(`plan.js nonAI[${i}]: m must be a month 1–12 of the plan (month 1 = the month week 1 starts in)`); });

// --- opencv.js: the OpenCV side course (lessons, videos, chapter times, links, designs, concepts, cards)
const OCV = P.opencv;
if (!OCV || !(OCV.parts || []).length || !(OCV.lessons || []).length) err("opencv.js: PLAN.opencv needs parts and lessons");
else {
  const partNs = new Set();
  OCV.parts.forEach((p, i) => {
    if (!Number.isInteger(p.n) || partNs.has(p.n) || !p.t || !p.why) err(`opencv.js parts[${i}]: needs a unique number n, t and why`);
    if (!WEEKS.has(p.wk)) err(`opencv.js part ${p.n}: wk "${p.wk}" is not a week`);
    partNs.add(p.n);
  });
  (OCV.spine || []).forEach((x, i) => { need(x.id, `opencv.js spine[${i}]`); if (!x.best) err(`opencv.js spine[${i}]: needs best (what it's best for)`); });
  const ocIds = new Set();
  OCV.lessons.forEach((l, i) => {
    const where = `opencv.js lesson ${i + 1} (${l.id})`;
    if (!/^[a-z0-9-]+$/.test(l.id || "") || ocIds.has(l.id)) err(`${where}: id must be unique, lowercase letters, digits and dashes`);
    ocIds.add(l.id);
    if (!partNs.has(l.part)) err(`${where}: part ${l.part} is not in parts`);
    for (const f of ["t", "learn", "ex"]) if (!l[f]) err(`${where}: missing ${f}`);
    if (!(l.v || []).length && !(l.at || []).length) err(`${where}: needs at least one video (v) or chapter (at)`);
    (l.v || []).forEach((id) => need(id, where));
    (l.at || []).forEach((a, j) => { if (!Array.isArray(a) || !Number.isInteger(a[1]) || a[1] < 0 || !a[2]) err(`${where} at[${j}]: expected [video id, start second, chapter]`); else need(a[0], `${where} at[${j}]`); });
    (l.docs || []).forEach((d, j) => { if (!Array.isArray(d) || !d[0] || !isUrl(d[1])) err(`${where} docs[${j}]: expected [label, url]`); });
    (l.dq || []).forEach((id) => { if (!dqIds.has(id)) err(`${where}: dq "${id}" is not a design question`); });
    (l.c || []).forEach((c) => { if (!CONCEPTS[c]) err(`${where}: c "${c}" is not a concept in course.js`); });
    (l.cards || []).forEach((q) => { if (!cardQs.has(q)) err(`${where}: no card has the question "${q}"`); });
    if (l.part !== undefined && i > 0 && l.part < OCV.lessons[i - 1].part) err(`${where}: lessons must be in part order`);
  });
}

// --- genai.js: the GenAI engineer course (12 weeks: videos, build tasks, self-checks, flashcards, system designs)
const GEN = P.genai;
if (!GEN || !(GEN.weeks || []).length) err("genai.js: PLAN.genai needs weeks");
else {
  const unitNs = new Set((GEN.units || []).map((u) => u.n));
  if (!unitNs.size) err("genai.js: needs units");
  const dIds = new Set((GEN.designs || []).map((d) => d.id));
  if (dIds.size !== (GEN.designs || []).length) err("genai.js: design ids must be unique");
  (GEN.designs || []).forEach((d, i) => {
    const where = `genai.js design ${i + 1} (${d.id})`;
    if (!/^[a-z0-9-]+$/.test(d.id || "") || !d.t || !d.why) err(`${where}: needs id (lowercase letters, digits, dashes), t and why`);
    if (!Array.isArray(d.s) || d.s.length < 5) err(`${where}: needs its sections (s: [[heading, text], ...])`);
    (d.s || []).forEach((x, j) => { if (!Array.isArray(x) || !x[0] || !x[1]) err(`${where} section ${j + 1}: expected [heading, text]`); });
    (d.wk || []).forEach((n) => { if (!Number.isInteger(n) || n < 1 || n > 12) err(`${where}: wk ${n} is not a course week (1 to 12)`); });
  });
  const gw = new Set(), genaiCardQs = new Set();
  GEN.weeks.forEach((w) => {
    const where = `genai.js week ${w.n}`;
    if (!Number.isInteger(w.n) || w.n < 1 || gw.has(w.n)) err(`${where}: needs a unique week number`);
    gw.add(w.n);
    if (!unitNs.has(w.u)) err(`${where}: unit ${w.u} is not in units`);
    for (const f of ["t", "goal", "learn"]) if (!w[f]) err(`${where}: missing ${f}`);
    if (!w.build || !w.build.t || !w.build.spec || !(w.build.done || []).length) err(`${where}: needs build (t, spec and done items)`);
    if (!(w.v || []).length) err(`${where}: needs videos (v)`);
    (w.v || []).forEach(([id, why]) => { need(id, where); if (!why) err(`${where}: video ${id} needs a line on why to watch it`); });
    (w.read || []).forEach((r, j) => { if (!Array.isArray(r) || !r[0] || !isUrl(r[1]) || !r[2]) err(`${where} read[${j}]: expected [label, url, why]`); });
    if (!(w.q || []).length || w.q.length < 3) err(`${where}: needs at least 3 self-check questions`);
    (w.q || []).forEach(([q, a], j) => { if (!q || !a) err(`${where} self-check ${j + 1}: needs a question and an answer`); });
    if (!(w.cards || []).length) err(`${where}: needs flashcards (cards)`);
    (w.cards || []).forEach(([q, a], j) => {
      if (!q || !a) err(`${where} card ${j + 1}: needs q and a`);
      if (genaiCardQs.has(q)) err(`${where} card ${j + 1}: duplicate question "${q}"`);
      genaiCardQs.add(q);
    });
    (w.designs || []).forEach((id) => { if (!dIds.has(id)) err(`${where}: design "${id}" is not in designs`); });
  });
  if (gw.size !== 12) err(`genai.js: expected 12 weeks, found ${gw.size}`);
}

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
  `${P.mlDrills.length} drills, ${(P.practical || []).length} practical problems, ${(SD.drills || []).length} design drills, ${P.cards.length} cards (${decks.size} decks; ${P.cards.filter((c) => c.n).length} from your notes), ${(P.topics || []).length} interview topics, ${(P.notes || []).length} Notion notes, ${(P.companies || []).length} company loops, ${P._dateTokens} date tokens, ` +
  `${T1.size} Tier-1 companies (${Object.keys(CD.lists || {}).length} DSA lists over ${Object.keys(CD.probs || {}).length} problems), ${(P.drillBank || []).length + P.mlDrills.length} coding drills, ${(P.designQA || []).length + designIds.size} design questions, ${spikeIds.size} spikes, ${((P.opencv || {}).lessons || []).length} OpenCV lessons, ${((P.genai || {}).weeks || []).length} GenAI weeks, ${((P.genai || {}).designs || []).length} GenAI designs`);
