/* RE Plan: the NVIDIA relay for the AI tutor (a Cloudflare Worker, free plan).
 *
 * Why it exists: NVIDIA's API (integrate.api.nvidia.com) refuses requests made by web pages (it sends no CORS
 * headers), so the tutor on the website can't call it from the browser. This Worker sits in between: the
 * browser sends the learner's request, with the learner's own key, to this Worker; the Worker forwards it to
 * NVIDIA and streams the answer back. Visitors only paste their NVIDIA key: nothing to install or run.
 *
 * What it does, and what it doesn't:
 *   - Forwards only POST /v1/chat/completions, only to NVIDIA, and only for nvidia/nemotron-3-ultra-550b-a55b.
 *   - Answers browsers only from ALLOWED_ORIGINS (your site), plus http://localhost for testing.
 *   - Has no key of its own. Each learner's key arrives with their request, goes to NVIDIA, and is never
 *     stored or logged here (there is no console.log in this file; keep it that way).
 *   - GET / (or /health) answers with a short JSON note, so you can check the deployment in a browser.
 *
 * Deploy it: relay/README.md (about 5 minutes; no installs needed).
 */
const NVIDIA = "https://integrate.api.nvidia.com/v1/chat/completions";
const MODEL = "nvidia/nemotron-3-ultra-550b-a55b";
const DEFAULT_ORIGINS = "https://codexai7589.github.io"; // override with the ALLOWED_ORIGINS variable
const MAX_BODY = 4 * 1024 * 1024; // the tutor sends at most ~20 messages plus one page of context

function allowedOrigin(origin, env) {
  if (!origin) return false;
  const list = String((env && env.ALLOWED_ORIGINS) || DEFAULT_ORIGINS)
    .split(",").map((s) => s.trim().replace(/\/+$/, "")).filter(Boolean);
  if (list.includes(origin)) return true;
  // local copies of the site (start.sh serves http://localhost:8000); set ALLOW_LOCALHOST to "false" to refuse them
  return (env && env.ALLOW_LOCALHOST) !== "false" && /^http:\/\/(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(origin);
}

function corsHeaders(origin, env) {
  return allowedOrigin(origin, env) ? { "Access-Control-Allow-Origin": origin, Vary: "Origin" } : { Vary: "Origin" };
}

function json(status, obj, extra) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ "Content-Type": "application/json", "Cache-Control": "no-store" }, extra || {}),
  });
}
// Errors the relay itself returns say so (type "relay"), so the tutor can tell them apart from NVIDIA's.
const fail = (status, message, headers) => json(status, { error: { type: "relay", message } }, headers);

// Tests point the relay at a local mock of NVIDIA; nothing but a local address is accepted for that.
const upstreamFor = (env) => {
  const t = (env && env.TEST_UPSTREAM) || "";
  return /^http:\/\/(127\.0\.0\.1|localhost):\d{1,5}\//.test(t) ? t : NVIDIA;
};

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin") || "";
    const cors = corsHeaders(origin, env);
    const path = url.pathname.replace(/\/+$/, "") || "/";

    if (request.method === "OPTIONS") {
      if (!allowedOrigin(origin, env)) return new Response(null, { status: 403, headers: { Vary: "Origin" } });
      return new Response(null, {
        status: 204,
        headers: Object.assign({}, cors, {
          "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
          "Access-Control-Allow-Headers": "Authorization, Content-Type, Accept",
          "Access-Control-Max-Age": "86400",
        }),
      });
    }

    if (request.method === "GET" && (path === "/" || path === "/health")) {
      return json(200, {
        relay: "nemotron", version: 1, model: MODEL, ok: true,
        message: "The RE Plan NVIDIA relay is running. It only forwards the AI tutor's requests to NVIDIA and stores nothing.",
      }, cors);
    }

    if (path !== "/v1/chat/completions") return fail(404, "Not found: the tutor posts to /v1/chat/completions.", cors);
    if (request.method !== "POST") return fail(405, "Use POST.", Object.assign({ Allow: "POST, OPTIONS" }, cors));
    if (!allowedOrigin(origin, env)) return fail(403, "This relay only answers its own website.", cors);

    const auth = request.headers.get("Authorization") || "";
    if (!/^Bearer \S{20,}$/.test(auth)) return fail(401, "Paste your NVIDIA API key (it starts with nvapi-) in the tutor's settings.", cors);

    if (+(request.headers.get("Content-Length") || 0) > MAX_BODY) return fail(413, "The request is too large.", cors);
    let body;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY) return fail(413, "The request is too large.", cors);
      body = JSON.parse(text);
    } catch (e) {
      return fail(400, "The request is not valid JSON.", cors);
    }
    if (!body || typeof body !== "object" || Array.isArray(body) || body.model !== MODEL || !Array.isArray(body.messages)) {
      return fail(400, "This relay only forwards chat requests for " + MODEL + ".", cors);
    }

    let upstream;
    try {
      upstream = await fetch(upstreamFor(env), {
        method: "POST",
        headers: {
          Authorization: auth,
          "Content-Type": "application/json",
          Accept: body.stream ? "text/event-stream" : "application/json",
        },
        body: JSON.stringify(body),
      });
    } catch (e) {
      return fail(502, "The relay couldn't reach NVIDIA. Try again in a moment.", cors);
    }
    // NVIDIA's answer, streamed through as it arrives (its errors too: a bad key, the rate limit, ...)
    return new Response(upstream.body, {
      status: upstream.status,
      headers: Object.assign({}, cors, {
        "Content-Type": upstream.headers.get("Content-Type") || "application/json",
        "Cache-Control": "no-store",
      }),
    });
  },
};
