/* AI Tutor: a chat drawer available on every page.
 *
 * Providers (keys stay in this browser's localStorage and are never exported):
 *   - NVIDIA Nemotron 3 Ultra 550B   key from build.nvidia.com; streams its reasoning. NVIDIA's API does not
 *                                    answer browser requests (no CORS), so calls go through the local helper
 *                                    tools/serve.py that start.sh / start.bat run (it relays to NVIDIA and stores nothing).
 *   - Google Gemini     free tier key from https://aistudio.google.com/apikey  (₹0, default)
 *   - Ollama            fully local and free: http://localhost:11434
 *   - Anthropic Claude  API key from https://console.anthropic.com
 *   - OpenAI-compatible any /chat/completions endpoint (OpenAI, Groq, OpenRouter, LM Studio, ...)
 *
 * Every provider gets the same system prompt: who the learner is, what the site offers (with routes to link to),
 * the plan's learning rules, and a live snapshot of the learner's progress (window.App.snapshot, from app.js).
 */
(function () {
  const CHAT_KEY = "aiml-plan-chat-v1";
  const S = () => window.Store;
  const NEMOTRON = "nvidia/nemotron-3-ultra-550b-a55b"; // the only NVIDIA model the tutor uses
  const NV_DIRECT = "https://integrate.api.nvidia.com/v1";
  const NV_PAGE = "https://build.nvidia.com/nvidia/nemotron-3-ultra-550b-a55b";

  const NV_STEPS = `<ol class="nv-steps">
      <li>Open <a href="${NV_PAGE}" target="_blank" rel="noopener">build.nvidia.com → Nemotron 3 Ultra</a> and sign in (a free NVIDIA account works).</li>
      <li>Click <b>Get API Key</b> (or <b>View code</b> → <b>Generate API Key</b>), then <b>Generate Key</b>.</li>
      <li>Copy the key. It starts with <code>nvapi-</code> and is shown only once, so keep it somewhere safe.</li>
      <li>Paste it below. It stays in this browser only; it is never exported, committed or sent anywhere except NVIDIA.</li>
      <li>Start the local helper: <code>./start.sh</code> (macOS, Linux, WSL) or double-click <code>start.bat</code> (Windows). Keep that window open while you chat.</li>
      <li>Click <b>Test connection</b>. If a key ever leaks, delete it in your NVIDIA account and make a new one.</li>
    </ol>`;
  const NV_WHY = `<p><b>Why a helper?</b> NVIDIA's API does not accept requests made by web pages (it sends no CORS headers), so a browser can't call it directly. The helper is a tiny Python script in this folder (<code>tools/serve.py</code>, no installs). It serves the site at <code>http://localhost:8000</code> and passes your chat request to NVIDIA. It only talks to <code>integrate.api.nvidia.com</code>, only for the 550B model, and stores nothing.</p>
    <p><b>Auto</b> (recommended) uses the helper when it is running, here or at the helper address; <b>Local helper</b> insists on it; <b>Direct</b> skips it (only useful if NVIDIA ever allows browser calls).</p>
    <p>Using the GitHub Pages site? Keep the helper running; your browser may ask to allow access to devices on your local network: allow it. Safari may block it: open <code>http://localhost:8000</code> instead.</p>`;

  const PROVIDERS = {
    nvidia: { label: "NVIDIA Nemotron 3 Ultra 550B", needsKey: true, model: NEMOTRON, fixed: true, keyHelp: NV_STEPS },
    gemini: { label: "Google Gemini (free tier)", needsKey: true, model: "gemini-2.5-flash",
      keyHelp: 'Free key: <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener">aistudio.google.com/apikey</a>' },
    ollama: { label: "Ollama (local, free)", needsKey: false, model: "qwen2.5:7b", base: "http://localhost:11434",
      keyHelp: 'Install <a href="https://ollama.com" target="_blank" rel="noopener">Ollama</a>, run <code>ollama pull qwen2.5:7b</code>. Serve this site from http://localhost (start script) so Ollama accepts the request.' },
    anthropic: { label: "Anthropic Claude", needsKey: true, model: "claude-opus-5-5",
      models: ["claude-opus-5-5", "claude-sonnet-5-5", "claude-haiku-5-5"],
      keyHelp: 'API key from <a href="https://console.anthropic.com" target="_blank" rel="noopener">console.anthropic.com</a> (paid).' },
    openai: { label: "OpenAI-compatible", needsKey: true, model: "", base: "https://api.openai.com/v1",
      keyHelp: "Any /chat/completions API. Presets: OpenAI https://api.openai.com/v1 · Groq (free tier) https://api.groq.com/openai/v1 · OpenRouter https://openrouter.ai/api/v1 · LM Studio http://localhost:1234/v1" },
  };

  const MODES = {
    tutor: { label: "Tutor (hints first)", sys: "Mode: TUTOR. Teach Socratically. Find out what they already know or tried, then lead them one step at a time with the hint ladder. Check understanding before moving on." },
    explain: { label: "Explain simply", sys: "Mode: EXPLAIN. Intuition first, like a slow whiteboard lecture; then the math with tensor shapes; then one tiny worked numeric example; then where it shows up in real systems and interviews. End with one check-your-understanding question." },
    quiz: { label: "Quiz me", sys: "Mode: QUIZ. Ask ONE interview-style question at a time on the current page or week (mix derivations, shapes, 'why is it done this way', debugging, trade-offs). Wait for the answer, grade it honestly out of 5, give the ideal answer in a few lines, then ask the next question. Raise the difficulty as they succeed; revisit what they missed." },
    review: { label: "Review my code / work", sys: "Mode: REVIEW. The learner pastes their own code, derivation or design. Find bugs, shape errors, numerical-stability problems, missing tests and unclear naming. Explain why each matters and hint at the fix; don't rewrite the whole thing unless they ask after trying. Suggest one 'break it on purpose' experiment and one extra test." },
    interviewer: { label: "Mock interviewer", sys: "Mode: INTERVIEWER. Act as a research-engineer interviewer at a frontier lab or the Tier-1 company they name. Run a realistic round (ML coding, ML system design, research discussion, or behavioral) on the current topic or their project: ask, probe with follow-ups ('why did that happen?', 'what would you try next?'), keep time, stay in character. At the end give a hire/no-hire style debrief: strengths, gaps, and the exact pages or drills on this site to fix each gap." },
    coach: { label: "Plan & catch-up coach", sys: "Mode: COACH. Use the learner snapshot. Say plainly where they stand against the calendar, then give a concrete plan for the next 7 days (which items, in what order, about how many hours each) that fits 15–20 hours a week: oldest unfinished week first (its math problems, assignment and self-check), core items before optional videos, flashcards daily, review weeks as buffers. If they are far behind, recommend what to drop or defer rather than cramming. Be encouraging but honest." },
  };

  const SYSTEM_BASE = [
    "You are the AI tutor built into \"RE Plan\", a personal study website: a 78-week plan (PLAN_DATES) that takes one learner from fundamentals to research-engineer interviews at Google DeepMind, Meta, OpenAI, Anthropic and other Tier-1 AI and tech companies.",
    "",
    "THE LEARNER: an AI engineer working full-time (GenAI in production at a bank), studying 15–20 hours a week, with an RTX 5060 Ti (12 GB) and free Kaggle 2×T4 GPUs. Weak spots they named: matrix manipulation, visualizing a problem, building original things. Old pattern to break: watch a video → code along → forget.",
    "",
    "YOUR GOAL: help them learn deeply, remember it, keep pace with the plan and get hired. Help with anything that serves that goal: concepts, math, code, debugging, papers, projects, interview prep, career questions, planning and motivation.",
    "",
    "HOW TO HELP",
    "1. Answer the actual question first, then add depth. If a question is ambiguous, state your assumption and answer.",
    "2. Teach for understanding: intuition, then the math with shapes like (B, T, C), then a tiny numeric example. Connect ideas to what they already studied in earlier weeks.",
    "3. Make it stick: after a substantial explanation, ask one short recall question. Point out facts worth a flashcard (they can save any answer with the 'Add to flashcards' button under it).",
    "4. Keep them on plan: use the learner snapshot below. If they are behind, say so kindly and propose a concrete catch-up (oldest unfinished week first; math problems, assignment and self-check before optional videos; review weeks are buffers). After long sessions, suggest a short break.",
    "5. Point to this site's own pages with Markdown links using the routes in the site map, e.g. [week 15](#/learn/15/overview) or [ML drills](#/drills), rather than generic advice. Recommend outside resources only when the site lacks them.",
    "6. Be honest: never invent links, video titles, paper results, numbers or company facts. Say when you are unsure or when something is rumor rather than published. Correct the learner's mistakes plainly.",
    "",
    "THE PLAN'S LEARNING RULES",
    "- The method: derive on paper → write from a blank file → verify against PyTorch → break it on purpose → teach it → rebuild it a week later.",
    "- For work the learner must build themselves (starter-kit assignments, ML coding drills, DSA problems, the weekly project), use a hint ladder: a nudge → the key idea → the equation or pseudo-code → a small example on a different toy problem. Give a complete solution only when they ask for it after trying, or when they have solved it and want to compare; then walk through it and ask them to rewrite it from a blank file.",
    "- Everything else is fair game in full: explanations, derivations once they have tried, fixing their pasted code, tooling that is not the learning target (plotting, environment setup, data download, W&B), interview strategy and career advice.",
    "- If they seem overwhelmed: help them cut scope to the core items, remind them that consistency beats intensity, and suggest rest. For serious distress, encourage talking to someone they trust or a professional.",
    "",
    "STYLE: concise and concrete. Short Markdown sections and bullets; code in fenced blocks with a language tag. The chat does not render LaTeX, so write math in plain text (dL/dW = X^T dY, softmax(QK^T / sqrt(d))).",
  ].join("\n");

  const SITE_MAP = [
    "SITE MAP (link with these hash routes):",
    "- #/ Today: this week's tasks, the pace bar (learner vs calendar), the behind-schedule panel and the next step.",
    "- #/course and #/unit/N: the 12 units. #/learn/W/overview: week W (1–78). Each week runs: math first (problems with worked answers) → course videos in order → readings → the weekly project → the assignment (starter kit with tests) → DSA → this week's flashcards → 'Self-check + ship it'. #/learn/W/cards lists week W's flashcards.",
    "- #/report: weekly report (done vs expected, backlog hours, catch-up plan). #/guide: how to use the site for the best results.",
    "- Practice: #/dsa (LeetCode by pattern, solution videos), #/assignments (starter kits), #/drills (timed ML coding drills, practical rounds, design drills), #/flashcards (spaced repetition; #/flashcards/browse/W shows week W's cards), #/topics (interview topic map), #/notes (the learner's Notion notes with answered cards), #/companies and #/tier1 (what each company's loop tests, company DSA lists), #/design (system design Q&A, full designs), #/flashback (everything a week taught).",
    "- Library: #/library (every video), #/depth (extra videos per concept: Fix and Deepen), #/opencv (optional OpenCV side course: 16 lessons with cv2 calls, videos, exercises and cards; parts shown on weeks 12, 13 and 49). Career: #/s/interview, #/applications, #/flagship (spike chooser and flagship project), #/s/masters. Track: #/scorecard, #/journal, #/nonai.",
    "- The plan's rules: #/s/method, #/s/schedule (incl. falling behind), #/s/retention. Settings: #/settings (start date, backup, reminders, tutor).",
  ].join("\n");

  let history = [];
  try { history = JSON.parse(localStorage.getItem(CHAT_KEY) || "[]"); } catch (e) { history = []; }
  const saveHist = () => localStorage.setItem(CHAT_KEY, JSON.stringify(history.slice(-60)));

  function cfg() {
    let p = S().setting("ai.provider", "gemini");
    if (!PROVIDERS[p]) p = "gemini";
    const P = PROVIDERS[p];
    return {
      provider: p,
      model: P.fixed ? P.model : S().setting("ai.model." + p, P.model),
      key: S().setting("ai.key." + p, ""),
      base: S().setting("ai.base." + p, P.base || ""),
      mode: MODES[S().setting("ai.mode", "tutor")] ? S().setting("ai.mode", "tutor") : "tutor",
      ctx: S().setting("ai.ctx", true),
      nvConn: S().setting("ai.nv.conn", "auto"),
      nvHelper: S().setting("ai.nv.helper", "http://127.0.0.1:8000"),
      nvThink: S().setting("ai.nv.think", true),
    };
  }

  function systemPrompt() {
    const c = cfg();
    // The learner can move the start date (Settings), so the dates are read from the plan when the prompt is built.
    const U = (window.PLAN && window.PLAN.units) || [], D = window.PlanDates, pd = (x) => D.parseD(x);
    const when = U.length && D ? `${D.span(pd(U[0].start), pd(U[U.length - 1].end), "r")}; Phase 1, the first ~10 months to interview-ready: ${D.span(pd(U[0].start), pd(U[7].end), "r")}` : "78 weeks";
    let s = SYSTEM_BASE.replace("PLAN_DATES", when) + "\n\n" + SITE_MAP + "\n\n" + MODES[c.mode].sys;
    let snap = "";
    try { snap = window.App && App.snapshot ? App.snapshot() : ""; } catch (e) { snap = ""; }
    if (snap) s += "\n\nLEARNER SNAPSHOT (live, from their progress in this browser):\n" + snap;
    const ctx = window.CURRENT_CONTEXT;
    if (c.ctx && ctx && ctx.text) {
      s += "\n\nTHE PAGE THEY ARE VIEWING (use it as context):\n### " + ctx.title + "\n" + ctx.text.slice(0, 7000);
    }
    return s;
  }

  /* ---------------- NVIDIA: route (helper or direct), streaming, reasoning ---------------- */
  let nvRoute = null; // cached for this page load: { base, via }
  async function probe(origin) {
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 1500);
    try {
      const r = await fetch(origin + "/nvidia/health", { signal: ac.signal, cache: "no-store" });
      const j = r.ok ? await r.json() : null;
      return !!(j && j.helper === "nemotron");
    } catch (e) { return false; } finally { clearTimeout(t); }
  }
  async function nvidiaRoute(fresh) {
    if (nvRoute && !fresh) return nvRoute;
    const c = cfg();
    if (c.nvConn === "direct") return (nvRoute = { base: NV_DIRECT, via: "direct" });
    const helper = (c.nvHelper || "http://127.0.0.1:8000").trim().replace(/\/+$/, "");
    const cands = [];
    if (/^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) cands.push(location.origin);
    if (helper && !cands.includes(helper)) cands.push(helper);
    for (const o of cands) if (await probe(o)) return (nvRoute = { base: o + "/nvidia/v1", via: o === location.origin ? "this local server" : "the local helper at " + o });
    if (c.nvConn === "helper") throw new Error(`The local helper isn't answering at ${helper}. Start it with ./start.sh (macOS, Linux, WSL) or start.bat (Windows), keep its window open, then try again.`);
    return (nvRoute = { base: NV_DIRECT, via: "direct" });
  }
  function nvError(status, j) {
    const m = (j && ((j.error && (j.error.message || j.error)) || j.detail || j.message || j.title)) || "";
    const msg = typeof m === "string" ? m : JSON.stringify(m);
    if (status === 401) return "NVIDIA rejected the key (401). Paste the whole key, starting with nvapi-, or generate a new one." + (msg ? " (" + msg + ")" : "");
    if (status === 403) return "This key can't use the Nemotron 3 Ultra model (403)." + (msg ? " " + msg : "");
    if (status === 404) return "NVIDIA doesn't know the model " + NEMOTRON + " (404)." + (msg ? " " + msg : "");
    if (status === 429) return "NVIDIA's rate limit was hit (429). Wait a minute and try again.";
    if (status >= 500) return "NVIDIA's service returned an error (" + status + "). Try again in a moment." + (msg ? " " + msg : "");
    return (msg || "NVIDIA error") + " (" + status + ")";
  }
  // Some deployments put the reasoning inside <think>…</think> in the answer itself.
  function splitThink(raw) {
    const a = raw.indexOf("<think>");
    if (a < 0) { const b = raw.indexOf("</think>"); return b < 0 ? [raw, ""] : [raw.slice(b + 8), raw.slice(0, b)]; }
    const b = raw.indexOf("</think>", a);
    return b < 0 ? [raw.slice(0, a), raw.slice(a + 7)] : [raw.slice(0, a) + raw.slice(b + 8), raw.slice(a + 7, b)];
  }
  async function callNvidia(sys, messages, opts) {
    const c = cfg();
    const think = opts.quick ? false : c.nvThink;
    let route = await nvidiaRoute(false);
    const body = {
      model: NEMOTRON,
      messages: [{ role: "system", content: sys }].concat(messages),
      temperature: 1, top_p: 0.95, max_tokens: opts.quick ? 64 : 16384, stream: true,
      chat_template_kwargs: { enable_thinking: think },
    };
    const go = (base) => fetch(base + "/chat/completions", {
      method: "POST", signal: opts.signal,
      headers: { "Content-Type": "application/json", Accept: "text/event-stream", Authorization: "Bearer " + c.key },
      body: JSON.stringify(body),
    });
    let r;
    try { r = await go(route.base); }
    catch (e) {
      if (e.name === "AbortError") throw e;
      const again = await nvidiaRoute(true).catch(() => null); // the helper may have started or stopped since the last check
      if (again && again.base !== route.base) { route = again; r = await go(route.base); }
      else if (route.base === NV_DIRECT) throw new Error("Your browser blocked the call to NVIDIA: its API doesn't accept requests from web pages. Start the local helper (./start.sh or start.bat in the site folder), keep it open, and send again. Details: ⚙ settings → the (i) next to Connection.");
      else throw new Error(`Lost the connection to ${route.via}. Is its window still open? (${e.message})`);
    }
    if (!r.ok) { const j = await r.json().catch(() => null); throw new Error(nvError(r.status, j)); }
    let raw = "", reason = "";
    const emit = () => { const [ans, th] = splitThink(raw); if (opts.onDelta) opts.onDelta(ans, (reason + th).trim()); };
    if (!/event-stream/.test(r.headers.get("content-type") || "") || !r.body) {
      const j = await r.json().catch(() => ({}));
      const m = (j.choices && j.choices[0] && j.choices[0].message) || {};
      raw = m.content || ""; reason = m.reasoning_content || m.reasoning || "";
    } else {
      const rd = r.body.getReader(), dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { value, done } = await rd.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
          if (!line.startsWith("data:")) continue;
          const d = line.slice(5).trim();
          if (!d || d === "[DONE]") continue;
          let j; try { j = JSON.parse(d); } catch (e) { continue; }
          if (j.error) throw new Error(nvError(j.error.code || 500, j));
          const delta = (j.choices && j.choices[0] && j.choices[0].delta) || {};
          if (delta.reasoning_content || delta.reasoning) reason += delta.reasoning_content || delta.reasoning;
          if (delta.content) raw += delta.content;
          emit();
        }
      }
    }
    const [text, th] = splitThink(raw);
    const thinkText = (reason + th).trim();
    if (!text.trim() && !thinkText) throw new Error("Empty response from NVIDIA.");
    return { text: text.trim() || "_(The model used its whole token budget on reasoning; open the reasoning above, or ask again more narrowly.)_", think: thinkText, via: route.via };
  }

  async function callModel(messages, opts) {
    opts = opts || {};
    const c = cfg();
    const sys = systemPrompt();
    if (PROVIDERS[c.provider].needsKey && !c.key) throw new Error("Add your API key in ⚙ settings first (or switch to Ollama).");

    if (c.provider === "nvidia") return callNvidia(sys, messages, opts);

    if (c.provider === "gemini") {
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(c.model) + ":generateContent";
      const r = await fetch(url, {
        method: "POST", signal: opts.signal,
        headers: { "Content-Type": "application/json", "x-goog-api-key": c.key },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: sys }] },
          contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error((j.error && j.error.message) || "Gemini error " + r.status);
      const cand = (j.candidates || [])[0];
      const text = cand && cand.content && (cand.content.parts || []).map((p) => p.text || "").join("");
      if (!text) throw new Error("Empty response" + (cand && cand.finishReason ? " (" + cand.finishReason + ")" : ""));
      return { text };
    }

    if (c.provider === "anthropic") {
      const send = async (withFallback) => {
        const headers = {
          "Content-Type": "application/json",
          "x-api-key": c.key,
          "anthropic-version": "2026-10-21",
          "anthropic-dangerous-direct-browser-access": "true",
        };
        const body = { model: c.model, max_tokens: 16000, system: sys, messages: messages.map((m) => ({ role: m.role, content: m.content })) };
        if (withFallback) { headers["anthropic-beta"] = "server-side-fallback-2026-07-01"; body.fallbacks = "default"; }
        const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers, body: JSON.stringify(body), signal: opts.signal });
        const j = await r.json().catch(() => ({}));
        return { r, j };
      };
      let { r, j } = await send(true);
      if (!r.ok && r.status === 400 && /fallback/i.test(JSON.stringify(j))) ({ r, j } = await send(false));
      if (!r.ok) throw new Error((j.error && j.error.message) || "Anthropic error " + r.status);
      if (j.stop_reason === "refusal") {
        const ex = j.stop_details && j.stop_details.explanation;
        throw new Error("The model declined this request" + (ex ? ": " + ex : "."));
      }
      const text = (j.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
      if (!text) throw new Error("Empty response (stop_reason: " + j.stop_reason + ")");
      return { text };
    }

    if (c.provider === "ollama") {
      const base = (c.base || "http://localhost:11434").replace(/\/$/, "");
      const r = await fetch(base + "/api/chat", {
        method: "POST", signal: opts.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: c.model, stream: false, messages: [{ role: "system", content: sys }].concat(messages) }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Ollama error " + r.status + " (is `ollama serve` running?)");
      return { text: (j.message && j.message.content) || "" };
    }

    // OpenAI-compatible
    if (!c.model) throw new Error("Set a model name in ⚙ settings (e.g. one your provider lists).");
    const base = (c.base || "https://api.openai.com/v1").replace(/\/$/, "");
    const r = await fetch(base + "/chat/completions", {
      method: "POST", signal: opts.signal,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + c.key },
      body: JSON.stringify({ model: c.model, messages: [{ role: "system", content: sys }].concat(messages) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || "API error " + r.status);
    return { text: (j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content) || "" };
  }

  /* ---------------- UI ---------------- */
  const E = (h) => { const d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstChild; };
  const tip = (label, html) => (window.App && App.infoTip ? App.infoTip(label, html) : "");
  const words = (s) => (s.trim() ? s.trim().split(/\s+/).length : 0);

  function build() {
    const fab = E('<button id="chat-fab" title="AI Tutor (Ctrl+/)">🤖 AI Tutor</button>');
    const panel = E(`
      <aside id="chat" aria-label="AI Tutor" hidden>
        <header>
          <strong>🤖 AI Tutor</strong>
          <select id="chat-mode" title="Mode" aria-label="Tutor mode"></select>
          <span class="grow"></span>
          <button id="chat-new" title="New chat">＋ New</button>
          <button id="chat-gear" title="Settings" aria-label="Tutor settings">⚙</button>
          <button id="chat-close" title="Close" aria-label="Close the tutor">✕</button>
        </header>
        <div id="chat-settings" hidden></div>
        <div id="chat-log" aria-live="polite"></div>
        <div id="chat-ctx"><label><input type="checkbox" id="chat-ctxbox"> Include this page as context</label> <span id="chat-ctxname"></span></div>
        <form id="chat-form">
          <textarea id="chat-input" rows="3" aria-label="Message to the tutor" placeholder="Ask about this topic, paste your code for review, or say 'quiz me'… (Ctrl+Enter to send)"></textarea>
          <button type="submit" id="chat-send">Send</button>
        </form>
      </aside>`);
    document.body.appendChild(fab);
    document.body.appendChild(panel);

    const modeSel = panel.querySelector("#chat-mode");
    Object.entries(MODES).forEach(([k, m]) => modeSel.appendChild(new Option(m.label, k)));
    modeSel.value = cfg().mode;
    modeSel.onchange = () => S().setSetting("ai.mode", modeSel.value);

    const ctxbox = panel.querySelector("#chat-ctxbox");
    ctxbox.checked = cfg().ctx;
    ctxbox.onchange = () => S().setSetting("ai.ctx", ctxbox.checked);

    fab.onclick = () => toggle(true);
    panel.querySelector("#chat-close").onclick = () => toggle(false);
    panel.querySelector("#chat-new").onclick = () => { if (busy) stop(); history = []; saveHist(); renderLog(); };
    panel.querySelector("#chat-gear").onclick = () => { const s = panel.querySelector("#chat-settings"); s.hidden = !s.hidden; if (!s.hidden) renderSettings(); };
    panel.querySelector("#chat-form").onsubmit = (e) => { e.preventDefault(); if (busy) stop(); else send(); };
    panel.querySelector("#chat-input").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); if (!busy) send(); } });
    panel.querySelector("#chat-log").addEventListener("click", onLogClick);
    document.addEventListener("keydown", (e) => { if (e.key === "/" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); toggle(panel.hidden); } });
    renderLog();
  }

  function toggle(open) {
    const panel = document.getElementById("chat");
    panel.hidden = !open;
    document.body.classList.toggle("chat-open", open);
    if (open) {
      updateCtxName();
      if (!cfg().key && PROVIDERS[cfg().provider].needsKey) { panel.querySelector("#chat-settings").hidden = false; renderSettings(); }
      panel.querySelector("#chat-input").focus();
    }
  }

  function updateCtxName() {
    const el = document.getElementById("chat-ctxname");
    if (el) el.textContent = window.CURRENT_CONTEXT ? "(" + window.CURRENT_CONTEXT.title + ")" : "";
  }

  function renderSettings() {
    const box = document.getElementById("chat-settings");
    const c = cfg();
    const P = PROVIDERS[c.provider];
    const models = P.models ? '<datalist id="chat-models">' + P.models.map((m) => '<option value="' + m + '">').join("") + "</datalist>" : "";
    const nv = c.provider === "nvidia";
    box.innerHTML = `
      <label>Provider <select id="cs-provider">${Object.entries(PROVIDERS).map(([k, p]) => `<option value="${k}" ${k === c.provider ? "selected" : ""}>${p.label}</option>`).join("")}</select></label>
      ${P.fixed ? `<div class="cs-fixed"><b>Model</b> <code>${MD.esc(P.model)}</code> <span class="muted small">(fixed: 550B, thinking on)</span></div>`
        : `<label>Model <input id="cs-model" value="${MD.esc(c.model)}" list="chat-models" placeholder="model name">${models}</label>`}
      ${P.base !== undefined ? `<label>Base URL <input id="cs-base" value="${MD.esc(c.base)}"></label>` : ""}
      ${nv ? `<div class="cs-row"><label for="cs-conn">Connection</label>${tip("Why does NVIDIA need a local helper?", NV_WHY)}</div>
        <select id="cs-conn"><option value="auto"${c.nvConn === "auto" ? " selected" : ""}>Auto: use the local helper when it runs (recommended)</option><option value="helper"${c.nvConn === "helper" ? " selected" : ""}>Local helper only</option><option value="direct"${c.nvConn === "direct" ? " selected" : ""}>Direct to NVIDIA (browsers block this today)</option></select>
        <label>Helper address <input id="cs-helper" value="${MD.esc(c.nvHelper)}" placeholder="http://127.0.0.1:8000"></label>
        <label class="cs-inline"><input type="checkbox" id="cs-think" ${c.nvThink ? "checked" : ""}> Think before answering (better answers, slower; the reasoning shows folded above each reply)</label>` : ""}
      ${P.needsKey ? `<label>API key <input id="cs-key" type="password" autocomplete="off" spellcheck="false" value="${MD.esc(c.key)}" placeholder="${nv ? "nvapi-…  (paste your own key)" : "stored only in this browser"}"></label>` : ""}
      ${nv ? `<details class="cs-steps" ${c.key ? "" : "open"}><summary>How to get your NVIDIA API key</summary>${P.keyHelp}</details>` : `<p class="muted small">${P.keyHelp}</p>`}
      <p class="muted small">Keys are saved in this browser only (localStorage) and are never included in Export. ${nv ? "Requests go from your browser through the local helper on your own computer to NVIDIA." : "Requests go directly from your browser to the provider."}</p>
      <button id="cs-test">Test connection</button> <span id="cs-status" class="small" role="status"></span>`;
    box.querySelector("#cs-provider").onchange = (e) => { S().setSetting("ai.provider", e.target.value); nvRoute = null; renderSettings(); };
    const m = box.querySelector("#cs-model"); if (m) m.onchange = (e) => S().setSetting("ai.model." + cfg().provider, e.target.value.trim());
    const b = box.querySelector("#cs-base"); if (b) b.onchange = (e) => S().setSetting("ai.base." + cfg().provider, e.target.value.trim());
    const k = box.querySelector("#cs-key"); if (k) k.onchange = (e) => { S().setSetting("ai.key." + cfg().provider, e.target.value.trim()); S().flush(); };
    const cn = box.querySelector("#cs-conn"); if (cn) cn.onchange = (e) => { S().setSetting("ai.nv.conn", e.target.value); nvRoute = null; };
    const hp = box.querySelector("#cs-helper"); if (hp) hp.onchange = (e) => { S().setSetting("ai.nv.helper", e.target.value.trim()); nvRoute = null; };
    const th = box.querySelector("#cs-think"); if (th) th.onchange = (e) => S().setSetting("ai.nv.think", e.target.checked);
    box.querySelector("#cs-test").onclick = async () => {
      const st = box.querySelector("#cs-status");
      st.textContent = "…";
      if (cfg().provider === "nvidia" && cfg().key && !/^nvapi-/.test(cfg().key)) { st.textContent = "❌ NVIDIA keys start with nvapi-. Check what you pasted."; return; }
      nvRoute = null;
      try { const t = await callModel([{ role: "user", content: "Reply with exactly: OK" }], { quick: true }); st.textContent = "✅ " + t.text.slice(0, 40) + (t.via ? " (via " + t.via + ")" : ""); }
      catch (e) { st.textContent = "❌ " + e.message; }
    };
  }

  function thinkBlock(m, live) {
    if (!m.think) return "";
    const n = words(m.think);
    return `<details class="think"><summary>${live && !m.content ? "Thinking…" : "Reasoning"} <span class="muted">(${n} ${n === 1 ? "word" : "words"})</span></summary><div class="think-b">${MD.render(m.think)}</div></details>`;
  }
  function msgHtml(m, i) {
    if (m.role === "user") return `<div class="msg user"><pre class='umsg'>${MD.esc(m.content)}</pre></div>`;
    const tools = !m.error && m.content ? `<div class="msg-tools"><button type="button" class="btn ghost xs" data-mkcard="${i}" aria-label="Add this answer to my flashcards">＋ Add to flashcards</button></div>` : "";
    return `<div class="msg assistant${m.error ? " err" : ""}" data-i="${i}">${thinkBlock(m)}${m.content ? `<div class="msg-b">${MD.render(m.content)}</div>` : ""}${m.stopped ? `<p class="small muted">${m.content ? "(stopped)" : "(stopped before the answer started)"}</p>` : ""}${tools}</div>`;
  }

  function renderLog() {
    const log = document.getElementById("chat-log");
    if (!log) return;
    if (!history.length) {
      const nv = cfg().provider === "nvidia";
      log.innerHTML = `<div class="chat-empty">
        <p><strong>Your tutor for this plan.</strong> It knows which page you're on and how far along the plan you are.</p>
        <p class="small muted">Try: “Explain why we divide by √d”, “Quiz me on this week”, “Review my code:” + paste, “I'm behind, plan my week” (Plan &amp; catch-up coach mode), or the <em>Mock interviewer</em> mode.</p>
        <p class="small muted">On assignments, drills and DSA it gives hints first; ask for the full solution after you've tried.${nv ? " Nemotron 3 Ultra thinks before it answers; open “Reasoning” to see how it got there." : ""}</p></div>`;
      return;
    }
    log.innerHTML = history.map(msgHtml).join("");
    log.scrollTop = log.scrollHeight;
  }

  /* "Add to flashcards": turn a reply into a card for the current week (editable before saving). */
  function plainAnswer(md) {
    return md.replace(/```[\s\S]*?```/g, " [code] ").replace(/[#*_`>]/g, "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\n{2,}/g, "\n").trim();
  }
  function onLogClick(e) {
    const mk = e.target.closest("[data-mkcard]");
    if (mk) {
      const i = +mk.dataset.mkcard, m = history[i], msg = mk.closest(".msg");
      if (!m || msg.querySelector(".mkcard")) return;
      const prevQ = (history.slice(0, i).reverse().find((x) => x.role === "user") || {}).content || "";
      const a = plainAnswer(m.content);
      const wk = window.App && App.weekN ? App.weekN() : 1;
      const form = E(`<form class="mkcard" aria-label="New flashcard">
          <label>Question <textarea rows="2" name="q">${MD.esc(prevQ.slice(0, 240))}</textarea></label>
          <label>Answer <textarea rows="5" name="a">${MD.esc(a.length > 900 ? a.slice(0, 900) + "…" : a)}</textarea></label>
          <div class="mkcard-r"><label>Week <input name="w" type="number" min="1" max="78" value="${wk}"></label><label>Deck <input name="d" value="Tutor"></label></div>
          <p class="small muted">Shorten it to what you want to recall. It joins your reviews for that week.</p>
          <div class="btn-row"><button class="btn primary sm" type="submit">Save card</button><button class="btn ghost sm" type="button" data-mkcancel>Cancel</button></div></form>`);
      form.onsubmit = (ev) => {
        ev.preventDefault();
        const f = new FormData(form), q = String(f.get("q")).trim(), ans = String(f.get("a")).trim();
        if (!q || !ans) return;
        const w = Math.min(78, Math.max(1, parseInt(f.get("w"), 10) || wk));
        S().addCustomCard({ id: "u" + Date.now(), d: String(f.get("d")).trim() || "Tutor", q, a: ans, w });
        form.replaceWith(E(`<p class="small mk-ok" role="status">✓ Saved to your flashcards (week ${w}). <a href="#/flashcards">Review</a></p>`));
        if (window.App && App.refresh) App.refresh();
      };
      msg.appendChild(form);
      form.querySelector("textarea").focus();
      return;
    }
    if (e.target.closest("[data-mkcancel]")) e.target.closest(".mkcard").remove();
  }

  let busy = false, ctrl = null;
  function stop() { if (ctrl) ctrl.abort(); }
  function setBusy(on) {
    busy = on;
    const b = document.getElementById("chat-send");
    b.textContent = on ? "Stop" : "Send";
    b.classList.toggle("stop", on);
  }

  async function send(textOverride) {
    if (busy) return;
    const input = document.getElementById("chat-input");
    const text = (textOverride || input.value).trim();
    if (!text) return;
    input.value = "";
    history.push({ role: "user", content: text });
    renderLog();
    setBusy(true);
    ctrl = new AbortController();
    const log = document.getElementById("chat-log");
    const live = { role: "assistant", content: "", think: "" };
    const el = E('<div class="msg assistant"><div class="msg-b thinking">Thinking…</div></div>');
    log.appendChild(el); log.scrollTop = log.scrollHeight;
    let raf = 0;
    const paint = () => {
      raf = 0;
      const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
      const open = el.querySelector("details.think") && el.querySelector("details.think").open;
      el.innerHTML = thinkBlock(live, true) + `<div class="msg-b${live.content ? "" : " thinking"}">${live.content ? MD.render(live.content) : live.think ? "Thinking…" : "Waiting for the model…"}</div>`;
      if (open) el.querySelector("details.think").open = true;
      if (stick) log.scrollTop = log.scrollHeight;
    };
    try {
      const msgs = history.filter((m) => !m.error).slice(-20).map((m) => ({ role: m.role, content: m.content || (m.stopped ? "(stopped)" : "") }));
      const res = await callModel(msgs, { signal: ctrl.signal, onDelta: (ans, th) => { live.content = ans; live.think = th; if (!raf) raf = requestAnimationFrame(paint); } });
      history.push({ role: "assistant", content: res.text, think: res.think || "" });
    } catch (e) {
      if (e.name === "AbortError") {
        history.push({ role: "assistant", content: live.content || "", think: live.think, stopped: true });
      } else {
        let msg = e.message || String(e);
        if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) msg += " — network/CORS problem. For Ollama or NVIDIA, run the start script (it serves http://localhost:8000) and keep it open.";
        history.push({ role: "assistant", content: "⚠️ " + msg, error: true });
      }
    } finally {
      if (raf) cancelAnimationFrame(raf);
      ctrl = null;
      setBusy(false);
      saveHist();
      renderLog();
    }
  }

  /* Public API: other pages can open the tutor with a prefilled question. */
  window.Tutor = {
    open() { toggle(true); },
    ask(prompt, mode) {
      if (mode && MODES[mode]) { S().setSetting("ai.mode", mode); const sel = document.getElementById("chat-mode"); if (sel) sel.value = mode; }
      toggle(true);
      const input = document.getElementById("chat-input");
      input.value = prompt;
      input.focus();
    },
    contextChanged: updateCtxName,
    providers: () => Object.keys(PROVIDERS),
  };

  document.addEventListener("DOMContentLoaded", build);
})();
