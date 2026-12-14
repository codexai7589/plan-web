/* AI Tutor: a chat drawer available on every page.
 *
 * Providers (calls go straight from your browser to the provider; keys stay in this browser's localStorage):
 *   - Google Gemini     free tier key from https://aistudio.google.com/apikey  (₹0, default)
 *   - Ollama            fully local and free: http://localhost:11434
 *   - Anthropic Claude  API key from https://console.anthropic.com
 *   - OpenAI-compatible any /chat/completions endpoint (OpenAI, Groq, OpenRouter, LM Studio, ...)
 *
 * The tutor follows the plan's rule: it explains, quizzes and reviews; it does not write your
 * from-scratch assignment code for you.
 */
(function () {
  const CHAT_KEY = "aiml-plan-chat-v1";
  const S = () => window.Store;

  const PROVIDERS = {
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
    tutor: { label: "Tutor (hints, not answers)", sys: "Mode: TUTOR. Teach with hints and Socratic questions. Lead the learner to the answer one step at a time. Ask what they have tried if unclear." },
    explain: { label: "Explain simply (Level-1)", sys: "Mode: EXPLAIN. Explain the concept intuitively first (like a slow whiteboard lecture), then the math with tensor shapes, then one tiny numeric example. End with one check-your-understanding question." },
    quiz: { label: "Quiz me", sys: "Mode: QUIZ. Ask ONE interview-style question at a time about the current topic (mix: derivation, shapes, 'why is it done this way', debugging). Wait for the answer, grade it honestly (score /5), give the ideal answer briefly, then ask the next question. Make questions harder as they succeed." },
    review: { label: "Review my code / work", sys: "Mode: REVIEW. The learner pastes their own code or derivation. Find bugs, shape errors, numerical-stability problems and style issues. Explain WHY each is a problem and give a hint for the fix, but do not rewrite the whole thing. Suggest one 'break it' experiment and one extra test." },
    interviewer: { label: "Mock interviewer", sys: "Mode: INTERVIEWER. Act as a research-engineer interviewer at a frontier lab (DeepMind/Meta/OpenAI/Anthropic). Run a realistic round on the current topic or the project the learner describes: ask, probe with follow-ups ('why did that happen?', 'what would you try next?'), keep time awareness, and at the end give a hire/no-hire style debrief with concrete improvements." },
  };

  const SYSTEM_BASE = [
    "You are the AI tutor built into a personal study website for a 78-week plan (PLAN_DATES) to become a Research Engineer at Google DeepMind, Meta, OpenAI or Anthropic.",
    "Learner: AI engineer working full-time (GenAI in production at a bank), 15–20 hrs/week, RTX 5060 Ti 12 GB + free Kaggle 2×T4. Weak spots they named: matrix manipulation, visualizing a problem, building original things; past pattern: watch video → code along → forget.",
    "The plan's method: derive on paper → write from a blank file → verify against PyTorch → break it on purpose → teach it → rebuild it a week later.",
    "HARD RULE (from the plan): you are a tutor, not a ghostwriter. Never write complete solutions for from-scratch implementations, assignment starter-kit functions, ML coding drills, or DSA problems the learner is working on. Instead: hints, guiding questions, the relevant equation/derivation step, pseudo-code outline at most, or a tiny illustration on a DIFFERENT toy example. If they ask for the full answer, decline in one line and give the next hint. If they explicitly say they already solved it and want a comparison, you may discuss differences with their pasted code.",
    "Allowed freely: conceptual explanations, full math derivations once the learner has tried, code for tooling that is not the learning target (plotting, environment setup, W&B, data download), interview strategy, career questions.",
    "Style: concise, concrete, use tensor shapes like (B, T, C), short Markdown. Use $...$-free plain notation (e.g. dL/dW = X^T dY).",
  ].join("\n");

  let history = [];
  try { history = JSON.parse(localStorage.getItem(CHAT_KEY) || "[]"); } catch (e) { history = []; }
  const saveHist = () => localStorage.setItem(CHAT_KEY, JSON.stringify(history.slice(-60)));

  function cfg() {
    const p = S().setting("ai.provider", "gemini");
    return {
      provider: p,
      model: S().setting("ai.model." + p, PROVIDERS[p].model),
      key: S().setting("ai.key." + p, ""),
      base: S().setting("ai.base." + p, PROVIDERS[p].base || ""),
      mode: S().setting("ai.mode", "tutor"),
      ctx: S().setting("ai.ctx", true),
    };
  }

  function systemPrompt() {
    const c = cfg();
    // The learner can move the start date (Settings), so the dates are read from the plan when the prompt is built.
    const U = (window.PLAN && window.PLAN.units) || [], D = window.PlanDates, pd = (x) => D.parseD(x);
    const when = U.length && D ? `${D.span(pd(U[0].start), pd(U[U.length - 1].end), "r")}; Phase 1, the first ~10 months to interview-ready: ${D.span(pd(U[0].start), pd(U[7].end), "r")}` : "78 weeks";
    let s = SYSTEM_BASE.replace("PLAN_DATES", when) + "\n\n" + MODES[c.mode].sys;
    const ctx = window.CURRENT_CONTEXT;
    if (c.ctx && ctx && ctx.text) {
      s += "\n\nThe learner is currently viewing this page of the plan (use it as context):\n### " + ctx.title + "\n" + ctx.text.slice(0, 7000);
    }
    return s;
  }

  async function callModel(messages) {
    const c = cfg();
    const sys = systemPrompt();
    if (PROVIDERS[c.provider].needsKey && !c.key) throw new Error("Add your API key in ⚙ settings first (or switch to Ollama).");

    if (c.provider === "gemini") {
      const url = "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(c.model) + ":generateContent";
      const r = await fetch(url, {
        method: "POST",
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
      return text;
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
        const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers, body: JSON.stringify(body) });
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
      return text;
    }

    if (c.provider === "ollama") {
      const base = (c.base || "http://localhost:11434").replace(/\/$/, "");
      const r = await fetch(base + "/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: c.model, stream: false, messages: [{ role: "system", content: sys }].concat(messages) }),
      });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Ollama error " + r.status + " (is `ollama serve` running?)");
      return (j.message && j.message.content) || "";
    }

    // OpenAI-compatible
    if (!c.model) throw new Error("Set a model name in ⚙ settings (e.g. one your provider lists).");
    const base = (c.base || "https://api.openai.com/v1").replace(/\/$/, "");
    const r = await fetch(base + "/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + c.key },
      body: JSON.stringify({ model: c.model, messages: [{ role: "system", content: sys }].concat(messages) }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || "API error " + r.status);
    return j.choices && j.choices[0] && j.choices[0].message && j.choices[0].message.content || "";
  }

  /* ---------------- UI ---------------- */
  const E = (h) => { const d = document.createElement("div"); d.innerHTML = h.trim(); return d.firstChild; };

  function build() {
    const fab = E('<button id="chat-fab" title="AI Tutor (Ctrl+/)">🤖 AI Tutor</button>');
    const panel = E(`
      <aside id="chat" aria-label="AI Tutor" hidden>
        <header>
          <strong>🤖 AI Tutor</strong>
          <select id="chat-mode" title="Mode"></select>
          <span class="grow"></span>
          <button id="chat-new" title="New chat">＋ New</button>
          <button id="chat-gear" title="Settings">⚙</button>
          <button id="chat-close" title="Close">✕</button>
        </header>
        <div id="chat-settings" hidden></div>
        <div id="chat-log"></div>
        <div id="chat-ctx"><label><input type="checkbox" id="chat-ctxbox"> Include this page as context</label> <span id="chat-ctxname"></span></div>
        <form id="chat-form">
          <textarea id="chat-input" rows="3" placeholder="Ask about this topic, paste your code for review, or say 'quiz me'… (Ctrl+Enter to send)"></textarea>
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
    panel.querySelector("#chat-new").onclick = () => { history = []; saveHist(); renderLog(); };
    panel.querySelector("#chat-gear").onclick = () => { const s = panel.querySelector("#chat-settings"); s.hidden = !s.hidden; if (!s.hidden) renderSettings(); };
    panel.querySelector("#chat-form").onsubmit = (e) => { e.preventDefault(); send(); };
    panel.querySelector("#chat-input").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); } });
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
    box.innerHTML = `
      <label>Provider <select id="cs-provider">${Object.entries(PROVIDERS).map(([k, p]) => `<option value="${k}" ${k === c.provider ? "selected" : ""}>${p.label}</option>`).join("")}</select></label>
      <label>Model <input id="cs-model" value="${MD.esc(c.model)}" list="chat-models" placeholder="model name">${models}</label>
      ${P.base !== undefined ? `<label>Base URL <input id="cs-base" value="${MD.esc(c.base)}"></label>` : ""}
      ${P.needsKey ? `<label>API key <input id="cs-key" type="password" value="${MD.esc(c.key)}" placeholder="stored only in this browser"></label>` : ""}
      <p class="muted small">${P.keyHelp}</p>
      <p class="muted small">Keys are saved in this browser only (localStorage) and are never included in Export. Requests go directly from your browser to the provider.</p>
      <button id="cs-test">Test connection</button> <span id="cs-status" class="small"></span>`;
    box.querySelector("#cs-provider").onchange = (e) => { S().setSetting("ai.provider", e.target.value); renderSettings(); };
    box.querySelector("#cs-model").onchange = (e) => S().setSetting("ai.model." + cfg().provider, e.target.value.trim());
    const b = box.querySelector("#cs-base"); if (b) b.onchange = (e) => S().setSetting("ai.base." + cfg().provider, e.target.value.trim());
    const k = box.querySelector("#cs-key"); if (k) k.onchange = (e) => { S().setSetting("ai.key." + cfg().provider, e.target.value.trim()); S().flush(); };
    box.querySelector("#cs-test").onclick = async () => {
      const st = box.querySelector("#cs-status");
      st.textContent = "…";
      try { const t = await callModel([{ role: "user", content: "Reply with exactly: OK" }]); st.textContent = "✅ " + t.slice(0, 40); }
      catch (e) { st.textContent = "❌ " + e.message; }
    };
  }

  function renderLog() {
    const log = document.getElementById("chat-log");
    if (!log) return;
    if (!history.length) {
      log.innerHTML = `<div class="chat-empty">
        <p><strong>Your tutor for this plan.</strong> It knows which page you're on.</p>
        <p class="small muted">Try: “Explain why we divide by √d”, “Quiz me on this week”, “Review my code:” + paste, or switch the mode to <em>Mock interviewer</em>.</p>
        <p class="small muted">It will give hints, not full solutions to your assignments (the plan's rule).</p></div>`;
      return;
    }
    log.innerHTML = history.map((m) =>
      `<div class="msg ${m.role}${m.error ? " err" : ""}">${m.role === "user" ? "<pre class='umsg'>" + MD.esc(m.content) + "</pre>" : MD.render(m.content)}</div>`).join("");
    log.scrollTop = log.scrollHeight;
  }

  let busy = false;
  async function send(textOverride) {
    if (busy) return;
    const input = document.getElementById("chat-input");
    const text = (textOverride || input.value).trim();
    if (!text) return;
    input.value = "";
    history.push({ role: "user", content: text });
    renderLog();
    busy = true;
    document.getElementById("chat-send").disabled = true;
    const log = document.getElementById("chat-log");
    const thinking = E('<div class="msg assistant thinking">Thinking…</div>');
    log.appendChild(thinking); log.scrollTop = log.scrollHeight;
    try {
      const msgs = history.filter((m) => !m.error).slice(-20).map((m) => ({ role: m.role, content: m.content }));
      const reply = await callModel(msgs);
      history.push({ role: "assistant", content: reply });
    } catch (e) {
      let msg = e.message || String(e);
      if (/Failed to fetch|NetworkError|Load failed/i.test(msg)) msg += " — network/CORS problem. For Ollama, serve this site via the start script (http://localhost) and make sure `ollama serve` is running.";
      history.push({ role: "assistant", content: "⚠️ " + msg, error: true });
    } finally {
      busy = false;
      document.getElementById("chat-send").disabled = false;
      saveHist();
      renderLog();
    }
  }

  /* Public API: other pages can open the tutor with a prefilled question. */
  window.Tutor = {
    open() { toggle(true); },
    ask(prompt, mode) {
      if (mode) { S().setSetting("ai.mode", mode); const sel = document.getElementById("chat-mode"); if (sel) sel.value = mode; }
      toggle(true);
      const input = document.getElementById("chat-input");
      input.value = prompt;
      input.focus();
    },
    contextChanged: updateCtxName,
  };

  document.addEventListener("DOMContentLoaded", build);
})();
