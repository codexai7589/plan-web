/* Plan dates. The plan is written for week 1 starting Monday, Jan 4, 2027 (PLAN.meta.start as shipped);
 * Settings → Start date moves it. PlanDates.apply(PLAN, start) runs once, before anything renders:
 * every ISO date of the plan (setup week, units, weeks, meta) shifts by the same number of days, the date ranges
 * are rewritten, and dated text in the data carries tokens that are filled in here:
 *   ⟦2027-11-21|My⟧             a plan date, shifted, then formatted ("November 2027")
 *   ⟦2027-09-13~2027-10-31|mr⟧  a plan date range ("Sep–Oct 2027")
 *   ⟦M2~M5|mro⟧                 months of the non-AI calendar, where month 1 is the month week 1 starts in ("Feb–May")
 * Single formats: wmdy "Mon Jan 4, 2027" · mdy "Jan 4, 2027" · md "Jan 4" · Md "January 4" · my "Nov 2027" ·
 *   My "November 2027" · M "November" · y "2027" · season "early 2028" · yrend (the week-52 post) ·
 *   Hol / hol (week 52's name: "Holiday" when the week holds Dec 24 – Jan 1, else "Mid-season").
 * Range formats: r "Nov 22, 2027 – Feb 27, 2028" (the style of every week and unit) · rn "Aug 9 – Sep 12" ·
 *   ra "Jan 4 → Nov 21, 2027" · rm "Jan – Sep 12, 2027" · mr "Sep–Oct 2027" · mrs "Mar – Jul 2028" · mro "Feb–May".
 * Dates that aren't plan dates (hiring research "as of late 2026", video titles, URLs) are plain text and never move.
 * No DOM here: scripts/validate.mjs loads this file in Node to check every token.
 */
(function (root) {
  "use strict";
  const MON3 = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const MONF = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const WD3 = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const pad = (n) => String(n).padStart(2, "0");
  const parseD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const ymd = (d) => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return ymd(d); };
  const days = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
  const isISO = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s) && ymd(parseD(s)) === s;
  // Week 1 always starts on a Monday: any other day moves to the next Monday.
  const monday = (s) => { const d = parseD(s); d.setDate(d.getDate() + ((8 - d.getDay()) % 7)); return ymd(d); };
  const MIN = "2024-01-01", MAX = "2040-12-31";

  function one(D, f) {
    const y = D.getFullYear(), m = D.getMonth(), d = D.getDate();
    switch (f) {
      case "wmdy": return `${WD3[D.getDay()]} ${MON3[m]} ${d}, ${y}`;
      case "mdy": return `${MON3[m]} ${d}, ${y}`;
      case "md": return `${MON3[m]} ${d}`;
      case "Md": return `${MONF[m]} ${d}`;
      case "my": return `${MON3[m]} ${y}`;
      case "My": return `${MONF[m]} ${y}`;
      case "M": return MONF[m];
      case "y": return String(y);
      case "season": return (m < 4 ? "early " : m < 8 ? "mid-" : "late ") + y;
      case "yrend": { // week 52: a year-end post when the week holds Dec 31, else a one-year post
        const e = new Date(y, m, d + 6);
        return e.getFullYear() !== y || (m === 11 && d === 25) ? `Year-end post: what you built in ${y}` : "One-year post: what you built in weeks 1–52";
      }
      case "Hol": case "hol": { // week 52: the holiday review week, or a mid-season review when the plan has moved
        let h = false;
        for (let i = 0; i < 7; i++) { const x = new Date(y, m, d + i); if ((x.getMonth() === 11 && x.getDate() >= 24) || (x.getMonth() === 0 && x.getDate() === 1)) h = true; }
        return f === "Hol" ? (h ? "Holiday" : "Mid-season") : (h ? "holiday" : "mid-season");
      }
    }
    return "";
  }
  function span(A, B, f) {
    const ya = A.getFullYear(), ma = A.getMonth(), da = A.getDate(), yb = B.getFullYear(), mb = B.getMonth(), db = B.getDate();
    const sameY = ya === yb, sameM = sameY && ma === mb;
    switch (f) {
      case "r": return sameM ? `${MON3[ma]} ${da}–${db}, ${yb}` : sameY ? `${MON3[ma]} ${da} – ${MON3[mb]} ${db}, ${yb}` : `${MON3[ma]} ${da}, ${ya} – ${MON3[mb]} ${db}, ${yb}`;
      case "rn": return sameM ? `${MON3[ma]} ${da}–${db}` : `${MON3[ma]} ${da} – ${MON3[mb]} ${db}`;
      case "ra": return sameY ? `${MON3[ma]} ${da} → ${MON3[mb]} ${db}, ${yb}` : `${MON3[ma]} ${da}, ${ya} → ${MON3[mb]} ${db}, ${yb}`;
      case "rm": return sameY ? `${MON3[ma]} – ${MON3[mb]} ${db}, ${yb}` : `${MON3[ma]} ${ya} – ${MON3[mb]} ${db}, ${yb}`;
      case "mr": return sameM ? `${MON3[ma]} ${ya}` : sameY ? `${MON3[ma]}–${MON3[mb]} ${yb}` : `${MON3[ma]} ${ya} – ${MON3[mb]} ${yb}`;
      case "mrs": return sameM ? `${MON3[ma]} ${ya}` : sameY ? `${MON3[ma]} – ${MON3[mb]} ${yb}` : `${MON3[ma]} ${ya} – ${MON3[mb]} ${yb}`;
      case "mro": return ma === mb ? MON3[ma] : `${MON3[ma]}–${MON3[mb]}`;
    }
    return "";
  }
  const SINGLE = ["wmdy", "mdy", "md", "Md", "my", "My", "M", "y", "season", "yrend", "Hol", "hol"];
  const RANGE = ["r", "rn", "ra", "rm", "mr", "mrs", "mro"];
  const TOKEN = /⟦(\d{4}-\d{2}-\d{2}|M\d{1,2})(?:~(\d{4}-\d{2}-\d{2}|M\d{1,2}))?\|([A-Za-z]+)⟧/g;

  // A date context: `shift` days from the written plan; `at` resolves a token anchor; `fill` expands a string.
  function make(defaultStart, start) {
    const shift = days(defaultStart, start), S = parseD(start);
    const at = (a) => (a[0] === "M" ? new Date(S.getFullYear(), S.getMonth() + Number(a.slice(1)) - 1, 1) : parseD(addDays(a, shift)));
    const fill = (s) => s.replace(TOKEN, (t, a, b, f) => { const r = b ? span(at(a), at(b), f) : one(at(a), f); return r || t; });
    return { shift, start, defaultStart, at, fill };
  }
  function walk(o, fill) {
    for (const k in o) {
      const v = o[k];
      if (typeof v === "string") { if (v.indexOf("⟦") >= 0) o[k] = fill(v); }
      else if (v && typeof v === "object") walk(v, fill);
    }
  }
  // Pick the start (a valid date in range, moved to a Monday; anything else means the written plan), shift, fill.
  function apply(P, wanted) {
    const def = P.meta.start;
    const start = isISO(wanted) && wanted >= MIN && wanted <= MAX ? monday(wanted) : def;
    const ctx = make(def, start);
    if (ctx.shift) {
      const mv = (o) => { o.start = addDays(o.start, ctx.shift); o.end = addDays(o.end, ctx.shift); o.dates = span(parseD(o.start), parseD(o.end), "r"); };
      mv(P.setup);
      P.units.forEach((u) => { mv(u); u.weeks.forEach(mv); });
      ["start", "end", "setupStart"].forEach((k) => { if (P.meta[k]) P.meta[k] = addDays(P.meta[k], ctx.shift); });
    }
    P.meta.defaultStart = def;
    walk(P, ctx.fill);
    return ctx;
  }
  root.PlanDates = { MON3, MONF, WD3, parseD, ymd, addDays, days, isISO, monday, MIN, MAX, one, span, SINGLE, RANGE, TOKEN, make, apply };
})(typeof window !== "undefined" ? window : globalThis);
