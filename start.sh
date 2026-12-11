#!/usr/bin/env bash
# Opens the plan website locally. Usage: ./start.sh   (then visit http://localhost:8000)
# Double-clicking index.html also works; a local server is only needed for the AI tutor with Ollama.
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then node scripts/build.mjs; fi
PORT="${PORT:-8000}"
URL="http://localhost:$PORT/"
( sleep 1; (command -v xdg-open >/dev/null && xdg-open "$URL") || (command -v open >/dev/null && open "$URL") || (command -v wslview >/dev/null && wslview "$URL") ) >/dev/null 2>&1 &
echo "Serving on $URL  (Ctrl+C to stop)"
if command -v python3 >/dev/null 2>&1; then exec python3 -m http.server "$PORT" --bind 127.0.0.1; fi
exec python -m http.server "$PORT" --bind 127.0.0.1
