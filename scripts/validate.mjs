#!/usr/bin/env node
// Sanity checks for the site data. CI runs this on every push; run it locally after editing data files.
//   node scripts/validate.mjs
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { loadPlan, root } from "./load-data.mjs";

const errors = [];
const warn = [];
const err = (m) => errors.push(m);
const { PLAN: P } = loadPlan();

for (const k of ["lib", "watch", "readings", "videos", "meta", "sections", "setup", "months", "assignments", "projects",
  "karpathyWay", "dsa", "dsaLearn", "dsaVideo", "patterns", "mlDrills", "cards", "kits"])
  if (!P[k]) err(`PLAN.${k} is missing`);

const LIB = P.lib || {};
const V = P.videos || {};
const isUrl = (u) => { try { new URL(u); return true; } catch { return false; } };

// --- months / weeks: the week keys everything else points to ("0" = setup, "m.w")
if ((P.months || []).length !== 10) err(`expected 10 months, got ${(P.months || []).length}`);
(P.months || []).forEach((m) => { if ((m.weeks || []).length !== 4) err(`month ${m.n}: expected 4 weeks`); });
const WEEKS = new Set(["0", ...(P.months || []).flatMap((m) => (m.weeks || []).map((w) => `${m.n}.${w.n}`))]);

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
  if (!WEEKS.has(k)) err(`course.js watch: unknown week "${k}" (use "0" or "month.week")`);
  const inWeek = new Set();
  (lines || []).forEach((line, i) => {
    const m = /^(\?)?([A-Za-z0-9_-]{11})\s*\|\s*(\S.*)$/.exec(line);
    if (!m) return err(`course.js watch["${k}"][${i}]: expected "<YouTube ID> | note" (optional leading "?"), got "${line}"`);
    const id = m[2];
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
asgRef(P.setup?.assignment, "setup.assignment");
(P.months || []).forEach((m) => {
  asgRef(m.exitAssignment, `month ${m.n}.exitAssignment`);
  (m.weeks || []).forEach((w) => asgRef(w.assignment, `month ${m.n} week ${w.n}.assignment`));
});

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

// --- drills
for (const d of P.mlDrills || []) {
  if (d.ref) need(d.ref, `drill ${d.id}.ref`);
  if (d.kit) kitRef(d.kit, `drill ${d.id}`);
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
  groups.add(`${g.m}.${g.w}`);
  for (const it of g.items || []) {
    const [name, slug, diff] = it.split("|");
    if (!name || !slug || !/^[a-z0-9-]+$/.test(slug)) err(`DSA "${it}": expected "Name|slug|E/M/H"`);
    if (!["E", "M", "H"].includes(diff)) err(`DSA "${it}": difficulty must be E, M or H`);
    if (slugs.has(slug)) warn.push(`DSA slug repeated: ${slug} (progress is shared between the two entries)`);
    slugs.add(slug);
  }
}
for (const [k, list] of Object.entries(P.dsaLearn || {})) {
  if (!groups.has(k)) err(`dsa-videos.js dsaLearn["${k}"]: no DSA group with m.w = ${k} in dsa.js`);
  (list || []).forEach((id) => need(id, `dsaLearn["${k}"]`));
}
for (const [slug, id] of Object.entries(P.dsaVideo || {})) {
  if (!slugs.has(slug)) warn.push(`dsaVideo["${slug}"]: no such problem in dsa.js`);
  need(id, `dsaVideo["${slug}"]`);
}
const noVideo = [...slugs].filter((s) => !(P.dsaVideo || {})[s]);
if (noVideo.length) warn.push(`${noVideo.length} DSA problems have no solution video: ${noVideo.join(", ")}`);

// --- cards (card progress is keyed by position: add new cards at the END of cards.js)
(P.cards || []).forEach((c, i) => { if (!c.d || !c.q || !c.a) err(`card #${i}: needs d (deck), q and a`); });

const unusedLib = Object.keys(LIB).filter((id) => !used.has(id));
if (unusedLib.length) warn.push(`${unusedLib.length} library.js videos are not used anywhere (they still show on the Library page): ${unusedLib.join(", ")}`);

warn.forEach((w) => console.log("warn: " + w));
if (errors.length) { errors.forEach((e) => console.error("ERROR: " + e)); console.error(`\n${errors.length} error(s)`); process.exit(1); }
const watchLines = Object.values(P.watch).flat();
console.log(`OK: ${Object.keys(LIB).length} videos in the library (${watchLines.length} in the course, ${watchLines.filter((l) => !l.startsWith("?")).length} core), ` +
  `${Object.values(P.readings).flat().length} readings, ${Object.keys(V).length} channels/playlists, ${P.months.length} months, ` +
  `${P.assignments.length} assignments, ${P.projects.length} projects, ${Object.keys(P.kits).length} kits, ` +
  `${slugs.size} DSA problems (${Object.keys(P.dsaVideo).length} solution videos, ${Object.values(P.dsaLearn).flat().length} pattern lectures), ` +
  `${P.mlDrills.length} drills, ${P.cards.length} cards`);
