# NVIDIA relay for the AI tutor

**Why it exists.** NVIDIA's API refuses requests made straight from a web page (it sends no CORS headers), so the
tutor on the website can't call it from the browser. This folder holds a tiny relay, a Cloudflare Worker, that sits in
between. The browser sends each request, with the visitor's **own** NVIDIA key, to the relay. The relay forwards it to
NVIDIA and streams the answer back. Once it's set up, visitors only paste their NVIDIA key into the tutor. Nothing to
install or run.

You set it up **once**, as the site owner. It takes about 5 minutes and Cloudflare's free plan is enough: 100,000
requests a day.

## What it does, and what it doesn't

- It forwards only the tutor's chat requests, only to NVIDIA (`integrate.api.nvidia.com`), and only for
  `nvidia/nemotron-3-ultra-550b-a55b`. Anything else is refused.
- It answers only your website: `ALLOWED_ORIGINS` (default `https://codexai7589.github.io`), plus `http://localhost`
  for local copies.
- It has no key of its own. Each visitor's key arrives with their request and goes to NVIDIA. The relay never stores
  or logs it: `worker.js` has no logging and no storage. Keep it that way, and don't turn on request logging for this
  Worker in Cloudflare.
- Visitors who'd rather not send their key through your relay can deploy their own copy and put its address in the
  tutor's ⚙ settings → Connection → Relay address.

## Set it up: Cloudflare dashboard (no installs)

1. Sign in, or create a free account, at [dash.cloudflare.com](https://dash.cloudflare.com).
2. Go to **Workers & Pages** → **Create** → **Create Worker**. Start from the "Hello World" template, name it
   `re-plan-nvidia-relay` and click **Deploy**.
3. Click **Edit code**. Delete everything in the editor, paste the whole of [`worker.js`](worker.js), and click
   **Deploy**.
4. Copy the Worker's address, shown on its page, e.g. `https://re-plan-nvidia-relay.your-name.workers.dev`. Open it
   in your browser: you should see `"relay":"nemotron"` and a short note saying it's running.
5. Put the address in the site's settings. On GitHub, open
   [`assets/js/config.js`](../assets/js/config.js), click the pencil (Edit), and paste it between the quotes:
   `nvidiaRelay: "https://re-plan-nvidia-relay.your-name.workers.dev",`. Then click **Commit changes**. GitHub Pages
   redeploys in about a minute.
6. Test it: open the site, then **AI Tutor** → ⚙ → provider **NVIDIA Nemotron 3 Ultra 550B** → paste a key →
   **Test connection**. It should say `✅ OK (via this site's relay)`.

If your site isn't at `https://codexai7589.github.io` (a fork or a custom domain), add a variable in the Worker:
**Settings** → **Variables and Secrets** → **Add** → name `ALLOWED_ORIGINS`, value your site's address (several are
separated by commas, with no trailing slash). Then deploy.

## Set it up: command line

```bash
cd relay
npx wrangler login
npx wrangler deploy
```

`wrangler.toml` sets the name and `ALLOWED_ORIGINS`. Then do steps 4 to 6 above.

## Updating it

When `worker.js` changes, repeat step 3, or run `npx wrangler deploy`. The address stays the same.
