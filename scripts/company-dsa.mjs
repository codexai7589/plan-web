// Builds assets/js/data/company-dsa.js: the most-asked LeetCode problems per Tier-1 company (tier1.js), by pattern.
//   node scripts/company-dsa.mjs <liquidslr dataset dir> <snehasishroy dataset dir> <neetcode .problemSiteData.json>
// Sources (public GitHub datasets of LeetCode's company tags; clone them anywhere, nothing is downloaded here):
//   A  https://github.com/liquidslr/interview-company-wise-problems   (CSV: Difficulty,Title,Frequency,Acceptance Rate,Link,Topics)
//   B  https://github.com/snehasishroy/leetcode-companywise-interview-questions (CSV: ID,URL,Title,Difficulty,Acceptance %,Frequency %)
//   NeetCode https://github.com/neetcode-gh/leetcode/.problemSiteData.json (pattern + solution video per problem)
// A company's list: problems from its folders in A and B, ranked by LeetCode's frequency score (the higher of the two),
// marked "recent" when they are in a last-6-months list. Companies with fewer than 20 problems of their own are filled
// from their sector's pool (problems frequent across the sector's companies that have data), marked as pool problems.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { loadPlan, root } from "./load-data.mjs";

const [A, B, NC] = process.argv.slice(2);
if (!A || !B || !NC) { console.error("usage: node scripts/company-dsa.mjs <datasetA> <datasetB> <problemSiteData.json>"); process.exit(1); }
const { PLAN: P } = loadPlan();
const KEEP = 40, TOP = 20;

function csv(text) { // RFC-4180-ish: quoted fields with commas
  const rows = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue;
    const out = []; let cur = "", q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch;
    }
    out.push(cur); rows.push(out);
  }
  return rows;
}
const slugOf = (url) => (url.match(/leetcode\.com\/problems\/([^/?#]+)/) || [])[1];
const D1 = { EASY: "E", MEDIUM: "M", HARD: "H", Easy: "E", Medium: "M", Hard: "H" };
const read = (f) => (existsSync(f) ? csv(readFileSync(f, "utf8")).slice(1) : []);

// LeetCode tags for every problem in dataset A (B has none), for the pattern of problems NeetCode doesn't cover.
const TAGS = {}, TITLE = {}, DIFF = {};
import { readdirSync } from "node:fs";
for (const co of readdirSync(A)) {
  for (const r of read(join(A, co, "5. All.csv"))) { const s = slugOf(r[4] || ""); if (!s) continue; TAGS[s] = r[5] || TAGS[s] || ""; TITLE[s] = r[1]; DIFF[s] = D1[r[0]]; }
}
const ncList = JSON.parse(readFileSync(NC, "utf8"));
const NCP = {}, NCV = {};
for (const x of ncList) { const s = (x.link || "").replace(/\/$/, ""); if (!s) continue; NCP[s] = x.pattern; if (x.video) NCV[s] = x.video; }

const CATS = ["Arrays & Hashing", "Two Pointers", "Sliding Window", "Stack", "Binary Search", "Linked List", "Trees", "Tries", "Heap / Priority Queue",
  "Backtracking", "Graphs", "Dynamic Programming", "Greedy", "Intervals", "Math & Geometry", "Bit Manipulation", "Design", "SQL", "Concurrency"];
function category(slug) {
  const tags = (TAGS[slug] || "").split(",").map((t) => t.trim()), has = (...t) => t.some((x) => tags.includes(x)), title = TITLE[slug] || slug;
  if (has("Database")) return "SQL";
  if (has("Concurrency")) return "Concurrency";
  if (has("Design")) return "Design";
  const nc = NCP[slug];
  if (nc && nc !== "JavaScript") return { "1-D Dynamic Programming": "Dynamic Programming", "2-D Dynamic Programming": "Dynamic Programming", "Advanced Graphs": "Graphs" }[nc] || nc;
  if (has("Trie")) return "Tries";
  if (has("Union Find", "Topological Sort", "Shortest Path", "Graph", "Graph Theory", "Minimum Spanning Tree", "Eulerian Circuit", "Strongly Connected Component", "Biconnected Component")) return "Graphs";
  if (has("Breadth-First Search", "Depth-First Search")) return has("Tree", "Binary Tree", "Binary Search Tree") ? "Trees" : "Graphs";
  if (has("Tree", "Binary Tree", "Binary Search Tree", "Segment Tree", "Binary Indexed Tree")) return "Trees";
  if (has("Heap (Priority Queue)")) return "Heap / Priority Queue";
  if (has("Backtracking")) return "Backtracking";
  if (has("Dynamic Programming", "Memoization")) return "Dynamic Programming";
  if (has("Linked List", "Doubly-Linked List")) return "Linked List";
  if (has("Sliding Window")) return "Sliding Window";
  if (has("Binary Search")) return "Binary Search";
  if (has("Stack", "Monotonic Stack", "Queue", "Monotonic Queue")) return "Stack";
  if (has("Two Pointers")) return "Two Pointers";
  if (/interval|meeting room/i.test(title)) return "Intervals";
  if (has("Greedy")) return "Greedy";
  if (has("Bit Manipulation")) return "Bit Manipulation";
  if (has("Math", "Geometry", "Number Theory", "Combinatorics", "Probability and Statistics")) return "Math & Geometry";
  return "Arrays & Hashing";
}

// One company's own problems: slug → { f, r }
function own(lc) {
  const [a, b] = (lc || "|").split("|"), m = {};
  const put = (s, f, r) => { if (!s) return; const x = m[s] || (m[s] = { f: 0, r: false }); x.f = Math.max(x.f, f); x.r = x.r || r; };
  for (const fa of (a || "").split("+").filter(Boolean)) {
    const recent = new Set(["1. Thirty Days.csv", "2. Three Months.csv", "3. Six Months.csv"].flatMap((f) => read(join(A, fa, f)).map((r) => slugOf(r[4] || ""))));
    for (const r of read(join(A, fa, "5. All.csv"))) { const s = slugOf(r[4] || ""); put(s, parseFloat(r[2]) || 0, recent.has(s)); if (s && !TITLE[s]) { TITLE[s] = r[1]; DIFF[s] = D1[r[0]]; } }
  }
  for (const fb of (b || "").split("+").filter(Boolean)) {
    const recent = new Set(["thirty-days.csv", "three-months.csv", "six-months.csv"].flatMap((f) => read(join(B, fb, f)).map((r) => slugOf(r[1] || ""))));
    for (const r of read(join(B, fb, "all.csv"))) { const s = slugOf(r[1] || ""); put(s, parseFloat(r[5]) || 0, recent.has(s)); if (s && !TITLE[s]) { TITLE[s] = r[2]; DIFF[s] = D1[r[3]]; } }
  }
  return m;
}
const missing = [];
const OWN = {};
for (const c of P.tier1) {
  const [a, b] = (c.lc || "|").split("|");
  for (const fa of (a || "").split("+").filter(Boolean)) if (!existsSync(join(A, fa))) missing.push(`${c.id}: A/${fa}`);
  for (const fb of (b || "").split("+").filter(Boolean)) if (!existsSync(join(B, fb))) missing.push(`${c.id}: B/${fb}`);
  OWN[c.id] = own(c.lc);
}
// Sector pools: problems frequent across a sector's companies with their own data (each company's scores scaled to its top problem).
const POOL = {};
for (const sec of P.sectors) {
  const score = {};
  for (const c of P.tier1.filter((x) => x.s === sec.id && x.id !== "deepmind")) {
    const m = OWN[c.id], mx = Math.max(1, ...Object.values(m).map((x) => x.f));
    for (const [s, x] of Object.entries(m)) { const y = score[s] || (score[s] = { sc: 0, n: 0 }); y.sc += x.f / mx; y.n++; }
  }
  POOL[sec.id] = Object.entries(score).sort((p, q) => q[1].n - p[1].n || q[1].sc - p[1].sc).map(([s, y]) => [s, Math.round((100 * y.sc) / Math.max(1, y.n))]);
}
const used = new Set(), lists = {};
for (const c of P.tier1) {
  const m = OWN[c.id];
  const mine = Object.entries(m).sort((p, q) => q[1].f - p[1].f || (TITLE[p[0]] || "").localeCompare(TITLE[q[0]] || "")).slice(0, KEEP);
  const items = mine.map(([s, x]) => `${s}|${Math.round(x.f)}|${x.r ? "r" : ""}`);
  let pool = "";
  if (mine.length < TOP) {
    pool = c.s;
    for (const [s, sc] of POOL[c.s] || []) { if (items.length >= TOP) break; if (!m[s]) items.push(`${s}|${sc}|p`); }
  }
  items.forEach((it) => used.add(it.split("|")[0]));
  lists[c.id] = { own: Object.keys(m).length, pool, items };
}
const course = new Set(Object.keys(P.dsaVideo || {}));
const probs = {}, nc = {};
for (const s of [...used].sort()) {
  probs[s] = `${(TITLE[s] || s).replace(/\|/g, "/")}|${DIFF[s] || "M"}|${CATS.indexOf(category(s))}`;
  if (!course.has(s) && NCV[s]) nc[s] = NCV[s];
}
const out = `/* GENERATED by scripts/company-dsa.mjs: do not edit by hand, re-run the script.
 * The most-asked LeetCode problems per Tier-1 company, from public datasets of LeetCode's company tags:
 * ${"liquidslr/interview-company-wise-problems"} and snehasishroy/leetcode-companywise-interview-questions (snapshots of 2026).
 * lists[company]: own = problems the datasets tag with the company; pool = the sector whose pool filled a thin list;
 * items = "slug|frequency 0-100|flags" (r = also in a last-6-months list, p = from the sector pool), most asked first.
 * probs[slug] = "Title|E/M/H|pattern index into cats". nc[slug] = NeetCode's solution video for problems outside the course.
 */
window.PLAN = window.PLAN || {};
PLAN.companyDsa = ${JSON.stringify({
    src: [
      { t: "liquidslr/interview-company-wise-problems", u: "https://github.com/liquidslr/interview-company-wise-problems" },
      { t: "snehasishroy/leetcode-companywise-interview-questions", u: "https://github.com/snehasishroy/leetcode-companywise-interview-questions" },
      { t: "NeetCode problem list (patterns and solution videos)", u: "https://github.com/neetcode-gh/leetcode" },
    ],
    top: TOP, cats: CATS, lists, probs, nc,
  }, null, 0).replace(/("[a-z0-9]+":\{"own")/g, "\n  $1").replace(/,"probs":/, ',\n"probs":').replace(/,"nc":/, ',\n"nc":')};
`;
writeFileSync(join(root, "assets/js/data/company-dsa.js"), out);
const thin = P.tier1.filter((c) => lists[c.id].pool).map((c) => `${c.id}(${lists[c.id].own})`);
console.log(`wrote company-dsa.js: ${P.tier1.length} companies, ${Object.keys(probs).length} problems (${[...used].filter((s) => course.has(s)).length} in the course, ${Object.keys(nc).length} with a NeetCode video)`);
console.log("filled from a sector pool:", thin.join(" "));
if (missing.length) console.log("MISSING dataset folders:", missing.join(", "));
