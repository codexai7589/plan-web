/* Progress store: everything you tick, write or review lives in your browser's localStorage.
 * Use Settings → Export to back it up (or move it between computers); Import restores it.
 */
(function () {
  const KEY = "aiml-plan-progress-v1";
  const empty = () => ({
    version: 1, checks: {}, dsa: {}, cards: {}, customCards: [], journal: {}, apps: [],
    text: {}, drills: {}, spike: {}, numbers: {}, reviews: {}, activity: {}, time: {}, settings: {},
  });
  let state;
  try { state = Object.assign(empty(), JSON.parse(localStorage.getItem(KEY) || "{}")); }
  catch (e) { state = empty(); }

  const listeners = [];
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { console.warn("save failed", e); }
    }, 150);
  }
  function today() {
    const d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }
  function touch() { state.activity[today()] = (state.activity[today()] || 0) + 1; }

  window.Store = {
    get state() { return state; },
    today,
    isChecked: (id) => !!state.checks[id],
    setCheck(id, v) { if (v) { state.checks[id] = today(); touch(); } else delete state.checks[id]; save(); listeners.forEach((f) => f()); },
    getText: (id) => state.text[id] || "",
    setText(id, v) { state.text[id] = v; save(); },
    getNum: (id) => state.numbers[id] || 0,
    setNum(id, v) { state.numbers[id] = v; save(); },
    dsa(slug) { return state.dsa[slug] || {}; },
    setDsa(slug, patch) { state.dsa[slug] = Object.assign({}, state.dsa[slug] || {}, patch); if (patch.done) touch(); save(); },
    card(id) { return state.cards[id]; },
    setCard(id, v) { state.cards[id] = v; state.reviews[today()] = (state.reviews[today()] || 0) + 1; touch(); save(); },
    addCustomCard(c) { state.customCards.push(c); save(); },
    removeCustomCard(id) { state.customCards = state.customCards.filter((c) => c.id !== id); save(); },
    journal: (k) => state.journal[k] || "",
    setJournal(k, v) { state.journal[k] = v; save(); },
    apps: () => state.apps,
    setApps(a) { state.apps = a; save(); },
    drill: (id) => state.drills[id] || {},
    setDrill(id, patch) { state.drills[id] = Object.assign({}, state.drills[id] || {}, patch); touch(); save(); },
    // seconds this tab was open and in use, per day (the weekly report shows them)
    addTime(sec) { const d = today(); state.time[d] = (state.time[d] || 0) + sec; save(); },
    setting: (k, d) => (k in state.settings ? state.settings[k] : d),
    setSetting(k, v) { state.settings[k] = v; save(); },
    onChange(f) { listeners.push(f); },
    exportJSON() {
      const copy = JSON.parse(JSON.stringify(state));
      // never export API keys
      Object.keys(copy.settings || {}).forEach((k) => { if (/key/i.test(k)) delete copy.settings[k]; });
      return JSON.stringify(copy, null, 2);
    },
    importJSON(txt) {
      const obj = JSON.parse(txt);
      const keys = Object.assign({}, state.settings);
      state = Object.assign(empty(), obj);
      Object.keys(keys).forEach((k) => { if (/key/i.test(k)) state.settings[k] = keys[k]; });
      save();
    },
    reset() { const keys = {}; Object.keys(state.settings).forEach((k) => { if (/key/i.test(k)) keys[k] = state.settings[k]; }); state = empty(); state.settings = keys; save(); },
    flush() { clearTimeout(saveTimer); localStorage.setItem(KEY, JSON.stringify(state)); },
  };
  window.addEventListener("beforeunload", () => window.Store.flush());
})();
