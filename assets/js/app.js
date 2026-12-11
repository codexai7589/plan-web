/* App: hash router + page renderers. No framework, no build step. */
(function () {
  "use strict";
  const P = window.PLAN;
  const esc = MD.esc;
  const inl = MD.inline;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  /* ------------------------------------------------------------ helpers */
  const parseD = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const todayStr = () => Store.setting("simDate", "") || Store.today();
  const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
  const pct = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  const fmtDate = (s) => parseD(s).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" });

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
    return `<label class="chk ${cls || ""}"><input type="checkbox" data-check="${esc(id)}" ${Store.isChecked(id) ? "checked" : ""}><span>${label}</span></label>`;
  }

  function embedUrl(u) {
    if (!u) return null;
    let m = u.match(/[?&]v=([\w-]{6,})/);
    if (m) return "https://www.youtube-nocookie.com/embed/" + m[1];
    m = u.match(/[?&]list=([\w-]+)/);
    if (m) return "https://www.youtube-nocookie.com/embed/videoseries?list=" + m[1];
    return null;
  }

  function vid(key, opts) {
    const v = P.videos[key];
    if (!v) return `<div class="vrow missing">Missing video: ${esc(key)}</div>`;
    const emb = embedUrl(v.u);
    return `<div class="vrow">
      <input type="checkbox" title="Watched" data-check="v:${esc(key)}" ${Store.isChecked("v:" + key) ? "checked" : ""}>
      <div class="vmain">${MD.videoLink(key)}${v.len ? ` <span class="pill">${esc(v.len)}</span>` : ""}${v.k === "playlist" ? ' <span class="pill">playlist</span>' : ""}${v.k === "channel" ? ' <span class="pill">channel</span>' : ""}${!v.u ? ' <span class="pill" title="Opens a YouTube search for this exact title">search link</span>' : ""}</div>
      ${emb && !(opts && opts.noEmbed) ? `<button class="small ghost" data-embed="${esc(emb)}">Play here</button>` : ""}
    </div>`;
  }
  const vids = (keys, opts) => (keys || []).map((k) => vid(k, opts)).join("");

  function setContext(title, text) {
    window.CURRENT_CONTEXT = { title, text: String(text || "").replace(/<[^>]+>/g, " ").replace(/\s+\n/g, "\n").replace(/[ \t]+/g, " ").trim() };
    if (window.Tutor) Tutor.contextChanged();
  }

  function askBtn(label, prompt, mode) {
    return `<button class="small ask" data-ask="${esc(prompt)}" data-mode="${esc(mode || "tutor")}">🤖 ${esc(label)}</button>`;
  }

  function progressBar(p, label) {
    return `<div class="pbar" title="${p}%"><div style="width:${p}%"></div></div>${label ? `<div class="small muted">${label}</div>` : ""}`;
  }

  /* Lookups */
  const allWeeks = () => P.months.flatMap((m) => m.weeks.map((w) => Object.assign({ month: m }, w)));
  const findWeek = (mn, wn) => { const m = P.months.find((x) => x.n === mn); return m && m.weeks.find((w) => w.n === wn); };
  const findAssign = (id) => P.assignments.find((a) => a.id === id);
  const dsaFor = (m, w) => P.dsa.filter((g) => g.m === m && (w == null || g.w === w));
  const parseProb = (s) => { const [name, slug, diff] = s.split("|"); return { name, slug, diff }; };
  const allProbs = () => P.dsa.flatMap((g) => g.items.map((s) => Object.assign({ m: g.m, w: g.w, topic: g.topic }, parseProb(s))));

  function weekTaskIds(m, w) {
    const ids = [];
    w.core.forEach((_, i) => ids.push(`m${m.n}w${w.n}:c:${i}`));
    return ids;
  }
  function monthProgress(m) {
    const ids = m.weeks.flatMap((w) => weekTaskIds(m, w));
    const done = ids.filter((id) => Store.isChecked(id)).length;
    return { done, total: ids.length, p: pct(done, ids.length) };
  }

  function currentPhase() {
    const t = todayStr();
    if (t < P.setup.start) return { kind: "before", days: daysBetween(t, P.setup.start), startDays: daysBetween(t, P.meta.start) };
    if (t <= P.setup.end) return { kind: "setup", startDays: daysBetween(t, P.meta.start) };
    for (const m of P.months) {
      if (t >= m.start && t <= m.end) {
        const w = m.weeks.find((w) => t >= w.start && t <= w.end) || m.weeks[m.weeks.length - 1];
        return { kind: "week", month: m, week: w };
      }
    }
    return { kind: "after" };
  }

  function weekOffset(m, w, back) {
    const list = allWeeks();
    const i = list.findIndex((x) => x.month.n === m.n && x.n === w.n);
    return i - back >= 0 ? list[i - back] : null;
  }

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
    s.due = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    Store.setCard(id, s);
  }
  function streak(obj) {
    let n = 0; const d = parseD(todayStr());
    if (!obj[todayStr()]) d.setDate(d.getDate() - 1);
    for (;;) {
      const k = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      if (obj[k]) { n++; d.setDate(d.getDate() - 1); } else break;
    }
    return n;
  }

  /* ------------------------------------------------------------ pages */
  const pages = {};

  pages.dashboard = function () {
    const ph = currentPhase();
    const t = todayStr();
    const coreIds = P.months.flatMap((m) => m.weeks.flatMap((w) => weekTaskIds(m, w)));
    const coreDone = coreIds.filter((i) => Store.isChecked(i)).length;
    const probs = allProbs().filter((p) => p.m > 0);
    const dsaDone = probs.filter((p) => Store.dsa(p.slug).done).length;
    const asg = P.assignments;
    const asgDone = asg.filter((a) => Store.isChecked("a:" + a.id + ":done")).length;
    const dc = dueCards();
    const vidKeys = Object.keys(P.videos);
    const watched = vidKeys.filter((k) => Store.isChecked("v:" + k)).length;

    let status = "";
    let weekBlock = "";
    if (ph.kind === "before") {
      status = `<p class="big">Setup phase starts in <strong>${ph.days} day${ph.days === 1 ? "" : "s"}</strong> (Dec 14). Month 1 starts in <strong>${ph.startDays} days</strong> (Mon Jan 4, 2027).</p><p>You can start the setup checklist today.</p>`;
      weekBlock = setupCard();
    } else if (ph.kind === "setup") {
      status = `<p class="big">🛠️ <strong>Setup phase</strong> (Dec 14–31). Month 1 starts in <strong>${ph.startDays} days</strong>.</p>`;
      weekBlock = setupCard();
    } else if (ph.kind === "week") {
      const m = ph.month, w = ph.week;
      status = `<p class="big">📍 <strong>Month ${m.n}</strong> · ${esc(m.theme)} · <strong>Week ${w.n}</strong> (${esc(w.dates)})</p>`;
      weekBlock = thisWeekCard(m, w);
    } else {
      status = `<p class="big">🎉 The 10-month plan is complete. Write the retrospective and plan the next 6 months (Month 10, week 4).</p>`;
    }

    const dow = parseD(t).getDay();
    const sched = [["Sun", "4 h", "1 h blank-file rebuild · 1.5 h project · 1 h writing (README + post) · 30 min weekly review + plan next week"],
      ["Mon", "1.5 h", "Concept + math by hand (deep-dive steps a–b)"], ["Tue", "1.5 h", "From-scratch implementation (step c)"],
      ["Wed", "1.5 h", "DSA: 2 problems (Months 7–10: 1 problem + 1 mock / practical drill)"], ["Thu", "1.5 h", "Verify, break, test (steps d–e) or paper reading"],
      ["Fri", "1.5 h", "DSA: 2 problems + the week's Anki cards"], ["Sat", "5 h", "Build block: the week's project/replication, experiments"]][dow];

    let rebuild = "";
    if (ph.kind === "week") {
      const a = weekOffset(ph.month, ph.week, 1), b = weekOffset(ph.month, ph.week, 4);
      rebuild = `<div class="card"><h3>🔁 This Sunday's blank-file rebuild</h3>
        <ul>${a ? `<li>1 week ago: <a href="#/week/${a.month.n}-${a.n}">${esc(a.title)}</a></li>` : ""}${b ? `<li>~4 weeks ago: <a href="#/week/${b.month.n}-${b.n}">${esc(b.title)}</a></li>` : ""}${!a && !b ? "<li>Nothing yet: your first rebuild is next Sunday.</li>" : ""}</ul>
        <p class="small muted">Empty file, timer on, no notes. Can't do it? Re-study it.</p></div>`;
    }
    const nonai = P.nonAI.find((x) => x.m === (ph.kind === "week" ? ph.month.n : 1));

    const html = `
      <section class="hero">
        <h1>${esc(P.meta.title)}</h1>
        <p class="sub">${esc(P.meta.subtitle)} · Jan 4 → Oct 31, 2027 · ₹0</p>
        <p class="muted">${fmtDate(t)}${Store.setting("simDate", "") ? " (simulated date: change in Settings)" : ""}</p>
        ${status}
        <p class="motto">“${esc(P.meta.motto)}”</p>
      </section>
      <section class="tiles">
        <div class="tile"><div class="num">${pct(coreDone, coreIds.length)}%</div><div>Core tasks (${coreDone}/${coreIds.length})</div>${progressBar(pct(coreDone, coreIds.length))}</div>
        <div class="tile"><div class="num">${dsaDone}</div><div>DSA solved / 170</div>${progressBar(pct(dsaDone, 170))}</div>
        <div class="tile"><div class="num">${asgDone}</div><div>Assignments / ${asg.length}</div>${progressBar(pct(asgDone, asg.length))}</div>
        <a class="tile link" href="#/flashcards"><div class="num">${dc.due.length + dc.fresh.length}</div><div>Flashcards due today</div><div class="small muted">Review streak: ${streak(Store.state.reviews)} days</div></a>
        <div class="tile"><div class="num">${streak(Store.state.activity)}</div><div>Day streak (any progress)</div></div>
        <a class="tile link" href="#/videos"><div class="num">${watched}</div><div>Videos watched / ${vidKeys.length}</div></a>
      </section>
      <section class="grid2">
        <div>${weekBlock}</div>
        <div>
          <div class="card"><h3>📅 Today (${sched[0]}, ${sched[1]})</h3><p>${esc(sched[2])}</p>
            <p class="small muted">Daily: 15 min flashcards · 5 min journal · 30 min non-AI video. Bad week? Protect only Anki, the Sunday rebuild and the Saturday build.</p>
            <a class="btn" href="#/journal/${isoWeekKey(t)}">Open this week's journal</a> <a class="btn ghost" href="#/flashcards">Review cards</a></div>
          ${rebuild}
          ${nonai ? `<div class="card"><h3>🌍 Non-AI theme this month: ${esc(nonai.theme)}</h3>${vids(nonai.videos, { noEmbed: true })}<p class="small muted">Extract: ${esc(nonai.extract)}</p></div>` : ""}
          ${redoCard()}
        </div>
      </section>
      <section class="card"><h3>🗺️ The 10 months</h3>
        <div class="timeline">${P.months.map((m) => { const mp = monthProgress(m); const cur = ph.kind === "week" && ph.month.n === m.n;
          return `<a class="tl ${cur ? "cur" : ""}" href="#/month/${m.n}"><div class="tl-h">M${m.n} · ${esc(m.dates)}</div><div class="tl-t">${esc(m.theme)}</div>${progressBar(mp.p)}</a>`; }).join("")}</div>
      </section>`;
    setContext("Dashboard", ph.kind === "week" ? `Current: Month ${ph.month.n} (${ph.month.theme}), Week ${ph.week.n}: ${ph.week.title}. Core: ${ph.week.core.join("; ")}` : "Setup phase / overview");
    return html;
  };

  function setupCard() {
    const s = P.setup;
    return `<div class="card"><h3>🛠️ ${esc(s.title)} · ${esc(s.dates)}</h3>
      ${s.tasks.map((t, i) => chk("setup:" + i, inl(t))).join("")}
      <h4>Videos</h4>${vids(s.videos)}
      <p><a class="btn" href="#/assignment/${s.assignment}">Setup assignment →</a> <a class="btn ghost" href="#/dsa">10 warm-up problems →</a></p></div>`;
  }

  function thisWeekCard(m, w) {
    const groups = dsaFor(m.n, w.n);
    return `<div class="card week-card"><h3>🎯 This week: ${esc(w.title)}</h3>
      <p class="muted small">Month ${m.n}, week ${w.n} · ${esc(w.dates)} · <a href="#/week/${m.n}-${w.n}">open week page →</a></p>
      <h4>▶ Primary video</h4>${vids(w.video)}
      <h4>Core</h4>${w.core.map((c, i) => chk(`m${m.n}w${w.n}:c:${i}`, inl(c))).join("")}
      ${w.stretch.length ? `<h4>Stretch</h4>${w.stretch.map((c, i) => chk(`m${m.n}w${w.n}:s:${i}`, inl(c))).join("")}` : ""}
      <h4>DSA: ${esc(w.dsa)}</h4>${groups.length ? groups.map(dsaList).join("") : '<p class="small muted">Mocks / drills this week (Drills page).</p>'}
      ${w.done ? `<p class="done-when">✅ Done when: ${inl(w.done)}</p>` : ""}
      ${w.assignment ? `<p><a class="btn" href="#/assignment/${w.assignment}">Assignment: ${esc((findAssign(w.assignment) || {}).title || w.assignment)} →</a></p>` : ""}</div>`;
  }

  function redoCard() {
    const t = todayStr();
    const due = allProbs().filter((p) => { const s = Store.dsa(p.slug); return s.redo && s.redo <= t && !s.redone; });
    if (!due.length) return "";
    return `<div class="card"><h3>🔂 DSA redo list (due)</h3>${due.map(probRow).join("")}</div>`;
  }

  /* ---- sections (markdown) */
  pages.section = function (id) {
    const s = P.sections.find((x) => x.id === id);
    if (!s) return notFound();
    setContext(s.title, s.md);
    return `<article class="prose">${MD.render(s.md)}</article>`;
  };

  /* ---- setup */
  pages.setup = function () {
    setContext("Setup phase", P.setup.tasks.join("\n"));
    return `<h1>🛠️ Setup phase · ${esc(P.setup.dates)}</h1>${setupCard()}
      <div class="card"><h3>Blackwell check (RTX 5060 Ti)</h3>${MD.render(P.sections.find((s) => s.id === "hardware").md.split("| What |")[0].split("# 6. Hardware notes: RTX 5060 Ti 12 GB")[1])}</div>`;
  };

  /* ---- month */
  pages.month = function (n) {
    const m = P.months.find((x) => x.n === +n);
    if (!m) return notFound();
    const mp = monthProgress(m);
    const nonai = P.nonAI.find((x) => x.m === m.n);
    const sc = P.scorecard.find((x) => x.m === m.n);
    const paper = (p, i, kind) => `<li>${chk(`m${m.n}:paper:${kind}:${i}`, `<a href="${esc(p.u)}" target="_blank" rel="noopener">${esc(p.t)}</a>`)}</li>`;
    setContext(`Month ${m.n}: ${m.theme}`, `Goal: ${m.goal}\nDeliverable: ${m.deliverable}\n` + m.weeks.map((w) => `Week ${w.n} (${w.dates}) ${w.title}: ${w.core.join("; ")}`).join("\n") + `\nExit test: ${m.exit}`);
    return `
      <p class="crumbs"><a href="#/">Dashboard</a> › Month ${m.n}</p>
      <h1>Month ${m.n} · ${esc(m.name)}</h1>
      <p class="sub">${esc(m.theme)}</p>
      <div class="card"><p><strong>Goal:</strong> ${inl(m.goal)}</p><p><strong>Main deliverable:</strong> ${inl(m.deliverable)}</p>${progressBar(mp.p, `${mp.done}/${mp.total} core tasks`)}
        <p>${askBtn("Quiz me on this month", `Quiz me on Month ${m.n}: ${m.theme}. Start easy.`, "quiz")} ${askBtn("Give me the big picture", `Give me a big-picture map of Month ${m.n} (${m.theme}): how the weeks connect and what an interviewer expects me to know at the end.`, "explain")}</p></div>
      <section class="weeks">${m.weeks.map((w) => {
        const done = weekTaskIds(m, w).filter((i) => Store.isChecked(i)).length;
        return `<a class="card wk" href="#/week/${m.n}-${w.n}"><div class="small muted">Week ${w.n} · ${esc(w.dates)}</div><h3>${esc(w.title)}</h3>
          <div class="small">▶ ${esc((P.videos[w.video[0]] || {}).t || "—")}</div>${progressBar(pct(done, w.core.length), `${done}/${w.core.length} core`)}</a>`; }).join("")}</section>
      <div class="grid2">
        <div class="card"><h3>📺 Videos this month</h3>${vids(m.videos)}</div>
        <div>
          ${m.code.length ? `<div class="card"><h3>💻 Code & docs (lookup while coding)</h3><ul>${m.code.map((c) => `<li><a href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.t)}</a></li>`).join("")}</ul></div>` : ""}
          ${m.papers.deep.length || m.papers.skim.length ? `<div class="card"><h3>📄 Papers</h3>${m.papers.deep.length ? `<h4>Deep</h4><ul class="plain">${m.papers.deep.map((p, i) => paper(p, i, "d")).join("")}</ul>` : ""}${m.papers.skim.length ? `<h4>Skim</h4><ul class="plain">${m.papers.skim.map((p, i) => paper(p, i, "s")).join("")}</ul>` : ""}</div>` : ""}
          <div class="card"><h3>✅ Month ${m.n} exit test</h3><p>${inl(m.exit)}</p>${chk(`m${m.n}:exit`, "Passed")}
            ${m.exitAssignment ? `<p><a class="btn" href="#/assignment/${m.exitAssignment}">Exit-test assignment →</a></p>` : ""}</div>
          <div class="card"><h3>🧪 Monthly exam</h3>${chk(`m${m.n}:exam:write`, "1st of the month: wrote 10 questions I should answer by month end")}${chk(`m${m.n}:exam:answer`, "Last Sunday: answered them closed-book")}
            <textarea class="note" data-text="exam:${m.n}" placeholder="Your 10 questions…">${esc(Store.getText("exam:" + m.n))}</textarea></div>
          ${nonai ? `<div class="card"><h3>🌍 Non-AI: ${esc(nonai.theme)}</h3>${vids(nonai.videos, { noEmbed: true })}<p class="small">${esc(nonai.why)}</p><p class="small muted">Extract: ${esc(nonai.extract)}</p></div>` : ""}
          ${sc ? `<div class="card"><h3>📊 Scorecard targets</h3><p>Repo: ${esc(sc.repo)} · Paper: ${esc(sc.paper)} · Posts: ${sc.posts} · DSA total: ${sc.dsa}</p><a href="#/scorecard">Open scorecard →</a></div>` : ""}
        </div>
      </div>`;
  };

  /* ---- week */
  pages.week = function (arg) {
    const [mn, wn] = arg.split("-").map(Number);
    const m = P.months.find((x) => x.n === mn);
    const w = findWeek(mn, wn);
    if (!m || !w) return notFound();
    const a = findAssign(w.assignment);
    const prev = weekOffset(m, w, 1), next = weekOffset(m, w, -1);
    const groups = dsaFor(m.n, w.n);
    setContext(`Month ${m.n} Week ${w.n}: ${w.title}`, `Theme: ${m.theme}\nCore:\n- ${w.core.join("\n- ")}\nStretch: ${w.stretch.join("; ")}\nDone when: ${w.done}\nDSA: ${w.dsa}\nAssignment: ${a ? a.title + " — " + a.goal + "\nTasks: " + a.tasks.join("; ") : "-"}`);
    return `
      <p class="crumbs"><a href="#/">Dashboard</a> › <a href="#/month/${m.n}">Month ${m.n}</a> › Week ${w.n}</p>
      <h1>${esc(w.title)}</h1>
      <p class="sub">Month ${m.n} · Week ${w.n} · ${esc(w.dates)}</p>
      <div class="grid2">
        <div>
          <div class="card"><h3>▶ Primary video (watch once, no code-along)</h3>${vids(w.video)}
            <p class="small muted">Within 24 h: close it and rebuild from a blank file. Stuck 20+ min? Re-watch only that segment.</p>
            <div class="embed-slot"></div></div>
          <div class="card"><h3>Core (must do)</h3>${w.core.map((c, i) => chk(`m${m.n}w${w.n}:c:${i}`, inl(c))).join("")}
            ${w.stretch.length ? `<h4>Stretch (only if ahead)</h4>${w.stretch.map((c, i) => chk(`m${m.n}w${w.n}:s:${i}`, inl(c))).join("")}` : ""}
            ${w.done ? `<p class="done-when">✅ Done when: ${inl(w.done)}</p>` : ""}</div>
          <div class="card"><h3>🧩 DSA: ${esc(w.dsa)}</h3>${groups.length ? groups.map(dsaList).join("") : '<p class="small muted">See the Drills page for this week\'s mocks/practical drills.</p>'}</div>
        </div>
        <div>
          ${a ? `<div class="card"><h3>📝 Assignment</h3><p><strong>${esc(a.title)}</strong></p><p class="small">${inl(a.goal)}</p>${a.kit ? '<p class="small">🧰 Includes a starter kit with tests.</p>' : ""}
            ${chk("a:" + a.id + ":done", "Assignment complete")}<p><a class="btn" href="#/assignment/${a.id}">Open assignment →</a></p></div>` : ""}
          <div class="card"><h3>🤖 Ask the tutor</h3><p class="wrap-btns">
            ${askBtn("Explain the key idea", `Explain the key idea of this week ("${w.title}") from intuition to math with shapes.`, "explain")}
            ${askBtn("Give me a hint", `I'm working on this week's assignment and I'm stuck on: `, "tutor")}
            ${askBtn("Review my code", "Review my code:\n\n```python\n\n```", "review")}
            ${askBtn("Quiz me", `Quiz me on this week's topic: ${w.title}.`, "quiz")}
            ${askBtn("Mock interview", `Run a 15-minute mock interview round on: ${w.title}.`, "interviewer")}</p></div>
          <div class="card"><h3>🔬 Deep-dive checklist (per component)</h3>
            ${["Decompose: component tree written in journal", "Intuition: what breaks without each component?", "Math by hand: forward + gradient + shapes", "From scratch from a BLANK file", "Verify: allclose vs reference", "Break it: predicted first, then ran", "Teach: README / post draft", "Retain: 5–10 cards added"].map((t, i) => chk(`m${m.n}w${w.n}:dd:${i}`, esc(t))).join("")}</div>
          <div class="card"><h3>📓 Journal</h3><p class="small muted">Predictions vs results, open questions, today's "why" question.</p>
            <a class="btn ghost" href="#/journal/${isoWeekKey(w.start)}">Open journal ${isoWeekKey(w.start)} →</a></div>
        </div>
      </div>
      <p class="pager">${prev ? `<a href="#/week/${prev.month.n}-${prev.n}">← ${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a href="#/week/${next.month.n}-${next.n}">${esc(next.title)} →</a>` : ""}</p>`;
  };

  /* ---- DSA */
  function probRow(p) {
    const s = Store.dsa(p.slug);
    const lc = "https://leetcode.com/problems/" + p.slug + "/";
    const nc = MD.ytSearch("NeetCode " + p.name + " leetcode");
    const today = todayStr();
    const redoDue = s.redo && !s.redone ? (s.redo <= today ? `<span class="pill warn">redo due</span>` : `<span class="pill">redo ${esc(s.redo)}</span>`) : "";
    return `<div class="prob ${s.done ? "done" : ""}">
      <input type="checkbox" data-dsa="${esc(p.slug)}" ${s.done ? "checked" : ""} title="Solved">
      <a href="${lc}" target="_blank" rel="noopener">${esc(p.name)}</a>
      <span class="diff ${p.diff}">${p.diff === "E" ? "Easy" : p.diff === "M" ? "Medium" : "Hard"}</span>
      <a class="small" href="${nc}" target="_blank" rel="noopener" title="NeetCode video (watch only after a 25-min attempt)">▶ NeetCode</a>
      ${redoDue}
      <span class="grow"></span>
      ${s.redo && !s.redone ? `<button class="small ghost" data-redone="${esc(p.slug)}">Redone ✓</button>` : `<button class="small ghost" data-redo="${esc(p.slug)}" title="Needed the solution: schedule a blank-file redo in 7 days">Needed solution → redo in 7d</button>`}
      <button class="small ghost ask" data-ask="${esc(`I'm solving LeetCode "${p.name}". Give me a first hint only (pattern + what to think about), no code.`)}" data-mode="tutor">🤖 hint</button>
    </div>`;
  }
  function dsaList(g) {
    return `<div class="dsa-group"><div class="small muted">${esc(g.topic)}</div>${g.items.map((s) => probRow(Object.assign({ m: g.m, w: g.w }, parseProb(s)))).join("")}</div>`;
  }

  pages.dsa = function () {
    const probs = allProbs();
    const targets = { 1: 20, 2: 40, 3: 60, 4: 80, 5: 100, 6: 120, 7: 135, 8: 150, 9: 160, 10: 170 };
    let cum = 0;
    const rows = P.months.map((m) => {
      const ps = probs.filter((p) => p.m === m.n);
      const d = ps.filter((p) => Store.dsa(p.slug).done).length;
      cum += d;
      return `<tr><td><a href="#dsa-m${m.n}">M${m.n}</a></td><td>${d}/${ps.length}</td><td>${cum} / ${targets[m.n]}</td><td>${progressBar(pct(d, ps.length))}</td></tr>`;
    }).join("");
    setContext("DSA track", "DSA method: template → 3 problems → pattern card → re-solve 1 week later. Problems: " + probs.map((p) => p.name).join(", "));
    const months = [0].concat(P.months.map((m) => m.n));
    return `<h1>🧩 DSA track (~170 problems)</h1>
      <div class="grid2">
        <div class="card"><h3>Method</h3>${MD.render(`For each pattern: learn the template → solve 3 problems → write the **pattern** (not the solution) on a card → re-solve one problem from a blank file 1 week later.

Stuck for 25 min? Read the solution, close it, re-implement it, and press **Needed solution → redo in 7d**. It will show up on your dashboard when due.

Videos: [[v:neetcode_150]] · [[v:striver_channel]] · [[v:striver_dp]] · [[v:striver_graph]]`)}
          <div class="timer" data-timer="dsa" data-min="25"></div></div>
        <div class="card"><h3>Progress vs targets</h3><table><thead><tr><th>Month</th><th>Solved</th><th>Cumulative / target</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>
      </div>
      ${redoCard()}
      <details class="card"><summary><strong>📐 Pattern templates (put these on cards)</strong></summary>
        <div class="tablewrap"><table><thead><tr><th>Pattern</th><th>When</th><th>Template</th></tr></thead><tbody>${P.patterns.map((p) => `<tr><td><strong>${esc(p.p)}</strong></td><td>${esc(p.when)}</td><td><code>${esc(p.tpl)}</code></td></tr>`).join("")}</tbody></table></div></details>
      ${months.map((mn) => `<section class="card" id="dsa-m${mn}"><h3>${mn === 0 ? "Warm-up (setup phase)" : `Month ${mn} · ${esc(P.months[mn - 1].dates)}`}</h3>
        ${P.dsa.filter((g) => g.m === mn).map((g) => `<h4>${g.w ? "Week " + g.w + ": " : ""}${esc(g.topic)}</h4>${dsaList(g)}`).join("")}</section>`).join("")}`;
  };

  /* ---- assignments */
  pages.assignments = function () {
    const groups = [0].concat(P.months.map((m) => m.n));
    setContext("Assignments", P.assignments.map((a) => a.title).join("\n"));
    return `<h1>📝 Assignments</h1>
      <div class="card">${MD.render(`One assignment per week plus each month's exit test. Assignments with 🧰 include a **starter kit**: a Python file with function signatures + docstrings (no solutions) and a pytest file that checks your code against PyTorch/NumPy references or hand-computed numbers.

**How to use a kit:** copy the folder into \`from-scratch-ml/\`, run \`pytest\` (everything fails), fill in the TODOs from a blank mind, re-run until green. Never open the tests to reverse-engineer the answer before trying.`)}</div>
      ${groups.map((g) => {
        const list = P.assignments.filter((a) => a.m === g);
        if (!list.length) return "";
        return `<section class="card"><h3>${g === 0 ? "Setup" : `Month ${g} · ${esc(P.months[g - 1].theme)}`}</h3>
          <div class="alist">${list.map((a) => `<a class="arow ${Store.isChecked("a:" + a.id + ":done") ? "done" : ""}" href="#/assignment/${a.id}">
            <span>${Store.isChecked("a:" + a.id + ":done") ? "✅" : "⬜"}</span><span class="grow">${a.w === 5 ? "<strong>Exit test:</strong> " : a.w ? `W${a.w}: ` : ""}${esc(a.title)}</span>${a.kit ? '<span class="pill">🧰 kit</span>' : ""}<span class="pill">${a.hours} h</span></a>`).join("")}</div></section>`;
      }).join("")}`;
  };

  pages.assignment = function (id) {
    const a = findAssign(id);
    if (!a) return notFound();
    const m = P.months.find((x) => x.n === a.m);
    const list = (title, items, prefix) => items && items.length ? `<h3>${title}</h3>${prefix ? items.map((t, i) => chk(`a:${a.id}:${prefix}:${i}`, inl(t))).join("") : `<ul>${items.map((t) => `<li>${inl(t)}</li>`).join("")}</ul>`}` : "";
    const kit = a.kit && P.kits && P.kits[a.kit];
    setContext(`Assignment: ${a.title}`, `Goal: ${a.goal}\nTasks:\n- ${a.tasks.join("\n- ")}\nAcceptance: ${(a.acceptance || []).join("; ")}\nBreak it: ${(a.breakIt || []).join("; ")}` + (kit ? "\nStarter kit function signatures:\n" + (kit.files.find((f) => /\.py$/.test(f.name) && !/^test_/.test(f.name)) || {}).content : ""));
    return `
      <p class="crumbs"><a href="#/assignments">Assignments</a> › ${m ? `<a href="#/month/${m.n}">Month ${m.n}</a> › ` : ""}${a.w && a.w < 5 ? `<a href="#/week/${a.m}-${a.w}">Week ${a.w}</a>` : a.w === 5 ? "Exit test" : "Setup"}</p>
      <h1>${esc(a.title)}</h1>
      <p class="sub">≈ ${a.hours} h ${a.kit ? "· 🧰 starter kit included" : ""}</p>
      <div class="grid2">
        <div class="card">
          <p><strong>Goal:</strong> ${inl(a.goal)}</p>
          ${list("Tasks", a.tasks, "t")}
          ${list("Deliverables", a.deliverables)}
          ${list("Acceptance criteria", a.acceptance)}
          ${list("💥 Break it (predict first, then run)", a.breakIt, "b")}
          ${list("Stretch", a.stretch, "s")}
          <hr>${chk("a:" + a.id + ":done", "<strong>Assignment complete</strong>")}
          <textarea class="note" data-text="asg:${a.id}" placeholder="Notes: links to your repo/commit, results, surprises…">${esc(Store.getText("asg:" + a.id))}</textarea>
        </div>
        <div>
          ${a.videos && a.videos.length ? `<div class="card"><h3>📺 Videos</h3>${vids(a.videos)}<div class="embed-slot"></div></div>` : ""}
          <div class="card"><h3>🤖 Tutor</h3><p class="wrap-btns">
            ${askBtn("I'm stuck: hint", `I'm working on the assignment "${a.title}". I'm stuck on: `, "tutor")}
            ${askBtn("Review my code", `Review my code for the assignment "${a.title}":\n\n\`\`\`python\n\n\`\`\``, "review")}
            ${askBtn("Explain a concept", `For the assignment "${a.title}", explain: `, "explain")}
            ${askBtn("Quiz me after finishing", `I finished the assignment "${a.title}". Quiz me to check I really understand it.`, "quiz")}</p></div>
          ${a.w === 5 || /exit/i.test(a.title) ? `<div class="card"><h3>⏱️ Timer</h3><div class="timer" data-timer="asg-${a.id}" data-min="${Math.round(a.hours * 60)}"></div></div>` : ""}
        </div>
      </div>
      ${a.kit ? kitBlock(a.kit) : ""}`;
  };

  function kitBlock(path) {
    const kit = P.kits && P.kits[path];
    if (!kit) return `<div class="card"><h3>🧰 Starter kit</h3><p>Folder <code>${esc(path)}</code> in the repo.</p></div>`;
    return `<div class="card kit"><h3>🧰 Starter kit: <code>${esc(path)}/</code></h3>
      <p class="small muted">Copy these files into <code>from-scratch-ml/</code>, then run <code>pytest -q</code>. Requirements: ${esc(kit.requires || "numpy, pytest")}.</p>
      <div class="tabs">${kit.files.map((f, i) => `<button class="tab ${i === 0 ? "on" : ""}" data-tab="${i}">${esc(f.name)}</button>`).join("")}</div>
      ${kit.files.map((f, i) => `<div class="tabpane" data-pane="${i}" ${i ? "hidden" : ""}>
        <div class="codewrap"><button class="copy-btn" data-copy>Copy</button><button class="copy-btn dl" data-download="${esc(f.name)}">Download</button><pre><code>${esc(f.content)}</code></pre></div></div>`).join("")}
    </div>`;
  }

  /* ---- drills */
  pages.drills = function () {
    setContext("Drills: ML coding, practical coding, system design", P.mlDrills.map((d) => d.t + ": " + d.spec).join("\n"));
    return `<h1>⏱️ Drills</h1>
      <div class="card">${MD.render("ML coding drills: from Month 3, **one a week, from a blank file, timed**. Practical coding (OpenAI/Anthropic style): from Month 6. System design: from Month 7.")}</div>
      <section class="card"><h2>🧮 ML coding drills</h2>
        <div class="tablewrap"><table class="drills"><thead><tr><th>Drill</th><th>Target</th><th>Best</th><th>Timer</th><th></th></tr></thead><tbody>
        ${P.mlDrills.map((d) => { const s = Store.drill(d.id); return `<tr><td><strong>${esc(d.t)}</strong><div class="small muted">${esc(d.spec)}</div>
          <div class="small">From Month ${d.from} · reference after your attempt: ${MD.videoLink(d.ref)}${d.kit ? ` · <a href="#/assignment/${esc((P.assignments.find((a) => a.kit === d.kit) || {}).id || "")}">tests in kit</a>` : ""}</div></td>
          <td>${d.min} min</td><td>${s.best ? fmtSec(s.best) : "—"}<div class="small muted">${s.attempts || 0} attempts</div></td>
          <td><div class="timer" data-timer="drill:${d.id}" data-min="${d.min}" data-record="${d.id}"></div></td>
          <td>${askBtn("Review", `Review my timed attempt at the drill "${d.t}" (spec: ${d.spec}):\n\n\`\`\`python\n\n\`\`\``, "review")}</td></tr>`; }).join("")}
        </tbody></table></div></section>
      <section class="card"><h2>🏗️ Practical coding (multi-stage, 60–90 min)</h2>
        <p class="small muted">Requirements arrive in stages. Write tests as you go; talk out loud; refactor between stages. Don't read stage N+1 before finishing stage N. Video: ${MD.videoLink("arjancodes")}</p>
        ${P.practical.map((p) => `<details class="pr"><summary><strong>${esc(p.t)}</strong> · ${p.min} min · ${p.stages.filter((_, i) => Store.isChecked(`pr:${p.id}:${i}`)).length}/${p.stages.length} stages</summary>
          <div class="timer" data-timer="pr:${p.id}" data-min="${p.min}"></div>
          ${p.stages.map((s, i) => `<details class="stage"><summary>Stage ${i + 1}</summary>${chk(`pr:${p.id}:${i}`, esc(s))}</details>`).join("")}
          ${askBtn("Act as the interviewer for this", `Act as the interviewer for a practical coding round: "${p.t}". Give me stage 1 only, wait for my code, then reveal the next stage. Stages: ${p.stages.join(" | ")}`, "interviewer")}</details>`).join("")}
      </section>
      <section class="card"><h2>🏛️ ML system design</h2>
        <h4>Framework</h4><ol>${P.sysDesign.framework.map((f) => `<li>${esc(f)}</li>`).join("")}</ol>
        <h4>Practice designs</h4>${P.sysDesign.prompts.map((p, i) => `<div class="sd">${chk("sd:" + i, esc(p))} ${askBtn("Interview me", `Run an ML system design interview: "${p}". Use the framework: ${P.sysDesign.framework.join(" → ")}. Ask clarifying-question style prompts and push back on my numbers.`, "interviewer")}</div>`).join("")}
        <p>${MD.videoLink("hello_interview")} · ${MD.videoLink("exponent_mlsd")}</p></section>`;
  };

  function fmtSec(s) { s = Math.round(s); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

  /* ---- flashcards */
  let fcState = { deck: "All", current: null, shown: false };
  pages.flashcards = function () {
    const decks = ["All"].concat(Array.from(new Set(allCards().map((c) => c.d))));
    const { due, fresh, all } = dueCards(fcState.deck);
    const queue = due.concat(fresh);
    if (!fcState.current || !queue.find((c) => c.id === fcState.current)) { fcState.current = queue.length ? queue[0].id : null; fcState.shown = false; }
    const card = all.find((c) => c.id === fcState.current);
    setContext("Flashcards", card ? "Current card: " + card.q : "Flashcards page");
    return `<h1>🧠 Flashcards (spaced repetition)</h1>
      <div class="card row"><label>Deck <select id="fc-deck">${decks.map((d) => `<option ${d === fcState.deck ? "selected" : ""}>${esc(d)}</option>`).join("")}</select></label>
        <span>Due: <strong>${due.length}</strong> · New today: <strong>${fresh.length}</strong> · Total: ${all.length}</span>
        <span class="grow"></span><span class="small muted">Review streak: ${streak(Store.state.reviews)} days</span></div>
      <div class="card fc">${card ? `
        <div class="fc-deck pill">${esc(card.d)}</div>
        <div class="fc-q">${inl(card.q)}</div>
        ${fcState.shown ? `<div class="fc-a">${inl(card.a)}</div>
          <div class="fc-grades"><button data-grade="0" class="bad">Again</button><button data-grade="3">Hard</button><button data-grade="4" class="good">Good</button><button data-grade="5">Easy</button></div>`
          : `<p class="small muted">Answer out loud (or on paper) first.</p><button id="fc-show" class="btn">Show answer (space)</button>`}
        <p>${askBtn("Explain this card deeper", `Explain this flashcard more deeply and give me a related harder question: Q: ${card.q} A: ${card.a}`, "explain")}</p>`
        : `<p>🎉 Nothing due. Add 5–10 cards for today's topic below.</p>`}</div>
      <div class="grid2">
        <div class="card"><h3>Add a card</h3>
          <label>Deck <input id="fc-new-d" list="fc-decks" value="${esc(fcState.deck === "All" ? "DL" : fcState.deck)}"><datalist id="fc-decks">${decks.slice(1).map((d) => `<option value="${esc(d)}">`).join("")}</datalist></label>
          <label>Question <textarea id="fc-new-q" rows="2"></textarea></label>
          <label>Answer <textarea id="fc-new-a" rows="3"></textarea></label>
          <button id="fc-add" class="btn">Add card</button></div>
        <div class="card"><h3>Anki export / settings</h3>
          <p class="small">Prefer real Anki? Export all cards as a tab-separated file and import it in Anki (File → Import).</p>
          <button id="fc-export" class="btn ghost">Download cards.txt for Anki</button>
          <label>New cards per day <input id="fc-newday" type="number" min="0" max="100" value="${Store.setting("newPerDay", 10)}"></label>
          <h4>Your cards (${Store.state.customCards.length})</h4>
          <div class="mycards">${Store.state.customCards.map((c) => `<div class="small">${esc(c.d)} · ${esc(c.q)} <button class="small ghost" data-delcard="${esc(c.id)}">✕</button></div>`).join("") || '<p class="small muted">None yet.</p>'}</div></div>
      </div>`;
  };

  /* ---- videos */
  pages.videos = function () {
    const used = new Map();
    const add = (k, where) => { if (!used.has(k)) used.set(k, []); used.get(k).push(where); };
    P.setup.videos.forEach((k) => add(k, "Setup"));
    P.months.forEach((m) => { m.videos.forEach((k) => add(k, `M${m.n}`)); m.weeks.forEach((w) => w.video.forEach((k) => add(k, `M${m.n}W${w.n}`))); });
    P.nonAI.forEach((n) => n.videos.forEach((k) => add(k, `Non-AI M${n.m}`)));
    const groups = { "Big picture & setup": [], "Math & foundations": [], "Deep learning & LLMs": [], "Systems, GPUs & scaling": [], "RL & post-training": [], "Interp & multimodal": [], "Interview prep": [], "Podcasts": [], "Non-AI (Section 11)": [] };
    const cat = (k) => {
      if (/^(karpathy_deepdive|karpathy_channel)$/.test(k)) return "Big picture & setup";
      if (/^(b3_linalg|b3_calc|b3_nn|campusx|sq_|mit_|brunton|ng_)/.test(k)) return "Math & foundations";
      if (/^(micrograd|makemore|z2h|buildgpt|tokenizer|gpt2|b3_attention|vizuara_llm|vizuara_channel|umar_transformer|umar_llama|umar_channel|raschka|cs231n|cs336$|cs336_resource|cs336_arch)/.test(k)) return "Deep learning & LLMs";
      if (/^(cs336_gpus|cs336_scaling|cs336_parallel|umar_dist|umar_flash|umar_quant|gpumode|fcc_cuda|vizuara_deepseek)/.test(k)) return "Systems, GPUs & scaling";
      if (/^(mutual_rl|abbeel|silver|cs285|umar_lora|umar_dpo|umar_rlhf|cs336_rl|cs336_eval|rush_tts|yannic)/.test(k)) return "RL & post-training";
      if (/^(nanda|b3_facts|outlier|umar_vlm)/.test(k)) return "Interp & multimodal";
      if (/^(neetcode|striver|arjancodes|exponent|hello_interview)/.test(k)) return "Interview prep";
      if (/^(dwarkesh|lex_)/.test(k)) return "Podcasts";
      return "Non-AI (Section 11)";
    };
    Object.keys(P.videos).forEach((k) => groups[cat(k)].push(k));
    const total = Object.keys(P.videos).length;
    const watched = Object.keys(P.videos).filter((k) => Store.isChecked("v:" + k)).length;
    setContext("Video library", Object.values(P.videos).map((v) => v.t + " — " + v.c).join("\n"));
    return `<h1>📺 Video library</h1>
      <div class="card row"><input id="vfilter" placeholder="Filter videos… (title, channel, month like M3)" class="grow"><span>${watched}/${total} watched</span></div>
      <div class="card small muted">${MD.render("Every entry has a direct link (▶) and a 🔎 search fallback. **Play here** embeds the video on this page (works when the site is served over http, e.g. with the start script or on GitHub Pages). Remember the rule: **one primary video per topic**; watch once, close it, rebuild from a blank file.")}</div>
      ${Object.entries(groups).map(([g, keys]) => keys.length ? `<section class="card vgroup"><h3>${esc(g)}</h3>${keys.map((k) => `<div class="vitem" data-filter="${esc((P.videos[k].t + " " + P.videos[k].c + " " + (used.get(k) || []).join(" ")).toLowerCase())}">${vid(k)}<div class="small muted used">${(used.get(k) || []).map((u) => `<span class="pill">${esc(u)}</span>`).join(" ")}</div></div>`).join("")}<div class="embed-slot"></div></section>` : "").join("")}`;
  };

  /* ---- non-AI */
  pages.nonai = function () {
    setContext("Non-AI learning", P.nonAI.map((n) => `M${n.m} ${n.theme}`).join("\n"));
    return `<h1>🌍 Non-AI learning: one video theme a month (~30 min/day)</h1>
      <div class="card">${MD.render(P.nonAInotes)}</div>
      ${P.nonAI.map((n) => `<section class="card"><h3>Month ${n.m} · ${esc(n.theme)}</h3>
        <p class="small">${esc(n.why)}</p>${vids(n.videos, { noEmbed: true })}
        <p><strong>Extract:</strong> ${esc(n.extract)}</p>
        ${chk("nonai:" + n.m, "Theme done + 1-page summary written")}
        <textarea class="note" data-text="nonai:${n.m}" placeholder="1-page summary · 3 ideas I'll apply · 5 card ideas">${esc(Store.getText("nonai:" + n.m))}</textarea></section>`).join("")}`;
  };

  /* ---- applications / interview */
  const STAGES = ["Researching", "Referral asked", "Applied", "Recruiter call", "Screen / take-home", "Onsite", "Offer", "Rejected", "Withdrawn"];
  pages.applications = function () {
    const apps = Store.apps();
    setContext("Applications & behavioral prep", "Applications: " + apps.map((a) => `${a.company} (${a.role}) — ${a.stage}`).join("; "));
    return `<h1>📨 Applications, stories & "why us"</h1>
      <section class="card"><h3>Tracker</h3>
        <form id="app-form" class="appform">
          <input name="company" placeholder="Company" required><input name="role" placeholder="Role"><input name="loc" placeholder="Location">
          <input name="link" placeholder="Posting URL"><input name="referral" placeholder="Referral (who)">
          <select name="stage">${STAGES.map((s) => `<option>${s}</option>`).join("")}</select>
          <input name="next" placeholder="Next step / date"><button class="btn">Add</button></form>
        <div class="tablewrap"><table><thead><tr><th>Company</th><th>Role</th><th>Location</th><th>Referral</th><th>Stage</th><th>Next</th><th></th></tr></thead><tbody>
        ${apps.map((a, i) => `<tr><td>${a.link ? `<a href="${esc(a.link)}" target="_blank" rel="noopener">${esc(a.company)}</a>` : esc(a.company)}</td><td>${esc(a.role)}</td><td>${esc(a.loc)}</td><td>${esc(a.referral)}</td>
          <td><select data-appstage="${i}">${STAGES.map((s) => `<option ${s === a.stage ? "selected" : ""}>${s}</option>`).join("")}</select></td><td><input data-appnext="${i}" value="${esc(a.next || "")}"></td><td><button class="small ghost" data-appdel="${i}">✕</button></td></tr>`).join("") || '<tr><td colspan="7" class="muted">No applications yet. Practice wave: Month 5. Real waves: Jul 15 – Aug 31.</td></tr>'}
        </tbody></table></div></section>
      <section class="card"><h3>⭐ 8 STAR stories (start Month 6, with Wells Fargo numbers)</h3>
        <div class="grid2">${P.star.map((s, i) => `<div><h4>${esc(s)}</h4><textarea class="note" data-text="star:${i}" placeholder="Situation · Task · Action · Result (numbers!)">${esc(Store.getText("star:" + i))}</textarea>
          ${askBtn("Practice this story", `Ask me the behavioral question for a "${s}" story, listen to my answer, then critique it on the STAR structure and impact numbers.`, "interviewer")}</div>`).join("")}</div></section>
      <section class="card"><h3>🏢 "Why this company" (one page each)</h3>
        <div class="grid2">${["Anthropic", "OpenAI", "Google DeepMind", "Meta"].map((c) => `<div><h4>Why ${c}?</h4><textarea class="note" data-text="why:${c}" placeholder="Their recent papers/products · your related project · what you'd work on">${esc(Store.getText("why:" + c))}</textarea></div>`).join("")}</div></section>
      ${MD.render(P.sections.find((s) => s.id === "applications").md.split("## Careers pages")[1] ? "## Careers pages" + P.sections.find((s) => s.id === "applications").md.split("## Careers pages")[1] : "")}`;
  };

  /* ---- flagship */
  const DOMAINS = ["Post-training/RL", "Pretraining", "Inference/GPU", "Interp", "Evals", "Distributed/Systems"];
  const CRIT = ["Enjoyment", "Result quality", "Hiring demand", "Fit with target teams", "Fit on 12 GB"];
  pages.flagship = function () {
    const sp = Store.state.spike;
    const totals = DOMAINS.map((d) => CRIT.reduce((s, c) => s + (+(sp[d + "|" + c] || 0)), 0));
    const best = Math.max(...totals);
    setContext("Flagship & spike decision", "Flagship examples: " + P.flagships.map((f) => f.spike + ": " + f.idea).join("; ") + "\nProposal draft:\n" + Store.getText("proposal"));
    return `<h1>🚩 Spike decision & flagship (deadline Aug 31)</h1>
      <section class="card"><h3>Spike scorer (1–5 each)</h3><div class="tablewrap"><table><thead><tr><th>Domain</th>${CRIT.map((c) => `<th>${esc(c)}</th>`).join("")}<th>Total</th></tr></thead><tbody>
        ${DOMAINS.map((d, i) => `<tr class="${totals[i] === best && best > 0 ? "best" : ""}"><td><strong>${esc(d)}</strong></td>${CRIT.map((c) => `<td><select data-spike="${esc(d + "|" + c)}">${["", 1, 2, 3, 4, 5].map((v) => `<option ${String(sp[d + "|" + c] || "") === String(v) ? "selected" : ""}>${v}</option>`).join("")}</select></td>`).join("")}<td><strong>${totals[i]}</strong></td></tr>`).join("")}
      </tbody></table></div><p class="small muted">Input: your Month-6 spike notes (enjoyment, results, post response).</p></section>
      <section class="card"><h3>Example flagships</h3><ul>${P.flagships.map((f) => `<li><strong>${esc(f.spike)}:</strong> ${esc(f.idea)}</li>`).join("")}</ul></section>
      <section class="card"><h3>1-page proposal</h3><textarea class="note tall" data-text="proposal" placeholder="Question:\nHypothesis:\nExperiments (with predictions):\nCompute budget (12 GB / Kaggle):\nWhat success looks like:\nRisks:">${esc(Store.getText("proposal"))}</textarea>
        ${askBtn("Critique my proposal", "Critique my flagship proposal as a research lead at a frontier lab would: is the question sharp, is it feasible on 12 GB, what's the single most informative experiment?\n\n" , "review")}</section>
      <section class="card"><h3>Open-source PR (strong signal)</h3>${chk("oss:pr1", "Opened a first PR (docs/test) to a repo I used")}${chk("oss:merged", "At least one PR merged")}<textarea class="note" data-text="oss" placeholder="PR links">${esc(Store.getText("oss"))}</textarea></section>`;
  };

  /* ---- scorecard */
  pages.scorecard = function () {
    let cum = 0;
    const probs = allProbs();
    setContext("Monthly scorecard", "");
    return `<h1>📊 Monthly scorecard</h1>
      <div class="tablewrap card"><table><thead><tr><th>Month</th><th>Repo shipped</th><th>Paper replicated</th><th>Posts (target 4)</th><th>DSA total (target)</th><th>Card review streak</th><th>Non-AI theme</th><th>Exit test</th></tr></thead><tbody>
      ${P.scorecard.map((s) => { cum += probs.filter((p) => p.m === s.m && Store.dsa(p.slug).done).length;
        return `<tr><td><a href="#/month/${s.m}">M${s.m}</a></td><td>${chk("sc:" + s.m + ":repo", esc(s.repo))}</td><td>${s.paper === "—" ? "—" : chk("sc:" + s.m + ":paper", esc(s.paper))}</td>
        <td><input type="number" min="0" class="num-in" data-num="posts:${s.m}" value="${Store.getNum("posts:" + s.m)}"> / ${s.posts}</td>
        <td>${cum} <span class="muted">(${s.dsa})</span></td><td>${streak(Store.state.reviews)}</td><td>${chk("nonai:" + s.m, "")}</td><td>${s.m === 10 ? chk("offer", "Offer 🎯") : chk("m" + s.m + ":exit", "")}</td></tr>`; }).join("")}
      </tbody></table></div>
      <div class="card">${MD.render(P.sections.find((s) => s.id === "schedule").md.split("## Rules for falling behind")[1] ? "## Rules for falling behind" + P.sections.find((s) => s.id === "schedule").md.split("## Rules for falling behind")[1] : "")}</div>`;
  };

  /* ---- journal */
  pages.journal = function (key) {
    const t = todayStr();
    key = key || isoWeekKey(t);
    const keys = [];
    const d = parseD("2026-12-14");
    const end = parseD("2027-11-07");
    while (d <= end) { const k = isoWeekKey(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")); if (!keys.includes(k)) keys.push(k); d.setDate(d.getDate() + 7); }
    if (!keys.includes(key)) keys.push(key);
    const tpl = `# ${key}\n\n## What I learned\n- \n\n## Predictions vs results\n| Experiment | Predicted | Got | Why |\n|---|---|---|---|\n\n## Today's "why" question\n- \n\n## Open questions\n- \n\n## Cards added\n- \n`;
    const val = Store.journal(key);
    setContext("Journal " + key, val || "(empty)");
    return `<h1>📓 Learning journal</h1>
      <div class="card row"><label>Week <select id="jr-week">${keys.map((k) => `<option ${k === key ? "selected" : ""}>${k}</option>`).join("")}</select></label>
        <span class="grow"></span><button class="btn ghost" id="jr-dl">Download ${key}.md</button><button class="btn ghost" id="jr-all">Download all</button></div>
      <div class="grid2">
        <div class="card"><textarea id="jr-text" class="tall mono" data-journal="${key}">${esc(val || tpl)}</textarea><p class="small muted">Autosaves. Copy into journal/${key}.md in your repo on Sundays.</p></div>
        <div class="card"><h3>Preview</h3><div class="prose" id="jr-prev">${MD.render(val || tpl)}</div></div>
      </div>`;
  };

  /* ---- settings */
  pages.settings = function () {
    setContext("Settings", "");
    return `<h1>⚙️ Settings & data</h1>
      <section class="card"><h3>Backup / sync</h3><p class="small">All progress lives in this browser. Export a JSON backup regularly (or commit it to a private repo). API keys are never exported.</p>
        <button class="btn" id="st-export">Export progress (.json)</button> <label class="btn ghost">Import… <input type="file" id="st-import" accept=".json" hidden></label>
        <button class="btn ghost danger" id="st-reset">Reset all progress</button></section>
      <section class="card"><h3>Appearance</h3><button class="btn ghost" id="st-theme">Toggle light/dark</button></section>
      <section class="card"><h3>Date</h3><p class="small">Preview the dashboard on a different day (e.g. 2027-03-10). Leave empty for today.</p>
        <input type="date" id="st-date" value="${esc(Store.setting("simDate", ""))}"> <button class="btn ghost" id="st-date-clear">Use today</button></section>
      <section class="card"><h3>AI Tutor</h3><p class="small">Open the 🤖 AI Tutor (bottom right, or Ctrl+/) → ⚙ to choose a provider. Free options: Google Gemini free tier, or Ollama running locally.</p><button class="btn" onclick="Tutor.open()">Open tutor</button></section>
      <section class="card"><h3>About</h3><p class="small">Static site, no build step, no tracking. Edit the plan in <code>assets/js/data/*.js</code>; push to GitHub and the Deploy workflow publishes it to GitHub Pages.</p></section>`;
  };

  function notFound() { setContext("Not found", ""); return `<h1>Not found</h1><p><a href="#/">Back to dashboard</a></p>`; }

  /* ------------------------------------------------------------ nav + router */
  function nav() {
    const sec = (id) => { const s = P.sections.find((x) => x.id === id); return `<a href="#/s/${id}">${s.icon} ${esc(s.title.replace(/^\d+ · /, ""))}</a>`; };
    return `
      <a href="#/" class="brand">🎯 RE Plan 2027</a>
      <a href="#/">🏠 Dashboard</a>
      <div class="navh">The plan</div>
      ${["overview", "read-first", "labs", "learn-skip", "method", "retention", "schedule", "hardware"].map(sec).join("")}
      <div class="navh">10 months</div>
      <a href="#/setup">🛠️ Setup (Dec)</a>
      ${P.months.map((m) => `<a href="#/month/${m.n}"><span class="mn">M${m.n}</span> ${esc(m.theme.split(/[(:·+]/)[0].trim())}</a>`).join("")}
      <div class="navh">Practice</div>
      <a href="#/assignments">📝 Assignments</a><a href="#/dsa">🧩 DSA</a><a href="#/drills">⏱️ Drills</a><a href="#/flashcards">🧠 Flashcards</a>
      <div class="navh">Career</div>
      ${sec("interview")}<a href="#/applications">📨 Applications</a><a href="#/flagship">🚩 Flagship</a>${sec("masters")}
      <div class="navh">Track</div>
      <a href="#/scorecard">📊 Scorecard</a><a href="#/journal">📓 Journal</a><a href="#/nonai">🌍 Non-AI</a>
      <div class="navh">Library</div>
      <a href="#/videos">📺 Videos</a>${sec("resources")}<a href="#/settings">⚙️ Settings</a>`;
  }

  function route() {
    const h = location.hash.replace(/^#\/?/, "");
    const [p, arg] = [h.split("/")[0], h.split("/").slice(1).join("/")];
    let html;
    try {
      switch (p) {
        case "": html = pages.dashboard(); break;
        case "s": html = pages.section(arg); break;
        case "setup": html = pages.setup(); break;
        case "month": html = pages.month(arg); break;
        case "week": html = pages.week(arg); break;
        case "dsa": html = pages.dsa(); break;
        case "assignments": html = pages.assignments(); break;
        case "assignment": html = pages.assignment(arg); break;
        case "drills": html = pages.drills(); break;
        case "flashcards": html = pages.flashcards(); break;
        case "videos": html = pages.videos(); break;
        case "nonai": html = pages.nonai(); break;
        case "applications": html = pages.applications(); break;
        case "flagship": html = pages.flagship(); break;
        case "scorecard": html = pages.scorecard(); break;
        case "journal": html = pages.journal(arg); break;
        case "settings": html = pages.settings(); break;
        default: html = notFound();
      }
    } catch (e) { console.error(e); html = `<h1>Something broke</h1><pre>${esc(e.stack || e)}</pre>`; }
    const main = $("#main");
    main.innerHTML = html;
    initTimers(main);
    $$("#nav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#/" + h || (h === "" && a.getAttribute("href") === "#/")));
    document.body.classList.remove("nav-open");
    const h1 = $("h1", main);
    document.title = (h1 ? h1.textContent + " · " : "") + "RE Plan 2027";
    if (!keepScroll) window.scrollTo(0, 0);
    keepScroll = false;
  }
  let keepScroll = false;
  const rerender = () => { keepScroll = true; const y = window.scrollY; route(); window.scrollTo(0, y); };

  /* ------------------------------------------------------------ timers */
  const timers = {};
  function initTimers(root) {
    $$(".timer", root).forEach((el) => {
      const id = el.dataset.timer, min = +el.dataset.min || 25;
      const t = timers[id] || (timers[id] = { start: null, elapsed: 0, min });
      el.innerHTML = `<span class="tdisp">${fmtSec(remaining(t))}</span> <button class="small" data-tstart>${t.start ? "Pause" : "Start"}</button> <button class="small ghost" data-treset>Reset</button>${el.dataset.record ? ' <button class="small ghost" data-tdone>Finished</button>' : ""}`;
    });
  }
  const elapsed = (t) => t.elapsed + (t.start ? (Date.now() - t.start) / 1000 : 0);
  const remaining = (t) => t.min * 60 - elapsed(t);
  setInterval(() => {
    $$(".timer").forEach((el) => {
      const t = timers[el.dataset.timer]; if (!t || !t.start) return;
      const r = remaining(t);
      const d = $(".tdisp", el);
      d.textContent = (r < 0 ? "-" : "") + fmtSec(Math.abs(r));
      d.classList.toggle("over", r < 0);
    });
  }, 500);

  /* ------------------------------------------------------------ events */
  document.addEventListener("change", (e) => {
    const t = e.target;
    if (t.dataset.check) { Store.setCheck(t.dataset.check, t.checked); return; }
    if (t.dataset.dsa) { Store.setDsa(t.dataset.dsa, { done: t.checked ? todayStr() : null }); rerender(); return; }
    if (t.dataset.spike) { Store.state.spike[t.dataset.spike] = t.value; Store.setText("_", ""); rerender(); return; }
    if (t.dataset.num) { Store.setNum(t.dataset.num, +t.value); return; }
    if (t.dataset.appstage) { const a = Store.apps(); a[+t.dataset.appstage].stage = t.value; Store.setApps(a); return; }
    if (t.dataset.appnext) { const a = Store.apps(); a[+t.dataset.appnext].next = t.value; Store.setApps(a); return; }
    if (t.id === "fc-deck") { fcState.deck = t.value; fcState.current = null; rerender(); return; }
    if (t.id === "fc-newday") { Store.setSetting("newPerDay", +t.value); return; }
    if (t.id === "jr-week") { location.hash = "#/journal/" + t.value; return; }
    if (t.id === "st-date") { Store.setSetting("simDate", t.value); return; }
    if (t.id === "st-import") {
      const f = t.files[0]; if (!f) return;
      f.text().then((txt) => { try { Store.importJSON(txt); alert("Imported."); route(); } catch (err) { alert("Import failed: " + err.message); } });
    }
  });

  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.dataset.text) Store.setText(t.dataset.text, t.value);
    if (t.dataset.journal) { Store.setJournal(t.dataset.journal, t.value); const p = $("#jr-prev"); if (p) p.innerHTML = MD.render(t.value); }
    if (t.id === "vfilter") { const q = t.value.toLowerCase(); $$(".vitem").forEach((v) => { v.hidden = q && !v.dataset.filter.includes(q); }); }
  });

  function download(name, text, type) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" }));
    a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a, label");
    if (!t) return;
    const ds = t.dataset;
    if (ds.ask !== undefined) { e.preventDefault(); Tutor.ask(ds.ask, ds.mode); return; }
    if (ds.copy !== undefined) {
      const code = t.parentElement.querySelector("code");
      navigator.clipboard.writeText(code.textContent).then(() => { t.textContent = "Copied!"; setTimeout(() => (t.textContent = "Copy"), 1200); });
      return;
    }
    if (ds.download) { download(ds.download, t.parentElement.querySelector("code").textContent); return; }
    if (ds.embed) {
      const card = t.closest(".card") || $("#main");
      let slot = $(".embed-slot", card);
      if (!slot) { slot = document.createElement("div"); slot.className = "embed-slot"; card.appendChild(slot); }
      slot.innerHTML = `<div class="embed"><iframe src="${esc(ds.embed)}" title="YouTube" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
        ${location.protocol === "file:" ? '<p class="small warn">Embedded videos need the site served over http. Use start.bat / start.sh, or the ▶ link.</p>' : ""}`;
      slot.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
    if (ds.tab !== undefined) {
      const kit = t.closest(".kit");
      $$(".tab", kit).forEach((b) => b.classList.toggle("on", b === t));
      $$(".tabpane", kit).forEach((p) => (p.hidden = p.dataset.pane !== ds.tab));
      return;
    }
    if (ds.redo) { const d = parseD(todayStr()); d.setDate(d.getDate() + 7); Store.setDsa(ds.redo, { redo: d.toISOString().slice(0, 10), redone: false }); rerender(); return; }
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
    if (t.id === "st-theme") { toggleTheme(); return; }
    if (t.id === "st-date-clear") { Store.setSetting("simDate", ""); route(); return; }
    if (t.id === "nav-toggle") { document.body.classList.toggle("nav-open"); return; }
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
    if (location.hash.startsWith("#/flashcards") && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) {
      if (e.key === " " && !fcState.shown && fcState.current) { e.preventDefault(); fcState.shown = true; rerender(); }
      else if (fcState.shown && ["1", "2", "3", "4"].includes(e.key)) { gradeCard(fcState.current, [0, 3, 4, 5][+e.key - 1]); fcState.current = null; fcState.shown = false; rerender(); }
    }
  });

  function toggleTheme() {
    const cur = document.documentElement.dataset.theme === "light" ? "dark" : "light";
    document.documentElement.dataset.theme = cur;
    Store.setSetting("theme", cur);
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.documentElement.dataset.theme = Store.setting("theme", window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
    $("#nav").innerHTML = nav();
    window.addEventListener("hashchange", route);
    route();
  });
})();
