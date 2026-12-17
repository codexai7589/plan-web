/* AI Tutor: a chat drawer available on every page.
 *
 * Providers (keys stay in this browser's localStorage and are never exported):
 *   - NVIDIA Nemotron 3 Ultra 550B   key from build.nvidia.com; streams its reasoning. NVIDIA's API does not
 *                                    answer browser requests (no CORS), so calls go through the site's relay, a
 *                                    small Cloudflare Worker the site owner deploys once (relay/, address in
 *                                    assets/js/config.js). A copy run with start.sh / start.bat uses the local
 *                                    helper tools/serve.py instead. Neither stores anything.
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
  // The site owner's relay (relay/README.md). Learners can point at another one in ⚙ → Connection.
  const RELAY = String((window.SITE_CONFIG || {}).nvidiaRelay || "").trim().replace(/\/+$/, "");
  const ON_LOCAL = /^https?:$/.test(location.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  // With a relay (or the local helper) visitors only paste their NVIDIA key, so NVIDIA is the default; else Gemini (free key).
  const DEFAULT_PROVIDER = RELAY || ON_LOCAL ? "nvidia" : "gemini";
  const NO_RELAY = "NVIDIA's API doesn't accept requests made straight from a web page, and this copy of the site has no relay set up yet. "
    + "Site owner: deploy the relay once (relay/README.md in the repository, about 5 minutes on Cloudflare's free plan) and put its address in assets/js/config.js. "
    + "Until then, pick another provider in ⚙ settings (Google Gemini has a free key), or run the site on your own computer with start.sh or start.bat.";

  const nvSteps = () => `<ol class="nv-steps">
      <li>Open <a href="${NV_PAGE}" target="_blank" rel="noopener">build.nvidia.com → Nemotron 3 Ultra</a> and sign in (a free NVIDIA account works).</li>
      <li>Click <b>Get API Key</b> (or <b>View code</b> → <b>Generate API Key</b>), then <b>Generate Key</b>.</li>
      <li>Copy the key. It starts with <code>nvapi-</code> and is shown only once, so keep it somewhere safe.</li>
      <li>Paste it below and click <b>Test connection</b>. ${RELAY || ON_LOCAL ? "That's all: there is nothing to install." : "<b>Note:</b> this copy of the site has no relay yet, so the tutor can't reach NVIDIA from the browser. The site owner sets it up once (relay/README.md)."}</li>
    </ol>
    <p class="small muted">If a key ever leaks, delete it in your NVIDIA account and make a new one.</p>`;
  const NV_WHY = `<p><b>Why a relay?</b> NVIDIA's API refuses requests made straight from web pages (it sends no CORS headers). So the tutor sends your request to this site's relay, a tiny Cloudflare Worker, which passes it to NVIDIA and streams the answer back. It only talks to NVIDIA, only for the 550B model.</p>
    <p><b>Your key</b> is saved only in this browser. It travels with each request through the relay to NVIDIA. The relay has no key of its own and stores or logs nothing; its code is in the repository (<code>relay/worker.js</code>), so anyone can check it, or deploy their own.</p>
    <p><b>Connection:</b> <b>Auto</b> (recommended) uses the local helper when you run the site with <code>start.sh</code> or <code>start.bat</code>, and this site's relay otherwise. <b>Relay address</b> lets you use your own relay. <b>Direct</b> only works if NVIDIA ever allows browser calls.</p>`;

  const PROVIDERS = {
    nvidia: { label: "NVIDIA Nemotron 3 Ultra 550B", needsKey: true, model: NEMOTRON, fixed: true },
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
    "THE LEARNER (in their own words, from ⚙ settings → About you): LEARNER_ABOUT",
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
    "PROGRESS AND PLANNING (the LEARNER SNAPSHOT below is rebuilt from their ticks every time they send a message, so it is current)",
    "- For \"how much have I done / where am I / am I behind?\": answer from the snapshot with its exact numbers: items done overall and in each week it lists, weeks fully done, ahead of or behind the calendar, then the next 2–3 open items with links. Work done in weeks that haven't started yet counts: say they're ahead.",
    "- Never say they have done nothing when the snapshot lists done items, and never invent progress it doesn't show. If it doesn't cover something (a time, a score), say you can't see that.",
    "- For \"what should I do today?\": use today's weekday and the hours it allows (2 h on weekdays, 5 h on Saturday and Sunday unless the snapshot says otherwise), flashcards due, any habit that is behind, then the open items in plan order.",
    "- Their journals are private. You only see the learning journal if the snapshot includes it (they turned sharing on); the night journal is never shared.",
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
    "- Library: #/library (every video), #/depth (extra videos per concept: Fix and Deepen), #/opencv (optional OpenCV side course: 16 lessons with cv2 calls, videos, exercises and cards; parts shown on weeks 12, 13 and 49). Career: #/s/interview, #/applications, #/flagship (spike chooser and flagship project), #/s/masters. Track: #/scorecard, #/journal (learning journal: what they learned, a line a day and a write-up a week), #/night (night journal: private, you never see it), #/nonai.",
    "- GenAI engineer course (separate from the research plan, not dated): #/genai, 12 weeks in four units (LLM foundations, RAG, agents and tools, serving and system design). Each week has videos, a build task, three self-checks and three flashcards in the deck 'GenAI course'. Five full system designs: #/genai/designs.",
    "- The plan's rules: #/s/method, #/s/schedule (incl. falling behind), #/s/retention. Settings: #/settings (start date, backup, reminders, tutor).",
  ].join("\n");

  let history = [];
  try { history = JSON.parse(localStorage.getItem(CHAT_KEY) || "[]"); } catch (e) { history = []; }
  const saveHist = () => localStorage.setItem(CHAT_KEY, JSON.stringify(history.slice(-60)));

  function cfg() {
    let p = S().setting("ai.provider", DEFAULT_PROVIDER);
    if (!PROVIDERS[p]) p = DEFAULT_PROVIDER;
    const P = PROVIDERS[p];
    return {
      provider: p,
      model: P.fixed ? P.model : S().setting("ai.model." + p, P.model),
      key: S().setting("ai.key." + p, ""),
      base: S().setting("ai.base." + p, P.base || ""),
      mode: MODES[S().setting("ai.mode", "tutor")] ? S().setting("ai.mode", "tutor") : "tutor",
      ctx: S().setting("ai.ctx", true),
      nvConn: S().setting("ai.nv.conn", "auto"),
      nvRelay: S().setting("ai.nv.relay", ""), // empty: this site's relay (SITE_CONFIG.nvidiaRelay)
      nvHelper: S().setting("ai.nv.helper", "http://127.0.0.1:8000"),
      nvThink: S().setting("ai.nv.think", true),
      about: S().setting("ai.about", ""),
    };
  }
  const DEFAULT_ABOUT = "not written yet. Assume someone working through this plan alongside other commitments; ask about their background, weekly hours or hardware when it matters, and suggest they describe themselves in ⚙ settings → About you so you can tailor your help.";

  function systemPrompt() {
    const c = cfg();
    // The learner can move the start date (Settings), so the dates are read from the plan when the prompt is built.
    const U = (window.PLAN && window.PLAN.units) || [], D = window.PlanDates, pd = (x) => D.parseD(x);
    const when = U.length && D ? `${D.span(pd(U[0].start), pd(U[U.length - 1].end), "r")}; Phase 1, the first ~10 months to interview-ready: ${D.span(pd(U[0].start), pd(U[7].end), "r")}` : "78 weeks";
    const about = String(c.about || "").trim().replace(/\s+/g, " ").slice(0, 1500) || DEFAULT_ABOUT;
    let s = SYSTEM_BASE.replace("PLAN_DATES", when).replace("LEARNER_ABOUT", about) + "\n\n" + SITE_MAP + "\n\n" + MODES[c.mode].sys;
    let snap = "";
    try { snap = window.App && App.snapshot ? App.snapshot() : ""; } catch (e) { snap = "(The progress snapshot failed to build: " + e.message + ". Say you can't see their progress right now.)"; }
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
  // Where NVIDIA requests go. Auto: the local helper when this is a copy served by start.sh / start.bat, otherwise
  // the site's relay. The hosted site never probes this computer's network on its own (browsers ask permission for that).
  const relayOf = (c) => (c.nvRelay || RELAY).trim().replace(/\/+$/, "");
  const helperRoute = (o) => ({ base: o + "/nvidia/v1", kind: "helper", via: o === location.origin ? "this local server" : "the local helper at " + o });
  const relayRoute = (c) => ({ base: relayOf(c) + "/v1", kind: "relay", via: c.nvRelay ? "your relay" : "this site's relay" });
  async function nvidiaRoute(fresh) {
    if (nvRoute && !fresh) return nvRoute;
    const c = cfg(), relay = relayOf(c);
    if (c.nvConn === "direct") return (nvRoute = { base: NV_DIRECT, kind: "direct", via: "NVIDIA directly" });
    if (c.nvConn === "relay") { if (!relay) throw new Error(NO_RELAY); return (nvRoute = relayRoute(c)); }
    const helper = (c.nvHelper || "http://127.0.0.1:8000").trim().replace(/\/+$/, "");
    if (c.nvConn === "helper") {
      for (const o of ON_LOCAL && helper !== location.origin ? [location.origin, helper] : [helper]) if (o && await probe(o)) return (nvRoute = helperRoute(o));
      throw new Error(`The local helper isn't answering at ${helper}. Start it with ./start.sh (macOS, Linux, WSL) or start.bat (Windows), keep its window open, then try again. Or set Connection back to Auto to use this site's relay.`);
    }
    if (ON_LOCAL && await probe(location.origin)) return (nvRoute = helperRoute(location.origin));
    if (relay) return (nvRoute = relayRoute(c));
    if ((ON_LOCAL || location.protocol === "file:") && helper && await probe(helper)) return (nvRoute = helperRoute(helper));
    return (nvRoute = { base: NV_DIRECT, kind: "direct", via: "NVIDIA directly" });
  }
  // A request that never got an answer: say what to check for the route it took.
  function nvNetError(route, e) {
    if (route.kind === "relay") {
      const where = route.base.replace(/\/v1$/, "");
      return `Couldn't reach ${route.via} (${where}). Check your internet connection and send again. If it keeps failing, ${route.via === "your relay" ? "check the Relay address in ⚙ settings → Connection" : "the relay may be down or blocked on this network: tell the site owner, or use your own relay (⚙ settings → Connection)"}.`;
    }
    if (route.kind === "helper") return `Lost the connection to ${route.via}. Is its window still open? (${e.message})`;
    return RELAY ? "Your browser blocked the call to NVIDIA: its API doesn't accept requests from web pages. Set ⚙ settings → Connection back to Auto to use this site's relay." : NO_RELAY;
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
      // the way to NVIDIA may have changed since the last check (a helper started or stopped): look again once
      const again = await nvidiaRoute(true).catch(() => null);
      if (!again || again.base === route.base) throw new Error(nvNetError(route, e));
      route = again;
      try { r = await go(route.base); }
      catch (e2) { if (e2.name === "AbortError") throw e2; throw new Error(nvNetError(route, e2)); }
    }
    if (!r.ok) {
      const j = await r.json().catch(() => null);
      if (j && j.error && j.error.type === "relay") throw new Error("The relay refused the request: " + j.error.message);
      throw new Error(nvError(r.status, j));
    }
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
        let chunk;
        try { chunk = await rd.read(); }
        catch (e) { if (e.name === "AbortError") throw e; throw new Error(`The connection to ${route.via} dropped in the middle of the answer. Send the message again. (${e.message})`); }
        const { value, done } = chunk;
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

  // What to check when a provider can't be reached at all (the browser only says "Failed to fetch").
  function netHint(c) {
    const host = (u) => { try { return new URL(u).host; } catch (e) { return u || "the server"; } };
    if (c.provider === "nvidia") return "Couldn't reach NVIDIA. Check your internet connection and send again.";
    if (c.provider === "gemini") return "Couldn't reach Google's Gemini API. Check your internet connection, and that no ad blocker, VPN or firewall blocks generativelanguage.googleapis.com.";
    if (c.provider === "anthropic") return "Couldn't reach Anthropic's API (api.anthropic.com). Check your internet connection and any ad blocker or firewall.";
    if (c.provider === "ollama") return `Couldn't reach Ollama at ${c.base || "http://localhost:11434"}. Is it running (ollama serve)? ${ON_LOCAL ? "" : `From this website, Ollama must also allow it: start it with OLLAMA_ORIGINS=${location.origin}.`}`.trim();
    return `Couldn't reach ${host(c.base)}. A server called from a web page must allow it (CORS); local servers such as LM Studio have an “Enable CORS” switch in their server settings.`;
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
    const base = (c.base || "https://api.openai.com/v1").replace(/\/$/, "");
    if (/integrate\.api\.nvidia\.com/i.test(base)) throw new Error("NVIDIA's API can't be called straight from a web page. Choose “NVIDIA Nemotron 3 Ultra 550B” as the provider in ⚙ settings: it goes through this site's relay, and you paste the same key.");
    if (!c.model) throw new Error("Set a model name in ⚙ settings (e.g. one your provider lists).");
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
        <div id="chat-log" role="log" aria-live="polite" aria-label="Conversation with the tutor" tabindex="0"></div>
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
      ${P.needsKey ? `<label>API key <input id="cs-key" type="password" autocomplete="off" spellcheck="false" value="${MD.esc(c.key)}" placeholder="${nv ? "nvapi-…  (paste your own key)" : "stored only in this browser"}"></label>` : ""}
      ${nv ? `<details class="cs-steps" ${c.key ? "" : "open"}><summary>How to get your NVIDIA API key</summary>${nvSteps()}</details>
        <label class="cs-inline"><input type="checkbox" id="cs-think" ${c.nvThink ? "checked" : ""}> Think before answering (better answers, slower; the reasoning shows folded above each reply)</label>
        <details class="cs-adv"><summary>Connection (advanced)</summary>
          <div class="cs-row"><label for="cs-conn">Connection</label>${tip("How does the tutor reach NVIDIA?", NV_WHY)}</div>
          <select id="cs-conn"><option value="auto"${c.nvConn === "auto" ? " selected" : ""}>Auto (recommended)</option><option value="relay"${c.nvConn === "relay" ? " selected" : ""}>Relay only</option><option value="helper"${c.nvConn === "helper" ? " selected" : ""}>Local helper only (start.sh / start.bat)</option><option value="direct"${c.nvConn === "direct" ? " selected" : ""}>Direct to NVIDIA (browsers block this today)</option></select>
          <label>Relay address <input id="cs-relay" value="${MD.esc(c.nvRelay)}" placeholder="${MD.esc(RELAY || "https://…workers.dev")}" spellcheck="false"></label>
          <p class="muted small">${RELAY ? "Leave it empty to use this site's relay." : "This copy of the site has no relay yet: paste one here, or ask the site owner."}</p>
          <label>Helper address <input id="cs-helper" value="${MD.esc(c.nvHelper)}" placeholder="http://127.0.0.1:8000" spellcheck="false"></label>
        </details>` : `<p class="muted small">${P.keyHelp}</p>`}
      <details class="cs-about"><summary>About you (optional)</summary>
        <label for="cs-about" class="small">A few lines the tutor reads before every answer: your background, weekly hours, hardware, weak spots, goal.</label>
        <textarea id="cs-about" rows="3" placeholder="e.g. Backend developer, 15 h a week, laptop plus free Colab GPUs. Weak spot: linear algebra. Goal: ML engineer at a big tech company by mid-2028.">${MD.esc(c.about)}</textarea>
      </details>
      <p class="muted small">Keys are saved in this browser only (localStorage) and never included in Export. ${nv ? (relayOf(c) && !ON_LOCAL ? "Each request goes from your browser through the relay to NVIDIA; the relay passes it on and keeps nothing." : ON_LOCAL ? "Requests go from your browser through the helper on this computer (or the relay) to NVIDIA." : "") : "Requests go straight from your browser to the provider."}</p>
      <button id="cs-test">Test connection</button> <span id="cs-status" class="small" role="status"></span>`;
    box.querySelector("#cs-provider").onchange = (e) => { S().setSetting("ai.provider", e.target.value); nvRoute = null; renderSettings(); };
    const m = box.querySelector("#cs-model"); if (m) m.onchange = (e) => S().setSetting("ai.model." + cfg().provider, e.target.value.trim());
    const b = box.querySelector("#cs-base"); if (b) b.onchange = (e) => S().setSetting("ai.base." + cfg().provider, e.target.value.trim());
    const k = box.querySelector("#cs-key"); if (k) k.onchange = (e) => { S().setSetting("ai.key." + cfg().provider, e.target.value.trim()); S().flush(); };
    const cn = box.querySelector("#cs-conn"); if (cn) cn.onchange = (e) => { S().setSetting("ai.nv.conn", e.target.value); nvRoute = null; };
    const hp = box.querySelector("#cs-helper"); if (hp) hp.onchange = (e) => { S().setSetting("ai.nv.helper", e.target.value.trim()); nvRoute = null; };
    const rl = box.querySelector("#cs-relay"); if (rl) rl.onchange = (e) => { S().setSetting("ai.nv.relay", e.target.value.trim().replace(/\/+$/, "").replace(/\/v1(\/chat\/completions)?$/, "")); nvRoute = null; };
    const ab = box.querySelector("#cs-about"); if (ab) ab.onchange = (e) => S().setSetting("ai.about", e.target.value.trim());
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
        // a bare browser network error says nothing useful: name the service and what to check for this provider
        if (/^(TypeError: )?(Failed to fetch|NetworkError.*|Load failed|network error)$/i.test(msg)) msg = netHint(cfg()) + " (" + msg + ")";
        if (live.content) history.push({ role: "assistant", content: live.content, think: live.think, stopped: true }); // keep what arrived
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
