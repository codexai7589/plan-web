#!/usr/bin/env node
// Sanity checks for the site data. CI runs this on every push; run it locally after editing data files.
//   node scripts/validate.mjs
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { loadPlan, root } from "./load-data.mjs";

const errors = [];
const warn = [];
const err = (m) => errors.push(m);
const { PLAN: P } = loadPlan();

for (const k of ["videos", "meta", "sections", "setup", "months", "assignments", "dsa", "patterns", "mlDrills", "cards", "kits"])
  if (!P[k]) err(`PLAN.${k} is missing`);

// --- videos
const V = P.videos || {};
for (const [k, v] of Object.entries(V)) {
  if (!v.t) err(`video ${k}: missing title (t)`);
  if (!v.u && !v.q) err(`video ${k}: needs a direct link (u) or a search query (q)`);
  if (v.u) { try { new URL(v.u); } catch { err(`video ${k}: bad URL ${v.u}`); } }
}
const used = new Set();
const ref = (key, where) => { used.add(key); if (!V[key]) err(`${where}: unknown video key "${key}"`); };
const scanText = (s, where) => { for (const m of String(s).matchAll(/\[\[v:([a-z0-9_]+)\]\]/gi)) ref(m[1], where); };
scanText(JSON.stringify(P, (k, v) => (k === "kits" ? undefined : v)), "markdown token");
(P.setup?.videos || []).forEach((k) => ref(k, "setup.videos"));
(P.months || []).forEach((m) => {
  (m.videos || []).forEach((k) => ref(k, `month ${m.n}.videos`));
  (m.weeks || []).forEach((w) => (w.video || []).forEach((k) => ref(k, `month ${m.n} week ${w.n}.video`)));
});
(P.assignments || []).forEach((a) => (a.videos || []).forEach((k) => ref(k, `assignment ${a.id}.videos`)));
(P.mlDrills || []).forEach((d) => d.ref && ref(d.ref, `drill ${d.id}.ref`));
(P.nonAI || []).forEach((n, i) => (n.videos || []).forEach((k) => ref(k, `nonAI[${i}].videos`)));
{ const app = readFileSync(join(root, "assets/js/app.js"), "utf8"); for (const m of app.matchAll(/videoLink\("([a-z0-9_]+)"\)/g)) ref(m[1], "app.js"); scanText(app, "app.js"); }
const unused = Object.keys(V).filter((k) => !used.has(k));
if (unused.length) warn.push(`${unused.length} videos are in the library but not referenced (still shown on the Videos page): ${unused.join(", ")}`);

// --- months / weeks
if ((P.months || []).length !== 10) err(`expected 10 months, got ${(P.months || []).length}`);
(P.months || []).forEach((m) => { if ((m.weeks || []).length !== 4) err(`month ${m.n}: expected 4 weeks`); });

// --- assignments
const ids = new Set();
for (const a of P.assignments || []) {
  if (ids.has(a.id)) err(`duplicate assignment id ${a.id}`);
  ids.add(a.id);
  for (const f of ["title", "goal", "tasks"]) if (!a[f]) err(`assignment ${a.id}: missing ${f}`);
  if (a.kit) {
    if (!existsSync(join(root, a.kit))) err(`assignment ${a.id}: kit folder ${a.kit} does not exist`);
    else if (!P.kits?.[a.kit]) err(`assignment ${a.id}: kit ${a.kit} not in kits.generated.js (run: node scripts/build.mjs)`);
  }
}
const asgRef = (id, where) => id && !ids.has(id) && err(`${where}: unknown assignment "${id}"`);
asgRef(P.setup?.assignment, "setup.assignment");
(P.months || []).forEach((m) => {
  asgRef(m.exitAssignment, `month ${m.n}.exitAssignment`);
  (m.weeks || []).forEach((w) => asgRef(w.assignment, `month ${m.n} week ${w.n}.assignment`));
});
for (const d of P.mlDrills || []) if (d.kit && !existsSync(join(root, d.kit))) err(`drill ${d.id}: kit ${d.kit} missing`);

// --- generated kits must be up to date
for (const [path, kit] of Object.entries(P.kits || {}))
  for (const f of kit.files) {
    const p = join(root, path, f.name);
    if (!existsSync(p) || readFileSync(p, "utf8") !== f.content) { err(`kits.generated.js is stale (${path}/${f.name}): run node scripts/build.mjs`); break; }
  }

// --- DSA
const slugs = new Set();
for (const g of P.dsa || [])
  for (const it of g.items || []) {
    const [name, slug, diff] = it.split("|");
    if (!name || !slug || !/^[a-z0-9-]+$/.test(slug)) err(`DSA "${it}": expected "Name|slug|E/M/H"`);
    if (!["E", "M", "H"].includes(diff)) err(`DSA "${it}": difficulty must be E, M or H`);
    if (slugs.has(slug)) warn.push(`DSA slug repeated: ${slug} (progress is shared between the two entries)`);
    slugs.add(slug);
  }

// --- cards
// (card progress is keyed by position: add new cards at the END of cards.js)
(P.cards || []).forEach((c, i) => { if (!c.d || !c.q || !c.a) err(`card #${i}: needs d (deck), q and a`); });

warn.forEach((w) => console.log("warn: " + w));
if (errors.length) { errors.forEach((e) => console.error("ERROR: " + e)); console.error(`\n${errors.length} error(s)`); process.exit(1); }
console.log(`OK: ${Object.keys(V).length} videos, ${P.months.length} months, ${P.assignments.length} assignments, ${slugs.size} DSA problems, ${P.cards.length} cards, ${Object.keys(P.kits).length} kits`);
