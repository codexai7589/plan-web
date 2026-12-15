#!/usr/bin/env node
// Checks every YouTube video the course uses (library.js), every direct link in videos.js and the YouTube links of the
// Tier-1 pages (designVideos in tier1-design.js and app-designs.js, company-dsa.js NeetCode videos) with YouTube's oEmbed endpoint (no API key needed).
//   dead    = deleted, private or a wrong ID: fix the ID (library.js / videos.js). Fails the run.
//   no embed = the owner disabled playback on other sites. library.js must mark these with a 4th element
//             "noembed" (the site then shows a "Watch on YouTube" card instead of a broken player).
//             An unmarked one fails the run; a marked one that plays again is reported.
//   node scripts/check_links.mjs           (needs Node 18+ and internet)
import { loadPlan } from "./load-data.mjs";

const { PLAN } = loadPlan();
const items = [
  ...Object.entries(PLAN.lib || {}).map(([id, L]) => ({ key: id, url: "https://www.youtube.com/watch?v=" + id, title: L[0], file: "library.js", marked: L[3] === "noembed" })),
  ...Object.entries(PLAN.videos || {})
    .filter(([, v]) => v.u && /youtube\.com\/(watch|playlist)\?|youtu\.be\//.test(v.u)) // channel pages are not checkable via oEmbed
    .map(([key, v]) => ({ key, url: v.u, title: v.t, file: "videos.js" })),
  // Tier-1 pages: design walkthroughs and NeetCode solutions. They open on YouTube, so only a dead one matters.
  ...Object.entries(PLAN.designVideos || {}).filter(([id]) => !(PLAN.lib || {})[id])
    .map(([id, v]) => ({ key: id, url: "https://www.youtube.com/watch?v=" + id, title: v[0], file: "designVideos (tier1-design.js / app-designs.js)" })),
  ...[...new Set(Object.values(PLAN.companyDsa?.nc || {}))].filter((id) => !(PLAN.lib || {})[id])
    .map((id) => ({ key: id, url: "https://www.youtube.com/watch?v=" + id, title: "NeetCode: " + Object.keys(PLAN.companyDsa.nc).find((k) => PLAN.companyDsa.nc[k] === id), file: "company-dsa.js" })),
];
const dead = [], noEmbed = [], unknown = [], unmarked = [], embeddableAgain = [];
let ok = 0;

async function check(it) {
  const url = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(it.url);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "plan-link-check" } });
      if (r.ok) { ok++; if (it.marked) embeddableAgain.push(`${it.key}: ${it.title}`); return; }
      if (r.status === 401) {
        noEmbed.push(`${it.key} (${it.file}): ${it.title}`);
        if (it.file === "library.js" && !it.marked) unmarked.push(`${it.key}: ${it.title}`);
        return console.log(`NOEMBED ${it.key.padEnd(24)} ${it.title}${it.marked ? " (marked)" : " (NOT marked)"}`);
      }
      if ([400, 403, 404].includes(r.status)) {
        dead.push(`${it.key} (${it.file}): HTTP ${r.status}, expected "${it.title}"`);
        return console.log(`DEAD    ${it.key.padEnd(24)} HTTP ${r.status} ${it.url}`);
      }
    } catch (e) { /* network hiccup: retry */ }
    await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
  }
  unknown.push(`${it.key} (${it.file}): could not be checked`);
}

for (let i = 0; i < items.length; i += 8) await Promise.all(items.slice(i, i + 8).map(check));
console.log(`\n${ok} ok, ${dead.length} dead, ${noEmbed.length} not embeddable, ${unknown.length} unchecked (of ${items.length}; channel pages and search-only entries are skipped)`);
if (embeddableAgain.length) console.log("\nMarked \"noembed\" but they play in embeds again (remove the mark in library.js):\n- " + embeddableAgain.join("\n- "));
if (unknown.length) console.log("\nCould not be checked (network):\n- " + unknown.join("\n- "));
if (unmarked.length) console.log("\nEmbedding was turned off (or the video went private: open it to see). If it still plays on youtube.com, add \"noembed\" as a 4th element in library.js; otherwise replace it:\n- " + unmarked.join("\n- "));
if (dead.length) console.log("\nDead links. Replace the ID in the file named (and everywhere it is used; validate.mjs lists the places):\n- " + dead.join("\n- "));
if (dead.length || unmarked.length) process.exit(1);
