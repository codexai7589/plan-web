#!/usr/bin/env bash
# Opens the plan website locally. Usage: ./start.sh   (then visit http://localhost:8000)
# The local server also relays the AI tutor's NVIDIA Nemotron requests (NVIDIA's API refuses calls
# made straight from a web page) and lets the tutor reach Ollama. Double-clicking index.html works
# too, but then videos and the NVIDIA tutor won't. Keep this window open while you study.
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then node scripts/build.mjs; fi
PORT="${PORT:-8000}"
URL="http://localhost:$PORT/"
( sleep 1; (command -v xdg-open >/dev/null && xdg-open "$URL") || (command -v open >/dev/null && open "$URL") || (command -v wslview >/dev/null && wslview "$URL") ) >/dev/null 2>&1 &
if command -v python3 >/dev/null 2>&1; then exec python3 tools/serve.py --port "$PORT"; fi
exec python tools/serve.py --port "$PORT"
