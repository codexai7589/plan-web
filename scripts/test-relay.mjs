// Tests relay/worker.js (the AI tutor's NVIDIA relay) without any network: NVIDIA is replaced by a fake fetch.
// usage: node scripts/test-relay.mjs     (CI runs it)
import worker from "../relay/worker.js";

const KEY = "nvapi-test-0123456789abcdef", SITE = "https://codexai7589.github.io", MODEL = "nvidia/nemotron-3-ultra-550b-a55b";
let pass = 0, failed = 0;
const ok = (c, m, extra) => { if (c) pass++; else { failed++; console.log("FAIL", m, extra === undefined ? "" : extra); } };

// a fake NVIDIA: checks the key, streams a short answer in pieces
let lastUpstream = null;
globalThis.fetch = async (url, init) => {
  lastUpstream = { url: String(url), init };
  if (init.headers.Authorization !== "Bearer " + KEY) return new Response(JSON.stringify({ status: 401, detail: "Authentication failed" }), { status: 401, headers: { "Content-Type": "application/json" } });
  const enc = new TextEncoder(), parts = ["Hel", "lo"];
  const body = new ReadableStream({
    async pull(c) {
      const p = parts.shift();
      if (p === undefined) { c.enqueue(enc.encode("data: [DONE]\n\n")); c.close(); return; }
      await new Promise((r) => setTimeout(r, 20));
      c.enqueue(enc.encode("data: " + JSON.stringify({ choices: [{ delta: { content: p } }] }) + "\n\n"));
    },
  });
  return new Response(body, { status: 200, headers: { "Content-Type": "text/event-stream" } });
};

const req = (path, init = {}) => new Request("https://relay.example" + path, init);
const chat = (extra = {}) => JSON.stringify(Object.assign({ model: MODEL, messages: [{ role: "user", content: "hi" }], stream: true }, extra));
const post = (body, { origin = SITE, auth = "Bearer " + KEY } = {}) => req("/v1/chat/completions", {
  method: "POST", body,
  headers: Object.assign({ "Content-Type": "application/json" }, origin ? { Origin: origin } : {}, auth ? { Authorization: auth } : {}),
});
const env = {};

let r = await worker.fetch(req("/health", { headers: { Origin: SITE } }), env), j = await r.json();
ok(r.status === 200 && j.relay === "nemotron" && r.headers.get("Access-Control-Allow-Origin") === SITE, "health");
r = await worker.fetch(req("/v1/chat/completions", { method: "OPTIONS", headers: { Origin: SITE, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "authorization,content-type" } }), env);
ok(r.status === 204 && r.headers.get("Access-Control-Allow-Origin") === SITE && /Authorization/.test(r.headers.get("Access-Control-Allow-Headers") || ""), "preflight from the site");
for (const o of ["https://evil.example", "null"]) {
  r = await worker.fetch(req("/v1/chat/completions", { method: "OPTIONS", headers: { Origin: o, "Access-Control-Request-Method": "POST" } }), env);
  ok(r.status === 403 && !r.headers.get("Access-Control-Allow-Origin"), "preflight refused for " + o);
}
r = await worker.fetch(req("/v1/chat/completions", { method: "OPTIONS", headers: { Origin: "http://localhost:8000" } }), env);
ok(r.status === 204, "local copies allowed by default");
r = await worker.fetch(req("/v1/chat/completions", { method: "OPTIONS", headers: { Origin: "http://localhost:8000" } }), { ALLOW_LOCALHOST: "false" });
ok(r.status === 403, "ALLOW_LOCALHOST=false");
r = await worker.fetch(req("/v1/chat/completions", { method: "OPTIONS", headers: { Origin: "https://my.site" } }), { ALLOWED_ORIGINS: "https://a.example, https://my.site/" });
ok(r.status === 204, "ALLOWED_ORIGINS list");

lastUpstream = null;
r = await worker.fetch(post(chat(), { origin: "https://evil.example" }), env); j = await r.json();
ok(r.status === 403 && j.error.type === "relay" && !lastUpstream, "POST from another site never reaches NVIDIA");
r = await worker.fetch(post(chat(), { origin: null }), env); ok(r.status === 403, "POST without Origin");
r = await worker.fetch(post(chat(), { auth: null }), env); j = await r.json(); ok(r.status === 401 && j.error.type === "relay", "no key");
r = await worker.fetch(post(chat({ model: "other/model" })), env); ok(r.status === 400 && !lastUpstream, "other models refused (550B only)");
r = await worker.fetch(post("{bad json"), env); ok(r.status === 400, "bad JSON");
r = await worker.fetch(post(JSON.stringify({ model: MODEL })), env); ok(r.status === 400, "no messages");
r = await worker.fetch(post(chat({ messages: [{ role: "user", content: "x".repeat(4.2 * 1024 * 1024) }] })), env); ok(r.status === 413, "over 4 MB");
r = await worker.fetch(req("/v1/models", { headers: { Origin: SITE } }), env); ok(r.status === 404, "other paths");

r = await worker.fetch(post(chat(), { auth: "Bearer nvapi-wrong-0123456789abcdef" }), env); j = await r.json();
ok(r.status === 401 && j.detail === "Authentication failed" && r.headers.get("Access-Control-Allow-Origin") === SITE, "NVIDIA's own error passes through, readable");
r = await worker.fetch(post(chat()), env);
ok(r.status === 200 && /event-stream/.test(r.headers.get("Content-Type")) && r.headers.get("Access-Control-Allow-Origin") === SITE, "stream: 200 with CORS");
const chunks = [];
for await (const c of r.body) chunks.push(new TextDecoder().decode(c));
ok(chunks.length >= 3 && /Hel/.test(chunks.join("")) && /\[DONE\]/.test(chunks.join("")), "stream passes through in pieces", chunks.length);
ok(lastUpstream.url === "https://integrate.api.nvidia.com/v1/chat/completions" && lastUpstream.init.headers.Authorization === "Bearer " + KEY && JSON.parse(lastUpstream.init.body).model === MODEL, "forwards to NVIDIA with the learner's key");
await worker.fetch(post(chat()), { TEST_UPSTREAM: "https://evil.example/v1/chat/completions" });
ok(lastUpstream.url === "https://integrate.api.nvidia.com/v1/chat/completions", "a non-local TEST_UPSTREAM is ignored");

globalThis.fetch = async () => { throw new TypeError("network down"); };
r = await worker.fetch(post(chat()), env); j = await r.json();
ok(r.status === 502 && j.error.type === "relay" && r.headers.get("Access-Control-Allow-Origin") === SITE, "NVIDIA unreachable: 502");

console.log(`relay: ${pass} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
