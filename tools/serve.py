#!/usr/bin/env python3
"""Serve the plan website locally and relay the AI tutor's NVIDIA Nemotron requests.

    python3 tools/serve.py            # http://localhost:8000  (start.sh / start.bat run this)
    python3 tools/serve.py --port 8080

Why the relay: NVIDIA's API (integrate.api.nvidia.com) does not answer requests made by web pages
(it sends no CORS headers), so the tutor cannot call it from the browser. This script accepts the
tutor's request on your own computer and forwards it to NVIDIA, streaming the answer back.

What it does and does not do:
  * Listens on 127.0.0.1 only, so nothing outside this computer can reach it.
  * Forwards only POST /nvidia/v1/chat/completions, only to integrate.api.nvidia.com, and only for
    the model nvidia/nemotron-3-ultra-550b-a55b. Everything else under /nvidia/ is refused.
  * Your API key comes from the tutor with each request (you paste it in the tutor's settings).
    This script never stores, logs or prints it.
  * Answers browser requests only from this site: the GitHub Pages copy, localhost, or a file:// page.
  * Everything else it serves is the website's own files, like `python -m http.server`.

Python 3.8+ standard library only: nothing to install.
"""
import argparse
import functools
import http.server
import json
import os
import re
import socket
import sys
import urllib.error
import urllib.request

MODEL = "nvidia/nemotron-3-ultra-550b-a55b"
UPSTREAM = "https://integrate.api.nvidia.com/v1/chat/completions"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MAX_BODY = 4 * 1024 * 1024  # the tutor sends at most ~20 messages plus one page of context
ORIGINS = re.compile(r"^(https://codexai7589\.github\.io|https?://(localhost|127\.0\.0\.1|\[::1\])(:\d+)?|null)$")


class Handler(http.server.SimpleHTTPRequestHandler):
    server_version = "PlanHelper/1"
    upstream = UPSTREAM

    # ---- CORS: only this site may read the relay's answers
    def _origin_ok(self):
        o = self.headers.get("Origin")
        return o is None or bool(ORIGINS.match(o))

    def _cors(self):
        o = self.headers.get("Origin")
        if o and ORIGINS.match(o):
            self.send_header("Access-Control-Allow-Origin", o)
            self.send_header("Vary", "Origin")
            if self.headers.get("Access-Control-Request-Private-Network") == "true":
                self.send_header("Access-Control-Allow-Private-Network", "true")

    def _json(self, code, obj):
        body = json.dumps(obj).encode()
        self.send_response(code)
        self._cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def end_headers(self):
        if not self.path.startswith("/nvidia/"):
            self.send_header("Cache-Control", "no-cache")  # see edits to the site on reload
        super().end_headers()

    def log_message(self, fmt, *args):  # quiet: only the relay's own lines (never headers or bodies)
        if self.path.startswith("/nvidia/v1/"):
            sys.stderr.write("%s  %s\n" % (self.log_date_time_string(), fmt % args))

    # ---- routes
    def do_OPTIONS(self):
        if not self.path.startswith("/nvidia/") or not self._origin_ok():
            self.send_response(403)
            self.end_headers()
            return
        self.send_response(204)
        self._cors()
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Authorization, Content-Type, Accept")
        self.send_header("Access-Control-Max-Age", "600")
        self.end_headers()

    def do_GET(self):
        if self.path.split("?")[0] == "/nvidia/health":
            if not self._origin_ok():
                return self._json(403, {"error": {"message": "origin not allowed"}})
            return self._json(200, {"helper": "nemotron", "version": 1, "model": MODEL})
        if self.path.startswith("/nvidia/"):
            return self._json(404, {"error": {"message": "not found"}})
        return super().do_GET()

    def do_POST(self):
        if self.path.split("?")[0] != "/nvidia/v1/chat/completions":
            return self._json(404, {"error": {"message": "not found"}})
        if not self._origin_ok():
            return self._json(403, {"error": {"message": "origin not allowed"}})
        auth = self.headers.get("Authorization", "")
        if not auth.startswith("Bearer ") or len(auth) < 15:
            return self._json(401, {"error": {"message": "Paste your NVIDIA API key (nvapi-...) in the tutor's settings."}})
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            n = -1
        if n <= 0 or n > MAX_BODY:
            return self._json(413, {"error": {"message": "request too large"}})
        try:
            req = json.loads(self.rfile.read(n))
        except ValueError:
            return self._json(400, {"error": {"message": "the request is not JSON"}})
        if not isinstance(req, dict) or req.get("model") != MODEL:
            return self._json(400, {"error": {"message": "this helper only relays " + MODEL}})
        data = json.dumps(req).encode()
        up = urllib.request.Request(self.upstream, data=data, method="POST", headers={
            "Authorization": auth,
            "Content-Type": "application/json",
            "Accept": "text/event-stream" if req.get("stream") else "application/json",
            "User-Agent": "plan-helper/1",
        })
        try:
            resp = urllib.request.urlopen(up, timeout=600)
        except urllib.error.HTTPError as e:  # NVIDIA said no (bad key, rate limit, ...): pass its answer on
            body = e.read()[:65536]
            self.send_response(e.code)
            self._cors()
            self.send_header("Content-Type", e.headers.get("Content-Type", "application/json"))
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        except (urllib.error.URLError, socket.timeout, OSError) as e:
            return self._json(502, {"error": {"message": "Could not reach NVIDIA from this computer: %s" % getattr(e, "reason", e)}})
        # stream the answer back as it arrives; the connection closes at the end (HTTP/1.0 style)
        with resp:
            self.send_response(resp.status)
            self._cors()
            self.send_header("Content-Type", resp.headers.get("Content-Type", "text/event-stream"))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Accel-Buffering", "no")
            self.end_headers()
            try:
                while True:
                    chunk = resp.read1(8192) if hasattr(resp, "read1") else resp.read(1024)
                    if not chunk:
                        break
                    self.wfile.write(chunk)
                    self.wfile.flush()
            except (BrokenPipeError, ConnectionResetError):
                pass  # the learner pressed Stop or closed the tab


def main():
    ap = argparse.ArgumentParser(description="Serve the plan locally and relay the tutor's NVIDIA requests.")
    ap.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8000")))
    ap.add_argument("--dir", default=ROOT, help="folder to serve (default: the site folder)")
    a = ap.parse_args()
    # tests point the relay at a local mock instead of NVIDIA
    Handler.upstream = os.environ.get("PLAN_HELPER_UPSTREAM", UPSTREAM)
    handler = functools.partial(Handler, directory=a.dir)
    try:
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", a.port), handler)
    except OSError as e:
        sys.exit("Port %d is busy (%s). Close the other server or run: python3 tools/serve.py --port 8080" % (a.port, e))
    print("Serving the plan at http://localhost:%d/  (Ctrl+C to stop)" % a.port)
    print("AI tutor relay for NVIDIA Nemotron 3 Ultra: ready (keys are never stored).")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")


if __name__ == "__main__":
    main()
