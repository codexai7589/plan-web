#!/usr/bin/env node
// Checks every direct YouTube link in the video library with YouTube's oEmbed endpoint
// (no API key needed). Dead/private videos are reported so you can fix videos.js;
// every video also has a search fallback link in the site, so a dead link never strands you.
//   node scripts/check_links.mjs           (needs Node 18+ and internet)
import { loadPlan } from "./load-data.mjs";

const { PLAN } = loadPlan();
const entries = Object.entries(PLAN.videos).filter(([, v]) => v.u && /youtube\.com\/(watch|playlist)\?|youtu\.be\//.test(v.u)) // channel pages are not checkable via oEmbed;
const bad = [];
let ok = 0;

async function check([key, v]) {
  const url = "https://www.youtube.com/oembed?format=json&url=" + encodeURIComponent(v.u);
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "plan-link-check" } });
      if (r.ok) {
        const j = await r.json();
        ok++;
        return console.log(`ok   ${key.padEnd(22)} ${j.title}`);
      }
      if ([400, 401, 403, 404].includes(r.status)) {
        bad.push(`${key}: HTTP ${r.status} for ${v.u} (expected "${v.t}")`);
        return console.log(`BAD  ${key.padEnd(22)} HTTP ${r.status} ${v.u}`);
      }
    } catch (e) { /* network hiccup: retry */ }
    await new Promise((res) => setTimeout(res, 1000 * (attempt + 1)));
  }
  bad.push(`${key}: could not be checked (${v.u})`);
}

for (let i = 0; i < entries.length; i += 6) await Promise.all(entries.slice(i, i + 6).map(check));
console.log(`\n${ok} ok, ${bad.length} bad, ${Object.keys(PLAN.videos).length - entries.length} not checked (channel pages and search-only entries)`);
if (bad.length) {
  console.log("\nFix these in assets/js/data/videos.js (replace the id, or delete `u` to fall back to search):\n- " + bad.join("\n- "));
  process.exit(1);
}
